/**
 * Local circumstances of solar and lunar eclipses for an observer on the Earth's surface.
 *
 * Method (direct, no Besselian elements):
 *  - observer: geodetic latitude/longitude/height → Earth-fixed vector on the reference ellipsoid
 *    (Meeus, Astronomical Algorithms 2nd ed., ch. 11), turned into the J2000 ecliptic frame with the IAU rotation model
 *    (../ephemeris/rotation.ts);
 *  - Moon: Meeus ch. 47 (../ephemeris/satellites.ts); Sun: VSOP87 Earth, delayed by the Sun–Earth light time;
 *  - the eclipse runs while the topocentric separation d of the two disc centres is below ρ_sun + ρ_moon; it is total
 *    or annular while d < |ρ_moon − ρ_sun|. Magnitude = (ρ_sun + ρ_moon − d) / (2ρ_sun), the fraction of the Sun's
 *    diameter covered (Meeus ch. 54); obscuration = fraction of the Sun's area covered (./eclipse.ts).
 *
 * Simplifications (listed on the Model Card): UT1 ≈ UTC; ΔT after 2025 is a prediction (an error of δ seconds moves
 * the track by 15″·δ in longitude, e.g. 30 s ↔ 0.125°); spherical Moon without limb profile; sea-level horizon.
 */
import type { Vec3 } from '../math/vec';
import { AU, C, R_MOON, R_SUN, SECONDS_PER_DAY } from '../units/constants';
import { DEG, RAD } from '../units/convert';
import { bisect } from '../math/roots';
import { jdUtToTt } from '../time/julian';
import { vsop87Heliocentric } from '../ephemeris/vsop87';
import { satellitePosition } from '../ephemeris/satellites';
import { bodyToEcliptic, iauOrientation, matVec } from '../ephemeris/rotation';
import { refractionDeg } from './coords';
import { sunDiscCoverage } from './eclipse';
import { findEclipses, goldenMin, lunarShadowState, type LunarEclipseEvent, type SolarEclipseEvent } from './events';

const AU_KM = AU / 1000;
const R_SUN_KM = R_SUN / 1000;
const R_MOON_KM = R_MOON / 1000;
/** WGS84 reference ellipsoid: equatorial radius [km] and flattening (NIMA TR8350.2). */
const WGS84_A_KM = 6378.137;
const WGS84_F = 1 / 298.257223563;

/** True altitude of a disc centre when its upper limb touches the sea-level horizon: −34′ refraction − 16′ radius (Meeus ch. 15). */
const LIMB_ALT_DEG = -0.8333;

export interface Observer {
  /** Geodetic latitude, north positive [deg]. */
  lat: number;
  /** Longitude, east positive [deg]. */
  lon: number;
  /** Height above the ellipsoid [m]. */
  heightM?: number;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
/** Angle between two vectors; atan2 form stays accurate for the arcsecond separations met here. */
const angle = (a: Vec3, b: Vec3) =>
  Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), dot(a, b));

/** Observer's Earth-fixed position on the ellipsoid [km] (Meeus ch. 11). */
export function observerEarthFixedKm({ lat, lon, heightM = 0 }: Observer): Vec3 {
  const p = lat * DEG, l = lon * DEG;
  const e2 = WGS84_F * (2 - WGS84_F);
  const N = WGS84_A_KM / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  const h = heightM / 1000;
  return [(N + h) * Math.cos(p) * Math.cos(l), (N + h) * Math.cos(p) * Math.sin(l), (N * (1 - e2) + h) * Math.sin(p)];
}

export interface TopocentricSunMoon {
  /** Separation of the disc centres [deg]. */
  separationDeg: number;
  sunRadiusDeg: number;
  moonRadiusDeg: number;
  /** True (airless) altitude and azimuth from north through east [deg]. */
  sunAlt: number;
  sunAz: number;
  moonAlt: number;
  moonAz: number;
}

