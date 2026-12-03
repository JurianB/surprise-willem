import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { audioHeldMs, sfx } from '../../sound';
import { setBobLevel, startBob } from '../bobMusic';
import { StudioBackdrop, QuizStand } from '../Studio';
import { OptionsDelayBar, pushAct, useCountdown } from '../ui';
import { Editable, Movable } from '../EditContext';
import type { ActProps } from './types';

/** Introscherm van de Bouwwoordenschatquiz: studio, Bob-de-Bouwer-thema (eigen mp3, met fades) en Willem achter zijn standje. */
export default function BouwQuizIntro({ act, onDone }: ActProps<'bouwquiz'>) {
  // tekstpagina (bv. voor de muurvarken-vraag): geen muziek, na `autoSeconds` seconden vanzelf door
  const timed = !!act.autoSeconds;
  const left = useCountdown(act.autoSeconds ?? 0, timed, 0);
  useEffect(() => {
    if (timed && left === 0) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const [ready, setReady] = useState(false); // de startknop is de eerste 10 seconden uitgeschakeld
  useEffect(() => {
    if (timed) {
      pushAct({ id: act.id, kind: 'wait', title: 'Willem leest gedicht voor', text: '' });
      return;
    }
    pushAct({ id: act.id, kind: 'vote', title: act.title, question: 'Kijk naar de tv! 📺', options: [], locked: true });
    if (!timed) sfx.fanfare();
    // thema-muziek (eigen mp3, stil als het bestand er niet is): blijft op normaal volume tot de quiz gestart wordt en loopt daarna zachter door;
    // ShowApp stopt hem zodra het bouwquiz-deel voorbij is
    startBob(act.audio ?? './audio/bob.mp3', 0.8);
    const unlock = setTimeout(() => setReady(true), audioHeldMs() + 10000);
    return () => clearTimeout(unlock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scene show-scene studio-scene">
      <StudioBackdrop />
      <Movable id="titel" className="studio-title">
        <motion.div initial={{ scale: 0.5, opacity: 0, y: -40 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}>
          {!act.lines && <h1><Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} /></h1>}
          {act.lines ? (
            <div className="studio-lines">{act.lines.map((l) => <p key={l}>{l}</p>)}</div>
          ) : (
            <div className="studio-sub">{act.subtitle}</div>
          )}
        </motion.div>
      </Movable>
      <QuizStand left={timed ? '?' : null} label={timed ? 'Vraag volgt' : 'Straks hier'} />
      {timed && <OptionsDelayBar ms={(act.autoSeconds ?? 0) * 1000} show={false} />}
      {!timed && <button className={`big-btn studio-go ${ready ? '' : 'locked'}`} disabled={!ready} onClick={() => { setBobLevel(0.8 * 0.3); onDone(); }}>➜ Start de quiz</button>}
    </div>
  );
}
