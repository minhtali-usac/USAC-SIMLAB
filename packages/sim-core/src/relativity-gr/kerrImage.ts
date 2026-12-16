/**
 * What a distant observer sees of a Kerr black hole: the shadow's critical curve (analytic), the photon-orbit
 * frequency, and a float64 ray-traced image of a thin equatorial disk. Geometric units G = c = M = 1.
 *
 * Image plane (Bardeen 1973): α to the right, β up (projected spin axis), both in M. For a photon with E = 1,
 *     ξ = L_z = −α sin i,   η = Q = β² + (α² − a²) cos² i,
 * where i is the angle between the spin axis and the line of sight. With a > 0 the side moving towards the observer
 * is on the left (α < 0) and the shadow is displaced to the right.
 *
 * References:
 *  - Bardeen, J. M. (1973), in Black Holes (Les Astres Occlus), ed. DeWitt & DeWitt, Gordon & Breach, p. 215.
 *  - Chandrasekhar, S. (1983), The Mathematical Theory of Black Holes, ch. 7 §63 (spherical photon orbits).
 *  - Page, D. N. & Thorne, K. S. (1974), ApJ 191, 499 (disk flux, eqs. 11b, 12 and 15n).
 *  - Event Horizon Telescope Collaboration (2019), ApJL 875, L1 (M87* figures).
 */
import { dopri5 } from '../math/ode';
import { kerrCircularOrbit, kerrHamiltonianDeriv, kerrHorizons, kerrIscoRadius, kerrMetric, kerrPhotonOrbitRadius } from './kerr';

/** Constants of the spherical photon orbit of radius r (a ≠ 0): ξ and η (Bardeen 1973; Chandrasekhar 1983 §63). */
export function kerrSphericalPhotonConstants(r: number, a: number): { xi: number; eta: number } {
  const xi = -(r * r * r - 3 * r * r + a * a * r + a * a) / (a * (r - 1));
  const eta = (r * r * r * (4 * a * a - r * (r - 3) ** 2)) / (a * a * (r - 1) ** 2);
  return { xi, eta };
}

/** Below this spin the a → 0 circle of radius 3√3 is returned (the formulas divide by a). */
const A_MIN = 1e-4;

/**
 * Critical curve bounding the shadow, as a closed polygon of (α, β) [M], for inclination i ∈ (0, π/2] [rad].
 * Photons inside it fall into the hole, photons outside escape.
 */
export function kerrCriticalCurve(a: number, incl: number, n = 400): [number, number][] {
  const b0 = 3 * Math.sqrt(3);
  if (a < A_MIN) return Array.from({ length: n + 1 }, (_, k) => [b0 * Math.cos((2 * Math.PI * k) / n), b0 * Math.sin((2 * Math.PI * k) / n)]);
  const si = Math.sin(incl), ci = Math.cos(incl);
  const beta2 = (r: number) => {
    const { xi, eta } = kerrSphericalPhotonConstants(r, a);
    return eta + a * a * ci * ci - (xi * ci / si) ** 2;
  };
  // β² ≥ 0 on one interval of r between the equatorial photon orbits; find its ends from the interior maximum.
  const rLo = kerrPhotonOrbitRadius(a, true), rHi = kerrPhotonOrbitRadius(a, false);
  let rIn = rLo, best = -Infinity;
  for (let k = 0; k <= 400; k++) {
    const r = rLo + ((rHi - rLo) * k) / 400, v = beta2(r);
    if (v > best) { best = v; rIn = r; }
  }
  const edge = (out: number) => {
    let lo = rIn, hi = out;
    if (beta2(hi) >= 0) return hi;
    for (let k = 0; k < 80; k++) { const m = 0.5 * (lo + hi); if (beta2(m) >= 0) lo = m; else hi = m; }
    return lo;
  };
  const r1 = edge(rLo), r2 = edge(rHi);
  const half: [number, number][] = [];
  const m = Math.floor(n / 2);
  for (let k = 0; k <= m; k++) {
    // cosine spacing resolves the ends, where β changes fastest
    const r = 0.5 * (r1 + r2) - 0.5 * (r2 - r1) * Math.cos((Math.PI * k) / m);
    half.push([-kerrSphericalPhotonConstants(r, a).xi / si, Math.sqrt(Math.max(0, beta2(r)))]);
  }
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]): [number, number] => [x, -y])];
}

export interface KerrShadowSize {
  /** Diameter of the circle with the same area [M]. */
  meanDiameter: number;
  /** Extents [M]. */
  width: number;
  height: number;
  /** Displacement of the centre of the bounding box from the line of sight [M]. */
  shift: number;
}

