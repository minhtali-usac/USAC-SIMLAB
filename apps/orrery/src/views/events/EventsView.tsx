/**
 * Orrery · Astronomical Event Calendar view: solar/lunar eclipses, planetary oppositions & conjunctions
 * computed directly by @usac/sim-core (VSOP87 + Meeus ch. 47/49 + spherical shadow cones).
 */
import { useMemo, type ReactNode } from 'react';
import {
  AU, C, calendarToJd, findOrreryEvents, formatJdInScale, jdToCalendar, localLunarEclipse, localSolarEclipse,
  type OrreryEvent, type PlanetId, type TimeScale,
} from '@usac/sim-core';
import { Field, Readout, Readouts, Section, Segmented, Select, fix, useLevelAtLeast, useParam, useT, type L } from '@usac/ui-kit';
import { TimePickerControls } from '../../components/TimeBar';
import { NAMES, type BodyId } from '../solar/look';
import { fmtDuration } from '../light/LightView';
import type { OrreryView } from '../../orreryMeta';
import { LOCAL_KIND, NextEclipse, usePlace } from './NextEclipse';

type EventFilter = 'all' | 'eclipse' | 'opposition' | 'conjunction' | 'elongation' | 'pair';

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
  greatest_elongation_east: { vi: 'Ly giác cực đại đông (nhìn buổi tối)', en: 'Greatest elongation east (evening)' },
  greatest_elongation_west: { vi: 'Ly giác cực đại tây (nhìn buổi sáng)', en: 'Greatest elongation west (morning)' },
};

