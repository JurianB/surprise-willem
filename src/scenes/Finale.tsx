import Ambient from '../components/Ambient';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { rain, burst, fireworks } from '../fx';
import { sfx } from '../sound';

interface Gift {
  id: string;
  emoji: string;
  title: string;
  sub: string;
  color: string;
}

const GIFTS: Gift[] = [
  { id: 'hemden', emoji: '👔', title: 'Waanzinnig Wardrobe', sub: 'Stijlvolle hemden voor de Wereldklasse-Winkelier', color: '#2d6bd0' },
  { id: 'socks', emoji: '🧦', title: 'Wilde Wollen Wonders', sub: 'Happy Socks: Wie Wil Wat Vrolijks Weten', color: '#e0457b' },
  { id: 'bier', emoji: '🍺', title: 'Waanzinnig Werkbier', sub: 'Speciaal bier: Wel Wat Waard, Willem!', color: '#d89a1c' },
];

const BALLOON_COLORS = ['#d0201f', '#f5b82e', '#2fa84f', '#2d6bd0', '#e0457b'];

export default function Finale({ profit = 0 }: { profit?: number }) {
  const [opened, setOpened] = useState<string[]>([]);
  const done = opened.length === GIFTS.length;

  const balloons = useMemo(
    () =>
      Array.from({ length: 16 }).map((_, i) => ({
        left: 40 + ((i * 117) % 1800),
        color: BALLOON_COLORS[i % BALLOON_COLORS.length],
        delay: (i % 8) * 0.6,
        dur: 7 + (i % 5),
      })),
    [],
  );

  useEffect(() => {
    if (done) {
      sfx.fanfare();
      rain(4000);
      fireworks(6000);
    }
  }, [done]);

  const open = (g: Gift) => {
    if (opened.includes(g.id)) return;
    sfx.kaching();
    burst(0.25 + GIFTS.indexOf(g) * 0.25, 0.5);
    setOpened((o) => [...o, g.id]);
  };

  return (
    <div className="scene finale">
      <Ambient variant="burst" />
      <div className="finale-bg" />
      <div className="disco l"><div className="ball" /></div>
      <div className="disco r"><div className="ball" /></div>

      {done &&
        balloons.map((b, i) => (
          <motion.div
            key={i}
            className="balloon"
            style={{ left: b.left, background: b.color }}
            initial={{ y: 1250 }}
            animate={{ y: -450 }}
            transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: 'linear' }}
          />
        ))}

      <motion.h1
        className="finale-title"
        initial={{ y: -200, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 12 }}
      >
        🎁 Willems Wensenlijst
      </motion.h1>
      <p className="finale-sub">
        Geleverd door Sinterklaas &middot; Bestelling #W-05-12 &middot; Willem is nu zelf de klant!
      </p>

      <div className="gifts">
        {GIFTS.map((g, i) => {
          const isOpen = opened.includes(g.id);
          return (
            <motion.button
              key={g.id}
              className={`gift ${isOpen ? 'open' : ''}`}
              onClick={() => open(g)}
              initial={{ y: 200, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 + i * 0.2, type: 'spring' }}
              whileHover={isOpen ? undefined : { scale: 1.07, rotate: i % 2 ? 3 : -3 }}
            >
              <AnimatePresence mode="wait">
                {!isOpen ? (
                  <motion.div
                    key="closed"
                    className="box"
                    animate={{ rotate: [0, -3, 3, -3, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.3 }}
                    exit={{ scale: 1.5, opacity: 0 }}
                  >
                    <div className="ribbon-v" />
                    <div className="ribbon-h" />
                    <div className="bow">🎀</div>
                    <span>Klik mij open!</span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="open"
                    className="reveal"
                    style={{ borderColor: g.color }}
                    initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 12 }}
                  >
                    <div className="reveal-emoji">{g.emoji}</div>
                    <h3>{g.title}</h3>
                    <p>{g.sub}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {done && (
          <motion.div
            className="final-banner"
            initial={{ scale: 0, rotate: -6 }}
            animate={{ scale: 1, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 160, damping: 11 }}
          >
            <div className="final-big">Fijne Sinterklaasavond, Willem! 🏆</div>
            <div className="final-small">Winkelier van het Jaar &middot; Eindwinst €{profit} &middot; Alle gedichtpagina&rsquo;s mogen open 📜</div>
          </motion.div>
        )}
      </AnimatePresence>

      {done && (
        <motion.div
          className="polaroid"
          initial={{ opacity: 0, y: 100, rotate: 12 }}
          animate={{ opacity: 1, y: 0, rotate: 6 }}
          transition={{ delay: 1 }}
        >
          <img src="photos/willem-casual.jpg" alt="Willem" />
          <span>Proost, Willem! 🍻</span>
        </motion.div>
      )}
    </div>
  );
}
