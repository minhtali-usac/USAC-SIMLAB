import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { dateToJD, type TimeScale } from '@usac/sim-core';
import {
  FidelityBadge, Icon, ModelCardDialog, Segmented, clearParams, parseHash, setParams, useHash, useSettings, useT,
  type Level,
} from '@usac/ui-kit';
import { useKeys } from './lib/hooks';
import { LessonDrawer } from './components/LessonDrawer';
import { VIEW_BUNDLE, type OrreryView } from './orreryMeta';
import { epochParamsForJd, resolveUrlClock } from './urlState';
import { SolarView } from './views/solar/SolarView';
import { MoonView } from './views/moon/MoonView';
import { LightView } from './views/light/LightView';
import { EventsView } from './views/events/EventsView';
import type { BodyId } from './views/solar/look';

class ErrorBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (this.state.err) {
      return (
        <div style={{ maxWidth: 680, margin: '40px auto', padding: 20 }}>
          <h1>⚠︎</h1>
          <p className="warn-box">{this.state.err.message}</p>
          <button className="btn" onClick={() => this.setState({ err: null })}>↺</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const { t, tx } = useT();
  const { lang, level, theme, set: setSettings } = useSettings();
  const hash = useHash();
  const { params } = parseHash(hash);

  const initialNowRef = useRef(dateToJD(Date.now()));
  const browserTz = useRef(Math.round((-new Date().getTimezoneOffset() / 60) * 2) / 2);
  const clock = resolveUrlClock(params, initialNowRef.current, browserTz.current);

  const [lessonOpen, setLessonOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playToggleRef = useRef<() => void>(() => {});

  const bundle = VIEW_BUNDLE[clock.view];

  useEffect(() => {
    document.title = `${tx(bundle.meta.title)} · Orrery · USAC SimLab`;
  }, [bundle.meta.title, tx]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const setView = useCallback((v: OrreryView) => {
    setParams({ view: v === 'system' ? null : v });
  }, []);

  const handleScaleChange = useCallback((nextScale: TimeScale) => {
    setParams({
      scale: nextScale,
      ...epochParamsForJd(clock.jdUt, nextScale, clock.tz),
    });
  }, [clock.jdUt, clock.tz]);

  const handleTzChange = useCallback((nextTz: number) => {
    setParams({
      tz: nextTz,
      ...(clock.scale === 'LOCAL' ? epochParamsForJd(clock.jdUt, 'LOCAL', nextTz) : {}),
    });
  }, [clock.jdUt, clock.scale]);

  const handleCommitJdUt = useCallback((nextJdUt: number) => {
    setParams(epochParamsForJd(nextJdUt, clock.scale, clock.tz));
  }, [clock.scale, clock.tz]);

  const handleJumpToEvent = useCallback((targetView: OrreryView, targetJdUt: number, body?: BodyId) => {
    setParams({
      view: targetView === 'system' ? null : targetView,
      ...epochParamsForJd(targetJdUt, clock.scale, clock.tz),
      ...(body ? { sel: body } : {}),
    });
  }, [clock.scale, clock.tz]);

  const share = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      flash(t('linkCopied'));
    } catch {
      flash(window.location.href);
    }
  }, [flash, t]);

