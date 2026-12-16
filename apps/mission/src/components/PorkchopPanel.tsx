import { useEffect, useMemo, useRef, useState } from 'react';
import { jdToDate, type PlanetId, type PorkchopGrid } from '@usac/sim-core';
import { Segmented, useT, fix } from '@usac/ui-kit';
import type { PorkchopWorkerRequest, PorkchopWorkerResponse } from '../workers/porkchop.worker';

export type PorkchopMetric = 'c3' | 'vInfDep' | 'vInfArr' | 'vInfTotal';

const METRIC_META: Record<PorkchopMetric, { label: string; unit: string; spanFactor: number }> = {
  c3: { label: 'C₃', unit: 'km²/s²', spanFactor: 12 },
  vInfDep: { label: 'v∞,dep', unit: 'km/s', spanFactor: 3.5 },
  vInfArr: { label: 'v∞,arr', unit: 'km/s', spanFactor: 3.5 },
  vInfTotal: { label: 'Σv∞', unit: 'km/s', spanFactor: 3.5 },
};

const COLORBAR_GRADIENT = `linear-gradient(90deg, ${Array.from({ length: 11 }, (_, idx) => {
  const s = idx / 10;
  const hue = 210 - 210 * s;
  const light = 34 + 22 * (1 - s);
  return `hsl(${hue}, 78%, ${light}%) ${idx * 10}%`;
}).join(', ')})`;

const iso = (jd: number) => jdToDate(jd).toISOString().slice(0, 10);

interface Props {
  from: PlanetId;
  to: PlanetId;
  jdCenter: number;
  tofCenter: number;
  tofNominal: number;
  selectedJdDep: number;
  selectedTof: number;
  onSelect: (launchIso: string, tofDays: number) => void;
}

/**
 * Interactive Porkchop Plot powered by a dedicated Web Worker (`porkchop.worker.ts`)
 * running `computePorkchopGrid` from `@usac/sim-core`.
 */
