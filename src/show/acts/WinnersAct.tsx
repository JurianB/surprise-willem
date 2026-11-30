import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { fireworks } from '../../fx';
import { sfx } from '../../sound';
import { PlayerFace, pushAct } from '../ui';
import { EditCtx, Movable } from '../EditContext';
import type { ActProps } from './types';

/** Slotpagina: wie de meeste goede antwoorden gaf (ook meerdere winnaars mogelijk) + ranglijst van alle spelers op punten. */
export default function WinnersAct({ players, scores, corrects, onDone }: ActProps<'winners'> & { scores: Record<string, number>; corrects: Record<string, number> }) {
  const { preview } = useContext(EditCtx);
  const max = Math.max(0, ...Object.values(corrects));
  const winners = max > 0 ? Object.keys(corrects).filter((n) => corrects[n] === max) : [];
  const names = Array.from(new Set([...players.map((p) => p.name), ...Object.keys(scores)]));
  const rank = names.map((n) => [n, scores[n] ?? 0] as const).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const many = rank.length > 10;

  useEffect(() => {
    if (preview) return;
    pushAct({ id: 'slot', kind: 'winners', title: 'Uitslag', winners: winners.map((n) => ({ name: n, photo: players.find((p) => p.name.toLowerCase() === n.toLowerCase())?.photo })), ranking: rank.map(([n, p]) => [n, p]) });
    sfx.fanfare();
    fireworks(5000, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scene show-scene winners-show">
      <Ambient variant="burst" />
      <div className="win-cols">
        <div className="win-best">
          <motion.div className="win-kicker" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            🏆 Beste meespeler{winners.length > 1 ? 's' : ''} van de avond
          </motion.div>
          {winners.length === 0 && <div className="lb-empty">Geen winnaar… maar wel gezelligheid!</div>}
          <div className="win-faces">
            {winners.map((n, i) => (
              <motion.div key={n} className="win-face" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.6 + i * 0.3, type: 'spring', stiffness: 180, damping: 12 }}>
                <PlayerFace name={n} players={players} size={many ? 130 : 170} />
                <b>{n}</b>
              </motion.div>
            ))}
          </div>
          {winners.length > 0 && <div className="win-sub">De meeste goede antwoorden!</div>}
        </div>
        <div className="win-rank">
          <div className="lb-head">📋 Ranglijst</div>
          <div className={`win-list ${many ? 'many' : ''}`}>
            {rank.map(([n, p], i) => (
              <motion.div key={n} className="lb-row" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.2 + i * 0.12 }}>
                <span className="lb-pos">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                <PlayerFace name={n} players={players} size={many ? 40 : 52} />
                <b>{n}</b>
                <span className="lb-pts">{p}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
      <Movable id="knop" className="show-next-wrap"><button className="big-btn" onClick={onDone}>✔ Einde</button></Movable>
    </div>
  );
}
