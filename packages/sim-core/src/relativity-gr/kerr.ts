/**
 * Kerr spacetime in Boyer–Lindquist coordinates (t, r, θ, φ).
 * Geometric units G = c = 1 with mass M (default M = 1) and spin parameter a = J/M (|a| ≤ M).
 * Metric signature (−, +, +, +). All calculations in float64.
 *
 * Primary references:
 *  - Bardeen, J. M., Press, W. H. & Teukolsky, S. A. (1972). "Rotating Black Holes: Locally
 *    Nonrotating Frames, Energy Extraction, and Scalar Synchrotron Radiation." ApJ 178, 347–370.
 *  - Chandrasekhar, S. (1983). "The Mathematical Theory of Black Holes." Oxford University Press, ch. 7.
 *  - Carter, B. (1968). "Global Structure of the Kerr Family of Gravitational Fields." Phys. Rev. 174, 1559.
 *  - Misner, C. W., Thorne, K. S. & Wheeler, J. A. (1973). "Gravitation." W. H. Freeman, ch. 33.
 *
 * Status: Pending independent General Relativity (GR) expert review before formal publication
 * (see docs/ops/gate3-brief.md).
 */
import { dopri5, type Deriv } from '../math/ode';

// ── Metric & characteristic surfaces ────────────────────────────────────────

export interface KerrMetric {
  /** Σ = r² + a² cos²θ [M²]. */
  sigma: number;
  /** Δ = r² − 2Mr + a² [M²]. */
  delta: number;
  /** A = (r² + a²)² − a² Δ sin²θ [M⁴]. */
  A: number;
  /** Covariant metric components g_{μν} in Boyer–Lindquist coordinates. */
  gtt: number;
  gtphi: number;
  grr: number;
  gthth: number;
  gphiphi: number;
  /** Contravariant metric components g^{μν} in Boyer–Lindquist coordinates. */
  g_tt: number;
  g_tphi: number;
  g_rr: number;
  g_thth: number;
  g_phiphi: number;
  /** Frame-dragging (LNRF / ZAMO) angular velocity ω = −g_{tφ}/g_{φφ} = 2Mar/A [M⁻¹]. */
  omega: number;
}

/**
 * Boyer–Lindquist metric tensor g_{μν}, inverse g^{μν} and frame-dragging rate ω at (r, θ).
 * Geometric units G = c = 1; lengths in M (default M = 1).
 * References: MTW (1973) eq. (33.2); Bardeen, Press & Teukolsky (1972) eqs. (2.1)–(2.5).
 */
export function kerrMetric(r: number, theta: number, a: number, M = 1): KerrMetric {
  const sinTh = Math.sin(theta);
  const cosTh = Math.cos(theta);
  const sin2 = sinTh * sinTh;
  const cos2 = cosTh * cosTh;
  const r2 = r * r;
  const a2 = a * a;
  const sigma = r2 + a2 * cos2;
  const delta = r2 - 2 * M * r + a2;
  const r2a2 = r2 + a2;
  const A = r2a2 * r2a2 - a2 * delta * sin2;

  const gtt = -(1 - (2 * M * r) / sigma);
  const gtphi = (-2 * M * a * r * sin2) / sigma;
  const grr = sigma / delta;
  const gthth = sigma;
  const gphiphi = (A * sin2) / sigma;

  const g_tt = -A / (sigma * delta);
  const g_tphi = (-2 * M * a * r) / (sigma * delta);
  const g_rr = delta / sigma;
  const g_thth = 1 / sigma;
  const g_phiphi = sin2 > 0 ? (delta - a2 * sin2) / (sigma * delta * sin2) : Infinity;

  const omega = (2 * M * a * r) / A;

  return { sigma, delta, A, gtt, gtphi, grr, gthth, gphiphi, g_tt, g_tphi, g_rr, g_thth, g_phiphi, omega };
}

/**
 * Outer (event) and inner (Cauchy) horizon radii r_± = M ± √(M² − a²) [M].
 * Requires |a| ≤ M. Reference: MTW (1973) §33.2; Bardeen et al. (1972) §II.
 */
export function kerrHorizons(a: number, M = 1): { outer: number; inner: number } {
  const disc = Math.sqrt(Math.max(0, M * M - a * a));
  return { outer: M + disc, inner: M - disc };
}