export function PorkchopPanel({
  from,
  to,
  jdCenter,
  tofNominal,
  selectedJdDep,
  selectedTof,
  onSelect,
}: Props) {
  const { tx, lang, t } = useT();
  const [metric, setMetric] = useState<PorkchopMetric>('c3');
  const [res, setRes] = useState<'fast' | 'med' | 'fine'>('med');
  const [grid, setGrid] = useState<PorkchopGrid | null>(null);
  const [computing, setComputing] = useState(false);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [hover, setHover] = useState<{ jdDep: number; tof: number; val: number } | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const dims = res === 'fast' ? { nd: 56, nt: 42 } : res === 'fine' ? { nd: 120, nt: 90 } : { nd: 84, nt: 64 };
  // Quantise window centre to 15-day buckets so selecting points inside the window doesn't recompute unnecessarily
  const windowCenter = Math.round(jdCenter / 15) * 15;
  const jdStart = windowCenter - 180;
  const jdEnd = windowCenter + 180;
  const tofMin = Math.max(30, Math.round(0.42 * tofNominal));
  const tofMax = Math.max(tofMin + 60, Math.round(1.75 * tofNominal));

  useEffect(() => {
    const worker = new Worker(new URL('../workers/porkchop.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = (e: MessageEvent<PorkchopWorkerResponse>) => {
      if (e.data.requestId !== reqIdRef.current) return;
      setGrid(e.data.grid);
      setElapsedMs(e.data.elapsedMs);
      setComputing(false);
    };
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker || from === to) return;
    const requestId = ++reqIdRef.current;
    setComputing(true);
    const req: PorkchopWorkerRequest = {
      requestId,
      from,
      to,
      jdStart,
      jdEnd,
      tofMin,
      tofMax,
      nd: dims.nd,
      nt: dims.nt,
    };
    worker.postMessage(req);
  }, [from, to, jdStart, jdEnd, tofMin, tofMax, dims.nd, dims.nt]);

  const metricArray = (g: PorkchopGrid): Float64Array => {
    if (metric === 'vInfDep') return g.vInfDep;
    if (metric === 'vInfArr') return g.vInfArr;
    if (metric === 'vInfTotal') return g.vInfTotal;
    return g.c3;
  };
  const { label: metricLabel, unit: metricUnit, spanFactor } = METRIC_META[metric];

  const scaleInfo = useMemo(() => {
    if (!grid) return null;
    const arr = metricArray(grid);
    let vMin = Infinity;
    let bestI = 0;
    let bestJ = 0;
    for (let j = 0; j < grid.nt; j++) {
      for (let i = 0; i < grid.nd; i++) {
        const v = arr[j * grid.nd + i];
        if (Number.isFinite(v) && v < vMin) {
          vMin = v;
          bestI = i;
          bestJ = j;
        }
      }
    }
    if (!Number.isFinite(vMin)) return null;
    const vLo = Math.max(vMin, 0.2);
    const vHi = vLo * spanFactor;
    const lo = Math.log(vLo);
    const hi = Math.log(vHi);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((s) => vLo * spanFactor ** s);
    return { vMin, vLo, vHi, lo, hi, bestI, bestJ, ticks };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, metric, spanFactor]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !grid) return;
    const w = c.clientWidth || 320;
    const h = c.clientHeight || 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const arr = metricArray(grid);
    if (!scaleInfo) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const { lo, hi, bestI, bestJ } = scaleInfo;
    const cw = w / grid.nd;
    const ch = h / grid.nt;

    for (let j = 0; j < grid.nt; j++) {
      for (let i = 0; i < grid.nd; i++) {
        const v = arr[j * grid.nd + i];
        const s = Number.isFinite(v) ? Math.min(1, Math.max(0, (Math.log(Math.max(v, 1e-6)) - lo) / (hi - lo))) : 1;
        const hue = 210 - 210 * s;
        ctx.fillStyle = s >= 1 ? 'rgba(65,70,85,0.55)' : `hsl(${hue}, 78%, ${34 + 22 * (1 - s)}%)`;
        ctx.fillRect(i * cw, h - (j + 1) * ch, cw + 0.6, ch + 0.6);
      }
    }

    // Draw subtle iso-level contours (5 log-spaced bands)
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    const levels = [0.15, 0.32, 0.5, 0.68, 0.85];
    for (let j = 1; j < grid.nt; j++) {
      for (let i = 1; i < grid.nd; i++) {
        const v0 = arr[j * grid.nd + i];
        const vx = arr[j * grid.nd + (i - 1)];
        const vy = arr[(j - 1) * grid.nd + i];
        if (!Number.isFinite(v0) || !Number.isFinite(vx) || !Number.isFinite(vy)) continue;
        const s0 = (Math.log(Math.max(v0, 1e-6)) - lo) / (hi - lo);
        const sx = (Math.log(Math.max(vx, 1e-6)) - lo) / (hi - lo);
        const sy = (Math.log(Math.max(vy, 1e-6)) - lo) / (hi - lo);
        for (const lv of levels) {
          if ((s0 - lv) * (sx - lv) <= 0 || (s0 - lv) * (sy - lv) <= 0) {
            ctx.fillRect(i * cw, h - (j + 0.5) * ch, Math.max(1.2, cw * 0.5), Math.max(1.2, ch * 0.5));
            break;
          }
        }
      }
    }

    // Selected point crosshair
    const px = ((selectedJdDep - grid.jdStart) / (grid.jdEnd - grid.jdStart)) * w;
    const py = h - ((selectedTof - grid.tofMin) / (grid.tofMax - grid.tofMin)) * h;
    if (px >= 0 && px <= w && py >= 0 && py <= h) {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, 0); ctx.lineTo(px, h);
      ctx.moveTo(0, py); ctx.lineTo(w, py);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Optimum marker ★; on the C₃ and v∞,dep maps one per transfer type, labelled I and II
    const mark = (i: number, j: number, text: string) => {
      const bx = ((i + 0.5) / grid.nd) * w;
      const by = h - ((j + 0.5) / grid.nt) * h;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeText(text, bx, by);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, bx, by);
    };
    if (metric === 'c3' || metric === 'vInfDep') {
      if (grid.bestC3TypeI) mark(grid.bestC3TypeI.i, grid.bestC3TypeI.j, '★I');
      if (grid.bestC3TypeII) mark(grid.bestC3TypeII.i, grid.bestC3TypeII.j, '★II');
    } else mark(bestI, bestJ, '★');
  }, [grid, metric, scaleInfo, selectedJdDep, selectedTof]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!grid) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const fy = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    const jd = grid.jdStart + fx * (grid.jdEnd - grid.jdStart);
    const tof = Math.round(grid.tofMin + fy * (grid.tofMax - grid.tofMin));
    onSelect(iso(jd), tof);
  };

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!grid) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const fy = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    const i = Math.min(grid.nd - 1, Math.floor(fx * grid.nd));
    const j = Math.min(grid.nt - 1, Math.floor(fy * grid.nt));
    const arr = metricArray(grid);
    setHover({
      jdDep: grid.jdStart + fx * (grid.jdEnd - grid.jdStart),
      tof: grid.tofMin + fy * (grid.tofMax - grid.tofMin),
      val: arr[j * grid.nd + i],
    });
  };

  const picks = !grid ? [] : metric === 'vInfTotal'
    ? [{ opt: grid.bestTotal, name: tx({ vi: 'Σv∞ nhỏ nhất', en: 'Lowest Σv∞' }) }]
    : [
      { opt: grid.bestC3TypeI, name: tx({ vi: 'Loại I (dưới 180°)', en: 'Type I (under 180°)' }) },
      { opt: grid.bestC3TypeII, name: tx({ vi: 'Loại II (trên 180°)', en: 'Type II (over 180°)' }) },
    ];

  return (
    <div className="porkchop-wrap">
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <Segmented<PorkchopMetric>
          small
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'c3', label: 'C₃' },
            { value: 'vInfDep', label: 'v∞,dep' },
            { value: 'vInfArr', label: 'v∞,arr' },
            { value: 'vInfTotal', label: 'Σv∞' },
          ]}
        />
        <Segmented<'fast' | 'med' | 'fine'>
          small
          value={res}
          onChange={setRes}
          options={[
            { value: 'fast', label: '56×42' },
            { value: 'med', label: '84×64' },
            { value: 'fine', label: '120×90' },
          ]}
        />
      </div>

      <div className="porkchop-canvas-box">
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={tx({ vi: 'Biểu đồ porkchop Lambert (tính trong Web Worker)', en: 'Lambert porkchop plot (computed in Web Worker)' })}
        />
        <span className="porkchop-status">
          {computing
            ? tx({ vi: 'Web Worker đang tính…', en: 'Web Worker computing…' })
            : elapsedMs !== null
              ? `Worker ${dims.nd}×${dims.nt} · ${fix(elapsedMs, 0, lang)} ms`
              : 'Worker'}
        </span>
      </div>

      {scaleInfo && (
        <div
          className="porkchop-colorbar"
          role="img"
          aria-label={tx({
            vi: `Thang màu ${metricLabel} (${metricUnit}): từ ${fix(scaleInfo.vLo, 1, lang)} đến ${fix(scaleInfo.vHi, 1, lang)} ${metricUnit}`,
            en: `${metricLabel} (${metricUnit}) colour scale: ${fix(scaleInfo.vLo, 1, lang)} to ${fix(scaleInfo.vHi, 1, lang)} ${metricUnit}`,
          })}
        >
          <div className="porkchop-colorbar-head">
            <span>{metricLabel} ({metricUnit})</span>
            <span className="porkchop-colorbar-note">
              {tx({ vi: 'thang log · ★ cực tiểu', en: 'log scale · ★ min' })}
            </span>
          </div>
          <div className="porkchop-colorbar-track" style={{ background: COLORBAR_GRADIENT }} />
          <div className="porkchop-colorbar-ticks">
            {scaleInfo.ticks.map((val, idx) => (
              <span key={idx}>
                {idx === scaleInfo.ticks.length - 1 ? '≥' : ''}
                {fix(val, val >= 100 ? 0 : 1, lang)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="porkchop-hover">
        {hover ? (
          <>
            {iso(hover.jdDep)} · TOF {Math.round(hover.tof)} {t('days')} · {metricLabel} ={' '}
            {Number.isFinite(hover.val) ? `${fix(hover.val, 2, lang)} ${metricUnit}` : '—'}
          </>
        ) : grid ? (
          <>
            X: {iso(grid.jdStart)} → {iso(grid.jdEnd)} · Y: {grid.tofMin}–{grid.tofMax} {t('days')}
          </>
        ) : null}
      </div>

      {picks.map(({ opt, name }) => opt && (
        <div key={name} className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn small" onClick={() => onSelect(iso(opt.jdDep), Math.round(opt.tofDays))}>
            ★ {name}: {iso(opt.jdDep)} ({Math.round(opt.tofDays)} {t('days')})
          </button>
          <span className="field-hint" style={{ margin: 0 }}>
            C₃ = {fix(opt.c3, 2, lang)} km²/s² · Σv∞ = {fix(opt.vInfTotal, 2, lang)} km/s
          </span>
        </div>
      ))}
    </div>
  );
}