const groupOf = (ev: OrreryEvent): Exclude<EventFilter, 'all'> =>
  ev.category === 'pair' ? 'pair'
    : ev.category !== 'planet' ? 'eclipse'
      : ev.kind === 'opposition' ? 'opposition'
        : ev.kind.startsWith('greatest') ? 'elongation' : 'conjunction';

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

  const { sites } = usePlace();

  const allEvents = useMemo(() => {
    const start = calendarToJd(year, 1, 1, 0, 0, 0);
    const end = calendarToJd(year, 12, 31, 23, 59, 59);
    return findOrreryEvents(start, end, 'vsop87');
  }, [year]);

  const filtered = useMemo(() => {
    return allEvents.filter((ev) => {
      const group = groupOf(ev);
      if (filter !== 'all' && group !== filter) return false;
      if (planetFilter !== 'all') {
        if (ev.category === 'planet') return ev.planet === planetFilter;
        return ev.category === 'pair' && (ev.planets as string[]).includes(planetFilter);
      }
      return true;
    });
  }, [allEvents, filter, planetFilter]);

  const counts = useMemo(() => {
    const n = { solar: 0, lunar: 0, opposition: 0, conjunction: 0, elongation: 0, pair: 0 };
    for (const e of allEvents) {
      const g = groupOf(e);
      if (g === 'eclipse') n[e.category === 'solar_eclipse' ? 'solar' : 'lunar']++;
      else n[g]++;
    }
    return n;
  }, [allEvents]);

  /** One line on what the chosen place sees of an eclipse. */
  const visibility = (ev: Extract<OrreryEvent, { category: 'solar_eclipse' | 'lunar_eclipse' }>): string => {
    if (ev.category === 'lunar_eclipse') {
      const site = sites.find((x) => x.id === 'hanoi') ?? sites[0];
      const l = localLunarEclipse(ev, site);
      return `${tx(site.name)}: ${tx(l.fullyVisible ? { vi: 'thấy trọn vẹn', en: 'fully visible' } : l.visible ? { vi: 'thấy một phần thời gian', en: 'visible for part of the time' } : { vi: 'không thấy', en: 'not visible' })}`;
    }
    let best: { name: string; kind: string; obs: number; mag: number } | null = null;
    for (const s of sites) {
      const v = localSolarEclipse(ev.jdUt, s)?.visibleMax;
      if (v && (!best || v.magnitude > best.mag)) best = { name: tx(s.name), kind: tx(LOCAL_KIND[v.kind]), obs: v.obscuration, mag: v.magnitude };
    }
    if (!best) return `${sites.length > 1 ? tx({ vi: 'Việt Nam', en: 'Viet Nam' }) : tx(sites[0].name)}: ${tx({ vi: 'không thấy', en: 'not visible' })}`;
    return `${best.name}: ${best.kind}, ${tx({ vi: 'che', en: 'covers' })} ${fix(best.obs * 100, best.obs < 0.1 ? 1 : 0, lang)}%`;
  };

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
            <span>{visibility(ev)}</span>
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
            <span>{visibility(ev)}</span>
            <span>{tx({ vi: 'Độ lớn bóng tối', en: 'Umbral mag.' })}: {fix(ev.umbralMagnitude, 2, lang)}</span>
            <span>{tx({ vi: 'Độ lớn nửa tối', en: 'Penumbral mag.' })}: {fix(ev.penumbralMagnitude, 2, lang)}</span>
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

    if (ev.category === 'pair') {
      return (
        <article key={`pp-${idx}`} className="event-card planet">
          <div className="event-card-head">
            <span className="event-card-title">{tx(NAMES[ev.planets[0]])} – {tx(NAMES[ev.planets[1]])}</span>
            <span className="chip">{fix(ev.separationDeg, 2, lang)}°</span>
          </div>
          <div className="event-card-time">{f.dateTimeStr} <span className="orrery-scale-badge">{f.scaleLabel}</span></div>
          <div className="event-card-meta">
            <span>{tx({ vi: 'Hai hành tinh giao hội', en: 'Planet conjunction' })}</span>
            <span>{tx({ vi: 'Cách Mặt Trời', en: 'From the Sun' })} {fix(ev.elongationDeg, 0, lang)}°</span>
          </div>
          <div className="event-card-actions">
            <button className="btn small" onClick={() => onJumpToEvent('system', ev.jdUt, ev.planets[1])}>{tx({ vi: 'Xem 3D', en: 'View in 3D' })}</button>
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
            <span className="k">{year}</span> · {counts.solar} {tx({ vi: 'nhật thực', en: 'solar eclipses' })} · {counts.lunar} {tx({ vi: 'nguyệt thực', en: 'lunar eclipses' })} · {counts.opposition} {tx({ vi: 'xung đối', en: 'oppositions' })} · {counts.conjunction} {tx({ vi: 'giao hội', en: 'conjunctions' })} · {counts.elongation} {tx({ vi: 'ly giác cực đại', en: 'greatest elongations' })} · {counts.pair} {tx({ vi: 'cặp hành tinh gần nhau', en: 'planet pairs' })}
          </>
        ),
        stage: (
          <div className="events-stage">
            <NextEclipse
              jdUt={jdUt}
              scale={scale}
              tz={tz}
              onShow3d={(jd) => onJumpToEvent('system', jd, 'earth')}
              onShowMoon={(jd) => onJumpToEvent('moon', jd)}
            />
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
                  { value: 'conjunction', label: tx({ vi: 'Giao hội Mặt Trời', en: 'Solar conjunctions' }) },
                  { value: 'elongation', label: tx({ vi: 'Ly giác cực đại', en: 'Elongations' }) },
                  { value: 'pair', label: tx({ vi: 'Hành tinh gần nhau', en: 'Planet pairs' }) },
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
                vi: 'Giờ và độ lớn khớp danh mục của NASA trong 30 giây và 0,004 (các kỳ 2024–2028). Loại nhật thực trên thẻ là loại nơi quan sát thuận lợi nhất trên Trái Đất thấy; dòng bên dưới là điều nơi bạn chọn thấy. Nguyệt thực dùng bóng mở rộng theo Danjon.',
                en: 'Times and magnitudes agree with the NASA catalogues to 30 seconds and 0.004 (2024–2028 events). The type on a solar card is what the best place on Earth sees; the line below it is what your chosen place sees. Lunar eclipses use Danjon’s enlarged shadow.',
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
                <Readout k={tx({ vi: 'Xung đối', en: 'Oppositions' })} v={counts.opposition} />
                <Readout k={tx({ vi: 'Giao hội Mặt Trời', en: 'Conjunctions' })} v={counts.conjunction} />
                <Readout k={tx({ vi: 'Ly giác cực đại', en: 'Elongations' })} v={counts.elongation} />
                <Readout k={tx({ vi: 'Hành tinh gần nhau (≤ 3°)', en: 'Planet pairs (≤ 3°)' })} v={counts.pair} />
              </Readouts>
            </Section>
          </div>
        ),
      })}
    </>
  );
}
