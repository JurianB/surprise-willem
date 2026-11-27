import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onPlayers, type Player } from '../net';
import { avatarFor } from '../npc';

interface Props {
  variant: 'strip' | 'panel' | 'corner';
  /** Namen (kleine letters) die in deze veiling al geboden hebben. */
  active?: Record<string, number>;
  /** Naam van wie nu het hoogste bod heeft. */
  leader?: string;
}

function Face({ p, hot, crown, size }: { p: Player; hot: boolean; crown: boolean; size: number }) {
  const av = avatarFor(p.name);
  return (
    <motion.div
      layout
      className={`pl ${hot ? 'hot' : ''} ${crown ? 'crown' : ''}`}
      initial={{ scale: 0, y: 40, rotate: -20 }}
      animate={{ scale: 1, y: 0, rotate: 0 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 14 }}
    >
      <span className="pl-face" style={{ width: size, height: size, background: av.color }}>
        {p.photo ? <img src={p.photo} alt="" /> : av.emoji}
      </span>
      {crown && <span className="pl-crown">👑</span>}
      <span className="pl-name">{p.name}</span>
    </motion.div>
  );
}

/** Laat zien wie er op dit moment meekijkt en meebiedt (verbonden telefoons met selfie). */
export default function Players({ variant, active, leader }: Props) {
  const [players, setPlayers] = useState<Player[]>([]);
  useEffect(() => onPlayers((l) => setPlayers(l.filter((p) => p.status === 'klaar' && p.name))), []);
  if (players.length === 0) return null;

  const isHot = (p: Player) => (active?.[p.name.toLowerCase()] ?? 0) > 0;
  const sorted = [...players].sort((a, b) => Number(isHot(b)) - Number(isHot(a)));
  const max = variant === 'strip' ? 14 : variant === 'corner' ? 9 : 8;
  const shown = sorted.slice(0, max);
  const more = sorted.length - shown.length;
  const size = variant === 'strip' ? 84 : variant === 'corner' ? 54 : 72;

  return (
    <div className={`players ${variant}`}>
      <div className="players-title">
        {variant === 'corner' ? (
          <>
            👀 <b>{players.length}</b>
            <small>{players.length === 1 ? 'speler' : 'spelers'}</small>
          </>
        ) : (
          <>
            👀 {players.length} {players.length === 1 ? 'speler kijkt' : 'spelers kijken'} mee
          </>
        )}
      </div>
      <div className="players-row">
        <AnimatePresence>
          {shown.map((p) => (
            <Face
              key={p.id}
              p={p}
              size={size}
              hot={isHot(p)}
              crown={!!leader && leader.toLowerCase() === p.name.toLowerCase()}
            />
          ))}
        </AnimatePresence>
        {more > 0 && <div className="pl-more">+{more}</div>}
      </div>
    </div>
  );
}