/** Geocentric Sun and Moon [km, ecliptic J2000] and the rotation from Earth-fixed to ecliptic axes. */
function geocentricSunMoon(jdUt: number) {
  const jdTt = jdUtToTt(jdUt);
  // The Sun is seen where it was one light time ago.
  const tau = AU / C / SECONDS_PER_DAY;
  const e = vsop87Heliocentric('earth', jdTt - tau);
  const sunGeo: Vec3 = [-e[0] * AU_KM, -e[1] * AU_KM, -e[2] * AU_KM];
  const moonGeo = satellitePosition('moon', jdTt);
  return { sunGeo, moonGeo, rot: bodyToEcliptic(iauOrientation('earth', jdTt, jdUt)) };
}

/** Topocentric Sun and Moon for an observer at a UT Julian date. */
export function topocentricSunMoon(jdUt: number, obs: Observer): TopocentricSunMoon {
  const { sunGeo, moonGeo, rot } = geocentricSunMoon(jdUt);
  const o = matVec(rot, observerEarthFixedKm(obs));
  const p = obs.lat * DEG, l = obs.lon * DEG;
  const up = matVec(rot, [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]);
  const north = matVec(rot, [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)]);
  const east = matVec(rot, [-Math.sin(l), Math.cos(l), 0]);
  const altAz = (v: Vec3) => {
    const d = len(v);
    const az = Math.atan2(dot(v, east), dot(v, north)) * RAD;
    return { alt: Math.asin(Math.max(-1, Math.min(1, dot(v, up) / d))) * RAD, az: (az + 360) % 360 };
  };
  const s = sub(sunGeo, o), m = sub(moonGeo, o);
  const sh = altAz(s), mh = altAz(m);
  return {
    separationDeg: angle(s, m) * RAD,
    sunRadiusDeg: Math.asin(R_SUN_KM / len(s)) * RAD,
    moonRadiusDeg: Math.asin(R_MOON_KM / len(m)) * RAD,
    sunAlt: sh.alt, sunAz: sh.az, moonAlt: mh.alt, moonAz: mh.az,
  };
}

export type LocalSolarKind = 'total' | 'annular' | 'partial';

export interface LocalInstant {
  jdUt: number;
  /** Apparent altitude (standard refraction added when the body is up) and azimuth [deg]. */
  altDeg: number;
  azDeg: number;
}

export interface LocalSolarEclipse {
  kind: LocalSolarKind;
  /** First and last contacts (partial phase). */
  c1: LocalInstant;
  c4: LocalInstant;
  /** Second and third contacts, only when total or annular here. */
  c2: LocalInstant | null;
  c3: LocalInstant | null;
  /** Smallest separation, whether or not the Sun is up. */
  max: LocalInstant;
  /** Fraction of the solar diameter / area covered at `max`. */
  magnitude: number;
  obscuration: number;
  /** Greatest phase while some of the Sun is above the horizon; null when the whole event is below it. */
  visibleMax: (LocalInstant & { magnitude: number; obscuration: number; kind: LocalSolarKind }) | null;
  /** True when the Sun rises or sets during the eclipse. */
  cutByHorizon: boolean;
}

const apparentAlt = (alt: number) => (alt > -1 ? alt + refractionDeg(alt) : alt);

function phaseAt(t: TopocentricSunMoon) {
  const { separationDeg: d, sunRadiusDeg: rs, moonRadiusDeg: rm } = t;
  const kind: LocalSolarKind = d < Math.abs(rm - rs) ? (rm > rs ? 'total' : 'annular') : 'partial';
  return { magnitude: (rs + rm - d) / (2 * rs), obscuration: sunDiscCoverage(rs, rm, d), kind };
}

/**
 * Cheap test that rejects observers the penumbra (or, with `central`, the umbra/antumbra) clearly misses. Sun, Moon and
 * Earth rotation are sampled every 5 min once for all observers. The discs approach each other at no more than about
 * 0.6°/h, so the true minimum is below the sampled one by less than 0.6 × 2.5/60 = 0.025°; 0.05° is allowed.
 */
function eclipseScreen(jdGreatestUt: number, central: boolean): (obs: Observer) => boolean {
  const samples = Array.from({ length: 85 }, (_, k) => geocentricSunMoon(jdGreatestUt + (k - 42) / 288));
  return (obs) => {
    const fixed = observerEarthFixedKm(obs);
    return samples.some(({ sunGeo, moonGeo, rot }) => {
      const o = matVec(rot, fixed), s = sub(sunGeo, o), m = sub(moonGeo, o);
      const rs = R_SUN_KM / len(s), rm = R_MOON_KM / len(m);
      return angle(s, m) < (central ? Math.abs(rm - rs) : rm + rs) + 0.05 * DEG;
    });
  };
}

