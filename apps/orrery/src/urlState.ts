import {
  formatJdInScale, parseDateTimeInScale, type TimeScale,
} from '@usac/sim-core';
import { LOCATIONS } from './lib/astroTime';
import { parseOrreryView, type OrreryView } from './orreryMeta';

export interface ResolvedUrlClock {
  view: OrreryView;
  scale: TimeScale;
  tz: number;
  jdUt: number;
}

export function parseTimeScale(raw: string | null, fallback: TimeScale): TimeScale {
  if (raw === 'UTC' || raw === 'TT' || raw === 'LOCAL') return raw;
  return fallback;
}

/**
 * Resolve Orrery's active view, time scale, timezone offset and UT Julian Date from URL hash query params.
 * Preserves backward compatibility with legacy portal links:
 *  - E1: `#/e1?date=2024-04-08&hour=17&sel=earth&speed=0.0417`
 *  - A3: `#/a3?loc=sydney&date=2024-01-25&min=1074&speed=360`
 *  - F3: `#/f3?s=moon&rt=true&sp=0`
 */
export function resolveUrlClock(
  params: URLSearchParams,
  fallbackJdUt: number,
  browserTzHours: number,
): ResolvedUrlClock {
  const view = parseOrreryView(params.get('view'));
  const hasMin = params.has('min');
  const locId = params.get('loc') ?? 'hanoi';
  const locObj = LOCATIONS.find((l) => l.id === locId) ?? LOCATIONS[0];

  const defaultScale: TimeScale = view === 'moon' || hasMin ? 'LOCAL' : 'UTC';
  const scale = parseTimeScale(params.get('scale'), defaultScale);

  const tzRaw = params.get('tz');
  const tzParsed = tzRaw !== null ? Number(tzRaw) : NaN;
  const tz = Number.isFinite(tzParsed)
    ? Math.max(-12, Math.min(14, tzParsed))
    : view === 'moon' || hasMin
      ? locObj.tz
      : browserTzHours;

  const jdRaw = params.get('jd');
  if (jdRaw !== null && Number.isFinite(Number(jdRaw))) {
    return { view, scale, tz, jdUt: Number(jdRaw) };
  }

  const dateStr = params.get('date');
  if (dateStr) {
    let hourDecimal = 0;
    if (hasMin) {
      const m = Number(params.get('min'));
      if (Number.isFinite(m)) hourDecimal = Math.max(0, Math.min(1440, m)) / 60;
    } else if (params.has('hour')) {
      const h = Number(params.get('hour'));
      if (Number.isFinite(h)) hourDecimal = Math.max(0, Math.min(24, h));
    }
    const parsed = parseDateTimeInScale(dateStr, hourDecimal, scale, tz);
    if (parsed !== null) return { view, scale, tz, jdUt: parsed };
  }

  return { view, scale, tz, jdUt: fallbackJdUt };
}

/** Build a URL parameter patch representing `jdUt` formatted in the chosen `scale` and `tz`. */
export function epochParamsForJd(
  jdUt: number,
  scale: TimeScale,
  tz: number,
): Record<string, string | number | boolean | null> {
  const f = formatJdInScale(jdUt, scale, tz, true);
  const hourRounded = Math.round(f.hourDecimal * 3600) / 3600;
  return {
    date: f.isoDateStr,
    hour: Number(hourRounded.toFixed(4)),
    min: null,
    jd: null,
  };
}
