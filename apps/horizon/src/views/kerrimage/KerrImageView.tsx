/**
 * Kerr image tab: thin disk and shadow as a distant observer sees them. Every pixel is a float64 geodesic from
 * sim-core/relativity-gr/kerrImage.ts (traced in a worker); this file only colours and labels the result.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  EHT_M87, GM_SUN, kerrCriticalCurve, kerrIscoRadius, kerrPhotonOrbitOmega, kerrShadowEdgeError, kerrShadowSize,
  type KerrImage,
} from '@usac/sim-core';
import {
  FidelityBadge, Readout, Readouts, Section, Segmented, Slider, Toggle, fix, sci, setParams, useLevelAtLeast, useParam, useT,
} from '@usac/ui-kit';
import { label, withAlpha } from '@usac/ui-kit/canvas';
import { useCanvas2D } from '@usac/ui-kit/hooks';
import type { KerrImageRequest, KerrImageResponse } from '../../workers/kerrImage.worker';
import { mergeRows } from './mergeRows';
import type { HorizonViewLayoutProps } from '../geodesics/GeodesicsView';

type ColourMode = 'light' | 'shift';
type Rgb = [number, number, number];
const C_MS = 299_792_458;
const ASPECT = 3 / 4;
const SKY: Rgb = [16, 22, 40];
const EDGE = '#5eead4';

/** Dark red → orange → pale yellow ramp for intensity 0..1. */
const heat = (t: number): Rgb => [255 * Math.min(1, 0.25 + 1.6 * t), 255 * Math.min(1, 1.25 * t ** 1.15), 255 * Math.min(1, 0.95 * t ** 2.4)];
/** Blue (g > 1) – white (g = 1) – red (g < 1), saturating at factors of 2. */
const shift = (g: number): Rgb => {
  const s = Math.max(-1, Math.min(1, Math.log2(g)));
  const k = Math.abs(s);
  return s < 0 ? [245 - 45 * k, 240 - 205 * k, 235 - 205 * k] : [240 - 210 * k, 242 - 142 * k, 250 - 10 * k];
};
const css = ([r, g, b]: Rgb) => `rgb(${r | 0},${g | 0},${b | 0})`;
const ramp = (f: (t: number) => Rgb) => `linear-gradient(90deg, ${Array.from({ length: 9 }, (_, k) => css(f(k / 8))).join(', ')})`;

