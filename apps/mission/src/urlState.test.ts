import { describe, it, expect } from 'vitest';
import { parseHash } from '@usac/ui-kit';
import {
  DEFAULT_MISSION_STATE,
  MISSION_TABS,
  MISSION_TAB_PARAMS,
  buildMissionTabHash,
  missionStateToParams,
  parseMissionStateFromParams,
  parseMissionTab,
  pickTabParams,
  toMissionConfig,
} from './urlState';
import { computeMissionPlan } from '@usac/sim-core';

describe('Mission URL state encoding and tab routing', () => {
  it('parses all Mission tabs and falls back to planner', () => {
    expect(parseMissionTab(null)).toBe('planner');
    expect(parseMissionTab('unknown')).toBe('planner');
    expect(parseMissionTab('kepler')).toBe('kepler');
    expect(parseMissionTab('transfer')).toBe('transfer');
    expect(parseMissionTab('cr3bp')).toBe('cr3bp');
    expect(parseMissionTab('nbody')).toBe('nbody');
    expect(parseMissionTab('j2')).toBe('j2');
  });

  it('round-trips a custom multi-stage mission through URL query parameters without loss', () => {
    const custom = {
      from: 'earth' as const,
      to: 'mars' as const,
      transferMode: 'lambert' as const,
      depAltKm: 400,
      launchIso: '2026-11-14',
      tofDays: 270,
      tcmDvMs: 85,
      captureMode: 'orbit' as const,
      arrAltKm: 500,
      arrEcc: 0.65,
      ispS: 380,
    };
    const qs = new URLSearchParams(
      Object.entries(missionStateToParams(custom)).map(([k, v]) => [k, String(v)]),
    );
    const decoded = parseMissionStateFromParams(qs);
    expect(decoded).toEqual(custom);

    const plan = computeMissionPlan(toMissionConfig(decoded));
    expect(plan.valid).toBe(true);
    expect(plan.stages[2].dvKms).toBeCloseTo(0.085, 6);
  });

  it('preserves legacy B2 URL params (view=lambert, mode=bi) alongside tab=transfer without collision', () => {
    const parsed = parseHash('#/?tab=transfer&view=lambert&from=earth&to=mars&launch=2026-11-14&tof=270');
    expect(parseMissionTab(parsed.params.get('tab'))).toBe('transfer');
    expect(parsed.params.get('view')).toBe('lambert');
    expect(parsed.params.get('from')).toBe('earth');
    expect(parsed.params.get('to')).toBe('mars');
    expect(parsed.params.get('launch')).toBe('2026-11-14');
    expect(parsed.params.get('tof')).toBe('270');
  });

  it('falls back safely on invalid or out-of-range URL values', () => {
    const decoded = parseMissionStateFromParams(
      new URLSearchParams('from=earth&to=earth&h1=-50&e2=5&launch=bad-date&isp=NaN'),
    );
    expect(decoded.to).toBe('mars');
    expect(decoded.depAltKm).toBe(100);
    expect(decoded.arrEcc).toBe(0.95);
    expect(decoded.launchIso).toBe(DEFAULT_MISSION_STATE.launchIso);
    expect(decoded.ispS).toBe(DEFAULT_MISSION_STATE.ispS);
  });

  it('drops Kepler parameters when switching from ?tab=kepler&e=0.75 to Mission Planner', () => {
    const parsed = parseHash('#/?tab=kepler&e=0.75&q=0.4');
    const nextHash = buildMissionTabHash('kepler', 'planner', parsed.params);
    const nextParsed = parseHash(nextHash);
    expect(nextHash).toBe('#/');
    expect(nextParsed.params.has('e')).toBe(false);
    expect(nextParsed.params.has('q')).toBe(false);
    expect(nextParsed.params.has('tab')).toBe(false);
  });

  it('keeps only each tab’s own parameters across tab switches and prevents cross-tab leakage', () => {
    // 1. Start on Kepler with e=0.75 and speed=200; switch to CR3BP (which also has a `speed` param)
    const kepler = parseHash('#/?tab=kepler&e=0.75&speed=200');
    const savedKepler = pickTabParams('kepler', kepler.params);
    expect(savedKepler.get('e')).toBe('0.75');
    expect(savedKepler.get('speed')).toBe('200');
    expect(savedKepler.has('tab')).toBe(false);

    const cr3bpHash = buildMissionTabHash('kepler', 'cr3bp', kepler.params);
    const cr3bpParsed = parseHash(cr3bpHash);
    expect(cr3bpHash).toBe('#/?tab=cr3bp');
    expect(cr3bpParsed.params.has('e')).toBe(false);
    expect(cr3bpParsed.params.has('speed')).toBe(false);

    // 2. Switch from Mission Planner (with h1, tmode, from, to, tof) to Transfer: no planner params leak
    const planner = parseHash('#/?from=earth&to=jupiter&tmode=lambert&h1=400&launch=2026-11-14&tof=800');
    const transferHash = buildMissionTabHash('planner', 'transfer', planner.params);
    expect(transferHash).toBe('#/?tab=transfer');

    // 3. Returning to Kepler restores only Kepler's saved params and strips any foreign keys
    const pollutedSaved = new URLSearchParams('e=0.75&h1=400&j2i=98.2&sys=sunEarth');
    const backToKepler = buildMissionTabHash('planner', 'kepler', planner.params, pollutedSaved);
    const backParsed = parseHash(backToKepler);
    expect(backParsed.params.get('tab')).toBe('kepler');
    expect(backParsed.params.get('e')).toBe('0.75');
    expect(backParsed.params.has('h1')).toBe(false);
    expect(backParsed.params.has('j2i')).toBe(false);
    expect(backParsed.params.has('sys')).toBe(false);

    // 4. Every tab has an explicit allowlist and filters out params owned exclusively by other tabs
    for (const tab of MISSION_TABS) {
      const sample = new URLSearchParams('tab=kepler&e=0.75&h1=400&rb=3&cx=3.18&trails=false&j2i=98.2');
      const kept = pickTabParams(tab, sample);
      for (const k of kept.keys()) {
        expect(MISSION_TAB_PARAMS[tab]).toContain(k);
      }
    }
  });
});
