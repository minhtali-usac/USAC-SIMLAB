import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CRITICAL_INCLINATION_DEG,
  GM_EARTH,
  J2_EARTH,
  J2_PRESETS,
  R_EARTH,
  SECONDS_PER_DAY,
  SUN_SYNC_OMEGA_DOT_RAD_S,
  degToRad,
  elementsToState,
  j2SecularRates,
  propagateJ2,
  stateToElements,
  sunSynchronousInclination,
  sunSynchronousMaxSemiMajorAxis,
  type J2PropagationResult,
} from '@usac/sim-core';
import {
  Readout,
  Readouts,
  Section,
  Select,
  Slider,
  Tex,
  fix,
  fmt,
  sci,
  useLevelAtLeast,
  useParam,
  useT,
} from '@usac/ui-kit';
import { clear, disk, drawBackgroundStars, glowDisk, label, withAlpha } from '../../lib/canvas';
import { drawGlobe } from '../../lib/globe';
import { useAnimationFrame, useCanvas2D, usePalette, usePointer } from '../../lib/hooks';
import { ChartCard, LineChart } from '../../components/LineChart';
import { Timeline } from '../../components/Timeline';
import type { MissionViewLayoutProps } from '../planner/MissionPlannerView';

interface Props {
  registerTogglePlay: (fn: () => void) => void;
  renderLayout: (p: MissionViewLayoutProps) => ReactNode;
}

const MAX_SSO_ALT_KM = (sunSynchronousMaxSemiMajorAxis(0) - R_EARTH) / 1000;

