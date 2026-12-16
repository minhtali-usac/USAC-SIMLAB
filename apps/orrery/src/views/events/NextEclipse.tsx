/**
 * "Next eclipse here": local circumstances from sim-core (celestial/localEclipse.ts) for a place, or for the whole of
 * Viet Nam through a set of provincial cities. Everything that defines the answer is in the URL (eobs, enext, date).
 */
import { useMemo, useState } from 'react';
import {
  formatJdInScale, nextLocalLunarEclipse, nextLocalSolarEclipse, type LocalInstant,
} from '@usac/sim-core';
import { Segmented, Select, fix, setParams, useParam, useT, type L } from '@usac/ui-kit';
import { LOCATIONS, VIETNAM_SITES, type Location } from '../../lib/astroTime';
import { epochParamsForJd } from '../../urlState';
import type { TimeScale } from '@usac/sim-core';

export type NextKind = 'total' | 'solar' | 'lunar';
export const ALL_VIETNAM = 'vietnam';

/** Places offered: all of Viet Nam, its cities, then the international sites of the Moon view. */
export const PLACES: Location[] = [...VIETNAM_SITES, ...LOCATIONS.filter((l) => !VIETNAM_SITES.some((v) => v.id === l.id))];

/** Sites behind a place id; an unknown id falls back to all of Viet Nam. */
export function sitesFor(id: string): Location[] {
  const one = PLACES.find((p) => p.id === id);
  return one ? [one] : VIETNAM_SITES;
}

export const LOCAL_KIND: Record<string, L> = {
  total: { vi: 'toàn phần', en: 'total' },
  annular: { vi: 'hình khuyên', en: 'annular' },
  partial: { vi: 'một phần', en: 'partial' },
};

export function usePlace() {
  const [place, setPlace] = useParam<string>('eobs', ALL_VIETNAM);
  return { place, setPlace, sites: useMemo(() => sitesFor(place), [place]) };
}

const duration = (days: number): L => {
  const s = Math.round(days * 86_400), m = Math.floor(s / 60), r = s % 60;
  return { vi: `${m} phút ${r} giây`, en: `${m} min ${r} s` };
};

