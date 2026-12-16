/**
 * Unit and analytical verification tests for Kerr spacetime (Boyer–Lindquist, float64).
 *
 * Every reference value cites its primary source:
 *  - [BPT72] Bardeen, J. M., Press, W. H. & Teukolsky, S. A. (1972). ApJ 178, 347–370.
 *  - [Ch83]  Chandrasekhar, S. (1983). "The Mathematical Theory of Black Holes." Oxford Univ. Press, ch. 7.
 *  - [MTW73] Misner, C. W., Thorne, K. S. & Wheeler, J. A. (1973). "Gravitation." W. H. Freeman, ch. 33.
 *  - [C68]   Carter, B. (1968). Phys. Rev. 174, 1559–1571.
 *  - [CKP94] Cutler, C., Kennefick, D. & Poisson, E. (1994). Phys. Rev. D 50, 3816.
 */
import { describe, it, expect } from 'vitest';
import {
  kerrMetric,
  kerrHorizons,
  kerrErgosphere,
  kerrHorizonOmega,
  kerrFrameDragging,
  kerrIscoRadius,
  kerrPhotonOrbitRadius,
  kerrPhotonImpactParam,
  kerrMarginallyBound,
  kerrCircularOrbit,
  kerrEffPotential,
  kerrRadialPotential,
  kerrLnrfLaunch,
  kerrNullLaunch,
  integrateKerrGeodesic,
  // Existing Schwarzschild functions for exact a → 0 comparison
  effPotentialTimelike,
  circularOrbitEL,
  orbitConstantsFromPE,
  integrateOrbit,
  periapsisAdvanceExact,
  lightDeflectionExact,
  SHADOW_B_M,
} from '../src';

