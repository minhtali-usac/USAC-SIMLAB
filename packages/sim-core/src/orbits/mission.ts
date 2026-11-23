/**
 * Patched-conic multi-stage interplanetary mission budget:
 *   1. Departure parking orbit (circular at altitude h₁ around departure planet)
 *   2. Hyperbolic departure injection burn (from parking orbit to excess speed v∞,1)
 *   3. Heliocentric transfer leg (ideal Hohmann or real-ephemeris Lambert + optional TCM)
 *   4. Target arrival capture / orbit insertion (from v∞,2 into target periapsis h₂, eccentricity e₂; or flyby)
 *
 * Formulas & sources:
 *  - Patched-conic hyperbolic departure & capture burns:
 *    Curtis, H. D. (2020), "Orbital Mechanics for Engineering Students", 4th ed., §8.3–8.7
 *    (Eqs. 8.37–8.42, 8.63–8.70); Vallado, D. A. (2013), 4th ed., §12.4.
 *  - Ideal Hohmann transfer: Vallado 4th ed., §6.3 (via ./transfer.ts).
 *  - Real-ephemeris Lambert leg: Curtis 4th ed., Algorithm 5.2 (via ./launchWindows.ts).
 *  - Tsiolkovsky rocket equation: massRatio(Δv, Isp · g₀) (via ./transfer.ts).
 *  - Planetary constants: GM_EARTH (IERS 2010 / WGS84), R_EARTH (IAU 2015), GM_JUPITER (DE430),
 *    remaining planetary masses and mean radii from NASA Planetary Fact Sheet (celestial/planets.ts)
 *    with CODATA 2018 G (units/constants.ts).
 *
 * All calculations use float64.
 */
import { PLANETS, type PlanetId } from '../celestial/planets';
import { AU, G, G0, GM_EARTH, GM_JUPITER, GM_SUN, R_EARTH, SECONDS_PER_DAY } from '../units/constants';
import { TWO_PI } from '../units/convert';
import { norm } from '../math/vec';
import { hohmann, massRatio, type HohmannResult } from './transfer';
import { idealHohmannBetween, lambertLeg, type LambertLeg } from './launchWindows';

/** Solar gravitational parameter in au³/day² from JPL DE430 GM_SUN. */
export const MU_SUN_MISSION_AU_DAY = (GM_SUN / AU ** 3) * SECONDS_PER_DAY ** 2;
const AU_DAY_TO_KMS = AU / SECONDS_PER_DAY / 1000;

export interface PlanetBodyParams {
  id: PlanetId;
  /** Gravitational parameter μ = GM [m³/s²]. */
  muSI: number;
  /** Reference radius [m] (IAU 2015 equatorial for Earth; NASA Fact Sheet mean radius otherwise). */
  radiusM: number;
  /** Reference radius [km]. */
  radiusKm: number;
  /** Source string for μ and radius. */
  source: string;
}

/** Return gravitational parameter and reference radius for a planet using cited sim-core constants. */
export function planetBodyParams(id: PlanetId): PlanetBodyParams {
  const info = PLANETS.find((p) => p.id === id);
  if (!info) throw new RangeError(`Unknown planet id: ${id}`);
  if (id === 'earth') {
    return {
      id,
      muSI: GM_EARTH,
      radiusM: R_EARTH,
      radiusKm: R_EARTH / 1000,
      source: 'GM: IERS 2010 / WGS84; R_e: IAU 2015 Res. B3',
    };
  }
  if (id === 'jupiter') {
    return {
      id,
      muSI: GM_JUPITER,
      radiusM: info.radiusKm * 1000,
      radiusKm: info.radiusKm,
      source: 'GM: JPL DE430; R_mean: NASA Planetary Fact Sheet',
    };
  }
  return {
    id,
    muSI: G * info.massKg,
    radiusM: info.radiusKm * 1000,
    radiusKm: info.radiusKm,
    source: 'GM = G·M (CODATA 2018 + NASA Planetary Fact Sheet); R_mean: NASA Fact Sheet',
  };
}

