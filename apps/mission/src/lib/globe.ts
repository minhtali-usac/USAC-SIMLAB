/**
 * Textured "3D" globes for 2D canvases: orthographic projection of an equirectangular map with
 * axial tilt, rotation and Lambert lighting. References shared textures from `../tex/`
 * (in `apps/portal/public/tex`) without duplicating binary assets. Visual only (fidelity C).
 */
export type GlobeTex = 'sun' | 'mercury' | 'venus_atmosphere' | 'earth_daymap' | 'moon' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export const PLANET_TEX: Record<string, GlobeTex> = {
  sun: 'sun', mercury: 'mercury', venus: 'venus_atmosphere', earth: 'earth_daymap', moon: 'moon', mars: 'mars',
  jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune',
};

interface Pixels { w: number; h: number; data: Uint8ClampedArray }
const pixels = new Map<string, Pixels | 'loading' | 'error'>();
const listeners = new Set<() => void>();
export const onGlobeTextureLoaded = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };

function texPixels(name: GlobeTex): Pixels | null {
  const st = pixels.get(name);
  if (st && st !== 'loading' && st !== 'error') return st;
  if (!st && typeof Image !== 'undefined') {
    pixels.set(name, 'loading');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const w = Math.min(1024, img.naturalWidth), h = Math.round((w * img.naturalHeight) / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, w, h);
      pixels.set(name, { w, h, data: g.getImageData(0, 0, w, h).data });
      listeners.forEach((f) => f());
      window.dispatchEvent(new Event('usac-bg-ready'));
    };
    img.onerror = () => pixels.set(name, 'error');
    img.src = `../tex/${name}.jpg`;
  }
  return null;
}

export interface GlobeOpts {
  rotation?: number;
  tilt?: number;
  light?: [number, number, number] | null;
  ambient?: number;
  emissive?: boolean;
}

const cache = new Map<string, HTMLCanvasElement>();
const MAX_CACHE = 96;

function render(px: Pixels, R: number, o: Required<Omit<GlobeOpts, 'light'>> & { light: [number, number, number] | null }): HTMLCanvasElement {
  const size = 2 * R;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  const ct = Math.cos(o.tilt), st = Math.sin(o.tilt);
  let lx = 0, ly = 0, lz = 1;
  if (o.light) { const n = Math.hypot(...o.light) || 1; [lx, ly, lz] = [o.light[0] / n, o.light[1] / n, o.light[2] / n]; }
  for (let j = 0; j < size; j++) {
    const sy = -((j + 0.5 - R) / R);
    for (let i = 0; i < size; i++) {
      const sx = (i + 0.5 - R) / R;
      const rr = sx * sx + sy * sy;
      if (rr > 1) continue;
      const sz = Math.sqrt(1 - rr);
      const bx = ct * sx - st * sy, by = st * sx + ct * sy;
      const lat = Math.asin(Math.max(-1, Math.min(1, by)));
      const lon = Math.atan2(bx, sz) + o.rotation;
      const u = ((lon / (2 * Math.PI) + 0.5) % 1 + 1) % 1, v = 0.5 - lat / Math.PI;
      const ti = (Math.min(px.h - 1, Math.floor(v * px.h)) * px.w + Math.min(px.w - 1, Math.floor(u * px.w))) * 4;
      let shade: number;
      if (o.emissive) shade = 0.45 + 0.55 * Math.sqrt(sz);
      else if (o.light) shade = o.ambient + (1 - o.ambient) * Math.max(0, sx * lx + sy * ly + sz * lz);
      else shade = 0.35 + 0.65 * Math.sqrt(sz);
      const k = (j * size + i) * 4;
      img.data[k] = px.data[ti] * shade;
      img.data[k + 1] = px.data[ti + 1] * shade;
      img.data[k + 2] = px.data[ti + 2] * shade;
      const edge = (1 - Math.sqrt(rr)) * R;
      img.data[k + 3] = edge < 1 ? Math.max(0, edge) * 255 : 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function drawGlobe(ctx: CanvasRenderingContext2D, tex: GlobeTex, x: number, y: number, r: number, opts: GlobeOpts = {}): boolean {
  const px = texPixels(tex);
  if (!px || r <= 0.5) return false;
  const scale = Math.abs(ctx.getTransform().a) || 1;
  const R = Math.max(2, Math.min(512, Math.round(r * scale)));
  const o = { rotation: opts.rotation ?? 0, tilt: opts.tilt ?? 0, light: opts.light ?? null, ambient: opts.ambient ?? 0.07, emissive: opts.emissive ?? false };
  const q = (a: number, s: number) => Math.round(a / s);
  const key = [tex, R, q(((o.rotation % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), 0.02), q(o.tilt, 0.02), o.light ? o.light.map((a) => q(a / (Math.hypot(...o.light!) || 1), 0.05)).join(',') : 'n', o.emissive ? 1 : 0, q(o.ambient, 0.01)].join('|');
  let c = cache.get(key);
  if (!c) {
    c = render(px, R, o);
    cache.set(key, c);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value as string);
  }
  ctx.drawImage(c, x - r, y - r, 2 * r, 2 * r);
  return true;
}
