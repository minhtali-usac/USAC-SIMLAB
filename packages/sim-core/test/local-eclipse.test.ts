import { describe, it, expect } from 'vitest';
import {
  calendarToJd, deltaTSeconds, findEclipses, findGreatestElongations, findPlanetConjunctions, jdUtToTt,
  localLunarEclipse, localSolarEclipse, nextLocalLunarEclipse, nextLocalSolarEclipse, topocentricSunMoon,
  type LunarEclipseEvent, type SolarEclipseEvent,
} from '../src';

const near = (cat: 'solar_eclipse' | 'lunar_eclipse', y: number, m: number, d: number) =>
  findEclipses(calendarToJd(y, m, d) - 2, calendarToJd(y, m, d) + 3).find((e) => e.category === cat)!;
const dm = (deg: number, min: number) => deg + min / 60;

describe('Eclipses vs NASA/GSFC catalogues (SEcat5, LEcat5; TD of greatest eclipse)', () => {
  it('solar: greatest eclipse within 30 s, γ within 0.002, all total', () => {
    // https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html
    const ref: [number, number, number, [number, number, number], number][] = [
      [2024, 4, 8, [18, 18, 29], 0.3431], [2026, 8, 12, [17, 47, 6], 0.8977], [2027, 8, 2, [10, 7, 50], 0.1421],
      [2028, 7, 22, [2, 56, 40], -0.6056], [2070, 4, 11, [2, 36, 9], 0.3652],
    ];
    for (const [y, m, d, td, gamma] of ref) {
      const e = near('solar_eclipse', y, m, d) as SolarEclipseEvent;
      expect(e.kind).toBe('total');
      expect(Math.abs(jdUtToTt(e.jdUt) - calendarToJd(y, m, d, ...td)) * 86400).toBeLessThan(30);
      expect(Math.abs(e.gamma - gamma)).toBeLessThan(0.002);
    }
  });

  it('lunar: kind, greatest eclipse within 30 s, magnitudes within 0.004 (Danjon shadow)', () => {
    // https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html
    const ref: [number, number, number, [number, number, number], string, number, number][] = [
      [2024, 3, 25, [7, 13, 59], 'penumbral', 0.9557, -0.1325], [2024, 9, 18, [2, 45, 25], 'partial', 1.0372, 0.0848],
      [2025, 3, 14, [6, 59, 56], 'total', 2.2595, 1.1784], [2025, 9, 7, [18, 12, 58], 'total', 2.3440, 1.3619],
      [2026, 3, 3, [11, 34, 52], 'total', 2.1838, 1.1507], [2026, 8, 28, [4, 14, 4], 'partial', 1.9645, 0.9299],
    ];
    for (const [y, m, d, td, kind, pen, umb] of ref) {
      const e = near('lunar_eclipse', y, m, d) as LunarEclipseEvent;
      expect(e.kind).toBe(kind);
      expect(Math.abs(jdUtToTt(e.jdUt) - calendarToJd(y, m, d, ...td)) * 86400).toBeLessThan(30);
      expect(Math.abs(e.penumbralMagnitude - pen)).toBeLessThan(0.004);
      expect(Math.abs(e.umbralMagnitude - umb)).toBeLessThan(0.004);
    }
  });

  it('ΔT prediction reproduces the 135.4 s NASA uses in 2070 and is continuous', () => {
    expect(deltaTSeconds(2070.28)).toBeCloseTo(135.4, 0);
    expect(deltaTSeconds(2026.95)).toBeCloseTo(69.2, 6);
    expect(Math.abs(deltaTSeconds(2050.001) - deltaTSeconds(2049.999))).toBeLessThan(0.1);
  });
});