export interface HyperbolicDepartureResult {
  /** Circular parking speed [m/s]. */
  vCircMs: number;
  /** Required periapsis speed on the departure hyperbola [m/s]. */
  vHypPeriapsisMs: number;
  /** Departure injection impulse Δv = v_p,hyp − v_c [m/s]. */
  dvMs: number;
  /** Characteristic departure energy C3 = v∞² [km²/s²]. */
  c3Km2S2: number;
  /** Departure hyperbola eccentricity e = 1 + r_p v∞² / μ. */
  eHyp: number;
  /** Circular parking orbital period [s]. */
  periodParkS: number;
}

/**
 * Impulsive tangential escape burn from a circular parking orbit of radius rParkM [m]
 * to hyperbolic excess speed vInfMs [m/s] around a planet with gravitational parameter muSI [m³/s²].
 * Curtis 4th ed., §8.3, Eqs. (8.37)–(8.42).
 */
export function hyperbolicDepartureBurn(
  vInfMs: number,
  rParkM: number,
  muSI: number,
): HyperbolicDepartureResult {
  if (!(rParkM > 0) || !(muSI > 0) || !(vInfMs >= 0)) {
    throw new RangeError('hyperbolicDepartureBurn: require rParkM > 0, muSI > 0, vInfMs >= 0');
  }
  const vCircMs = Math.sqrt(muSI / rParkM);
  const vHypPeriapsisMs = Math.sqrt(vInfMs * vInfMs + (2 * muSI) / rParkM);
  const dvMs = vHypPeriapsisMs - vCircMs;
  const c3Km2S2 = (vInfMs / 1000) ** 2;
  const eHyp = 1 + (rParkM * vInfMs * vInfMs) / muSI;
  const periodParkS = TWO_PI * Math.sqrt((rParkM * rParkM * rParkM) / muSI);
  return { vCircMs, vHypPeriapsisMs, dvMs, c3Km2S2, eHyp, periodParkS };
}

export interface HyperbolicCaptureResult {
  /** Target bound orbit speed at periapsis [m/s]. */
  vCapPeriapsisMs: number;
  /** Arrival hyperbola speed at periapsis [m/s]. */
  vHypPeriapsisMs: number;
  /** Retrograde capture impulse Δv = v_p,hyp − v_p,cap [m/s]. */
  dvMs: number;
  /** Capture orbit semi-major axis [m]. */
  aCaptureM: number;
  /** Capture orbit apoapsis radius [m]. */
  rApoM: number;
  /** Capture orbit period [s]. */
  periodCapS: number;
  /** Arrival hyperbola eccentricity. */
  eHyp: number;
}

/**
 * Impulsive retrograde capture burn at periapsis rPeriM [m] from hyperbolic arrival speed vInfMs [m/s]
 * into a bound orbit of eccentricity eCapture ∈ [0, 1) around a planet with parameter muSI [m³/s²].
 * Curtis 4th ed., §8.7, Eqs. (8.63)–(8.70).
 */
export function hyperbolicCaptureBurn(
  vInfMs: number,
  rPeriM: number,
  eCapture: number,
  muSI: number,
): HyperbolicCaptureResult {
  if (!(rPeriM > 0) || !(muSI > 0) || !(vInfMs >= 0) || !(eCapture >= 0 && eCapture < 1)) {
    throw new RangeError('hyperbolicCaptureBurn: require rPeriM > 0, muSI > 0, vInfMs >= 0, 0 ≤ eCapture < 1');
  }
  const vHypPeriapsisMs = Math.sqrt(vInfMs * vInfMs + (2 * muSI) / rPeriM);
  const vCapPeriapsisMs = Math.sqrt((muSI * (1 + eCapture)) / rPeriM);
  const dvMs = vHypPeriapsisMs - vCapPeriapsisMs;
  const aCaptureM = rPeriM / (1 - eCapture);
  const rApoM = aCaptureM * (1 + eCapture);
  const periodCapS = TWO_PI * Math.sqrt((aCaptureM * aCaptureM * aCaptureM) / muSI);
  const eHyp = 1 + (rPeriM * vInfMs * vInfMs) / muSI;
  return { vCapPeriapsisMs, vHypPeriapsisMs, dvMs, aCaptureM, rApoM, periodCapS, eHyp };
}

