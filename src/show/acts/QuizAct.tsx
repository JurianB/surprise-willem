import { playFaded } from '../fade';
import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { burst } from '../../fx';
import AutoButton from '../AutoButton';
import PlayerStatus from '../PlayerStatus';
import { Poster } from './VoteAct';
import { OptionsDelayBar, useOptionsDelay, ActArt, PietHost, PlayerFace, pushAct, useActMessages, useCountdown } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import type { ActProps } from './types';
import { StudioBackdrop, QuizStand } from '../Studio';
import { optLetter } from '../../lib/optLetter';

interface Ans {
  name: string;
  i: number;
  ms: number;
}

export default function QuizAct({ act, players, onDone, addPoints, addCorrect }: ActProps<'quiz'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'ask' | 'reveal'>('ask');
  const [answers, setAnswers] = useState<Record<string, Ans>>({});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const startedAt = useRef(Date.now());
  const showOptsRef = useRef(true);
  // eerst 7 seconden alleen (intro en) vraag; daarna verschijnen de antwoorden op tv én telefoons en start de tijd
  const gated = !preview;
  const showOpts = useOptionsDelay(gated, (act.optDelay ?? 7) * 1000);
  const left = useCountdown(act.seconds, phase === 'ask' && !preview && showOpts, showOpts ? 1 : 0);

  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'quiz', title: act.title, question: act.question, options: gated ? [] : act.options, endsIn: gated ? 0 : act.seconds * 1000 });
    // eigen mp3 als hint (bijv. refrein): speelt tijdens de vraag, stil als het bestand er niet is
    let audio: HTMLAudioElement | null = null;
    let fx: { stop: () => void } | null = null;
    if (act.audio) {
      audio = new Audio(act.audio);
      fx = playFaded(audio, 0.85);
    }
    return () => fx?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.id]); // alleen bij een nieuwe vraag: een herlaadde config mag de telefoons niet terugzetten naar 'kijk naar de tv'

  useEffect(() => {
    if (!gated || !showOpts) return;
    startedAt.current = Date.now(); // snelheidsbonus telt vanaf het tonen van de antwoorden
    pushAct({ id: act.id, kind: 'quiz', title: act.title, question: act.question, options: act.options, endsIn: act.seconds * 1000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOpts]);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'ask' || !showOptsRef.current || typeof payload !== 'number') return;
    if (!Number.isInteger(payload) || payload < 0 || payload >= act.options.length) return;
    const key = name.toLowerCase();
    setAnswers((a) => (a[key] ? a : { ...a, [key]: { name, i: payload, ms: Date.now() - startedAt.current } }));
    sfx.pop();
  });

  const answered = Object.keys(answers).length;
  useEffect(() => {
    if (phase === 'ask' && (left === 0 || (players.length > 0 && answered >= players.length))) setPhase('reveal');
  }, [left, answered, players.length, phase]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    pushAct({ id: act.id, kind: 'quiz', title: act.title, question: act.question, options: act.options, correct: act.correct, locked: true });
    const right = Object.values(answers).filter((a) => a.i === act.correct);
    // 100 punten voor goed, plus snelheidsbonus
    for (const a of right) addCorrect(a.name);
    for (const a of right) addPoints(a.name, 100 + Math.max(0, Math.round((act.seconds * 1000 - a.ms) / 200)));
    if (right.length > 0) {
      sfx.fanfare();
      burst(0.5, 0.5);
    } else sfx.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  showOptsRef.current = showOpts;
  const counts = act.options.map((_, i) => Object.values(answers).filter((a) => a.i === i).length);
  const max = Math.max(1, ...counts);
  const right = Object.values(answers).filter((a) => a.i === act.correct);

  return (
    <div className={`scene show-scene vote quiz ${act.poster ? 'no-piet has-poster' : ''} ${act.studio ? 'studio-q' : ''}`}>
      {act.studio ? <StudioBackdrop /> : <Ambient />}
      {act.studio && <QuizStand left={showOpts ? (phase === 'ask' ? left : 0) : act.seconds} />}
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
        {act.intro && (
          <motion.div
            className={`quiz-intro ${showOpts ? 'small' : ''}`}
            initial={{ opacity: 0, scale: 0.6, y: 80 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 13 }}
          >
            <motion.div animate={{ scale: [1, 1.025, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}>
              <Editable actId={act.id} field="intro" value={act.intro} prefix="🔧 " />
            </motion.div>
          </motion.div>
        )}
        {((act.question.trim() !== '' && act.question.trim().toLowerCase() !== act.title.trim().toLowerCase()) || preview) && <div className="q-text"><Editable actId={act.id} field="question" value={act.question} /></div>}
        <div className={act.options.length > 2 ? `opt-grid ${act.options.length > 6 ? 'many' : act.options.length > 4 ? 'mid' : ''}` : ''}>
        {showOpts && act.options.map((o, i) => (
          <motion.div key={o} className={`opt-row ${phase === 'reveal' ? (i === act.correct ? 'win' : 'lose') : ''}`} initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }}>
            <div className="opt-label">
              <span className="opt-letter">{optLetter(i)}</span> {o}
            </div>
            <div className="opt-bar">
              <div className="opt-fill" style={{ transform: `scaleX(${Math.max(0.02, counts[i] / max)})` }} />
            </div>
            <div className="opt-count">{counts[i]}</div>
          </motion.div>
        ))}
        </div>
        {showOpts && (
          <PlayerStatus players={players} answered={new Set(Object.keys(answers))} winners={new Set(right.map((a) => a.name.toLowerCase()))} reveal={phase === 'reveal'} />
        )}
        {phase === 'reveal' && <div className="q-foot">{act.explain}</div>}
      </Movable>
      {phase === 'reveal' && !preview && (
        <Movable id="knop" className="show-next-wrap">
          <AutoButton seconds={8} onDone={onDone}>➜ Verder</AutoButton>
        </Movable>
      )}
      {gated && <OptionsDelayBar ms={(act.optDelay ?? 7) * 1000} show={showOpts} />}
      {!act.poster && <PietHost piet={act.piet} line={act.line} />}
    </div>
  );
}
