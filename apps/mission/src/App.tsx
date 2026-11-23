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
import { useKeys } from './lib/hooks';
import { LessonDrawer } from './components/LessonDrawer';
import { VIEW_BUNDLE } from './missionMeta';
import { buildMissionTabHash, parseMissionTab, pickTabParams, type MissionTab } from './urlState';
import { MissionPlannerView, type MissionViewLayoutProps } from './views/planner/MissionPlannerView';
import { KeplerView } from './views/kepler/KeplerView';
import { TransferView } from './views/transfer/TransferView';
import { Cr3bpView } from './views/cr3bp/Cr3bpView';
import { NBodyView } from './views/nbody/NBodyView';
import { J2View } from './views/j2/J2View';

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
  const tab = parseMissionTab(params.get('tab'));

  const [lessonOpen, setLessonOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playToggleRef = useRef<() => void>(() => {});
  const savedTabParamsRef = useRef<Partial<Record<MissionTab, URLSearchParams>>>({});

  const bundle = VIEW_BUNDLE[tab];

  useEffect(() => {
    document.title = `${tx(bundle.meta.title)} · Mission · USAC SimLab`;
  }, [bundle.meta.title, tx]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const setTab = useCallback((next: MissionTab) => {
    const { path, params: currentParams } = parseHash(window.location.hash || '#/');
    const currentTab = parseMissionTab(currentParams.get('tab'));
    if (next !== currentTab) {
      const own = pickTabParams(currentTab, currentParams);
      if ([...own.keys()].length > 0) savedTabParamsRef.current[currentTab] = own;
      else delete savedTabParamsRef.current[currentTab];
    }
    const nextHash = buildMissionTabHash(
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
      a.download = `usac-mission-${tab}.png`;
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
    replaceHash(buildMissionTabHash(tab, tab, new URLSearchParams(), undefined, path));
  }, [tab]);

  useKeys({
    Space: () => playToggleRef.current(),
    r: reset,
    l: () => setLessonOpen((x) => !x),
    i: () => setCardOpen((x) => !x),
    '1': () => setTab('planner'),
    '2': () => setTab('kepler'),
    '3': () => setTab('transfer'),
    '4': () => setTab('cr3bp'),
    '5': () => setTab('nbody'),
    '6': () => setTab('j2'),
    escape: () => { setLessonOpen(false); setCardOpen(false); },
  });

  const registerTogglePlay = useCallback((fn: () => void) => {
    playToggleRef.current = fn;
  }, []);

  const navTabs: { id: MissionTab; label: string }[] = [
    { id: 'planner', label: tx({ vi: 'Thiết kế nhiệm vụ', en: 'Mission Planner' }) },
    { id: 'kepler', label: tx({ vi: 'Kepler (B1)', en: 'Kepler (B1)' }) },
    { id: 'transfer', label: tx({ vi: 'Chuyển quỹ đạo (B2)', en: 'Transfers (B2)' }) },
    { id: 'cr3bp', label: tx({ vi: '3 vật · Lagrange (B3)', en: 'CR3BP · L1–L5 (B3)' }) },
    { id: 'nbody', label: tx({ vi: 'N vật (B4)', en: 'N-Body (B4)' }) },
    { id: 'j2', label: tx({ vi: 'Nhiễu loạn J₂ · SSO', en: 'J₂ · Sun-Sync' }) },
  ];

  const renderLayout = ({
    headTitle,
    headSubtitle,
    stage,
    caption,
    timeline,
    panel,
  }: MissionViewLayoutProps) => (
    <main className={`mission-workspace${collapsed ? ' panel-collapsed' : ''}`} id="main">
      <section className="mission-stage" ref={stageRef}>
        <div className="mission-stage-head">
          <div>
            <h1>{headTitle}</h1>
            <p>{headSubtitle}</p>
          </div>
          <FidelityBadge level={bundle.meta.fidelity} short />
        </div>
        <div className="mission-viewport">{stage}</div>
        {caption && (
          <div className="mission-stage-foot">
            <div className="mission-caption">{caption}</div>
          </div>
        )}
        {timeline}
      </section>
      <aside className="mission-panel" aria-label={t('panel')}>
        {panel}
      </aside>
    </main>
  );

  return (
    <ErrorBoundary>
      <div className="mission-shell">
        <header className="mission-header">
          <a className="mission-brand" href="../#/" title={tx({ vi: 'Về trang chủ USAC SimLab', en: 'Back to USAC SimLab Portal' })}>
            <img src="../usac-logo.png" alt="" />
            <span className="mission-brand-title">
              <small>← USAC SimLab</small>
              <strong>Mission</strong>
            </span>
          </a>

          <nav className="mission-tabs" role="tablist" aria-label={tx({ vi: 'Khung nhìn Mission', en: 'Mission views' })}>
            {navTabs.map((item, idx) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                title={`${item.label} (${idx + 1})`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mission-header-actions">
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
              className="icon-btn mission-collapse-btn"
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

        {tab === 'planner' && (
          <MissionPlannerView
            onSwitchTab={setTab}
            registerTogglePlay={registerTogglePlay}
            renderLayout={renderLayout}
          />
        )}
        {tab === 'kepler' && (
          <KeplerView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'transfer' && (
          <TransferView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'cr3bp' && (
          <Cr3bpView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'nbody' && (
          <NBodyView registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}
        {tab === 'j2' && (
          <J2View registerTogglePlay={registerTogglePlay} renderLayout={renderLayout} />
        )}

        <span className="sr-only">{t('keyboardHint')}</span>
        {lessonOpen && <LessonDrawer meta={bundle.meta} lesson={bundle.lesson} onClose={() => setLessonOpen(false)} />}
        {cardOpen && <ModelCardDialog meta={bundle.meta} card={bundle.card} onClose={() => setCardOpen(false)} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </ErrorBoundary>
  );
}
