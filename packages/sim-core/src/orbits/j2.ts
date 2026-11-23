/**
 * First-order secular J2 orbital perturbations and 3D J2 acceleration (Earth / oblate primaries).
 *
 * Formulas & sources:
 *  - Secular nodal precession Ω̇, apsidal precession ω̇, mean-anomaly drift Ṁ₀:
 *    Vallado, D. A. (2013), "Fundamentals of Astrodynamics and Applications", 4th ed., §9.6.1
 *    (Eqs. 9-37, 9-41, 9-42); Curtis, H. D. (2020), "Orbital Mechanics for Engineering Students",
 *    4th ed., §4.7 (Eqs. 4.49–4.50).
 *  - Sun-synchronous orbit condition:
 *    Vallado 4th ed., §11.4.1 (Eq. 11-11); Curtis 4th ed., §4.7.
 *  - Cartesian J2 perturbing acceleration and potential:
 *    Vallado 4th ed., §8.6.1 (Eq. 8-24); Curtis 4th ed., §10.6 (Eq. 10.30).
 *  - Classical elements to Cartesian state (COE2RV):
 *    Vallado 4th ed., §2.6, Algorithm 10.
 *
 * Units: SI throughout (metres [m], seconds [s], radians [rad]) unless a field name explicitly
 * states otherwise (e.g. Deg, DegDay, Km). All computations are float64.
 */
import {
  GM_EARTH,
  J2_EARTH,
  R_EARTH,
  SECONDS_PER_DAY,
  SIDEREAL_YEAR_DAYS,
} from '../units/constants';
import { RAD, TWO_PI } from '../units/convert';
import { dopri5 } from '../math/ode';
import type { Vec3 } from '../math/vec';
import { perifocalToFrame } from './kepler';

/**
 * Target nodal precession rate for an Earth Sun-synchronous orbit [rad/s],
 * using Earth's sidereal year from the Astronomical Almanac (SIDEREAL_YEAR_DAYS in constants.ts):
 *   Ω̇_SS = 2π / (365.256363004 × 86400) ≈ 1.9909866e-7 rad/s ≈ 0.985609 deg/day.
 * Note: using the tropical year (365.24219 d, 0.985647 deg/day) shifts SSO inclination by < 0.0004°.
 */
export const SUN_SYNC_OMEGA_DOT_RAD_S = TWO_PI / (SIDEREAL_YEAR_DAYS * SECONDS_PER_DAY);

/**
 * Critical inclination where first-order J2 apsidal precession vanishes (4 − 5 sin²i = 0):
 *   i_crit = arcsin(√(4/5)) ≈ 63.43494882° (prograde) and 180° − i_crit ≈ 116.56505118° (retrograde).
 */
export const CRITICAL_INCLINATION_RAD = Math.asin(Math.sqrt(4 / 5));
export const CRITICAL_INCLINATION_DEG = CRITICAL_INCLINATION_RAD * RAD;

export interface J2SecularResult {
  /** Keplerian mean motion n = √(μ/a³) [rad/s]. */
  n: number;
  /** Semi-latus rectum p = a(1 − e²) [m]. */
  p: number;
  /** Unperturbed Keplerian orbital period 2π/n [s]. */
  periodS: number;
  /** Secular nodal precession rate dΩ/dt [rad/s] (negative for prograde i < 90°). */
  omegaDotRadS: number;
  /** Secular argument-of-periapsis precession rate dω/dt [rad/s]. */
  argPerigeeDotRadS: number;
  /** First-order secular perturbation to mean anomaly rate dM₀/dt [rad/s]. */
  meanAnomaly0DotRadS: number;
  /** Secular nodal precession rate [deg/day]. */
  omegaDotDegDay: number;
  /** Secular apsidal precession rate [deg/day]. */
  argPerigeeDotDegDay: number;
  /** Draconic (nodal) period 2π / (n + dM₀/dt + dω/dt) [s]. */
  nodalPeriodS: number;
}

