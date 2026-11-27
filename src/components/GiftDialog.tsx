import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Avatar } from '../npc';
import { sfx } from '../sound';
import { burst, fireworks } from '../fx';

interface Props {
  buyer: string;
  avatar?: Avatar;
  itemName: string;
  price: number;
  /** Na hoeveel seconden de knop actief wordt. */
  seconds: number;
  onDone: () => void;
}

/** Tussendialoog na een verkoop: het cadeau-pakketje schudt tot de knop actief wordt, dan wordt het opengemaakt. */
export default function GiftDialog({ buyer, avatar, itemName, price, seconds, onDone }: Props) {
  const [left, setLeft] = useState(seconds);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const l = Math.max(0, Math.ceil(seconds - (Date.now() - start) / 1000));
      setLeft((prev) => {
        if (prev !== l && l > 0 && l <= 3) sfx.tick(l);
        if (prev !== l && l === 0) sfx.ding();
        return l;
      });
    }, 200);
    return () => clearInterval(iv);
  }, [seconds]);

  const ready = left === 0;

  const open = () => {
    if (!ready || opened) return;
    setOpened(true);
    sfx.pop();
    sfx.fanfare();
    burst(0.5, 0.45);
    fireworks(1800, true);
    sfx.cheer();
    window.setTimeout(onDone, 2600);
  };

  return (
    <motion.div className="backdrop gift-dlg-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        className="gift-dlg"
        initial={{ scale: 0.7, y: 80, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      >
        <div className="gift-dlg-title">🎁 Cadeautje voor {buyer}!</div>
        <div className="gift-dlg-sub">
          Verkocht: <b>{itemName}</b> voor <b>€{price}</b>
        </div>

        <div className="gift-dlg-box">
          <div className="gift gift-small">
            <motion.div
              className="gift-shake"
              animate={opened ? { rotate: 0 } : ready ? { rotate: [0, -4, 4, -4, 4, 0] } : { rotate: [0, -1.5, 1.5, 0] }}
              transition={{ duration: ready ? 0.7 : 2.2, repeat: opened ? 0 : Infinity }}
            >
              <div className="gift-glow" style={{ opacity: opened ? 1 : 0.15 }} />
              <div className="gift-body">
                <div className="gift-ribbon-v" />
              </div>
              <motion.div
                className="gift-lid"
                animate={opened ? { y: -760, x: 220, rotate: 40, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
                transition={opened ? { duration: 0.9, ease: 'easeIn' } : { duration: 0 }}
              >
                <div className="gift-ribbon-v" />
                <div className="gift-bow">🎀</div>
              </motion.div>
            </motion.div>
          </div>
          {avatar && (
            <div className="gift-dlg-avatar" style={{ background: avatar.color }}>
              {avatar.photo ? <img src={avatar.photo} alt="" /> : avatar.emoji}
            </div>
          )}
        </div>

        <div className="gift-dlg-wait">
          {opened
            ? '🎉 Gefeliciteerd!'
            : ready
              ? `Het cadeautje voor ${buyer} is klaar!`
              : `Willem pakt het cadeautje in… nog ${left}s`}
        </div>
        <div className="gift-dlg-bar">
          <div style={{ width: `${((seconds - left) / Math.max(1, seconds)) * 100}%` }} />
        </div>

        <button className="btn gold gift-dlg-btn" disabled={!ready || opened} onClick={open}>
          {ready ? '🎁 Maak het cadeautje open!' : `🔒 Nog ${left}s…`}
        </button>
      </motion.div>
    </motion.div>
  );
}
