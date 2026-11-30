import { motion } from 'framer-motion';
import { PlayerFace } from './ui';
import type { Player } from '../net';

/**
 * Wie heeft al geantwoord: één compacte rij gezichtjes (vaste volgorde, zodat niemand verspringt).
 * Geantwoord = in kleur met een vinkje, nog niet = grijs en gedimd. `winners` (kleine letters) krijgen na de uitslag een 🏆.
 * Bewust één rij: met 11 spelers liep de oude tweekoloms-weergave onder de Verder-knop door.
 */
export default function PlayerStatus({ players, answered, winners, reveal = false }: { players: Player[]; answered: Set<string>; winners?: Set<string>; reveal?: boolean }) {
  const has = (n: string) => answered.has(n) || answered.has(n.toLowerCase());
  const done = players.filter((p) => has(p.name)).length;
  if (!players.length) return null;
  return (
    <div className="pstat">
      <div className="pstat-head">
        {done === players.length ? '✅ Iedereen heeft geantwoord' : <>✅ <b>{done}</b> van de {players.length} hebben geantwoord</>}
      </div>
      <div className="pstat-faces">
        {players.map((p) => {
          const yes = has(p.name);
          return (
            <motion.span
              key={p.name}
              className={`pstat-face ${yes ? 'yes' : 'no'}`}
              initial={false}
              animate={{ scale: yes ? 1 : 0.9 }}
              transition={{ type: 'spring', stiffness: 400, damping: 14 }}
              title={p.name}
            >
              <PlayerFace name={p.name} players={players} size={60} />
              {yes && !reveal && <i className="pstat-ok">✓</i>}
              {reveal && yes && winners?.has(p.name.toLowerCase()) && <i className="pstat-win">🏆</i>}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}
