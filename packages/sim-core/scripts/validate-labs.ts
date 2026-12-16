/** Reports for the three labs: local eclipses (Orrery), published mission figures (Mission), Kerr image (Horizon). */
import fs from 'node:fs';
import path from 'node:path';
import {
  EHT_M87, MISSION_BENCHMARKS, MISSION_BENCHMARK_URL, calendarToJd, computeBenchmark, findEclipses, jdUtToTt,
  kerrIscoRadius, kerrPhotonImpactParam, kerrPhotonOrbitOmega, kerrShadowEdgeError, kerrShadowSize, localSolarEclipse,
  type LunarEclipseEvent, type SolarEclipseEvent,
} from '../src';

const write = (name: string, body: object) => {
  const out = path.resolve(__dirname, `../../../docs/validation/${name}.json`);
  fs.writeFileSync(out, `${JSON.stringify({ generated: new Date().toISOString(), ...body }, null, 2)}\n`);
  console.log('→', out);
};
const find = (cat: string, y: number, m: number, d: number) =>
  findEclipses(calendarToJd(y, m, d) - 2, calendarToJd(y, m, d) + 3).find((e) => e.category === cat)!;
const errS = (jdUt: number, y: number, m: number, d: number, hms: [number, number, number]) => (jdUtToTt(jdUt) - calendarToJd(y, m, d, ...hms)) * 86400;

// ── Orrery ── reference values: NASA/GSFC Five Millennium catalogues and path tables (F. Espenak)
const solar: [number, number, number, [number, number, number], number][] = [
  [2024, 4, 8, [18, 18, 29], 0.3431], [2026, 8, 12, [17, 47, 6], 0.8977], [2027, 8, 2, [10, 7, 50], 0.1421],
  [2028, 7, 22, [2, 56, 40], -0.6056], [2070, 4, 11, [2, 36, 9], 0.3652],
];
const lunar: [number, number, number, [number, number, number], number, number][] = [
  [2024, 3, 25, [7, 13, 59], 0.9557, -0.1325], [2024, 9, 18, [2, 45, 25], 1.0372, 0.0848], [2025, 3, 14, [6, 59, 56], 2.2595, 1.1784],
  [2025, 9, 7, [18, 12, 58], 2.344, 1.3619], [2026, 3, 3, [11, 34, 52], 2.1838, 1.1507], [2026, 8, 28, [4, 14, 4], 1.9645, 0.9299],
];
const central: [number, number, number, number, number, number][] = [
  [2024, 4, 8, 25 + 29.1 / 60, -(103 + 56.8 / 60), 268.2], [2024, 4, 8, 31 + 43.2 / 60, -(97 + 22.2 / 60), 263.7],
  [2070, 4, 11, 14 + 41.2 / 60, 108 + 26.4 / 60, 179.8],
];
write('Orrery-eclipses', {
  sources: ['https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html', 'https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html', 'https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2024Apr08Tpath.html', 'https://eclipse.gsfc.nasa.gov/SEpath/SEpath2051/SE2070Apr11Tpath.html'],
  solar: solar.map(([y, m, d, t, g]) => {
    const e = find('solar_eclipse', y, m, d) as SolarEclipseEvent;
    return { date: `${y}-${m}-${d}`, kind: e.kind, greatestErrS: errS(e.jdUt, y, m, d, t), gammaErr: e.gamma - g };
  }),
  lunar: lunar.map(([y, m, d, t, p, u]) => {
    const e = find('lunar_eclipse', y, m, d) as LunarEclipseEvent;
    return { date: `${y}-${m}-${d}`, kind: e.kind, greatestErrS: errS(e.jdUt, y, m, d, t), penumbralMagErr: e.penumbralMagnitude - p, umbralMagErr: e.umbralMagnitude - u };
  }),
  centralDuration: central.map(([y, m, d, lat, lon, nasaS]) => {
    const l = localSolarEclipse(find('solar_eclipse', y, m, d).jdUt, { lat, lon })!;
    return { date: `${y}-${m}-${d}`, lat, lon, nasaS, modelS: (l.c3!.jdUt - l.c2!.jdUt) * 86400 };
  }),
});

// ── Mission ──
write('Mission-published', {
  sources: MISSION_BENCHMARK_URL,
  rows: MISSION_BENCHMARKS.map((b) => {
    const m = computeBenchmark(b);
    return { id: b.id, launch: b.launch, arrival: b.arrival, approximate: b.approximate, published: b.published, model: Object.fromEntries(Object.keys(b.published).map((k) => [k, m[k as keyof typeof m]])) };
  }),
});

// ── Horizon ──
const rad = Math.PI / 180;
const grid = [0, 0.3, 0.6, 0.9, 0.998].flatMap((a) => [2, 17, 45, 70, 90].map((i) => ({ a, inclDeg: i, ...kerrShadowSize(a, i * rad), tracedVsAnalyticRel: kerrShadowEdgeError(a, i * rad) })));
write('Horizon-kerr', {
  method: 'Analytic critical curve (Bardeen 1973) vs the capture border bisected on integrated geodesics; G = c = M = 1',
  maxEdgeRelErr: Math.max(...grid.map((r) => r.tracedVsAnalyticRel)),
  shadow: grid,
  orbits: [0, 0.3, 0.6, 0.9, 0.998].map((a) => ({
    a, iscoPrograde: kerrIscoRadius(a, true), iscoRetrograde: kerrIscoRadius(a, false), photonOmegaPrograde: kerrPhotonOrbitOmega(a, true),
    omegaTimesXiMinus1: kerrPhotonOrbitOmega(a, true) * kerrPhotonImpactParam(a, true) - 1,
  })),
  ehtM87: {
    source: 'https://arxiv.org/abs/1906.11238', ...EHT_M87,
    shadowUas: [0, 0.5, 0.94].map((a) => ({ a, diameter: kerrShadowSize(a, EHT_M87.inclinationDeg * rad).meanDiameter * EHT_M87.thetaGUas })),
  },
});
