import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  kerrHorizons,
  kerrErgosphere,
  kerrHorizonOmega,
  kerrFrameDragging,
  kerrIscoRadius,
  kerrPhotonOrbitRadius,
  kerrPhotonImpactParam,
  kerrMarginallyBound,
  kerrCircularOrbit,
  kerrEffPotential,
  kerrLnrfLaunch,
  kerrNullLaunch,
  integrateKerrGeodesic,
  type KerrGeodesicResult,
} from '@usac/sim-core';
import {
  FidelityBadge,
  Section,
  Slider,
  Toggle,
  Readout,
  Readouts,
  Segmented,
  useT,
  fix,
  sci,
  useParam,
  setParams,
  useLevelAtLeast,
} from '@usac/ui-kit';
import { Timeline } from '@usac/ui-kit';
import { LineChart, ChartCard } from '@usac/ui-kit';
import { useAnimationFrame, useCanvas2D, usePalette, usePointer } from '@usac/ui-kit/hooks';
import { clear, drawBackgroundStars, withAlpha, label, disk, glowDisk, arrow } from '@usac/ui-kit/canvas';
import { downloadCsv } from '@usac/ui-kit/csv';
import type { HorizonViewLayoutProps } from '../geodesics/GeodesicsView';

type KerrViewMode = 'equatorial' | 'meridional';
type KerrDir = 'pro' | 'retro';
type KerrGeoType = 'timelike' | 'null';

