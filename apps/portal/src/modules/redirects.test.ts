import { describe, it, expect } from 'vitest';
import { parseHash } from '@usac/ui-kit';
import { MODULES } from './registry';
import { MODULE_REDIRECTS, resolveLegacyRedirect, type RedirectTarget } from './redirects';

const LAB_EXPECTED: Record<string, string> = {
  e1: './orrery/#/',
  a3: './orrery/#/?view=moon',
  f3: './orrery/#/?view=light',
  b1: './mission/#/?tab=kepler',
  b2: './mission/#/?tab=transfer',
  b3: './mission/#/?tab=cr3bp',
  b4: './mission/#/?tab=nbody',
  d2: './horizon/#/?tab=geodesics',
  d3: './horizon/#/?tab=blackhole',
  d4: './horizon/#/?tab=kerr',
  d6: './horizon/#/?tab=kerrimage',
};

describe('legacy module redirect table (Gate 0 + Gate 1 Orrery + Gate 2 Mission + Gate 3 Horizon)', () => {
  it('has a redirect entry for every id in registry.ts (Orrery e1/a3/f3, Mission b1-b4, Horizon d2/d3/d4/d6, portal for the rest)', () => {
    for (const m of MODULES) {
      if (m.id in LAB_EXPECTED) {
        expect(MODULE_REDIRECTS[m.id]).toEqual({ kind: 'external', url: LAB_EXPECTED[m.id] });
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
      if (id in LAB_EXPECTED) {
        const base = LAB_EXPECTED[id];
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
      if (id in LAB_EXPECTED) {
        const base = LAB_EXPECTED[id];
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
      target: './mission/#/?tab=kepler',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/c1')).toEqual({
      id: 'c1',
      target: '#/m/c1',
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

  it('redirects real legacy B1, B2, B3 and B4 links to Mission preserving all state (including B2 view/mode)', () => {
    expect(resolveLegacyRedirect('#/b1?preset=halley&areas=true&speed=60')).toEqual({
      id: 'b1',
      target: './mission/#/?tab=kepler&preset=halley&areas=true&speed=60',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/b2?view=lambert&from=earth&to=mars&launch=2026-11-14&tof=270')).toEqual({
      id: 'b2',
      target: './mission/#/?tab=transfer&view=lambert&from=earth&to=mars&launch=2026-11-14&tof=270',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/b2?view=ideal&mode=bi&from=earth&to=neptune&rb=3')).toEqual({
      id: 'b2',
      target: './mission/#/?tab=transfer&view=ideal&mode=bi&from=earth&to=neptune&rb=3',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/b3?sys=sunJupiter&ic=l4&hmode=explore&cx=3.18')).toEqual({
      id: 'b3',
      target: './mission/#/?tab=cr3bp&sys=sunJupiter&ic=l4&hmode=explore&cx=3.18',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/b4?scene=pythagorean&int=dopri5&h=0.005')).toEqual({
      id: 'b4',
      target: './mission/#/?tab=nbody&scene=pythagorean&int=dopri5&h=0.005',
      external: true,
      changed: true,
    });
  });

  it('redirects real legacy D2 and D3 links to Horizon preserving all query parameters', () => {
    expect(resolveLegacyRedirect('#/d2?mode=pe&p=12&e=0.6&n=6&newton=true')).toEqual({
      id: 'd2',
      target: './horizon/#/?tab=geodesics&mode=pe&p=12&e=0.6&n=6&newton=true',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/d2?mode=launch&r0=7&v=0.44&clock=t')).toEqual({
      id: 'd2',
      target: './horizon/#/?tab=geodesics&mode=launch&r0=7&v=0.44&clock=t',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/d3?incl=88&r=30&disk=true&bg=stars&mass=m87')).toEqual({
      id: 'd3',
      target: './horizon/#/?tab=blackhole&incl=88&r=30&disk=true&bg=stars&mass=m87',
      external: true,
      changed: true,
    });
    expect(resolveLegacyRedirect('#/m/d3?disk=false&bg=grid&r=25&incl=70')).toEqual({
      id: 'd3',
      target: './horizon/#/?tab=blackhole&disk=false&bg=grid&r=25&incl=70',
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

  it('supports custom external lab targets while preserving query parameters', () => {
    const customTable: Record<string, RedirectTarget> = {
      e1: { kind: 'external', url: './orrery/#/' },
      b1: { kind: 'external', url: './mission/#/?tab=kepler' },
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
      target: './mission/#/?tab=kepler&e=0.6',
      external: true,
      changed: true,
    });
  });
});
