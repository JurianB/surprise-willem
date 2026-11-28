import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import Person from '../../components/Person';
import { sfx } from '../../sound';
import { PietHost, pushAct, useSpaceNext } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import SpookScene from './SpookScene';
import type { ActProps } from './types';

const GHOSTS = [
  { x: 120, y: 80, d: 0, s: 110 },
  { x: 520, y: 40, d: 0.7, s: 90 },
  { x: 900, y: 110, d: 1.4, s: 130 },
  { x: 1120, y: 30, d: 0.3, s: 100 },
  { x: 330, y: 200, d: 1.1, s: 80 },
];

function Spook() {
  return (
    <div className="anim-stage ghost">
      <motion.div className="anim-moon" animate={{ opacity: [0.8, 1, 0.8] }} transition={{ duration: 3, repeat: Infinity }}>🌕</motion.div>
      {GHOSTS.map((g, i) => (
        <motion.span
          key={i}
          className="anim-ghost"
          style={{ left: g.x, top: g.y, fontSize: g.s }}
          animate={{ y: [0, -30, 0], x: [0, i % 2 ? 40 : -40, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 3 + i * 0.4, repeat: Infinity, delay: g.d }}
        >
          👻
        </motion.span>
      ))}
      <motion.span className="anim-boe" animate={{ scale: [0, 1.4, 1, 0], opacity: [0, 1, 1, 0], rotate: [-10, 6, -4, 0] }} transition={{ duration: 3.6, repeat: Infinity, repeatDelay: 2 }}>
        BOE!
      </motion.span>
      <div className="anim-ground" />
      {/* Willem draait Miranda net op tijd om */}
      <motion.div className="anim-walkers" animate={{ x: [-80, 0, 0, 40, -80] }} transition={{ duration: 9, repeat: Infinity }}>
        <motion.span animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity }}>🚶‍♂️</motion.span>
        <motion.span animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}>🧥</motion.span>
        <motion.span animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}>🚶‍♀️</motion.span>
      </motion.div>
      <motion.div className="anim-beam" animate={{ rotate: [-8, 8, -8] }} transition={{ duration: 4, repeat: Infinity }} />
      <div className="anim-sign">🎃 Spooktocht Doetinchem</div>
    </div>
  );
}

const SOCKS = ['🧦', '🧦', '🧦', '🧦', '🧦', '🧦', '🧦'];
const COLORS = ['#ff4d6d', '#ffd23f', '#4cc9f0', '#7be07b', '#b388ff', '#ff9f1c', '#2ec4b6'];

function Socks() {
  return (
    <div className="anim-stage hospital">
      <div className="anim-sign hosp">🏥 SPOED · SEH</div>
      <motion.div className="anim-bed" animate={{ x: [-20, 20, -20] }} transition={{ duration: 5, repeat: Infinity }}>
        <Person mood="happy" skin="#e8b48a" hair="#3a2a1a" hairStyle="short" jacket="#2ec4b6" tie={null} shades={false} wave width={300} />
      </motion.div>
      {SOCKS.map((s, i) => (
        <motion.span
          key={i}
          className="anim-sock"
          style={{ left: 80 + i * 170, color: COLORS[i], filter: `hue-rotate(${i * 50}deg)` }}
          initial={{ y: -120 }}
          animate={{ y: [-120, 360, 330, 360], rotate: [0, i % 2 ? 40 : -40, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.45, ease: 'easeIn' }}
        >
          {s}
        </motion.span>
      ))}
      <svg className="anim-ecg" viewBox="0 0 400 80" preserveAspectRatio="none">
        <motion.polyline
          points="0,40 80,40 100,40 115,5 130,75 145,40 230,40 250,40 265,5 280,75 295,40 400,40"
          fill="none"
          stroke="#7be07b"
          strokeWidth="5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: [0, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      </svg>
      <motion.span className="anim-heart" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>❤️</motion.span>
    </div>
  );
}

/** Animatie-scherm (spooktocht, Happy Socks): beeld loopt terwijl het gedicht wordt voorgelezen. */
export default function AnimAct({ act, onDone }: ActProps<'anim'>) {
  const { preview } = useContext(EditCtx);
  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'wait', title: act.variant === 'ghost' ? 'Willem leest gedicht voor' : act.title, text: act.variant === 'ghost' ? '' : '🧦 Luister naar het gedicht…' });
    if (act.variant === 'ghost') sfx.boing();
  }, [act.id, act.title, act.variant]);
  useSpaceNext(onDone, !preview);

  if (act.variant === 'ghost') {
    return (
      <div className="scene show-scene anim-scene ghost spook-page">
        <SpookScene quiet={preview} />
        <Movable id="titel" className="act-title sp-title">
          <Editable actId={act.id} field="caption" value={act.caption} prefix={`${act.emoji} `} />
        </Movable>
        <Movable id="gedicht" className="sp-poemhead" style={{ position: 'absolute', left: '50%', top: '44%', zIndex: 12 }} baseTransform="translate(-50%, -50%)">
          <Editable actId={act.id} field="heading" value={act.heading || 'Lees gedicht 4 voor'} />
        </Movable>
        <Movable id="inhoud" className="anim-main sp-main">
          <div className="anim-cue sp-cue">
            <span>📜 Lees voor vanaf:</span>
            <b>“<Editable actId={act.id} field="cue" value={act.cue} />”</b>
          </div>
        </Movable>
        {!preview && (
          <Movable id="knop" className="show-next-wrap">
            <motion.button className="big-btn pulse" onClick={onDone} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              ✔ Voorgelezen, verder
            </motion.button>
          </Movable>
        )}
        <PietHost piet={act.piet} line={act.line} />
      </div>
    );
  }

  return (
    <div className={`scene show-scene anim-scene ${act.variant}`}>
      <Ambient />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="caption" value={act.caption} prefix={`${act.emoji} `} />
      </Movable>
      <Movable id="inhoud" className="anim-main">
        {(act.variant as string) === 'ghost' ? <Spook /> : <Socks />}
        <div className="anim-cue">
          <span>📜 Lees voor vanaf:</span>
          <b>“<Editable actId={act.id} field="cue" value={act.cue} />”</b>
        </div>
      </Movable>
      {!preview && (
        <Movable id="knop" className="show-next-wrap">
          <motion.button className="big-btn pulse" onClick={onDone} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            ✔ Voorgelezen, verder
          </motion.button>
        </Movable>
      )}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
