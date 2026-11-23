/**
 * Orrery · Astronomical Event Calendar view: solar/lunar eclipses, planetary oppositions & conjunctions
 * computed directly by @usac/sim-core (VSOP87 + Meeus ch. 47/49 + spherical shadow cones).
 */
import { useMemo, type ReactNode } from 'react';
import {
  AU, C, calendarToJd, findOrreryEvents, formatJdInScale, jdToCalendar,
  type OrreryEvent, type PlanetId, type TimeScale,
} from '@usac/sim-core';
import { Field, Readout, Readouts, Section, Segmented, Select, fix, useLevelAtLeast, useParam, useT, type L } from '@usac/ui-kit';
import { TimePickerControls } from '../../components/TimeBar';
import { NAMES, type BodyId } from '../solar/look';
import { fmtDuration } from '../light/LightView';
import type { OrreryView } from '../../orreryMeta';

type EventFilter = 'all' | 'eclipse' | 'opposition' | 'conjunction';

const SOLAR_KIND: Record<string, L> = {
  total: { vi: 'Nhật thực toàn phần', en: 'Total solar eclipse' },
  annular: { vi: 'Nhật thực hình khuyên', en: 'Annular solar eclipse' },
  hybrid: { vi: 'Nhật thực lai', en: 'Hybrid solar eclipse' },
  partial: { vi: 'Nhật thực một phần', en: 'Partial solar eclipse' },
};

const LUNAR_KIND: Record<string, L> = {
  total: { vi: 'Nguyệt thực toàn phần', en: 'Total lunar eclipse' },
  partial: { vi: 'Nguyệt thực một phần', en: 'Partial lunar eclipse' },
  penumbral: { vi: 'Nguyệt thực nửa tối', en: 'Penumbral lunar eclipse' },
};

const PLANET_KIND: Record<string, L> = {
  opposition: { vi: 'Xung đối', en: 'Opposition' },
  conjunction: { vi: 'Giao hội với Mặt Trời', en: 'Solar conjunction' },
  inferior_conjunction: { vi: 'Giao hội dưới', en: 'Inferior conjunction' },
  superior_conjunction: { vi: 'Giao hội trên', en: 'Superior conjunction' },
};

export interface EventsViewProps {
  jdUt: number;
  scale: TimeScale;
  tz: number;
  onScaleChange: (s: TimeScale) => void;
  onTzChange: (tz: number) => void;
  onCommitJdUt: (jdUt: number) => void;
  onJumpToEvent: (targetView: OrreryView, jdUt: number, body?: BodyId) => void;
  renderLayout: (slots: {
    headTitle: string;
    headSubtitle: string;
    stage: ReactNode;
    caption: ReactNode;
    timeline: ReactNode;
    panel: ReactNode;
  }) => ReactNode;
}