  const snapshot = useCallback(() => {
    const canvas = stageRef.current?.querySelector('canvas');
    if (!canvas) return;
    try {
      const a = document.createElement('a');
      a.download = `usac-orrery-${clock.view}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      flash(t('snapshotSaved'));
    } catch {
      flash(tx({ vi: 'Không thể chụp khung hình này', en: 'Could not capture this canvas' }));
    }
  }, [clock.view, flash, t, tx]);

  const fullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  }, []);

  const reset = useCallback(() => {
    const currentView = clock.view;
    clearParams();
    if (currentView !== 'system') setParams({ view: currentView });
    initialNowRef.current = dateToJD(Date.now());
  }, [clock.view]);

  useKeys({
    Space: () => playToggleRef.current(),
    r: reset,
    l: () => setLessonOpen((x) => !x),
    i: () => setCardOpen((x) => !x),
    '1': () => setView('system'),
    '2': () => setView('moon'),
    '3': () => setView('light'),
    '4': () => setView('events'),
    escape: () => { setLessonOpen(false); setCardOpen(false); },
  });

  const registerTogglePlay = useCallback((fn: () => void) => {
    playToggleRef.current = fn;
  }, []);

  const navTabs: { id: OrreryView; label: string }[] = [
    { id: 'system', label: tx({ vi: 'Hệ Mặt Trời 3D', en: '3D Solar System' }) },
    { id: 'moon', label: tx({ vi: 'Pha Mặt Trăng', en: 'Moon & Eclipses' }) },
    { id: 'light', label: tx({ vi: 'Thời gian ánh sáng', en: 'Light Time' }) },
    { id: 'events', label: tx({ vi: 'Lịch sự kiện', en: 'Events' }) },
  ];

  const renderLayout = ({
    headTitle,
    headSubtitle,
    stage,
    caption,
    timeline,
    panel,
  }: {
    headTitle: string;
    headSubtitle: string;
    stage: ReactNode;
    caption: ReactNode;
    timeline: ReactNode;
    panel: ReactNode;
  }) => (
    <main className={`orrery-workspace${collapsed ? ' panel-collapsed' : ''}`} id="main">
      <section className={`orrery-stage${clock.view === 'events' ? ' is-events' : ''}`} ref={stageRef}>
        <div className="orrery-stage-head">
          <div>
            <h1>{headTitle}</h1>
            <p>{headSubtitle}</p>
          </div>
          <FidelityBadge level={bundle.meta.fidelity} short />
        </div>
        <div className="orrery-viewport">{stage}</div>
        {caption && (
          <div className="orrery-stage-foot">
            <div className="orrery-caption">{caption}</div>
          </div>
        )}
        {timeline}
      </section>
      <aside className="orrery-panel" aria-label={t('panel')}>
        {panel}
      </aside>
    </main>
  );

  return (
    <ErrorBoundary>
      <div className="orrery-shell">
        <header className="orrery-header">
          <a className="orrery-brand" href="../#/" title={tx({ vi: 'Về trang chủ USAC SimLab', en: 'Back to USAC SimLab Portal' })}>
            <img src="./usac-logo.png" alt="" />
            <span className="orrery-brand-title">
              <small>← USAC SimLab</small>
              <strong>Orrery</strong>
            </span>
          </a>

          <nav className="orrery-tabs" role="tablist" aria-label={tx({ vi: 'Khung nhìn Orrery', en: 'Orrery views' })}>
            {navTabs.map((tab, idx) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={clock.view === tab.id}
                onClick={() => setView(tab.id)}
                title={`${tab.label} (${idx + 1})`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="orrery-header-actions">
            <Segmented<Level>
              small
              ariaLabel={t('levelLabel')}
              value={level}
              onChange={(v) => setSettings({ level: v })}
              options={[
                { value: 'explorer', label: t('levelExplorer') },
                { value: 'student', label: t('levelStudent') },
                { value: 'advanced', label: t('levelAdvanced') },
              ]}
            />
            <button className="icon-btn" onClick={() => setLessonOpen(true)} title={`${t('lesson')} (L)`} aria-label={t('lesson')}>
              <Icon name="book" /><span className="lbl">{t('lesson')}</span>
            </button>
            <button className="icon-btn" onClick={() => setCardOpen(true)} title={`${t('modelCard')} (I)`} aria-label={t('modelCard')}>
              <Icon name="info" /><span className="lbl">{t('modelCard')}</span>
            </button>
            <button className="icon-btn" onClick={share} title={t('share')} aria-label={t('share')}>
              <Icon name="share" />
            </button>
            {clock.view !== 'events' && (
              <button className="icon-btn" onClick={snapshot} title={t('snapshot')} aria-label={t('snapshot')}>
                <Icon name="camera" />
              </button>
            )}
            <button className="icon-btn" onClick={fullscreen} title={t('fullscreen')} aria-label={t('fullscreen')}>
              <Icon name="full" />
            </button>
            <button className="icon-btn" onClick={reset} title={`${t('reset')} (R)`} aria-label={t('reset')}>
              <Icon name="reset" />
            </button>
            <button
              className="icon-btn orrery-collapse-btn"
              onClick={() => setCollapsed((x) => !x)}
              aria-pressed={!collapsed}
              aria-label={t('panel')}
              title={t('panel')}
            >
              <Icon name="panel" />
            </button>
            <button className="icon-btn" onClick={() => setSettings({ lang: lang === 'vi' ? 'en' : 'vi' })} aria-label={t('language')} title={t('language')}>
              <Icon name="globe" /><span className="lbl">{lang === 'vi' ? 'VI' : 'EN'}</span>
            </button>
            <button
              className="icon-btn"
              onClick={() => setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}
              aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
              title={theme === 'dark' ? t('themeLight') : t('themeDark')}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
        </header>

        {clock.view === 'system' && (
          <SolarView
            jdUt={clock.jdUt}
            scale={clock.scale}
            tz={clock.tz}
            onScaleChange={handleScaleChange}
            onTzChange={handleTzChange}
            onCommitJdUt={handleCommitJdUt}
            registerTogglePlay={registerTogglePlay}
            renderLayout={renderLayout}
          />
        )}
        {clock.view === 'moon' && (
          <MoonView
            jdUt={clock.jdUt}
            scale={clock.scale}
            tz={clock.tz}
            onScaleChange={handleScaleChange}
            onTzChange={handleTzChange}
            onCommitJdUt={handleCommitJdUt}
            registerTogglePlay={registerTogglePlay}
            renderLayout={renderLayout}
          />
        )}
        {clock.view === 'light' && (
          <LightView
            jdUt={clock.jdUt}
            scale={clock.scale}
            tz={clock.tz}
            onScaleChange={handleScaleChange}
            onTzChange={handleTzChange}
            onCommitJdUt={handleCommitJdUt}
            registerTogglePlay={registerTogglePlay}
            renderLayout={renderLayout}
          />
        )}
        {clock.view === 'events' && (
          <EventsView
            jdUt={clock.jdUt}
            scale={clock.scale}
            tz={clock.tz}
            onScaleChange={handleScaleChange}
            onTzChange={handleTzChange}
            onCommitJdUt={handleCommitJdUt}
            onJumpToEvent={handleJumpToEvent}
            renderLayout={renderLayout}
          />
        )}

        <span className="sr-only">{t('keyboardHint')}</span>
        {lessonOpen && <LessonDrawer meta={bundle.meta} lesson={bundle.lesson} onClose={() => setLessonOpen(false)} />}
        {cardOpen && <ModelCardDialog meta={bundle.meta} card={bundle.card} onClose={() => setCardOpen(false)} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </ErrorBoundary>
  );
}