describe('Local solar circumstances vs NASA path tables', () => {
  it('2024-04-08: on the central line totality lasts 4m28.2s and 4m23.7s, Sun 70° and 66° high', () => {
    // SEpath/SEpath2001/SE2024Apr08Tpath.html, rows 18:18 and 18:40 UT. Ours run ~3 s longer: NASA uses a smaller lunar radius (k = 0.272281) for umbral contacts.
    const g = near('solar_eclipse', 2024, 4, 8).jdUt;
    const rows: [number, number, [number, number], number, number, number][] = [
      [dm(25, 29.1), -dm(103, 56.8), [18, 18], 268.2, 70, 151], [dm(31, 43.2), -dm(97, 22.2), [18, 40], 263.7, 66, 185],
    ];
    for (const [lat, lon, [h, mi], dur, alt, az] of rows) {
      const l = localSolarEclipse(g, { lat, lon })!;
      expect(l.kind).toBe('total');
      expect(Math.abs((l.c3!.jdUt - l.c2!.jdUt) * 86400 - dur)).toBeLessThan(4);
      expect(Math.abs(l.max.jdUt - calendarToJd(2024, 4, 8, h, mi)) * 1440).toBeLessThan(1);
      expect(Math.abs(l.max.altDeg - alt)).toBeLessThan(1);
      expect(Math.abs(l.max.azDeg - az)).toBeLessThan(3);
      expect(l.magnitude).toBeGreaterThan(1);
      expect(l.obscuration).toBe(1);
    }
  });

  it('2024-04-08: the path limits separate total from partial (points 15 km inside and outside, 18:40 UT)', () => {
    const g = near('solar_eclipse', 2024, 4, 8).jdUt;
    const N = [dm(32, 23.5), -dm(98, 1.3)], S = [dm(31, 3.1), -dm(96, 43.3)];
    const len = Math.hypot(N[0] - S[0], (N[1] - S[1]) * Math.cos(0.55));
    const u = [(N[0] - S[0]) / len, (N[1] - S[1]) / len], k = 15 / 111.2;
    const at = (p: number[], s: number) => localSolarEclipse(g, { lat: p[0] + s * k * u[0], lon: p[1] + s * k * u[1] })!.kind;
    expect(at(N, -1)).toBe('total'); expect(at(N, 1)).toBe('partial');
    expect(at(S, 1)).toBe('total'); expect(at(S, -1)).toBe('partial');
  });

  it('2070-04-11 crosses central Viet Nam: 2m59.8s on the central line (14°41.2′N 108°26.4′E), partial in Ha Noi', () => {
    // SEpath/SEpath2051/SE2070Apr11Tpath.html, row 01:23 UT (ΔT = 135.4 s)
    const g = near('solar_eclipse', 2070, 4, 11).jdUt;
    const l = localSolarEclipse(g, { lat: dm(14, 41.2), lon: dm(108, 26.4) })!;
    expect(l.kind).toBe('total');
    expect(Math.abs((l.c3!.jdUt - l.c2!.jdUt) * 86400 - 179.8)).toBeLessThan(8);
    expect(Math.abs(l.max.jdUt - calendarToJd(2070, 4, 11, 1, 23)) * 1440).toBeLessThan(1.5);
    expect(localSolarEclipse(g, { lat: 21.0285, lon: 105.8542 })!.kind).toBe('partial');
  });

  it('2027-08-02 from Hue: begins ~18:01 local with the Sun 4° high and is cut by sunset', () => {
    // https://en.tutiempo.net/solar-eclipse/hue/2-august-2027.html: start 18:01:18, altitude 4°, 8.5 % at sunset
    const l = localSolarEclipse(near('solar_eclipse', 2027, 8, 2).jdUt, { lat: 16.46667, lon: 107.6 })!;
    expect(Math.abs(l.c1.jdUt - calendarToJd(2027, 8, 2, 11, 1, 18)) * 86400).toBeLessThan(60);
    expect(Math.abs(l.c1.altDeg - 4)).toBeLessThan(1);
    expect(l.cutByHorizon).toBe(true);
    expect(Math.abs(l.visibleMax!.magnitude - 0.085)).toBeLessThan(0.01);
  });

  it('no eclipse where the penumbra misses, and nothing visible where the Sun is down', () => {
    const g = near('solar_eclipse', 2024, 4, 8).jdUt;
    expect(localSolarEclipse(g, { lat: 21.03, lon: 105.85 })?.visibleMax ?? null).toBeNull();
    expect(localSolarEclipse(g, { lat: -33.87, lon: 151.21 })?.visibleMax ?? null).toBeNull();
  });

  it('contacts are ordered and the discs touch exactly at first contact', () => {
    const o = { lat: 32.78, lon: -96.8 };
    const l = localSolarEclipse(near('solar_eclipse', 2024, 4, 8).jdUt, o)!;
    const t = [l.c1, l.c2!, l.max, l.c3!, l.c4].map((c) => c.jdUt);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    const c = topocentricSunMoon(l.c1.jdUt, o);
    expect(Math.abs(c.separationDeg - c.sunRadiusDeg - c.moonRadiusDeg)).toBeLessThan(1e-4);
  });
});

