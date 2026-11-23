import { describe, it, expect } from 'vitest';
import { parseHash } from '@usac/ui-kit';
import { MODULES } from './registry';
import { MODULE_REDIRECTS, resolveLegacyRedirect, type RedirectTarget } from './redirects';

describe('legacy module redirect table (Gate 0)', () => {
  it('has a portal redirect entry for every id in registry.ts', () => {
    for (const m of MODULES) {
      expect(MODULE_REDIRECTS[m.id]).toEqual({ kind: 'portal', path: `/m/${m.id}` });
    }
    expect(Object.keys(MODULE_REDIRECTS).sort()).toEqual(MODULES.map((m) => m.id).sort());
  });

  it.each(MODULES.map((m) => m.id))(
    'redirects legacy #/%s?... to portal #/m/%s?... preserving parameters',
    (id) => {
      const qs = 'e=0.5&q=1.25&focus=mars&trail=true&label=hello%20world';
      const res = resolveLegacyRedirect(`#/${id}?${qs}`);
      expect(res).toEqual({
        id,
        target: `#/m/${id}?${qs}`,
        external: false,
        changed: true,
      });

      const parsed = parseHash(res!.target);
      expect(parsed.path).toBe(`/m/${id}`);
      expect(parsed.params.get('e')).toBe('0.5');
      expect(parsed.params.get('q')).toBe('1.25');
      expect(parsed.params.get('focus')).toBe('mars');
      expect(parsed.params.get('trail')).toBe('true');
      expect(parsed.params.get('label')).toBe('hello world');
    },
  );

  it.each(MODULES.map((m) => m.id))(
    'keeps canonical #/m/%s?... unchanged while preserving parameters',
    (id) => {
      const qs = 'a=1&b=2';
      const res = resolveLegacyRedirect(`#/m/${id}?${qs}`);
      expect(res).toEqual({
        id,
        target: `#/m/${id}?${qs}`,
        external: false,
        changed: false,
      });
    },
  );

  it('handles bare legacy links without query parameters and normalises case/trailing slash', () => {
    expect(resolveLegacyRedirect('#/b1')).toEqual({
      id: 'b1',
      target: '#/m/b1',
      external: false,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/E1/?date=2026-04-08')).toEqual({
      id: 'e1',
      target: '#/m/e1?date=2026-04-08',
      external: false,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/a3/?lat=10.8')).toEqual({
      id: 'a3',
      target: '#/m/a3?lat=10.8',
      external: false,
      changed: true,
    });
  });

  it('ignores non-module routes and unknown ids', () => {
    expect(resolveLegacyRedirect('')).toBeNull();
    expect(resolveLegacyRedirect('#/')).toBeNull();
    expect(resolveLegacyRedirect('#/about')).toBeNull();
    expect(resolveLegacyRedirect('#/unknown?x=1')).toBeNull();
    expect(resolveLegacyRedirect('#/m/unknown?x=1')).toBeNull();
    expect(resolveLegacyRedirect('#/m/b1/extra')).toBeNull();
  });

  it('supports external lab targets while preserving query parameters (for Gate 1+)', () => {
    const customTable: Record<string, RedirectTarget> = {
      e1: { kind: 'external', url: './orrery/#/' },
      b1: { kind: 'external', url: './mission/#/?mode=kepler' },
    };
    expect(resolveLegacyRedirect('#/e1?jd=2460000&scale=true', customTable)).toEqual({
      id: 'e1',
      target: './orrery/#/?jd=2460000&scale=true',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/e1?jd=2460000', customTable)).toEqual({
      id: 'e1',
      target: './orrery/#/?jd=2460000',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/b1?e=0.6', customTable)).toEqual({
      id: 'b1',
      target: './mission/#/?mode=kepler&e=0.6',
      external: true,
      changed: true,
    });
  });
});