/**
 * Outer and inner static-limit (ergosphere) radii r_{erg,±}(θ) = M ± √(M² − a² cos²θ) [M].
 * At θ = π/2 (equator), r_{erg,+} = 2M for all |a| ≤ M; at the poles θ = 0, π, r_{erg,+} = r_+.
 * Reference: MTW (1973) eq. (33.3); Chandrasekhar (1983) ch. 6 §58.
 */
export function kerrErgosphere(theta: number, a: number, M = 1): { outer: number; inner: number } {
  const cosTh = Math.cos(theta);
  const disc = Math.sqrt(Math.max(0, M * M - a * a * cosTh * cosTh));
  return { outer: M + disc, inner: M - disc };
}

/**
 * Angular velocity of the event horizon Ω_H = a / (2 M r_+) [M⁻¹].
 * Reference: Bardeen, Press & Teukolsky (1972) eq. (2.5); MTW (1973) §33.4.
 */
export function kerrHorizonOmega(a: number, M = 1): number {
  const { outer } = kerrHorizons(a, M);
  return a / (2 * M * outer);
}

/**
 * Frame-dragging angular velocity ω(r, θ) = −g_{tφ}/g_{φφ} = 2Mar / [(r²+a²)² − a²Δ sin²θ] [M⁻¹]
 * of a Locally Non-Rotating (ZAMO) observer. Reference: Bardeen et al. (1972) eq. (2.5).
 */
export function kerrFrameDragging(r: number, theta: number, a: number, M = 1): number {
  const sinTh = Math.sin(theta);
  const r2 = r * r;
  const a2 = a * a;
  const delta = r2 - 2 * M * r + a2;
  const A = (r2 + a2) * (r2 + a2) - a2 * delta * sinTh * sinTh;
  return (2 * M * a * r) / A;
}

// ── Equatorial characteristic radii (Bardeen, Press & Teukolsky 1972) ───────

/**
 * Equatorial ISCO radius r_ISCO [M] for spin |a| ≤ M (prograde = co-rotating, retrograde = counter-rotating).
 * Reference: Bardeen, Press & Teukolsky (1972) eq. (2.21).
 */
export function kerrIscoRadius(a: number, prograde = true, M = 1): number {
  const aStar = Math.min(1, Math.abs(a) / M);
  const oneMinusA2 = Math.max(0, 1 - aStar * aStar);
  const z1 = 1 + Math.cbrt(oneMinusA2) * (Math.cbrt(1 + aStar) + Math.cbrt(Math.max(0, 1 - aStar)));
  const z2 = Math.sqrt(3 * aStar * aStar + z1 * z1);
  const root = Math.sqrt(Math.max(0, (3 - z1) * (3 + z1 + 2 * z2)));
  return M * (3 + z2 + (prograde ? -root : root));
}

/**
 * Equatorial circular photon orbit radius r_ph = 2M {1 + cos[(2/3) arccos(∓|a|/M)]} [M].
 * Reference: Bardeen, Press & Teukolsky (1972) eq. (2.18).
 */
export function kerrPhotonOrbitRadius(a: number, prograde = true, M = 1): number {
  const aStar = Math.min(1, Math.abs(a) / M);
  return 2 * M * (1 + Math.cos((2 / 3) * Math.acos(prograde ? -aStar : aStar)));
}

/**
 * Critical impact parameter ξ_c = L_z / E [M] of an equatorial circular photon orbit for a ≥ 0
 * (prograde: ξ_c > 0; retrograde: ξ_c < 0). Uses the a → 0 non-singular form derived from
 * r_ph^{3/2} − 3M r_ph^{1/2} + 2 s a √M = 0 and Chandrasekhar (1983) ch. 7 §63 eq. (210):
 *   ξ_c = [2 s r_ph^{3/2} √M − a (r_ph + M)] / (r_ph − M),  s = ±1.
 * For extremal prograde (a → M, r_ph → M) the exact limit is ξ_c = +2M (Chandrasekhar 1983 §63).
 */
export function kerrPhotonImpactParam(a: number, prograde = true, M = 1): number {
  const absA = Math.min(M, Math.abs(a));
  if (prograde && M - absA < 1e-12 * M) return 2 * M;
  const rPh = kerrPhotonOrbitRadius(absA, prograde, M);
  const s = prograde ? 1 : -1;
  return (2 * s * Math.pow(rPh, 1.5) * Math.sqrt(M) - absA * (rPh + M)) / (rPh - M);
}

