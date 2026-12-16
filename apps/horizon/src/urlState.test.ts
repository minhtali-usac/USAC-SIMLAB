import { describe, it, expect } from 'vitest';
import { parseHash } from '@usac/ui-kit';
import {
  HORIZON_TABS,
  HORIZON_TAB_PARAMS,
  parseHorizonTab,
  pickHorizonTabParams,
  buildHorizonTabHash,
} from './urlState';

describe('Horizon URL state and per-tab parameter isolation', () => {
  it('parses all Horizon tabs and falls back to geodesics', () => {
    expect(parseHorizonTab(null)).toBe('geodesics');
    expect(parseHorizonTab('unknown')).toBe('geodesics');
    expect(parseHorizonTab('geodesics')).toBe('geodesics');
    expect(parseHorizonTab('blackhole')).toBe('blackhole');
    expect(parseHorizonTab('kerr')).toBe('kerr');
    expect(parseHorizonTab('kerrimage')).toBe('kerrimage');
  });

  it('preserves legacy D2 and D3 query parameters on their respective tabs', () => {
    const d2 = parseHash('#/?tab=geodesics&mode=pe&p=12&e=0.6&n=6&newton=true');
    expect(parseHorizonTab(d2.params.get('tab'))).toBe('geodesics');
    const keptD2 = pickHorizonTabParams('geodesics', d2.params);
    expect(keptD2.get('mode')).toBe('pe');
    expect(keptD2.get('p')).toBe('12');
    expect(keptD2.get('e')).toBe('0.6');
    expect(keptD2.get('n')).toBe('6');
    expect(keptD2.get('newton')).toBe('true');

    const d3 = parseHash('#/?tab=blackhole&incl=88&r=30&disk=false&bg=grid&mass=m87');
    expect(parseHorizonTab(d3.params.get('tab'))).toBe('blackhole');
    const keptD3 = pickHorizonTabParams('blackhole', d3.params);
    expect(keptD3.get('incl')).toBe('88');
    expect(keptD3.get('r')).toBe('30');
    expect(keptD3.get('disk')).toBe('false');
    expect(keptD3.get('bg')).toBe('grid');
    expect(keptD3.get('mass')).toBe('m87');
  });

  it('prevents cross-tab parameter leakage when switching between geodesics, blackhole and kerr', () => {
    // 1. Geodesics -> Black Hole: p, e, mode must not leak
    const geo = parseHash('#/?tab=geodesics&mode=pe&p=12&e=0.6&clock=t');
    const toBh = buildHorizonTabHash('geodesics', 'blackhole', geo.params);
    const bhParsed = parseHash(toBh);
    expect(toBh).toBe('#/?tab=blackhole');
    expect(bhParsed.params.has('p')).toBe(false);
    expect(bhParsed.params.has('e')).toBe(false);
    expect(bhParsed.params.has('mode')).toBe(false);

    // 2. Black Hole -> Kerr: r, incl, disk, mass must not leak
    const bh = parseHash('#/?tab=blackhole&r=25&incl=85&disk=true&mass=stellar');
    const toKerr = buildHorizonTabHash('blackhole', 'kerr', bh.params);
    const kerrParsed = parseHash(toKerr);
    expect(toKerr).toBe('#/?tab=kerr');
    expect(kerrParsed.params.has('r')).toBe(false);
    expect(kerrParsed.params.has('incl')).toBe(false);
    expect(kerrParsed.params.has('mass')).toBe(false);

    // 3. Kerr -> Geodesics: ka, kview, kr0 must not leak; default tab omits tab=geodesics
    const kerr = parseHash('#/?tab=kerr&ka=0.95&kview=meridional&kr0=8&kth=0.18');
    const toGeo = buildHorizonTabHash('kerr', 'geodesics', kerr.params);
    expect(toGeo).toBe('#/');

    // 4. Returning to Kerr restores only Kerr params and strips any foreign keys
    const pollutedSaved = new URLSearchParams('ka=0.95&kview=meridional&p=12&incl=85');
    const backToKerr = buildHorizonTabHash('geodesics', 'kerr', geo.params, pollutedSaved);
    const backParsed = parseHash(backToKerr);
    expect(backParsed.params.get('tab')).toBe('kerr');
    expect(backParsed.params.get('ka')).toBe('0.95');
    expect(backParsed.params.get('kview')).toBe('meridional');
    expect(backParsed.params.has('p')).toBe(false);
    expect(backParsed.params.has('incl')).toBe(false);
  });

  it('has disjoint parameter allowlists across all Horizon tabs', () => {
    const seen = new Set<string>();
    for (const tab of HORIZON_TABS) {
      for (const key of HORIZON_TAB_PARAMS[tab]) {
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });
});
