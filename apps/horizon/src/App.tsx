import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  FidelityBadge,
  Icon,
  ModelCardDialog,
  Segmented,
  parseHash,
  replaceHash,
  useHash,
  useSettings,
  useT,
  type Level,
} from '@usac/ui-kit';
import { useKeys } from '@usac/ui-kit/hooks';
import { LessonDrawer } from '@usac/ui-kit';
import { VIEW_BUNDLE } from './horizonMeta';
import { buildHorizonTabHash, parseHorizonTab, pickHorizonTabParams, type HorizonTab } from './urlState';
import { GeodesicsView, type HorizonViewLayoutProps } from './views/geodesics/GeodesicsView';
import { BlackHoleView } from './views/blackhole/BlackHoleView';
import { KerrView } from './views/kerr/KerrView';
import { KerrImageView } from './views/kerrimage/KerrImageView';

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
  const tab = parseHorizonTab(params.get('tab'));

  const [lessonOpen, setLessonOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playToggleRef = useRef<() => void>(() => {});
  const savedTabParamsRef = useRef<Partial<Record<HorizonTab, URLSearchParams>>>({});

  const bundle = VIEW_BUNDLE[tab];

  useEffect(() => {
    document.title = `${tx(bundle.meta.title)} · Horizon · USAC SimLab`;
  }, [bundle.meta.title, tx]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const setTab = useCallback((next: HorizonTab) => {
    const { path, params: currentParams } = parseHash(window.location.hash || '#/');
    const currentTab = parseHorizonTab(currentParams.get('tab'));
    if (next !== currentTab) {
      const own = pickHorizonTabParams(currentTab, currentParams);
      if ([...own.keys()].length > 0) savedTabParamsRef.current[currentTab] = own;
      else delete savedTabParamsRef.current[currentTab];
    }
    const nextHash = buildHorizonTabHash(
      currentTab,
      next,
      currentParams,
      savedTabParamsRef.current[next],
      path,
    );
    replaceHash(nextHash);
  }, []);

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
      a.download = `usac-horizon-${tab}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      flash(t('snapshotSaved'));
    } catch {
      flash(tx({ vi: 'Không thể chụp khung hình này', en: 'Could not capture this canvas' }));
    }
  }, [tab, flash, t, tx]);

  const fullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  }, []);

  const reset = useCallback(() => {
    delete savedTabParamsRef.current[tab];
    const { path } = parseHash(window.location.hash || '#/');
    replaceHash(buildHorizonTabHash(tab, tab, new URLSearchParams(), undefined, path));
  }, [tab]);

  useKeys({
    Space: () => playToggleRef.current(),
    r: reset,
    l: () => setLessonOpen((x) => !x),
    i: () => setCardOpen((x) => !x),
    '1': () => setTab('geodesics'),
    '2': () => setTab('blackhole'),
    '3': () => setTab('kerr'),
    '4': () => setTab('kerrimage'),
    escape: () => { setLessonOpen(false); setCardOpen(false); },
  });

  const registerTogglePlay = useCallback((fn: () => void) => {
    playToggleRef.current = fn;
  }, []);

  const navTabs: { id: HorizonTab; label: string; draft?: boolean }[] = [
    { id: 'geodesics', label: tx({ vi: 'Geodesic (D2)', en: 'Geodesics (D2)' }) },
    { id: 'blackhole', label: tx({ vi: 'Hố đen Schwarzschild (D3)', en: 'Schwarzschild BH (D3)' }) },
    { id: 'kerr', label: tx({ vi: 'Kerr · Spin & Ergosphere', en: 'Kerr · Spin & Ergosphere' }), draft: true },
    { id: 'kerrimage', label: tx({ vi: 'Kerr · Ảnh & bóng', en: 'Kerr · Image & shadow' }), draft: true },
  ];

  const renderLayout = ({
    headTitle,
    headSubtitle,
    stage,
    caption,
    timeline,
    panel,
  }: HorizonViewLayoutProps) => (
    <main className={`horizon-workspace${collapsed ? ' panel-collapsed' : ''}`} id="main">
      <section className="horizon-stage" ref={stageRef}>
        <div className="horizon-stage-head">
          <div>
            <h1>{headTitle}</h1>
            <p>{headSubtitle}</p>
          </div>
          <FidelityBadge level={bundle.meta.fidelity} short />
        </div>
        <div className="horizon-viewport">{stage}</div>
        {caption && (
          <div className="horizon-stage-foot">
            <div className="horizon-caption">{caption}</div>
          </div>
        )}
        {timeline}
      </section>
      <aside className="horizon-panel" aria-label={t('panel')}>
        {panel}
      </aside>
    </main>
  );

  return (
    <ErrorBoundary>
      <div className="horizon-shell">
        <header className="horizon-header">
          <a className="horizon-brand" href="../#/" title={tx({ vi: 'Về trang chủ USAC SimLab', en: 'Back to USAC SimLab Portal' })}>
            <img src="../usac-logo.png" alt="" />
            <span className="horizon-brand-title">
              <small>← USAC SimLab</small>
              <strong>Horizon</strong>
            </span>
          </a>

          <nav className="horizon-tabs" role="tablist" aria-label={tx({ vi: 'Khung nhìn Horizon', en: 'Horizon views' })}>
            {navTabs.map((item, idx) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                title={`${item.label} (${idx + 1})`}
              >
                {item.label}
                {item.draft && (
                  <span className="horizon-draft-pill">
                    {tx({ vi: 'Chờ GR', en: 'GR review' })}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="horizon-header-actions">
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
            <button className="icon-btn" onClick={snapshot} title={t('snapshot')} aria-label={t('snapshot')}>
              <Icon name="camera" />
            </button>
            <button className="icon-btn" onClick={fullscreen} title={t('fullscreen')} aria-label={t('fullscreen')}>
              <Icon name="full" />
            </button>
            <button className="icon-btn" onClick={reset} title={`${t('reset')} (R)`} aria-label={t('reset')}>
              <Icon name="reset" />
            </button>
            <button
              className="icon-btn horizon-collapse-btn"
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

        {tab === 'geodesics' && (
          <GeodesicsView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'blackhole' && (
          <BlackHoleView
            onSwitchTab={setTab}
            registerTogglePlay={registerTogglePlay}
            renderLayout={renderLayout}
          />
        )}
        {tab === 'kerr' && (
          <KerrView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'kerrimage' && (
          <KerrImageView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}

        <span className="sr-only">{t('keyboardHint')}</span>
        {lessonOpen && <LessonDrawer meta={bundle.meta} lesson={bundle.lesson} onClose={() => setLessonOpen(false)} />}
        {cardOpen && <ModelCardDialog meta={bundle.meta} card={bundle.card} onClose={() => setCardOpen(false)} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </ErrorBoundary>
  );
}