/**
 * First-order secular J2 rates for a bound orbit (a > 0, 0 ≤ e < 1).
 * Units: a [m], incRad [rad], mu [m³/s²], re [m], j2 [dimensionless].
 */
export function j2SecularRates(
  a: number,
  e: number,
  incRad: number,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
): J2SecularResult {
  if (!(a > 0) || !(e >= 0 && e < 1)) {
    throw new RangeError(`j2SecularRates: require a > 0 and 0 ≤ e < 1 (got a=${a}, e=${e})`);
  }
  const oneMinusE2 = 1 - e * e;
  const p = a * oneMinusE2;
  const n = Math.sqrt(mu / (a * a * a));
  const factor = j2 * n * (re / p) * (re / p);
  const ci = Math.cos(incRad);
  const si = Math.sin(incRad);

  const omegaDotRadS = -1.5 * factor * ci;
  const argPerigeeDotRadS = 0.75 * factor * (4 - 5 * si * si);
  const meanAnomaly0DotRadS = 0.75 * factor * Math.sqrt(oneMinusE2) * (3 * ci * ci - 1);

  const degPerDay = RAD * SECONDS_PER_DAY;
  const periodS = TWO_PI / n;
  const nodalRate = n + meanAnomaly0DotRadS + argPerigeeDotRadS;
  const nodalPeriodS = nodalRate > 0 ? TWO_PI / nodalRate : periodS;

  return {
    n,
    p,
    periodS,
    omegaDotRadS,
    argPerigeeDotRadS,
    meanAnomaly0DotRadS,
    omegaDotDegDay: omegaDotRadS * degPerDay,
    argPerigeeDotDegDay: argPerigeeDotRadS * degPerDay,
    nodalPeriodS,
  };
}

export interface SunSyncSolution {
  /** Required inclination [rad] (> π/2, retrograde). */
  incRad: number;
  /** Required inclination [deg]. */
  incDeg: number;
  /** cos(i) solving the first-order J2 Sun-synchronous condition. */
  cosInc: number;
  /** Keplerian orbital period [s]. */
  periodS: number;
  /** Mean altitude (a − R_e) [km]. */
  meanAltitudeKm: number;
  /** Perigee altitude (a(1 − e) − R_e) [km]. */
  perigeeAltitudeKm: number;
  /** Apogee altitude (a(1 + e) − R_e) [km]. */
  apogeeAltitudeKm: number;
}

/**
 * Inclination required for a Sun-synchronous orbit at semi-major axis a [m] and eccentricity e.
 * Returns null if no solution exists (|cos i| > 1, i.e. orbit is too high for J2 alone).
 */
export function sunSynchronousInclination(
  a: number,
  e = 0,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
  targetRateRadS = SUN_SYNC_OMEGA_DOT_RAD_S,
): SunSyncSolution | null {
  if (!(a > 0) || !(e >= 0 && e < 1)) {
    throw new RangeError(`sunSynchronousInclination: require a > 0 and 0 ≤ e < 1 (got a=${a}, e=${e})`);
  }
  const p = a * (1 - e * e);
  const n = Math.sqrt(mu / (a * a * a));
  const denom = 1.5 * j2 * n * (re / p) * (re / p);
  if (!(denom > 0)) return null;
  const cosInc = -targetRateRadS / denom;
  if (Math.abs(cosInc) > 1) return null;
  const incRad = Math.acos(cosInc);
  return {
    incRad,
    incDeg: incRad * RAD,
    cosInc,
    periodS: TWO_PI / n,
    meanAltitudeKm: (a - re) / 1000,
    perigeeAltitudeKm: (a * (1 - e) - re) / 1000,
    apogeeAltitudeKm: (a * (1 + e) - re) / 1000,
  };
}

/**
 * Maximum semi-major axis [m] for which a Sun-synchronous orbit exists at eccentricity e
 * (reached at the equatorial retrograde limit cos i = −1, i = 180°).
 */