export function J2View({ registerTogglePlay, renderLayout }: Props) {
  const { t, tx, lang } = useT();
  const pal = usePalette();
  const student = useLevelAtLeast('student');
  const advanced = useLevelAtLeast('advanced');

  const [presetId, setPresetId] = useParam('j2p', 'landsat8');
  const presetObj = J2_PRESETS.find((p) => p.id === presetId);
  const [altKm, setAltKm] = useParam('j2h', presetObj?.perigeeAltKm ?? 705, { min: 200, max: 35_786 });
  const [ecc, setEcc] = useParam('j2e', presetObj?.e ?? 0.0001, { min: 0, max: 0.78 });
  const [incDeg, setIncDeg] = useParam('j2i', presetObj?.incDeg ?? 98.21, { min: 0, max: 180 });
  const [speedDaysPerSec, setSpeedDaysPerSec] = useParam('j2spd', 15, { min: 1, max: 120 });

  const [playing, setPlaying] = useState(true);
  const [camYaw, setCamYaw] = useState(0.55);
  const [camPitch, setCamPitch] = useState(0.38);
  const [numCheck, setNumCheck] = useState<{
    prop: J2PropagationResult;
    dOmegaNumDeg: number;
    dOmegaSecDeg: number;
    nOrbits: number;
  } | null>(null);

  const simDaysRef = useRef(0);
  const satPhaseRef = useRef(0);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [, setTick] = useState(0);
  const lastUi = useRef(0);

  useEffect(() => {
    registerTogglePlay(() => setPlaying((p) => !p));
  }, [registerTogglePlay]);

  const rpM = R_EARTH + altKm * 1000;
  const aM = rpM / (1 - ecc);
  const incRad = degToRad(incDeg);

  const rates = useMemo(() => j2SecularRates(aM, ecc, incRad), [aM, ecc, incRad]);
  const ssoSol = useMemo(() => sunSynchronousInclination(aM, ecc), [aM, ecc]);
  const ssoTargetDegDay = (SUN_SYNC_OMEGA_DOT_RAD_S * 180) / Math.PI * SECONDS_PER_DAY;
  const isNearSso = Math.abs(rates.omegaDotDegDay - ssoTargetDegDay) < 0.03;

  // Curves for side panel charts
  const rateCurves = useMemo(() => {
    const om: [number, number][] = [];
    const wp: [number, number][] = [];
    for (let deg = 0; deg <= 180; deg += 2) {
      const r = j2SecularRates(aM, ecc, degToRad(deg));
      om.push([deg, r.omegaDotDegDay]);
      wp.push([deg, r.argPerigeeDotDegDay]);
    }
    return { om, wp };
  }, [aM, ecc]);

  const ssoCurve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let h = 200; h <= Math.floor(MAX_SSO_ALT_KM - 50); h += 80) {
      const s = sunSynchronousInclination(R_EARTH + h * 1000, 0);
      if (s) pts.push([h, s.incDeg]);
    }
    return pts;
  }, []);

  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = J2_PRESETS.find((x) => x.id === id);
    if (p) {
      setAltKm(p.perigeeAltKm);
      setEcc(p.e);
      setIncDeg(Number(p.incDeg.toFixed(3)));
    }
    simDaysRef.current = 0;
    setNumCheck(null);
  };

  const runNumericCheck = () => {
    const nOrbits = 5;
    const dt = nOrbits * rates.periodS;
    const { r: r0, v: v0 } = elementsToState(aM, ecc, incRad, 0.5, 0.2, 0, GM_EARTH);
    const prop = propagateJ2(r0, v0, dt, GM_EARTH, R_EARTH, J2_EARTH, 1e-11, 1e-9);
    const el0 = stateToElements(r0, v0, GM_EARTH);
    const el1 = stateToElements(prop.r, prop.v, GM_EARTH);
    let dOm = ((el1.Omega - el0.Omega) * 180) / Math.PI;
    if (dOm > 180) dOm -= 360;
    if (dOm < -180) dOm += 360;
    const dOmegaSecDeg = (rates.omegaDotRadS * dt * 180) / Math.PI;
    setNumCheck({ prop, dOmegaNumDeg: dOm, dOmegaSecDeg, nOrbits });
  };

  // 3D orthographic projection helper
  const { canvasRef, redraw } = useCanvas2D(
    (ctx, { w, h }) => {
      clear(ctx, w, h, pal.bg);
      drawBackgroundStars(ctx, w, h, pal, 33);

      const cx = w / 2;
      const cy = h / 2;
      const rApo = aM * (1 + ecc);
      const maxExtentM = Math.max(rApo * 1.15, R_EARTH * 2.1);
      const sc = (Math.min(w, h) * 0.42) / maxExtentM;

      const cyaw = Math.cos(camYaw), syaw = Math.sin(camYaw);
      const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
      const proj = (x: number, y: number, z: number): [number, number, number] => {
        // Rotate around Z by camYaw, then tilt around X by camPitch
        const x1 = x * cyaw - y * syaw;
        const y1 = x * syaw + y * cyaw;
        const z1 = z;
        const sx = cx + x1 * sc;
        const sy = cy - (z1 * cp + y1 * sp) * sc;
        const depth = y1 * cp - z1 * sp;
        return [sx, sy, depth];
      };

      // Equatorial reference plane ring
      const eqR = Math.max(R_EARTH * 1.38, Math.min(rApo * 0.95, R_EARTH * 2.4));
      ctx.strokeStyle = withAlpha(pal.equator, 0.35);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let k = 0; k <= 96; k++) {
        const th = (k / 96) * 2 * Math.PI;
        const [sx, sy] = proj(eqR * Math.cos(th), eqR * Math.sin(th), 0);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Sun direction arrow advancing at 0.9856°/day (to show SSO lock!)
      const sunAngle = degToRad(simDaysRef.current * ssoTargetDegDay);
      const sunDist = maxExtentM * 0.88;
      const [sunX, sunY] = proj(sunDist * Math.cos(sunAngle), sunDist * Math.sin(sunAngle), 0);
      ctx.strokeStyle = withAlpha(pal.sun, 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sunX, sunY);
      ctx.stroke();
      glowDisk(ctx, sunX, sunY, 6, pal.sun, 2.5);
      label(ctx, tx({ vi: 'Hướng Mặt Trời', en: 'Sun direction' }), sunX + 8, sunY - 8, pal.sun, {
        size: 11,
        halo: pal.bg,
      });

      // Spin axis (North pole)
      const poleLen = Math.max(R_EARTH * 1.6, maxExtentM * 0.55);
      const [pxN, pyN] = proj(0, 0, poleLen);
      const [pxS, pyS] = proj(0, 0, -poleLen * 0.85);
      ctx.strokeStyle = withAlpha(pal.textDim, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pxS, pyS);
      ctx.lineTo(pxN, pyN);
      ctx.stroke();
      label(ctx, 'N', pxN + 5, pyN - 6, pal.textDim, { size: 11, weight: 700 });

      // Current precessed RAAN and argument of perigee
      const omegaBig = degToRad(simDaysRef.current * rates.omegaDotDegDay);
      const omegaSmall = degToRad(simDaysRef.current * rates.argPerigeeDotDegDay);

      // Build orbit points in 3D
      const orbitPts: [number, number, number][] = [];
      for (let k = 0; k <= 160; k++) {
        const nu = (k / 160) * 2 * Math.PI;
        const { r } = elementsToState(aM, ecc, incRad, omegaBig, omegaSmall, nu, GM_EARTH);
        orbitPts.push(proj(r[0], r[1], r[2]));
      }

      // Draw back half of orbit (behind Earth)
      const earthPx = Math.max(18, R_EARTH * sc);
      const drawArcHalf = (front: boolean) => {
        ctx.strokeStyle = front ? pal.teal : withAlpha(pal.teal, 0.32);
        ctx.lineWidth = front ? 2.2 : 1.4;
        ctx.beginPath();
        let pen = false;
        for (let k = 0; k < orbitPts.length; k++) {
          const [sx, sy, depth] = orbitPts[k];
          const isFront = depth <= 0;
          if (isFront === front) {
            if (!pen) { ctx.moveTo(sx, sy); pen = true; }
            else ctx.lineTo(sx, sy);
          } else {
            pen = false;
          }
        }
        ctx.stroke();
      };
      drawArcHalf(false);

      // Earth globe + exaggerated equatorial bulge halo (level C visual cue)
      glowDisk(ctx, cx, cy, earthPx, withAlpha('#5aa2ff', 0.35), 1.6);
      if (
        !drawGlobe(ctx, 'earth_daymap', cx, cy, earthPx, {
          rotation: simDaysRef.current * 0.4,
          light: [Math.cos(sunAngle - camYaw), 0.15, Math.sin(sunAngle - camYaw) + 0.6],
          ambient: 0.18,
        })
      ) {
        disk(ctx, cx, cy, earthPx, '#3b82f6');
      }

      // Front half of orbit
      drawArcHalf(true);

      // Ascending node vector
      const nodeR = aM * (1 - ecc * ecc) / (1 + ecc * Math.cos(-omegaSmall));
      const [nx, ny] = proj(nodeR * Math.cos(omegaBig), nodeR * Math.sin(omegaBig), 0);
      disk(ctx, nx, ny, 4.5, pal.accent);
      label(ctx, '☊ Ω', nx + 8, ny - 6, pal.accent, { size: 11, weight: 700, halo: pal.bg });

      // Perigee marker
      const { r: rPer } = elementsToState(aM, ecc, incRad, omegaBig, omegaSmall, 0, GM_EARTH);
      const [qX, qY] = proj(rPer[0], rPer[1], rPer[2]);
      disk(ctx, qX, qY, 4, pal.horizon);
      label(ctx, tx({ vi: 'Cận điểm', en: 'Perigee' }), qX + 7, qY + 10, pal.horizon, { size: 10.5, halo: pal.bg });

      // Animated satellite
      const { r: rSat } = elementsToState(aM, ecc, incRad, omegaBig, omegaSmall, satPhaseRef.current, GM_EARTH);
      const [satX, satY] = proj(rSat[0], rSat[1], rSat[2]);
      glowDisk(ctx, satX, satY, 4.5, '#ffffff', 2.4);
      disk(ctx, satX, satY, 3.5, '#ffffff');

      label(
        ctx,
        tx({
          vi: `Kéo để xoay góc nhìn 3D · Ngày +${fix(simDaysRef.current, 1, lang)} · ΔΩ = ${fix(simDaysRef.current * rates.omegaDotDegDay, 1, lang)}°`,
          en: `Drag to rotate 3D view · Day +${fix(simDaysRef.current, 1, lang)} · ΔΩ = ${fix(simDaysRef.current * rates.omegaDotDegDay, 1, lang)}°`,
        }),
        14,
        h - 14,
        pal.textFaint,
        { size: 11 },
      );
    },
    [aM, ecc, incRad, rates, camYaw, camPitch, pal, tx, lang, ssoTargetDegDay],
  );

  usePointer(canvasRef, {
    down: (x, y) => {
      dragRef.current = { x, y, yaw: camYaw, pitch: camPitch };
    },
    move: (x, y, dragging) => {
      if (!dragging || !dragRef.current) return;
      const dx = x - dragRef.current.x;
      const dy = y - dragRef.current.y;
      setCamYaw(dragRef.current.yaw - dx * 0.008);
      setCamPitch(Math.max(-1.2, Math.min(1.2, dragRef.current.pitch + dy * 0.008)));
    },
    up: () => {
      dragRef.current = null;
    },
  });

  useAnimationFrame((dt, now) => {
    if (playing) {
      simDaysRef.current += dt * speedDaysPerSec;
      satPhaseRef.current = (satPhaseRef.current + dt * 2.2) % (2 * Math.PI);
    }
    redraw();
    if (now - lastUi.current > 120) {
      lastUi.current = now;
      setTick((x) => x + 1);
    }
  });

  return renderLayout({
    headTitle: tx({ vi: 'Nhiễu loạn J₂ & Quỹ đạo đồng bộ Mặt Trời', en: 'J₂ Perturbations & Sun-Synchronous Orbits' }),
    headSubtitle: tx({
      vi: 'Tiến động nút Ω̇, tiến động cận điểm ω̇ và điều kiện SSO theo Vallado (§9.6.1, §11.4.1)',
      en: 'Nodal precession Ω̇, apsidal precession ω̇ and SSO condition per Vallado (§9.6.1, §11.4.1)',
    }),
    stage: (
      <>
        <canvas
          ref={canvasRef}
          style={{ touchAction: 'none', cursor: 'grab' }}
          role="img"
          aria-label={tx({ vi: 'Mặt phẳng quỹ đạo tiến động dưới nhiễu loạn J2', en: 'Orbital plane precessing under J2 perturbation' })}
        />
        <div className="stage-overlay tr">
          <div className="legend">
            <span><i style={{ background: 'var(--teal)' }} />{tx({ vi: 'Quỹ đạo vệ tinh', en: 'Satellite orbit' })}</span>
            <span><i className="dot" style={{ background: 'var(--accent)' }} />{tx({ vi: 'Nút lên Ω', en: 'Ascending node Ω' })}</span>
            <span><i style={{ background: 'var(--sun)' }} />{tx({ vi: 'Hướng Mặt Trời (+0,9856°/d)', en: 'Sun direction (+0.9856°/d)' })}</span>
          </div>
        </div>
      </>
    ),
    caption: (
      <>
        <span className="k">Ω̇ = {fix(rates.omegaDotDegDay, 4, lang)}°/d</span> · ω̇ = {fix(rates.argPerigeeDotDegDay, 4, lang)}°/d ·{' '}
        i = {fix(incDeg, 2, lang)}°{isNearSso ? ` · ☀ ${tx({ vi: 'Đồng bộ Mặt Trời', en: 'Sun-synchronous' })}` : ''}
      </>
    ),
    timeline: (
      <Timeline
        playing={playing}
        onToggle={() => setPlaying((p) => !p)}
        speed={speedDaysPerSec}
        onSpeed={setSpeedDaysPerSec}
        speeds={[2, 5, 15, 30, 60, 120].map((v) => ({ value: v, label: `${v} ${t('days')}/s` }))}
        label={
          <>
            +{fix(simDaysRef.current, 1, lang)} {t('days')}
            <small>
              ΔΩ = {fix(simDaysRef.current * rates.omegaDotDegDay, 1, lang)}°
            </small>
          </>
        }
      >
        <button className="btn small" onClick={() => { simDaysRef.current = 0; }}>
          ↺ t = 0
        </button>
      </Timeline>
    ),
    panel: (
      <>
        <Section title={t('secPresets')} dot="var(--grpB)">
          <Select
            value={presetId}
            onChange={applyPreset}
            options={[
              ...J2_PRESETS.map((p) => ({ value: p.id, label: tx(p.name) })),
              { value: 'custom', label: tx({ vi: 'Tuỳ chỉnh', en: 'Custom' }) },
            ]}
          />
          <div className="field-hint">
            {presetObj
              ? `${tx({ vi: 'Nguồn', en: 'Source' })}: ${presetObj.source}`
              : tx({ vi: 'Tham số quỹ đạo tuỳ chỉnh.', en: 'Custom orbital parameters.' })}
          </div>
        </Section>

        <Section title={t('secParams')}>
          <Slider
            label={tx({ vi: 'Độ cao cận điểm h_p', en: 'Perigee altitude h_p' })}
            value={altKm}
            min={200}
            max={25000}
            log
            step={1}
            onChange={(v) => { setAltKm(Math.round(v)); setPresetId('custom'); setNumCheck(null); }}
            display={`${fmt(altKm, 5, lang)} km`}
          />
          <Slider
            label={tx({ vi: 'Độ lệch tâm e', en: 'Eccentricity e' })}
            value={ecc}
            min={0}
            max={0.75}
            step={0.001}
            onChange={(v) => { setEcc(Number(v.toFixed(3))); setPresetId('custom'); setNumCheck(null); }}
            display={fix(ecc, 3, lang)}
          />
          <Slider
            label={tx({ vi: 'Độ nghiêng quỹ đạo i', en: 'Orbital inclination i' })}
            value={incDeg}
            min={0}
            max={180}
            step={0.01}
            onChange={(v) => { setIncDeg(Number(v.toFixed(2))); setPresetId('custom'); setNumCheck(null); }}
            display={`${fix(incDeg, 2, lang)}°`}
          />
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <button
              className="btn small"
              disabled={!ssoSol}
              onClick={() => {
                if (ssoSol) {
                  setIncDeg(Number(ssoSol.incDeg.toFixed(3)));
                  setPresetId('custom');
                }
              }}
            >
              ☀ {tx({ vi: 'Đặt độ nghiêng SSO', en: 'Snap to SSO i' })}
              {ssoSol ? ` (${fix(ssoSol.incDeg, 2, lang)}°)` : ''}
            </button>
            <button
              className="btn small"
              onClick={() => {
                setIncDeg(Number(CRITICAL_INCLINATION_DEG.toFixed(3)));
                setPresetId('custom');
              }}
            >
              {tx({ vi: 'Độ nghiêng tới hạn', en: 'Critical i' })} ({fix(CRITICAL_INCLINATION_DEG, 2, lang)}°)
            </button>
          </div>
          {!ssoSol && (
            <div className="warn-box">
              {tx({
                vi: `Không tồn tại quỹ đạo đồng bộ Mặt Trời ở bán trục lớn hiện tại (giới hạn tròn ≈ ${fix(MAX_SSO_ALT_KM, 0, lang)} km).`,
                en: `No Sun-synchronous orbit exists at this semi-major axis (circular limit ≈ ${fix(MAX_SSO_ALT_KM, 0, lang)} km).`,
              })}
            </div>
          )}
        </Section>

        <Section title={t('secReadouts')}>
          <Readouts>
            <Readout
              wide
              k={tx({ vi: 'Tiến động nút Ω̇', en: 'Nodal precession Ω̇' })}
              v={fix(rates.omegaDotDegDay, 4, lang)}
              unit="°/d"
              tone={isNearSso ? 'good' : 'accent'}
              frame={`${sci(rates.omegaDotRadS, 3)} rad/s · ${tx({ vi: 'mục tiêu SSO', en: 'SSO target' })} +${fix(ssoTargetDegDay, 4, lang)}°/d`}
            />
            <Readout
              wide
              k={tx({ vi: 'Tiến động cận điểm ω̇', en: 'Apsidal precession ω̇' })}
              v={fix(rates.argPerigeeDotDegDay, 4, lang)}
              unit="°/d"
              frame={`${sci(rates.argPerigeeDotRadS, 3)} rad/s`}
            />
            <Readout k={tx({ vi: 'Bán trục lớn a', en: 'Semi-major axis a' })} v={fmt(aM / 1000, 5, lang)} unit="km" />
            <Readout k={tx({ vi: 'Độ cao viễn điểm h_a', en: 'Apogee altitude h_a' })} v={fmt((aM * (1 + ecc) - R_EARTH) / 1000, 5, lang)} unit="km" />
            <Readout k={tx({ vi: 'Chu kỳ Kepler P', en: 'Kepler period P' })} v={fix(rates.periodS / 60, 2, lang)} unit={t('minutes')} />
            <Readout k={tx({ vi: 'Chu kỳ nút P_nodal', en: 'Nodal period P_nodal' })} v={fix(rates.nodalPeriodS / 60, 2, lang)} unit={t('minutes')} />
            <Readout
              wide
              k={tx({ vi: 'Độ nghiêng SSO cho (a, e) này', en: 'SSO inclination for this (a, e)' })}
              v={ssoSol ? `${fix(ssoSol.incDeg, 3, lang)}°` : '—'}
              tone={ssoSol ? 'good' : 'bad'}
              frame={ssoSol ? `cos i = ${fix(ssoSol.cosInc, 5, lang)}` : tx({ vi: 'vượt ngưỡng |cos i| = 1', en: 'exceeds |cos i| = 1' })}
            />
          </Readouts>
          {student && (
            <div className="eq-box">
              <Tex
                display
                tex={'\\dot\\Omega = -\\frac{3}{2}J_2 n\\left(\\frac{R_e}{p}\\right)^2\\cos i,\\qquad \\dot\\omega = \\frac{3}{4}J_2 n\\left(\\frac{R_e}{p}\\right)^2(4-5\\sin^2 i)'}
              />
            </div>
          )}
        </Section>

        <Section title={tx({ vi: 'Đồ thị Ω̇(i), ω̇(i) và đường cong SSO', en: 'Ω̇(i), ω̇(i) and SSO Curves' })} open={student}>
          <ChartCard title={tx({ vi: 'Tốc độ tiến động (°/ngày) theo độ nghiêng i', en: 'Precession rates (deg/day) vs inclination i' })}>
            <LineChart
              height={165}
              xDomain={[0, 180]}
              xLabel="i (°)"
              yLabel="°/d"
              series={[
                { data: rateCurves.om, color: pal.accent, label: 'Ω̇' },
                { data: rateCurves.wp, color: pal.horizon, label: 'ω̇' },
              ]}
              vlines={[
                { x: incDeg, color: pal.teal },
                { x: CRITICAL_INCLINATION_DEG, color: pal.textFaint, dash: '3 3', label: '63.4°' },
              ]}
              hlines={[{ y: ssoTargetDegDay, color: pal.sun, dash: '3 3', label: 'SSO' }]}
            />
          </ChartCard>
          <ChartCard title={tx({ vi: 'Độ nghiêng đồng bộ Mặt Trời i_SSO theo độ cao tròn', en: 'Sun-synchronous inclination i_SSO vs circular altitude' })}>
            <LineChart
              height={155}
              xLabel="h (km)"
              yLabel="i_SSO (°)"
              series={[{ data: ssoCurve, color: pal.sun, label: 'i_SSO (e = 0)' }]}
              markers={ssoSol && ecc < 0.02 ? [{ x: altKm, y: ssoSol.incDeg, color: pal.teal, r: 5 }] : []}
            />
          </ChartCard>
        </Section>

        {advanced && (
          <Section title={tx({ vi: 'Đối chiếu tích phân số 3D (DOPRI5)', en: '3D Numerical Cross-Check (DOPRI5)' })} open>
            <button className="btn small" onClick={runNumericCheck}>
              {tx({ vi: 'Chạy kiểm chứng 3D DOPRI5 (5 vòng)', en: 'Run 3D DOPRI5 check (5 orbits)' })}
            </button>
            {numCheck && (
              <Readouts>
                <Readout k="ΔΩ (DOPRI5 3D)" v={`${fix(numCheck.dOmegaNumDeg, 4, lang)}°`} />
                <Readout k={tx({ vi: 'ΔΩ (thế kỷ Vallado)', en: 'ΔΩ (Vallado secular)' })} v={`${fix(numCheck.dOmegaSecDeg, 4, lang)}°`} />
                <Readout
                  k={tx({ vi: 'Độ trôi năng lượng E_J2', en: 'Energy drift E_J2' })}
                  v={sci(numCheck.prop.relEnergyDrift, 2)}
                  tone={numCheck.prop.relEnergyDrift < 1e-9 ? 'good' : 'bad'}
                />
                <Readout
                  k={tx({ vi: 'Độ trôi h_z', en: 'h_z drift' })}
                  v={sci(numCheck.prop.relHzDrift, 2)}
                  tone={numCheck.prop.relHzDrift < 1e-9 ? 'good' : 'bad'}
                />
              </Readouts>
            )}
          </Section>
        )}
      </>
    ),
  });
}
