import { describe, it, expect } from 'vitest';
import {
  calendarToJd, findEclipses, findPlanetaryEvents, findOrreryEvents, jdToCalendar,
} from '../src';

describe('Astronomical event calendar (eclipses, oppositions, conjunctions)', () => {
  it('detects known solar eclipses (2023-10-14 annular, 2024-04-08 total, 2026-08-12 total) within 5 min of NASA greatest eclipse', () => {
    const events = findEclipses(calendarToJd(2023, 10, 1), calendarToJd(2026, 9, 1));
    const solar = events.filter((e) => e.category === 'solar_eclipse');

    const findNear = (y: number, m: number, d: number, hh: number, mm: number) => {
      const ref = calendarToJd(y, m, d, hh, mm);
      const hit = solar.find((e) => Math.abs(e.jdUt - ref) < 0.5);
      return { hit, errMin: hit ? Math.abs(hit.jdUt - ref) * 1440 : Infinity };
    };

    // NASA Five Millennium Canon greatest-eclipse instants (UT):
    // 2023-10-14 17:59:29 UT (Annular)
    const oct2023 = findNear(2023, 10, 14, 17, 59);
    expect(oct2023.hit?.kind).toBe('annular');
    expect(oct2023.hit?.central).toBe(true);
    expect(oct2023.errMin).toBeLessThan(5);

    // 2024-04-08 18:17:16 UT (Total)
    const apr2024 = findNear(2024, 4, 8, 18, 17);
    expect(apr2024.hit?.kind).toBe('total');
    expect(apr2024.hit?.central).toBe(true);
    expect(apr2024.errMin).toBeLessThan(5);

    // 2026-08-12 17:46:06 UT (Total)
    const aug2026 = findNear(2026, 8, 12, 17, 46);
    expect(aug2026.hit?.kind).toBe('total');
    expect(aug2026.hit?.central).toBe(true);
    expect(aug2026.errMin).toBeLessThan(5);
  });

  it('detects known lunar eclipses (2025-03-14 total, 2025-09-07 total, 2026-03-03 total) within 5 min of NASA greatest eclipse', () => {
    const events = findEclipses(calendarToJd(2025, 1, 1), calendarToJd(2026, 4, 1));
    const lunar = events.filter((e) => e.category === 'lunar_eclipse');

    const findNear = (y: number, m: number, d: number, hh: number, mm: number) => {
      const ref = calendarToJd(y, m, d, hh, mm);
      const hit = lunar.find((e) => Math.abs(e.jdUt - ref) < 0.5);
      return { hit, errMin: hit ? Math.abs(hit.jdUt - ref) * 1440 : Infinity };
    };

    // 2025-03-14 06:58:43 UT (Total lunar eclipse)
    const mar2025 = findNear(2025, 3, 14, 6, 59);
    expect(mar2025.hit?.kind).toBe('total');
    expect(mar2025.hit!.umbralMagnitude).toBeGreaterThan(1);
    expect(mar2025.errMin).toBeLessThan(5);

    // 2025-09-07 18:11:43 UT (Total lunar eclipse, visible across Vietnam)
    const sep2025 = findNear(2025, 9, 7, 18, 12);
    expect(sep2025.hit?.kind).toBe('total');
    expect(sep2025.hit!.umbralMagnitude).toBeGreaterThan(1);
    expect(sep2025.errMin).toBeLessThan(5);

    // 2026-03-03 11:33:46 UT (Total lunar eclipse)
    const mar2026 = findNear(2026, 3, 3, 11, 34);
    expect(mar2026.hit?.kind).toBe('total');
    expect(mar2026.errMin).toBeLessThan(5);
  });

  it('finds planetary oppositions and conjunctions in 2025–2026 matching published almanac dates', () => {
    const ev = findPlanetaryEvents(calendarToJd(2025, 1, 1), calendarToJd(2026, 12, 31));

    // Mars opposition: 2025-01-16 ~02:39 UT
    const marsOpp = ev.find((e) => e.planet === 'mars' && e.kind === 'opposition');
    expect(marsOpp).toBeDefined();
    expect(Math.abs(marsOpp!.jdUt - calendarToJd(2025, 1, 16, 2, 39)) * 24).toBeLessThan(2);
    expect(marsOpp!.elongationDeg).toBeGreaterThan(174);

    // Jupiter opposition: 2026-01-10 ~08:34 UT
    const jupOpp = ev.find((e) => e.planet === 'jupiter' && e.kind === 'opposition');
    expect(jupOpp).toBeDefined();
    expect(Math.abs(jupOpp!.jdUt - calendarToJd(2026, 1, 10, 8, 34)) * 24).toBeLessThan(2);

    // Saturn opposition: 2025-09-21 ~05:45 UT
    const satOpp = ev.find((e) => e.planet === 'saturn' && e.kind === 'opposition');
    expect(satOpp).toBeDefined();
    expect(Math.abs(satOpp!.jdUt - calendarToJd(2025, 9, 21, 5, 45)) * 24).toBeLessThan(3);

    // Venus inferior conjunction: 2025-03-23 ~01:07 UT (Earth–Venus distance ~0.28 au)
    const venusInf = ev.find((e) => e.planet === 'venus' && e.kind === 'inferior_conjunction');
    expect(venusInf).toBeDefined();
    expect(Math.abs(venusInf!.jdUt - calendarToJd(2025, 3, 23, 1, 7)) * 24).toBeLessThan(3);
    expect(venusInf!.distanceEarthAu).toBeLessThan(0.35);

    // Mercury should have both inferior and superior conjunctions every year
    const mercInf = ev.filter((e) => e.planet === 'mercury' && e.kind === 'inferior_conjunction');
    const mercSup = ev.filter((e) => e.planet === 'mercury' && e.kind === 'superior_conjunction');
    expect(mercInf.length).toBeGreaterThanOrEqual(5);
    expect(mercSup.length).toBeGreaterThanOrEqual(5);
  });

  it('findOrreryEvents returns chronologically sorted mixed eclipses and planetary events', () => {
    const start = calendarToJd(2026, 1, 1);
    const end = calendarToJd(2026, 12, 31, 23, 59);
    const all = findOrreryEvents(start, end);
    expect(all.length).toBeGreaterThan(15);
    for (let i = 1; i < all.length; i++) {
      expect(all[i].jdUt).toBeGreaterThanOrEqual(all[i - 1].jdUt);
    }
    const cats = new Set(all.map((e) => e.category));
    expect(cats.has('solar_eclipse')).toBe(true);
    expect(cats.has('lunar_eclipse')).toBe(true);
    expect(cats.has('planet')).toBe(true);
    for (const e of all) {
      expect(jdToCalendar(e.jdUt).year).toBe(2026);
    }
  });
});
