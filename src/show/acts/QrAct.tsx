import { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import JoinQR from '../../components/JoinQR';
import { onPlayers, type Player } from '../../net';
import { ActArt, PietHost, PlayerFace, pushAct, useSpaceNext } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import type { ActProps } from './types';

/** Scherm 1: de QR-code. Iedereen scant, en ziet zijn eigen gezicht verschijnen. */
export default function QrAct({ act, players, onDone }: ActProps<'qr'>) {
  const { preview } = useContext(EditCtx);
  const [all, setAll] = useState<Player[]>([]);
  useEffect(() => onPlayers(setAll), []);
  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'wait', title: 'Welkom!', text: 'Je doet mee! Wacht even tot Willem verder gaat…' });
  }, [act.id]);
  useSpaceNext(onDone, !preview);

  return (
    <div className="scene show-scene qr-scene">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>
      <Movable id="inhoud" className="qr-main">
        <div className="qr-row">
          <div className="qr-card">
            <motion.div className="qr-arrow" animate={{ y: [0, 10, 0] }} transition={{ duration: 1, repeat: Infinity }}><Editable actId={act.id} field="scan" value={act.scan} /></motion.div>
            {preview ? <div className="qr-fake">📱 QR-code komt hier</div> : <JoinQR size={340} />}
          </div>
          <div className="qr-steps">
            <div className="qr-who"><Editable actId={act.id} field="who" value={act.who} /></div>
            {(['step1', 'step2', 'step3'] as const).map((f, i) => (
              <motion.div key={f} className="qr-step" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.3 }}>
                <span className="hi-nr">{i + 1}</span>
                <Editable actId={act.id} field={f} value={act[f]} />
              </motion.div>
            ))}
          </div>
        </div>
        <div className="qr-faces">
          {all.filter((p) => p.status === 'klaar').map((p) => (
            <motion.span key={p.id} initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <PlayerFace name={p.name} players={players} size={84} />
            </motion.span>
          ))}
        </div>
      </Movable>
      {!preview && (
        <Movable id="knop" className="show-next-wrap">
          <motion.button className="big-btn pulse" onClick={onDone} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Editable actId={act.id} field="button" value={act.button} />
          </motion.button>
        </Movable>
      )}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
