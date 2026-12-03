import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { holdAudio } from '../sound';
import { stopBob } from './bobMusic';
import { DEFAULT_FLOW, PLAN, type Act, type Flow } from './plan';
import { mergePlan } from './overrides';
import { EMPTY_CONFIG, fetchConfig, onSaveStatus, saveConfig, type Layout, type ShowConfig, type TextFmt } from './config';
import { EditCtx } from './EditContext';
import EditPanel from './EditPanel';
import SquashAct from './acts/SquashAct';
import FormatBar from './FormatBar';
import Cue from './Cue';
import GiftMoment from './GiftMoment';
import VoteAct from './acts/VoteAct';
import QuizAct from './acts/QuizAct';
import TapAct from './acts/TapAct';
import TextAct from './acts/TextAct';
import HandelAct from './acts/HandelAct';
import FinaleAct from './acts/FinaleAct';
import SongAct from './acts/SongAct';
import WantedAct from './acts/WantedAct';
import QrAct from './acts/QrAct';
import AnimAct from './acts/AnimAct';
import WinnersAct from './acts/WinnersAct';
import BouwQuizIntro from './acts/BouwQuizIntro';
import AfscheidAct from './acts/AfscheidAct';
import { markReset, onPlayers, postState, type Player } from '../net';

type Step = 'cue' | 'play' | 'gift';

// Huidige pagina bewaren zodat een refresh de show op dezelfde plek hervat.
const POS_KEY = 'willem-show-pos';
interface SavedPos { actId: string; step: Step; scores: Record<string, number>; budget: number; corrects?: Record<string, number> }
function readPos(): SavedPos | null {
  try {
    const raw = localStorage.getItem(POS_KEY);
    return raw ? (JSON.parse(raw) as SavedPos) : null;
  } catch {
    return null;
  }
}
export function clearPos(): void {
  try {
    localStorage.removeItem(POS_KEY);
  } catch {
    /* negeren */
  }
}
/** Zolang een gedichtscherm staat, is Verder pas na zoveel seconden beschikbaar. */
const POEM_LOCK_SECONDS = 10;

const KIND_LABEL: Partial<Record<Act['kind'], string>> = {
  qr: 'Aanmelden', wanted: 'Wanted', vote: 'Stemmen', quiz: 'Quiz', song: 'Liedje raden', tap: 'Minigame', squash: 'Minigame', text: 'Tips/antwoorden',
  handel: 'Veiling', anim: 'Animatie', bouwquiz: 'Bouwquiz', finale: 'Finale', winners: 'Uitslag', afscheid: 'Afscheid',
};