describe('Next eclipse for an observer', () => {
  const vn = [{ lat: 21.0285, lon: 105.8542 }, { lat: 16.4637, lon: 107.5909 }, { lat: 14.35, lon: 108.0 }, { lat: 10.8231, lon: 106.6297 }];
  const start = calendarToJd(2026, 12, 17);
  it('next total solar eclipse at any of four Vietnamese sites after Dec 2026 is 2070-04-11, at Kon Tum', () => {
    const h = nextLocalSolarEclipse(start, vn, { totalOnly: true })!;
    expect(Math.abs(h.event.jdUt - calendarToJd(2070, 4, 11, 2, 34))).toBeLessThan(0.01);
    expect(h.observerIndex).toBe(2);
  });
  it('2027-08-02 grazes Ha Dong and just misses central Ha Noi, whose next one is 2028-07-22', () => {
    // https://en.tutiempo.net/solar-eclipse/ha-dong/2-august-2027.html: 18:14:56 – 18:19:22 local
    const l = nextLocalSolarEclipse(start, [{ lat: 20.9725, lon: 105.77722 }])!.local;
    expect(Math.abs(l.c1.jdUt - calendarToJd(2027, 8, 2, 11, 14, 56)) * 86400).toBeLessThan(30);
    expect(Math.abs(l.c4.jdUt - calendarToJd(2027, 8, 2, 11, 19, 22)) * 86400).toBeLessThan(30);
    expect(Math.abs(nextLocalSolarEclipse(start, [vn[0]])!.event.jdUt - calendarToJd(2028, 7, 22, 2, 55))).toBeLessThan(0.01);
  });
  it('next visible total lunar eclipse from Ha Noi is 2028-12-31', () => {
    const l = nextLocalLunarEclipse(start, vn[0], { totalOnly: true })!;
    expect(Math.abs(l.event.jdUt - calendarToJd(2028, 12, 31, 16, 52))).toBeLessThan(0.01);
    expect(l.local.fullyVisible).toBe(true);
  });
  it('lunar contacts are ordered P1 < U1 < U2 < max < U3 < U4 < P4', () => {
    const l = localLunarEclipse(near('lunar_eclipse', 2025, 9, 7) as LunarEclipseEvent, vn[0]);
    const t = [l.p1, l.u1!, l.u2!, l.max, l.u3!, l.u4!, l.p4].map((c) => c.jdUt);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    expect(l.visible).toBe(true);
  });
});

describe('Greatest elongations and planet conjunctions', () => {
  it('2026 greatest elongations match NAOJ: angle to 1.5′, time within 6 h (the maximum is flat)', () => {
    // https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_fy_en.cgi?year=2026 (JST = UT + 9 h)
    const ref: [string, string, number, number, number, number][] = [
      ['mercury', 'east', 2, 20, 3, dm(18, 7)], ['mercury', 'west', 4, 4, 7, dm(27, 49)], ['mercury', 'east', 6, 16, 5, dm(24, 31)],
      ['mercury', 'west', 8, 2, 17, dm(19, 28)], ['venus', 'east', 8, 15, 15, dm(45, 53)], ['mercury', 'east', 10, 12, 19, dm(25, 10)],
      ['mercury', 'west', 11, 21, 8, dm(19, 37)],
    ];
    const ev = findGreatestElongations(calendarToJd(2026, 1, 1), calendarToJd(2026, 12, 31));
    expect(ev.length).toBe(ref.length);
    ref.forEach(([p, side, m, d, hJst, ang], i) => {
      expect(ev[i].planet).toBe(p);
      expect(ev[i].kind).toBe(`greatest_elongation_${side}`);
      expect(Math.abs(ev[i].elongationDeg - ang) * 60).toBeLessThan(1.5);
      expect(Math.abs(ev[i].jdUt - calendarToJd(2026, m, d, hJst - 9)) * 24).toBeLessThan(6);
    });
  });
  it('finds the 2020-12-21 Jupiter–Saturn great conjunction, 0.10° apart', () => {
    const ev = findPlanetConjunctions(calendarToJd(2020, 12, 1), calendarToJd(2020, 12, 31));
    expect(ev).toHaveLength(1);
    expect(ev[0].planets).toEqual(['jupiter', 'saturn']);
    expect(Math.abs(ev[0].jdUt - calendarToJd(2020, 12, 21, 18))).toBeLessThan(0.1);
    expect(ev[0].separationDeg).toBeCloseTo(0.1, 1);
  });
});