/**
 * Equatorial marginally bound timelike circular orbit radius (E = 1):
 *   r_mb = 2M ∓ |a| + 2 √[M (M ∓ |a|)]   [M].
 * Reference: Bardeen, Press & Teukolsky (1972) eq. (2.19).
 */
export function kerrMarginallyBound(a: number, prograde = true, M = 1): number {
  const absA = Math.min(M, Math.abs(a));
  const term = prograde ? M - absA : M + absA;
  return 2 * M + (prograde ? -absA : absA) + 2 * Math.sqrt(Math.max(0, M * term));
}

// ── Equatorial circular orbits & effective potential ────────────────────────

export interface KerrCircularOrbit {
  /** Specific energy E = −u_t (dimensionless). */
  E: number;
  /** Specific axial angular momentum L_z = u_φ [M]. */
  Lz: number;
  /** Coordinate angular velocity Ω = dφ/dt [M⁻¹]. */
  omega: number;
  /** Orbital 3-velocity v^(φ) measured in the LNRF (units of c). */
  vLnrf: number;
  /** True iff r ≥ r_ISCO (marginally or strictly stable). */
  stable: boolean;
  /** Fractional binding energy 1 − E (radiative efficiency at ISCO). */
  bindingEnergy: number;
}

/**
 * Constants of an equatorial circular timelike geodesic at radius r > r_ph (a ≥ 0, prograde/retrograde).
 * Returns null if r ≤ r_ph (no timelike circular orbit exists).
 * Reference: Bardeen, Press & Teukolsky (1972) eqs. (2.12), (2.13), (2.16), (3.10).
 */
export function kerrCircularOrbit(r: number, a: number, prograde = true, M = 1): KerrCircularOrbit | null {
  const absA = Math.min(M, Math.abs(a));
  const s = prograde ? 1 : -1;
  const sqrtM = Math.sqrt(M);
  const sqrtR = Math.sqrt(r);
  const r32 = r * sqrtR;
  const denomInside = r32 - 3 * M * sqrtR + 2 * s * absA * sqrtM;
  if (denomInside <= 0) return null;

  const r34 = Math.pow(r, 0.75);
  const den = r34 * Math.sqrt(denomInside);
  const E = (r32 - 2 * M * sqrtR + s * absA * sqrtM) / den;
  const Lz = (s * sqrtM * (r * r - 2 * s * absA * Math.sqrt(M * r) + absA * absA)) / den;
  const omega = (s * sqrtM) / (r32 + s * absA * sqrtM);
  const delta = r * r - 2 * M * r + absA * absA;
  const vLnrf =
    delta > 0
      ? (s * sqrtM * (r * r - 2 * s * absA * Math.sqrt(M * r) + absA * absA)) /
        (Math.sqrt(delta) * (r32 + s * absA * sqrtM))
      : NaN;
  const rIsco = kerrIscoRadius(absA, prograde, M);
  return { E, Lz, omega, vLnrf, stable: r >= rIsco - 1e-10 * M, bindingEnergy: 1 - E };
}

/**
 * Equatorial timelike effective potential V_eff(r; L_z, a, M) = V_+(r) such that radial motion
 * (dr/dτ)² ≥ 0 for future-directed particles requires E ≥ V_eff(r).
 * Derived from R(r) = α E² − 2β E + γ = α (E − V_+)(E − V_−) with exact non-cancelling discriminant
 *   β² − α γ = Δ r² (α + r² L_z²),   α = r⁴ + a² r² + 2 M a² r,   β = 2 M a r L_z.
 * Reduces to √[(1 − 2M/r)(1 + L_z²/r²)] as a → 0, and approaches Ω_H L_z at r → r_+.
 * Returns NaN for r < r_+.
 * References: MTW (1973) §33.5 eq. (33.36); Chandrasekhar (1983) ch. 7 §61.
 */
export function kerrEffPotential(r: number, Lz: number, a: number, M = 1): number {
  const r2 = r * r;
  const a2 = a * a;
  const delta = r2 - 2 * M * r + a2;
  if (delta < -1e-12 * M * M) return NaN;
  const deltaSafe = Math.max(0, delta);
  const alpha = r2 * r2 + a2 * r2 + 2 * M * a2 * r;
  const beta = 2 * M * a * r * Lz;
  const disc = Math.sqrt(Math.max(0, deltaSafe * r2 * (alpha + r2 * Lz * Lz)));
  return (beta + disc) / alpha;
}