/** De show: voorlezen → onderdeel → cadeau, voor elk van de schermen uit het gedicht. Gedichtschermen zijn alleen een leesmoment. */
export default function ShowApp({ onExit, startAt = 0, editMode = false, onEditExit }: { onExit: () => void; startAt?: number; editMode?: boolean; onEditExit?: () => void }) {
  // teksten, instellingen en posities komen uit config/show.json (het project is leidend, niet de browser)
  const [cfg, setCfg] = useState<ShowConfig>(EMPTY_CONFIG);
  const cfgRef = useRef<ShowConfig>(EMPTY_CONFIG);
  const [loaded, setLoaded] = useState(false);
  const [server, setServer] = useState(true);
  const [saveState, setSaveState] = useState<'saving' | 'ok' | 'err' | 'idle'>('idle');
  useEffect(() => {
    void fetchConfig().then((r) => {
      cfgRef.current = r.config;
      setCfg(r.config);
      setServer(r.server);
      setLoaded(true);
    });
    return onSaveStatus(setSaveState);
  }, []);
  const update = useCallback((fn: (c: ShowConfig) => ShowConfig) => {
    const n = fn(cfgRef.current);
    cfgRef.current = n;
    setCfg(n);
    void saveConfig(n);
  }, []);
  const plan = useMemo(() => mergePlan(cfg.acts, cfg.order, cfg.hidden), [cfg.acts, cfg.order, cfg.hidden]);
  const [testing, setTesting] = useState(false);
  const [editView, setEditView] = useState<Step>('cue');
  // bij het openen van de bewerk-modus meteen het echte scherm tonen (voor schermen zonder voorleesmoment)
  useEffect(() => {
    if (editMode) {
      setTesting(false);
      setEditView(plan[idx]?.skipCue ? 'play' : step); // precies het scherm dat nu in beeld is
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode]);
  const startIdx = Math.min(Math.max(0, startAt), plan.length - 1);
  const [idx, setIdx] = useState(startIdx);
  const [step, setStep] = useState<Step>(plan[startIdx]?.skipCue && !editMode ? 'play' : 'cue');
  const [all, setAll] = useState<Player[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [corrects, setCorrects] = useState<Record<string, number>>({});
  const [budget, setBudget] = useState(0);
  const savedPos = useRef<SavedPos | null>(startAt === 0 ? readPos() : null);
  const [homeAsk, setHomeAsk] = useState(false);
  const [round, setRound] = useState(0); // verandert bij elke (her)start zodat onderdelen opnieuw beginnen
  const act: Act = plan[idx];

  // Paginawissel: 2 seconden gordijn-transitie. De oude pagina blijft eerst staan (held), op 0,6s wissel je naar de nieuwe.
  const TRANSITION_MS = 2000;
  const SWAP_MS = 600;
  const bodyRef = useRef<ReactNode>(null);
  const loadedAt = useRef(0);
  if (loaded && !loadedAt.current) loadedAt.current = Date.now();
  const [prevActId, setPrevActId] = useState(act.id);
  const [held, setHeld] = useState<ReactNode>(null);
  const [veil, setVeil] = useState<{ id: number; title: string; emoji: string } | null>(null);
  if (act.id !== prevActId) {
    setPrevActId(act.id);
    // geen transitie in de bewerk-modus of direct na het laden/herstellen van de bewaarde pagina
    if (!editMode && loaded && loadedAt.current && Date.now() - loadedAt.current > 1500) {
      setHeld(bodyRef.current);
      holdAudio(TRANSITION_MS + 700); // geluid pas als het doek echt helemaal open is
      setVeil({ id: (veil?.id ?? 0) + 1, title: act.title, emoji: act.emoji });
    }
  }
  useEffect(() => {
    if (!veil) return;
    const a = setTimeout(() => setHeld(null), SWAP_MS);
    const b = setTimeout(() => setVeil(null), TRANSITION_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [veil?.id]);
  // na het laden van de config: terug naar de bewaarde pagina
  useEffect(() => {
    const sp = savedPos.current;
    if (!loaded || !sp) return;
    savedPos.current = null;
    const i = plan.findIndex((a) => a.id === sp.actId);
    if (i < 0) return;
    const a = plan[i];
    setIdx(i);
    setStep(sp.step === 'gift' && !a.gift ? 'play' : a.skipCue && sp.step === 'cue' ? 'play' : sp.step);
    setScores(sp.scores ?? {});
    setCorrects(sp.corrects ?? {});
    setBudget(sp.budget ?? 0);
    setRound((r) => r + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  useEffect(() => {
    if (!loaded || savedPos.current || !act) return;
    try {
      localStorage.setItem(POS_KEY, JSON.stringify({ actId: act.id, step, scores, budget, corrects } satisfies SavedPos));
    } catch {
      /* negeren */
    }
  }, [loaded, act, step, scores, budget, corrects]);
  const goHome = () => {
    if (!homeAsk) {
      setHomeAsk(true);
      setTimeout(() => setHomeAsk(false), 3000);
      return;
    }
    setHomeAsk(false);
    clearPos();
    setScores({});
    setCorrects({});
    setBudget(0);
    markReset();
    postState({ phase: 'idle' });
    go(0);
  };
  const editing = editMode && !testing;
  const flow: Flow = { ...DEFAULT_FLOW, ...cfg.flow, ...act.flow };
  const [hold, setHold] = useState(false);
  const [autoLeft, setAutoLeft] = useState<number | null>(null);
  const shownStep: Step = editing ? (editView === 'gift' && !act.gift ? 'cue' : editView) : step;

  const edit = useCallback(
    (id: string, patch: Record<string, unknown>) => update((c) => ({ ...c, acts: { ...c.acts, [id]: { ...c.acts[id], ...patch } } })),
    [update],
  );
  const getLayout = useCallback((id: string, el: string): Layout => cfg.layout[id]?.[el] ?? {}, [cfg.layout]);
  const setLayout = useCallback(
    (id: string, el: string, l: Layout) => update((c) => ({ ...c, layout: { ...c.layout, [id]: { ...c.layout[id], [el]: l } } })),
    [update],
  );
  const [focus, setFocus] = useState<{ actId: string; key: string } | null>(null);
  const getFmt = useCallback((id: string, key: string): TextFmt => cfg.text?.[id]?.[key] ?? {}, [cfg.text]);
  const setFmt = useCallback(
    (id: string, key: string, patch: TextFmt | null) =>
      update((c) => {
        const text = { ...c.text, [id]: { ...c.text?.[id] } };
        if (patch === null) delete text[id][key];
        else {
          const n = { ...text[id][key], ...patch } as TextFmt;
          (Object.keys(n) as Array<keyof TextFmt>).forEach((k) => n[k] === undefined && delete n[k]);
          text[id][key] = n;
        }
        return { ...c, text };
      }),
    [update],
  );
  const reset = (id: string) => {
    update((c) => {
      const acts = { ...c.acts };
      delete acts[id];
      return { ...c, acts };
    });
    setRound((r) => r + 1);
  };
  const resetLayout = (id: string) =>
    update((c) => {
      const layout = { ...c.layout };
      delete layout[id];
      return { ...c, layout };
    });
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= plan.length) return;
    const ids = plan.map((a) => a.id);
    const [m] = ids.splice(from, 1);
    ids.splice(to, 0, m);
    update((c) => ({ ...c, order: ids }));
    setIdx(ids.indexOf(act.id));
  };
  const removeAct = () => {
    if (plan.length <= 1) return;
    const nextAct = plan[idx + 1] ?? plan[idx - 1];
    update((c) => ({ ...c, hidden: [...(c.hidden ?? []), act.id] }));
    setIdx(Math.min(idx, plan.length - 2));
    setEditView(nextAct?.skipCue ? 'play' : 'cue');
    setTesting(false);
    setRound((r) => r + 1);
  };
  const restoreAct = (id: string) => update((c) => ({ ...c, hidden: (c.hidden ?? []).filter((h) => h !== id) }));
  const [dragging, setDragging] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const startTest = () => {
    setTesting(true);
    setStep('play');
    setRound((r) => r + 1);
  };

  useEffect(() => onPlayers(setAll), []);
  const players = useMemo(() => all.filter((p) => p.status === 'klaar'), [all]);

  const addPoints = useCallback((name: string, pts: number) => {
    setScores((s) => ({ ...s, [name]: (s[name] ?? 0) + pts }));
  }, []);
  const addCorrect = useCallback((name: string, n = 1) => {
    setCorrects((c) => ({ ...c, [name]: (c[name] ?? 0) + n }));
  }, []);
  const addBudget = useCallback((d: number) => setBudget((b) => b + d), []);

  const go = useCallback((i: number, st?: Step) => {
    const ni = Math.max(0, Math.min(plan.length - 1, i));
    setIdx(ni);
    setTesting(false);
    setEditView(plan[ni]?.skipCue ? 'play' : 'cue');
    setHold(false);
    setStep(st ?? (plan[ni]?.skipCue && !editMode && plan[ni]?.kind !== 'poem' ? 'play' : 'cue'));
    setRound((r) => r + 1);
  }, [plan, editMode]);

  const afterPlay = useCallback(() => {
    setHold(false);
    if (editMode) {
      setTesting(false);
      setStep('cue');
      setRound((r) => r + 1);
      return;
    }
    if (idx >= plan.length - 1) {
      markReset();
      onExit();
      return;
    }
    if (act.gift) setStep('gift');
    else go(idx + 1);
  }, [act, idx, go, onExit, editMode, plan.length]);

  // einde van een onderdeel: automatisch door, of wachten op "Verder"
  const onActDone = useCallback(() => {
    if (flow.result === 'hand' && !editMode) setHold(true);
    else afterPlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.result, editMode, afterPlay]);

  // Bob-de-Bouwer-muziek loopt door het hele bouwquiz-deel (intro + vragen) en stopt zodra je er uit bent
  useEffect(() => {
    const studio = (act.kind === 'vote' || act.kind === 'quiz') && !!act.studio;
    if (!(act.kind === 'bouwquiz' || studio)) stopBob();
  }, [act]);
  useEffect(() => () => stopBob(), []);

  // een gedicht heeft alleen een voorleesscherm: nooit op 'play' blijven staan (bv. na een herstelde positie)
  useEffect(() => {
    if (!editMode && act.kind === 'poem' && step === 'play') setStep('cue');
  }, [editMode, act.kind, step]);

  // gedichtscherm: de Verder-knop (en spatie) werken pas na 10 seconden, zodat er echt voorgelezen wordt
  const [poemReady, setPoemReady] = useState(false);
  useEffect(() => {
    setPoemReady(false);
    if (step !== 'cue' || act.kind !== 'poem') return;
    const t = setTimeout(() => setPoemReady(true), POEM_LOCK_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [step, act.id, round, act.kind]);
  const poemLocked = !editMode && step === 'cue' && act.kind === 'poem' && !poemReady;

  const next = useCallback((force = false) => {
    if (step === 'cue') {
      if (act.kind === 'poem' && !force && !editMode && !poemReady) return;
      if (act.kind === 'poem') afterPlay(); // gedicht: alleen voorlezen, dan cadeau of volgende
      else setStep('play');
    } else if (step === 'gift') go(idx + 1);
  }, [step, idx, go, act.kind, afterPlay, poemReady, editMode]);

  // navigatie-pijlen volgen dezelfde volgorde als de Verder-knoppen, dus ook via het cadeau-moment
  const navNext = useCallback(() => {
    if (step === 'gift') go(idx + 1);
    else afterPlay();
  }, [step, go, idx, afterPlay]);
  const navPrev = useCallback(() => {
    if (step === 'gift') go(idx, act.skipCue ? 'play' : 'cue');
    else go(idx - 1, plan[idx - 1]?.gift ? 'gift' : undefined);
  }, [step, go, idx, act, plan]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      if (editing) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (hold) {
          e.preventDefault();
          afterPlay();
        } else if (step !== 'play') {
          e.preventDefault();
          next();
        }
      } else if (e.key === 'ArrowRight') {
        navNext();
      } else if (e.key === 'ArrowLeft') navPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, next, afterPlay, go, idx, editing, hold, navNext, navPrev]);

  // automatisch door na het voorlezen-scherm / cadeau-moment
  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    setAutoLeft(null);
    if (editMode || !loaded) return;
    const auto = step === 'cue' ? flow.cue === 'auto' : step === 'gift' ? flow.gift === 'auto' : false;
    if (!auto) return;
    const secs = step === 'cue' ? flow.cueSeconds : flow.giftSeconds;
    const end = Date.now() + secs * 1000;
    setAutoLeft(secs);
    const iv = setInterval(() => {
      const l = Math.ceil((end - Date.now()) / 1000);
      if (l <= 0) {
        clearInterval(iv);
        nextRef.current(true);
      } else setAutoLeft(l);
    }, 250);
    return () => clearInterval(iv);
  }, [step, idx, round, editMode, loaded, flow.cue, flow.gift, flow.cueSeconds, flow.giftSeconds]);

  const key = `${act.id}-${round}`;
  const common = { players, onDone: onActDone, addPoints, addCorrect };

  if (!loaded) return <div className="show-root" />;

  let body: JSX.Element;
  if (shownStep === 'cue') body = <Cue key={key} act={act} onStart={editMode ? startTest : () => next()} locked={poemLocked} poemNo={plan.filter((a) => a.kind === 'poem' || a.id === 'spook').findIndex((a) => a.id === act.id) + 1} />;
  else if (shownStep === 'gift') body = <GiftMoment key={key} act={act} onNext={next} no={plan.filter((a) => a.gift).findIndex((a) => a.id === act.id) + 1} />;
  else if (shownStep === 'play' && act.kind === 'poem' && !editing)
    body = <div key={key} className="scene show-scene" />; // wordt meteen naar het voorleesscherm gezet
  else if (shownStep === 'play' && act.kind === 'poem')
    body = (
      <div key={key} className="scene show-scene">
        <div className="act-title">📜 Dit scherm is alleen een leesmoment (tab Voorlezen)</div>
      </div>
    );
  else {
    switch (act.kind) {
      case 'vote':
        body = <VoteAct key={key} act={act} {...common} />;
        break;
      case 'quiz':
        body = <QuizAct key={key} act={act} {...common} />;
        break;
      case 'tap':
        body = <TapAct key={key} act={act} {...common} />;
        break;
      case 'squash':
        body = <SquashAct key={key} act={act} {...common} />;
        break;
      case 'text':
        body = <TextAct key={key} act={act} {...common} />;
        break;
      case 'qr':
        body = <QrAct key={key} act={act} {...common} />;
        break;
      case 'wanted':
        body = <WantedAct key={key} act={act} {...common} />;
        break;
      case 'song':
        body = <SongAct key={key} act={act} {...common} />;
        break;
      case 'winners':
        body = <WinnersAct key={key} act={act} {...common} onDone={afterPlay} scores={scores} corrects={corrects} />;
        break;
      case 'afscheid':
        body = <AfscheidAct key={key} act={act} {...common} />;
        break;
      case 'bouwquiz':
        body = <BouwQuizIntro key={key} act={act} {...common} />;
        break;
      case 'anim':
        body = <AnimAct key={key} act={act} {...common} />;
        break;
      case 'handel':
        body = <HandelAct key={key} act={act} {...common} onProfit={addBudget} />;
        break;
      case 'finale':
        body = <FinaleAct key={key} act={act} {...common} onDone={afterPlay} scores={scores} budget={budget} />;
        break;
      default:
        body = <FinaleAct key={key} act={act as never} {...common} onDone={afterPlay} scores={scores} budget={budget} />;
    }
  }

  const shownBody: ReactNode = held ?? body;
  bodyRef.current = shownBody;

  // mini-HUD: pillen 1..10 en het bouwbudget
  return (
    <EditCtx.Provider value={{ editing, preview: editing, scope: shownStep, actId: act.id, edit, getLayout, setLayout, getFmt, setFmt, focus, setFocus }}>
    <div className="show-root">
      <div className={`show-body ${editMode ? 'edit' : ''}`}>{shownBody}</div>
      {veil && (
        <div key={veil.id} className="page-veil" aria-hidden="true">
          <motion.div className="pv-curtain pv-left" initial={{ x: '-101%' }} animate={{ x: ['-101%', '0%', '0%', '-101%'] }} transition={{ duration: TRANSITION_MS / 1000, times: [0, 0.3, 0.62, 1], ease: 'easeInOut' }} />
          <motion.div className="pv-curtain pv-right" initial={{ x: '101%' }} animate={{ x: ['101%', '0%', '0%', '101%'] }} transition={{ duration: TRANSITION_MS / 1000, times: [0, 0.3, 0.62, 1], ease: 'easeInOut' }} />
        </div>
      )}
      {!editMode && act.kind !== 'finale' && act.kind !== 'qr' && !(act.kind === 'handel' && shownStep === 'play') && (
        <div className="show-hud">
          <div className="show-pills">
            {plan.map((a, i) => {
              // nummer = werkelijke plek in de flow; de titel zegt wat er op dat scherm gebeurt
              const poemNo = plan.filter((x) => x.kind === 'poem' || x.id === 'spook').findIndex((x) => x.id === a.id) + 1;
              const label = a.kind === 'poem' ? `Lees gedicht ${poemNo} voor: ${a.title}` : a.id === 'spook' ? `Lees gedicht ${poemNo} voor + ${a.title}` : `${KIND_LABEL[a.kind] ? `${KIND_LABEL[a.kind]}: ` : ''}${a.title}`;
              return (
                <button key={a.id} className={`pill ${i === idx ? 'on' : i < idx ? 'done' : ''}`} onClick={() => go(i)} title={`${i + 1}. ${label}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {!editMode && (
        <div className="show-nav">
          <button onClick={navPrev} disabled={idx === 0 && step !== 'gift'} title="Vorige pagina (←)" aria-label="Vorige">◀</button>
          <button onClick={navNext} disabled={idx >= plan.length - 1 && step !== 'play'} title="Volgende pagina (→)" aria-label="Volgende">▶</button>
          <button onClick={goHome} className={homeAsk ? 'home-ask' : ''} title="Terug naar het begin (klik twee keer)" aria-label="Home">{homeAsk ? '?' : '🏠'}</button>
        </div>
      )}
      {hold && !editMode && (
        <button className="big-btn hold-btn" onClick={afterPlay}>
          ➜ Verder
        </button>
      )}
      {autoLeft !== null && !editMode && <div className="auto-pill">⏩ Automatisch door over {autoLeft}s</div>}
      {editMode && (
        <>
          <div className="edit-banner">✏️ BEWERK-MODUS</div>
          <FormatBar />
          <div className="edit-rail">
            {plan.map((a, i) => {
              const touched = !!cfg.acts[a.id] || !!cfg.layout[a.id];
              return (
                <div
                  key={a.id}
                  className={`rail-card ${i === idx ? 'on' : ''} ${dragging === i ? 'dragging' : ''} ${dropAt === i && dragging !== null ? 'drop-before' : ''} ${dropAt === i + 1 && i === plan.length - 1 && dragging !== null ? 'drop-after' : ''}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    setDragging(i);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    const r = e.currentTarget.getBoundingClientRect();
                    setDropAt(e.clientY < r.top + r.height / 2 ? i : i + 1);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragging !== null && dropAt !== null) move(dragging, dropAt > dragging ? dropAt - 1 : dropAt);
                    setDragging(null);
                    setDropAt(null);
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setDropAt(null);
                  }}
                  onClick={() => go(i)}
                  title={`${a.title} (sleep om te verplaatsen)`}
                >
                  <span className="rail-grip" aria-hidden>⠿</span>
                  <span className="rail-nr">{a.nr}</span>
                  {touched && <span className="rail-dot" title="Aangepast">●</span>}
                  <span className="rail-emoji">{a.emoji}</span>
                  <span className="rail-title">{a.title}</span>
                  <span className="rail-kind">{{ poem: 'gedicht', bouwquiz: 'quiz-intro', winners: 'slotpagina', afscheid: 'afscheid', qr: 'QR-code', wanted: 'wanted', song: 'liedje', anim: 'animatie', vote: 'stemmen', quiz: 'quiz', tap: 'schuren', squash: 'spinnen', text: 'tekst', handel: 'veiling (live)', finale: 'finale' }[a.kind]}{a.gift ? ` · ${a.gift.emoji}` : ''}</span>
                </div>
              );
            })}
          </div>
          <EditPanel act={act} ver={round} testing={testing} onEdit={(patch) => edit(act.id, patch)} onReset={() => reset(act.id)} onResetLayout={() => resetLayout(act.id)} flow={cfg.flow ?? {}} onGlobalFlow={(f) => update((c) => ({ ...c, flow: f }))} view={shownStep} onView={setEditView} saveState={saveState} server={server} onTest={startTest} onClose={() => onEditExit?.()} onDelete={removeAct} canDelete={plan.length > 1} removed={(cfg.hidden ?? []).map((id) => ({ id, title: PLAN.find((p) => p.id === id)?.title ?? id }))} onRestore={restoreAct} />
        </>
      )}
    </div>
    </EditCtx.Provider>
  );
}