export function NextEclipse({ jdUt, scale, tz, onShow3d, onShowMoon }: {
  jdUt: number; scale: TimeScale; tz: number; onShow3d: (jd: number) => void; onShowMoon: (jd: number) => void;
}) {
  const { tx, lang } = useT();
  const { place, setPlace, sites } = usePlace();
  const [kind, setKind] = useParam<NextKind>('enext', 'solar');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    if (kind === 'lunar') {
      const site = sites.find((s) => s.id === 'hanoi') ?? sites[0];
      const h = nextLocalLunarEclipse(jdUt, site);
      return h && { type: 'lunar' as const, site, ...h };
    }
    const h = nextLocalSolarEclipse(jdUt, sites, { totalOnly: kind === 'total', maxYears: 125 });
    return h && { type: 'solar' as const, site: sites[h.observerIndex], event: h.event, local: h.local };
  }, [jdUt, sites, kind]);

  const share = async () => {
    // Pin the search start so the link gives the same eclipse whenever it is opened.
    setParams({ view: 'events', eobs: place, enext: kind, ...epochParamsForJd(jdUt, scale, tz) });
    try { await navigator.clipboard.writeText(window.location.href); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const siteTz = result?.site.tz ?? 7;
  const local = (jd: number) => formatJdInScale(jd, 'LOCAL', siteTz, true);
  const tzLabel = `UTC${siteTz < 0 ? '−' : '+'}${Math.abs(siteTz)}`;
  const row = (label: L, c: LocalInstant | null) => c && (
    <tr key={label.en}>
      <th scope="row">{tx(label)}</th>
      <td>{local(c.jdUt).timeStr}</td>
      <td>{c.altDeg < -0.8 ? tx({ vi: 'dưới chân trời', en: 'below horizon' }) : `${fix(c.altDeg, 0, lang)}°`}</td>
    </tr>
  );

  return (
    <section className="next-eclipse" aria-label={tx({ vi: 'Thiên thực kế tiếp tại nơi quan sát', en: 'Next eclipse at the chosen place' })}>
      <div className="next-eclipse-controls">
        <Select
          label={tx({ vi: 'Nơi quan sát', en: 'Place' })}
          value={PLACES.some((p) => p.id === place) ? place : ALL_VIETNAM}
          onChange={setPlace}
          options={[
            { value: ALL_VIETNAM, label: tx({ vi: 'Bất kỳ đâu ở Việt Nam', en: 'Anywhere in Viet Nam' }) },
            ...PLACES.map((p) => ({ value: p.id, label: tx(p.name) })),
          ]}
        />
        <Segmented<NextKind>
          small
          ariaLabel={tx({ vi: 'Loại thiên thực', en: 'Eclipse type' })}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'solar', label: tx({ vi: 'Nhật thực kế tiếp', en: 'Next solar' }) },
            { value: 'total', label: tx({ vi: 'Nhật thực toàn phần kế tiếp', en: 'Next total solar' }) },
            { value: 'lunar', label: tx({ vi: 'Nguyệt thực kế tiếp', en: 'Next lunar' }) },
          ]}
        />
      </div>
      {!result ? (
        <p className="hint-box">{tx({ vi: 'Không có trong 125 năm tới (30 năm với nguyệt thực).', en: 'None in the next 125 years (30 for lunar eclipses).' })}</p>
      ) : (
        <div className="next-eclipse-body" aria-live="polite">
          <div>
            <div className="next-eclipse-date">{local(result.type === 'solar' ? result.local.visibleMax!.jdUt : result.local.max.jdUt).dateStr}</div>
            <div className="next-eclipse-where">
              {tx(result.site.name)} ·{' '}
              {result.type === 'solar' ? (
                <>
                  {tx({ vi: 'nhật thực', en: '' })} <strong>{tx(LOCAL_KIND[result.local.visibleMax!.kind])}</strong> {tx({ vi: '', en: 'solar eclipse' })} ·{' '}
                  {tx({ vi: 'che', en: 'covers' })} {fix(result.local.visibleMax!.obscuration * 100, result.local.visibleMax!.obscuration < 0.1 ? 1 : 0, lang)}%{' '}
                  {tx({ vi: 'diện tích đĩa Mặt Trời', en: 'of the Sun’s area' })}
                </>
              ) : (
                <strong>{tx(result.event.kind === 'total' ? { vi: 'nguyệt thực toàn phần', en: 'total lunar eclipse' } : { vi: 'nguyệt thực một phần', en: 'partial lunar eclipse' })}</strong>
              )}
            </div>
            {result.type === 'solar' && result.local.c2 && result.local.c3 && (
              <div className="next-eclipse-where">
                {result.local.kind === 'total' ? tx({ vi: 'Pha toàn phần kéo dài', en: 'Totality lasts' }) : tx({ vi: 'Pha hình khuyên kéo dài', en: 'Annularity lasts' })}{' '}
                <strong>{tx(duration(result.local.c3.jdUt - result.local.c2.jdUt))}</strong>
              </div>
            )}
            {result.type === 'solar' && result.local.cutByHorizon && (
              <div className="next-eclipse-where">{tx({ vi: 'Mặt Trời mọc hoặc lặn giữa chừng.', en: 'The Sun rises or sets during the eclipse.' })}</div>
            )}
            {place === ALL_VIETNAM && result.type === 'solar' && (
              <p className="field-hint">{tx({ vi: `Nơi che nhiều nhất trong ${VIETNAM_SITES.length} thành phố được tính.`, en: `Largest coverage among the ${VIETNAM_SITES.length} cities computed.` })}</p>
            )}
            {place === ALL_VIETNAM && result.type === 'lunar' && (
              <p className="field-hint">{tx({ vi: 'Nguyệt thực diễn ra cùng lúc ở mọi nơi; độ cao Mặt Trăng tính cho Hà Nội.', en: 'A lunar eclipse happens at the same instant everywhere; Moon altitudes are for Hanoi.' })}</p>
            )}
          </div>
          <table className="next-eclipse-table">
            <thead><tr><th scope="col">{tx({ vi: 'Pha', en: 'Phase' })}</th><th scope="col">{tx({ vi: 'Giờ địa phương', en: 'Local time' })} ({tzLabel})</th><th scope="col">{tx({ vi: 'Độ cao', en: 'Altitude' })}</th></tr></thead>
            <tbody>
              {result.type === 'solar' ? (
                <>
                  {row({ vi: 'Bắt đầu', en: 'Begins' }, result.local.c1)}
                  {row({ vi: 'Bắt đầu toàn phần', en: 'Totality begins' }, result.local.c2)}
                  {row({ vi: 'Cực đại', en: 'Maximum' }, result.local.max)}
                  {row({ vi: 'Kết thúc toàn phần', en: 'Totality ends' }, result.local.c3)}
                  {row({ vi: 'Kết thúc', en: 'Ends' }, result.local.c4)}
                </>
              ) : (
                <>
                  {row({ vi: 'Vào bóng tối', en: 'Umbra begins' }, result.local.u1)}
                  {row({ vi: 'Bắt đầu toàn phần', en: 'Totality begins' }, result.local.u2)}
                  {row({ vi: 'Cực đại', en: 'Maximum' }, result.local.max)}
                  {row({ vi: 'Kết thúc toàn phần', en: 'Totality ends' }, result.local.u3)}
                  {row({ vi: 'Ra khỏi bóng tối', en: 'Umbra ends' }, result.local.u4)}
                </>
              )}
            </tbody>
          </table>
        </div>
      )}
      {result && (
        <div className="event-card-actions">
          <button className="btn small primary" onClick={share}>{copied ? tx({ vi: 'Đã chép liên kết', en: 'Link copied' }) : tx({ vi: 'Chép liên kết', en: 'Copy link' })}</button>
          <button className="btn small" onClick={() => onShow3d(result.type === 'solar' ? result.local.max.jdUt : result.event.jdUt)}>{tx({ vi: 'Xem bóng 3D', en: 'View shadow in 3D' })}</button>
          <button className="btn small" onClick={() => onShowMoon(result.local.max.jdUt)}>{tx({ vi: 'Xem Mặt Trăng', en: 'View Moon' })}</button>
        </div>
      )}
      <p className="field-hint">
        {tx({
          vi: 'Tính từ thời điểm đang chọn. Sai số kiểm chứng với bảng của NASA: biên dải toàn phần khoảng 5 km, giờ dưới 1 phút. Sau năm 2050, độ quay chậm dần của Trái Đất (ΔT) chỉ là dự báo nên dải toàn phần có thể dịch vài chục km. Chỉ nhìn Mặt Trời qua kính lọc chuyên dụng.',
          en: 'Searched from the selected time. Checked against NASA tables: totality limits to about 5 km, times under 1 minute. After 2050 the slowing of the Earth’s rotation (ΔT) is only a forecast, so the path may shift by tens of km. Look at the Sun only through a certified solar filter.',
        })}
      </p>
    </section>
  );
}
