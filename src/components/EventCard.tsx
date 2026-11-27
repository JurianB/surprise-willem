import { useEffect } from 'react';
import { motion } from 'framer-motion';
import type { RolledEvent } from '../events';
import { sfx } from '../sound';
import { burst } from '../fx';

export default function EventCard({ rolled, onDone }: { rolled: RolledEvent; onDone: () => void }) {
  const { ev, delta } = rolled;

  useEffect(() => {
    if (ev.kind === 'bad') {
      sfx.wrong();
    } else {
      sfx.kaching();
      burst(0.5, 0.5);
    }
    const t = setTimeout(onDone, 4200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div className="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onDone}>
      <motion.div
        className={`event ${ev.kind}`}
        initial={{ scale: 0.3, rotate: -12, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 12 }}
      >
        <div className="event-kicker">{ev.kind === 'bad' ? '⚠️ Willekeurige gebeurtenis' : '✨ Willekeurige gebeurtenis'}</div>
        <motion.div
          className="event-emoji"
          animate={ev.kind === 'bad' ? { rotate: [0, -10, 10, -10, 10, 0] } : { scale: [1, 1.2, 1] }}
          transition={{ duration: 0.8, repeat: 3 }}
        >
          {ev.emoji}
        </motion.div>
        <h2>{ev.titel}</h2>
        <p>{ev.tekst}</p>
        <div className={`event-delta ${ev.kind}`}>
          {delta < 0 ? '−' : '+'}€{Math.abs(delta)}
        </div>
      </motion.div>
    </motion.div>
  );
}
