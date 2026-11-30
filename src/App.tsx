import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Stage from './components/Stage';
import SettingsMenu from './components/SettingsMenu';
import LevelUp from './components/LevelUp';
import BidChart from './components/BidChart';
import FullscreenButton from './components/FullscreenButton';
import Players from './components/Players';
import GiftReveal from './components/GiftReveal';
import Countdown from './scenes/Countdown';
import Intro from './scenes/Intro';
import Shop from './scenes/Shop';
import Lobby from './scenes/Lobby';
import Kermis from './scenes/Kermis';
import Werkplaats from './scenes/Werkplaats';
import Finale from './scenes/Finale';
import ShowApp, { clearPos } from './show/ShowApp';
import OnlineUsers from './components/OnlineUsers';
import { ITEMS } from './data';
import { connect, postState } from './net';
import { rankFor } from './ranks';
import {
  SettingsContext,
  buildLevels,
  loadSettings,
  saveSettings,
  type InterludeId,
  type Settings,
} from './settings';
import { initAudio, isMuted, setMuted, startLoop, stopLoop, stopSuspense } from './sound';
import { loadTarget, saveTarget } from './storage';
import type { HistPoint } from './types';

type SceneId = 'countdown' | 'intro' | 'lobby' | 'show' | 'winkel' | 'kermis' | 'werkplaats' | 'finale';
type Pending = InterludeId | 'geen' | null;

function eur(n: number): string {
  return `${n < 0 ? '−' : ''}€${Math.abs(n)}`;
}

