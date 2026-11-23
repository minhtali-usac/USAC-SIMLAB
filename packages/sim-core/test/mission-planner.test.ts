import { describe, it, expect } from 'vitest';
import {
  AU,
  GM_EARTH,
  GM_SUN,
  MU_SUN_AU_DAY_B2,
  R_EARTH,
  SECONDS_PER_DAY,
  computeMissionPlan,
  computePorkchopGrid,
  hohmann,
  hyperbolicCaptureBurn,
  hyperbolicDepartureBurn,
  idealHohmannBetween,
} from '../src';

const KMS = AU / SECONDS_PER_DAY / 1000;

describe('Mission multi-stage patched-conic planner (Curtis 4th ed. ch. 8)', () => {
  it('Earth → Mars ideal Hohmann leg matches B2 Hohmann test exactly (2.945 + 2.649 = 5.594 km/s)', () => {
    const plan = computeMissionPlan({
      from: 'earth',
      to: 'mars',
      transferMode: 'hohmann',
      depAltKm: 200,
      jdDep: 2461358.5, // 2026-11-14
      tofDays: 259,
      tcmDvMs: 0,
      captureMode: 'orbit',
      arrAltKm: 300,
      arrEcc: 0,
      ispS: 350,
    });
    const ref = idealHohmannBetween('earth', 'mars', MU_SUN_AU_DAY_B2);
    expect(plan.valid).toBe(true);
    expect(plan.idealHohmann!.dv1Kms).toBeCloseTo(ref.dv1 * KMS, 12);
    expect(plan.idealHohmann!.dv2Kms).toBeCloseTo(ref.dv2 * KMS, 12);
    expect(plan.idealHohmann!.dvTotalKms).toBeCloseTo(ref.dvTotal * KMS, 12);
    expect(plan.idealHohmann!.dv1Kms).toBeCloseTo(2.945, 3);
    expect(plan.idealHohmann!.dv2Kms).toBeCloseTo(2.649, 3);
    expect(plan.idealHohmann!.dvTotalKms).toBeCloseTo(5.594, 3);
    expect(plan.tofDays).toBeCloseTo(258.87, 2);

    // Patched-conic LEO (200 km) → LMO (300 km circular): Oberth effect yields Δv_dep ≈ 3.611 km/s, Δv_cap ≈ 2.092 km/s
    expect(plan.stages).toHaveLength(4);
    expect(plan.stages[0].dvKms).toBe(0);
    expect(plan.stages[1].dvKms).toBeCloseTo(3.611, 3);
    expect(plan.stages[2].dvKms).toBe(0);
    expect(plan.stages[3].dvKms).toBeCloseTo(2.091, 3);
    // Cumulative Δv strictly accumulates stage by stage
    expect(plan.stages[3].cumulativeDvKms).toBeCloseTo(plan.totalDvKms, 12);
    expect(plan.totalDvKms).toBeCloseTo(plan.stages[1].dvKms + plan.stages[3].dvKms, 12);
    expect(plan.propellantFraction).toBeGreaterThan(0.7);
    expect(plan.propellantFraction).toBeLessThan(0.95);
  });

  it('elliptical capture and flyby modes reduce capture Δv monotonically; TCM adds directly to cumulative Δv', () => {
    const base = {
      from: 'earth' as const,
      to: 'mars' as const,
      transferMode: 'hohmann' as const,
      depAltKm: 200,
      jdDep: 2461358.5,
      tofDays: 259,
      tcmDvMs: 0,
      arrAltKm: 300,
      ispS: 350,
    };
    const circ = computeMissionPlan({ ...base, captureMode: 'orbit', arrEcc: 0 });
    const ellip = computeMissionPlan({ ...base, captureMode: 'orbit', arrEcc: 0.7 });
    const flyby = computeMissionPlan({ ...base, captureMode: 'flyby', arrEcc: 0 });
    const withTcm = computeMissionPlan({ ...base, captureMode: 'orbit', arrEcc: 0, tcmDvMs: 120 });

    expect(ellip.stages[3].dvKms).toBeLessThan(circ.stages[3].dvKms);
    expect(flyby.stages[3].dvKms).toBe(0);
    expect(withTcm.totalDvKms - circ.totalDvKms).toBeCloseTo(0.12, 12);
  });

  it('hyperbolic departure and capture burns satisfy vis-viva energy conservation', () => {
    const rPark = R_EARTH + 300_000;
    const vInf = 3000; // m/s
    const dep = hyperbolicDepartureBurn(vInf, rPark, GM_EARTH);
    // Specific energy of departure hyperbola at periapsis equals v∞²/2
    expect(0.5 * dep.vHypPeriapsisMs ** 2 - GM_EARTH / rPark).toBeCloseTo(0.5 * vInf * vInf, 6);
    expect(dep.c3Km2S2).toBeCloseTo(9, 12);

    const cap = hyperbolicCaptureBurn(vInf, rPark, 0.5, GM_EARTH);
    expect(0.5 * cap.vCapPeriapsisMs ** 2 - GM_EARTH / rPark).toBeCloseTo(-GM_EARTH / (2 * cap.aCaptureM), 6);
  });

  it('Lambert mission mode computes real-ephemeris C3 and matches ideal Hohmann (1 → 1.524 au) baseline', () => {
    const h = hohmann(AU, 1.524 * AU, GM_SUN);
    expect(h.dvTotal / 1000).toBeCloseTo(5.596, 3);
    const lamPlan = computeMissionPlan({
      from: 'earth',
      to: 'mars',
      transferMode: 'lambert',
      depAltKm: 200,
      jdDep: 2461358.5, // 2026-11-14
      tofDays: 270,
      tcmDvMs: 50,
      captureMode: 'orbit',
      arrAltKm: 300,
      arrEcc: 0,
      ispS: 350,
    });
    expect(lamPlan.valid).toBe(true);
    expect(lamPlan.lambertLeg).not.toBeNull();
    expect(lamPlan.c3Km2S2).toBeGreaterThan(8);
    expect(lamPlan.c3Km2S2).toBeLessThan(15);
    expect(lamPlan.stages[2].dvKms).toBeCloseTo(0.05, 12);
  });
});

describe('Porkchop grid computation (sim-core/orbits/porkchop.ts)', () => {
  it('2026 Earth → Mars porkchop finds a low-C3 launch basin (~10–12 km²/s²) and consistent arrays', () => {
    const jd0 = 2461333.5; // 2026-10-20
    const grid = computePorkchopGrid({
      from: 'earth',
      to: 'mars',
      jdStart: jd0 - 30,
      jdEnd: jd0 + 90,
      tofMin: 150,
      tofMax: 330,
      nd: 25,
      nt: 19,
    });
    expect(grid.c3.length).toBe(25 * 19);
    expect(grid.bestC3).not.toBeNull();
    expect(grid.bestTotal).not.toBeNull();
    expect(grid.bestC3!.c3).toBeGreaterThan(8);
    expect(grid.bestC3!.c3).toBeLessThan(14);
    expect(grid.bestC3!.vInfDep ** 2).toBeCloseTo(grid.bestC3!.c3, 12);
    expect(grid.bestTotal!.vInfTotal).toBeLessThanOrEqual(grid.bestC3!.vInfTotal + 1e-12);
  });
});
