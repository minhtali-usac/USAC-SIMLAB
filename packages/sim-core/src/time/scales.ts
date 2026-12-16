/**
 * Time scale conversions (UTC, TT, local civil time) and proleptic Gregorian calendar ↔ Julian Date.
 *
 * References:
 * - Meeus, J. (1998). Astronomical Algorithms, 2nd ed., Willmann-Bell, ch. 7 (pp. 60–63, Julian Day & calendar).
 * - IAU 1991 Resolution A4 / IAU 2000 Resolution B1.9: TT = UT1 + ΔT.
 * - Simplification: UT1 ≈ UTC (|UT1 − UTC| < 0.9 s per ITU-R TF.460) and ΔT interpolated from
 *   Espenak & Meeus / IERS observed values in `deltaTSeconds` (observed to 2027, then the Espenak & Meeus prediction;
 *   TODO: cần xác minh / update future ΔT from IERS Bulletin A).
 * - ISO 8601 fixed UTC offsets for local civil time: JD_local = JD_UTC + tzOffsetHours / 24.
 */
import { JD_J2000, JULIAN_YEAR_DAYS, SECONDS_PER_DAY } from '../units/constants';
import { deltaTSeconds, jdUtToTt } from './julian';

export type TimeScale = 'UTC' | 'TT' | 'LOCAL';

export interface CalendarDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/**
 * Convert a TT Julian Date to a UT (≈ UTC) Julian Date by inverting `jdUtToTt`.
 * Since |d(ΔT)/dt| < 2 s/yr ≈ 6e-8, fixed-point iteration converges to float64 precision in ≤ 4 steps.
 */
export function jdTtToUt(jdTt: number): number {
  let jdUt = jdTt - deltaTSeconds(2000 + (jdTt - JD_J2000) / JULIAN_YEAR_DAYS) / SECONDS_PER_DAY;
  for (let i = 0; i < 4; i++) {
    const dt = deltaTSeconds(2000 + (jdUt - JD_J2000) / JULIAN_YEAR_DAYS);
    jdUt = jdTt - dt / SECONDS_PER_DAY;
  }
  return jdUt;
}

/** Convert a UT/UTC Julian Date to a local civil Julian Date for a fixed UTC offset [hours]. */
export function jdUtToLocal(jdUt: number, tzOffsetHours: number): number {
  return jdUt + tzOffsetHours / 24;
}

/** Convert a local civil Julian Date (fixed UTC offset [hours]) to UT/UTC Julian Date. */
export function jdLocalToUt(jdLocal: number, tzOffsetHours: number): number {
  return jdLocal - tzOffsetHours / 24;
}

/** Convert a Julian Date value between any two scales ('UTC' | 'TT' | 'LOCAL'). */
export function convertTimeScale(jd: number, from: TimeScale, to: TimeScale, tzOffsetHours = 0): number {
  if (from === to) return jd;
  const jdUt = from === 'UTC' ? jd : from === 'TT' ? jdTtToUt(jd) : jdLocalToUt(jd, tzOffsetHours);
  if (to === 'UTC') return jdUt;
  if (to === 'TT') return jdUtToTt(jdUt);
  return jdUtToLocal(jdUt, tzOffsetHours);
}

/**
 * Proleptic Gregorian calendar date/time → Julian Date (Meeus ch. 7, eq. 7.1, Gregorian branch).
 * Matches `dateToJD(Date.UTC(...))` across modern dates while remaining valid in float64 across millennia.
 */
export function calendarToJd(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const dayFraction = day + (hour + (minute + second / 60) / 60) / 24;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + dayFraction + B - 1524.5;
}

/**
 * Julian Date → proleptic Gregorian calendar date/time (Meeus ch. 7, p. 63, Gregorian branch).
 */