describe('Kerr analytic characteristic radii and surfaces ([BPT72], [Ch83], [MTW73])', () => {
  it('horizons r_± = M ± √(M² − a²) and horizon angular velocity Ω_H = a/(2Mr_+) ([MTW73] §33.2, [BPT72] eq. 2.5)', () => {
    // a = 0 (Schwarzschild): r_+ = 2M, r_- = 0, Ω_H = 0 ([MTW73] §33.2)
    expect(kerrHorizons(0)).toEqual({ outer: 2, inner: 0 });
    expect(kerrHorizonOmega(0)).toBe(0);

    // a = 0.6 M: √(1 - 0.36) = 0.8 → r_+ = 1.8 M, r_- = 0.2 M, Ω_H = 0.6 / 3.6 = 1/6 ([MTW73] §33.2)
    const h06 = kerrHorizons(0.6);
    expect(h06.outer).toBeCloseTo(1.8, 15);
    expect(h06.inner).toBeCloseTo(0.2, 15);
    expect(kerrHorizonOmega(0.6)).toBeCloseTo(1 / 6, 15);

    // a = 0.8 M: √(1 - 0.64) = 0.6 → r_+ = 1.6 M, r_- = 0.4 M, Ω_H = 0.8 / 3.2 = 1/4 ([MTW73] §33.2)
    const h08 = kerrHorizons(0.8);
    expect(h08.outer).toBeCloseTo(1.6, 15);
    expect(h08.inner).toBeCloseTo(0.4, 15);
    expect(kerrHorizonOmega(0.8)).toBeCloseTo(0.25, 15);

    // Extremal a = M: r_+ = r_- = M, Ω_H = 1/(2M) ([BPT72] §II)
    expect(kerrHorizons(1)).toEqual({ outer: 1, inner: 1 });
    expect(kerrHorizonOmega(1)).toBeCloseTo(0.5, 15);
  });

  it('ergosphere r_erg(θ) = M + √(M² − a² cos²θ) equals 2M at equator and r_+ at poles ([MTW73] eq. 33.3)', () => {
    for (const a of [0, 0.5, 0.9, 0.998, 1]) {
      expect(kerrErgosphere(Math.PI / 2, a).outer).toBeCloseTo(2, 15);
      expect(kerrErgosphere(0, a).outer).toBeCloseTo(kerrHorizons(a).outer, 15);
      expect(kerrErgosphere(Math.PI, a).outer).toBeCloseTo(kerrHorizons(a).outer, 15);
    }
    // At θ = π/3 (cos θ = 1/2), a = 0.8 M: r_erg = 1 + √(1 − 0.64/4) = 1 + √0.84 ([MTW73] eq. 33.3)
    expect(kerrErgosphere(Math.PI / 3, 0.8).outer).toBeCloseTo(1 + Math.sqrt(0.84), 15);
  });

  it('ISCO prograde and retrograde match [BPT72] eq. (2.21) and radial inflection R = R′ = R″ = 0', () => {
    // Exact boundary values ([BPT72] §II, eq. 2.21):
    // a = 0 → 6M (prograde & retrograde); a = 1 → 1M (prograde), 9M (retrograde)
    expect(kerrIscoRadius(0, true)).toBeCloseTo(6, 13);
    expect(kerrIscoRadius(0, false)).toBeCloseTo(6, 13);
    expect(kerrIscoRadius(1, true)).toBeCloseTo(1, 12);
    expect(kerrIscoRadius(1, false)).toBeCloseTo(9, 13);

    // Extremal binding efficiencies ([BPT72] §II, p. 354):
    // a = 0: 1 − √(8/9) ≈ 0.057191; a = 1 prograde: 1 − 1/√3 ≈ 0.422650; a = 1 retrograde: 1 − 5/(3√3) ≈ 0.037750
    expect(kerrCircularOrbit(6, 0, true)!.bindingEnergy).toBeCloseTo(1 - Math.sqrt(8 / 9), 14);
    expect(kerrCircularOrbit(9, 1, false)!.E).toBeCloseTo(5 / (3 * Math.sqrt(3)), 14);
    expect(kerrCircularOrbit(9, 1, false)!.bindingEnergy).toBeCloseTo(1 - 5 / (3 * Math.sqrt(3)), 14);
    // Near-extremal prograde ISCO efficiency approaches 1 − 1/√3 as (1 − a/M)^{1/3} ([BPT72] §II, p. 354)
    const aNearExt = 1 - 1e-12;
    const rIscoNearExt = kerrIscoRadius(aNearExt, true);
    expect(kerrCircularOrbit(rIscoNearExt, aNearExt, true)!.E).toBeCloseTo(1 / Math.sqrt(3), 3);

    // Exact analytic check for intermediate spins via the inflection condition R(r) = R'(r) = R''(r) = 0
    // ([BPT72] eq. 2.11, [Ch83] ch. 7 §61):
    for (const a of [0.25, 0.5, 0.8, 0.95]) {
      for (const pro of [true, false]) {
        const rI = kerrIscoRadius(a, pro);
        const orb = kerrCircularOrbit(rI, a, pro)!;
        expect(orb).not.toBeNull();
        const R = (r: number) => kerrRadialPotential(r, orb.E, orb.Lz, 0, a, 1, 1);
        // Q = 0, M = μ = 1: R = (E² − 1)r⁴ + 2r³ + [a²(E² − 1) − L²]r² + 2(aE − L)²r, differentiated by hand
        // (finite differences at h = 1e-4 only carry ~1e-8 and ~1e-5 here because of round-off).
        const e1 = orb.E * orb.E - 1;
        const k2 = a * a * e1 - orb.Lz * orb.Lz, k1 = 2 * (a * orb.E - orb.Lz) ** 2;
        expect(R(rI * 1.3)).toBeCloseTo(e1 * (rI * 1.3) ** 4 + 2 * (rI * 1.3) ** 3 + k2 * (rI * 1.3) ** 2 + k1 * rI * 1.3, 10);
        const dR = 4 * e1 * rI ** 3 + 6 * rI * rI + 2 * k2 * rI + k1;
        const d2R = 12 * e1 * rI * rI + 12 * rI + 2 * k2;
        expect(Math.abs(R(rI))).toBeLessThan(1e-10);
        expect(Math.abs(dR)).toBeLessThan(1e-8);
        expect(Math.abs(d2R)).toBeLessThan(1e-9);
      }
    }

    // Standard astrophysical spin a = 0.998 M (Thorne 1974, ApJ 191, 507): r_ISCO+ ≈ 1.237 M, η ≈ 32.1%
    const rThorne = kerrIscoRadius(0.998, true);
    expect(rThorne).toBeCloseTo(1.23697, 4);
    expect(kerrCircularOrbit(rThorne, 0.998, true)!.bindingEnergy).toBeCloseTo(0.3207, 3);
  });

  it('equatorial photon orbits and critical impact parameters match [BPT72] eq. (2.18) and [Ch83] ch. 7 §63', () => {
    // Exact values ([BPT72] eq. 2.18; [Ch83] §63):
    // a = 0 → r_ph = 3M, ξ_c = ±3√3 M
    expect(kerrPhotonOrbitRadius(0, true)).toBeCloseTo(3, 14);
    expect(kerrPhotonOrbitRadius(0, false)).toBeCloseTo(3, 14);
    expect(kerrPhotonImpactParam(0, true)).toBeCloseTo(SHADOW_B_M, 13);
    expect(kerrPhotonImpactParam(0, false)).toBeCloseTo(-SHADOW_B_M, 13);

    // a = 1 → r_ph+ = 1M (ξ_c = +2M), r_ph- = 4M (ξ_c = −7M) ([BPT72] eq. 2.18; [Ch83] ch. 7 §63)
    expect(kerrPhotonOrbitRadius(1, true)).toBeCloseTo(1, 14);
    expect(kerrPhotonOrbitRadius(1, false)).toBeCloseTo(4, 14);
    expect(kerrPhotonImpactParam(1, true)).toBeCloseTo(2, 13);
    expect(kerrPhotonImpactParam(1, false)).toBeCloseTo(-7, 13);

    // For arbitrary spins, equatorial null circular orbits satisfy R_null(r_ph) = 0 and R'_null(r_ph) = 0 ([Ch83] §63)
    for (const a of [0.3, 0.7, 0.95]) {
      for (const pro of [true, false]) {
        const rPh = kerrPhotonOrbitRadius(a, pro);
        const xi = kerrPhotonImpactParam(a, pro);
        const Rnull = (r: number) => kerrRadialPotential(r, 1, xi, 0, a, 0, 1);
        const h = 1e-5;
        const dRnull = (Rnull(rPh + h) - Rnull(rPh - h)) / (2 * h);
        expect(Math.abs(Rnull(rPh))).toBeLessThan(1e-11);
        expect(Math.abs(dRnull)).toBeLessThan(1e-8);
      }
    }
  });

  it('marginally bound orbits match [BPT72] eq. (2.19) and give E = 1', () => {
    // a = 0 → 4M; a = 1 → 1M (prograde), (3 + 2√2)M ≈ 5.828427M (retrograde) ([BPT72] eq. 2.19)
    expect(kerrMarginallyBound(0, true)).toBeCloseTo(4, 14);
    expect(kerrMarginallyBound(0, false)).toBeCloseTo(4, 14);
    expect(kerrMarginallyBound(1, true)).toBeCloseTo(1, 14);
    expect(kerrMarginallyBound(1, false)).toBeCloseTo(3 + 2 * Math.SQRT2, 14);

    for (const a of [0.2, 0.6, 0.9]) {
      for (const pro of [true, false]) {
        const rMb = kerrMarginallyBound(a, pro);
        expect(kerrCircularOrbit(rMb, a, pro)!.E).toBeCloseTo(1, 13);
      }
    }
  });

  it('metric inverse satisfies g^{μα} g_{αν} = δ^μ_ν and frame dragging ω → Ω_H at r_+', () => {
    const a = 0.85;
    const m = kerrMetric(3.5, 1.1, a);
    expect(m.g_tt * m.gtt + m.g_tphi * m.gtphi).toBeCloseTo(1, 14);
    expect(m.g_tt * m.gtphi + m.g_tphi * m.gphiphi).toBeCloseTo(0, 14);
    expect(m.g_tphi * m.gtt + m.g_phiphi * m.gtphi).toBeCloseTo(0, 14);
    expect(m.g_tphi * m.gtphi + m.g_phiphi * m.gphiphi).toBeCloseTo(1, 14);
    expect(m.g_rr * m.grr).toBeCloseTo(1, 14);
    expect(m.g_thth * m.gthth).toBeCloseTo(1, 14);

    // At r → r_+, ω(r, θ) → Ω_H independently of θ ([BPT72] eq. 2.5)
    const { outer } = kerrHorizons(a);
    const omegaH = kerrHorizonOmega(a);
    expect(kerrFrameDragging(outer, Math.PI / 2, a)).toBeCloseTo(omegaH, 14);
    expect(kerrFrameDragging(outer, Math.PI / 4, a)).toBeCloseTo(omegaH, 14);
  });

  it('equatorial effective potential matches Schwarzschild for a = 0 and shows negative-energy states inside ergosphere', () => {
    // a = 0: V_eff(r)^2 == effPotentialTimelike(r, L)
    for (const r of [2.5, 4, 6, 12, 50]) {
      const L = 4.2;
      const vKerr = kerrEffPotential(r, L, 0);
      expect(vKerr * vKerr).toBeCloseTo(effPotentialTimelike(r, L), 13);
    }
    // Inside the ergosphere (r_+ < r < 2M), retrograde L_z < 0 admits E < 0 (Penrose process, [MTW73] §33.7)
    const a = 0.95;
    const { outer } = kerrHorizons(a);
    expect(kerrEffPotential(outer + 0.05, -6, a)).toBeLessThan(0);
    // At r = r_+, V_eff(r_+) = Ω_H L_z ([BPT72] §II)
    expect(kerrEffPotential(outer, -6, a)).toBeCloseTo(kerrHorizonOmega(a) * -6, 13);
  });
});

