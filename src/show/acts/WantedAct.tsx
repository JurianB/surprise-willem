import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { burst } from '../../fx';
import { ActArt, PlayerFace, pushAct, useActMessages, useCountdown, useSpaceNext } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import AutoButton from '../AutoButton';
import type { ActProps } from './types';

/** Wanted-poster met Willem (zwart-wit, zonnebril); bewust zonder hints over het antwoord. */
function WantedPoster() {
  return (
    <motion.div className="wp" initial={{ rotate: -12, scale: 0.4, opacity: 0 }} animate={{ rotate: -3, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }}>
      <div className="wp-top">GEZOCHT</div>
      <div className="wp-photo">
        <img src="./photos/willem-shades.jpg" alt="Willem" onError={(e) => ((e.currentTarget.style.display = 'none'), undefined)} />
        <span>😎</span>
      </div>
      <div className="wp-name">WILLEM</div>
    </motion.div>
  );
}

interface Note {
  name: string;
  text: string;
  rot: number;
}

/** Wanted-poster met zonnebril: iedereen typt zelf waarom Willem gezocht wordt, daarna het antwoord. */
export default function WantedAct({ act, players, onDone, addPoints }: ActProps<'wanted'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'ask' | 'reveal'>('ask');
  const [notes, setNotes] = useState<Note[]>([]);
  const counts = useRef<Record<string, number>>({});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const left = useCountdown(act.seconds, phase === 'ask' && !preview);

  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'text', title: act.title, question: act.question, maxLines: act.maxLines, endsIn: act.seconds * 1000 });
  }, [act]);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'ask' || typeof payload !== 'string') return;
    const text = payload.trim().slice(0, 60);
    if (!text) return;
    const k = name.toLowerCase();
    if ((counts.current[k] ?? 0) >= act.maxLines) return;
    counts.current[k] = (counts.current[k] ?? 0) + 1;
    setNotes((n) => [...n, { name, text, rot: ((n.length * 37) % 13) - 6 }]);
    addPoints(name, 20);
    sfx.pop();
  });

  const answered = Object.keys(counts.current).length;
  useEffect(() => {
    if (phase === 'ask' && (left === 0 || (players.length > 0 && answered >= players.length))) setPhase('reveal');
  }, [left, answered, players.length, phase]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    pushAct({ id: act.id, kind: 'text', title: act.title, locked: true });
    sfx.fanfare();
    burst(0.5, 0.5);
  }, [phase]);

  // na de onthulling bepaalt de voorlezer wanneer het gedicht verder gaat
  useSpaceNext(onDone, phase === 'reveal' && !preview);

  const allIn = players.length > 0 && answered >= players.length; // iedereen heeft geantwoord
  const shown = notes.slice(-10);
  return (
    <div className="scene show-scene wanted-scene">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>
      <div className="wanted-row">
        <Movable id="poster" className="wanted-left">
          <WantedPoster />
        </Movable>
      <Movable id="inhoud" className="wanted-main">
        <div className="wanted-intro"><Editable actId={act.id} field="intro" value={act.intro} /></div>
        <div className="q-text"><Editable actId={act.id} field="question" value={act.question} /></div>
        <div className="wanted-notes">
          {shown.length === 0 && phase === 'ask' && <div className="notepad-empty">✍️ Typ jouw antwoord op je telefoon…</div>}
          {shown.map((n, i) => (
            <motion.div key={`${n.name}-${i}`} className="postit" style={{ rotate: n.rot }} initial={{ scale: 0, y: -60 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
              <span>{n.text}</span>
              <PlayerFace name={n.name} players={players} size={36} />
            </motion.div>
          ))}
        </div>
        <div className="q-foot">
          {phase === 'ask' ? (
            `🕵️ ${notes.length} antwoorden · nog ${left}s`
          ) : (
            <motion.div className="wanted-answer" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <Editable actId={act.id} field="reveal" value={act.reveal} />
            </motion.div>
          )}
        </div>
      </Movable>
      </div>
      {phase === 'reveal' && !preview && (
        <Movable id="knop" className="show-next-wrap">
          {allIn ? (
            <AutoButton seconds={10} onDone={onDone}>➜ Verder</AutoButton>
          ) : (
            <button className="big-btn pulse" onClick={onDone}>➜ Verder</button>
          )}
        </Movable>
      )}
    </div>
  );
}
