/**
 * Porkchop grid computation over (departure epoch, time of flight) using sim-core's
 * universal-variable Lambert solver (`./lambert.ts`) and JPL Standish ephemeris (`../celestial/planets.ts`).
 *
 * Pure float64 computation designed to run cleanly inside a Web Worker or Node/Vitest.
 * Output speeds are in km/s and characteristic energy C3 in km²/s².
 */
import type { PlanetId } from '../celestial/planets';
import { AU, GM_SUN, SECONDS_PER_DAY } from '../units/constants';
import { norm } from '../math/vec';
import { lambertLeg } from './launchWindows';

const MU_SUN_AU_DAY = (GM_SUN / AU ** 3) * SECONDS_PER_DAY ** 2;
const AU_DAY_TO_KMS = AU / SECONDS_PER_DAY / 1000;

export interface PorkchopParams {
  from: PlanetId;
  to: PlanetId;
  /** Earliest departure Julian Date (UTC ≈ TDB). */
  jdStart: number;
  /** Latest departure Julian Date. */
  jdEnd: number;
  /** Minimum time of flight [days]. */
  tofMin: number;
  /** Maximum time of flight [days]. */
  tofMax: number;
  /** Grid width (number of departure samples, ≥ 2). */
  nd: number;
  /** Grid height (number of TOF samples, ≥ 2). */
  nt: number;
  /** Optional gravitational parameter [au³/day²] (defaults to JPL DE430 GM_SUN). */
  mu?: number;
}

export interface PorkchopOptimum {
  c3: number;
  vInfDep: number;
  vInfArr: number;
  vInfTotal: number;
  jdDep: number;
  tofDays: number;
  i: number;
  j: number;
  /** Heliocentric transfer angle Δθ [deg]: below 180° = type I, above = type II. */
  transferAngleDeg: number;
}

export interface PorkchopGrid {
  from: PlanetId;
  to: PlanetId;
  jdStart: number;
  jdEnd: number;
  tofMin: number;
  tofMax: number;
  nd: number;
  nt: number;
  /** Row-major [j * nd + i] characteristic departure energy C3 = |v∞,dep|² [km²/s²]. */
  c3: Float64Array;
  /** Row-major [j * nd + i] |v∞,dep| [km/s]. */
  vInfDep: Float64Array;
  /** Row-major [j * nd + i] |v∞,arr| [km/s]. */
  vInfArr: Float64Array;
  /** Row-major [j * nd + i] |v∞,dep| + |v∞,arr| [km/s]. */
  vInfTotal: Float64Array;
  /** Grid cell minimising C3 (equivalently |v∞,dep|). */
  bestC3: PorkchopOptimum | null;
  /** Grid cell minimising |v∞,dep| + |v∞,arr|. */
  bestTotal: PorkchopOptimum | null;
  /** Grid cells minimising C3 among type I (Δθ < 180°) and type II (Δθ > 180°) transfers. */
  bestC3TypeI: PorkchopOptimum | null;
  bestC3TypeII: PorkchopOptimum | null;
}

/**
 * Evaluate a 2D porkchop grid of zero-revolution prograde Lambert transfers.
 * Both type I (Δθ < 180°) and type II (Δθ > 180°) are covered; near 180° the plane is ill-defined and the energy spikes.
 * NaN marks the isolated cells where the solver finds no solution (Δθ = 0° or exactly 180°).
 */
export function computePorkchopGrid(params: PorkchopParams): PorkchopGrid {
  const { from, to, jdStart, jdEnd, tofMin, tofMax } = params;
  const nd = Math.max(2, Math.floor(params.nd));
  const nt = Math.max(2, Math.floor(params.nt));
  const mu = params.mu ?? MU_SUN_AU_DAY;

  const size = nd * nt;
  const c3 = new Float64Array(size);
  const vInfDep = new Float64Array(size);
  const vInfArr = new Float64Array(size);
  const vInfTotal = new Float64Array(size);

  let bestC3: PorkchopOptimum | null = null;
  let bestTotal: PorkchopOptimum | null = null;
  let bestC3TypeI: PorkchopOptimum | null = null;
  let bestC3TypeII: PorkchopOptimum | null = null;

  for (let j = 0; j < nt; j++) {
    const tof = tofMin + ((tofMax - tofMin) * j) / (nt - 1);
    for (let i = 0; i < nd; i++) {
      const jdDep = jdStart + ((jdEnd - jdStart) * i) / (nd - 1);
      const idx = j * nd + i;
      const leg = from === to ? null : lambertLeg(from, to, jdDep, tof, mu);
      if (!leg) {
        c3[idx] = NaN;
        vInfDep[idx] = NaN;
        vInfArr[idx] = NaN;
        vInfTotal[idx] = NaN;
        continue;
      }
      const vd = norm(leg.vInfDep) * AU_DAY_TO_KMS;
      const va = norm(leg.vInfArr) * AU_DAY_TO_KMS;
      const c3Val = vd * vd;
      const totVal = vd + va;
      c3[idx] = c3Val;
      vInfDep[idx] = vd;
      vInfArr[idx] = va;
      vInfTotal[idx] = totVal;

      const cell = (): PorkchopOptimum => ({
        c3: c3Val, vInfDep: vd, vInfArr: va, vInfTotal: totVal, jdDep, tofDays: tof, i, j,
        transferAngleDeg: (leg.dtheta * 180) / Math.PI,
      });
      if (!bestC3 || c3Val < bestC3.c3) bestC3 = cell();
      if (!bestTotal || totVal < bestTotal.vInfTotal) bestTotal = cell();
      if (leg.dtheta < Math.PI) {
        if (!bestC3TypeI || c3Val < bestC3TypeI.c3) bestC3TypeI = cell();
      } else if (!bestC3TypeII || c3Val < bestC3TypeII.c3) bestC3TypeII = cell();
    }
  }

  return { from, to, jdStart, jdEnd, tofMin, tofMax, nd, nt, c3, vInfDep, vInfArr, vInfTotal, bestC3, bestTotal, bestC3TypeI, bestC3TypeII };
}