function paint(im: KerrImage, mode: ColourMode): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const ctx = c.getContext('2d')!;
  const out = ctx.createImageData(im.width, im.height);
  let peak = 0;
  for (const v of im.intensity) if (v > peak) peak = v;
  for (let k = 0; k < im.intensity.length; k++) {
    const v = im.intensity[k];
    // inside the ISCO edge F → 0, so a disk pixel can be exactly 0; NaN in g tells the open sky apart
    const onDisk = !Number.isNaN(im.g[k]);
    const rgb: Rgb = onDisk ? (mode === 'light' ? heat((v / peak) ** 0.45) : shift(im.g[k])) : v < 0 ? [0, 0, 0] : SKY;
    out.data.set([rgb[0], rgb[1], rgb[2], 255], 4 * k);
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

export function KerrImageView({ registerTogglePlay, renderLayout }: {
  registerTogglePlay: (fn: () => void) => void;
  renderLayout: (props: HorizonViewLayoutProps) => ReactNode;
}) {
  const { tx, lang } = useT();
  const student = useLevelAtLeast('student');
  const [spin, setSpin] = useParam('ia', 0.9, { min: 0, max: 0.998 });
  const [incl, setIncl] = useParam('ii', 70, { min: 2, max: 90 });
  const [disk, setDisk] = useParam('idisk', true);
  const [rOut, setROut] = useParam('iout', 15, { min: 10, max: 30 });
  const [mode, setMode] = useParam<ColourMode>('icol', 'light');
  const [curve, setCurve] = useParam('icurve', true);
  const [fine, setFine] = useParam('ifine', false);

  const [traced, setTraced] = useState<{ image: KerrImage; half: number } | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => { registerTogglePlay(() => {}); }, [registerTogglePlay]);

  const inclRad = (incl * Math.PI) / 180;
  const half = disk ? rOut * 1.15 : 10;

  useEffect(() => {
    setBusy(true);
    const passes = fine ? [80, 240, 520] : [80, 280];
    const parts = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 1));
    const received: KerrImage[][] = passes.map(() => []);
    const workers: Worker[] = [];
    const timer = setTimeout(() => {
      for (let part = 0; part < parts; part++) {
        const worker = new Worker(new URL('../../workers/kerrImage.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }: MessageEvent<KerrImageResponse>) => {
          const rows = received[data.pass];
          rows[data.part] = data.image;
          if (Object.keys(rows).length < parts) return;
          setTraced({ image: mergeRows(rows), half });
          if (data.pass === passes.length - 1) setBusy(false);
        };
        worker.onerror = () => setBusy(false);
        const req: KerrImageRequest = { a: spin, incl: inclRad, rOut: disk ? rOut : 0, half, aspect: ASPECT, passes, part, parts };
        worker.postMessage(req);
        workers.push(worker);
      }
    }, 120);
    return () => { clearTimeout(timer); workers.forEach((w) => w.terminate()); };
  }, [spin, inclRad, disk, rOut, half, fine]);

  const bitmap = useMemo(() => (traced ? paint(traced.image, mode) : null), [traced, mode]);
  const outline = useMemo(() => kerrCriticalCurve(spin, inclRad, 400), [spin, inclRad]);
  const size = useMemo(() => kerrShadowSize(spin, inclRad), [spin, inclRad]);
  const edgeErr = useMemo(() => kerrShadowEdgeError(spin, inclRad), [spin, inclRad]);
  const rIn = kerrIscoRadius(spin, true);
  const omPro = kerrPhotonOrbitOmega(spin, true);
  const omRet = Math.abs(kerrPhotonOrbitOmega(spin, false));

  // M87*: angular size from the published θ_g, lap times from the published mass (GM/c³ in days)
  const uas = size.meanDiameter * EHT_M87.thetaGUas;
  const uasErr = size.meanDiameter * EHT_M87.thetaGErr;
  const gap = Math.abs(uas - EHT_M87.ringDiameterUas);
  const gapErr = Math.hypot(uasErr, EHT_M87.ringDiameterErr);
  const tgDays = (EHT_M87.massSolar * GM_SUN) / C_MS ** 3 / 86_400;

  const { canvasRef } = useCanvas2D((ctx, { w, h }) => {
    ctx.fillStyle = css(SKY);
    ctx.fillRect(0, 0, w, h);
    const iw = Math.min(w, h / ASPECT);
    const ih = iw * ASPECT;
    const sc = iw / (2 * half);
    if (bitmap && traced) {
      // until the first pass of a new field arrives, the previous image is shown at its own scale
      const k = traced.half / half;
      ctx.save();
      ctx.beginPath();
      ctx.rect((w - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.clip();
      ctx.drawImage(bitmap, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
      ctx.restore();
    }
    if (curve) {
      ctx.beginPath();
      outline.forEach(([x, y], i) => {
        if (i) ctx.lineTo(w / 2 + x * sc, h / 2 - y * sc);
        else ctx.moveTo(w / 2 + x * sc, h / 2 - y * sc);
      });
      ctx.closePath();
      ctx.strokeStyle = EDGE;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // direction of the centre of mass, and a 10 GM/c² scale bar
    ctx.strokeStyle = withAlpha('#ffffff', 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 5, h / 2);
    ctx.lineTo(w / 2 + 5, h / 2);
    ctx.moveTo(w / 2, h / 2 - 5);
    ctx.lineTo(w / 2, h / 2 + 5);
    ctx.stroke();
    const bx = 18;
    const by = 20;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 10 * sc, by);
    ctx.stroke();
    label(ctx, '10 GM/c²', bx + 5 * sc, by + 13, '#ffffff', { size: 11, align: 'center' });
  }, [bitmap, traced, outline, half, curve]);

  return renderLayout({
    headTitle: tx({ vi: 'Ảnh hố đen quay: bóng và đĩa mỏng', en: 'Image of a spinning black hole: shadow and thin disk' }),
    headSubtitle: tx({
      vi: 'Người quan sát ở rất xa nhìn thấy gì khi spin và góc nhìn thay đổi. Mỗi điểm ảnh là một tia sáng được tích phân ngược bằng float64.',
      en: 'What a very distant observer sees as spin and viewing angle change. Every pixel is one light ray integrated backwards in float64.',
    }),
    stage: (
      <>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={tx({
            vi: `Ảnh hố đen Kerr, spin ${fix(spin, 2, lang)}, góc nhìn ${fix(incl, 0, lang)} độ; bóng rộng ${fix(size.width, 2, lang)} GM/c²`,
            en: `Kerr black hole image, spin ${fix(spin, 2, lang)}, viewing angle ${fix(incl, 0, lang)} degrees; shadow ${fix(size.width, 2, lang)} GM/c² wide`,
          })}
        />
        {disk && (
          <div className="stage-overlay tr on-dark">
            <div className="legend kerr-ramp">
              <i style={{ background: mode === 'light' ? ramp(heat) : ramp((t) => shift(2 ** (2 * t - 1))) }} />
              <span>
                {mode === 'light'
                  ? tx({ vi: 'tối → sáng (tương đối)', en: 'faint → bright (relative)' })
                  : tx({ vi: 'g = 0,5 (đỏ) → 1 → 2 (xanh)', en: 'g = 0.5 (red) → 1 → 2 (blue)' })}
              </span>
            </div>
          </div>
        )}
        <div className="stage-overlay bl on-dark">
          <span className="scale-note">
            {tx({
              vi: 'Màu chỉ để minh hoạ · khoảng cách trên ảnh đúng tỉ lệ, đơn vị GM/c² · trục spin hướng lên, bên trái quay về phía ta',
              en: 'Colours are illustrative · image distances to scale in GM/c² · spin axis points up, the left side approaches us',
            })}
          </span>
        </div>
      </>
    ),
    caption: (
      <span role="status">
        <span className="k">a/M = {fix(spin, 3, lang)} · i = {fix(incl, 0, lang)}°</span>
        {' · '}{tx({ vi: 'đường kính bóng', en: 'shadow diameter' })} {fix(size.meanDiameter, 2, lang)} GM/c²
        {busy ? ` · ${tx({ vi: 'đang dò tia…', en: 'tracing rays…' })}` : ''}
      </span>
    ),
    panel: (
      <>
        <div className="review-banner">
          <FidelityBadge level="B" short />
          <div>
            <strong>{tx({ vi: 'Chờ chuyên gia GR rà soát.', en: 'Pending GR expert review.' })}</strong>{' '}
            {tx({
              vi: 'Kết quả đã khớp nghiệm giải tích trong bộ test, nhưng chưa có chuyên gia thuyết tương đối rộng ký duyệt.',
              en: 'Results match the analytic solutions in the tests, but no General Relativity specialist has signed them off yet.',
            })}
          </div>
        </div>
        <div className="horizon-panel-card">
          <Section title={tx({ vi: 'Hố đen và góc nhìn', en: 'Black hole and viewing angle' })} dot="var(--grpD)">
            <Slider label={tx({ vi: 'Spin a/M', en: 'Spin a/M' })} value={spin} min={0} max={0.998} step={0.002} onChange={setSpin} display={fix(spin, 3, lang)} />
            <Slider
              label={tx({ vi: 'Góc nhìn i (so với trục spin)', en: 'Viewing angle i (from the spin axis)' })}
              value={incl}
              min={2}
              max={90}
              step={1}
              onChange={setIncl}
              display={`${fix(incl, 0, lang)}°`}
              hint={tx({ vi: 'gần 0°: nhìn từ trên cực · 90°: nhìn ngang đĩa', en: 'near 0°: over the pole · 90°: edge-on' })}
            />
            <Toggle label={tx({ vi: 'Đĩa bồi tụ mỏng', en: 'Thin accretion disk' })} checked={disk} onChange={setDisk} />
            {disk && (
              <>
                <Slider
                  label={tx({ vi: 'Mép ngoài của đĩa', en: 'Outer edge of the disk' })}
                  value={rOut}
                  min={10}
                  max={30}
                  step={1}
                  onChange={setROut}
                  display={`${fix(rOut, 0, lang)} M`}
                  hint={tx({ vi: `mép trong đặt tại ISCO = ${fix(rIn, 2, lang)} M`, en: `inner edge set at the ISCO = ${fix(rIn, 2, lang)} M` })}
                />
                <Segmented<ColourMode>
                  small
                  value={mode}
                  onChange={setMode}
                  ariaLabel={tx({ vi: 'Tô màu đĩa', en: 'Disk colouring' })}
                  options={[
                    { value: 'light', label: tx({ vi: 'Độ sáng', en: 'Brightness' }) },
                    { value: 'shift', label: tx({ vi: 'Dịch tần số', en: 'Frequency shift' }) },
                  ]}
                />
              </>
            )}
            {disk && (
              <div className="field-hint">
                {tx({
                  vi: 'Đĩa không trong suốt nên che một phần bóng: vùng đen nhỏ hơn đường nét đứt. Tắt đĩa để thấy trọn bóng.',
                  en: 'The disk is opaque and covers part of the shadow, so the black area is smaller than the dashed line. Turn the disk off to see the whole shadow.',
                })}
              </div>
            )}
            <Toggle label={tx({ vi: 'Rìa bóng giải tích', en: 'Analytic shadow edge' })} checked={curve} onChange={setCurve} swatch={EDGE} />
            <Toggle label={tx({ vi: 'Ảnh nét hơn (chậm hơn)', en: 'Sharper image (slower)' })} checked={fine} onChange={setFine} />
            <div className="kerr-preset-row">
              <button className="btn small" onClick={() => setParams({ ia: 0, ii: 80 })}>{tx({ vi: 'Không quay', en: 'No spin' })}</button>
              <button className="btn small" onClick={() => setParams({ ia: 0.998, ii: 85 })}>{tx({ vi: 'Quay nhanh, nhìn ngang', en: 'Fast spin, edge-on' })}</button>
              <button className="btn small" onClick={() => setParams({ ia: 0.94, ii: EHT_M87.inclinationDeg })}>{tx({ vi: 'Góc nhìn M87*', en: 'M87* viewing angle' })}</button>
            </div>
          </Section>

          <Section title={tx({ vi: 'Kích thước bóng', en: 'Shadow size' })}>
            <Readouts>
              <Readout wide k={tx({ vi: 'Đường kính trung bình', en: 'Mean diameter' })} v={fix(size.meanDiameter, 3, lang)} unit="GM/c²" frame={tx({ vi: 'hình tròn cùng diện tích', en: 'circle of equal area' })} />
              <Readout k={tx({ vi: 'Rộng', en: 'Width' })} v={fix(size.width, 3, lang)} unit="GM/c²" />
              <Readout k={tx({ vi: 'Cao', en: 'Height' })} v={fix(size.height, 3, lang)} unit="GM/c²" />
              <Readout k={tx({ vi: 'Lệch sang phải', en: 'Shift to the right' })} v={fix(size.shift, 3, lang)} unit="GM/c²" />
              <Readout k={tx({ vi: 'Dò tia so với giải tích', en: 'Traced vs analytic edge' })} v={sci(edgeErr, 1)} tone={edgeErr < 1e-4 ? 'good' : 'bad'} frame={tx({ vi: 'lệch tương đối, 6 hướng', en: 'relative error, 6 directions' })} />
            </Readouts>
          </Section>

          <Section title={tx({ vi: 'So với ảnh M87* của EHT', en: 'Against the EHT image of M87*' })}>
            <Readouts>
              <Readout
                wide
                k={tx({ vi: 'Bóng theo mô hình này', en: 'Shadow in this model' })}
                v={`${fix(uas, 1, lang)} ± ${fix(uasErr, 1, lang)}`}
                unit="µas"
                frame={tx({
                  vi: `với GM/(c²D) = ${fix(EHT_M87.thetaGUas, 1, lang)} ± ${fix(EHT_M87.thetaGErr, 1, lang)} µas`,
                  en: `with GM/(c²D) = ${fix(EHT_M87.thetaGUas, 1, lang)} ± ${fix(EHT_M87.thetaGErr, 1, lang)} µas`,
                })}
              />
              <Readout wide k={tx({ vi: 'Vòng sáng EHT đo được (2019)', en: 'Ring measured by EHT (2019)' })} v={`${fix(EHT_M87.ringDiameterUas, 0, lang)} ± ${fix(EHT_M87.ringDiameterErr, 0, lang)}`} unit="µas" />
              <Readout wide k={tx({ vi: 'Chênh lệch', en: 'Difference' })} v={`${fix(gap, 1, lang)} ± ${fix(gapErr, 1, lang)}`} unit="µas" tone={gap < gapErr ? 'good' : undefined} />
            </Readouts>
            <div className="field-hint">
              {tx({
                vi: 'Hai số này không đo cùng một thứ: EHT đo vòng khí phát sáng, thường rộng hơn bóng một chút. Giá trị GM/(c²D) lại suy ra từ chính ảnh đó, nên đây là phép thử tính nhất quán, không phải phép đo spin.',
                en: 'The two numbers are not the same thing: EHT measured a ring of glowing gas, usually slightly wider than the shadow. GM/(c²D) was itself derived from that image, so this is a consistency check, not a spin measurement.',
              })}{' '}
              <a href="https://arxiv.org/abs/1906.11238" target="_blank" rel="noreferrer">EHT 2019, Paper I</a>
            </div>
          </Section>

          <Section title={tx({ vi: 'Nhịp quay của ánh sáng quanh hố đen', en: 'How fast light circles the hole' })} open={student}>
            <Readouts>
              <Readout k={tx({ vi: 'Ω thuận chiều', en: 'Ω prograde' })} v={fix(omPro, 4, lang)} unit="c³/GM" />
              <Readout k={tx({ vi: 'Ω ngược chiều', en: 'Ω retrograde' })} v={fix(omRet, 4, lang)} unit="c³/GM" />
              <Readout k={tx({ vi: 'Một vòng M87*, thuận', en: 'M87* lap, prograde' })} v={fix((2 * Math.PI * tgDays) / omPro, 2, lang)} unit={tx({ vi: 'ngày', en: 'days' })} />
              <Readout k={tx({ vi: 'Một vòng M87*, ngược', en: 'M87* lap, retrograde' })} v={fix((2 * Math.PI * tgDays) / omRet, 2, lang)} unit={tx({ vi: 'ngày', en: 'days' })} />
            </Readouts>
            <div className="field-hint">
              {tx({ vi: 'Quỹ đạo photon ở xích đạo, tính theo thời gian toạ độ t của người quan sát ở xa.', en: 'Equatorial photon orbits, in the coordinate time t of a distant observer.' })}
            </div>
          </Section>
        </div>
      </>
    ),
  });
}
