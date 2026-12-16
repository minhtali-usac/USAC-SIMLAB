/**
 * Astronomical event finder for USAC SimLab Orrery:
 *  1. Planetary oppositions & solar conjunctions (inferior/superior) from VSOP87 geocentric ecliptic longitudes.
 *  2. Solar & lunar eclipses from Meeus ch. 49 syzygy instants + VSOP87 Earth + Meeus ch. 47 Moon + exact
 *     spherical shadow-cone geometry.
 *
 * References:
 * - Meeus, J. (1998). Astronomical Algorithms, 2nd ed., Willmann-Bell:
 *   ch. 36 (planetary phenomena: opposition Δλ = 180°, conjunction Δλ = 0°),
 *   ch. 47 (lunar position), ch. 49 (principal phases / syzygies), ch. 54 (eclipse geometry concepts).
 * - Bretagnon, P. & Francou, G. (1988). VSOP87, A&A 202, 309 (via `ephemeris/vsop87.ts`).
 * - Physical radii: IAU 2015 Resolution B3 (`R_SUN`), NASA Fact Sheets (`R_EARTH_MEAN`, `R_MOON`),
 *   IAU 2012 Resolution B2 (`AU`).
 *
 * Lunar shadow: Danjon's enlargement (1 % of the Moon's parallax), as in Espenak & Meeus, Five Millennium Canon of Lunar
 * Eclipses (https://eclipse.gsfc.nasa.gov/LEcat5/shadow.html); magnitudes agree with that canon to 0.003 for 2024–2026 (test/local-eclipse.test.ts).
 *
 * Known limitations:
 * - The eclipse KIND (total/annular/hybrid) uses a spherical Earth (`R_EARTH_MEAN`); local circumstances on the WGS84
 *   ellipsoid are in ./localEclipse.ts.
 * - Longitudes are J2000 ecliptic and geometric (no light time), so planetary instants differ from an almanac of
 *   apparent places by minutes.
 */
import { AU, C, R_EARTH, R_EARTH_MEAN, R_MOON, R_SUN, SECONDS_PER_DAY, SYNODIC_MONTH_DAYS } from '../units/constants';
import { RAD, wrap180 } from '../units/convert';
import { jdUtToTt } from '../time/julian';
import { bisect } from '../math/roots';
import type { Vec3 } from '../math/vec';
import type { PlanetId } from '../celestial/planets';
import { phaseJdUt } from '../celestial/lunarPhases';
import { planetState, type EphemerisModel } from '../ephemeris/solarSystem';
import { vsop87Heliocentric } from '../ephemeris/vsop87';
import { satellitePosition } from '../ephemeris/satellites';

const AU_KM = AU / 1000;
const R_SUN_KM = R_SUN / 1000;
const R_EARTH_KM = R_EARTH_MEAN / 1000;
const R_EARTH_EQ_KM = R_EARTH / 1000;
const R_MOON_KM = R_MOON / 1000;

const norm = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Golden-section minimisation of a unimodal scalar function f on [a, b] to tolerance tol. */
export function goldenMin(f: (x: number) => number, a: number, b: number, tol = 1e-7): { x: number; fx: number } {
  const phi = (Math.sqrt(5) - 1) / 2;
  let lo = a;
  let hi = b;
  let c = hi - phi * (hi - lo);
  let d = lo + phi * (hi - lo);
  let fc = f(c);
  let fd = f(d);
  for (let i = 0; i < 80 && hi - lo > tol; i++) {
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - phi * (hi - lo);
      fc = f(c);
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + phi * (hi - lo);
      fd = f(d);
    }
  }
  const x = 0.5 * (lo + hi);
  return { x, fx: f(x) };
}

// ── 1. Planetary oppositions & conjunctions ──────────────────────────────────────────────────────

export type PlanetaryEventKind = 'opposition' | 'conjunction' | 'inferior_conjunction' | 'superior_conjunction'
  | 'greatest_elongation_east' | 'greatest_elongation_west';

