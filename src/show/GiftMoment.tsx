import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../components/Ambient';
import { burst } from '../fx';
import { sfx } from '../sound';
import type { Act } from './plan';
import { pushAct } from './ui';
import { EditCtx, Movable } from './EditContext';

/** Cadeau-moment: de tv zegt welk fysiek cadeau er nu aan Willem gegeven mag worden; telefoons trillen mee. */
export default function GiftMoment({ act, onNext }: { act: Act; onNext: () => void }) {
  const gift = act.gift;
  const { preview } = useContext(EditCtx);
  useEffect(() => {
    if (!gift || preview) return;
    pushAct({ id: `${act.id}-gift`, kind: 'gift', title: 'Cadeau-moment!', text: `${gift.emoji} ${gift.naam}` });
    sfx.fanfare();
    burst(0.5, 0.5);
  }, [act.id, gift]);
  if (!gift) return null;

  return (
    <div className="scene show-scene gift-moment">
      <Ambient variant="burst" />
      <motion.div className="gm-box" animate={{ rotate: [0, -6, 6, -6, 6, 0], scale: [1, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity }}>
        {gift.emoji}
      </motion.div>
      <div className="gm-title">🎁 Cadeau-moment!</div>
      <div className="gm-sub">Wie heeft {gift.naam}?</div>
      <div className="gm-sub small">Geef het cadeau aan Willem!</div>
      <Movable id="knop" className="show-next-wrap"><motion.button className="big-btn pulse" onClick={onNext} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        ➜ Verder
      </motion.button></Movable>
    </div>
  );
}
