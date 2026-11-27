import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { ActArt, PietHost, PlayerFace, pushAct, useActMessages, useCountdown } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import type { ActProps } from './types';

interface Line {
  name: string;
  text: string;
}

export default function TextAct({ act, players, onDone, addPoints }: ActProps<'text'>) {
  const { preview } = useContext(EditCtx);
  const [lines, setLines] = useState<Line[]>([]);
  const counts = useRef<Record<string, number>>({});
  const [ended, setEnded] = useState(false);
  const left = useCountdown(act.seconds, !ended && !preview);
  const [exIdx, setExIdx] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setExIdx((i) => i + 1), 6000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'text', title: act.title, question: act.prompt, maxLines: act.maxLines, endsIn: act.seconds * 1000 });
  }, [act]);

  useActMessages(act.id, (name, payload) => {
    if (preview || ended || typeof payload !== 'string') return;
    const text = payload.trim().slice(0, 90);
    if (!text) return;
    const k = name.toLowerCase();
    if ((counts.current[k] ?? 0) >= act.maxLines) return;
    counts.current[k] = (counts.current[k] ?? 0) + 1;
    setLines((l) => [...l, { name, text }]);
    addPoints(name, 40);
    sfx.pop();
  });

  useEffect(() => {
    if (!ended && left === 0) setEnded(true);
  }, [left, ended]);
  useEffect(() => {
    if (!ended) return;
    pushAct({ id: act.id, kind: 'text', title: act.title, locked: true });
    sfx.fanfare();
    const t = setTimeout(onDone, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  const shown = lines.slice(-6);

  return (
    <div className="scene show-scene text">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>
      <Movable id="inhoud" className="mv-block"><motion.div className="notepad" initial={{ rotate: 4, y: 80, opacity: 0 }} animate={{ rotate: -1.5, y: 0, opacity: 1 }}>
        <div className="notepad-head">Ik mag nooit meer…</div>
        {shown.length === 0 && <div className="notepad-empty">{act.prompt}</div>}
        {shown.map((l, i) => (
          <motion.div key={`${l.name}-${i}-${l.text}`} className="notepad-line" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
            <span className="np-text">{l.text}</span>
            <span className="np-by">
              <PlayerFace name={l.name} players={players} size={40} />
            </span>
          </motion.div>
        ))}
      </motion.div></Movable>
      {act.examples && act.examples.length > 0 && (
        <Movable id="voorbeelden" className="examples">
          <div className="ex-head">💡 Voorbeeld</div>
          <motion.div key={exIdx} className="ex-line" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            {act.examples[exIdx % act.examples.length]}
          </motion.div>
        </Movable>
      )}
      <div className="q-foot text-foot">{ended ? '📓 Het blok is vol!' : `✍️ ${lines.length} regels · nog ${left}s`}</div>
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