export function sunSynchronousMaxSemiMajorAxis(
  e = 0,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
  targetRateRadS = SUN_SYNC_OMEGA_DOT_RAD_S,
): number {
  const k = (1.5 * j2 * Math.sqrt(mu) * re * re) / ((1 - e * e) * (1 - e * e) * targetRateRadS);
  return k ** (2 / 7);
}

/**
 * Cartesian J2 perturbing acceleration [m/s²] at inertial position r [m]
 * (z-axis aligned with the body's spin axis). Vallado 4th ed., Eq. (8-24).
 */
export function j2Acceleration(
  r: Vec3,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
): Vec3 {
  const [x, y, z] = r;
  const r2 = x * x + y * y + z * z;
  const rm = Math.sqrt(r2);
  const r5 = r2 * r2 * rm;
  const z2OverR2 = (z * z) / r2;
  const k = (-1.5 * j2 * mu * re * re) / r5;
  const fxy = 1 - 5 * z2OverR2;
  const fz = 3 - 5 * z2OverR2;
  return [k * x * fxy, k * y * fxy, k * z * fz];
}

/**
 * Conserved specific mechanical energy [m²/s²] in the point-mass + J2 axisymmetric potential:
 *   E = v²/2 − μ/r + (μ J₂ R_e² / (2 r³)) (3 z²/r² − 1).
 */
export function j2SpecificEnergy(
  r: Vec3,
  v: Vec3,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
): number {
  const r2 = r[0] * r[0] + r[1] * r[1] + r[2] * r[2];
  const rm = Math.sqrt(r2);
  const v2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const uKepler = -mu / rm;
  const uJ2 = ((mu * j2 * re * re) / (2 * r2 * rm)) * ((3 * r[2] * r[2]) / r2 - 1);
  return 0.5 * v2 + uKepler + uJ2;
}

/**
 * Classical orbital elements (a [m], e, i [rad], Ω [rad], ω [rad], ν [rad]) → inertial (r [m], v [m/s]).
 * Vallado 4th ed., Algorithm 10 (COE2RV).
 */
export function elementsToState(
  a: number,
  e: number,
  incRad: number,
  omegaBigRad: number,
  omegaSmallRad: number,
  nuRad: number,
  mu = GM_EARTH,
): { r: Vec3; v: Vec3 } {
  const p = a * (1 - e * e);
  const cNu = Math.cos(nuRad);
  const sNu = Math.sin(nuRad);
  const rm = p / (1 + e * cNu);
  const xp = rm * cNu;
  const yp = rm * sNu;
  const k = Math.sqrt(mu / p);
  const vxp = -k * sNu;
  const vyp = k * (e + cNu);
  return {
    r: perifocalToFrame(xp, yp, omegaBigRad, incRad, omegaSmallRad),
    v: perifocalToFrame(vxp, vyp, omegaBigRad, incRad, omegaSmallRad),
  };
}

export interface J2PropagationResult {
  r: Vec3;
  v: Vec3;
  energy0: number;
  energy1: number;
  relEnergyDrift: number;
  hz0: number;
  hz1: number;
  relHzDrift: number;
  accepted: number;
  rejected: number;
}

/**
 * Numerically propagate a 3D orbit under central gravity + J2 perturbation using adaptive DOPRI5.
 * Units: r0 [m], v0 [m/s], dt [s], mu [m³/s²], re [m].
 */