export interface PlanetaryEvent {
  category: 'planet';
  kind: PlanetaryEventKind;
  planet: Exclude<PlanetId, 'earth'>;
  /** Instant of exact geocentric ecliptic longitude alignment, or of greatest elongation [JD UT]. */
  jdUt: number;
  /** Earth–planet geometric distance at the event [au]. */
  distanceEarthAu: number;
  /** Geocentric 3D elongation from the Sun [deg] (small non-zero at conjunction due to inclination). */
  elongationDeg: number;
  /** Geocentric ecliptic latitude of the planet [deg]. */
  latDeg: number;
}

const INFERIOR_PLANETS: ReadonlySet<PlanetId> = new Set(['mercury', 'venus']);
const EVENT_PLANETS: Exclude<PlanetId, 'earth'>[] = [
  'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
];
const SCAN_STEP_DAYS: Record<Exclude<PlanetId, 'earth'>, number> = {
  mercury: 2,
  venus: 5,
  mars: 5,
  jupiter: 10,
  saturn: 10,
  uranus: 10,
  neptune: 10,
};

function geocentricPlanetVsSun(id: Exclude<PlanetId, 'earth'>, jdUt: number, model: EphemerisModel) {
  const e = planetState('earth', jdUt, model).position;
  const p = planetState(id, jdUt, model).position;
  const g: Vec3 = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const s: Vec3 = [-e[0], -e[1], -e[2]];
  const lonP = Math.atan2(g[1], g[0]) * RAD;
  const lonS = Math.atan2(s[1], s[0]) * RAD;
  const dGeo = norm(g);
  const dSun = norm(s);
  const cosElong = Math.max(-1, Math.min(1, dot(g, s) / (dGeo * dSun)));
  const elongationDeg = Math.acos(cosElong) * RAD;
  const latDeg = Math.asin(Math.max(-1, Math.min(1, g[2] / dGeo))) * RAD;
  return { lonP, lonS, dGeo, dSun, elongationDeg, latDeg };
}

/**
 * Find planetary oppositions and solar conjunctions in [jdStartUt, jdEndUt].
 * Defined by geocentric ecliptic longitude difference λ_planet − λ_Sun = 180° (opposition) or 0° (conjunction).
 */
export function findPlanetaryEvents(
  jdStartUt: number,
  jdEndUt: number,
  planets: readonly Exclude<PlanetId, 'earth'>[] = EVENT_PLANETS,
  model: EphemerisModel = 'vsop87',
): PlanetaryEvent[] {
  if (jdEndUt <= jdStartUt) return [];
  const events: PlanetaryEvent[] = [];

  for (const planet of planets) {
    const step = SCAN_STEP_DAYS[planet];
    const isInf = INFERIOR_PLANETS.has(planet);
    const diffConj = (jd: number) => {
      const g = geocentricPlanetVsSun(planet, jd, model);
      return wrap180(g.lonP - g.lonS);
    };
    const diffOpp = (jd: number) => {
      const g = geocentricPlanetVsSun(planet, jd, model);
      return wrap180(g.lonP - g.lonS - 180);
    };

    const scan = (fn: (jd: number) => number, isOpposition: boolean) => {
      let a = jdStartUt;
      let fa = fn(a);
      while (a < jdEndUt) {
        const b = Math.min(a + step, jdEndUt);
        const fb = fn(b);
        // Crossing across 0° without jumping over the ±180° branch cut
        if (Math.abs(fb - fa) < 90 && (fa === 0 || (fa < 0 && fb >= 0) || (fa > 0 && fb <= 0))) {
          const root = fa === 0 ? a : bisect(fn, a, b, 1e-6);
          if (root >= jdStartUt && root <= jdEndUt) {
            const g = geocentricPlanetVsSun(planet, root, model);
            const kind: PlanetaryEventKind = isOpposition
              ? 'opposition'
              : isInf
                ? g.dGeo < g.dSun
                  ? 'inferior_conjunction'
                  : 'superior_conjunction'
                : 'conjunction';
            events.push({
              category: 'planet',
              kind,
              planet,
              jdUt: root,
              distanceEarthAu: g.dGeo,
              elongationDeg: g.elongationDeg,
              latDeg: g.latDeg,
            });
          }
        }
        a = b;
        fa = fb;
      }
    };

    scan(diffConj, false);
    if (!isInf) scan(diffOpp, true);
  }

  return events.sort((a, b) => a.jdUt - b.jdUt);
}