export type MissionTransferMode = 'hohmann' | 'lambert';
export type MissionCaptureMode = 'orbit' | 'flyby';

export interface MissionConfig {
  from: PlanetId;
  to: PlanetId;
  transferMode: MissionTransferMode;
  /** Circular departure parking orbit altitude above departure body radius [km]. */
  depAltKm: number;
  /** Departure Julian Date (used for Lambert mode & arrival date calculation). */
  jdDep: number;
  /** Time of flight [days] (used for Lambert mode; Hohmann uses analytic t_H). */
  tofDays: number;
  /** Optional mid-course / trajectory correction manoeuvre Δv [m/s]. */
  tcmDvMs: number;
  /** Arrival mode: propulsive orbit insertion or unpowered flyby. */
  captureMode: MissionCaptureMode;
  /** Capture periapsis altitude above target body radius [km]. */
  arrAltKm: number;
  /** Target capture orbit eccentricity (0 = circular). */
  arrEcc: number;
  /** Engine specific impulse [s] for Tsiolkovsky propellant-fraction estimate. */
  ispS: number;
}

export interface MissionStageSummary {
  id: 'parking' | 'departure' | 'transfer' | 'capture';
  /** Stage Δv [km/s]. */
  dvKms: number;
  /** Cumulative Δv through this stage [km/s]. */
  cumulativeDvKms: number;
  /** Stage duration [days] (parking orbit period for parking; flight time for transfer; 0 for impulsive burns). */
  durationDays: number;
}

export interface MissionPlan {
  valid: boolean;
  reason?: 'samePlanet' | 'noLambertSolution';
  fromBody: PlanetBodyParams;
  toBody: PlanetBodyParams;
  /** Ideal heliocentric Hohmann reference between J2000 semi-major axes (matches B2). */
  idealHohmann: {
    raw: HohmannResult;
    dv1Kms: number;
    dv2Kms: number;
    dvTotalKms: number;
    tofDays: number;
    phaseAngleDeg: number;
    synodicDays: number;
  } | null;
  /** Real-ephemeris Lambert leg when transferMode === 'lambert'. */
  lambertLeg: LambertLeg | null;
  /** Departure hyperbolic excess speed |v∞,dep| [km/s]. */
  vInfDepKms: number;
  /** Arrival hyperbolic excess speed |v∞,arr| [km/s]. */
  vInfArrKms: number;
  /** Characteristic departure energy C3 = |v∞,dep|² [km²/s²]. */
  c3Km2S2: number;
  /** Transfer time of flight [days]. */
  tofDays: number;
  /** Arrival Julian Date. */
  jdArr: number;
  departureBurn: HyperbolicDepartureResult | null;
  captureBurn: HyperbolicCaptureResult | null;
  /** Four ordered mission stages with individual and cumulative Δv. */
  stages: MissionStageSummary[];
  /** Total patched-conic Δv = Δv_dep + Δv_tcm + Δv_cap [km/s]. */
  totalDvKms: number;
  /** Tsiolkovsky mass ratio m₀/m_f = exp(Δv_total / (Isp · g₀)). */
  massRatio: number;
  /** Propellant mass fraction 1 − m_f/m₀. */
  propellantFraction: number;
}

/**
 * Compute a complete 4-stage patched-conic interplanetary mission plan.
 */
