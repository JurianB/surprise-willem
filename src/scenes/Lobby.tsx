import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Ambient from '../components/Ambient';
import JoinQR from '../components/JoinQR';
import { onPlayers, type Player, type PlayerStatus } from '../net';
import { avatarFor } from '../npc';
import { sfx } from '../sound';
import { burst } from '../fx';

const STATUS: Record<PlayerStatus, { emoji: string; text: string }> = {
  verbonden: { emoji: '📱', text: 'Verbonden…' },
  naam: { emoji: '⌨️', text: 'Typt een naam…' },
  selfie: { emoji: '📸', text: 'Maakt een selfie…' },
  bijna: { emoji: '👍', text: 'Bijna klaar…' },
  klaar: { emoji: '⚔️', text: 'Klaar voor de strijd!' },
};

export default function Lobby({ onStart }: { onStart: () => void }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const seenReady = useRef<Set<string>>(new Set());
  const first = useRef(true);

  useEffect(
    () =>
      onPlayers((list) => {
        // een belletje + confetti zodra iemand klaar is voor de strijd
        for (const p of list) {
          if (p.status === 'klaar' && !seenReady.current.has(p.id)) {
            seenReady.current.add(p.id);
            if (!first.current) {
              sfx.ding();
              burst(0.3 + Math.random() * 0.4, 0.5);
            }
          }
        }
        first.current = false;
        setPlayers(list);
      }),
    [],
  );

  const ready = players.filter((p) => p.status === 'klaar').length;
  const sorted = [...players].sort((a, b) => Number(b.status === 'klaar') - Number(a.status === 'klaar'));

  return (
    <div className="scene lobby">
      <Ambient variant="burst" />
      <div className="lobby-title">🛋️ Wie in de woonkamer doet er mee?</div>
      <div className="lobby-sub">Scan de QR-code, maak een selfie en bied mee met Willem!</div>

      <div className="lobby-qr">
        <JoinQR size={330} />
      </div>

      <div className="lobby-grid">
        <AnimatePresence>
          {sorted.map((p) => {
            const av = avatarFor(p.name || p.id);
            const st = STATUS[p.status];
            return (
              <motion.div
                key={p.id}
                layout
                className={`lobby-card st-${p.status}`}
                initial={{ scale: 0, y: 50, rotate: -8 }}
                animate={{ scale: 1, y: 0, rotate: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              >
                <div className="lobby-face" style={{ background: p.status === 'klaar' ? av.color : '#c9cfe6' }}>
                  {p.photo ? <img src={p.photo} alt="" /> : <span>{p.status === 'selfie' ? '📸' : '👤'}</span>}
                </div>
                <div className="lobby-name">{p.name || 'Nieuwe speler'}</div>
                <div className="lobby-status">
                  <motion.span
                    animate={p.status === 'klaar' ? { rotate: [0, -12, 12, 0] } : { opacity: [1, 0.4, 1] }}
                    transition={{ duration: p.status === 'klaar' ? 1.2 : 1.4, repeat: Infinity }}
                    style={{ display: 'inline-block' }}
                  >
                    {st.emoji}
                  </motion.span>{' '}
                  {st.text}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {players.length === 0 && <div className="lobby-empty">Nog niemand verbonden… pak je telefoon! 📱</div>}
      </div>

      <div className="lobby-foot">
        <div className="lobby-count">
          {players.length === 0 ? '' : `${ready} van ${players.length} klaar voor de strijd`}
        </div>
        <motion.button
          className="big-btn pulse"
          onClick={() => {
            burst(0.5, 0.6);
            sfx.whoosh();
            onStart();
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          🛒 Open de winkel! →
        </motion.button>
      </div>
    </div>
  );
}
