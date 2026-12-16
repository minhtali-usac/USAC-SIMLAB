export type HorizonTab = 'geodesics' | 'blackhole' | 'kerr' | 'kerrimage';

export const HORIZON_TABS: readonly HorizonTab[] = ['geodesics', 'blackhole', 'kerr', 'kerrimage'];

/**
 * URL query parameter keys owned by each Horizon tab (excluding the shared `tab` selector).
 * Keeping per-tab allowlists prevents parameter leakage when switching views.
 */
export const HORIZON_TAB_PARAMS: Record<HorizonTab, readonly string[]> = {
  geodesics: ['mode', 'p', 'e', 'r0', 'v', 'n', 'clock', 'newton', 'speed'],
  blackhole: ['r', 'incl', 'az', 'fov', 'disk', 'rin', 'rout', 'bg', 'dop', 'anim', 'ov', 'exp', 'mass'],
  kerr: ['ka', 'kview', 'kpro', 'ktype', 'kr0', 'kv', 'kth', 'kspan', 'kspd', 'kcmp'],
  kerrimage: ['ia', 'ii', 'idisk', 'iout', 'icol', 'icurve', 'ifine'],
};

export function parseHorizonTab(raw: string | null): HorizonTab {
  return HORIZON_TABS.find((t) => t === raw) ?? 'geodesics';
}

/** Extract only the URL parameters owned by `tab` (never including `tab` or foreign tab params). */
export function pickHorizonTabParams(tab: HorizonTab, params: URLSearchParams): URLSearchParams {
  const allowed = new Set(HORIZON_TAB_PARAMS[tab]);
  const kept = new URLSearchParams();
  for (const [k, v] of params.entries()) {
    if (allowed.has(k)) kept.set(k, v);
  }
  return kept;
}

/**
 * Build the hash URL when switching from `currentTab` to `nextTab`.
 * Parameters owned by `currentTab` never leak into `nextTab`; optional `savedForNext`
 * is filtered through `pickHorizonTabParams`.
 */
export function buildHorizonTabHash(
  currentTab: HorizonTab,
  nextTab: HorizonTab,
  currentParams: URLSearchParams,
  savedForNext?: URLSearchParams,
  path = '/',
): string {
  const out = new URLSearchParams();
  if (nextTab !== 'geodesics') out.set('tab', nextTab);
  const source = nextTab === currentTab ? currentParams : savedForNext;
  if (source) {
    for (const [k, v] of pickHorizonTabParams(nextTab, source).entries()) {
      out.set(k, v);
    }
  }
  const qs = out.toString();
  return `#${path}${qs ? `?${qs}` : ''}`;
}