export function propagateJ2(
  r0: Vec3,
  v0: Vec3,
  dt: number,
  mu = GM_EARTH,
  re = R_EARTH,
  j2 = J2_EARTH,
  rtol = 1e-11,
  atol = 1e-9,
): J2PropagationResult {
  const y0 = new Float64Array([r0[0], r0[1], r0[2], v0[0], v0[1], v0[2]]);
  const deriv = (_t: number, y: Float64Array, d: Float64Array) => {
    const x = y[0], yy = y[1], z = y[2];
    const r2 = x * x + yy * yy + z * z;
    const rm = Math.sqrt(r2);
    const invR3 = -mu / (r2 * rm);
    const aJ2 = j2Acceleration([x, yy, z], mu, re, j2);
    d[0] = y[3];
    d[1] = y[4];
    d[2] = y[5];
    d[3] = invR3 * x + aJ2[0];
    d[4] = invR3 * yy + aJ2[1];
    d[5] = invR3 * z + aJ2[2];
  };
  const res = dopri5(deriv, 0, y0, dt, { rtol, atol, hInit: Math.min(30, Math.abs(dt) / 20 || 1) });
  const r: Vec3 = [res.y[0], res.y[1], res.y[2]];
  const v: Vec3 = [res.y[3], res.y[4], res.y[5]];
  const energy0 = j2SpecificEnergy(r0, v0, mu, re, j2);
  const energy1 = j2SpecificEnergy(r, v, mu, re, j2);
  const hz0 = r0[0] * v0[1] - r0[1] * v0[0];
  const hz1 = r[0] * v[1] - r[1] * v[0];
  return {
    r,
    v,
    energy0,
    energy1,
    relEnergyDrift: Math.abs((energy1 - energy0) / (energy0 || 1)),
    hz0,
    hz1,
    relHzDrift: Math.abs(hz0) > 1e-6 ? Math.abs((hz1 - hz0) / hz0) : Math.abs(hz1 - hz0),
    accepted: res.accepted,
    rejected: res.rejected,
  };
}

export interface J2OrbitPreset {
  id: string;
  name: { vi: string; en: string };
  /** Perigee altitude above equatorial Earth radius R_e [km]. */
  perigeeAltKm: number;
  /** Eccentricity. */
  e: number;
  /** Inclination [deg]. */
  incDeg: number;
  /** Source of nominal orbital parameters. */
  source: string;
}

/** Reference Earth orbits illustrating J2 nodal regression, SSO and critical inclination. */
export const J2_PRESETS: J2OrbitPreset[] = [
  {
    id: 'iss',
    name: { vi: 'ISS (LEO, i = 51,64°)', en: 'ISS (LEO, i = 51.64°)' },
    perigeeAltKm: 408,
    e: 0.0005,
    incDeg: 51.64,
    source: 'NASA ISS Reference (nominal ~408 km, 51.64°)',
  },
  {
    id: 'landsat8',
    name: { vi: 'Landsat 8 (Đồng bộ Mặt Trời, 705 km)', en: 'Landsat 8 (Sun-synchronous, 705 km)' },
    perigeeAltKm: 705,
    e: 0.0001,
    incDeg: 98.21,
    source: 'NASA Landsat 8 Mission Fact Sheet (705 km, 98.2° SSO)',
  },
  {
    id: 'molniya',
    name: { vi: 'Molniya (Độ nghiêng tới hạn 63,43°)', en: 'Molniya (Critical inclination 63.43°)' },
    perigeeAltKm: 500,
    e: 0.74,
    incDeg: CRITICAL_INCLINATION_DEG,
    source: 'Vallado 4th ed. §11.4.1 (12-h Molniya, i_crit = arcsin √(4/5))',
  },
  {
    id: 'gps',
    name: { vi: 'GPS (MEO, 20 184 km, 55°)', en: 'GPS (MEO, 20,184 km, 55°)' },
    perigeeAltKm: 20_183.65,
    e: 0.0,
    incDeg: 55.0,
    source: 'Ashby (2003), Living Rev. Relativity 6, 1 (a = 26,561.75 km, 55°)',
  },
  {
    id: 'polar',
    name: { vi: 'Quỹ đạo cực (600 km, i = 90°)', en: 'Polar orbit (600 km, i = 90°)' },
    perigeeAltKm: 600,
    e: 0.0,
    incDeg: 90.0,
    source: 'Idealised polar orbit (cos 90° = 0 ⇒ Ω̇ = 0)',
  },
];
