import type { ReactNode } from 'react';
import { formatJdInScale, parseDateTimeInScale, formatTzOffset, type TimeScale } from '@usac/sim-core';
import { Field, Icon, Readout, Readouts, Segmented, Select, Slider, fix, plainMath, useLevelAtLeast, useT } from '@usac/ui-kit';

export interface SpeedOption {
  value: number;
  label: string;
}

interface TimeBarProps {
  playing: boolean;
  onToggle: () => void;
  onStep?: (dir: 1 | -1) => void;
  speed?: number;
  speeds?: SpeedOption[];
  onSpeed?: (v: number) => void;
  speedBadge?: string | null;
  jdUt: number;
  scale: TimeScale;
  tzOffsetHours: number;
  customReadout?: ReactNode;
  children?: ReactNode;
}

/** Orrery time-control bar with explicit time-scale tag and active fast-forward speed badge. */
export function TimeBar({
  playing,
  onToggle,
  onStep,
  speed,
  speeds,
  onSpeed,
  speedBadge,
  jdUt,
  scale,
  tzOffsetHours,
  customReadout,
  children,
}: TimeBarProps) {
  const { t, lang } = useT();
  const formatted = formatJdInScale(jdUt, scale, tzOffsetHours, scale === 'TT');
  return (
    <div className="orrery-timeline">
      {onStep && (
        <button className="icon-btn" onClick={() => onStep(-1)} aria-label={t('stepBack')} title={t('stepBack')}>
          <Icon name="stepB" />
        </button>
      )}
      <button
        className="icon-btn primary play-btn"
        onClick={onToggle}
        aria-label={playing ? t('pause') : t('play')}
        title={`${playing ? t('pause') : t('play')} (Space)`}
      >
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      {onStep && (
        <button className="icon-btn" onClick={() => onStep(1)} aria-label={t('stepFwd')} title={t('stepFwd')}>
          <Icon name="stepF" />
        </button>
      )}
      {speeds && onSpeed && speed !== undefined && (
        <select
          className="select"
          style={{ width: 'auto', minWidth: 118 }}
          value={speed}
          onChange={(e) => onSpeed(Number(e.target.value))}
          aria-label={t('speed')}
        >
          {speeds.map((s) => (
            <option key={s.value} value={s.value}>{plainMath(s.label)}</option>
          ))}
        </select>
      )}
      {customReadout ?? (
        <div className="orrery-time-readout" aria-live="off">
          <span>{formatted.dateTimeStr}</span>
          <span className="orrery-scale-badge" title={scale === 'TT' ? `ΔT = ${fix(formatted.deltaTSeconds, 1, lang)} s` : formatted.scaleLabel}>
            {formatted.scaleLabel}
          </span>
          {speedBadge && <span className="orrery-speed-badge">{speedBadge}</span>}
          <span className="orrery-jd-tag">JD {fix(scale === 'TT' ? formatted.jdTt : formatted.jdUt, 3, lang)}</span>
        </div>
      )}
      <div className="orrery-timeline-right">{children}</div>
    </div>
  );
}

const TZ_OFFSETS = [-11, -8, -5, -4, -3, 0, 1, 2, 3, 5.5, 7, 8, 9, 10, 12];

interface TimePickerControlsProps {
  jdUt: number;
  scale: TimeScale;
  tzOffsetHours: number;
  onScaleChange: (s: TimeScale) => void;
  onTzChange?: (tz: number) => void;
  onSelectJdUt: (jdUt: number) => void;
  showTzPicker?: boolean;
}

/** Shared UTC / TT / Local time-scale picker & date/hour controls (conversions via @usac/sim-core). */
export function TimePickerControls({
  jdUt,
  scale,
  tzOffsetHours,
  onScaleChange,
  onTzChange,
  onSelectJdUt,
  showTzPicker = true,
}: TimePickerControlsProps) {
  const { t, tx, lang } = useT();
  const student = useLevelAtLeast('student');
  const f = formatJdInScale(jdUt, scale, tzOffsetHours, scale === 'TT');
  const tzOptions = (TZ_OFFSETS.includes(tzOffsetHours) ? TZ_OFFSETS : [...TZ_OFFSETS, tzOffsetHours].sort((a, b) => a - b))
    .map((o) => ({ value: String(o), label: formatTzOffset(o) }));

  return (
    <>
      <Field label={tx({ vi: 'Thang thời gian', en: 'Time scale' })}>
        <Segmented<TimeScale>
          small
          ariaLabel={tx({ vi: 'Thang thời gian', en: 'Time scale' })}
          value={scale}
          onChange={onScaleChange}
          options={[
            { value: 'UTC', label: 'UTC' },
            { value: 'TT', label: 'TT' },
            { value: 'LOCAL', label: tx({ vi: `Địa phương (${formatTzOffset(tzOffsetHours)})`, en: `Local (${formatTzOffset(tzOffsetHours)})` }) },
          ]}
        />
      </Field>
      {scale === 'LOCAL' && showTzPicker && onTzChange && (
        <Select
          label={t('timezone')}
          value={String(tzOffsetHours)}
          onChange={(v) => onTzChange(Number(v))}
          options={tzOptions}
        />
      )}
      <Field label={`${t('date')} (${f.scaleLabel})`}>
        <input
          className="text-input"
          type="date"
          min="0001-01-01"
          max="2999-12-31"
          value={f.isoDateStr.startsWith('-') ? '0001-01-01' : f.isoDateStr}
          onChange={(e) => {
            if (!e.target.value) return;
            const next = parseDateTimeInScale(e.target.value, f.hourDecimal, scale, tzOffsetHours);
            if (next !== null) onSelectJdUt(next);
          }}
        />
      </Field>
      <Slider
        label={`${tx({ vi: 'Giờ', en: 'Hour' })} (${f.scaleLabel})`}
        value={f.hourDecimal}
        min={0}
        max={24}
        step={0.25}
        onChange={(h) => {
          const next = parseDateTimeInScale(f.isoDateStr, Math.round(h * 4) / 4, scale, tzOffsetHours);
          if (next !== null) onSelectJdUt(next);
        }}
        display={`${f.timeStr} ${f.scaleLabel}`}
      />
      {student && (
        <Readouts>
          <Readout k="JD (UTC ≈ UT1)" v={fix(f.jdUt, 5, lang)} />
          <Readout k="JD (TT)" v={fix(f.jdTt, 5, lang)} frame={`ΔT = ${fix(f.deltaTSeconds, 2, lang)} s`} />
        </Readouts>
      )}
    </>
  );
}
