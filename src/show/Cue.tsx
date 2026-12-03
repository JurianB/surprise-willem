import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../components/Ambient';
import type { Act } from './plan';
import { ActArt, PietHost, pushAct } from './ui';
import { softenMusic } from '../sound';
import { Editable, EditCtx, Movable } from './EditContext';

/** Voorleesmoment: het gedicht staat op papier, de tv geeft aan waar je moet beginnen. */
export default function Cue({ act, onStart, poemNo = 1, locked = false }: { act: Act; onStart: () => void; poemNo?: number; locked?: boolean }) {
  const { editing } = useContext(EditCtx);
  const poem = act.kind === 'poem';
  useEffect(() => {
    pushAct({ id: `${act.id}-cue`, kind: 'wait', title: poem ? 'Willem leest gedicht voor' : act.title, text: poem ? '' : 'Luister naar het gedicht 📜' });
  }, [act.id, act.title]);

  // tijdens het voorlezen de achtergrondmuziek 70% zachter (met fade)
  useEffect(() => {
    if (!poem || editing) return;
    return softenMusic(0.3);
  }, [poem, editing]);

  if (poem) {
    // generiek gedichtscherm: alleen "lees gedicht N voor" en daarna op Verder klikken
    return (
      <div className="scene show-scene cue poem-cue">
        <Ambient />
        <Movable id="inhoud" className="mv-block"><motion.div className="cue-page poem-page" initial={{ scale: 0.7, rotate: -6, opacity: 0 }} animate={{ scale: 1, rotate: -2, opacity: 1 }}>
          <div className="poem-icon">📜</div>
          <div className="poem-head"><Editable actId={act.id} field="heading" value={act.heading || `Lees gedicht ${poemNo} voor`} /></div>
          <div className="poem-hint"><Editable actId={act.id} field="hint" value={act.hint || "Klik daarna op 'Gedicht gelezen'"} /></div>
        </motion.div></Movable>
        {!editing && <Movable id="knop" className="show-next-wrap"><motion.button className={`big-btn ${locked ? 'locked' : 'pulse'}`} disabled={locked} onClick={onStart} whileHover={locked ? undefined : { scale: 1.05 }} whileTap={locked ? undefined : { scale: 0.95 }}>✔ Gedicht gelezen</motion.button></Movable>}
      </div>
    );
  }

  return (
    <div className="scene show-scene cue">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="inhoud" className="mv-block"><motion.div className="cue-page" initial={{ scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }}>
        <div className="cue-nr">📜 Pagina {act.nr}</div>
        <div className="cue-title">
          <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
        </div>
        <div className="cue-hint">Lees voor vanaf:</div>
        <div className="cue-line"><Editable actId={act.id} field="cue" value={act.cue} prefix="“" suffix="”" /></div>
      </motion.div></Movable>
      <PietHost piet={act.piet} line={act.line} />
      {!(editing && poem) && <Movable id="knop" className="show-next-wrap"><motion.button className="big-btn pulse" onClick={onStart} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        {editing ? '▶ Test dit onderdeel' : poem ? <>✔ Voorgelezen, verder</> : <>▶ Voorgelezen, start!</>}
      </motion.button></Movable>}
    </div>
  );
}
