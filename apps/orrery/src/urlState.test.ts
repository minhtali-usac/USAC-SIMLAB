import { describe, it, expect } from 'vitest';
import { calendarToJd, formatJdInScale, jdUtToTt, SECONDS_PER_DAY } from '@usac/sim-core';
import { parseHash } from '@usac/ui-kit';
import { epochParamsForJd, resolveUrlClock } from './urlState';

const FALLBACK_JD = calendarToJd(2026, 11, 23, 6, 0, 0);

describe('Orrery URL state & legacy link compatibility (E1 / A3 / F3)', () => {
  it('restores legacy E1 link parameters (UTC date, hour, body selection)', () => {
    const { params } = parseHash('#/?sel=earth&date=2024-04-08&hour=17&speed=0.0417');
    const c = resolveUrlClock(params, FALLBACK_JD, 7);
    expect(c.view).toBe('system');
    expect(c.scale).toBe('UTC');
    expect(c.jdUt).toBeCloseTo(calendarToJd(2024, 4, 8, 17, 0, 0), 8);
    expect(params.get('sel')).toBe('earth');
    expect(params.get('speed')).toBe('0.0417');
  });

  it('restores legacy A3 link parameters (view=moon, loc=sydney, local date & min)', () => {
    // 2024-01-25 17:54 UTC = 2024-01-26 03:54 Sydney (UTC+10, min=234)
    const { params } = parseHash('#/?view=moon&loc=sydney&date=2024-01-26&min=234');
    const c = resolveUrlClock(params, FALLBACK_JD, 7);
    expect(c.view).toBe('moon');
    expect(c.scale).toBe('LOCAL');
    expect(c.tz).toBe(10);
    expect(c.jdUt).toBeCloseTo(calendarToJd(2024, 1, 25, 17, 54, 0), 6);
  });

  it('restores legacy F3 link parameters (view=light, scene, roundTrip, speed index)', () => {
    const { params } = parseHash('#/?view=light&s=moon&rt=true&sp=0');
    const c = resolveUrlClock(params, FALLBACK_JD, 7);
    expect(c.view).toBe('light');
    expect(params.get('s')).toBe('moon');
    expect(params.get('rt')).toBe('true');
    expect(params.get('sp')).toBe('0');
  });

  it('supports explicit TT time scale in URL and round-trips via epochParamsForJd', () => {
    const targetJdUt = calendarToJd(2026, 8, 12, 17, 46, 0);
    const patch = epochParamsForJd(targetJdUt, 'TT', 0);
    const qs = new URLSearchParams();
    qs.set('scale', 'TT');
    qs.set('date', String(patch.date));
    qs.set('hour', String(patch.hour));

    const c = resolveUrlClock(qs, FALLBACK_JD, 7);
    expect(c.scale).toBe('TT');
    expect(Math.abs(c.jdUt - targetJdUt) * SECONDS_PER_DAY).toBeLessThan(2);
    const f = formatJdInScale(c.jdUt, 'TT', 0, true);
    expect(f.scaleLabel).toBe('TT');
    expect(jdUtToTt(c.jdUt)).toBeCloseTo(jdUtToTt(targetJdUt), 4);
  });
});