/** Local circumstances near a geocentric greatest-eclipse instant; null when the penumbra misses the observer. */
export function localSolarEclipse(jdGreatestUt: number, obs: Observer): LocalSolarEclipse | null {
  const at = (jd: number) => topocentricSunMoon(jd, obs);
  // The penumbra crosses the Earth in under 6 h, so the local maximum is within ±3.5 h of greatest eclipse.
  const W = 3.5 / 24;
  const jdMax = goldenMin((t) => at(t).separationDeg, jdGreatestUt - W, jdGreatestUt + W, 1e-7).x;
  const m = at(jdMax);
  if (m.separationDeg >= m.sunRadiusDeg + m.moonRadiusDeg) return null;
  const instant = (jd: number): LocalInstant => { const t = at(jd); return { jdUt: jd, altDeg: apparentAlt(t.sunAlt), azDeg: t.sunAz }; };
  const outer = (jd: number) => { const t = at(jd); return t.separationDeg - t.sunRadiusDeg - t.moonRadiusDeg; };
  const inner = (jd: number) => { const t = at(jd); return t.separationDeg - Math.abs(t.moonRadiusDeg - t.sunRadiusDeg); };
  // A partial phase lasts at most ~3.6 h in all, so ±2.5 h from maximum always lies outside it.
  const H = 2.5 / 24, tol = 1e-7;
  const t1 = bisect(outer, jdMax - H, jdMax, tol), t4 = bisect(outer, jdMax, jdMax + H, tol);
  const ph = phaseAt(m);
  const central = ph.kind !== 'partial';
  const t2 = central ? bisect(inner, jdMax - 0.02, jdMax, tol) : null;
  const t3 = central ? bisect(inner, jdMax, jdMax + 0.02, tol) : null;

  // Visible part: the magnitude falls monotonically away from jdMax, so the best visible instant is the one nearest to it.
  const up = (jd: number) => at(jd).sunAlt - LIMB_ALT_DEG;
  const n = 60;
  let best: number | null = null, allUp = true;
  let prev = t1, fPrev = up(t1);
  const consider = (jd: number) => { if (best === null || Math.abs(jd - jdMax) < Math.abs(best - jdMax)) best = jd; };
  if (up(jdMax) >= 0) best = jdMax;
  if (fPrev >= 0) consider(t1); else allUp = false;
  for (let i = 1; i <= n; i++) {
    const jd = t1 + ((t4 - t1) * i) / n, f = up(jd);
    if (f >= 0) consider(jd); else allUp = false;
    if (f * fPrev < 0) consider(bisect(up, prev, jd, tol));
    prev = jd; fPrev = f;
  }
  const visibleMax = best === null ? null : { ...instant(best), ...phaseAt(at(best)) };
  return {
    ...ph,
    c1: instant(t1), c4: instant(t4),
    c2: t2 === null ? null : instant(t2), c3: t3 === null ? null : instant(t3),
    max: instant(jdMax), visibleMax, cutByHorizon: visibleMax !== null && !allUp,
  };
}

export interface LocalLunarEclipse {
  /** Contacts with the geometric shadow; null when that phase does not occur. Altitudes are the Moon's. */
  p1: LocalInstant; p4: LocalInstant;
  u1: LocalInstant | null; u4: LocalInstant | null;
  u2: LocalInstant | null; u3: LocalInstant | null;
  max: LocalInstant;
  /** True when the Moon is up at some time of the umbral phase (penumbral phase for a penumbral eclipse). */
  visible: boolean;
  /** True when the Moon is up during the whole of that phase. */
  fullyVisible: boolean;
}