const classic = new URLSearchParams(window.location.search).has('klassiek');
/** Startscherm: de show begint direct met de QR-code (landing page). */
const HOME: SceneId = classic ? 'intro' : 'show';

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [target, setTarget] = useState<number | null>(() => loadTarget());
  const [scene, setScene] = useState<SceneId>(() => {
    const t = loadTarget();
    return t !== null && t > Date.now() ? 'countdown' : HOME;
  });

  const [profit, setProfit] = useState(0);
  const [results, setResults] = useState<Record<string, number | null>>({});
  const [history, setHistory] = useState<Record<string, HistPoint[]>>({});
  const [adsLive, setAdsLive] = useState(1);
  const [pages, setPages] = useState(0);
  const [poem, setPoem] = useState<number | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [roundTick, setRoundTick] = useState(0);

  const [muted, setMutedState] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);
  const [gift, setGift] = useState(false);
  const [showAt, setShowAt] = useState(0);
  const [showRound, setShowRound] = useState(0);
  const [editMode, setEditMode] = useState(false);

  const levels = useMemo(() => buildLevels(settings), [settings]);
  const totalPages = levels.length + 1;

  const toggleMute = useCallback(() => {
    setMuted(!isMuted());
    setMutedState(isMuted());
  }, []);

  // vrolijke achtergrondmuziek vanaf het open-scherm; tijdens de countdown stil
  useEffect(() => {
    if (scene === 'countdown') {
      stopLoop();
      return;
    }
    startLoop();
    const kick = () => {
      initAudio();
      startLoop();
    };
    window.addEventListener('pointerdown', kick);
    window.addEventListener('keydown', kick);
    return () => {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
  }, [scene]);

  useEffect(() => {
    connect('host');
    postState({ phase: 'idle' });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      if (e.key === 'm' || e.key === 'M') toggleMute();
      if (e.key === 's' || e.key === 'S') setMenuOpen((o) => !o);
      // E = bewerk-modus aan/uit (blijft op de huidige pagina van de show)
      if ((e.key === 'e' || e.key === 'E') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (editMode) {
          setEditMode(false);
          setMenuOpen(false);
        } else {
          setEditMode(true);
          setMenuOpen(false);
          setPoem(null);
          setPending(null);
          if (scene !== 'show') {
            setShowAt(0);
            setScene('show');
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute, editMode, scene]);

  // telefoons laten weten wanneer een gedicht wordt gelezen
  useEffect(() => {
    if (poem !== null) postState({ phase: 'poem', page: poem });
    else postState({ phase: 'idle' });
  }, [poem]);

  // na elke ronde: is er een nieuw level bereikt, of zijn alle advertenties gedaan?
  useEffect(() => {
    if (roundTick === 0 || poem !== null || scene !== 'winkel') return;
    const next = levels.find((l) => l.page === pages + 1);
    if (next && profit >= next.winst) {
      setPages(next.page);
      setPoem(next.page);
      setPending(next.interlude);
      return;
    }
    if (Object.keys(results).length >= ITEMS.length) {
      setPages(totalPages);
      setScene('finale');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundTick]);

  const onResult = (id: string, p: number | null, h: HistPoint[]) => {
    setResults((r) => ({ ...r, [id]: p }));
    if (p !== null) setProfit((x) => x + p);
    setHistory((prev) => ({ ...prev, [id]: h }));
  };

  // v2: geen 'lees het gedicht'-scherm, meteen doorgaan
  useEffect(() => {
    if (!classic && poem !== null) closePoem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poem]);

  const closePoem = () => {
    const p = pending;
    setPoem(null);
    setPending(null);
    if (p === 'finale') setScene('finale');
    else if (p === 'kermis' || p === 'werkplaats') setScene(p);
    else setRoundTick((t) => t + 1);
  };

  const backToShop = () => {
    setScene('winkel');
    setRoundTick((t) => t + 1);
  };

  const saveOpening = (ms: number | null) => {
    saveTarget(ms);
    setTarget(ms);
    stopSuspense();
    setMenuOpen(false);
    restart(ms !== null ? 'countdown' : HOME);
  };

  const restart = (to: SceneId = HOME) => {
    setProfit(0);
    setResults({});
    setHistory({});
    setAdsLive(1);
    setPages(0);
    setPoem(null);
    setPending(null);
    setRoundTick(0);
    setChartOpen(false);
    setMenuOpen(false);
    setGift(false);
    setScene(to);
  };

  const next = levels.find((l) => l.page === pages + 1);
  const progress = next ? Math.max(0, Math.min(1, profit / next.winst)) : 1;
  const rank = rankFor(Math.max(pages, 1));
  const inGame = scene !== 'intro' && scene !== 'countdown' && scene !== 'lobby' && scene !== 'show';

  return (
    <SettingsContext.Provider value={settings}>
      <Stage>
        {/* geen exit-animatie: zo kan een vastlopende uitfade nooit een zwart scherm veroorzaken */}
        <>
          <motion.div
            key={scene + (scene === 'countdown' ? String(target) : '')}
            className="scene-wrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {scene === 'countdown' && target !== null && (
              <Countdown target={target} onDone={() => setGift(true)} />
            )}
            {scene === 'intro' && (
              <Intro
                onNext={() => {
                  setScene('lobby');
                  setPages(1);
                  setPoem(1);
                }}
              />
            )}
            {scene === 'lobby' && <Lobby onStart={() => setScene(classic ? 'winkel' : 'show')} />}
            {scene === 'show' && <ShowApp key={`${showAt}-${showRound}`} startAt={showAt} editMode={editMode} onEditExit={() => setEditMode(false)} onExit={() => {
              // einde van de show: terug naar het beginscherm (QR-code), geen Wensenlijst meer
              clearPos();
              setShowAt(0);
              setShowRound((r) => r + 1);
            }} />}
            {scene === 'winkel' && (
              <Shop
                results={results}
                adsLive={adsLive}
                onAdUploaded={() => setAdsLive((n) => Math.min(ITEMS.length, n + 1))}
                onResult={onResult}
                onEventDelta={(d) => setProfit((x) => x + d)}
                onRoundClosed={() => setRoundTick((t) => t + 1)}
              />
            )}
            {scene === 'kermis' && <Kermis onNext={backToShop} />}
            {scene === 'werkplaats' && <Werkplaats onNext={backToShop} />}
            {scene === 'finale' && <Finale profit={profit} />}
          </motion.div>
        </>

        {inGame && (
          <div className="hud">
            <div className="hud-row">
              <div className="hud-logo">W</div>
              <button
                className={`hud-omzet ${profit < 0 ? 'neg' : ''}`}
                onClick={() => setChartOpen(true)}
                title="Toon biedgeschiedenis"
              >
                Winst: <b>{eur(profit)}</b> 📈
              </button>
            </div>
            <div className="prog">
              <div className="prog-rank">
                {rank.emoji} {rank.name}
              </div>
              <div className="prog-bar">
                <div className="prog-fill" style={{ width: `${progress * 100}%` }} />
              </div>
              <div className="prog-label">
                {next ? `Pagina ${next.page} bij ${eur(next.winst)}` : 'Alle gedichtpagina’s open'}
              </div>
              <div className="chips">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <span key={i} className={`chip ${i + 1 <= pages ? 'on' : ''}`}>
                    📜{i + 1}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <button className="mute" onClick={toggleMute} aria-label="Achtergrondmuziek aan of uit" title="Achtergrondmuziek aan of uit (M)">
          {muted ? '🔇' : '🔊'}
        </button>

        <FullscreenButton />

        <OnlineUsers shifted={editMode} />
        {gift && <GiftReveal onSwap={() => setScene('intro')} onDone={() => setGift(false)} />}

        {scene === 'winkel' && poem === null && <Players variant="corner" />}

        {chartOpen && <BidChart history={history} results={results} onClose={() => setChartOpen(false)} />}
        {classic && poem !== null && <LevelUp key={poem} page={poem} total={totalPages} onClose={closePoem} />}
        {menuOpen && (
          <SettingsMenu
            target={target}
            settings={settings}
            onSaveTarget={saveOpening}
            onSaveSettings={(s) => {
              saveSettings(s);
              setSettings(s);
            }}
            onRestart={() => restart()}
            onGoto={(to) => {
              if (to === 'lobby') setPages(Math.max(pages, 1));
              setMenuOpen(false);
              setPoem(null);
              setPending(null);
              if (to === 'gift') setGift(true);
              else setScene(to);
            }}
            editMode={editMode}
            onEditMode={() => {
              setEditMode(true);
              setMenuOpen(false);
              setPoem(null);
              setPending(null);
              if (scene !== 'show') {
                setShowAt(0);
                setScene('show');
              }
            }}
            onEditExit={() => {
              setEditMode(false);
              setMenuOpen(false);
            }}
            onShowAct={(i) => {
              clearPos();
              setMenuOpen(false);
              setPoem(null);
              setPending(null);
              setShowAt(i);
              setScene('show');
            }}
            onClose={() => setMenuOpen(false)}
          />
        )}
      </Stage>
    </SettingsContext.Provider>
  );
}
