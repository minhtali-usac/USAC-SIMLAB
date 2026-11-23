import type { ReactNode } from 'react';
import { useT, Icon, mathify, typesetsChildren, plainMath } from '@usac/ui-kit';

interface Props {
  playing: boolean;
  onToggle: () => void;
  onStep?: (dir: 1 | -1) => void;
  speed?: number;
  speeds?: { value: number; label: string }[];
  onSpeed?: (v: number) => void;
  label: ReactNode;
  children?: ReactNode;
}

export function Timeline({ playing, onToggle, onStep, speed, speeds, onSpeed, label, children }: Props) {
  const { t } = useT();
  return (
    <div className="mission-timeline">
      {onStep && <button className="icon-btn" onClick={() => onStep(-1)} aria-label={t('stepBack')} title={t('stepBack')}><Icon name="stepB" /></button>}
      <button className="icon-btn primary play-btn" onClick={onToggle} aria-label={playing ? t('pause') : t('play')} title={`${playing ? t('pause') : t('play')} (Space)`}>
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      {onStep && <button className="icon-btn" onClick={() => onStep(1)} aria-label={t('stepFwd')} title={t('stepFwd')}><Icon name="stepF" /></button>}
      {speeds && onSpeed && (
        <select className="select" style={{ width: 'auto' }} value={speed} onChange={(e) => onSpeed(Number(e.target.value))} aria-label={t('speed')}>
          {speeds.map((s) => <option key={s.value} value={s.value}>{plainMath(s.label)}</option>)}
        </select>
      )}
      <div className="mission-time-label">{mathify(label)}</div>
      <div className="mission-timeline-right">{children}</div>
    </div>
  );
}

typesetsChildren(Timeline);
