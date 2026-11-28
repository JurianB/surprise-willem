import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../../sound';
import { playFaded } from '../fade';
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

  useEffect(() => {
    if (timed) {
      pushAct({ id: act.id, kind: 'vote', title: act.title, question: 'Kijk naar de tv! 📺', options: [], locked: true });
      return;
    }
    pushAct({ id: act.id, kind: 'vote', title: act.title, question: 'Kijk naar de tv! 📺', options: [], locked: true });
    if (!timed) sfx.fanfare();
    // thema-muziek: fade-in, en fade-out zodra dit scherm weggaat; stil als het bestand er niet is
    const audio = new Audio(act.audio ?? '/audio/bob-de-bouwer.mp3');
    audio.loop = true;
    const fx = playFaded(audio, 0.8, 1500, 1500);
    return () => fx.stop();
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
      {!timed && <button className="big-btn studio-go" onClick={onDone}>➜ Start de quiz</button>}
    </div>
  );
}
