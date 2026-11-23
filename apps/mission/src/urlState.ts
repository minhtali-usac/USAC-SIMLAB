import { dateToJD, type MissionCaptureMode, type MissionConfig, type MissionTransferMode, type PlanetId } from '@usac/sim-core';

export type MissionTab = 'planner' | 'kepler' | 'transfer' | 'cr3bp' | 'nbody' | 'j2';

export const MISSION_TABS: readonly MissionTab[] = ['planner', 'kepler', 'transfer', 'cr3bp', 'nbody', 'j2'];

/** URL query parameter keys owned by each Mission tab (excluding the shared `tab` selector). */
export const MISSION_TAB_PARAMS: Record<MissionTab, readonly string[]> = {
  planner: ['from', 'to', 'tmode', 'h1', 'launch', 'tof', 'tcm', 'cap', 'h2', 'e2', 'isp'],
  kepler: ['preset', 'q', 'e', 'm', 'mr', 'frame', 'areas', 'vec', 'n', 'span', 'speed'],
  transfer: ['view', 'from', 'to', 'mode', 'rb', 'launch', 'tof'],
  cr3bp: ['sys', 'mu', 'ic', 'hill', 'hmode', 'cx', 'tol', 'speed'],
  nbody: ['scene', 'int', 'h', 'speed', 'trails'],
  j2: ['j2p', 'j2h', 'j2e', 'j2i', 'j2spd'],
};

/** Extract only the URL parameters owned by `tab` (never including `tab` or foreign tab params). */
export function pickTabParams(tab: MissionTab, params: URLSearchParams): URLSearchParams {
  const allowed = new Set(MISSION_TAB_PARAMS[tab]);
  const kept = new URLSearchParams();
  for (const [k, v] of params.entries()) {
    if (allowed.has(k)) kept.set(k, v);
  }
  return kept;
}

/**
 * Build the hash URL when switching from `currentTab` to `nextTab`.
 * Each tab keeps only its own parameters: parameters belonging to `currentTab` are never leaked
 * into `nextTab`, and optional `savedForNext` parameters are filtered through `pickTabParams`.
 */
export function buildMissionTabHash(
  currentTab: MissionTab,
  nextTab: MissionTab,
  currentParams: URLSearchParams,
  savedForNext?: URLSearchParams,
  path = '/',
): string {
  const out = new URLSearchParams();
  if (nextTab !== 'planner') out.set('tab', nextTab);
  const source = nextTab === currentTab ? currentParams : savedForNext;
  if (source) {
    for (const [k, v] of pickTabParams(nextTab, source).entries()) {
      out.set(k, v);
    }
  }
  const qs = out.toString();
  return `#${path}${qs ? `?${qs}` : ''}`;
}

const VALID_PLANETS: readonly PlanetId[] = [
  'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
];

export function parseMissionTab(raw: string | null): MissionTab {
  if (
    raw === 'planner' ||
    raw === 'kepler' ||
    raw === 'transfer' ||
    raw === 'cr3bp' ||
    raw === 'nbody' ||
    raw === 'j2'
  ) {
    return raw;
  }
  return 'planner';
}

export function parsePlanetId(raw: string | null, fallback: PlanetId): PlanetId {
  if (raw && (VALID_PLANETS as readonly string[]).includes(raw)) return raw as PlanetId;
  return fallback;
}

export interface MissionUrlState {
  from: PlanetId;
  to: PlanetId;
  transferMode: MissionTransferMode;
  depAltKm: number;
  launchIso: string;
  tofDays: number;
  tcmDvMs: number;
  captureMode: MissionCaptureMode;
  arrAltKm: number;
  arrEcc: number;
  ispS: number;
}

export const DEFAULT_MISSION_STATE: MissionUrlState = {
  from: 'earth',
  to: 'mars',
  transferMode: 'hohmann',
  depAltKm: 200,
  launchIso: '2026-11-14',
  tofDays: 259,
  tcmDvMs: 0,
  captureMode: 'orbit',
  arrAltKm: 300,
  arrEcc: 0,
  ispS: 350,
};

function clampNum(raw: string | null, fallback: number, min: number, max: number): number {
  if (raw === null || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function parseIsoDate(raw: string | null, fallback: string): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const t = Date.parse(`${raw}T00:00:00Z`);
    if (Number.isFinite(t)) return raw;
  }
  return fallback;
}

/** Decode multi-stage mission state from URL hash query parameters. */
export function parseMissionStateFromParams(params: URLSearchParams): MissionUrlState {
  const from = parsePlanetId(params.get('from'), DEFAULT_MISSION_STATE.from);
  let to = parsePlanetId(params.get('to'), DEFAULT_MISSION_STATE.to);
  if (to === from) to = from === 'earth' ? 'mars' : 'earth';

  const tmodeRaw = params.get('tmode');
  const transferMode: MissionTransferMode =
    tmodeRaw === 'lambert' || tmodeRaw === 'hohmann' ? tmodeRaw : DEFAULT_MISSION_STATE.transferMode;

  const capRaw = params.get('cap');
  const captureMode: MissionCaptureMode =
    capRaw === 'flyby' || capRaw === 'orbit' ? capRaw : DEFAULT_MISSION_STATE.captureMode;

  return {
    from,
    to,
    transferMode,
    depAltKm: clampNum(params.get('h1'), DEFAULT_MISSION_STATE.depAltKm, 100, 50_000),
    launchIso: parseIsoDate(params.get('launch'), DEFAULT_MISSION_STATE.launchIso),
    tofDays: Math.round(clampNum(params.get('tof'), DEFAULT_MISSION_STATE.tofDays, 20, 20_000)),
    tcmDvMs: Math.round(clampNum(params.get('tcm'), DEFAULT_MISSION_STATE.tcmDvMs, 0, 5000)),
    captureMode,
    arrAltKm: clampNum(params.get('h2'), DEFAULT_MISSION_STATE.arrAltKm, 100, 100_000),
    arrEcc: clampNum(params.get('e2'), DEFAULT_MISSION_STATE.arrEcc, 0, 0.95),
    ispS: Math.round(clampNum(params.get('isp'), DEFAULT_MISSION_STATE.ispS, 150, 5000)),
  };
}

/** Encode multi-stage mission state into URL query parameters (preserving non-default values cleanly). */
export function missionStateToParams(
  st: MissionUrlState,
): Record<string, string | number | boolean | null> {
  return {
    from: st.from,
    to: st.to,
    tmode: st.transferMode,
    h1: Math.round(st.depAltKm),
    launch: st.launchIso,
    tof: Math.round(st.tofDays),
    tcm: Math.round(st.tcmDvMs),
    cap: st.captureMode,
    h2: Math.round(st.arrAltKm),
    e2: Number(st.arrEcc.toFixed(3)),
    isp: Math.round(st.ispS),
  };
}

/** Convert URL-decoded MissionUrlState into a sim-core MissionConfig. */
export function toMissionConfig(st: MissionUrlState): MissionConfig {
  return {
    from: st.from,
    to: st.to,
    transferMode: st.transferMode,
    depAltKm: st.depAltKm,
    jdDep: dateToJD(new Date(`${st.launchIso}T00:00:00Z`)),
    tofDays: st.tofDays,
    tcmDvMs: st.tcmDvMs,
    captureMode: st.captureMode,
    arrAltKm: st.arrAltKm,
    arrEcc: st.arrEcc,
    ispS: st.ispS,
  };
}