/**
 * Carter radial potential R(r) = [E(r²+a²) − a L_z]² − Δ [μ² r² + (L_z − aE)² + Q].
 * Along a geodesic, Σ² (dr/dλ)² = R(r). μ = 1 for timelike, μ = 0 for null.
 * References: Carter (1968); MTW (1973) eq. (33.32b); Chandrasekhar (1983) ch. 7 §62.
 */
export function kerrRadialPotential(
  r: number,
  E: number,
  Lz: number,
  Q: number,
  a: number,
  mu: 0 | 1 = 1,
  M = 1,
): number {
  const r2 = r * r;
  const a2 = a * a;
  const delta = r2 - 2 * M * r + a2;
  const P = E * (r2 + a2) - a * Lz;
  const K = Q + (Lz - a * E) * (Lz - a * E);
  return P * P - delta * (mu * mu * r2 + K);
}

/**
 * Carter polar potential Θ(θ) = Q − cos²θ [a²(μ² − E²) + L_z² / sin²θ].
 * Along a geodesic, Σ² (dθ/dλ)² = Θ(θ).
 * References: Carter (1968); MTW (1973) eq. (33.32a); Chandrasekhar (1983) ch. 7 §62.
 */
export function kerrPolarPotential(
  theta: number,
  E: number,
  Lz: number,
  Q: number,
  a: number,
  mu: 0 | 1 = 1,
): number {
  const cosTh = Math.cos(theta);
  const sinTh = Math.sin(theta);
  const lzTerm = Lz === 0 ? 0 : (Lz * Lz) / (sinTh * sinTh);
  return Q - cosTh * cosTh * (a * a * (mu * mu - E * E) + lzTerm);
}

/**
 * Carter constant Q = p_θ² + cos²θ [a²(μ² − E²) + L_z² / sin²θ] evaluated from polar state.
 * Reference: Carter (1968); Chandrasekhar (1983) ch. 7 §62 eq. (180).
 */
export function kerrCarterConstant(
  theta: number,
  pTheta: number,
  E: number,
  Lz: number,
  a: number,
  mu: 0 | 1 = 1,
): number {
  const cosTh = Math.cos(theta);
  const sinTh = Math.sin(theta);
  const lzTerm = Lz === 0 ? 0 : (Lz * Lz) / (sinTh * sinTh);
  return pTheta * pTheta + cosTh * cosTh * (a * a * (mu * mu - E * E) + lzTerm);
}

/**
 * Carter constant Q recovered independently from the radial state (r, p_r):
 *   Q_r = ([E(r²+a²) − a L_z]² − Δ² p_r²) / Δ − μ² r² − (L_z − aE)².
 * Useful for verifying numerical conservation of Q even on equatorial orbits where Q_θ ≡ 0.
 */
export function kerrCarterFromRadial(
  r: number,
  pR: number,
  E: number,
  Lz: number,
  a: number,
  mu: 0 | 1 = 1,
  M = 1,
): number {
  const r2 = r * r;
  const a2 = a * a;
  const delta = r2 - 2 * M * r + a2;
  const P = E * (r2 + a2) - a * Lz;
  return (P * P - delta * delta * pR * pR) / delta - mu * mu * r2 - (Lz - a * E) * (Lz - a * E);
}

/**
 * Geodesic Hamiltonian H = (1/2) g^{μν} p_μ p_ν with p_t = −E, p_φ = L_z.
 * Exact on-shell value: H = −1/2 for timelike (μ = 1), H = 0 for null (μ = 0).
 */
export function kerrHamiltonian(
  r: number,
  theta: number,
  pR: number,
  pTheta: number,
  E: number,
  Lz: number,
  a: number,
  M = 1,
): number {
  const r2 = r * r;
  const a2 = a * a;
  const sinTh = Math.sin(theta);
  const cosTh = Math.cos(theta);
  const sigma = r2 + a2 * cosTh * cosTh;
  const delta = r2 - 2 * M * r + a2;
  const P = E * (r2 + a2) - a * Lz;
  const angTerm = Lz === 0 ? -a * E * sinTh : Lz / sinTh - a * E * sinTh;
  const F = delta * pR * pR + pTheta * pTheta - (P * P) / delta + angTerm * angTerm;
  return F / (2 * sigma);
}

// ── LNRF (ZAMO) launch initial conditions ───────────────────────────────────

