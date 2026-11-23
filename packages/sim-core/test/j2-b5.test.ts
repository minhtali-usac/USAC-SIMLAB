import { describe, it, expect } from 'vitest';
import {
  CRITICAL_INCLINATION_DEG,
  CRITICAL_INCLINATION_RAD,
  GM_EARTH,
  J2_EARTH,
  R_EARTH,
  SECONDS_PER_DAY,
  SUN_SYNC_OMEGA_DOT_RAD_S,
  degToRad,
  elementsToState,
  j2Acceleration,
  j2SecularRates,
  j2SpecificEnergy,
  propagateJ2,
  stateToElements,
  sunSynchronousInclination,
  sunSynchronousMaxSemiMajorAxis,
} from '../src';

describe('J2 secular perturbations (Vallado 4th ed. §9.6.1 & §11.4.1; Curtis 4th ed. §4.7)', () => {
  it('critical inclination i = arcsin(√(4/5)) ≈ 63.4349° gives zero apsidal precession (Molniya)', () => {
    expect(CRITICAL_INCLINATION_DEG).toBeCloseTo(63.4349488, 5);
    const a = 26_560_000; // Molniya ~12-h orbit [m]
    const res = j2SecularRates(a, 0.72, CRITICAL_INCLINATION_RAD);
    expect(Math.abs(res.argPerigeeDotRadS)).toBeLessThan(1e-18);
    expect(Math.abs(res.argPerigeeDotDegDay)).toBeLessThan(1e-12);
    // Retrograde critical inclination 180° − i_crit also gives zero apsidal drift
    const resRetro = j2SecularRates(a, 0.72, Math.PI - CRITICAL_INCLINATION_RAD);
    expect(Math.abs(resRetro.argPerigeeDotRadS)).toBeLessThan(1e-18);
  });

  it('polar orbit (i = 90°) has zero nodal precession and negative apsidal drift', () => {
    const a = R_EARTH + 600_000;
    const res = j2SecularRates(a, 0.01, Math.PI / 2);
    expect(Math.abs(res.omegaDotDegDay)).toBeLessThan(1e-13);
    expect(res.argPerigeeDotDegDay).toBeLessThan(0);
  });

  it('ISS nominal LEO (h = 408 km, i = 51.64°, NASA ISS Reference) regresses westward ~ −4.98°/day', () => {
    const a = R_EARTH + 408_000;
    const res = j2SecularRates(a, 0.0005, degToRad(51.64));
    // Vallado Eq. (9-37): -1.5 * J2 * n * (Re/p)^2 * cos(i) = -4.9774 deg/day
    expect(res.omegaDotDegDay).toBeCloseTo(-4.977, 2);
    // Prograde below critical inclination: perigee advances (+3.8 deg/day)
    expect(res.argPerigeeDotDegDay).toBeGreaterThan(3.0);
    expect(res.argPerigeeDotDegDay).toBeLessThan(4.5);
  });

  it('Landsat 8 Sun-synchronous orbit (705 km, circular, NASA Landsat 8 Fact Sheet: 98.2°)', () => {
    const a = R_EARTH + 705_000;
    const sso = sunSynchronousInclination(a, 0)!;
    expect(sso).not.toBeNull();
    // Published nominal Landsat 8 inclination is 98.2° (computed: 98.209°)
    expect(sso.incDeg).toBeCloseTo(98.21, 2);
    expect(sso.periodS / 60).toBeCloseTo(98.88, 1);
    // Substituting the solved inclination back into j2SecularRates reproduces +0.9856°/day exactly
    const check = j2SecularRates(a, 0, sso.incRad);
    expect(check.omegaDotRadS).toBeCloseTo(SUN_SYNC_OMEGA_DOT_RAD_S, 15);
    expect(check.omegaDotDegDay).toBeCloseTo(0.9856, 4);
  });

  it('SSO upper altitude limit (~5,974 km circular) returns null above maximum semi-major axis', () => {
    const aMax = sunSynchronousMaxSemiMajorAxis(0);
    expect((aMax - R_EARTH) / 1000).toBeCloseTo(5974, 0);
    expect(sunSynchronousInclination(aMax * 0.999, 0)).not.toBeNull();
    expect(sunSynchronousInclination(aMax * 1.001, 0)).toBeNull();
  });

  it('J2 Cartesian acceleration matches analytic gradient of axisymmetric potential and sign checks', () => {
    // At equator (z = 0): purely inward, magnitude (3/2) J2 μ Re² / r⁴
    const rEq = R_EARTH + 500_000;
    const aEq = j2Acceleration([rEq, 0, 0]);
    expect(aEq[0]).toBeCloseTo((-1.5 * J2_EARTH * GM_EARTH * R_EARTH * R_EARTH) / rEq ** 4, 12);
    expect(Math.abs(aEq[1])).toBe(0);
    expect(Math.abs(aEq[2])).toBe(0);
    // At pole (z = r): purely outward (+z), magnitude 3 J2 μ Re² / r⁴
    const aPole = j2Acceleration([0, 0, rEq]);
    expect(Math.abs(aPole[0])).toBe(0);
    expect(Math.abs(aPole[1])).toBe(0);
    expect(aPole[2]).toBeCloseTo((3 * J2_EARTH * GM_EARTH * R_EARTH * R_EARTH) / rEq ** 4, 12);
  });

  it('3D DOPRI5 propagation under gravity + J2 conserves E_J2 & h_z and reproduces secular Ω̇ over 10 orbits', () => {
    const a = R_EARTH + 705_000;
    const e = 0.01;
    const sso = sunSynchronousInclination(a, e)!;
    const { r: r0, v: v0 } = elementsToState(a, e, sso.incRad, 0.5, 0.2, 0, GM_EARTH);
    const rates = j2SecularRates(a, e, sso.incRad);
    const nOrbits = 10;
    const dt = nOrbits * rates.periodS;

    const prop = propagateJ2(r0, v0, dt, GM_EARTH, R_EARTH, J2_EARTH, 1e-12, 1e-10);
    // Exact invariants of the axisymmetric J2 Hamiltonian: energy and h_z
    expect(prop.relEnergyDrift).toBeLessThan(1e-10);
    expect(prop.relHzDrift).toBeLessThan(1e-10);
    expect(j2SpecificEnergy(prop.r, prop.v)).toBeCloseTo(prop.energy0, 2);

    // Compare osculating ΔΩ over 10 orbits with first-order secular prediction (short-period terms ~ O(J2) ≈ 0.06°)
    const el0 = stateToElements(r0, v0, GM_EARTH);
    const el1 = stateToElements(prop.r, prop.v, GM_EARTH);
    const dOmegaNumDeg = ((el1.Omega - el0.Omega) * 180) / Math.PI;
    const dOmegaSecDeg = (rates.omegaDotRadS * dt * 180) / Math.PI;
    expect(dOmegaNumDeg).toBeGreaterThan(0); // retrograde SSO drifts eastward
    expect(Math.abs(dOmegaNumDeg - dOmegaSecDeg)).toBeLessThan(0.05); // within short-period J2 oscillation
    expect(dt / SECONDS_PER_DAY).toBeGreaterThan(0.6);
  });
});
