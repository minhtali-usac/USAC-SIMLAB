/**
 * Published interplanetary figures next to the same quantities from this package's patched-conic planner
 * (../orbits/mission.ts). Only numbers printed in the cited source are listed; nothing is fitted.
 *
 * Sources:
 *  [NASA-HB] Burke, L. M., Falck, R. D. & McGuire, M. L. (2010), Interplanetary Mission Design Handbook: Earth-to-Mars
 *            Mission Opportunities 2026 to 2045, NASA/TM-2010-216764, Tables 2 and 3 (solver: MIDAS).
 *            https://ntrs.nasa.gov/citations/20100037210
 *  [MRO-PK]  NASA/JPL (2006), Mars Reconnaissance Orbiter Arrival press kit: launch 12 Aug 2005, insertion 10 Mar 2006,
 *            "about 1,000 meters per second", first orbit ~400 km × 44,000 km altitude, 35 hours.
 *            https://www.jpl.nasa.gov/news/press_kits/mro-arrival.pdf
 */
import { dateToJD } from '../time/julian';
import { PLANETS } from '../celestial/planets';
import { computeMissionPlan, type MissionConfig } from '../orbits/mission';

export type BenchmarkQuantity = 'c3' | 'vInfArr' | 'dvCapture' | 'capturePeriodH';

export interface MissionBenchmark {
  id: string;
  /** ISO dates (00:00 UTC). */
  launch: string;
  arrival: string;
  arrAltKm: number;
  arrEcc: number;
  captureMode: MissionConfig['captureMode'];
  /** 'hohmann' compares the ideal circular, coplanar transfer with the same published opportunity. */
  transferMode: MissionConfig['transferMode'];
  published: Partial<Record<BenchmarkQuantity, number>>;
  /** True when the source itself prints a rounded or planned value. */
  approximate: boolean;
  source: 'NASA-HB' | 'MRO-PK';
}

export const MISSION_BENCHMARK_URL: Record<MissionBenchmark['source'], string> = {
  'NASA-HB': 'https://ntrs.nasa.gov/citations/20100037210',
  'MRO-PK': 'https://www.jpl.nasa.gov/news/press_kits/mro-arrival.pdf',
};

const R_MARS_KM = PLANETS.find((p) => p.id === 'mars')!.radiusKm;
/** Eccentricity of an orbit given by its periapsis and apoapsis altitudes above Mars [km]. */
const eccFromAltitudes = (hp: number, ha: number) => (ha - hp) / (2 * R_MARS_KM + ha + hp);

const flyby = { transferMode: 'lambert' as const, arrAltKm: 300, arrEcc: 0, captureMode: 'flyby' as const, approximate: false, source: 'NASA-HB' as const };

export const MISSION_BENCHMARKS: MissionBenchmark[] = [
  { id: 'hohmann', launch: '2026-10-31', arrival: '2027-08-19', published: { c3: 9.144, vInfArr: 2.729 }, ...flyby, transferMode: 'hohmann' },
  { id: '2026-I', launch: '2026-11-14', arrival: '2027-08-09', published: { c3: 11.11, vInfArr: 2.915 }, ...flyby },
  { id: '2026-II', launch: '2026-10-31', arrival: '2027-08-19', published: { c3: 9.144, vInfArr: 2.729 }, ...flyby },
  { id: '2028-II', launch: '2028-12-02', arrival: '2029-10-16', published: { c3: 8.928, vInfArr: 3.261 }, ...flyby },
  {
    id: 'MRO', launch: '2005-08-12', arrival: '2006-03-10', arrAltKm: 400, arrEcc: eccFromAltitudes(400, 44_000),
    transferMode: 'lambert', captureMode: 'orbit', published: { dvCapture: 1.0, capturePeriodH: 35 }, approximate: true, source: 'MRO-PK',
  },
];

/** Planner configuration of a benchmark: real ephemerides, 200 km parking orbit (it does not affect the compared values). */
export function benchmarkConfig(b: MissionBenchmark): MissionConfig {
  const jdDep = dateToJD(Date.parse(`${b.launch}T00:00:00Z`));
  return {
    from: 'earth', to: 'mars', transferMode: b.transferMode, depAltKm: 200, jdDep,
    tofDays: dateToJD(Date.parse(`${b.arrival}T00:00:00Z`)) - jdDep, tcmDvMs: 0,
    captureMode: b.captureMode, arrAltKm: b.arrAltKm, arrEcc: b.arrEcc, ispS: 320,
  };
}

/** The same quantities from this package: C3 [km²/s²], v∞ and Δv [km/s], capture period [h]. */
export function computeBenchmark(b: MissionBenchmark): Record<BenchmarkQuantity, number> {
  const p = computeMissionPlan(benchmarkConfig(b));
  return {
    c3: p.c3Km2S2, vInfArr: p.vInfArrKms,
    dvCapture: (p.captureBurn?.dvMs ?? NaN) / 1000, capturePeriodH: (p.captureBurn?.periodCapS ?? NaN) / 3600,
  };
}
