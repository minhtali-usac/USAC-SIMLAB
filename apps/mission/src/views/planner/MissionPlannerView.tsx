import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  PLANETS,
  MU_SUN_MISSION_AU_DAY,
  computeMissionPlan,
  conicState,
  hohmannPhaseDates,
  jdToDate,
  lambertArc,
  planetElements,
  planetHeliocentric,
  planetOrbitPath,
  JD_J2000,
  type PlanetId,
} from '@usac/sim-core';
import {
  Field,
  Readout,
  Readouts,
  Section,
  Segmented,
  Select,
  Slider,
  Tex,
  fix,
  fmt,
  parseHash,
  setParams,
  useHash,
  useLevelAtLeast,
  useT,
  type L,
} from '@usac/ui-kit';
import { clear, disk, drawBackgroundStars, glowDisk, label, withAlpha } from '../../lib/canvas';
import { drawGlobe, PLANET_TEX, type GlobeTex } from '../../lib/globe';
import { useAnimationFrame, useCanvas2D, usePalette, usePointer } from '../../lib/hooks';
import { downloadCsv } from '../../lib/csv';
import { Timeline } from '../../components/Timeline';
import { PorkchopPanel } from '../../components/PorkchopPanel';
import {
  missionStateToParams,
  parseMissionStateFromParams,
  toMissionConfig,
  type MissionTab,
  type MissionUrlState,
} from '../../urlState';

export interface MissionViewLayoutProps {
  headTitle: string;
  headSubtitle: string;
  stage: ReactNode;
  caption: ReactNode;
  timeline: ReactNode;
  panel: ReactNode;
}

const NAMES: Record<PlanetId, L> = {
  mercury: { vi: 'Sao Thuỷ', en: 'Mercury' },
  venus: { vi: 'Sao Kim', en: 'Venus' },
  earth: { vi: 'Trái Đất', en: 'Earth' },
  mars: { vi: 'Sao Hoả', en: 'Mars' },
  jupiter: { vi: 'Sao Mộc', en: 'Jupiter' },
  saturn: { vi: 'Sao Thổ', en: 'Saturn' },
  uranus: { vi: 'Sao Thiên Vương', en: 'Uranus' },
  neptune: { vi: 'Sao Hải Vương', en: 'Neptune' },
};

const iso = (jd: number) => jdToDate(jd).toISOString().slice(0, 10);

interface Props {
  onSwitchTab: (tab: MissionTab) => void;
  registerTogglePlay: (fn: () => void) => void;
  renderLayout: (p: MissionViewLayoutProps) => ReactNode;
}

