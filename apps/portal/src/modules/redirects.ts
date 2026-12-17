import { MODULES } from './registry';

export type RedirectTarget =
  | { kind: 'portal'; path: string }
  | { kind: 'external'; url: string };

export interface ResolvedRedirect {
  /** Matched module id (lowercase). */
  id: string;
  /** Destination hash (`#/m/<id>?...`) or external lab URL with query parameters preserved. */
  target: string;
  /** True when the module now lives in a standalone lab app outside the portal. */
  external: boolean;
  /** True when the incoming hash differs from `target` and should be replaced/redirected. */
  changed: boolean;
}

/**
 * Per-module overrides for standalone lab apps:
 *  - Gate 1: Orrery owns E1, A3, F3
 *  - Gate 2: Mission owns B1, B2, B3, B4
 *  - Gate 3: Horizon owns D2, D3, D4, D6
 */
const LAB_OVERRIDES: Partial<Record<string, RedirectTarget>> = {
  e1: { kind: 'external', url: './orrery/#/' },
  a3: { kind: 'external', url: './orrery/#/?view=moon' },
  f3: { kind: 'external', url: './orrery/#/?view=light' },
  b1: { kind: 'external', url: './mission/#/?tab=kepler' },
  b2: { kind: 'external', url: './mission/#/?tab=transfer' },
  b3: { kind: 'external', url: './mission/#/?tab=cr3bp' },
  b4: { kind: 'external', url: './mission/#/?tab=nbody' },
  d2: { kind: 'external', url: './horizon/#/?tab=geodesics' },
  d3: { kind: 'external', url: './horizon/#/?tab=blackhole' },
  d4: { kind: 'external', url: './horizon/#/?tab=kerr' },
  d6: { kind: 'external', url: './horizon/#/?tab=kerrimage' },
};

/**
 * Legacy-link redirect table keyed by every module id in `registry.ts`.
 * Maps `#/<id>?...` (and `#/m/<id>?...`) to its current destination while preserving parameters.
 */
export const MODULE_REDIRECTS: Record<string, RedirectTarget> = Object.fromEntries(
  MODULES.map((m) => [
    m.id,
    LAB_OVERRIDES[m.id] ?? ({ kind: 'portal', path: `/m/${m.id}` } satisfies RedirectTarget),
  ]),
);

/**
 * Resolve a legacy or canonical module hash (`#/<id>?...` or `#/m/<id>?...`) through the
 * redirect table, preserving all query parameters verbatim.
 *
 * Returns `null` for non-module routes (e.g. `#/`, `#/about`, or unknown ids).
 */
export function resolveLegacyRedirect(
  hash: string,
  table: Record<string, RedirectTarget> = MODULE_REDIRECTS,
): ResolvedRedirect | null {
  const stripped = hash.replace(/^#/, '');
  const qIdx = stripped.indexOf('?');
  const rawPath = (qIdx >= 0 ? stripped.slice(0, qIdx) : stripped) || '/';
  const rawQs = qIdx >= 0 ? stripped.slice(qIdx + 1) : '';

  const match = /^\/(?:m\/)?([a-z0-9_-]+)\/?$/i.exec(rawPath);
  if (!match) return null;

  const id = match[1].toLowerCase();
  const entry = table[id];
  if (!entry) return null;

  const suffix = rawQs ? `?${rawQs}` : '';

  if (entry.kind === 'external') {
    const sep = entry.url.includes('?') ? '&' : '?';
    const target = rawQs ? `${entry.url}${sep}${rawQs}` : entry.url;
    return { id, target, external: true, changed: true };
  }

  const target = `#${entry.path}${suffix}`;
  const current = `#${rawPath}${suffix}`;
  return { id, target, external: false, changed: current !== target };
}