export function jdToCalendar(jd: number): CalendarDateTime {
  const zf = jd + 0.5;
  let Z = Math.floor(zf);
  const F = zf - Z;
  let totalSec = F * SECONDS_PER_DAY;
  // Float64 JD around 2.45e6 has ULP ≈ 4.6e-10 d (~40 µs); snap within 0.5 ms of exact integer seconds
  const nearestSec = Math.round(totalSec);
  if (Math.abs(totalSec - nearestSec) < 5e-4) totalSec = nearestSec;
  if (totalSec >= SECONDS_PER_DAY) {
    Z += 1;
    totalSec -= SECONDS_PER_DAY;
  }

  const alpha = Math.floor((Z - 1_867_216.25) / 36_524.25);
  const A = Z + 1 + alpha - Math.floor(alpha / 4);
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;

  const hour = Math.floor(totalSec / 3600);
  const minute = Math.floor((totalSec - hour * 3600) / 60);
  const second = Math.max(0, totalSec - hour * 3600 - minute * 60);
  return { year, month, day, hour, minute, second };
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const pad4 = (n: number) => String(n).padStart(4, '0');

/** Format a fixed UTC offset in hours as "UTC+7", "UTC−4", "UTC+5:30", or "UTC+0". */
export function formatTzOffset(tzOffsetHours: number): string {
  const sign = tzOffsetHours >= 0 ? '+' : '−';
  const abs = Math.abs(tzOffsetHours);
  const h = Math.floor(abs + 1e-9);
  const m = Math.round((abs - h) * 60);
  return m > 0 ? `UTC${sign}${h}:${pad2(m)}` : `UTC${sign}${h}`;
}

/** Explicit human-readable label for a time scale ('UTC', 'TT', or 'UTC±h'). */
export function timeScaleLabel(scale: TimeScale, tzOffsetHours = 0): string {
  if (scale === 'UTC') return 'UTC';
  if (scale === 'TT') return 'TT';
  return formatTzOffset(tzOffsetHours);
}

export interface FormattedTimeInScale {
  /** Calendar date in the requested scale, "YYYY-MM-DD" (with Unicode minus for negative years). */
  dateStr: string;
  /** HTML <input type="date"> compatible date "YYYY-MM-DD" (ASCII minus if negative). */
  isoDateStr: string;
  /** Time of day in the requested scale, "HH:MM" or "HH:MM:SS". */
  timeStr: string;
  /** Combined "YYYY-MM-DD HH:MM" (or with seconds). */
  dateTimeStr: string;
  /** Explicit time-scale tag ("UTC", "TT", or "UTC+7" etc.). */
  scaleLabel: string;
  /** Julian Date expressed in the displayed scale. */
  jdInScale: number;
  /** Underlying UT/UTC Julian Date. */
  jdUt: number;
  /** Corresponding Terrestrial Time Julian Date. */
  jdTt: number;
  /** ΔT = TT − UT1 [s] at this epoch. */
  deltaTSeconds: number;
  /** Fractional hour of day [0, 24) in the displayed scale. */
  hourDecimal: number;
}

/**
 * Format an instant given as `jdUt` (UTC ≈ UT1) into the chosen display time scale,
 * rounding cleanly to the nearest minute (or second) so 23:59:59.9 rolls over to 00:00:00.
 */
export function formatJdInScale(
  jdUt: number,
  scale: TimeScale,
  tzOffsetHours = 0,
  withSeconds = false,
): FormattedTimeInScale {
  const jdTt = jdUtToTt(jdUt);
  const jdInScale = scale === 'UTC' ? jdUt : scale === 'TT' ? jdTt : jdUtToLocal(jdUt, tzOffsetHours);
  const stepDays = withSeconds ? 1 / SECONDS_PER_DAY : 1 / 1440;
  const rounded = jdToCalendar(jdInScale + stepDays / 2);
  const exact = jdToCalendar(jdInScale);

  const absY = pad4(Math.abs(rounded.year));
  const dateStr = `${rounded.year < 0 ? '−' : ''}${absY}-${pad2(rounded.month)}-${pad2(rounded.day)}`;
  const isoDateStr = `${rounded.year < 0 ? '-' : ''}${absY}-${pad2(rounded.month)}-${pad2(rounded.day)}`;
  const timeStr = withSeconds
    ? `${pad2(rounded.hour)}:${pad2(rounded.minute)}:${pad2(Math.floor(rounded.second))}`
    : `${pad2(rounded.hour)}:${pad2(rounded.minute)}`;

  return {
    dateStr,
    isoDateStr,
    timeStr,
    dateTimeStr: `${dateStr} ${timeStr}`,
    scaleLabel: timeScaleLabel(scale, tzOffsetHours),
    jdInScale,
    jdUt,
    jdTt,
    deltaTSeconds: (jdTt - jdUt) * SECONDS_PER_DAY,
    hourDecimal: exact.hour + exact.minute / 60 + exact.second / 3600,
  };
}

/**
 * Parse a calendar date "YYYY-MM-DD" and decimal hour [0, 24] interpreted in `scale`
 * (with `tzOffsetHours` when `scale === 'LOCAL'`) and return the corresponding `jdUt`.
 */
export function parseDateTimeInScale(
  dateStr: string,
  hourDecimal: number,
  scale: TimeScale,
  tzOffsetHours = 0,
): number | null {
  const m = /^(-?\d{1,5})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isFinite(year) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const jdInScale = calendarToJd(year, month, day, hourDecimal, 0, 0);
  return convertTimeScale(jdInScale, scale, 'UTC', tzOffsetHours);
}