export interface KerrLaunchState {
  E: number;
  Lz: number;
  Q: number;
  pR: number;
  pTheta: number;
  gamma: number;
  speed: number;
}

/**
 * Convert a timelike (μ = 1) particle launch at Boyer–Lindquist (r0, θ0) with 3-velocity
 * (vR, vTheta, vPhi) measured in the Locally Non-Rotating Frame (LNRF / ZAMO, |v| < 1)
 * into conserved constants (E, L_z, Q) and initial canonical momenta (p_r, p_θ).
 * Reference: Bardeen, Press & Teukolsky (1972) §III eqs. (3.1)–(3.3).
 */
export function kerrLnrfLaunch(
  r0: number,
  theta0: number,
  vR: number,
  vTheta: number,
  vPhi: number,
  a: number,
  M = 1,
): KerrLaunchState {
  const v2 = vR * vR + vTheta * vTheta + vPhi * vPhi;
  if (v2 >= 1) throw new RangeError(`LNRF launch speed must satisfy |v| < 1 (got ${Math.sqrt(v2)})`);
  const g = 1 / Math.sqrt(1 - v2);
  const m = kerrMetric(r0, theta0, a, M);
  const sinTh = Math.sin(theta0);
  const eNu = Math.sqrt((m.sigma * m.delta) / m.A);
  const ePsi = Math.sqrt(m.A / m.sigma) * sinTh;
  const eMu1 = Math.sqrt(m.sigma / m.delta);
  const eMu2 = Math.sqrt(m.sigma);

  const Lz = ePsi * g * vPhi;
  const E = eNu * g + m.omega * Lz;
  const pR = eMu1 * g * vR;
  const pTheta = eMu2 * g * vTheta;
  const Q = kerrCarterConstant(theta0, pTheta, E, Lz, a, 1);

  return { E, Lz, Q, pR, pTheta, gamma: g, speed: Math.sqrt(v2) };
}

/**
 * Convert a null (photon, μ = 0) launch at (r0, θ0) along LNRF spatial direction (dirR, dirTheta, dirPhi)
 * (automatically normalized, with locally measured photon energy p^(t) = 1) into (E, L_z, Q, p_r, p_θ).
 * Reference: Bardeen, Press & Teukolsky (1972) §III eqs. (3.1)–(3.3).
 */
export function kerrNullLaunch(
  r0: number,
  theta0: number,
  dirR: number,
  dirTheta: number,
  dirPhi: number,
  a: number,
  M = 1,
): { E: number; Lz: number; Q: number; pR: number; pTheta: number } {
  const norm = Math.hypot(dirR, dirTheta, dirPhi) || 1;
  const nR = dirR / norm;
  const nTh = dirTheta / norm;
  const nPhi = dirPhi / norm;
  const m = kerrMetric(r0, theta0, a, M);
  const sinTh = Math.sin(theta0);
  const eNu = Math.sqrt((m.sigma * m.delta) / m.A);
  const ePsi = Math.sqrt(m.A / m.sigma) * sinTh;
  const eMu1 = Math.sqrt(m.sigma / m.delta);
  const eMu2 = Math.sqrt(m.sigma);

  const Lz = ePsi * nPhi;
  const E = eNu + m.omega * Lz;
  const pR = eMu1 * nR;
  const pTheta = eMu2 * nTh;
  const Q = kerrCarterConstant(theta0, pTheta, E, Lz, a, 0);

  return { E, Lz, Q, pR, pTheta };
}

// ── Boyer–Lindquist Hamiltonian geodesic integrator (DOPRI5, float64) ───────

