import { motion } from 'framer-motion';
import { PlayerFace } from './ui';
import type { Player } from '../net';

/** Twee kolommen: wie heeft geantwoord en wie nog niet. `winners` (kleine letters) krijgen na de uitslag een 🏆. */
export default function PlayerStatus({ players, answered, winners, reveal = false }: { players: Player[]; answered: Set<string>; winners?: Set<string>; reveal?: boolean }) {
  const yes = players.filter((p) => answered.has(p.name.toLowerCase())).map((p) => p.name);
  const no = players.filter((p) => !answered.has(p.name.toLowerCase())).map((p) => p.name);
  return (
    <div className="song-status">
      {[
        { key: 'yes', label: '✅ Antwoord gegeven', list: yes },
        { key: 'no', label: '⏳ Nog niet geantwoord', list: no },
      ].map((col) => (
        <div key={col.key} className={`song-status-col ${col.key}`}>
          <div className="song-status-head">{col.label} <b>{col.list.length}</b></div>
          <div className="song-status-faces">
            {col.list.map((n) => (
              <motion.span key={n} className="song-status-face" initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <PlayerFace name={n} players={players} size={56} />
                <em>{n}</em>
                {reveal && col.key === 'yes' && winners?.has(n.toLowerCase()) && <i>🏆</i>}
              </motion.span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