/**
 * Greatest elongations of Mercury and Venus: maxima of the Sun–Earth–planet angle (Meeus ch. 36).
 * East (planet's longitude ahead of the Sun) = evening sky; west = morning sky.
 */
export function findGreatestElongations(jdStartUt: number, jdEndUt: number, model: EphemerisModel = 'vsop87'): PlanetaryEvent[] {
  const events: PlanetaryEvent[] = [];
  for (const planet of ['mercury', 'venus'] as const) {
    const step = SCAN_STEP_DAYS[planet];
    const e = (jd: number) => geocentricPlanetVsSun(planet, jd, model).elongationDeg;
    let f0 = e(jdStartUt - step), f1 = e(jdStartUt);
    for (let t = jdStartUt; t < jdEndUt + step; t += step) {
      const f2 = e(t + step);
      if (f1 >= f0 && f1 > f2) {
        const { x } = goldenMin((jd) => -e(jd), t - step, t + step, 1e-4);
        const g = geocentricPlanetVsSun(planet, x, model);
        // The outer conjunction side gives minima only, so every interior maximum is a greatest elongation.
        if (x >= jdStartUt && x <= jdEndUt) {
          events.push({
            category: 'planet', planet, jdUt: x, distanceEarthAu: g.dGeo, elongationDeg: g.elongationDeg, latDeg: g.latDeg,
            kind: wrap180(g.lonP - g.lonS) > 0 ? 'greatest_elongation_east' : 'greatest_elongation_west',
          });
        }
      }
      f0 = f1; f1 = f2;
    }
  }
  return events.sort((a, b) => a.jdUt - b.jdUt);
}

export interface PlanetPairEvent {
  category: 'pair';
  planets: [Exclude<PlanetId, 'earth'>, Exclude<PlanetId, 'earth'>];
  /** Instant of equal geocentric ecliptic longitude [JD UT]. */
  jdUt: number;
  /** Angular separation then [deg]. */
  separationDeg: number;
  /** Smaller of the two elongations from the Sun [deg]. */
  elongationDeg: number;
}

const NAKED_EYE: Exclude<PlanetId, 'earth'>[] = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];

/** Conjunctions in ecliptic longitude between two naked-eye planets that come within `maxSepDeg` of each other. */
export function findPlanetConjunctions(
  jdStartUt: number, jdEndUt: number, maxSepDeg = 3, model: EphemerisModel = 'vsop87',
): PlanetPairEvent[] {
  if (jdEndUt <= jdStartUt) return [];
  const step = 2;
  const n = Math.ceil((jdEndUt - jdStartUt) / step);
  const jdAt = (i: number) => Math.min(jdStartUt + i * step, jdEndUt);
  const lon = NAKED_EYE.map((p) => Array.from({ length: n + 1 }, (_, i) => geocentricPlanetVsSun(p, jdAt(i), model).lonP));
  const events: PlanetPairEvent[] = [];
  for (let a = 0; a < NAKED_EYE.length; a++) for (let b = a + 1; b < NAKED_EYE.length; b++) {
    const diff = (jd: number) => wrap180(geocentricPlanetVsSun(NAKED_EYE[a], jd, model).lonP - geocentricPlanetVsSun(NAKED_EYE[b], jd, model).lonP);
    for (let i = 0; i < n; i++) {
      const f0 = wrap180(lon[a][i] - lon[b][i]), f1 = wrap180(lon[a][i + 1] - lon[b][i + 1]);
      if (Math.abs(f0 - f1) > 90 || f0 * f1 > 0 || f1 === 0) continue;
      const jd = bisect(diff, jdAt(i), jdAt(i + 1), 1e-6);
      const ga = geocentricPlanetVsSun(NAKED_EYE[a], jd, model), gb = geocentricPlanetVsSun(NAKED_EYE[b], jd, model);
      const separationDeg = Math.abs(ga.latDeg - gb.latDeg); // equal longitudes: the arc between them is along a meridian
      if (separationDeg <= maxSepDeg) {
        events.push({ category: 'pair', planets: [NAKED_EYE[a], NAKED_EYE[b]], jdUt: jd, separationDeg, elongationDeg: Math.min(ga.elongationDeg, gb.elongationDeg) });
      }
    }
  }
  return events.sort((x, y) => x.jdUt - y.jdUt);
}