export interface KerrGeodesicParams {
  /** Spin parameter a (|a| < M for integration; geometric units G = c = 1). */
  a: number;
  /** Mass M (default 1). */
  M?: number;
  /** Particle rest mass μ: 1 for timelike (λ = τ proper time), 0 for null (photon). */
  mu?: 0 | 1;
  /** Conserved specific energy E = −p_t. */
  E: number;
  /** Conserved axial angular momentum L_z = p_φ [M]. */
  Lz: number;
  /** Initial Boyer–Lindquist radius r0 > r_+ [M]. */
  r0: number;
  /** Initial polar angle θ0 ∈ (0, π) [rad] (default π/2 = equatorial). */
  theta0?: number;
  /** Initial azimuth φ0 [rad] (default 0). */
  phi0?: number;
  /** Initial canonical radial momentum p_r(0). If omitted, computed from Q and rSign. */
  pR0?: number;
  /** Initial canonical polar momentum p_θ(0). If omitted, computed from Q and thetaSign. */
  pTheta0?: number;
  /** Carter constant Q (used only if pR0 or pTheta0 is omitted; default 0). */
  Q?: number;
  /** Initial radial sign (+1 outward, −1 inward) when pR0 is omitted (default −1). */
  rSign?: 1 | -1;
  /** Initial polar sign (+1 increasing θ, −1 decreasing θ) when pTheta0 is omitted (default +1). */
  thetaSign?: 1 | -1;
  /** Maximum affine parameter span λ_max (proper time τ_max for timelike) [M]. */
  lambdaMax: number;
  /** Number of output sample intervals (default 2000). */
  samples?: number;
  /** Relative tolerance for DOPRI5 (default 1e-11). */
  rtol?: number;
  /** Absolute tolerance for DOPRI5 (default 1e-13). */
  atol?: number;
  /** Stop when r ≤ r_+ + horizonMargin (default 0.002 M). */
  horizonMargin?: number;
  /** Stop as escaped when r ≥ escapeRadius (default 1e4 M). */
  escapeRadius?: number;
}

export interface KerrGeodesicSample {
  /** Affine parameter λ (= proper time τ for timelike geodesics) [M]. */
  lambda: number;
  /** Boyer–Lindquist coordinate time t [M]. */
  t: number;
  /** Boyer–Lindquist radius r [M]. */
  r: number;
  /** Boyer–Lindquist polar angle θ [rad]. */
  theta: number;
  /** Boyer–Lindquist azimuth φ [rad]. */
  phi: number;
  /** Canonical radial momentum p_r. */
  pR: number;
  /** Canonical polar momentum p_θ [M]. */
  pTheta: number;
  /** Coordinate-time dilation dt/dλ along the geodesic. */
  dtDlambda: number;
}

export interface KerrGeodesicResult {
  E: number;
  Lz: number;
  Q0: number;
  a: number;
  M: number;
  mu: 0 | 1;
  samples: KerrGeodesicSample[];
  plunged: boolean;
  escaped: boolean;
  /** Maximum |H(λ) − (−μ²/2)| across all samples (norm conservation). */
  maxHamiltonianErr: number;
  /** Maximum |Q(λ) − Q0| across both polar and radial Carter constant formulas. */
  maxCarterErr: number;
  /** Maximum |E_cov(λ) − E| reconstructed from −(g_{tt} u^t + g_{tφ} u^φ). */
  maxEnergyErr: number;
  /** Maximum |L_{z,cov}(λ) − L_z| reconstructed from g_{tφ} u^t + g_{φφ} u^φ. */
  maxLzErr: number;
  /** Equatorial / radial-minimum periapsis azimuths φ [rad]. */
  periapsisAngles: number[];
  /** Mean periapsis advance Δφ per radial period (minus 2π for prograde / +2π for retrograde), or null. */
  advancePerOrbit: number | null;
}

/**
 * Right-hand side of Hamilton's equations for Kerr geodesics in Boyer–Lindquist coordinates.
 * State vector y = [t, r, θ, φ, p_r, p_θ], differentiated w.r.t. affine parameter λ.
 *
 * Uses the exact off-shell Hamiltonian H = F / (2Σ):
 *   dt/dλ = (1/Σ) [ (r²+a²) P / Δ + a(L_z − aE sin²θ) ]
 *   dr/dλ = (Δ/Σ) p_r
 *   dθ/dλ = p_θ / Σ
 *   dφ/dλ = (1/Σ) [ a P / Δ + L_z / sin²θ − aE ]
 *   dp_r/dλ = (1/Σ) [ −(r−M) p_r² + 2Er P / Δ − (r−M) P² / Δ² + 2r H ]
 *   dp_θ/dλ = (cosθ / Σ) [ L_z² / sin³θ − a² (E² + 2H) sinθ ]
 *
 * References: Carter (1968); Chandrasekhar (1983) ch. 7 §62; MTW (1973) §33.5.
 */
