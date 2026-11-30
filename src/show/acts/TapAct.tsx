import { useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useAnimationFrame, useMotionValue } from 'framer-motion';
import AutoButton from '../AutoButton';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { burst } from '../../fx';
import { ActArt, PietHost, PlayerFace, pushAct, useActMessages, useCountdown } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import SanderIcon from '../../components/SanderIcon';
import MediaPlayer from '../MediaPlayer';
import { useTrack } from '../useTrack';
import type { ActProps } from './types';

type Phase = 'ready' | 'go' | 'done';

export default function TapAct({ act, players, onDone, addPoints }: ActProps<'tap'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<Phase>(preview ? 'go' : 'ready');
  const [ready, setReady] = useState(3);
  // korte teamintroductie (versus): eerst zien wie in welk team zit, dán de muziek en het spel
  const hasIntro = act.mode === 'versus' && !preview;
  const [intro, setIntro] = useState(hasIntro);
  // teamdraft: spelers komen één voor één in beeld en worden in een team geplaatst
  const [spot, setSpot] = useState<string | null>(null); // wie staat nu in de spotlight
  const [placed, setPlaced] = useState(0); // hoeveel spelers zijn al in een team geplaatst
  const placedRef = useRef(0);
  const order = useRef<string[] | null>(null);
  const playersRef = useRef(players);
  playersRef.current = players;
  const phaseRef = useRef<Phase>('ready');
  phaseRef.current = phase;
  const [taps, setTaps] = useState<Record<string, number>>({});
  const tapsRef = useRef(taps);
  tapsRef.current = taps;
  const left = useCountdown(act.seconds, phase === 'go' && !preview, phase);
  const teamOf = useRef<Record<string, number>>({});
  const track = useTrack(act.audio ? '' : act.song ?? '', act.song ?? '', act.audio) // eigen mp3 gaat voor iTunes;

  // team-indeling: afwisselend op volgorde van de spelers
  const teamFor = (name: string): number => {
    const k = name.toLowerCase();
    if (teamOf.current[k] === undefined) {
      teamOf.current[k] = act.mode === 'coop' ? 0 : Object.keys(teamOf.current).length % act.teams.length;
    }
    return teamOf.current[k];
  };
  // de draft bepaalt zelf wie in welk team komt (op het moment dat hij start), dus tot dan niets indelen
  const makeOrder = () => {
    const names = playersRef.current.map((p) => p.name);
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    order.current = names;
    names.forEach((n) => teamFor(n)); // afwisselend, in draft-volgorde
  };
  useEffect(() => {
    if (hasIntro && order.current === null) return;
    players.forEach((p) => teamFor(p.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players]);

  const teamMap = (): Record<string, number> => {
    playersRef.current.forEach((p) => teamFor(p.name));
    return { ...teamOf.current };
  };
  // tijdens de draft zien telefoons alleen het team van spelers die al geplaatst zijn
  const draftMap = (): Record<string, number> => {
    if (!order.current) return {};
    const all = { ...teamOf.current };
    const out: Record<string, number> = {};
    order.current.slice(0, placedRef.current).forEach((n) => { out[n.toLowerCase()] = all[n.toLowerCase()]; });
    return out;
  };
  const pushRub = (extra: Partial<Parameters<typeof pushAct>[0]>) =>
    pushAct({ id: act.id, kind: 'rub', title: act.title, question: act.prompt, teams: act.teams, teamOf: extra.teamIntro ? draftMap() : teamMap(), endsIn: 0, ...extra });

  // teamdraft (telefoons: "Jij zit in Team …" pas als je geplaatst bent) → aftellen 3-2-1 → spel met muziek
  useEffect(() => {
    if (preview) return;
    pushRub(hasIntro ? { teamIntro: true } : {});
    let n = 3;
    let iv: ReturnType<typeof setInterval> | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
    const countdown = () => {
      setIntro(false);
      setReady(3);
      pushRub({}); // telefoons: intro weg, nu "Wacht… 3-2-1"
      sfx.tick(3);
      iv = setInterval(() => {
        n -= 1;
        setReady(n);
        if (n <= 0) {
          clearInterval(iv);
          setPhase('go');
          sfx.boing();
          pushRub({ endsIn: act.seconds * 1000 });
        } else sfx.tick(n);
      }, 1000);
    };
    const SPOT = 1000; // zo lang staat een speler in de spotlight
    const GAP = 450; // pauze voor de volgende
    const draft = (i: number) => {
      if (i === 0 && !order.current) makeOrder();
      const names = order.current ?? [];
      if (i >= names.length) {
        setSpot(null);
        later(countdown, 1600); // laatste is geplaatst → even laten bezinken, dan pas 3-2-1
        return;
      }
      setSpot(names[i]);
      sfx.tick(1);
      later(() => {
        placedRef.current = i + 1;
        setPlaced(i + 1);
        setSpot(null);
        sfx.boing();
        pushRub({ teamIntro: true }); // nu pas ziet deze speler op de telefoon in welk team hij zit
        later(() => draft(i + 1), GAP);
      }, SPOT);
    };
    // de gordijn-transitie duurt 2s; daarna 1,6s "Wie zit in welk team?" en dan de draft
    later(() => (hasIntro ? draft(0) : countdown()), hasIntro ? 3600 : 2000);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'go' || typeof payload !== 'number') return;
    const n = Math.max(0, Math.min(12, Math.floor(payload))); // max 12 tikken per bericht
    if (!n) return;
    teamFor(name);
    setTaps((t) => ({ ...t, [name]: (t[name] ?? 0) + n }));
  });

  const teamScore = act.teams.map((_, ti) =>
    Object.entries(taps).reduce((sum, [n, c]) => (teamFor(n) === ti ? sum + c : sum), 0),
  );
  const weighted = teamScore.map((s, i) => s * (act.handicap?.[i] ?? 1));
  const total = teamScore.reduce((a, b) => a + b, 0);
  const goal = act.goal ?? 0;
  const coopWon = act.mode === 'coop' && total >= goal;

  useEffect(() => {
    if (phase === 'go' && (left === 0 || coopWon)) setPhase('done');
  }, [left, coopWon, phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    pushAct({ id: act.id, kind: 'rub', title: act.title, teams: act.teams, locked: true });
    const winTeam = act.mode === 'versus' ? (weighted[0] >= weighted[1] ? 0 : 1) : coopWon ? 0 : -1;
    for (const [n, c] of Object.entries(taps)) {
      const won = act.mode === 'coop' ? coopWon : teamFor(n) === winTeam;
      addPoints(n, Math.min(150, Math.round(c / 2)) + (won ? 100 : 0));
    }
    if (winTeam >= 0) {
      sfx.fanfare();
      burst(0.5, 0.5);
    } else sfx.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const top = Object.entries(taps)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const wmax = Math.max(1, ...weighted);
  const winTeam = weighted[0] >= weighted[1] ? 0 : 1;
  const emoji = act.art === 'spiders' ? '🕷️' : '🛠️';
  const sanding = act.art === 'sander' && phase === 'go';
  const sanderSpeed = Math.max(0.22, 0.9 - total / 500); // hoe meer geschuurd, hoe sneller de machine
  // vloeiende heen-en-weer beweging (sinus); snelheid loopt geleidelijk op zodat er nooit een schok in zit
  const sx = useMotionValue(0);
  const sPhase = useRef(0);
  const sSpeed = useRef((2 * Math.PI) / 1.8);
  useAnimationFrame((_, delta) => {
    if (!sanding) return;
    const target = (2 * Math.PI) / (sanderSpeed * 2);
    sSpeed.current += (target - sSpeed.current) * Math.min(1, delta / 400);
    sPhase.current += (sSpeed.current * delta) / 1000;
    sx.set(Math.sin(sPhase.current) * 170);
  });
  useEffect(() => {
    if (!sanding) animate(sx, 0, { duration: 0.6, ease: 'easeOut' });
  }, [sanding, sx]);

  return (
    <div className="scene show-scene tap">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>

      {phase === 'ready' && intro && (
        <Movable id="inhoud" className="tap-intro">
          <div className="tap-intro-kicker">Wie zit in welk team?</div>
          <div className="tap-intro-teams">
            {[0, 1].map((ti) => (
              <div key={ti} className={`tap-intro-team t${ti}`}>
                <div className="tap-intro-name">{act.teams[ti]}</div>
                <div className="tap-intro-faces">
                  {(order.current ?? []).slice(0, placed).filter((n) => teamFor(n) === ti).map((n) => (
                    <motion.span key={n} className="tap-intro-face" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.25 }}>
                      <PlayerFace name={n} players={players} size={84} />
                      <em>{n}</em>
                    </motion.span>
                  ))}
                </div>
              </div>
            ))}
            <div className="tap-spot">
              <AnimatePresence>
                {spot && (
                  <motion.div
                    key={spot}
                    className="tap-spot-card"
                    initial={{ scale: 0.2, opacity: 0, y: 40 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ x: teamFor(spot) === 0 ? -520 : 520, y: -20, scale: 0.4, opacity: 0.2, transition: { duration: 0.45, ease: 'easeIn' } }}
                    transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                  >
                    <PlayerFace name={spot} players={players} size={200} />
                    <em>{spot}</em>
                  </motion.div>
                )}
              </AnimatePresence>
              {!spot && placed < (order.current?.length ?? 0) && <div className="tap-spot-hint">?</div>}
            </div>
          </div>
        </Movable>
      )}

      {phase === 'ready' && !intro && (
        <Movable id="inhoud" className="tap-ready">
          <div className="q-text"><Editable actId={act.id} field="prompt" value={act.prompt} /></div>
          <motion.div key={ready} className="tap-count" initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            {ready}
          </motion.div>
        </Movable>
      )}

      {phase !== 'ready' && (
        <Movable id="inhoud" className={`tap-main ${act.art === 'sander' ? 'sand' : ''}`}>
          {act.art === 'sander' && (
            <div className="sander-stage">
              <motion.div className="sander-tool" style={{ x: sx }}>
                <motion.span style={{ display: 'block' }} animate={sanding ? { y: [0, -2, 0] } : undefined} transition={{ duration: 0.09, repeat: Infinity }}><SanderIcon size={120} /></motion.span>
              </motion.div>
              <div className="sander-plank" />
              {sanding && Array.from({ length: 6 }).map((_, i) => (
                <motion.span key={i} className="sander-dust" style={{ left: `${30 + i * 8}%` }} animate={{ y: [0, -70], opacity: [1, 0], x: [0, (i % 2 ? 1 : -1) * 30] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12 }}>
                  ✨
                </motion.span>
              ))}
            </div>
          )}
          {act.mode === 'versus' ? (
            <div className="tap-versus">
              {act.teams.map((t, i) => (
                <div key={t} className={`tap-team ${phase === 'done' && winTeam === i ? 'win' : ''}`}>
                  <div className="tap-team-name">{t}</div>
                  <div className="tap-bar">
                    <motion.div animate={{ height: `${(weighted[i] / wmax) * 100}%` }} transition={{ type: 'spring', stiffness: 140, damping: 16 }}>
                      <span>{emoji}</span>
                    </motion.div>
                  </div>
                  <div className="tap-score">{act.art === 'sander' ? `${(teamScore[i] / 100).toFixed(1)} planken` : teamScore[i]}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="tap-coop">
              <div className="tap-spiders">
                {Array.from({ length: Math.max(0, Math.min(40, Math.ceil(((goal - total) / goal) * 40))) }).map((_, i) => (
                  <motion.span key={i} animate={{ y: [0, -10, 0], rotate: [-10, 10, -10] }} transition={{ duration: 0.8 + (i % 5) * 0.15, repeat: Infinity }}>
                    {emoji}
                  </motion.span>
                ))}
                {coopWon && <div className="tap-clear">🔦 Spinvrij!</div>}
              </div>
              <div className="opt-bar big">
                <div style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} />
              </div>
              <div className="tap-score">
                {Math.min(total, goal)} / {goal} weggemept
              </div>
            </div>
          )}
          <div className="tap-top">
            {top.map(([n, c]) => (
              <div key={n} className="tap-top-row">
                <PlayerFace name={n} players={players} size={52} /> <b>{n}</b> <span>{act.art === 'sander' ? `${(c / 100).toFixed(1)} pl.` : c}</span>
              </div>
            ))}
          </div>
          <div className="q-foot">{phase === 'go' ? `⏱ nog ${left}s` : act.mode === 'versus' ? `${act.teams[winTeam]} wint!` : coopWon ? 'Allemaal gemept!' : 'Net niet… de spinnen winnen 🕸️'}</div>
        </Movable>
      )}
      {phase !== 'ready' && (act.song || act.audio) && (
        <Movable id="muziek" className="tap-music">
          <MediaPlayer src={track.src} title={track.preview?.trackName ?? act.song ?? ''} artist={track.preview?.artistName ?? ''} art={track.preview?.artworkUrl} loading={track.loading} autoPlay={!preview} compact fadeOutMs={phase === 'done' ? 5000 : undefined} />
        </Movable>
      )}
      {phase === 'done' && !preview && (
        <Movable id="knop" className="show-next-wrap">
          <AutoButton seconds={5} onDone={onDone}>➜ Verder</AutoButton>
        </Movable>
      )}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
