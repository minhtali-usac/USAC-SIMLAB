/** Table "this model vs published figures" (sim-core/validation/missionBenchmarks.ts); each row can be loaded in the planner. */
import { useMemo } from 'react';
import { MISSION_BENCHMARKS, MISSION_BENCHMARK_URL, benchmarkConfig, computeBenchmark, type BenchmarkQuantity } from '@usac/sim-core';
import { Section, fix, useT, type L } from '@usac/ui-kit';
import type { MissionUrlState } from '../../urlState';

const LABEL: Record<string, L> = {
  hohmann: { vi: 'Hohmann lý tưởng, so với cơ hội 2026', en: 'Ideal Hohmann, against the 2026 opportunity' },
  '2026-I': { vi: 'Trái Đất → Sao Hoả 2026, loại I', en: 'Earth → Mars 2026, type I' },
  '2026-II': { vi: 'Trái Đất → Sao Hoả 2026, loại II', en: 'Earth → Mars 2026, type II' },
  '2028-II': { vi: 'Trái Đất → Sao Hoả 2028, loại II', en: 'Earth → Mars 2028, type II' },
  MRO: { vi: 'Mars Reconnaissance Orbiter 2005', en: 'Mars Reconnaissance Orbiter 2005' },
};
const QUANTITY: Record<BenchmarkQuantity, { label: L; unit: string; digits: number }> = {
  c3: { label: { vi: 'C₃ lúc đi', en: 'Departure C₃' }, unit: 'km²/s²', digits: 2 },
  vInfArr: { label: { vi: 'v∞ lúc tới', en: 'Arrival v∞' }, unit: 'km/s', digits: 3 },
  dvCapture: { label: { vi: 'Δv bắt giữ', en: 'Capture Δv' }, unit: 'km/s', digits: 2 },
  capturePeriodH: { label: { vi: 'Chu kỳ quỹ đạo đầu', en: 'First orbit period' }, unit: 'h', digits: 1 },
};

export function PublishedComparison({ onLoad }: { onLoad: (patch: Partial<MissionUrlState>) => void }) {
  const { tx, lang } = useT();
  const diff = (x: number) => (Math.abs(x) < 5e-4 ? `< ${fix(0.1, 1, lang)}%` : `${x > 0 ? '+' : '−'}${fix(Math.abs(x) * 100, 1, lang)}%`);
  const rows = useMemo(() => MISSION_BENCHMARKS.map((b) => ({ b, model: computeBenchmark(b) })), []);
  return (
    <Section title={tx({ vi: 'So với số đã công bố', en: 'Against published figures' })} open>
      <table className="benchmark-table">
        <thead>
          <tr>
            <th scope="col">{tx({ vi: 'Đại lượng', en: 'Quantity' })}</th>
            <th scope="col">{tx({ vi: 'Công bố', en: 'Published' })}</th>
            <th scope="col">{tx({ vi: 'Mô hình', en: 'Model' })}</th>
            <th scope="col">{tx({ vi: 'Lệch', en: 'Diff.' })}</th>
          </tr>
        </thead>
        {rows.map(({ b, model }) => (
          <tbody key={b.id}>
            <tr>
              <th scope="rowgroup" colSpan={4}>
                {tx(LABEL[b.id])}
                <small>{b.launch} → {b.arrival} · <a href={MISSION_BENCHMARK_URL[b.source]} target="_blank" rel="noreferrer">{tx({ vi: 'nguồn', en: 'source' })}</a></small>
                <button
                  className="btn small"
                  onClick={() => {
                    const c = benchmarkConfig(b);
                    onLoad({
                      from: c.from, to: c.to, transferMode: c.transferMode, launchIso: b.launch, tofDays: Math.round(c.tofDays),
                      depAltKm: c.depAltKm, tcmDvMs: 0, captureMode: c.captureMode, arrAltKm: c.arrAltKm, arrEcc: c.arrEcc,
                    });
                  }}
                >
                  {tx({ vi: 'Nạp', en: 'Load' })}
                </button>
              </th>
            </tr>
            {(Object.keys(b.published) as BenchmarkQuantity[]).map((q) => {
              const ref = b.published[q]!, m = model[q], { label, unit, digits } = QUANTITY[q];
              return (
                <tr key={q}>
                  <td>{tx(label)} <small>{unit}</small></td>
                  <td>{b.approximate ? '≈ ' : ''}{fix(ref, digits, lang)}</td>
                  <td>{fix(m, digits, lang)}</td>
                  <td>{diff(m / ref - 1)}</td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      <div className="field-hint">
        {tx({
          vi: 'Hohmann lý tưởng coi quỹ đạo là tròn và cùng mặt phẳng nên thấp hơn số thật vài phần trăm; các nhóm còn lại dùng vị trí thật của hành tinh. Số của MRO là giá trị làm tròn in trước khi tàu tới nơi.',
          en: 'The ideal Hohmann transfer assumes circular, coplanar orbits, so it falls a few per cent short of the real figures; the other groups use real planet positions. The MRO figures are rounded values printed before arrival.',
        })}
      </div>
    </Section>
  );
}
