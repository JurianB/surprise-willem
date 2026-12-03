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

const RULE0 = 164; // y van de eerste lijn in het SVG-papier
const PITCH = 36; // afstand tussen de lijnen
const ROW_FACE = 32;
// leesbare inktkleuren op het crème papier (allemaal ruim voldoende contrast); elke speler houdt zijn eigen kleur
const INK = ['#c62828', '#1565c0', '#2e7d32', '#6a1b9a', '#bf360c', '#00838f', '#ad1457', '#5d4037', '#8a6d00', '#303f9f', '#546e7a', '#33691e'];
const ROWS = 22; // 11 spelers x 2 tips

/** Notitieblok (SVG-papier met regels) waarop de tips met de avatar ervoor van boven naar beneden komen te staan. */
function Notepad({ act, players, lines, left, ended }: { act: ActProps<'text'>['act']; players: ActProps<'text'>['players']; lines: Line[]; left: number; ended: boolean }) {
  // het blok scrolt mee: altijd de nieuwste regels in beeld
  const offset = Math.max(0, lines.length - ROWS);
  const shown = lines.slice(offset);
  // kleur per speler: op volgorde van de spelerslijst (stabiel), niet op volgorde van insturen
  const inkOf = (name: string) => {
    const i = players.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
    return INK[(i < 0 ? name.length : i) % INK.length];
  };
  return (
    <div className="scene show-scene text blok">
      <Ambient />
      <Movable id="inhoud" className="blok-wrap"><div className="blok-scale">
        <motion.div className="blok-pad" initial={{ rotate: 5, y: 120, opacity: 0 }} animate={{ rotate: -1.4, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 16 }}>
          <svg className="blok-svg" viewBox="0 0 1380 1000" aria-hidden="true">
            <defs>
              <linearGradient id="blok-paper" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fffdf0" />
                <stop offset="1" stopColor="#fff6c9" />
              </linearGradient>
            </defs>
            <rect x="14" y="30" width="1352" height="960" rx="22" fill="rgba(0,0,0,.25)" />
            <rect x="0" y="20" width="1352" height="960" rx="22" fill="url(#blok-paper)" />
            <rect x="0" y="20" width="1352" height="104" rx="22" fill="#d84a3a" />
            <rect x="0" y="90" width="1352" height="34" fill="#d84a3a" />
            {Array.from({ length: ROWS }).map((_, i) => (
              <line key={i} x1="28" x2="1324" y1={RULE0 + i * PITCH} y2={RULE0 + i * PITCH} stroke="#9ec5e8" strokeWidth="2.5" />
            ))}
            <line x1="150" x2="150" y1="124" y2="980" stroke="#e8756a" strokeWidth="3" />
            {Array.from({ length: 14 }).map((_, i) => (
              <g key={i}>
                <rect x={70 + i * 92} y="2" width="14" height="52" rx="7" fill="#444" />
                <rect x={72 + i * 92} y="4" width="10" height="46" rx="5" fill="#bbb" />
              </g>
            ))}
          </svg>
          <div className="blok-head">
            <span className="blok-title">📓 Willem, vergeet niet…</span>
            <span className="blok-count">{ended ? 'Het blok is klaar!' : `✍️ ${lines.length} · nog ${left}s`}</span>
          </div>
          {shown.length === 0 && <div className="blok-empty">Stuur via je telefoon een aantal dingen die Willem niet mag vergeten!</div>}
          {shown.map((l, i) => (
            <motion.div key={`${offset + i}-${l.name}-${l.text}`} className="blok-row" initial={{ x: -40, opacity: 0, top: RULE0 + i * PITCH - PITCH }} animate={{ x: 0, opacity: 1, top: RULE0 + i * PITCH - PITCH }} transition={{ duration: 0.35 }}>
              <span className="blok-face" style={{ boxShadow: `0 0 0 2px ${inkOf(l.name)}` }}><PlayerFace name={l.name} players={players} size={ROW_FACE} /></span>
              <span className="blok-name" style={{ color: inkOf(l.name) }}>{l.name}</span>
              <span className="blok-text" style={{ color: inkOf(l.name) }}>{l.text}</span>
            </motion.div>
          ))}
        </motion.div>
      </div></Movable>
    </div>
  );
}

export default function TextAct({ act, players, onDone, addPoints }: ActProps<'text'>) {
  const { preview } = useContext(EditCtx);
  const blok = act.variant === 'blok';
  const playersRef = useRef(players);
  playersRef.current = players;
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
    const text = payload.trim().slice(0, blok ? 60 : 90);
    if (!text) return;
    const k = name.toLowerCase();
    if ((counts.current[k] ?? 0) >= act.maxLines) return;
    counts.current[k] = (counts.current[k] ?? 0) + 1;
    setLines((l) => [...l, { name, text }]);
    if (!blok) addPoints(name, 40); // tips op het blok zijn gratis en optioneel
    sfx.pop();
  });

  // het blok is klaar zodra iedereen die er nog is zijn volle aantal tips heeft gestuurd (wie z'n telefoon even weg heeft telt niet mee)
  useEffect(() => {
    if (!blok || ended || preview) return;
    const active = players.filter((p) => !p.away);
    if (active.length === 0 || !active.every((p) => (counts.current[p.name.toLowerCase()] ?? 0) >= act.maxLines)) return;
    const t = setTimeout(() => setEnded(true), 1800);
    return () => clearTimeout(t);
  }, [lines, players, blok, ended, preview, act.maxLines]);

  useEffect(() => {
    if (!ended && left === 0) setEnded(true);
  }, [left, ended]);
  useEffect(() => {
    if (!ended) return;
    pushAct({ id: act.id, kind: 'text', title: act.title, locked: true });
    if (blok) {
      onDone(); // de pagina staat precies de ingestelde tijd in beeld en gaat dan vanzelf door
      return;
    }
    sfx.fanfare();
    const t = setTimeout(onDone, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  const shown = lines.slice(-6);

  if (blok) return <Notepad act={act} players={players} lines={lines} left={left} ended={ended} />;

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