describe('Kerr geodesic integrator: a → 0 Schwarzschild limit ([CKP94], [MTW73])', () => {
  it('a = 0 equatorial circular orbit matches Schwarzschild circularOrbitEL', () => {
    const r = 10;
    const sc = circularOrbitEL(r);
    const kc = kerrCircularOrbit(r, 0, true)!;
    expect(kc.E).toBeCloseTo(sc.E, 14);
    expect(kc.Lz).toBeCloseTo(sc.L, 14);
  });

  it('a = 0 bound eccentric timelike geodesic matches Schwarzschild integrateOrbit & exact elliptic-integral precession ([CKP94] eq. 2.8)', () => {
    const p = 14;
    const e = 0.5;
    const { E, L } = orbitConstantsFromPE(p, e)!;
    const rApo = p / (1 - e);

    const sch = integrateOrbit(p, e, 2 * Math.PI * 5 + 1, 5000)!;
    const kerr = integrateKerrGeodesic({
      a: 0,
      mu: 1,
      E,
      Lz: L,
      r0: rApo,
      theta0: Math.PI / 2,
      pR0: 0,
      pTheta0: 0,
      lambdaMax: 2200,
      samples: 4400,
    });

    expect(kerr.plunged).toBe(false);
    expect(kerr.escaped).toBe(false);
    expect(kerr.advancePerOrbit).not.toBeNull();

    const exactAdv = periapsisAdvanceExact(p, e);
    // Matches both exact elliptic-integral formula and existing Schwarzschild Binet integrator
    expect(Math.abs(kerr.advancePerOrbit! / exactAdv - 1)).toBeLessThan(1e-5);
    expect(Math.abs(kerr.advancePerOrbit! / sch.advancePerOrbit! - 1)).toBeLessThan(1e-5);

    // Turning points match r_p = p/(1+e) and r_a = p/(1-e)
    const rs = kerr.samples.map((s) => s.r);
    expect(Math.min(...rs)).toBeCloseTo(p / (1 + e), 4);
    expect(Math.max(...rs)).toBeCloseTo(rApo, 4);
  });

  it('a = 0 null geodesic deflection matches Schwarzschild lightDeflectionExact ([MTW73] ch. 25)', () => {
    // Launch a photon inward from r0 = 500M with impact parameter b = 20M
    const r0 = 500;
    const b = 20;
    // For a = 0: sin α = b √(1 − 2/r0) / r0 (Synge 1966 / MTW ch. 25)
    const sinA = (b * Math.sqrt(1 - 2 / r0)) / r0;
    const cosA = Math.sqrt(1 - sinA * sinA);
    const launch = kerrNullLaunch(r0, Math.PI / 2, -cosA, 0, sinA, 0);
    const run = integrateKerrGeodesic({
      a: 0,
      mu: 0,
      E: launch.E,
      Lz: launch.Lz,
      r0,
      pR0: launch.pR,
      pTheta0: 0,
      lambdaMax: 2500,
      samples: 2500,
      escapeRadius: 500.0001,
    });
    expect(run.plunged).toBe(false);
    // Asymptotic deflection correction from finite r0 = 500M: Δφ_inf ≈ Δφ_finite + 2 arcsin(b / r0) - π
    const last = run.samples[run.samples.length - 1];
    const totalPhi = last.phi + 2 * Math.asin(b / r0);
    const deflection = totalPhi - Math.PI;
    const exact = lightDeflectionExact(b)!;
    // Finite-r0 asymptotic O(M/r0) correction is ~2M/r0 ≈ 0.004 rad; agree within 1e-2 rad
    expect(Math.abs(deflection - exact)).toBeLessThan(0.01);
    expect(run.maxHamiltonianErr).toBeLessThan(1e-10);
  });
});