export function MissionPlannerView({ onSwitchTab, registerTogglePlay, renderLayout }: Props) {
  const { t, tx, lang } = useT();
  const pal = usePalette();
  const student = useLevelAtLeast('student');
  const advanced = useLevelAtLeast('advanced');

  const hash = useHash();
  const state = useMemo(() => parseMissionStateFromParams(parseHash(hash).params), [hash]);
  const updateState = (patch: Partial<MissionUrlState>) => {
    const next: MissionUrlState = { ...state, ...patch };
    if (next.from === next.to) next.to = next.from === 'earth' ? 'mars' : 'earth';
    setParams(missionStateToParams(next));
  };

  const cfg = useMemo(() => toMissionConfig(state), [state]);
  const plan = useMemo(() => computeMissionPlan(cfg), [cfg]);

  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const tRef = useRef(0);
  const [, setTick] = useState(0);
  const lastUi = useRef(0);

  useEffect(() => {
    registerTogglePlay(() => setPlaying((p) => !p));
  }, [registerTogglePlay]);

  const r1 = planetElements(state.from, JD_J2000).a;
  const r2 = planetElements(state.to, JD_J2000).a;
  const outward = r2 > r1;
  const idealH = plan.idealHohmann;
  const tofShown = plan.valid ? plan.tofDays : idealH?.tofDays ?? 259;

  const arc = useMemo(() => {
    if (!plan.lambertLeg) return [];
    return lambertArc(plan.lambertLeg.rDep, plan.lambertLeg.v1, plan.lambertLeg.tof, MU_SUN_MISSION_AU_DAY, 200);
  }, [plan.lambertLeg]);

  const nextHohmannDates = useMemo(() => {
    if (!idealH) return [];
    return hohmannPhaseDates(state.from, state.to, idealH.raw.phaseAngle, cfg.jdDep, 2, 1);
  }, [state.from, state.to, idealH, cfg.jdDep]);

  useEffect(() => {
    tRef.current = 0;
  }, [state.from, state.to, state.transferMode, state.launchIso, state.tofDays]);

  const craftAt = (tau: number): [number, number] => {
    if (state.transferMode === 'lambert' && arc.length) {
      const k = Math.min(arc.length - 1, Math.max(0, Math.round((tau / tofShown) * (arc.length - 1))));
      return [arc[k][0], arc[k][1]];
    }
    if (!idealH) return [r1, 0];
    const q = Math.min(r1, r2);
    const e = idealH.raw.eTransfer;
    if (outward) {
      const s = conicState(q, e, MU_SUN_MISSION_AU_DAY, Math.min(tau, idealH.tofDays));
      return [s.x, s.y];
    }
    const s = conicState(q, e, MU_SUN_MISSION_AU_DAY, Math.min(tau, idealH.tofDays) + idealH.tofDays);
    return [-s.x, -s.y];
  };

  const planetAt = (id: PlanetId, tau: number): [number, number] => {
    if (state.transferMode === 'hohmann' && idealH) {
      const r = id === state.from ? r1 : r2;
      const n = id === state.from ? idealH.raw.n1 : idealH.raw.n2;
      const a0 = id === state.from ? 0 : idealH.raw.phaseAngle;
      return [r * Math.cos(a0 + n * tau), r * Math.sin(a0 + n * tau)];
    }
    const p = planetHeliocentric(id, cfg.jdDep + tau);
    return [p[0], p[1]];
  };

  const { canvasRef, redraw } = useCanvas2D(
    (ctx, { w, h }) => {
      clear(ctx, w, h, pal.bg);
      drawBackgroundStars(ctx, w, h, pal, 14);
      const rMax = Math.max(r1, r2) * 1.12;
      const sc = ((Math.min(w, h) * 0.45) / rMax) * zoom;
      const cx = w / 2;
      const cy = h / 2;
      const X = (x: number) => cx + x * sc;
      const Y = (y: number) => cy - y * sc;
      const tau = tRef.current;

      // Planetary orbits
      for (const id of [state.from, state.to]) {
        ctx.strokeStyle = withAlpha(PLANETS.find((p) => p.id === id)!.color, 0.45);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        if (state.transferMode === 'hohmann') {
          const r = id === state.from ? r1 : r2;
          ctx.arc(cx, cy, r * sc, 0, Math.PI * 2);
        } else {
          planetOrbitPath(id, cfg.jdDep + tau, 180).forEach((p, i) =>
            i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])),
          );
        }
        ctx.stroke();
      }

      // Transfer trajectory
      if (plan.valid) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = withAlpha(pal.teal, 0.85);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k <= 200; k++) {
          const [x, y] = craftAt((tofShown * k) / 200);
          if (k === 0) ctx.moveTo(X(x), Y(y));
          else ctx.lineTo(X(x), Y(y));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Departure & arrival burn markers
        const [dx, dy] = craftAt(0);
        const [ax, ay] = craftAt(tofShown);
        ctx.strokeStyle = pal.sun;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(X(dx), Y(dy), 11, 0, Math.PI * 2);
        ctx.stroke();
        label(
          ctx,
          `Δv_dep ${fix(plan.stages[1]?.dvKms ?? 0, 2, lang)} km/s`,
          X(dx) + 14,
          Y(dy) + 14,
          pal.sun,
          { size: 10.5, mono: true, halo: pal.bg },
        );

        ctx.strokeStyle = pal.horizon;
        ctx.beginPath();
        ctx.arc(X(ax), Y(ay), 11, 0, Math.PI * 2);
        ctx.stroke();
        label(
          ctx,
          state.captureMode === 'orbit'
            ? `Δv_cap ${fix(plan.stages[3]?.dvKms ?? 0, 2, lang)} km/s`
            : tx({ vi: 'Bay ngang (flyby)', en: 'Flyby' }),
          X(ax) + 14,
          Y(ay) + 14,
          pal.horizon,
          { size: 10.5, mono: true, halo: pal.bg },
        );
      }

      // Sun
      glowDisk(ctx, cx, cy, 8, pal.sun, 3.4);
      if (!drawGlobe(ctx, 'sun', cx, cy, 8, { emissive: true })) disk(ctx, cx, cy, 6, '#fff7d6');

      // Planets at current tau
      for (const id of [state.from, state.to]) {
        const [px, py] = planetAt(id, tau);
        const col = PLANETS.find((p) => p.id === id)!.color;
        glowDisk(ctx, X(px), Y(py), 7, col, 2.2);
        if (
          !drawGlobe(ctx, PLANET_TEX[id] as GlobeTex, X(px), Y(py), 9, {
            light: [-px, -py, 0.25 * Math.hypot(px, py)],
            ambient: 0.14,
            tilt: 0.25,
          })
        ) {
          disk(ctx, X(px), Y(py), 6, col);
        }
        label(ctx, tx(NAMES[id]), X(px) + 11, Y(py) - 10, col, { size: 12, weight: 700, halo: pal.bg });
      }

      // Spacecraft
      if (plan.valid) {
        const [sx, sy] = craftAt(Math.min(tau, tofShown));
        disk(ctx, X(sx), Y(sy), 4.2, '#ffffff');
        label(ctx, '🚀', X(sx) + 7, Y(sy) - 9, pal.fg, { size: 13 });
      }

      const modeTag =
        state.transferMode === 'hohmann'
          ? tx({ vi: 'PATCHED CONICS · Hohmann lý tưởng (J2000 a)', en: 'PATCHED CONICS · Ideal Hohmann (J2000 a)' })
          : tx({ vi: 'PATCHED CONICS · Lambert (vị trí hành tinh thực JPL)', en: 'PATCHED CONICS · Lambert (real JPL planet positions)' });
      label(ctx, modeTag, 14, 20, pal.textDim, { size: 11, weight: 700 });
    },
    [state, plan, zoom, pal, tx, lang, arc, tofShown, idealH, r1, r2, cfg.jdDep],
  );

  usePointer(canvasRef, {
    wheel: (dy) => setZoom((z) => Math.min(25, Math.max(0.3, z * (dy > 0 ? 0.9 : 1.1)))),
  });

  useAnimationFrame((dt, now) => {
    if (playing && plan.valid) {
      tRef.current += dt * Math.max(18, tofShown / 12);
      if (tRef.current >= tofShown) {
        tRef.current = tofShown;
        setPlaying(false);
      }
    }
    redraw();
    if (now - lastUi.current > 120) {
      lastUi.current = now;
      setTick((x) => x + 1);
    }
  });

  const planetOpts = PLANETS.map((p) => ({ value: p.id, label: tx(NAMES[p.id]) }));

  const exportCsv = () => {
    if (!plan.valid) return;
    const rows: (string | number)[][] = [
      ['stage_1_parking', state.from, `${state.depAltKm} km`, 0, 0],
      ['stage_2_departure_burn', state.from, `C3=${plan.c3Km2S2.toFixed(3)} km2/s2`, plan.stages[1].dvKms, plan.stages[1].cumulativeDvKms],
      ['stage_3_transfer_tcm', state.transferMode, `${plan.tofDays.toFixed(2)} d`, plan.stages[2].dvKms, plan.stages[2].cumulativeDvKms],
      ['stage_4_capture', state.to, state.captureMode === 'orbit' ? `${state.arrAltKm} km, e=${state.arrEcc}` : 'flyby', plan.stages[3].dvKms, plan.stages[3].cumulativeDvKms],
    ];
    downloadCsv(
      'usac-mission-plan.csv',
      ['stage', 'body_or_mode', 'config', 'dv_kms', 'cumulative_dv_kms'],
      rows,
      [
        `USAC SimLab Mission Planner - ${state.from} -> ${state.to} (${state.transferMode})`,
        `launch_utc = ${state.launchIso} ; arrival_utc = ${iso(plan.jdArr)} ; tof_d = ${plan.tofDays.toFixed(2)}`,
        `total_dv_kms = ${plan.totalDvKms.toFixed(4)} ; Isp_s = ${state.ispS} ; mass_ratio = ${plan.massRatio.toFixed(4)}`,
        `ideal_hohmann_heliocentric_dv_kms = ${plan.idealHohmann?.dvTotalKms.toFixed(4) ?? 'n/a'}`,
      ],
    );
  };

  const dvDep = plan.valid ? plan.stages[1].dvKms : 0;
  const dvTcm = plan.valid ? plan.stages[2].dvKms : 0;
  const dvCap = plan.valid ? plan.stages[3].dvKms : 0;
  const dvTot = Math.max(1e-9, dvDep + dvTcm + dvCap);

  return renderLayout({
    headTitle: tx({ vi: 'Thiết kế nhiệm vụ nhiều chặng', en: 'Multi-Stage Mission Designer' }),
    headSubtitle: tx({
      vi: 'Quỹ đạo đỗ → Đốt máy thoát → Chặng chuyển → Bắt giữ · Δv cộng dồn mã hoá trong URL',
      en: 'Parking orbit → Escape burn → Transfer leg → Capture · cumulative Δv encoded in URL',
    }),
    stage: (
      <>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={tx({ vi: 'Quỹ đạo nhiệm vụ liên hành tinh', en: 'Interplanetary mission trajectory' })}
        />
        <div className="stage-overlay tr">
          <div className="legend">
            <span><i style={{ background: 'var(--teal)' }} />{tx({ vi: 'Chặng chuyển', en: 'Transfer leg' })}</span>
            <span><i className="dot" style={{ background: 'var(--sun)' }} />{tx({ vi: 'Đốt thoát', en: 'Escape burn' })}</span>
            <span><i className="dot" style={{ background: 'var(--horizon)' }} />{tx({ vi: 'Bắt giữ đích', en: 'Target capture' })}</span>
          </div>
        </div>
        <div className="stage-overlay bl">
          <span className="scale-note">
            {tx({
              vi: 'Patched conics · kích thước thiên thể không theo tỉ lệ · lăn chuột để phóng to',
              en: 'Patched conics · body sizes not to scale · scroll to zoom',
            })}
          </span>
        </div>
      </>
    ),
    caption: plan.valid ? (
      <>
        <span className="k">ΣΔv = {fix(plan.totalDvKms, 3, lang)} km/s</span> · C₃ = {fix(plan.c3Km2S2, 2, lang)} km²/s² ·{' '}
        {fix(plan.tofDays, 1, lang)} {t('days')} · {tx({ vi: 'Nhiên liệu', en: 'Propellant' })}{' '}
        {fix(plan.propellantFraction * 100, 1, lang)}%
      </>
    ) : (
      <span className="k">{tx({ vi: 'Không có nghiệm cho cấu hình hiện tại', en: 'No solution for current configuration' })}</span>
    ),
    timeline: (
      <Timeline
        playing={playing}
        onToggle={() => {
          if (tRef.current >= tofShown * 0.99) tRef.current = 0;
          setPlaying((x) => !x);
        }}
        onStep={(d) => {
          tRef.current = Math.max(0, Math.min(tofShown, tRef.current + d * 10));
        }}
        label={
          <>
            T+{fix(tRef.current, 0, lang)} / {fix(tofShown, 0, lang)} {t('days')}
            <small>{state.transferMode === 'lambert' ? iso(cfg.jdDep + tRef.current) : tx({ vi: 'Hohmann lý tưởng', en: 'Ideal Hohmann' })}</small>
          </>
        }
      >
        <button className="btn small" onClick={() => onSwitchTab('cr3bp')}>L1–L5 (CR3BP) →</button>
        <button className="btn small" onClick={() => onSwitchTab('nbody')}>N-Body →</button>
      </Timeline>
    ),
    panel: (
      <>
        <Section title={tx({ vi: 'Tổng ngân sách Δv cộng dồn', en: 'Cumulative Δv Budget' })} dot="var(--grpB)">
          <div className="dv-bar-wrap">
            <div className="dv-bar" aria-label={tx({ vi: 'Phân bổ Δv theo chặng', en: 'Δv breakdown by stage' })}>
              <div className="dv-bar-seg" style={{ width: `${(dvDep / dvTot) * 100}%`, background: 'var(--sun)' }} />
              {dvTcm > 0 && <div className="dv-bar-seg" style={{ width: `${(dvTcm / dvTot) * 100}%`, background: 'var(--teal)' }} />}
              {dvCap > 0 && <div className="dv-bar-seg" style={{ width: `${(dvCap / dvTot) * 100}%`, background: 'var(--horizon)' }} />}
            </div>
            <div className="dv-bar-legend">
              <span><i style={{ background: 'var(--sun)' }} />{tx({ vi: 'Thoát', en: 'Escape' })} {fix(dvDep, 3, lang)}</span>
              {dvTcm > 0 && <span><i style={{ background: 'var(--teal)' }} />TCM {fix(dvTcm, 3, lang)}</span>}
              <span><i style={{ background: 'var(--horizon)' }} />{tx({ vi: 'Bắt giữ', en: 'Capture' })} {fix(dvCap, 3, lang)}</span>
            </div>
          </div>

          {plan.valid ? (
            <Readouts>
              <Readout
                wide
                k={tx({ vi: 'Tổng Δv nhiệm vụ (patched conics)', en: 'Total mission Δv (patched conics)' })}
                v={fix(plan.totalDvKms, 3, lang)}
                unit="km/s"
                tone="accent"
                frame={`Δv_dep + Δv_TCM + Δv_cap`}
              />
              {plan.idealHohmann && (
                <Readout
                  wide
                  k={tx({ vi: 'Đối chiếu Hohmann nhật tâm lý tưởng (B2)', en: 'Ideal heliocentric Hohmann reference (B2)' })}
                  v={fix(plan.idealHohmann.dvTotalKms, 3, lang)}
                  unit="km/s"
                  frame={`${fix(plan.idealHohmann.dv1Kms, 3, lang)} + ${fix(plan.idealHohmann.dv2Kms, 3, lang)} km/s · ${fix(plan.idealHohmann.tofDays, 1, lang)} d`}
                />
              )}
              <Readout k="C₃" v={fix(plan.c3Km2S2, 2, lang)} unit="km²/s²" />
              <Readout k={tx({ vi: 'Thời gian bay', en: 'Flight time' })} v={fix(plan.tofDays, 1, lang)} unit={t('days')} />
              <Readout k={tx({ vi: 'Tỉ số khối lượng m₀/m_f', en: 'Mass ratio m₀/m_f' })} v={fix(plan.massRatio, 2, lang)} frame={`Isp = ${state.ispS} s`} />
              <Readout k={tx({ vi: 'Tỉ phần nhiên liệu', en: 'Propellant fraction' })} v={`${fix(plan.propellantFraction * 100, 1, lang)}%`} tone={plan.propellantFraction < 0.85 ? 'good' : 'bad'} />
            </Readouts>
          ) : (
            <div className="warn-box">
              {tx({
                vi: 'Không tìm thấy nghiệm Lambert 0 vòng cho cặp ngày phóng / thời gian bay này (Δθ ≈ 0° hoặc 180°). Hãy chỉnh ngày hoặc chọn trên biểu đồ Porkchop.',
                en: 'No zero-revolution Lambert solution for this launch date / TOF pair (Δθ ≈ 0° or 180°). Adjust date or pick a point on the Porkchop plot.',
              })}
            </div>
          )}

          <div className="field-hint">
            {tx({
              vi: 'Lưu ý: Δv trên là từ quỹ đạo đỗ tới quỹ đạo đích (chưa gồm phóng từ mặt đất lên LEO). TODO: cần xác minh — đối chiếu với số liệu Δv hậu bay công bố của một nhiệm vụ Sao Hoả cụ thể.',
              en: 'Note: Δv above is from parking orbit to target orbit (excludes surface-to-LEO launch). TODO: needs verification — benchmark against published post-flight Δv of a specific Mars mission.',
            })}
          </div>
        </Section>

        <Section title={tx({ vi: 'Luồng 4 chặng (chỉnh sửa trực tiếp)', en: '4-Stage Mission Flow (Editable)' })}>
          <div className="stage-flow">
            {/* Stage 1: Parking Orbit */}
            <div className="stage-card active">
              <div className="stage-card-head">
                <span className="stage-card-title">
                  <span className="stage-num">1</span>
                  {tx({ vi: 'Quỹ đạo đỗ xuất phát', en: 'Departure Parking Orbit' })}
                </span>
                <span className="stage-dv">
                  0,000 km/s
                  <small>{tx({ vi: 'cộng dồn', en: 'cum.' })} 0,000</small>
                </span>
              </div>
              <Select
                label={tx({ vi: 'Hành tinh xuất phát', en: 'Departure planet' })}
                value={state.from}
                onChange={(v) => updateState({ from: v })}
                options={planetOpts}
              />
              <Slider
                label={tx({ vi: 'Độ cao quỹ đạo đỗ h₁', en: 'Parking altitude h₁' })}
                value={state.depAltKm}
                min={150}
                max={20000}
                log
                step={10}
                onChange={(v) => updateState({ depAltKm: Math.round(v) })}
                display={`${fmt(state.depAltKm, 4, lang)} km`}
              />
              {plan.departureBurn && (
                <div className="field-hint">
                  v_c1 = {fix(plan.departureBurn.vCircMs / 1000, 3, lang)} km/s · P = {fix(plan.departureBurn.periodParkS / 60, 1, lang)} {t('minutes')}
                </div>
              )}
            </div>

            {/* Stage 2: Departure Injection Burn */}
            <div className="stage-card">
              <div className="stage-card-head">
                <span className="stage-card-title">
                  <span className="stage-num">2</span>
                  {tx({ vi: 'Đốt máy thoát (Injection)', en: 'Escape Injection Burn' })}
                </span>
                <span className="stage-dv">
                  +{fix(dvDep, 3, lang)} km/s
                  <small>{tx({ vi: 'cộng dồn', en: 'cum.' })} {fix(dvDep, 3, lang)}</small>
                </span>
              </div>
              {plan.departureBurn && (
                <div className="field-hint">
                  |v∞,dep| = {fix(plan.vInfDepKms, 3, lang)} km/s · v_p,hyp = {fix(plan.departureBurn.vHypPeriapsisMs / 1000, 3, lang)} km/s · e_hyp = {fix(plan.departureBurn.eHyp, 3, lang)}
                </div>
              )}
            </div>

            {/* Stage 3: Heliocentric Transfer Leg */}
            <div className="stage-card active">
              <div className="stage-card-head">
                <span className="stage-card-title">
                  <span className="stage-num">3</span>
                  {tx({ vi: 'Chặng chuyển liên hành tinh', en: 'Interplanetary Transfer Leg' })}
                </span>
                <span className="stage-dv">
                  +{fix(dvTcm, 3, lang)} km/s
                  <small>{tx({ vi: 'cộng dồn', en: 'cum.' })} {fix(dvDep + dvTcm, 3, lang)}</small>
                </span>
              </div>
              <Select
                label={tx({ vi: 'Hành tinh đích', en: 'Target planet' })}
                value={state.to}
                onChange={(v) => updateState({ to: v })}
                options={planetOpts.filter((o) => o.value !== state.from)}
              />
              <Segmented<'hohmann' | 'lambert'>
                small
                value={state.transferMode}
                onChange={(v) => updateState({ transferMode: v })}
                options={[
                  { value: 'hohmann', label: tx({ vi: 'Hohmann lý tưởng', en: 'Ideal Hohmann' }) },
                  { value: 'lambert', label: tx({ vi: 'Lambert (vị trí thật)', en: 'Lambert (ephemeris)' }) },
                ]}
              />
              {state.transferMode === 'lambert' && (
                <>
                  <Field label={tx({ vi: 'Ngày phóng (UTC)', en: 'Launch date (UTC)' })}>
                    <input
                      className="text-input"
                      type="date"
                      value={state.launchIso}
                      onChange={(e) => { if (e.target.value) updateState({ launchIso: e.target.value }); }}
                    />
                  </Field>
                  <Slider
                    label={tx({ vi: 'Thời gian bay Δt', en: 'Time of flight Δt' })}
                    value={state.tofDays}
                    min={30}
                    max={Math.max(120, Math.round((idealH?.tofDays ?? 260) * 2.2))}
                    step={1}
                    onChange={(v) => updateState({ tofDays: Math.round(v) })}
                    display={`${state.tofDays} ${t('days')} → ${iso(cfg.jdDep + state.tofDays)}`}
                  />
                  {nextHohmannDates[0] && (
                    <button
                      className="btn small"
                      onClick={() => updateState({ launchIso: iso(nextHohmannDates[0]), tofDays: Math.round(idealH?.tofDays ?? 259) })}
                    >
                      🎯 {tx({ vi: 'Ngày pha Hohmann kế tiếp', en: 'Next Hohmann phase date' })}: {iso(nextHohmannDates[0])}
                    </button>
                  )}
                </>
              )}
              <Slider
                label={tx({ vi: 'Hiệu chỉnh giữa đường (TCM / dự phòng)', en: 'Mid-course correction (TCM)' })}
                value={state.tcmDvMs}
                min={0}
                max={1000}
                step={5}
                onChange={(v) => updateState({ tcmDvMs: Math.round(v) })}
                display={`${state.tcmDvMs} m/s`}
              />
            </div>

            {/* Stage 4: Target Capture */}
            <div className="stage-card active">
              <div className="stage-card-head">
                <span className="stage-card-title">
                  <span className="stage-num">4</span>
                  {tx({ vi: 'Bắt giữ quỹ đạo đích', en: 'Target Orbit Capture' })}
                </span>
                <span className="stage-dv">
                  +{fix(dvCap, 3, lang)} km/s
                  <small>{tx({ vi: 'cộng dồn', en: 'cum.' })} {fix(dvDep + dvTcm + dvCap, 3, lang)}</small>
                </span>
              </div>
              <Segmented<'orbit' | 'flyby'>
                small
                value={state.captureMode}
                onChange={(v) => updateState({ captureMode: v })}
                options={[
                  { value: 'orbit', label: tx({ vi: 'Bắt giữ vào quỹ đạo', en: 'Orbit insertion' }) },
                  { value: 'flyby', label: tx({ vi: 'Bay ngang (flyby)', en: 'Flyby' }) },
                ]}
              />
              {state.captureMode === 'orbit' && (
                <>
                  <Slider
                    label={tx({ vi: 'Độ cao cận điểm đích h₂', en: 'Target periapsis altitude h₂' })}
                    value={state.arrAltKm}
                    min={150}
                    max={20000}
                    log
                    step={10}
                    onChange={(v) => updateState({ arrAltKm: Math.round(v) })}
                    display={`${fmt(state.arrAltKm, 4, lang)} km`}
                  />
                  <Slider
                    label={tx({ vi: 'Độ lệch tâm quỹ đạo bắt giữ e₂', en: 'Capture orbit eccentricity e₂' })}
                    value={state.arrEcc}
                    min={0}
                    max={0.95}
                    step={0.01}
                    onChange={(v) => updateState({ arrEcc: Number(v.toFixed(2)) })}
                    display={state.arrEcc === 0 ? tx({ vi: '0,00 (tròn)', en: '0.00 (circular)' }) : fix(state.arrEcc, 2, lang)}
                  />
                  {plan.captureBurn && (
                    <div className="field-hint">
                      |v∞,arr| = {fix(plan.vInfArrKms, 3, lang)} km/s · P_cap = {fix(plan.captureBurn.periodCapS / 3600, 2, lang)} h
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </Section>

        <Section
          title={tx({ vi: 'Biểu đồ Porkchop (Web Worker · Lambert)', en: 'Porkchop Plot (Web Worker · Lambert)' })}
          open={state.transferMode === 'lambert' || student}
        >
          <PorkchopPanel
            from={state.from}
            to={state.to}
            jdCenter={cfg.jdDep}
            tofCenter={state.tofDays}
            tofNominal={idealH?.tofDays ?? 259}
            selectedJdDep={cfg.jdDep}
            selectedTof={state.tofDays}
            onSelect={(launchIso, tofDays) =>
              updateState({ transferMode: 'lambert', launchIso, tofDays })
            }
          />
        </Section>

        <Section title={tx({ vi: 'Động cơ & Tsiolkovsky', en: 'Propulsion & Tsiolkovsky' })} open={student}>
          <Slider
            label={tx({ vi: 'Xung riêng động cơ I_sp', en: 'Specific impulse I_sp' })}
            value={state.ispS}
            min={220}
            max={1200}
            step={5}
            onChange={(v) => updateState({ ispS: Math.round(v) })}
            display={`${state.ispS} s`}
          />
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <button className="btn small" onClick={() => updateState({ ispS: 320 })}>Hypergolic (320 s)</button>
            <button className="btn small" onClick={() => updateState({ ispS: 350 })}>LOX/CH₄ (350 s)</button>
            <button className="btn small" onClick={() => updateState({ ispS: 450 })}>LOX/LH₂ (450 s)</button>
          </div>
          {student && (
            <div className="eq-box">
              <Tex
                display
                tex={'\\Delta v_{\\rm dep} = \\sqrt{v_{\\infty,1}^2 + \\frac{2\\mu_1}{r_{p1}}} - \\sqrt{\\frac{\\mu_1}{r_{p1}}},\\quad \\frac{m_0}{m_f} = \\exp\\!\\left(\\frac{\\Sigma\\Delta v}{I_{\\rm sp}g_0}\\right)'}
              />
            </div>
          )}
          {advanced && (
            <button className="btn small" onClick={exportCsv}>
              {t('exportCsv')}
            </button>
          )}
        </Section>
      </>
    ),
  });
}