export function KerrView({
  registerTogglePlay,
  renderLayout,
}: {
  registerTogglePlay: (fn: () => void) => void;
  renderLayout: (props: HorizonViewLayoutProps) => ReactNode;
}) {
  const { t, tx, lang } = useT();
  const pal = usePalette();
  const student = useLevelAtLeast('student');
  const advanced = useLevelAtLeast('advanced');

  // All URL parameters belong exclusively to HORIZON_TAB_PARAMS.kerr
  const [spin, setSpin] = useParam('ka', 0.9, { min: 0, max: 0.998 });
  const [viewMode, setViewMode] = useParam<KerrViewMode>('kview', 'equatorial');
  const [dir, setDir] = useParam<KerrDir>('kpro', 'pro');
  const [geoType, setGeoType] = useParam<KerrGeoType>('ktype', 'timelike');
  const [r0, setR0] = useParam('kr0', 7.5, { min: 2.2, max: 30 });
  const [vParam, setVParam] = useParam('kv', 0.42, { min: 0.02, max: 0.95 });
  const [vTheta, setVTheta] = useParam('kth', 0, { min: 0, max: 0.45 });
  const [span, setSpan] = useParam('kspan', 600, { min: 40, max: 2000 });
  const [speed, setSpeed] = useParam('kspd', 1);
  const [cmpSchw, setCmpSchw] = useParam('kcmp', true);

  const [playing, setPlaying] = useState(true);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    registerTogglePlay(() => setPlaying((x) => !x));
  }, [registerTogglePlay]);

  const prograde = dir === 'pro';
  const sign = prograde ? 1 : -1;

  // Characteristic Kerr surfaces & equatorial radii (float64 sim-core)
  const radii = useMemo(() => {
    const h = kerrHorizons(spin);
    const iscoPro = kerrIscoRadius(spin, true);
    const iscoRet = kerrIscoRadius(spin, false);
    const phPro = kerrPhotonOrbitRadius(spin, true);
    const phRet = kerrPhotonOrbitRadius(spin, false);
    const xiPro = kerrPhotonImpactParam(spin, true);
    const xiRet = kerrPhotonImpactParam(spin, false);
    const mbPro = kerrMarginallyBound(spin, true);
    const mbRet = kerrMarginallyBound(spin, false);
    const omegaH = kerrHorizonOmega(spin);
    const iscoCircPro = kerrCircularOrbit(iscoPro, spin, true);
    const iscoCircRet = kerrCircularOrbit(iscoRet, spin, false);
    const circAtR0 = kerrCircularOrbit(r0, spin, prograde);
    const omegaAtR0 = kerrFrameDragging(r0, Math.PI / 2, spin);
    return {
      rPlus: h.outer,
      rMinus: h.inner,
      rErgEq: kerrErgosphere(Math.PI / 2, spin).outer,
      iscoPro,
      iscoRet,
      phPro,
      phRet,
      xiPro,
      xiRet,
      mbPro,
      mbRet,
      omegaH,
      iscoCircPro,
      iscoCircRet,
      circAtR0,
      omegaAtR0,
    };
  }, [spin, r0, prograde]);

  const safeR0 = Math.max(r0, radii.rPlus + 0.25);

  // Integrate Kerr geodesic in Boyer–Lindquist coordinates (float64 DOPRI5)
  const orbit: KerrGeodesicResult | null = useMemo(() => {
    const theta0 = Math.PI / 2;
    const effVth = viewMode === 'meridional' ? vTheta : 0;
    if (geoType === 'timelike') {
      // Clamp |v| < 0.985 so LNRF Lorentz factor remains well-conditioned
      let vPhi = sign * vParam;
      let vTh = effVth;
      const vMag = Math.hypot(vPhi, vTh);
      if (vMag >= 0.985) {
        const s = 0.985 / vMag;
        vPhi *= s;
        vTh *= s;
      }
      const launch = kerrLnrfLaunch(safeR0, theta0, 0, vTh, vPhi, spin);
      return integrateKerrGeodesic({
        a: spin,
        mu: 1,
        E: launch.E,
        Lz: launch.Lz,
        r0: safeR0,
        theta0,
        pR0: launch.pR,
        pTheta0: launch.pTheta,
        lambdaMax: span,
        samples: Math.min(3000, Math.max(800, Math.round(span * 3))),
      });
    }
    // Null geodesic launched inward at LNRF angle sin α = vParam
    const sinA = Math.min(0.995, Math.max(0.02, vParam));
    const cosA = Math.sqrt(1 - sinA * sinA);
    const launch = kerrNullLaunch(safeR0, theta0, -cosA, effVth, sign * sinA, spin);
    const nullSpan = Math.min(400, Math.max(40, span * 0.25));
    return integrateKerrGeodesic({
      a: spin,
      mu: 0,
      E: launch.E,
      Lz: launch.Lz,
      r0: safeR0,
      theta0,
      pR0: launch.pR,
      pTheta0: launch.pTheta,
      lambdaMax: nullSpan,
      samples: 1400,
      escapeRadius: Math.max(80, safeR0 * 3.5),
    });
  }, [spin, safeR0, vParam, vTheta, viewMode, geoType, sign, span]);

  // Optional Schwarzschild (a = 0) comparison geodesic with identical launch (r0, v)
  const schwOrbit: KerrGeodesicResult | null = useMemo(() => {
    if (!cmpSchw || spin < 1e-4 || safeR0 <= 2.05) return null;
    const theta0 = Math.PI / 2;
    const effVth = viewMode === 'meridional' ? vTheta : 0;
    if (geoType === 'timelike') {
      let vPhi = sign * vParam;
      let vTh = effVth;
      const vMag = Math.hypot(vPhi, vTh);
      if (vMag >= 0.985) {
        const s = 0.985 / vMag;
        vPhi *= s;
        vTh *= s;
      }
      const launch = kerrLnrfLaunch(safeR0, theta0, 0, vTh, vPhi, 0);
      return integrateKerrGeodesic({
        a: 0,
        mu: 1,
        E: launch.E,
        Lz: launch.Lz,
        r0: safeR0,
        theta0,
        pR0: launch.pR,
        pTheta0: launch.pTheta,
        lambdaMax: span,
        samples: Math.min(2400, Math.max(600, Math.round(span * 2))),
      });
    }
    const sinA = Math.min(0.995, Math.max(0.02, vParam));
    const cosA = Math.sqrt(1 - sinA * sinA);
    const launch = kerrNullLaunch(safeR0, theta0, -cosA, effVth, sign * sinA, 0);
    const nullSpan = Math.min(400, Math.max(40, span * 0.25));
    return integrateKerrGeodesic({
      a: 0,
      mu: 0,
      E: launch.E,
      Lz: launch.Lz,
      r0: safeR0,
      theta0,
      pR0: launch.pR,
      pTheta0: launch.pTheta,
      lambdaMax: nullSpan,
      samples: 1000,
      escapeRadius: Math.max(80, safeR0 * 3.5),
    });
  }, [cmpSchw, spin, safeR0, vParam, vTheta, viewMode, geoType, sign, span]);

  const samples = orbit?.samples ?? [];
  const totalLam = samples.length ? samples[samples.length - 1].lambda : 1;
  const rMax = useMemo(() => {
    let mx = Math.max(10, safeR0 * 1.25, radii.iscoRet * 1.15);
    for (let i = 0; i < samples.length; i++) {
      const r = samples[i].r;
      if (Number.isFinite(r) && r < 120) mx = Math.max(mx, r);
    }
    return Math.min(mx, 60);
  }, [samples, safeR0, radii.iscoRet]);

  const lamRef = useRef(0);
  const [, setTick] = useState(0);
  const lastUi = useRef(0);

  useEffect(() => {
    lamRef.current = 0;
  }, [spin, viewMode, dir, geoType, r0, vParam, vTheta, span]);

  const sampleAt = (lam: number) => {
    if (!samples.length) return null;
    let lo = 0;
    let hi = samples.length - 1;
    if (lam >= samples[hi].lambda) return { ...samples[hi], i: hi };
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (samples[m].lambda <= lam) lo = m;
      else hi = m;
    }
    const a = samples[lo];
    const b = samples[hi];
    const f = (lam - a.lambda) / (b.lambda - a.lambda || 1);
    return {
      lambda: lam,
      t: a.t + f * (b.t - a.t),
      r: a.r + f * (b.r - a.r),
      theta: a.theta + f * (b.theta - a.theta),
      phi: a.phi + f * (b.phi - a.phi),
      dtDlambda: a.dtDlambda + f * (b.dtDlambda - a.dtDlambda),
      i: lo,
    };
  };

  const { canvasRef, redraw } = useCanvas2D((ctx, { w, h }) => {
    clear(ctx, w, h, pal.bg);
    drawBackgroundStars(ctx, w, h, pal, 19);
    const cx = w / 2;
    const cy = h / 2;
    const sc = ((Math.min(w, h) * 0.44) / Math.max(4, rMax)) * zoom;
    const X = (x: number) => cx + x * sc;
    const Y = (y: number) => cy - y * sc;

    const cur = sampleAt(lamRef.current);

    if (viewMode === 'equatorial') {
      // 1. Shaded equatorial ergosphere (r_+ < r ≤ 2M)
      const ergPx = 2 * sc;
      const rPlusPx = Math.max(radii.rPlus * sc, 3);
      if (ergPx > rPlusPx + 1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, ergPx, 0, Math.PI * 2);
        ctx.arc(cx, cy, rPlusPx, 0, Math.PI * 2, true);
        ctx.fillStyle = withAlpha(pal.horizon, 0.2);
        ctx.fill();
        ctx.restore();
      }

      // Static limit ring (r_erg = 2M at equator)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = withAlpha(pal.horizon, 0.9);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, ergPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (ergPx > 20) {
        label(ctx, tx({ vi: 'ergosphere 2M', en: 'ergosphere 2M' }), cx + ergPx * 0.72 + 4, cy + ergPx * 0.72 + 4, pal.horizon, { size: 10.5 });
      }

      // Frame-dragging flow arrows around the black hole (counter-clockwise = +φ when a > 0)
      if (spin > 0.02) {
        const ringRadii = [Math.max(radii.rPlus + 0.35, 1.65), 3.0];
        for (const rr of ringRadii) {
          const pxR = rr * sc;
          if (pxR < 16 || pxR > Math.min(w, h) * 0.48) continue;
          const om = kerrFrameDragging(rr, Math.PI / 2, spin);
          const arcLen = Math.min(0.55, Math.max(0.18, om * 1.8));
          const nArrows = rr < 2.2 ? 6 : 8;
          for (let k = 0; k < nArrows; k++) {
            const ang0 = (k / nArrows) * Math.PI * 2;
            const ang1 = ang0 + arcLen;
            const x0 = cx + Math.cos(ang0) * pxR;
            const y0 = cy - Math.sin(ang0) * pxR;
            const x1 = cx + Math.cos(ang1) * pxR;
            const y1 = cy - Math.sin(ang1) * pxR;
            arrow(ctx, x0, y0, x1, y1, withAlpha(pal.sr, rr < 2.2 ? 0.7 : 0.38), 1.3, 5.5);
          }
        }
      }

      // Reference equatorial rings (ISCO & photon orbits)
      const ring = (r: number, color: string, dash: number[], text: string, quad = 1) => {
        const px = r * sc;
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(cx, cy, px, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (px > 18) {
          const aLab = quad === 1 ? -Math.PI / 4 : -3 * Math.PI / 4;
          label(ctx, text, cx + Math.cos(aLab) * px + (quad === 1 ? 5 : -5), cy + Math.sin(aLab) * px - 3, color, {
            size: 10,
            align: quad === 1 ? 'left' : 'right',
          });
        }
      };
      ring(radii.iscoPro, withAlpha(pal.ok, 0.75), [2, 4], `ISCO+ ${fix(radii.iscoPro, 2, lang)}M`, 1);
      if (spin > 0.02) {
        ring(radii.iscoRet, withAlpha(pal.newton, 0.65), [2, 4], `ISCO− ${fix(radii.iscoRet, 2, lang)}M`, 2);
      }
      ring(prograde ? radii.phPro : radii.phRet, withAlpha(pal.sun, 0.75), [6, 4], `r_ph ${fix(prograde ? radii.phPro : radii.phRet, 2, lang)}M`, 1);

      // Event horizon r_+ and inner horizon r_-
      glowDisk(ctx, cx, cy, rPlusPx, withAlpha(pal.gr, 0.35), 1.6);
      disk(ctx, cx, cy, rPlusPx, '#000');
      ctx.strokeStyle = pal.gr;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rPlusPx, 0, Math.PI * 2);
      ctx.stroke();
      if (radii.rMinus * sc > 4) {
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = withAlpha(pal.danger, 0.65);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, radii.rMinus * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Schwarzschild a = 0 comparison path
      if (schwOrbit && schwOrbit.samples.length > 1) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = withAlpha(pal.newton, 0.65);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        schwOrbit.samples.forEach((s, i) => {
          const x = X(s.r * Math.cos(s.phi));
          const y = Y(s.r * Math.sin(s.phi));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Kerr geodesic path
      if (samples.length > 1) {
        ctx.strokeStyle = withAlpha(pal.gr, 0.24);
        ctx.lineWidth = 1;
        ctx.beginPath();
        samples.forEach((s, i) => {
          const x = X(s.r * Math.cos(s.phi));
          const y = Y(s.r * Math.sin(s.phi));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        if (cur) {
          ctx.strokeStyle = geoType === 'null' ? pal.sun : pal.gr;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i <= cur.i; i++) {
            const s = samples[i];
            const x = X(s.r * Math.cos(s.phi));
            const y = Y(s.r * Math.sin(s.phi));
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.lineTo(X(cur.r * Math.cos(cur.phi)), Y(cur.r * Math.sin(cur.phi)));
          ctx.stroke();

          const px = X(cur.r * Math.cos(cur.phi));
          const py = Y(cur.r * Math.sin(cur.phi));
          glowDisk(ctx, px, py, 4, geoType === 'null' ? pal.sun : pal.teal, 3);
          disk(ctx, px, py, 4, geoType === 'null' ? pal.sun : pal.teal);
        }
      }

      label(ctx, `r₊ = ${fix(radii.rPlus, 2, lang)}M`, cx, cy + rPlusPx + 12, pal.gr, { size: 10.5, align: 'center' });
    } else {
      // Meridional (x = r sinθ, z = r cosθ) Boyer–Lindquist cross-section + 3D inclined orbit projection
      // Spin axis (z)
      ctx.strokeStyle = withAlpha(pal.axis, 0.55);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 18);
      ctx.lineTo(cx, h - 18);
      ctx.moveTo(18, cy);
      ctx.lineTo(w - 18, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      arrow(ctx, cx, cy - radii.rPlus * sc - 12, cx, cy - radii.rPlus * sc - 42, pal.sr, 1.8, 7);
      label(ctx, 'J (spin)', cx + 7, cy - radii.rPlus * sc - 34, pal.sr, { size: 11 });
      label(ctx, tx({ vi: 'mặt phẳng xích đạo (θ = π/2)', en: 'equatorial plane (θ = π/2)' }), w - 14, cy - 10, pal.textDim, { size: 10.5, align: 'right' });

      // Shaded ergosphere r_erg(θ) = M + √(M² − a² cos²θ)
      ctx.beginPath();
      for (let k = 0; k <= 240; k++) {
        const th = (k / 240) * Math.PI * 2;
        const rErg = kerrErgosphere(th, spin).outer;
        const px = X(rErg * Math.sin(th));
        const py = Y(rErg * Math.cos(th));
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.horizon, 0.24);
      ctx.fill();
      ctx.strokeStyle = pal.horizon;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Outer event horizon r_+
      const rPlusPx = Math.max(radii.rPlus * sc, 3);
      disk(ctx, cx, cy, rPlusPx, '#000');
      ctx.strokeStyle = pal.gr;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rPlusPx, 0, Math.PI * 2);
      ctx.stroke();

      // Inner Cauchy horizon r_-
      if (radii.rMinus * sc > 3) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = withAlpha(pal.danger, 0.75);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radii.rMinus * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3D inclined geodesic projected onto (x = r sinθ cosφ, z = r cosθ)
      if (samples.length > 1) {
        ctx.strokeStyle = withAlpha(pal.gr, 0.25);
        ctx.lineWidth = 1;
        ctx.beginPath();
        samples.forEach((s, i) => {
          const x = X(s.r * Math.sin(s.theta) * Math.cos(s.phi));
          const y = Y(s.r * Math.cos(s.theta));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        if (cur) {
          ctx.strokeStyle = geoType === 'null' ? pal.sun : pal.teal;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i <= cur.i; i++) {
            const s = samples[i];
            const x = X(s.r * Math.sin(s.theta) * Math.cos(s.phi));
            const y = Y(s.r * Math.cos(s.theta));
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          const curX = X(cur.r * Math.sin(cur.theta) * Math.cos(cur.phi));
          const curY = Y(cur.r * Math.cos(cur.theta));
          ctx.lineTo(curX, curY);
          ctx.stroke();
          glowDisk(ctx, curX, curY, 4, pal.teal, 3);
          disk(ctx, curX, curY, 4, pal.teal);
        }
      }

      // Labels on ergosphere and horizons
      label(ctx, tx({ vi: 'ergosphere r_erg(θ)', en: 'ergosphere r_erg(θ)' }), X(2) + 8, cy + 16, pal.horizon, { size: 11 });
      label(ctx, `r₊ = ${fix(radii.rPlus, 2, lang)}M`, cx, cy + rPlusPx + 14, pal.gr, { size: 10.5, align: 'center' });
      if (radii.rMinus > 0.05) {
        label(ctx, `r₋ = ${fix(radii.rMinus, 2, lang)}M`, cx, cy - radii.rMinus * sc - 10, pal.danger, { size: 10, align: 'center' });
      }
    }
  }, [samples, schwOrbit, rMax, zoom, viewMode, spin, radii, prograde, geoType, pal, tx, lang]);

  usePointer(canvasRef, { wheel: (dy) => setZoom((z) => Math.min(20, Math.max(0.35, z * (dy > 0 ? 0.9 : 1.1)))) });

  useAnimationFrame((dt, now) => {
    if (playing && samples.length) {
      const rate = speed * Math.max(12, totalLam / 24);
      lamRef.current += dt * rate;
      if (lamRef.current > totalLam) lamRef.current = 0;
    }
    redraw();
    if (now - lastUi.current > 120) {
      lastUi.current = now;
      setTick((x) => x + 1);
    }
  });

  const cur = sampleAt(lamRef.current);

  // Effective potential V_eff(r) for current L_z and opposite sign −L_z (prograde vs retrograde contrast)
  const potData = useMemo(() => {
    const LzCur = orbit?.Lz ?? 3.5;
    const rStart = radii.rPlus + 0.01;
    const rTop = Math.max(18, Math.min(rMax * 1.3, 45));
    const curSeries: [number, number][] = [];
    const oppSeries: [number, number][] = [];
    for (let k = 0; k <= 320; k++) {
      const r = rStart + (rTop - rStart) * (k / 320) ** 1.65;
      const v1 = kerrEffPotential(r, LzCur, spin);
      const v2 = kerrEffPotential(r, -LzCur, spin);
      if (Number.isFinite(v1) && v1 < 2.2 && v1 > -1.2) curSeries.push([r, v1]);
      if (Number.isFinite(v2) && v2 < 2.2 && v2 > -1.2) oppSeries.push([r, v2]);
    }
    return { curSeries, oppSeries, rStart, rTop };
  }, [orbit?.Lz, radii.rPlus, rMax, spin]);

  // Characteristic radii vs spin a/M (Bardeen, Press & Teukolsky 1972)
  const spinCurves = useMemo(() => {
    const iscoRet: [number, number][] = [];
    const iscoPro: [number, number][] = [];
    const phRet: [number, number][] = [];
    const phPro: [number, number][] = [];
    const hor: [number, number][] = [];
    const erg: [number, number][] = [];
    for (let k = 0; k <= 100; k++) {
      const a = (k / 100) * 0.999;
      iscoRet.push([a, kerrIscoRadius(a, false)]);
      iscoPro.push([a, kerrIscoRadius(a, true)]);
      phRet.push([a, kerrPhotonOrbitRadius(a, false)]);
      phPro.push([a, kerrPhotonOrbitRadius(a, true)]);
      hor.push([a, kerrHorizons(a).outer]);
      erg.push([a, 2]);
    }
    return { iscoRet, iscoPro, phRet, phPro, hor, erg };
  }, []);

  const applyCircularSpeed = () => {
    if (!radii.circAtR0 || !Number.isFinite(radii.circAtR0.vLnrf)) return;
    const vAbs = Math.min(0.95, Math.max(0.02, Math.abs(radii.circAtR0.vLnrf)));
    setParams({ ktype: 'timelike', kv: Number(vAbs.toFixed(4)), kth: 0 });
  };

  const statusText = !orbit
    ? '-'
    : orbit.plunged
      ? tx({ vi: 'Rơi qua chân trời r₊', en: 'Plunges into r₊' })
      : orbit.escaped
        ? tx({ vi: 'Thoát ra vô cực', en: 'Escapes to infinity' })
        : tx({ vi: 'Liên kết / quỹ đạo đóng cục bộ', en: 'Bound / orbiting' });

  return renderLayout({
    headTitle: tx({ vi: 'Hố đen quay Kerr — Geodesic, ISCO & Ergosphere', en: 'Rotating Kerr Black Hole — Geodesics, ISCO & Ergosphere' }),
    headSubtitle: tx({
      vi: 'Tích phân Hamilton Boyer–Lindquist float64 (DOPRI5), thế hiệu dụng V_eff(r), kéo hệ quy chiếu ω và bảo toàn hằng số Carter Q.',
      en: 'Float64 Boyer–Lindquist Hamiltonian integrator (DOPRI5), effective potential V_eff(r), frame dragging ω and Carter constant Q conservation.',
    }),
    stage: (
      <>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={tx({
            vi: viewMode === 'equatorial' ? 'Mặt phẳng xích đạo hố đen Kerr và quỹ đạo geodesic' : 'Mặt cắt kinh tuyến ergosphere Kerr và quỹ đạo 3D nghiêng',
            en: viewMode === 'equatorial' ? 'Kerr black hole equatorial plane and geodesic' : 'Kerr meridional ergosphere cross-section and 3D inclined geodesic',
          })}
        />
        <div className="stage-overlay tr">
          <div className="legend">
            <span><i style={{ background: geoType === 'null' ? 'var(--sun)' : 'var(--gr)' }} />{tx({ vi: 'Geodesic Kerr (float64)', en: 'Kerr geodesic (float64)' })}</span>
            {cmpSchw && spin > 1e-4 && viewMode === 'equatorial' && (
              <span><i style={{ background: 'var(--newton)' }} />{tx({ vi: 'Schwarzschild (a = 0)', en: 'Schwarzschild (a = 0)' })}</span>
            )}
            <span><i style={{ background: 'var(--horizon)' }} />{tx({ vi: 'Ergosphere', en: 'Ergosphere' })}</span>
            {viewMode === 'equatorial' && <span><i style={{ background: 'var(--ok)' }} />ISCO+ · <i style={{ background: 'var(--sr)', marginLeft: 4 }} />ω</span>}
          </div>
        </div>
        <div className="stage-overlay bl">
          <span className="scale-note">
            {tx({
              vi: 'Biểu đồ toạ độ Boyer–Lindquist (r, θ, φ), không phải phép nhúng đẳng cự 3D · G = c = M = 1 · Lăn chuột để phóng to',
              en: 'Boyer–Lindquist coordinate chart (r, θ, φ), not an isometric 3D embedding · G = c = M = 1 · Scroll to zoom',
            })}
          </span>
        </div>
      </>
    ),
    caption: (
      <>
        <span className="k">a/M = {fix(spin, 3, lang)}</span> · r₊ = {fix(radii.rPlus, 3, lang)} M · ISCO+ = {fix(radii.iscoPro, 2, lang)} M · ISCO− = {fix(radii.iscoRet, 2, lang)} M · Q = {fix(orbit?.Q0 ?? 0, 3, lang)}
      </>
    ),
    timeline: (
      <Timeline
        playing={playing}
        onToggle={() => setPlaying((x) => !x)}
        speed={speed}
        onSpeed={setSpeed}
        speeds={[0.25, 0.5, 1, 2, 4].map((s) => ({ value: s, label: `×${s}` }))}
        label={
          <>
            {geoType === 'timelike' ? 'τ' : 'λ'} = {fix(cur?.lambda ?? 0, 1, lang)} M · t = {fix(cur?.t ?? 0, 1, lang)} M
            <small>{tx({ vi: 'hoạt ảnh theo tham số affine (float64)', en: 'animated by affine parameter (float64)' })}</small>
          </>
        }
      />
    ),
    panel: (
      <>
        <div className="review-banner" role="status">
          <FidelityBadge level="B" short />
          <div>
            <strong>{tx({ vi: 'Chờ chuyên gia GR rà soát (CONDITIONAL):', en: 'Pending GR expert review (CONDITIONAL):' })}</strong>{' '}
            {tx({
              vi: 'Phần Kerr chỉ dùng cho kiểm thử nội bộ trong Horizon v1 và chưa công bố chính thức trên trang chủ cho tới khi chuyên gia thuyết tương đối rộng ký duyệt.',
              en: 'This Kerr module is for internal verification in Horizon v1 and is not formally published on the portal until signed off by a General Relativity specialist.',
            })}
          </div>
        </div>

        <div className="horizon-panel-card">
          <Section title={tx({ vi: 'Hình học Kerr & tham số phóng', en: 'Kerr geometry & launch parameters' })} dot="var(--grpD)">
            <Segmented<KerrViewMode>
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'equatorial', label: tx({ vi: 'Mặt phẳng xích đạo', en: 'Equatorial plane' }) },
                { value: 'meridional', label: tx({ vi: 'Mặt cắt ergosphere & 3D', en: 'Ergosphere & 3D' }) },
              ]}
            />
            <Slider
              label={tx({ vi: 'Spin không thứ nguyên a/M', en: 'Dimensionless spin a/M' })}
              value={spin}
              min={0}
              max={0.998}
              step={0.002}
              onChange={setSpin}
              display={fix(spin, 3, lang)}
              hint={tx({ vi: 'a = 0: Schwarzschild · a = 0,998: giới hạn Thorne (1974)', en: 'a = 0: Schwarzschild · a = 0.998: Thorne (1974) limit' })}
            />
            <Segmented<KerrGeoType>
              small
              value={geoType}
              onChange={setGeoType}
              options={[
                { value: 'timelike', label: tx({ vi: 'Hạt có khối lượng (μ = 1)', en: 'Massive particle (μ = 1)' }) },
                { value: 'null', label: tx({ vi: 'Photon (μ = 0)', en: 'Photon (μ = 0)' }) },
              ]}
            />
            <Segmented<KerrDir>
              small
              value={dir}
              onChange={setDir}
              options={[
                { value: 'pro', label: tx({ vi: 'Thuận chiều spin (+φ)', en: 'Prograde (+φ)' }) },
                { value: 'retro', label: tx({ vi: 'Ngược chiều spin (−φ)', en: 'Retrograde (−φ)' }) },
              ]}
            />
            <Slider
              label={tx({ vi: 'Bán kính phóng r₀', en: 'Launch radius r₀' })}
              value={r0}
              min={2.2}
              max={30}
              step={0.1}
              onChange={setR0}
              display={`${fix(safeR0, 2, lang)} M`}
            />
            <Slider
              label={
                geoType === 'timelike'
                  ? tx({ vi: 'Tốc độ phương vị LNRF |v^(φ)|', en: 'LNRF azimuthal speed |v^(φ)|' })
                  : tx({ vi: 'sin α phóng photon (LNRF)', en: 'Photon launch sin α (LNRF)' })
              }
              value={vParam}
              min={0.02}
              max={0.95}
              step={0.005}
              onChange={setVParam}
              display={geoType === 'timelike' ? `${fix(vParam, 3, lang)} c` : fix(vParam, 3, lang)}
              hint={
                geoType === 'timelike' && radii.circAtR0 && Number.isFinite(radii.circAtR0.vLnrf)
                  ? tx({
                      vi: `quỹ đạo tròn tại r₀: |v^(φ)| = ${fix(Math.abs(radii.circAtR0.vLnrf), 3, lang)} c`,
                      en: `circular at r₀: |v^(φ)| = ${fix(Math.abs(radii.circAtR0.vLnrf), 3, lang)} c`,
                    })
                  : undefined
              }
            />
            {viewMode === 'meridional' && (
              <Slider
                label={tx({ vi: 'Thành phần vận tốc cực v^(θ) (tạo Q > 0)', en: 'Polar velocity v^(θ) (gives Q > 0)' })}
                value={vTheta}
                min={0}
                max={0.45}
                step={0.01}
                onChange={setVTheta}
                display={`${fix(vTheta, 2, lang)} c`}
              />
            )}
            <Slider
              label={tx({ vi: 'Độ dài tham số affine λ_max', en: 'Affine span λ_max' })}
              value={span}
              min={40}
              max={2000}
              step={20}
              onChange={setSpan}
              display={`${span} M`}
            />
            <Toggle
              label={tx({ vi: 'So sánh quỹ đạo Schwarzschild (a = 0)', en: 'Compare Schwarzschild (a = 0) orbit' })}
              checked={cmpSchw}
              onChange={setCmpSchw}
              swatch="var(--newton)"
            />
            <div className="kerr-preset-row">
              {geoType === 'timelike' && radii.circAtR0 && (
                <button className="btn small" onClick={applyCircularSpeed}>
                  {tx({ vi: 'Đặt tốc độ tròn', en: 'Set circular speed' })}
                </button>
              )}
              <button
                className="btn small"
                onClick={() => setParams({ ka: 0.9, kview: 'equatorial', ktype: 'timelike', kpro: 'pro', kr0: 4.5, kv: 0.56, kth: 0, kspan: 600 })}
              >
                {tx({ vi: 'Gần ISCO thuận', en: 'Near prograde ISCO' })}
              </button>
              <button
                className="btn small"
                onClick={() => setParams({ ka: 0.9, kview: 'meridional', ktype: 'timelike', kpro: 'pro', kr0: 10, kv: 0.30, kth: 0.18, kspan: 1200 })}
              >
                {tx({ vi: '3D nghiêng (Q > 0)', en: '3D inclined (Q > 0)' })}
              </button>
              <button
                className="btn small"
                onClick={() => setParams({ ka: 0.99, kview: 'equatorial', ktype: 'null', kpro: 'retro', kr0: 14, kv: 0.30, kth: 0, kspan: 400 })}
              >
                {tx({ vi: 'Photon nghịch bị bắt', en: 'Retrograde photon capture' })}
              </button>
            </div>
          </Section>

          <Section title={tx({ vi: 'Các bán kính đặc trưng Kerr (float64)', en: 'Kerr characteristic radii (float64)' })}>
            <Readouts>
              <Readout k="r₊ (horizon)" v={fix(radii.rPlus, 4, lang)} unit="M" />
              <Readout k="r₋ (Cauchy)" v={fix(radii.rMinus, 4, lang)} unit="M" />
              <Readout k="r_erg (π/2)" v={fix(radii.rErgEq, 4, lang)} unit="M" frame={tx({ vi: 'luôn = 2M ở xích đạo', en: 'always 2M at equator' })} />
              <Readout k="Ω_H" v={fix(radii.omegaH, 4, lang)} unit="M⁻¹" frame={tx({ vi: 'tốc độ góc chân trời', en: 'horizon angular rate' })} />
              <Readout k={tx({ vi: 'ISCO thuận (+)', en: 'Prograde ISCO (+)' })} v={fix(radii.iscoPro, 4, lang)} unit="M" tone="good" />
              <Readout k={tx({ vi: 'ISCO nghịch (−)', en: 'Retrograde ISCO (−)' })} v={fix(radii.iscoRet, 4, lang)} unit="M" />
              <Readout k="r_ph (+)" v={fix(radii.phPro, 4, lang)} unit="M" frame={`ξ = +${fix(radii.xiPro, 3, lang)} M`} />
              <Readout k="r_ph (−)" v={fix(radii.phRet, 4, lang)} unit="M" frame={`ξ = ${fix(radii.xiRet, 3, lang)} M`} />
              {student && <Readout k="r_mb (+)" v={fix(radii.mbPro, 4, lang)} unit="M" />}
              {student && <Readout k="r_mb (−)" v={fix(radii.mbRet, 4, lang)} unit="M" />}
              {student && (
                <Readout
                  wide
                  k={tx({ vi: 'Hiệu suất liên kết tại ISCO (+ / −)', en: 'ISCO binding efficiency (+ / −)' })}
                  v={`${fix((radii.iscoCircPro?.bindingEnergy ?? 0) * 100, 2, lang)}% / ${fix((radii.iscoCircRet?.bindingEnergy ?? 0) * 100, 2, lang)}%`}
                  frame="1 − E_ISCO"
                />
              )}
              <Readout wide k={tx({ vi: 'Kéo hệ quy chiếu ω tại r₀', en: 'Frame dragging ω at r₀' })} v={fix(radii.omegaAtR0, 5, lang)} unit="M⁻¹" frame={tx({ vi: 'LNRF / ZAMO (Boyer–Lindquist)', en: 'LNRF / ZAMO (Boyer–Lindquist)' })} />
            </Readouts>
          </Section>

          <Section title={tx({ vi: 'Hằng số chuyển động & kiểm tra bảo toàn', en: 'Constants of motion & conservation check' })}>
            <Readouts>
              <Readout wide k={tx({ vi: 'Trạng thái geodesic', en: 'Geodesic status' })} v={statusText} tone={orbit?.plunged ? 'bad' : 'good'} />
              <Readout k="E" v={fix(orbit?.E ?? NaN, 6, lang)} frame={tx({ vi: 'người ở xa (−p_t)', en: 'distant (−p_t)' })} />
              <Readout k="L_z" v={fix(orbit?.Lz ?? NaN, 4, lang)} unit="M" frame={tx({ vi: 'mômen trục (p_φ)', en: 'axial (p_φ)' })} />
              <Readout k={tx({ vi: 'Hằng số Carter Q', en: 'Carter constant Q' })} v={fix(orbit?.Q0 ?? 0, 5, lang)} unit="M²" />
              <Readout k={geoType === 'timelike' ? 'dt/dτ' : 'dt/dλ'} v={cur ? fix(cur.dtDlambda, 4, lang) : '-'} frame={tx({ vi: 'toạ độ / affine', en: 'coordinate / affine' })} />
              <Readout k="max |ΔH|" v={orbit ? sci(orbit.maxHamiltonianErr, 2) : '-'} tone={(orbit?.maxHamiltonianErr ?? 1) < 1e-8 ? 'good' : 'bad'} frame="H = −μ²/2" />
              <Readout k="max |ΔQ|" v={orbit ? sci(orbit.maxCarterErr, 2) : '-'} tone={(orbit?.maxCarterErr ?? 1) < 1e-7 ? 'good' : 'bad'} frame={tx({ vi: 'cực & bán kính', en: 'polar & radial' })} />
            </Readouts>
            {advanced && samples.length > 0 && (
              <button
                className="btn small"
                onClick={() =>
                  downloadCsv(
                    'usac-horizon-kerr-geodesic.csv',
                    ['lambda_M', 't_M', 'r_M', 'theta_rad', 'phi_rad', 'pR', 'pTheta'],
                    samples.map((s) => [s.lambda, s.t, s.r, s.theta, s.phi, s.pR, s.pTheta]),
                    [`a/M=${spin}`, `mu=${geoType === 'timelike' ? 1 : 0}`, `E=${orbit?.E}`, `Lz=${orbit?.Lz}`, `Q=${orbit?.Q0}`],
                  )
                }
              >
                {t('exportCsv')}
              </button>
            )}
          </Section>

          <Section title={tx({ vi: 'Thế hiệu dụng xích đạo V_eff(r)', en: 'Equatorial effective potential V_eff(r)' })} open={student}>
            {geoType === 'timelike' ? (
              <ChartCard>
                <LineChart
                  height={190}
                  xLabel="r (M)"
                  yLabel="V_eff"
                  xDomain={[Math.max(1, radii.rPlus), potData.rTop]}
                  yDomain={[Math.min(0.65, (orbit?.E ?? 0.95) - 0.12), Math.max(1.12, (orbit?.E ?? 0.95) + 0.08)]}
                  series={[
                    { data: potData.curSeries, color: pal.gr, label: `V_eff (L_z = ${fix(orbit?.Lz ?? 0, 2, lang)})` },
                    { data: potData.oppSeries, color: pal.newton, label: `V_eff (−L_z)`, dash: '4 4' },
                    { data: [[radii.rPlus, orbit?.E ?? 0.95], [potData.rTop, orbit?.E ?? 0.95]], color: pal.teal, label: 'E', dash: '5 4' },
                  ]}
                  vlines={[
                    { x: radii.rPlus, color: pal.danger, label: 'r₊' },
                    { x: 2, color: pal.horizon, label: 'erg' },
                    { x: prograde ? radii.iscoPro : radii.iscoRet, color: pal.ok, label: 'ISCO' },
                  ]}
                  markers={cur ? [{ x: cur.r, y: orbit?.E ?? 0.95, color: pal.teal, r: 5 }] : []}
                />
              </ChartCard>
            ) : (
              <div className="field-hint">
                {tx({
                  vi: 'Đồ thị V_eff(r) ở trên áp dụng cho hạt có khối lượng (μ = 1). Với photon (μ = 0), ngưỡng bắt được xác định bởi tham số va chạm tới hạn ξ_c(+ / −).',
                  en: 'The V_eff(r) curve applies to massive particles (μ = 1). For photons (μ = 0), capture is governed by the critical impact parameters ξ_c(+ / −).',
                })}
              </div>
            )}
          </Section>

          <Section title={tx({ vi: 'Bán kính đặc trưng theo spin a/M', en: 'Characteristic radii vs spin a/M' })} open={student}>
            <ChartCard>
              <LineChart
                height={185}
                xLabel="a/M"
                yLabel="r (M)"
                xDomain={[0, 1]}
                yDomain={[0, 9.5]}
                series={[
                  { data: spinCurves.iscoRet, color: pal.newton, label: 'ISCO−' },
                  { data: spinCurves.iscoPro, color: pal.ok, label: 'ISCO+' },
                  { data: spinCurves.phRet, color: pal.sun, label: 'r_ph−', dash: '5 3' },
                  { data: spinCurves.phPro, color: pal.teal, label: 'r_ph+' },
                  { data: spinCurves.erg, color: pal.horizon, label: 'r_erg(π/2)', dash: '2 3' },
                  { data: spinCurves.hor, color: pal.danger, label: 'r₊' },
                ]}
                vlines={[{ x: spin, color: pal.accent, label: `a=${fix(spin, 2, lang)}` }]}
              />
            </ChartCard>
          </Section>
        </div>
      </>
    ),
  });
}
