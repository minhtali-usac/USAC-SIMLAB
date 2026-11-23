import { describe, it, expect } from 'vitest';
import { parseHash } from '@usac/ui-kit';
import { MODULES } from './registry';
import { MODULE_REDIRECTS, resolveLegacyRedirect, type RedirectTarget } from './redirects';

const ORRERY_EXPECTED: Record<string, string> = {
  e1: './orrery/#/',
  a3: './orrery/#/?view=moon',
  f3: './orrery/#/?view=light',
};

describe('legacy module redirect table (Gate 0 + Gate 1 Orrery)', () => {
  it('has a redirect entry for every id in registry.ts (Orrery for e1/a3/f3, portal for the rest)', () => {
    for (const m of MODULES) {
      if (m.id in ORRERY_EXPECTED) {
        expect(MODULE_REDIRECTS[m.id]).toEqual({ kind: 'external', url: ORRERY_EXPECTED[m.id] });
      } else {
        expect(MODULE_REDIRECTS[m.id]).toEqual({ kind: 'portal', path: `/m/${m.id}` });
      }
    }
    expect(Object.keys(MODULE_REDIRECTS).sort()).toEqual(MODULES.map((m) => m.id).sort());
  });

  it.each(MODULES.map((m) => m.id))(
    'redirects legacy #/%s?... preserving all parameters',
    (id) => {
      const qs = 'e=0.5&q=1.25&focus=mars&trail=true&label=hello%20world';
      const res = resolveLegacyRedirect(`#/${id}?${qs}`);
      if (id in ORRERY_EXPECTED) {
        const base = ORRERY_EXPECTED[id];
        const sep = base.includes('?') ? '&' : '?';
        expect(res).toEqual({
          id,
          target: `${base}${sep}${qs}`,
          external: true,
          changed: true,
        });
        const hashPart = res!.target.slice(res!.target.indexOf('#'));
        const parsed = parseHash(hashPart);
        expect(parsed.params.get('e')).toBe('0.5');
        expect(parsed.params.get('q')).toBe('1.25');
        expect(parsed.params.get('focus')).toBe('mars');
        expect(parsed.params.get('trail')).toBe('true');
        expect(parsed.params.get('label')).toBe('hello world');
      } else {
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
      }
    },
  );

  it.each(MODULES.map((m) => m.id))(
    'handles canonical #/m/%s?... while preserving parameters',
    (id) => {
      const qs = 'a=1&b=2';
      const res = resolveLegacyRedirect(`#/m/${id}?${qs}`);
      if (id in ORRERY_EXPECTED) {
        const base = ORRERY_EXPECTED[id];
        const sep = base.includes('?') ? '&' : '?';
        expect(res).toEqual({
          id,
          target: `${base}${sep}${qs}`,
          external: true,
          changed: true,
        });
      } else {
        expect(res).toEqual({
          id,
          target: `#/m/${id}?${qs}`,
          external: false,
          changed: false,
        });
      }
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
      target: './orrery/#/?date=2026-04-08',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/a3/?lat=10.8')).toEqual({
      id: 'a3',
      target: './orrery/#/?view=moon&lat=10.8',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/f3')).toEqual({
      id: 'f3',
      target: './orrery/#/?view=light',
      external: true,
      changed: true,
    });
  });

  it('redirects real legacy E1, A3 and F3 links to Orrery with full state preserved', () => {
    expect(resolveLegacyRedirect('#/e1?sel=earth&date=2024-04-08&hour=17&speed=0.0417')).toEqual({
      id: 'e1',
      target: './orrery/#/?sel=earth&date=2024-04-08&hour=17&speed=0.0417',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/a3?loc=sydney&date=2024-01-25&min=1074')).toEqual({
      id: 'a3',
      target: './orrery/#/?view=moon&loc=sydney&date=2024-01-25&min=1074',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/f3?s=moon&rt=true&sp=0')).toEqual({
      id: 'f3',
      target: './orrery/#/?view=light&s=moon&rt=true&sp=0',
      external: true,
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
