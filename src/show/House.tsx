import { motion } from 'framer-motion';
import { BUDGET_GOAL } from './plan';

const STAGES = [
  { at: 0, emoji: '🪨', label: 'Kale kavel' },
  { at: 100, emoji: '🧱', label: 'Fundering' },
  { at: 200, emoji: '🏗️', label: 'Muren' },
  { at: 300, emoji: '🏠', label: 'Dak erop' },
  { at: BUDGET_GOAL, emoji: '🚗', label: 'Auto voor Nina!' },
];

export function stageFor(budget: number) {
  let s = STAGES[0];
  for (const x of STAGES) if (budget >= x.at) s = x;
  return s;
}

/** Het bouwbudget voor de Rubensstraat: groeit mee met de winst uit de veilingen. */
export default function HouseMeter({ budget, big = false }: { budget: number; big?: boolean }) {
  const st = stageFor(budget);
  const p = Math.max(0, Math.min(1, budget / BUDGET_GOAL));
  return (
    <div className={`house-meter ${big ? 'big' : ''}`}>
      <motion.div key={st.emoji} className="house-emoji" initial={{ scale: 0.3, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }}>
        {st.emoji}
      </motion.div>
      <div className="house-info">
        <div className="house-label">
          Rubensstraat: {st.label} · <b>€{Math.max(0, Math.round(budget))}</b>
        </div>
        <div className="house-bar">
          <div style={{ width: `${p * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