/** Size of the shadow from its critical curve. */
export function kerrShadowSize(a: number, incl: number): KerrShadowSize {
  const p = kerrCriticalCurve(a, incl, 2000);
  let area = 0, x0 = Infinity, x1 = -Infinity, y1 = 0;
  for (let k = 0; k < p.length; k++) {
    const [x, y] = p[k], [xn, yn] = p[(k + 1) % p.length];
    area += x * yn - xn * y;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { meanDiameter: 2 * Math.sqrt(Math.abs(area) / 2 / Math.PI), width: x1 - x0, height: 2 * y1, shift: 0.5 * (x0 + x1) };
}

/**
 * Coordinate angular velocity dφ/dt [1/M] of the equatorial circular photon orbit, from ds² = 0 in the metric.
 * It equals 1/ξ_c; at a = 0 it is 1/(3√3).
 */
export function kerrPhotonOrbitOmega(a: number, prograde = true): number {
  const m = kerrMetric(kerrPhotonOrbitRadius(a, prograde), Math.PI / 2, Math.abs(a));
  const root = Math.sqrt(m.gtphi * m.gtphi - m.gtt * m.gphiphi);
  return (-m.gtphi + (prograde ? root : -root)) / m.gphiphi;
}

/**
 * Flux radiated by a steady thin disk (zero torque at the ISCO), in units of Ṁ/(4π M²): Page & Thorne (1974) eq. (15n),
 * F = (Ṁ/4π) f / r. Prograde disk, 0 ≤ a < 1. Zero inside the ISCO.
 */
export function pageThorneFlux(r: number, a: number): number {
  const r0 = kerrIscoRadius(a, true);
  if (r <= r0) return 0;
  const x = Math.sqrt(r), x0 = Math.sqrt(r0), ac = Math.acos(a);
  const x1 = 2 * Math.cos((ac - Math.PI) / 3), x2 = 2 * Math.cos((ac + Math.PI) / 3), x3 = -2 * Math.cos(ac / 3);
  const term = (p: number, q: number, s: number) =>
    // the factor (p − a)²/p is finite for p → 0 as a → 0
    (Math.abs(p) < 1e-9 ? 0 : (3 * (p - a) ** 2) / (p * (p - q) * (p - s))) * Math.log((x - p) / (x0 - p));
  const bracket = x - x0 - 1.5 * a * Math.log(x / x0) - term(x1, x2, x3) - term(x2, x1, x3) - term(x3, x1, x2);
  const f = (1.5 / (x * x * (x * x * x - 3 * x + 2 * a))) * bracket;
  return f / r;
}

/** Frequency ratio g = ν_obs/ν_em for a photon with L_z/E = ξ leaving matter on a prograde circular orbit at r. */
export function kerrDiskRedshift(r: number, a: number, xi: number): number {
  const o = kerrCircularOrbit(r, a, true);
  if (!o) return NaN;
  // u·u = −1 with u_t = −E, u_φ = L gives u^t = 1/(E − ΩL)
  return (o.E - o.omega * o.Lz) / (1 - o.omega * xi);
}

export type KerrRayFate = 'hole' | 'sky' | 'disk';
export interface KerrRay { fate: KerrRayFate; /** Emission radius [M] and frequency ratio g when fate = 'disk'. */ r: number; g: number }

export interface KerrRayOptions {
  a: number;
  /** Inclination [rad], 0 < i ≤ π/2. */
  incl: number;
  /** Disk edges [M]; omit `rOut` (or set 0) for no disk. The inner edge defaults to the ISCO. */
  rIn?: number;
  rOut?: number;
  /** Observer distance [M]. */
  rObs?: number;
  rtol?: number;
}

/**
 * Follow the photon that arrives at image point (α, β) back in time until it meets the opaque equatorial disk, falls
 * towards the horizon or leaves. Uses the same Hamiltonian as `integrateKerrGeodesic`; only r and θ matter here, and
 * their equations are unchanged under (E, L_z) → −(E, L_z), i.e. under time reversal with p → −p.
 */
export function traceKerrRay(alpha: number, beta: number, opts: KerrRayOptions): KerrRay {
  const { a, incl, rOut = 0, rObs = 1000, rtol = 1e-7 } = opts;
  const rIn = opts.rIn ?? kerrIscoRadius(a, true);
  const ci = Math.cos(incl);
  const xi = -alpha * Math.sin(incl);
  const eta = beta * beta + (alpha * alpha - a * a) * ci * ci;
  const delta = rObs * rObs - 2 * rObs + a * a;
  const P = rObs * rObs + a * a - a * xi;
  const R = P * P - delta * (eta + (xi - a) ** 2);
  const f = kerrHamiltonianDeriv(1, xi, a);
  const rStop = kerrHorizons(a).outer * 1.0005;
  const rFar = Math.max(1.05 * rOut, 30);
  const y0 = new Float64Array([0, rObs, incl, 0, -Math.sqrt(Math.max(R, 0)) / delta, -beta]);
  let out: KerrRay | null = null;
  let tPrev = 0, yPrev: Float64Array = y0;
  const step = { rtol, atol: 1e-9 };
  dopri5(f, 0, y0, 20 * rObs, {
    ...step,
    hInit: rObs / 10,
    maxSteps: 4000,
    stop: (t, y) => {
      const c0 = Math.cos(yPrev[2]), c1 = Math.cos(y[2]);
      if (rOut > 0 && c0 * c1 < 0 && Math.min(yPrev[1], y[1]) < rOut * 1.2) {
        // locate θ = π/2 inside the step by regula falsi on re-integrated sub-steps
        let lo = tPrev, hi = t, fl = c0, fh = c1, r = y[1];
        for (let k = 0; k < 12; k++) {
          const tm = lo - (fl * (hi - lo)) / (fh - fl);
          const ym = dopri5(f, tPrev, yPrev, tm, { ...step, hInit: tm - tPrev }).y;
          const fm = Math.cos(ym[2]);
          r = ym[1];
          if (Math.abs(fm) < 1e-7) break;
          if (fm * fl > 0) { lo = tm; fl = fm; fh *= 0.5; } else { hi = tm; fh = fm; fl *= 0.5; }
        }
        if (r >= rIn && r <= rOut) { out = { fate: 'disk', r, g: kerrDiskRedshift(r, a, xi) }; return true; }
      }
      tPrev = t; yPrev = y;
      if (y[1] <= rStop || !Number.isFinite(y[1])) { out = { fate: 'hole', r: NaN, g: NaN }; return true; }
      if (y[4] > 0 && y[1] > rFar) { out = { fate: 'sky', r: NaN, g: NaN }; return true; }
      return false;
    },
  });
  // Rays that hover at the photon shell until the step limit are counted as captured (a measure-zero set on the curve).
  return out ?? { fate: 'hole', r: NaN, g: NaN };
}

/**
 * Largest relative distance between the analytic critical curve and the captured/escaping border found by bisection on
 * integrated rays, over n directions from the centre of the shadow. A live cross-check of the two independent methods.
 */
export function kerrShadowEdgeError(a: number, incl: number, n = 6): number {
  const c = kerrCriticalCurve(a, incl, 2 * n), x0 = kerrShadowSize(a, incl).shift;
  let worst = 0;
  for (let k = 0; k < n; k++) {
    const [x, y] = c[k + 1]; // upper half, away from the first end point
    let lo = 0.9, hi = 1.1;
    for (let j = 0; j < 20; j++) {
      const m = 0.5 * (lo + hi);
      if (traceKerrRay(x0 + (x - x0) * m, y * m, { a, incl, rtol: 1e-9 }).fate === 'hole') lo = m; else hi = m;
    }
    worst = Math.max(worst, Math.abs(0.5 * (lo + hi) - 1));
  }
  return worst;
}

export interface KerrImage {
  width: number;
  height: number;
  /** Frequency ratio g per pixel, row by row from the top; NaN where no disk is seen. */
  g: Float32Array;
  /** Observed bolometric intensity ∝ g⁴ F(r), same layout; −1 marks rays that end at the hole, 0 the open sky. */
  intensity: Float32Array;
}

export interface KerrImageParams extends KerrRayOptions {
  width: number;
  height: number;
  /** Half-width of the field [M]. */
  half: number;
  /** Trace only rows firstRow, firstRow + rowStep, … (to share an image between workers); the others stay 0. */
  firstRow?: number;
  rowStep?: number;
}

/** Ray-trace an image: pixel (0, 0) is the upper left, the field spans ±half horizontally. */
export function renderKerrImage(p: KerrImageParams): KerrImage {
  const { width, height, half, firstRow = 0, rowStep = 1 } = p;
  const g = new Float32Array(width * height), intensity = new Float32Array(width * height);
  const px = (2 * half) / width;
  for (let j = firstRow; j < height; j += rowStep) for (let i = 0; i < width; i++) {
    const ray = traceKerrRay((i + 0.5 - width / 2) * px, (height / 2 - j - 0.5) * px, p), k = j * width + i;
    g[k] = ray.g;
    // I_ν/ν³ is conserved along the ray, so the bolometric intensity scales as g⁴ (MTW §22.6)
    intensity[k] = ray.fate === 'disk' ? ray.g ** 4 * pageThorneFlux(ray.r, p.a) : ray.fate === 'hole' ? -1 : 0;
  }
  return { width, height, g, intensity };
}

/** Published EHT figures for M87* (ApJL 875, L1, 2019, §§ 2, 5 and 9), used to compare sizes on the sky. */
export const EHT_M87 = {
  ringDiameterUas: 42, ringDiameterErr: 3,
  /** Angular gravitational radius GM/(c²D) [µas]. */
  thetaGUas: 3.8, thetaGErr: 0.4,
  massSolar: 6.5e9, massErr: 0.7e9, distanceMpc: 16.8, distanceErr: 0.8,
  /** Angle between the jet and the line of sight adopted there, from Walker et al. (2018). */
  inclinationDeg: 17,
} as const;