// ── 2. Solar & lunar eclipses (geometric shadow-cone pipeline) ─────────────────────────────────

export type SolarEclipseKind = 'total' | 'annular' | 'hybrid' | 'partial';
export type LunarEclipseKind = 'total' | 'partial' | 'penumbral';

export interface SolarEclipseEvent {
  category: 'solar_eclipse';
  kind: SolarEclipseKind;
  /** Instant of greatest eclipse (closest approach of shadow axis to Earth's centre) [JD UT]. */
  jdUt: number;
  /** Signed Besselian parameter γ (minimum axis distance / R_Earth_mean; + = north of Earth's centre). */
  gamma: number;
  /** True when the shadow axis intersects the spherical Earth (|γ| < 1). */
  central: boolean;
  /** Geometric penumbra radius at the fundamental plane [km]. */
  penumbraRadiusKm: number;
  /** Geometric umbra radius at the fundamental plane [km] (>0 total, <0 antumbra/annular). */
  umbraRadiusKm: number;
}

export interface LunarEclipseEvent {
  category: 'lunar_eclipse';
  kind: LunarEclipseKind;
  /** Instant of greatest eclipse (closest approach of Moon to Earth's shadow axis) [JD UT]. */
  jdUt: number;
  /** Signed parameter γ (minimum Moon distance to shadow axis / R_Earth_mean; + = north). */
  gamma: number;
  /** Umbral magnitude with Danjon's shadow (>1 total, >0 partial, ≤0 penumbral). */
  umbralMagnitude: number;
  /** Penumbral magnitude with Danjon's shadow (>0 indicates contact with penumbra). */
  penumbralMagnitude: number;
}

export type EclipseEvent = SolarEclipseEvent | LunarEclipseEvent;
export type OrreryEvent = PlanetaryEvent | PlanetPairEvent | EclipseEvent;

/** Light time for 1 au [days]; the ±1.7 % change over the year shifts the Sun by under 0.4″. */
const SUN_LIGHT_DAYS = AU / C / SECONDS_PER_DAY;
/** At an exact syzygy the axis misses the Earth's centre by at most ~1.57 R⊕ (solar) or ~1.6 R⊕ (lunar) when an eclipse occurs. */
const NO_ECLIPSE_KM = 2.0 * R_EARTH_KM;

function solarAxisGeometry(jdUt: number) {
  const jdTt = jdUtToTt(jdUt);
  // The Sun is seen (and casts the shadow) from where it was one light time ago.
  const eAu = vsop87Heliocentric('earth', jdTt - SUN_LIGHT_DAYS);
  const sunGeo: Vec3 = [-eAu[0] * AU_KM, -eAu[1] * AU_KM, -eAu[2] * AU_KM];
  const moonGeo = satellitePosition('moon', jdTt);
  // Vector from Sun to Moon
  const sm: Vec3 = [moonGeo[0] - sunGeo[0], moonGeo[1] - sunGeo[1], moonGeo[2] - sunGeo[2]];
  const dSm = norm(sm);
  const u: Vec3 = [sm[0] / dSm, sm[1] / dSm, sm[2] / dSm];
  // Earth's centre relative to Moon is -moonGeo
  const s = dot([-moonGeo[0], -moonGeo[1], -moonGeo[2]], u);
  const perp: Vec3 = [-moonGeo[0] - s * u[0], -moonGeo[1] - s * u[1], -moonGeo[2] - s * u[2]];
  const dPerp = norm(perp);
  // Sign of γ: shadow axis north (+z in ecliptic) of Earth's centre → perp = Earth - axis, so -perp[2] > 0 means axis is north
  const sign = -perp[2] >= 0 ? 1 : -1;
  return { dSm, s, dPerp, sign };
}

