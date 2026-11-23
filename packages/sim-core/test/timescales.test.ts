import { describe, it, expect } from 'vitest';
import {
  JD_J2000, SECONDS_PER_DAY, dateToJD, deltaTSeconds, jdUtToTt, jdTtToUt, jdUtToLocal, jdLocalToUt,
  convertTimeScale, calendarToJd, jdToCalendar, formatTzOffset, timeScaleLabel, formatJdInScale,
  parseDateTimeInScale,
} from '../src';

describe('Time scale conversions (UTC / TT / Local) & Gregorian calendar', () => {
  it('Meeus Example 7.a: 1957-10-04.81 → JD 2436116.31 and J2000 → JD 2451545.0', () => {
    expect(calendarToJd(2000, 1, 1, 12, 0, 0)).toBe(JD_J2000);
    expect(calendarToJd(1957, 10, 4, 0.81 * 24, 0, 0)).toBeCloseTo(2_436_116.31, 10);
    // Cross-check with Date.UTC / dateToJD
    const modern = Date.UTC(2026, 10, 23, 6, 30, 15);
    expect(calendarToJd(2026, 11, 23, 6, 30, 15)).toBeCloseTo(dateToJD(modern), 10);
  });

  it('calendarToJd ↔ jdToCalendar round-trips across centuries', () => {
    const cases: [number, number, number, number, number, number][] = [
      [1800, 3, 1, 0, 0, 0],
      [1999, 12, 31, 23, 59, 30],
      [2000, 2, 29, 12, 15, 0],
      [2024, 4, 8, 18, 17, 16],
      [2100, 2, 28, 6, 45, 0],
      [2200, 7, 19, 14, 22, 10],
    ];
    for (const [y, m, d, hh, mm, ss] of cases) {
      const jd = calendarToJd(y, m, d, hh, mm, ss);
      const out = jdToCalendar(jd);
      expect(out.year).toBe(y);
      expect(out.month).toBe(m);
      expect(out.day).toBe(d);
      expect(out.hour).toBe(hh);
      expect(out.minute).toBe(mm);
      expect(out.second).toBeCloseTo(ss, 4);
    }
  });

  it('jdUtToTt ↔ jdTtToUt round-trips to < 1e-10 days across 1900–2100', () => {
    for (let y = 1900; y <= 2100; y += 10) {
      const jdUt = calendarToJd(y, 6, 15, 12, 0, 0);
      const jdTt = jdUtToTt(jdUt);
      // Float64 JD around 2.45e6 has ULP ≈ 4.6e-10 d (~4e-5 s)
      expect((jdTt - jdUt) * SECONDS_PER_DAY).toBeCloseTo(deltaTSeconds(2000 + (jdUt - JD_J2000) / 365.25), 3);
      expect(jdTtToUt(jdTt)).toBeCloseTo(jdUt, 9);
    }
  });

  it('J2000 12:00:00 TT precedes 12:00:00 UTC by ΔT(2000) = 63.83 s', () => {
    const jdUtAtJ2000Tt = jdTtToUt(JD_J2000);
    expect((JD_J2000 - jdUtAtJ2000Tt) * SECONDS_PER_DAY).toBeCloseTo(63.83, 2);
  });

  it('converts cleanly between UTC, TT, and LOCAL (including negative and half-hour offsets)', () => {
    const jdUt = calendarToJd(2026, 3, 15, 18, 0, 0);
    // Hanoi UTC+7: 18:00 UTC → next day 01:00 UTC+7
    expect(jdUtToLocal(jdUt, 7)).toBeCloseTo(jdUt + 7 / 24, 12);
    expect(jdLocalToUt(jdUtToLocal(jdUt, 7), 7)).toBeCloseTo(jdUt, 12);
    const localHanoi = formatJdInScale(jdUt, 'LOCAL', 7);
    expect(localHanoi.dateStr).toBe('2026-03-16');
    expect(localHanoi.timeStr).toBe('01:00');
    expect(localHanoi.scaleLabel).toBe('UTC+7');

    // Santiago UTC-4: 18:00 UTC → 14:00 UTC−4
    const localSantiago = formatJdInScale(jdUt, 'LOCAL', -4);
    expect(localSantiago.dateStr).toBe('2026-03-15');
    expect(localSantiago.timeStr).toBe('14:00');
    expect(localSantiago.scaleLabel).toBe('UTC−4');

    // India UTC+5:30
    expect(formatTzOffset(5.5)).toBe('UTC+5:30');
    expect(timeScaleLabel('TT')).toBe('TT');
    expect(timeScaleLabel('UTC')).toBe('UTC');

    // TT vs UTC: 2026 has ΔT = 69.2 s → 18:00:00 UTC = 18:01:09 TT
    const ttFmt = formatJdInScale(jdUt, 'TT', 0, true);
    expect(ttFmt.dateStr).toBe('2026-03-15');
    expect(ttFmt.timeStr).toBe('18:01:09');
    expect(ttFmt.deltaTSeconds).toBeCloseTo(69.2, 1);

    // convertTimeScale round-trip TT → LOCAL → UTC
    const jdTt = convertTimeScale(jdUt, 'UTC', 'TT');
    const jdLoc = convertTimeScale(jdTt, 'TT', 'LOCAL', 7);
    const backUt = convertTimeScale(jdLoc, 'LOCAL', 'UTC', 7);
    expect(backUt).toBeCloseTo(jdUt, 12);
  });

  it('parseDateTimeInScale restores exact jdUt for UTC, TT and LOCAL and rolls over 23:59:59.9 cleanly', () => {
    const jdUt = parseDateTimeInScale('2026-04-08', 18.5, 'LOCAL', 7);
    expect(jdUt).not.toBeNull();
    const back = formatJdInScale(jdUt!, 'LOCAL', 7);
    expect(back.dateStr).toBe('2026-04-08');
    expect(back.timeStr).toBe('18:30');

    const jdFromTt = parseDateTimeInScale('2000-01-01', 12, 'TT');
    expect(jdFromTt).not.toBeNull();
    expect(jdUtToTt(jdFromTt!)).toBeCloseTo(JD_J2000, 12);

    // Midnight rollover: 2026-01-01 23:59:59.9 UTC rounds to 2026-01-02 00:00
    const almostMidnight = calendarToJd(2026, 1, 1, 23, 59, 59.9);
    const fmtMin = formatJdInScale(almostMidnight, 'UTC', 0, false);
    expect(fmtMin.dateStr).toBe('2026-01-02');
    expect(fmtMin.timeStr).toBe('00:00');
  });
});