describe('Kerr geodesic conservation of E, L_z, Carter Q and 4-velocity norm ([C68], [Ch83])', () => {
  it('conserves H = −1/2, E, L_z and Q on a strong-field equatorial Kerr orbit (a = 0.9 M)', () => {
    const a = 0.9;
    const r0 = 10;
    // Launch with sub-circular LNRF velocity to produce an eccentric precessing rosette near ISCO
    const circ = kerrCircularOrbit(r0, a, true)!;
    const launch = kerrLnrfLaunch(r0, Math.PI / 2, 0, 0, circ.vLnrf * 0.85, a);
    const res = integrateKerrGeodesic({
      a,
      mu: 1,
      E: launch.E,
      Lz: launch.Lz,
      r0,
      pR0: launch.pR,
      pTheta0: launch.pTheta,
      lambdaMax: 1200,
      samples: 2400,
    });
    expect(res.plunged).toBe(false);
    expect(res.escaped).toBe(false);
    expect(res.maxHamiltonianErr).toBeLessThan(1e-9);
    expect(res.maxCarterErr).toBeLessThan(1e-8);
    expect(res.maxEnergyErr).toBeLessThan(1e-12);
    expect(res.maxLzErr).toBeLessThan(1e-12);
  });

  it('maintains circular Kerr prograde and retrograde orbits at constant radius (a = 0.9 M)', () => {
    const a = 0.9;
    for (const [pro, r0] of [[true, 4.0], [false, 10.0]] as const) {
      const circ = kerrCircularOrbit(r0, a, pro)!;
      const res = integrateKerrGeodesic({
        a,
        mu: 1,
        E: circ.E,
        Lz: circ.Lz,
        r0,
        pR0: 0,
        pTheta0: 0,
        lambdaMax: 300,
        samples: 600,
      });
      const maxDr = Math.max(...res.samples.map((s) => Math.abs(s.r - r0)));
      expect(maxDr).toBeLessThan(1e-7);
      // Coordinate angular rate Δφ / Δt matches [BPT72] eq. (2.16) Ω = ±√M / (r^{3/2} ± a√M)
      const last = res.samples[res.samples.length - 1];
      expect(last.phi / last.t).toBeCloseTo(circ.omega, 8);
      expect(res.maxHamiltonianErr).toBeLessThan(1e-10);
      expect(res.maxCarterErr).toBeLessThan(1e-9);
    }
  });

  it('conserves E, L_z, non-zero Carter constant Q > 0 and H = −1/2 on a 3D inclined Kerr orbit (a = 0.9 M)', () => {
    const a = 0.9;
    const r0 = 10;
    const theta0 = Math.PI / 2;
    // Inclined launch from equator with polar velocity component v^(θ) = 0.16 c and azimuthal v^(φ) = 0.30 c
    const launch = kerrLnrfLaunch(r0, theta0, 0.04, 0.16, 0.30, a);
    expect(launch.Q).toBeGreaterThan(1);

    const res = integrateKerrGeodesic({
      a,
      mu: 1,
      E: launch.E,
      Lz: launch.Lz,
      r0,
      theta0,
      pR0: launch.pR,
      pTheta0: launch.pTheta,
      lambdaMax: 1500,
      samples: 3000,
    });
    expect(res.plunged).toBe(false);
    expect(res.escaped).toBe(false);
    // Polar angle oscillates symmetrically across the equatorial plane θ = π/2
    const minTh = Math.min(...res.samples.map((s) => s.theta));
    const maxTh = Math.max(...res.samples.map((s) => s.theta));
    expect(minTh).toBeLessThan(Math.PI / 2 - 0.3);
    expect(maxTh).toBeGreaterThan(Math.PI / 2 + 0.3);
    expect(minTh + maxTh).toBeCloseTo(Math.PI, 2);

    // Tolerances documented in Model Card: |ΔH| < 1e-9, |ΔQ| < 1e-8, |ΔE|, |ΔL_z| < 1e-12
    expect(res.maxHamiltonianErr).toBeLessThan(1e-9);
    expect(res.maxCarterErr).toBeLessThan(1e-8);
    expect(res.maxEnergyErr).toBeLessThan(1e-12);
    expect(res.maxLzErr).toBeLessThan(1e-12);
  });

  it('conserves H = 0, E, L_z and Q > 0 on a 3D inclined Kerr null geodesic (photon, a = 0.9 M)', () => {
    const a = 0.9;
    const r0 = 25;
    const launch = kerrNullLaunch(r0, Math.PI / 3, -0.82, 0.25, 0.51, a);
    expect(launch.Q).toBeGreaterThan(0);

    const res = integrateKerrGeodesic({
      a,
      mu: 0,
      E: launch.E,
      Lz: launch.Lz,
      r0,
      theta0: Math.PI / 3,
      pR0: launch.pR,
      pTheta0: launch.pTheta,
      lambdaMax: 120,
      samples: 1200,
    });
    expect(res.maxHamiltonianErr).toBeLessThan(1e-10);
    expect(res.maxCarterErr).toBeLessThan(1e-9);
    expect(res.maxEnergyErr).toBeLessThan(1e-12);
    expect(res.maxLzErr).toBeLessThan(1e-12);
  });

  it('demonstrates asymmetric photon capture between prograde (b_c ≈ 2M) and retrograde (b_c ≈ 7M) for high spin ([Ch83] §63)', () => {
    // At a = 0.99 M: prograde ξ_c ≈ 2.25 M, retrograde ξ_c ≈ −6.98 M.
    // A photon with |b| = 4M escapes on the prograde side (4 > ξ_c+) but is captured on the retrograde side (4 < |ξ_c-|).
    const a = 0.99;
    const r0 = 60;
    const b = 4.0;
    const m = kerrMetric(r0, Math.PI / 2, a);
    const eNu = Math.sqrt((m.sigma * m.delta) / m.A);
    const ePsi = Math.sqrt(m.A / m.sigma);

    // Choose LNRF sinα so L_z/E = ±b (using L_z = e^ψ sinα, E = e^ν + ω L_z → sinα = b e^ν / (e^ψ (1 − ω b)))
    const runSide = (signedB: number) => {
      const sinA = (signedB * eNu) / (ePsi * (1 - m.omega * signedB));
      const cosA = Math.sqrt(1 - sinA * sinA);
      const launch = kerrNullLaunch(r0, Math.PI / 2, -cosA, 0, sinA, a);
      return integrateKerrGeodesic({
        a,
        mu: 0,
        E: launch.E,
        Lz: launch.Lz,
        r0,
        pR0: launch.pR,
        pTheta0: 0,
        lambdaMax: 250,
        samples: 1500,
        escapeRadius: 70,
      });
    };

    const proRun = runSide(+b);
    const retRun = runSide(-b);
    expect(proRun.plunged).toBe(false);
    expect(retRun.plunged).toBe(true);
  });
});