export function kerrHamiltonianDeriv(E: number, Lz: number, a: number, M = 1): Deriv {
  const a2 = a * a;
  return (_lam, y, d) => {
    const r = y[1];
    const th = y[2];
    const pR = y[4];
    const pTh = y[5];

    const r2 = r * r;
    const sinTh = Math.sin(th);
    const cosTh = Math.cos(th);
    const sin2 = sinTh * sinTh;
    const sigma = r2 + a2 * cosTh * cosTh;
    const rawDelta = r2 - 2 * M * r + a2;
    // Guard unphysical trial overshoots inside r_+ during adaptive step rejection
    const delta = rawDelta > 1e-14 ? rawDelta : 1e-14;
    const invSigma = 1 / sigma;
    const invDelta = 1 / delta;

    const r2a2 = r2 + a2;
    const P = E * r2a2 - a * Lz;

    let angTerm: number;
    let lzOverSin2: number;
    let lz2OverSin3: number;
    if (Lz === 0) {
      angTerm = -a * E * sinTh;
      lzOverSin2 = 0;
      lz2OverSin3 = 0;
    } else {
      const sSafe = Math.abs(sinTh) > 1e-12 ? sinTh : (sinTh >= 0 ? 1e-12 : -1e-12);
      const invS = 1 / sSafe;
      const invS2 = invS * invS;
      angTerm = Lz * invS - a * E * sinTh;
      lzOverSin2 = Lz * invS2;
      lz2OverSin3 = Lz * Lz * invS2 * invS;
    }

    const F = delta * pR * pR + pTh * pTh - P * P * invDelta + angTerm * angTerm;
    const H = 0.5 * F * invSigma;

    d[0] = invSigma * (r2a2 * P * invDelta + a * (Lz - a * E * sin2));
    d[1] = delta * pR * invSigma;
    d[2] = pTh * invSigma;
    d[3] = invSigma * (a * P * invDelta + lzOverSin2 - a * E);
    const rMinusM = r - M;
    d[4] =
      invSigma *
      (-rMinusM * pR * pR + 2 * E * r * P * invDelta - rMinusM * P * P * invDelta * invDelta + 2 * r * H);
    d[5] = cosTh * invSigma * (lz2OverSin3 - a2 * (E * E + 2 * H) * sinTh);
  };
}

/**
 * Integrate a timelike (μ = 1) or null (μ = 0) Kerr geodesic in Boyer–Lindquist coordinates
 * using float64 adaptive DOPRI5. Records trajectory samples and live conservation diagnostics
 * for H, Carter constant Q (both polar and radial evaluations), E and L_z.
 */
