import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from './Ambient';
import JoinQR from './JoinQR';
import { buildLevels, useSettings } from '../settings';
import { RANKS, rankFor } from '../ranks';
import { burst, fireworks } from '../fx';
import { sfx } from '../sound';

interface Props {
  page: number;
  total: number;
  onClose: () => void;
}

export default function LevelUp({ page, total, onClose }: Props) {
  const s = useSettings();
  const levels = buildLevels(s);
  const rank = rankFor(page);
  const first = page === 1;
  const last = page === total;
  const [left, setLeft] = useState(s.poemReadSeconds);

  useEffect(() => {
    sfx.fanfare();
    burst(0.25, 0.5);
    burst(0.75, 0.5);
    if (!first) fireworks(2500);
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (left === 0 && s.poemReadSeconds > 0) sfx.ding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const locked = left > 0;
  const fill = s.poemReadSeconds > 0 ? (1 - left / s.poemReadSeconds) * 100 : 100;

  return (
    <motion.div className="levelup" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Ambient variant="burst" />
      <div className="lu-inner">
        <div className="lu-main">
          <motion.div
            className="lu-level"
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            {first ? 'JE BENT BEGONNEN ALS' : `LEVEL ${page} BEREIKT!`}
          </motion.div>

          <motion.div
            className="lu-badge"
            initial={{ scale: 0, rotate: -200 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 110, damping: 11, delay: 0.3 }}
          >
            <motion.span animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
              {rank.emoji}
            </motion.span>
          </motion.div>

          <div className="lu-name">
            {rank.name.split('').map((c, i) => (
              <motion.span
                key={i}
                style={{ display: 'inline-block', whiteSpace: 'pre' }}
                initial={{ y: 80, opacity: 0, scale: 0.4 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.8 + i * 0.04 }}
              >
                {c}
              </motion.span>
            ))}
          </div>

          <motion.div
            className="lu-msg"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4 }}
          >
            📜 Je mag nu <b>gedicht pagina {page}</b> openen en lezen!
            {last && !first ? ' Het laatste gedicht!' : ''}
          </motion.div>

          <div className="lu-ladder">
            {Array.from({ length: total }).map((_, i) => (
              <span key={i} className={`lu-chip ${i + 1 < page ? 'done' : i + 1 === page ? 'cur' : ''}`}>
                {RANKS[Math.min(i, RANKS.length - 1)].emoji} {RANKS[Math.min(i, RANKS.length - 1)].name}
              </span>
            ))}
          </div>

          <motion.button
            className="big-btn lu-btn"
            disabled={locked}
            onClick={onClose}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.8, type: 'spring' }}
          >
            <span className="fill" style={{ width: `${fill}%` }} />
            <span className="lu-btn-text">
              {locked ? `📖 Lees het gedicht… nog ${left}s` : '✅ Gedicht gelezen — ga door!'}
            </span>
          </motion.button>
        </div>

        {first && (
          <motion.div
            className="lu-rules"
            initial={{ opacity: 0, x: 120 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2, type: 'spring' }}
          >
            <h3>Zo werkt Willems Warenhuis</h3>
            <ul>
              <li>👆 Klik een advertentie aan: er komen bieders binnen.</li>
              <li>🤝 Verkoop met <b>winst</b>, pas op voor <b>verlies</b> en oplichters!</li>
              <li>📱 Iedereen in de kamer kan meebieden via de QR-code.</li>
              <li>
                📜 Pagina 2 bij <b>€{levels[0]?.winst}</b> winst
                {levels[1] ? `, pagina 3 bij €${levels[1].winst}` : ''}
                {levels.length > 2 ? ' …' : ''}
              </li>
            </ul>
            <JoinQR size={220} />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