/** Contact times of a lunar eclipse (the same everywhere) and the Moon's altitude at each for an observer. */
export function localLunarEclipse(ev: LunarEclipseEvent, obs: Observer): LocalLunarEclipse {
  const instant = (jd: number): LocalInstant => { const t = topocentricSunMoon(jd, obs); return { jdUt: jd, altDeg: apparentAlt(t.moonAlt), azDeg: t.moonAz }; };
  const contact = (f: (jd: number) => number, side: -1 | 1) => {
    const far = ev.jdUt + side * 0.17; // 4 h: longer than half of any penumbral phase
    return instant(side < 0 ? bisect(f, far, ev.jdUt, 1e-7) : bisect(f, ev.jdUt, far, 1e-7));
  };
  const pen = (jd: number) => { const s = lunarShadowState(jd); return s.axisDistanceKm - s.penumbraRadiusKm - R_MOON_KM; };
  const umb = (jd: number) => { const s = lunarShadowState(jd); return s.axisDistanceKm - s.umbraRadiusKm - R_MOON_KM; };
  const tot = (jd: number) => { const s = lunarShadowState(jd); return s.axisDistanceKm - s.umbraRadiusKm + R_MOON_KM; };
  const hasU = ev.kind !== 'penumbral', hasT = ev.kind === 'total';
  const p1 = contact(pen, -1), p4 = contact(pen, 1);
  const u1 = hasU ? contact(umb, -1) : null, u4 = hasU ? contact(umb, 1) : null;
  const u2 = hasT ? contact(tot, -1) : null, u3 = hasT ? contact(tot, 1) : null;
  const a = (u1 ?? p1).jdUt, b = (u4 ?? p4).jdUt;
  let nUp = 0;
  const n = 40;
  for (let i = 0; i <= n; i++) if (topocentricSunMoon(a + ((b - a) * i) / n, obs).moonAlt > LIMB_ALT_DEG) nUp++;
  return { p1, p4, u1, u2, u3, u4, max: instant(ev.jdUt), visible: nUp > 0, fullyVisible: nUp === n + 1 };
}

export interface LocalSolarSearchHit { event: SolarEclipseEvent; observerIndex: number; local: LocalSolarEclipse }

/**
 * Next solar eclipse visible from any of `observers` after jdStart (the Sun must be up at some moment).
 * `totalOnly` keeps eclipses that are total, with the Sun up, for at least one observer.
 * Among several observers the one with the largest visible magnitude is returned.
 */
export function nextLocalSolarEclipse(
  jdStartUt: number, observers: readonly Observer[], options: { totalOnly?: boolean; maxYears?: number } = {},
): LocalSolarSearchHit | null {
  const { totalOnly = false, maxYears = 100 } = options;
  for (let y = 0; y < maxYears; y++) {
    const a = jdStartUt + y * 365.25, b = jdStartUt + Math.min(y + 1, maxYears) * 365.25;
    for (const event of findEclipses(a, b)) {
      if (event.category !== 'solar_eclipse') continue;
      if (totalOnly && event.kind !== 'total' && event.kind !== 'hybrid') continue;
      let hit: LocalSolarSearchHit | null = null;
      const mayBeHit = eclipseScreen(event.jdUt, totalOnly);
      observers.forEach((o, observerIndex) => {
        if (!mayBeHit(o)) return;
        const local = localSolarEclipse(event.jdUt, o);
        if (!local?.visibleMax || local.c4.jdUt < jdStartUt) return;
        if (totalOnly && local.visibleMax.kind !== 'total') return;
        if (!hit || local.visibleMax.magnitude > hit.local.visibleMax!.magnitude) hit = { event, observerIndex, local };
      });
      if (hit) return hit;
    }
  }
  return null;
}

/** Next lunar eclipse whose umbral phase is visible from the observer (`totalOnly`: whose totality is, at maximum). */
export function nextLocalLunarEclipse(
  jdStartUt: number, obs: Observer, options: { totalOnly?: boolean; maxYears?: number } = {},
): { event: LunarEclipseEvent; local: LocalLunarEclipse } | null {
  const { totalOnly = false, maxYears = 30 } = options;
  for (let y = 0; y < maxYears; y++) {
    for (const event of findEclipses(jdStartUt + y * 365.25, jdStartUt + (y + 1) * 365.25)) {
      if (event.category !== 'lunar_eclipse' || event.kind === 'penumbral') continue;
      if (totalOnly && event.kind !== 'total') continue;
      const local = localLunarEclipse(event, obs);
      if (local.visible && (!totalOnly || local.max.altDeg > 0)) return { event, local };
    }
  }
  return null;
}
