import { useContext, useEffect } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import HouseMeter from '../House';
import { BUDGET_GOAL } from '../plan';
import { fireworks, rain } from '../../fx';
import { sfx } from '../../sound';
import { PlayerFace, pushAct } from '../ui';
import { EditCtx, Movable } from '../EditContext';
import type { ActProps } from './types';

export default function FinaleAct({ players, scores, budget, onDone }: ActProps<'finale'> & { scores: Record<string, number>; budget: number }) {
  const { preview } = useContext(EditCtx);
  const solved = budget >= BUDGET_GOAL;
  useEffect(() => {
    if (preview) return;
    pushAct({ id: 'finale', kind: 'wait', title: 'Finale', text: solved ? '🏠 Zaak gesloten! Rubensstraat gebouwd!' : '🏗️ Bijna klaar…' });
    sfx.fanfare();
    fireworks(6000, true);
    rain(4000);
  }, [solved]);
  const rank = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div className="scene show-scene finale-show">
      <Ambient variant="burst" />
      <motion.div className="finale-title" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 11 }}>
        {solved ? '🏠 De Rubensstraat is gebouwd!' : '🏗️ De Rubensstraat is bijna klaar!'}
      </motion.div>
      <HouseMeter budget={budget} big />
      <motion.div className="stamp-case" initial={{ scale: 5, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -10 }} transition={{ delay: 1.2, type: 'spring', stiffness: 240, damping: 14 }}>
        {solved ? 'ZAAK GESLOTEN' : 'IN BEHANDELING'}
      </motion.div>
      <div className="leaderboard">
        <div className="lb-head">🏆 Topscorers van de avond</div>
        {rank.length === 0 && <div className="lb-empty">Geen punten… maar wel gezelligheid!</div>}
        {rank.map(([n, p], i) => (
          <motion.div key={n} className="lb-row" initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.6 + i * 0.25 }}>
            <span className="lb-pos">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
            <PlayerFace name={n} players={players} size={56} />
            <b>{n}</b>
            <span className="lb-pts">{p}</span>
          </motion.div>
        ))}
      </div>
      <Movable id="knop" className="show-next-wrap"><button className="big-btn" onClick={onDone}>
        ✔ Einde
      </button></Movable>
    </div>
  );
}