export function computeMissionPlan(cfg: MissionConfig): MissionPlan {
  const fromBody = planetBodyParams(cfg.from);
  const toBody = planetBodyParams(cfg.to);
  if (cfg.from === cfg.to) {
    return {
      valid: false,
      reason: 'samePlanet',
      fromBody,
      toBody,
      idealHohmann: null,
      lambertLeg: null,
      vInfDepKms: 0,
      vInfArrKms: 0,
      c3Km2S2: 0,
      tofDays: 0,
      jdArr: cfg.jdDep,
      departureBurn: null,
      captureBurn: null,
      stages: [],
      totalDvKms: 0,
      massRatio: 1,
      propellantFraction: 0,
    };
  }

  const hRaw = idealHohmannBetween(cfg.from, cfg.to, MU_SUN_MISSION_AU_DAY);
  const idealHohmann = {
    raw: hRaw,
    dv1Kms: hRaw.dv1 * AU_DAY_TO_KMS,
    dv2Kms: hRaw.dv2 * AU_DAY_TO_KMS,
    dvTotalKms: hRaw.dvTotal * AU_DAY_TO_KMS,
    tofDays: hRaw.tof,
    phaseAngleDeg: (hRaw.phaseAngle * 180) / Math.PI,
    synodicDays: hRaw.synodicPeriod,
  };

  let vInfDepKms: number;
  let vInfArrKms: number;
  let tofDays: number;
  let leg: LambertLeg | null = null;

  if (cfg.transferMode === 'lambert') {
    leg = lambertLeg(cfg.from, cfg.to, cfg.jdDep, cfg.tofDays, MU_SUN_MISSION_AU_DAY);
    if (!leg) {
      return {
        valid: false,
        reason: 'noLambertSolution',
        fromBody,
        toBody,
        idealHohmann,
        lambertLeg: null,
        vInfDepKms: NaN,
        vInfArrKms: NaN,
        c3Km2S2: NaN,
        tofDays: cfg.tofDays,
        jdArr: cfg.jdDep + cfg.tofDays,
        departureBurn: null,
        captureBurn: null,
        stages: [],
        totalDvKms: NaN,
        massRatio: NaN,
        propellantFraction: NaN,
      };
    }
    vInfDepKms = norm(leg.vInfDep) * AU_DAY_TO_KMS;
    vInfArrKms = norm(leg.vInfArr) * AU_DAY_TO_KMS;
    tofDays = leg.tof;
  } else {
    vInfDepKms = Math.abs(idealHohmann.dv1Kms);
    vInfArrKms = Math.abs(idealHohmann.dv2Kms);
    tofDays = idealHohmann.tofDays;
  }

  const rParkM = fromBody.radiusM + Math.max(0, cfg.depAltKm) * 1000;
  const departureBurn = hyperbolicDepartureBurn(vInfDepKms * 1000, rParkM, fromBody.muSI);

  const rArrPeriM = toBody.radiusM + Math.max(0, cfg.arrAltKm) * 1000;
  const clampedArrEcc = Math.min(0.95, Math.max(0, cfg.arrEcc));
  const captureBurn =
    cfg.captureMode === 'orbit'
      ? hyperbolicCaptureBurn(vInfArrKms * 1000, rArrPeriM, clampedArrEcc, toBody.muSI)
      : null;

  const dvDepKms = departureBurn.dvMs / 1000;
  const dvTcmKms = Math.max(0, cfg.tcmDvMs) / 1000;
  const dvCapKms = captureBurn ? captureBurn.dvMs / 1000 : 0;

  const cum1 = 0;
  const cum2 = cum1 + dvDepKms;
  const cum3 = cum2 + dvTcmKms;
  const cum4 = cum3 + dvCapKms;

  const stages: MissionStageSummary[] = [
    { id: 'parking', dvKms: 0, cumulativeDvKms: cum1, durationDays: departureBurn.periodParkS / SECONDS_PER_DAY },
    { id: 'departure', dvKms: dvDepKms, cumulativeDvKms: cum2, durationDays: 0 },
    { id: 'transfer', dvKms: dvTcmKms, cumulativeDvKms: cum3, durationDays: tofDays },
    { id: 'capture', dvKms: dvCapKms, cumulativeDvKms: cum4, durationDays: captureBurn ? captureBurn.periodCapS / SECONDS_PER_DAY : 0 },
  ];

  const totalDvKms = cum4;
  const veMs = Math.max(1, cfg.ispS) * G0;
  const mr = massRatio(totalDvKms * 1000, veMs);
  const propellantFraction = 1 - 1 / mr;

  return {
    valid: true,
    fromBody,
    toBody,
    idealHohmann,
    lambertLeg: leg,
    vInfDepKms,
    vInfArrKms,
    c3Km2S2: vInfDepKms * vInfDepKms,
    tofDays,
    jdArr: cfg.jdDep + tofDays,
    departureBurn,
    captureBurn,
    stages,
    totalDvKms,
    massRatio: mr,
    propellantFraction,
  };
}

/** Convenience re-export so callers inspecting Hohmann directly get the exact same helper. */
export { hohmann };