function lunarAxisGeometry(jdUt: number) {
  const jdTt = jdUtToTt(jdUt);
  const eAu = vsop87Heliocentric('earth', jdTt - SUN_LIGHT_DAYS);
  const eKm: Vec3 = [eAu[0] * AU_KM, eAu[1] * AU_KM, eAu[2] * AU_KM];
  const dSe = norm(eKm);
  // Anti-solar shadow axis unit vector (Sun → Earth)
  const u: Vec3 = [eKm[0] / dSe, eKm[1] / dSe, eKm[2] / dSe];
  const moonGeo = satellitePosition('moon', jdTt);
  const s = dot(moonGeo, u);
  const perp: Vec3 = [moonGeo[0] - s * u[0], moonGeo[1] - s * u[1], moonGeo[2] - s * u[2]];
  const dPerp = norm(perp);
  const sign = perp[2] >= 0 ? 1 : -1;
  return { dSe, s, dPerp, sign };
}

/**
 * Penumbra and umbra radii of the Earth's shadow at the Moon's distance [km], with Danjon's rule
 *   ρ_U = 1.01 π_M + π_S − σ_S,   ρ_P = 1.01 π_M + π_S + σ_S
 * (π = equatorial horizontal parallax, σ_S = solar semidiameter; https://eclipse.gsfc.nasa.gov/LEcat5/shadow.html, eq. 1-5 and 1-6).
 */
function earthShadowRadii(g: { dSe: number; s: number }) {
  const piM = Math.asin(R_EARTH_EQ_KM / g.s), piS = Math.asin(R_EARTH_EQ_KM / g.dSe), sigS = Math.asin(R_SUN_KM / g.dSe);
  return { rP: g.s * Math.tan(1.01 * piM + piS + sigS), rU: g.s * Math.tan(1.01 * piM + piS - sigS) };
}

/** Moon against the Earth's shadow at an instant (used for contact times). */
export function lunarShadowState(jdUt: number) {
  const g = lunarAxisGeometry(jdUt);
  const { rP, rU } = earthShadowRadii(g);
  return { axisDistanceKm: g.dPerp, penumbraRadiusKm: rP, umbraRadiusKm: rU };
}

/**
 * Find all solar and lunar eclipses in [jdStartUt, jdEndUt] using Meeus ch. 49 syzygies,
 * VSOP87 Earth, Meeus ch. 47 Moon, and exact spherical shadow-cone geometry.
 */
