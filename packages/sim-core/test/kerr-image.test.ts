import { describe, it, expect } from 'vitest';
import {
  EHT_M87, SHADOW_B_M, adaptiveSimpson, integrateKerrGeodesic, kerrCircularOrbit, kerrCriticalCurve, kerrDiskRedshift,
  kerrIscoRadius, kerrPhotonImpactParam, kerrPhotonOrbitOmega, kerrPhotonOrbitRadius, kerrRadialPotential, kerrShadowSize,
  kerrSphericalPhotonConstants, pageThorneFlux, traceKerrRay, kerrShadowEdgeError, renderKerrImage,
} from '../src';

const deg = (d: number) => (d * Math.PI) / 180;

describe('Kerr shadow: critical curve (Bardeen 1973, Chandrasekhar 1983 §63)', () => {
  it('a = 0: a circle of radius 3√3 M at any inclination, and a → 0 is continuous', () => {
    for (const i of [17, 60, 90]) {
      for (const [x, y] of kerrCriticalCurve(0, deg(i))) expect(Math.hypot(x, y)).toBeCloseTo(SHADOW_B_M, 12);
      expect(kerrShadowSize(1e-3, deg(i)).meanDiameter).toBeCloseTo(2 * SHADOW_B_M, 4);
    }
  });
  it('edge-on: the horizontal ends are the two equatorial critical impact parameters', () => {
    for (const a of [0.3, 0.7, 0.9, 0.998]) {
      const s = kerrShadowSize(a, Math.PI / 2);
      expect(s.shift - s.width / 2).toBeCloseTo(-kerrPhotonImpactParam(a, true), 6);
      expect(s.shift + s.width / 2).toBeCloseTo(-kerrPhotonImpactParam(a, false), 6);
    }
  });
  it('near-extremal, edge-on: left edge → −2 M, right edge → +7 M, height → 6√3 M', () => {
    const s = kerrShadowSize(0.99999, Math.PI / 2);
    expect(s.shift - s.width / 2).toBeCloseTo(-2, 1);
    expect(s.shift + s.width / 2).toBeCloseTo(7, 3);
    expect(s.height).toBeCloseTo(2 * SHADOW_B_M, 3);
  });
  it('spherical photon orbits satisfy R = R′ = 0 in the radial potential', () => {
    const a = 0.9;
    for (const r of [1.8, 2.4, 3.0, 3.6]) {
      const { xi, eta } = kerrSphericalPhotonConstants(r, a), h = 1e-5;
      const R = (x: number) => kerrRadialPotential(x, 1, xi, eta, a, 0, 1);
      expect(Math.abs(R(r))).toBeLessThan(1e-10);
      expect(Math.abs((R(r + h) - R(r - h)) / (2 * h))).toBeLessThan(1e-7);
    }
  });
  it('rays 0.3 % inside the curve fall in and rays 0.3 % outside escape (independent integration)', () => {
    for (const [a, i] of [[0, 60], [0.5, 30], [0.9, 17], [0.9, 85], [0.998, 60]] as const) {
      const c = kerrCriticalCurve(a, deg(i), 24), x0 = kerrShadowSize(a, deg(i)).shift;
      for (const [x, y] of c) {
        const at = (k: number) => traceKerrRay(x0 + (x - x0) * k, y * k + 1e-9, { a, incl: deg(i), rtol: 1e-9 }).fate;
        expect(at(0.997), `a=${a} i=${i} (${x.toFixed(2)}, ${y.toFixed(2)}) inside`).toBe('hole');
        expect(at(1.003), `a=${a} i=${i} (${x.toFixed(2)}, ${y.toFixed(2)}) outside`).toBe('sky');
      }
    }
  });
  it('bisected edge agrees with the critical curve to 10⁻⁴ over the spin and inclination range of the app', () => {
    for (const a of [0, 0.3, 0.9, 0.998]) for (const i of [2, 17, 70, 90]) {
      expect(kerrShadowEdgeError(a, deg(i)), `a=${a} i=${i}`).toBeLessThan(1e-4);
    }
  });
  it('rendered image: dark area without a disk equals the analytic shadow area', () => {
    const im = renderKerrImage({ a: 0.9, incl: deg(60), width: 120, height: 120, half: 8 });
    const half = renderKerrImage({ a: 0.9, incl: deg(60), width: 120, height: 120, half: 8, firstRow: 1, rowStep: 2 });
    expect(half.intensity.subarray(61 * 120, 62 * 120)).toEqual(im.intensity.subarray(61 * 120, 62 * 120));
    const dark = im.intensity.filter((v) => v < 0).length * (16 / 120) ** 2;
    expect(dark / (Math.PI * (kerrShadowSize(0.9, deg(60)).meanDiameter / 2) ** 2)).toBeCloseTo(1, 1);
  });
  it('mean shadow diameter spans 9.6–10.4 GM/c² over spin and inclination, as quoted by EHT 2019 (Paper I §5)', () => {
    let lo = Infinity, hi = 0;
    for (const a of [0, 0.25, 0.5, 0.75, 0.94, 0.998]) for (const i of [1, 17, 45, 70, 90]) {
      const d = kerrShadowSize(a, deg(i)).meanDiameter;
      lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    expect(Math.abs(lo - 9.6)).toBeLessThan(0.1);
    expect(Math.abs(hi - 10.4)).toBeLessThan(0.1);
  });
  it('M87*: predicted shadow 37–40 µas lies within the errors of the 42 ± 3 µas ring', () => {
    for (const a of [0, 0.5, 0.94]) {
      const d = kerrShadowSize(a, deg(EHT_M87.inclinationDeg)).meanDiameter;
      const uas = d * EHT_M87.thetaGUas, err = d * EHT_M87.thetaGErr;
      expect(Math.abs(uas - EHT_M87.ringDiameterUas)).toBeLessThan(Math.hypot(err, EHT_M87.ringDiameterErr));
    }
    // θ_g itself from the published mass and distance: GM☉/c² = 1.476625 km, 1 Mpc = 3.085678e19 km
    const th = ((EHT_M87.massSolar * 1.476625) / (EHT_M87.distanceMpc * 3.085678e19)) * (180 / Math.PI) * 3600e6;
    expect(Math.abs(th - EHT_M87.thetaGUas)).toBeLessThan(0.05);
  });
});

describe('Photon-orbit frequency', () => {
  it('from ds² = 0 it equals 1/ξ_c, and 1/(3√3) at a = 0', () => {
    expect(kerrPhotonOrbitOmega(0)).toBeCloseTo(1 / SHADOW_B_M, 14);
    for (const a of [0.2, 0.5, 0.9, 0.99]) for (const pro of [true, false]) {
      expect(kerrPhotonOrbitOmega(a, pro)).toBeCloseTo(1 / kerrPhotonImpactParam(a, pro), 12);
    }
  });
  it('an integrated photon on the orbit circles at that rate', () => {
    for (const [a, pro] of [[0, true], [0.5, true], [0.9, false]] as const) {
      const r = kerrPhotonOrbitRadius(a, pro);
      const g = integrateKerrGeodesic({ a, mu: 0, E: 1, Lz: kerrPhotonImpactParam(a, pro), r0: r, pR0: 0, pTheta0: 0, lambdaMax: 15, samples: 200 });
      const e = g.samples[g.samples.length - 1];
      expect(Math.abs(e.r - r)).toBeLessThan(1e-5);
      expect(e.phi / e.t).toBeCloseTo(kerrPhotonOrbitOmega(a, pro), 6);
    }
  });
});

describe('Thin disk', () => {
  it('closed-form flux (Page & Thorne eq. 15n) equals its defining integral (eqs. 11b, 12)', () => {
    for (const a of [0, 0.5, 0.9, 0.998]) {
      const r0 = kerrIscoRadius(a), orb = (r: number) => kerrCircularOrbit(r, a)!;
      const d = (f: (r: number) => number, r: number) => { const h = 1e-4 * r; return (f(r - 2 * h) - 8 * f(r - h) + 8 * f(r + h) - f(r + 2 * h)) / (12 * h); };
      for (const r of [r0 * 1.5, r0 * 3, 30]) {
        const I = adaptiveSimpson((x) => { const o = orb(x); return (o.E - o.omega * o.Lz) * d((s) => orb(s).Lz, x); }, r0, r, 1e-9);
        const o = orb(r);
        const F = (-d((s) => orb(s).omega, r) / (o.E - o.omega * o.Lz) ** 2) * I / r;
        expect(Math.abs(pageThorneFlux(r, a) / F - 1), `a=${a} r=${r.toFixed(2)}`).toBeLessThan(1e-4);
      }
    }
  });
  it('far from the hole it tends to the Newtonian 3/(2 r³)(1 − √(r_in/r)) shape', () => {
    const r = 1e6;
    expect(pageThorneFlux(r, 0) / ((1.5 / r ** 3) * (1 - Math.sqrt(6 / r)))).toBeCloseTo(1, 2);
  });
  it('redshift at a = 0 is √(1 − 3/r)/(1 − Ωξ), and approaching gas (ξ > 0) is blueshifted at large r', () => {
    for (const r of [6, 10, 40]) for (const xi of [-5, 0, 5]) {
      expect(kerrDiskRedshift(r, 0, xi)).toBeCloseTo(Math.sqrt(1 - 3 / r) / (1 - xi * r ** -1.5), 12);
    }
    expect(kerrDiskRedshift(40, 0.5, 30)).toBeGreaterThan(1);
  });
  it('face-on rays far from the hole meet the disk where Euclidean geometry says, to O(M)', () => {
    const r = traceKerrRay(0, 60, { a: 0, incl: deg(1), rOut: 100, rObs: 1e5 });
    expect(r.fate).toBe('disk');
    expect(Math.abs(r.r - 60)).toBeLessThan(1.5);
  });
  it('the left side (α < 0) approaches: brighter and bluer than the right', () => {
    const o = { a: 0.9, incl: deg(70), rOut: 20 };
    const L = traceKerrRay(-10, -1, o), R = traceKerrRay(10, -1, o);
    expect(L.fate).toBe('disk'); expect(R.fate).toBe('disk');
    expect(L.g).toBeGreaterThan(1); expect(R.g).toBeLessThan(0.8);
  });
});
