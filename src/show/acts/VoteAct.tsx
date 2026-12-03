import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { duckMusic, setSirenLevel, sfx, startSiren, stopSiren } from '../../sound';
import { burst } from '../../fx';
import { OptionsDelayBar, useOptionsDelay, ActArt, PietHost, pushAct, useActMessages, useCountdown } from '../ui';
import AutoButton from '../AutoButton';
import PlayerStatus from '../PlayerStatus';
import { EditCtx, Editable, Movable } from '../EditContext';
import type { ActProps } from './types';
import { StudioBackdrop, QuizStand } from '../Studio';

export function Poster(_: { reveal?: boolean }) {
  return (
    <motion.div className="wanted" initial={{ rotate: -14, scale: 0.4, opacity: 0 }} animate={{ rotate: -4, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }}>
      <div className="wanted-top">GEZOCHT</div>
      <div className="wanted-photo">
        <img src="./photos/willem-shades.jpg" alt="" onError={(e) => ((e.currentTarget.style.display = 'none'), undefined)} />
        <span>😎</span>
        <div className="police-lights" aria-hidden><i className="red" /><i className="blue" /></div>
      </div>
      <div className="wanted-name">WILLEM</div>
    </motion.div>
  );
}

export default function VoteAct({ act, players, onDone }: ActProps<'vote'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'ask' | 'reveal'>('ask');
  // Gezocht-pagina: zachte politiesirene op de achtergrond
  useEffect(() => {
    if (!act.poster || preview) return;
    startSiren();
    const unduck = duckMusic(); // op deze pagina alleen de sirene, geen achtergrondmuziek (ook niet bij het binnenkomen)
    return () => {
      stopSiren();
      unduck();
    };
  }, [act.poster, preview]);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const showOptsRef = useRef(true);
  const gated = !preview;
  const showOpts = useOptionsDelay(gated, (act.optDelay ?? 7) * 1000);
  const left = useCountdown(act.seconds, phase === 'ask' && !preview && showOpts, showOpts ? 1 : 0);

  // zodra de antwoorden er zijn: sirene 80% zachter
  useEffect(() => {
    if (!act.poster || preview || !showOpts) return;
    setSirenLevel(0.2);
  }, [act.poster, preview, showOpts]);

  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'vote', title: act.title, question: act.question, options: gated ? [] : act.options, endsIn: gated ? 0 : act.seconds * 1000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.id]);

  useEffect(() => {
    if (!gated || !showOpts) return;
    pushAct({ id: act.id, kind: 'vote', title: act.title, question: act.question, options: act.options, endsIn: act.seconds * 1000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOpts]);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'ask' || !showOptsRef.current || typeof payload !== 'number') return;
    if (!Number.isInteger(payload) || payload < 0 || payload >= act.options.length) return;
    setVotes((v) => ({ ...v, [name.toLowerCase()]: payload }));
    sfx.pop();
  });

  const voted = Object.keys(votes).length;
  useEffect(() => {
    if (phase === 'ask' && (left === 0 || (players.length > 0 && voted >= players.length))) setPhase('reveal');
  }, [left, voted, players.length, phase]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    pushAct({ id: act.id, kind: 'vote', title: act.title, question: act.question, options: act.options, locked: true });
    sfx.fanfare();
    burst(0.6, 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  showOptsRef.current = showOpts;
  const counts = act.options.map((_, i) => Object.values(votes).filter((v) => v === i).length);
  const max = Math.max(1, ...counts);

  return (
    <div className={`scene show-scene vote ${act.poster ? "has-poster" : ""} ${act.studio ? "studio-q" : ""}`}>
      {act.studio ? <StudioBackdrop /> : <Ambient />}
      {act.studio && <QuizStand left={showOpts ? (phase === "ask" ? left : 0) : act.seconds} />}
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>
      {act.poster && (
        <Movable id="poster" className="vote-poster">
          <Poster reveal={phase === 'reveal'} />
        </Movable>
      )}
      <Movable id="inhoud" className={`vote-main ${act.poster ? 'with-poster' : ''}`}>
        {(act.question.trim().toLowerCase() !== act.title.trim().toLowerCase() || preview) && <div className="q-text"><Editable actId={act.id} field="question" value={act.question} /></div>}
        <div className={act.options.length > 2 ? `opt-grid ${act.options.length > 6 ? 'many' : act.options.length > 4 ? 'mid' : ''}` : ''}>
        {showOpts && act.options.map((o, i) => (
          <motion.div key={o} initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }} className={`opt-row ${phase === 'reveal' && counts[i] === max && max > 0 ? 'win' : ''}`}>
            <div className="opt-label">{o}</div>
            <div className="opt-bar">
              <div className="opt-fill" style={{ transform: `scaleX(${Math.max(0.02, counts[i] / max)})` }} />
            </div>
            <div className="opt-count">{counts[i]}</div>
          </motion.div>
        ))}
        </div>
        {showOpts && <PlayerStatus players={players} answered={new Set(Object.keys(votes))} />}
        {phase === 'reveal' && <div className="q-foot">{act.reveal}</div>}
      </Movable>
      {phase === 'reveal' && !preview && (
        <Movable id="knop" className="show-next-wrap">
          <AutoButton seconds={8} onDone={onDone}>➜ Verder</AutoButton>
        </Movable>
      )}
      {gated && <OptionsDelayBar ms={(act.optDelay ?? 7) * 1000} show={showOpts} />}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