export function findEclipses(jdStartUt: number, jdEndUt: number): EclipseEvent[] {
  if (jdEndUt <= jdStartUt) return [];
  const kStart = Math.floor((jdStartUt - 2_451_550.09766) / SYNODIC_MONTH_DAYS) - 1;
  const kEnd = Math.ceil((jdEndUt - 2_451_550.09766) / SYNODIC_MONTH_DAYS) + 1;
  const events: EclipseEvent[] = [];

  for (let k = kStart; k <= kEnd; k++) {
    // ── New Moon → Solar eclipse check ──
    const jdNm = phaseJdUt(k);
    if (jdNm >= jdStartUt - 1 && jdNm <= jdEndUt + 1 && solarAxisGeometry(jdNm).dPerp < NO_ECLIPSE_KM) {
      const { x: jdMax } = goldenMin((t) => solarAxisGeometry(t).dPerp, jdNm - 0.3, jdNm + 0.3, 1e-7);
      if (jdMax >= jdStartUt && jdMax <= jdEndUt) {
        const g = solarAxisGeometry(jdMax);
        const sinF1 = (R_SUN_KM + R_MOON_KM) / g.dSm;
        const sinF2 = (R_SUN_KM - R_MOON_KM) / g.dSm;
        const tanF1 = sinF1 / Math.sqrt(1 - sinF1 * sinF1);
        const tanF2 = sinF2 / Math.sqrt(1 - sinF2 * sinF2);
        const lP = (g.dSm * R_MOON_KM) / (R_SUN_KM + R_MOON_KM);
        const lU = (g.dSm * R_MOON_KM) / (R_SUN_KM - R_MOON_KM);
        const rP = (lP + g.s) * tanF1;
        const rU = (lU - g.s) * tanF2;

        if (g.dPerp < R_EARTH_KM + rP) {
          const central = g.dPerp < R_EARTH_KM;
          let kind: SolarEclipseKind;
          if (central) {
            const h = Math.sqrt(Math.max(0, R_EARTH_KM * R_EARTH_KM - g.dPerp * g.dPerp));
            const rUSurf = (lU - (g.s - h)) * tanF2;
            if (rUSurf > 0 && rU < 0) kind = 'hybrid';
            else if (rUSurf > 0) kind = 'total';
            else kind = 'annular';
          } else {
            // Non-central total/annular is extremely rare when shadow axis grazes within |rU| of the limb
            const rUAbs = Math.abs(rU);
            if (g.dPerp < R_EARTH_KM + rUAbs) {
              kind = rU > 0 ? 'total' : 'annular';
            } else {
              kind = 'partial';
            }
          }
          events.push({
            category: 'solar_eclipse',
            kind,
            jdUt: jdMax,
            gamma: (g.sign * g.dPerp) / R_EARTH_KM,
            central,
            penumbraRadiusKm: rP,
            umbraRadiusKm: rU,
          });
        }
      }
    }

    // ── Full Moon → Lunar eclipse check ──
    const jdFm = phaseJdUt(k + 0.5);
    if (jdFm >= jdStartUt - 1 && jdFm <= jdEndUt + 1 && lunarAxisGeometry(jdFm).dPerp < NO_ECLIPSE_KM) {
      const { x: jdMax } = goldenMin((t) => lunarAxisGeometry(t).dPerp, jdFm - 0.3, jdFm + 0.3, 1e-7);
      if (jdMax >= jdStartUt && jdMax <= jdEndUt) {
        const g = lunarAxisGeometry(jdMax);
        const { rP, rU } = earthShadowRadii(g);

        if (g.dPerp < rP + R_MOON_KM) {
          const umbralMagnitude = (rU + R_MOON_KM - g.dPerp) / (2 * R_MOON_KM);
          const penumbralMagnitude = (rP + R_MOON_KM - g.dPerp) / (2 * R_MOON_KM);
          const kind: LunarEclipseKind = umbralMagnitude >= 1 ? 'total' : umbralMagnitude > 0 ? 'partial' : 'penumbral';
          events.push({
            category: 'lunar_eclipse',
            kind,
            jdUt: jdMax,
            gamma: (g.sign * g.dPerp) / R_EARTH_KM,
            umbralMagnitude,
            penumbralMagnitude,
          });
        }
      }
    }
  }

  return events.sort((a, b) => a.jdUt - b.jdUt);
}

/** Combined chronological calendar: eclipses, oppositions, solar conjunctions, greatest elongations, planet pairs. */
export function findOrreryEvents(jdStartUt: number, jdEndUt: number, model: EphemerisModel = 'vsop87'): OrreryEvent[] {
  return [
    ...findEclipses(jdStartUt, jdEndUt),
    ...findPlanetaryEvents(jdStartUt, jdEndUt, EVENT_PLANETS, model),
    ...findGreatestElongations(jdStartUt, jdEndUt, model),
    ...findPlanetConjunctions(jdStartUt, jdEndUt, undefined, model),
  ]
    .sort((a, b) => a.jdUt - b.jdUt);
}
