import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../components/Ambient';
import { burst } from '../fx';
import { sfx } from '../sound';
import type { Act } from './plan';
import { pushAct } from './ui';
import { EditCtx, Movable } from './EditContext';

/** Cadeau-moment: de tv zegt welk fysiek cadeau er nu aan Willem gegeven mag worden; telefoons trillen mee. */
export default function GiftMoment({ act, onNext, no = 1 }: { act: Act; onNext: () => void; no?: number }) {
  const gift = act.gift;
  const { preview } = useContext(EditCtx);
  useEffect(() => {
    if (!gift || preview) return;
    pushAct({ id: `${act.id}-gift`, kind: 'gift', title: `Cadeau-moment ${no}!`, text: gift.text ? gift.text : `${gift.emoji} ${gift.naam}`, ...(gift.text ? { custom: true, sub: gift.sub } : {}) });
    sfx.fanfare();
    burst(0.5, 0.5);
  }, [act.id, gift, no]);
  if (!gift) return null;

  return (
    <div className="scene show-scene gift-moment">
      <Ambient variant="burst" />
      <motion.div className="gm-box" animate={{ rotate: [0, -6, 6, -6, 6, 0], scale: [1, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity }}>
        {gift.emoji}
      </motion.div>
      <div className="gm-panel">
      <div className="gm-title">🎁 Cadeau-moment {no}!</div>
      <div className="gm-sub">{gift.text ?? `Wie heeft ${gift.naam}?`}</div>
      {gift.text ? gift.sub && <div className="gm-sub small gm-wide">{gift.sub}</div> : <div className="gm-sub small">Geef het cadeau aan Willem!</div>}
      </div>
      <Movable id="knop" className="show-next-wrap"><motion.button className="big-btn pulse" onClick={onNext} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        🎁 Cadeau geopend
      </motion.button></Movable>
    </div>
  );
}