export function EventsView({
  jdUt,
  scale,
  tz,
  onScaleChange,
  onTzChange,
  onCommitJdUt,
  onJumpToEvent,
  renderLayout,
}: EventsViewProps) {
  const { t, tx, lang } = useT();
  const student = useLevelAtLeast('student');
  const currentYear = Math.max(1900, Math.min(2100, jdToCalendar(jdUt).year));
  const [year, setYear] = useParam('ey', currentYear, { min: 1850, max: 2150 });
  const [filter, setFilter] = useParam<EventFilter>('ef', 'all');
  const [planetFilter, setPlanetFilter] = useParam<string>('ep', 'all');

  const allEvents = useMemo(() => {
    const start = calendarToJd(year, 1, 1, 0, 0, 0);
    const end = calendarToJd(year, 12, 31, 23, 59, 59);
    return findOrreryEvents(start, end, 'vsop87');
  }, [year]);

  const filtered = useMemo(() => {
    return allEvents.filter((ev) => {
      if (filter === 'eclipse' && ev.category === 'planet') return false;
      if (filter === 'opposition' && (ev.category !== 'planet' || ev.kind !== 'opposition')) return false;
      if (filter === 'conjunction' && (ev.category !== 'planet' || ev.kind === 'opposition')) return false;
      if (planetFilter !== 'all') {
        if (ev.category !== 'planet' || ev.planet !== planetFilter) return false;
      }
      return true;
    });
  }, [allEvents, filter, planetFilter]);

  const counts = useMemo(() => {
    let solar = 0, lunar = 0, opp = 0, conj = 0;
    for (const e of allEvents) {
      if (e.category === 'solar_eclipse') solar++;
      else if (e.category === 'lunar_eclipse') lunar++;
      else if (e.kind === 'opposition') opp++;
      else conj++;
    }
    return { solar, lunar, opp, conj };
  }, [allEvents]);

  const renderEventCard = (ev: OrreryEvent, idx: number) => {
    const f = formatJdInScale(ev.jdUt, scale, tz, scale === 'TT');
    if (ev.category === 'solar_eclipse') {
      return (
        <article key={`se-${idx}`} className="event-card solar_eclipse">
          <div className="event-card-head">
            <span className="event-card-title">☀ {tx(SOLAR_KIND[ev.kind])}</span>
            <span className="chip">{ev.central ? tx({ vi: 'Trung tâm', en: 'Central' }) : tx({ vi: 'Không trung tâm', en: 'Non-central' })}</span>
          </div>
          <div className="event-card-time">
            {f.dateTimeStr} <span className="orrery-scale-badge">{f.scaleLabel}</span>
          </div>
          <div className="event-card-meta">
            <span>γ = {fix(ev.gamma, 3, lang)}</span>
            {student && <span>JD {fix(scale === 'TT' ? f.jdTt : f.jdUt, 3, lang)}</span>}
            <span>{tx({ vi: 'Vùng nhìn thấy địa phương: TODO (chưa có Besselian)', en: 'Local visibility path: TODO (no Besselian yet)' })}</span>
          </div>
          <div className="event-card-actions">
            <button className="btn small" onClick={() => onJumpToEvent('system', ev.jdUt, 'earth')}>
              {tx({ vi: 'Xem bóng 3D', en: 'View shadow in 3D' })}
            </button>
            <button className="btn small" onClick={() => onJumpToEvent('moon', ev.jdUt)}>
              {tx({ vi: 'Xem pha Mặt Trăng', en: 'View Moon' })}
            </button>
          </div>
        </article>
      );
    }

    if (ev.category === 'lunar_eclipse') {
      return (
        <article key={`le-${idx}`} className="event-card lunar_eclipse">
          <div className="event-card-head">
            <span className="event-card-title">🌕 {tx(LUNAR_KIND[ev.kind])}</span>
            <span className="chip">γ = {fix(ev.gamma, 3, lang)}</span>
          </div>
          <div className="event-card-time">
            {f.dateTimeStr} <span className="orrery-scale-badge">{f.scaleLabel}</span>
          </div>
          <div className="event-card-meta">
            <span>{tx({ vi: 'Độ che umbra (hình học)', en: 'Umbral mag. (geom.)' })}: {fix(ev.umbralMagnitude, 2, lang)}</span>
            <span>{tx({ vi: 'Nửa tối', en: 'Penumbral' })}: {fix(ev.penumbralMagnitude, 2, lang)}</span>
            {student && <span>JD {fix(scale === 'TT' ? f.jdTt : f.jdUt, 3, lang)}</span>}
          </div>
          <div className="event-card-actions">
            <button className="btn small" onClick={() => onJumpToEvent('system', ev.jdUt, 'moon')}>
              {tx({ vi: 'Xem bóng 3D', en: 'View shadow in 3D' })}
            </button>
            <button className="btn small" onClick={() => onJumpToEvent('moon', ev.jdUt)}>
              {tx({ vi: 'Xem Mặt Trăng', en: 'View Moon' })}
            </button>
          </div>
        </article>
      );
    }

    const planetName = tx(NAMES[ev.planet]);
    const lightSec = (ev.distanceEarthAu * AU) / C;
    return (
      <article key={`pl-${idx}`} className="event-card planet">
        <div className="event-card-head">
          <span className="event-card-title">{planetName} · {tx(PLANET_KIND[ev.kind])}</span>
          <span className="chip">{fix(ev.distanceEarthAu, 3, lang)} au</span>
        </div>
        <div className="event-card-time">
          {f.dateTimeStr} <span className="orrery-scale-badge">{f.scaleLabel}</span>
        </div>
        <div className="event-card-meta">
          <span>{tx({ vi: 'Ánh sáng 1 chiều', en: '1-way light' })}: {fmtDuration(lightSec, lang)}</span>
          <span>{tx({ vi: 'Ly giác', en: 'Elong.' })} {fix(ev.elongationDeg, 1, lang)}°</span>
          {student && <span>β = {fix(ev.latDeg, 2, lang)}°</span>}
        </div>
        <div className="event-card-actions">
          <button className="btn small" onClick={() => onJumpToEvent('system', ev.jdUt, ev.planet)}>
            {tx({ vi: 'Xem 3D', en: 'View in 3D' })}
          </button>
          <button className="btn small" onClick={() => onJumpToEvent('light', ev.jdUt)}>
            {tx({ vi: 'Thời gian ánh sáng', en: 'Light time' })}
          </button>
        </div>
      </article>
    );
  };

  return (
    <>
      {renderLayout({
        headTitle: tx({ vi: `Lịch sự kiện thiên văn năm ${year}`, en: `Astronomical Event Calendar · ${year}` }),
        headSubtitle: tx({
          vi: 'Tính trực tiếp từ VSOP87 & Meeus ch. 47/49 trong @usac/sim-core · bấm bất kỳ sự kiện nào để nhảy tới khung nhìn 3D',
          en: 'Computed directly from VSOP87 & Meeus ch. 47/49 in @usac/sim-core · jump to any event in 3D',
        }),
        caption: (
          <>
            <span className="k">{year}</span> · {counts.solar} {tx({ vi: 'nhật thực', en: 'solar eclipses' })} · {counts.lunar} {tx({ vi: 'nguyệt thực', en: 'lunar eclipses' })} · {counts.opp} {tx({ vi: 'xung đối', en: 'oppositions' })} · {counts.conj} {tx({ vi: 'giao hội', en: 'conjunctions' })}
          </>
        ),
        stage: (
          <div className="events-stage">
            <div className="events-toolbar">
              <button className="btn small" onClick={() => setYear(Math.max(1850, year - 1))} aria-label={tx({ vi: 'Năm trước', en: 'Previous year' })}>
                ◀ {year - 1}
              </button>
              <strong className="mono" style={{ fontSize: 16, padding: '0 6px' }}>{year}</strong>
              <button className="btn small" onClick={() => setYear(Math.min(2150, year + 1))} aria-label={tx({ vi: 'Năm sau', en: 'Next year' })}>
                {year + 1} ▶
              </button>
              <Segmented<EventFilter>
                small
                ariaLabel={tx({ vi: 'Lọc sự kiện', en: 'Filter events' })}
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: tx({ vi: 'Tất cả', en: 'All' }) },
                  { value: 'eclipse', label: tx({ vi: 'Nhật/Nguyệt thực', en: 'Eclipses' }) },
                  { value: 'opposition', label: tx({ vi: 'Xung đối', en: 'Oppositions' }) },
                  { value: 'conjunction', label: tx({ vi: 'Giao hội', en: 'Conjunctions' }) },
                ]}
              />
            </div>

            {filtered.length === 0 ? (
              <div className="hint-box">{tx({ vi: 'Không có sự kiện nào khớp bộ lọc trong năm này.', en: 'No events match this filter in the selected year.' })}</div>
            ) : (
              <div className="events-list">{filtered.map(renderEventCard)}</div>
            )}

            <div className="hint-box">
              {tx({
                vi: 'Lưu ý khoa học: nhật thực dùng mô hình Trái Đất cầu (chưa tính phần tử Besselian / bản đồ vùng nhìn thấy địa phương — TODO: cần xác minh); nguyệt thực dùng nón bóng hình học thuần tuý (chưa cộng mở rộng khí quyển Danjon +2% — TODO: cần xác minh).',
                en: 'Scientific note: solar eclipses use a spherical Earth (Besselian elements and local ground visibility paths are TODO: needs verification); lunar eclipses use pure geometric shadow cones without Danjon’s +2% atmospheric enlargement (TODO: needs verification).',
              })}
            </div>
          </div>
        ),
        timeline: null,
        panel: (
          <div className="orrery-panel-card">
            <Section title={tx({ vi: 'Bộ lọc & Năm', en: 'Year & Filters' })} dot="var(--grpE)">
              <Field label={tx({ vi: 'Chọn năm (1850–2150)', en: 'Select year (1850–2150)' })}>
                <div className="row">
                  <input
                    className="text-input"
                    type="number"
                    min={1850}
                    max={2150}
                    value={year}
                    style={{ maxWidth: 120 }}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n) && n >= 1850 && n <= 2150) setYear(Math.round(n));
                    }}
                  />
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <button key={y} className={`btn small${year === y ? ' active' : ''}`} onClick={() => setYear(y)}>{y}</button>
                  ))}
                </div>
              </Field>
              <Select
                label={tx({ vi: 'Hành tinh', en: 'Planet' })}
                value={planetFilter}
                onChange={setPlanetFilter}
                options={[
                  { value: 'all', label: tx({ vi: 'Tất cả hành tinh & thực', en: 'All planets & eclipses' }) },
                  ...(['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as PlanetId[]).map((p) => ({
                    value: p,
                    label: tx(NAMES[p]),
                  })),
                ]}
              />
            </Section>
            <Section title={t('secTime')} dot="var(--accent)">
              <TimePickerControls
                jdUt={jdUt}
                scale={scale}
                tzOffsetHours={tz}
                onScaleChange={onScaleChange}
                onTzChange={onTzChange}
                onSelectJdUt={onCommitJdUt}
              />
            </Section>
            <Section title={tx({ vi: 'Tổng hợp năm', en: 'Year summary' })}>
              <Readouts>
                <Readout k={tx({ vi: 'Nhật thực', en: 'Solar eclipses' })} v={counts.solar} />
                <Readout k={tx({ vi: 'Nguyệt thực', en: 'Lunar eclipses' })} v={counts.lunar} />
                <Readout k={tx({ vi: 'Xung đối', en: 'Oppositions' })} v={counts.opp} />
                <Readout k={tx({ vi: 'Giao hội Mặt Trời', en: 'Conjunctions' })} v={counts.conj} />
              </Readouts>
            </Section>
          </div>
        ),
      })}
    </>
  );
}