export function integrateKerrGeodesic(params: KerrGeodesicParams): KerrGeodesicResult {
  const M = params.M ?? 1;
  const a = params.a;
  const mu: 0 | 1 = params.mu ?? 1;
  const E = params.E;
  const Lz = params.Lz;
  const r0 = params.r0;
  const theta0 = params.theta0 ?? Math.PI / 2;
  const phi0 = params.phi0 ?? 0;
  const { outer: rPlus } = kerrHorizons(a, M);
  const horizonMargin = params.horizonMargin ?? 0.002 * M;
  const rStop = rPlus + horizonMargin;
  const escapeRadius = params.escapeRadius ?? 1e4 * M;
  const samplesN = Math.max(10, Math.round(params.samples ?? 2000));
  const rtol = params.rtol ?? 1e-11;
  const atol = params.atol ?? 1e-13;

  let pR0: number;
  let pTheta0: number;
  let Q0: number;

  if (params.pR0 !== undefined && params.pTheta0 !== undefined) {
    pR0 = params.pR0;
    pTheta0 = params.pTheta0;
    Q0 = kerrCarterConstant(theta0, pTheta0, E, Lz, a, mu);
  } else {
    Q0 = params.Q ?? 0;
    const delta0 = r0 * r0 - 2 * M * r0 + a * a;
    if (params.pTheta0 !== undefined) {
      pTheta0 = params.pTheta0;
      Q0 = kerrCarterConstant(theta0, pTheta0, E, Lz, a, mu);
    } else {
      const Th0 = kerrPolarPotential(theta0, E, Lz, Q0, a, mu);
      pTheta0 = (params.thetaSign ?? 1) * Math.sqrt(Math.max(0, Th0));
    }
    if (params.pR0 !== undefined) {
      pR0 = params.pR0;
    } else {
      const R0 = kerrRadialPotential(r0, E, Lz, Q0, a, mu, M);
      pR0 = ((params.rSign ?? -1) * Math.sqrt(Math.max(0, R0))) / delta0;
    }
  }

  const f = kerrHamiltonianDeriv(E, Lz, a, M);
  const y0 = new Float64Array([0, r0, theta0, phi0, pR0, pTheta0]);
  const dTmp = new Float64Array(6);
  const targetH = -0.5 * mu * mu;

  const evalSample = (lam: number, state: Float64Array) => {
    f(lam, state, dTmp);
    const sample: KerrGeodesicSample = {
      lambda: lam,
      t: state[0],
      r: state[1],
      theta: state[2],
      phi: state[3],
      pR: state[4],
      pTheta: state[5],
      dtDlambda: dTmp[0],
    };
    const m = kerrMetric(sample.r, sample.theta, a, M);
    const Hval = kerrHamiltonian(sample.r, sample.theta, sample.pR, sample.pTheta, E, Lz, a, M);
    const Qpol = kerrCarterConstant(sample.theta, sample.pTheta, E, Lz, a, mu);
    const Qrad = kerrCarterFromRadial(sample.r, sample.pR, E, Lz, a, mu, M);
    const Ecov = -(m.gtt * dTmp[0] + m.gtphi * dTmp[3]);
    const Lzcov = m.gtphi * dTmp[0] + m.gphiphi * dTmp[3];
    return {
      sample,
      hErr: Math.abs(Hval - targetH),
      qErr: Math.max(Math.abs(Qpol - Q0), Math.abs(Qrad - Q0)),
      eErr: Math.abs(Ecov - E),
      lErr: Math.abs(Lzcov - Lz),
    };
  };

  const first = evalSample(0, y0);
  const out: KerrGeodesicSample[] = [first.sample];
  let maxHamiltonianErr = first.hErr;
  let maxCarterErr = first.qErr;
  let maxEnergyErr = first.eErr;
  let maxLzErr = first.lErr;

  let y: Float64Array = y0;
  let lam = 0;
  const dLam = params.lambdaMax / samplesN;
  let plunged = r0 <= rStop;
  let escaped = r0 >= escapeRadius;

  if (!plunged && !escaped) {
    for (let k = 1; k <= samplesN; k++) {
      const targetLam = k * dLam;
      const res = dopri5(f, lam, y, targetLam, {
        rtol,
        atol,
        hMax: Math.max(dLam, 0.5 * M),
        stop: (_t, s) => s[1] <= rStop || s[1] >= escapeRadius || !Number.isFinite(s[1]),
      });
      y = res.y;
      lam = res.t;
      if (!Number.isFinite(y[1])) {
        plunged = true;
        break;
      }
      if (y[1] >= escapeRadius) {
        escaped = true;
        break;
      }
      const ev = evalSample(lam, y);
      out.push(ev.sample);
      if (ev.hErr > maxHamiltonianErr) maxHamiltonianErr = ev.hErr;
      if (ev.qErr > maxCarterErr) maxCarterErr = ev.qErr;
      if (ev.eErr > maxEnergyErr) maxEnergyErr = ev.eErr;
      if (ev.lErr > maxLzErr) maxLzErr = ev.lErr;
      if (y[1] <= rStop) {
        plunged = true;
        break;
      }
    }
  }

  // Periapsis angles from local minima of r (parabolic refinement)
  const peri: number[] = [];
  for (let k = 1; k < out.length - 1; k++) {
    if (out[k].r < out[k - 1].r && out[k].r <= out[k + 1].r) {
      const rm = out[k - 1].r;
      const rc = out[k].r;
      const rp = out[k + 1].r;
      const den = rm - 2 * rc + rp;
      const off = den !== 0 ? (0.5 * (rm - rp)) / den : 0;
      const dphiLocal = out[k + 1].phi - out[k - 1].phi;
      peri.push(out[k].phi + off * 0.5 * dphiLocal);
    }
  }
  let advancePerOrbit: number | null = null;
  if (peri.length >= 2) {
    const meanDeltaPhi = (peri[peri.length - 1] - peri[0]) / (peri.length - 1);
    const sign = meanDeltaPhi >= 0 ? 1 : -1;
    advancePerOrbit = meanDeltaPhi - sign * 2 * Math.PI;
  }

  return {
    E,
    Lz,
    Q0,
    a,
    M,
    mu,
    samples: out,
    plunged,
    escaped,
    maxHamiltonianErr,
    maxCarterErr,
    maxEnergyErr,
    maxLzErr,
    periapsisAngles: peri,
    advancePerOrbit,
  };
}
