import { motion } from 'framer-motion';
import { ITEMS } from '../data';
import { useSettings } from '../settings';
import type { HistPoint } from '../types';

const COLORS = ['#d0201f', '#2d6bd0', '#2fa84f', '#e08a00', '#9b4dca', '#0fa3a3', '#c2185b', '#6d4c41'];

interface Props {
  history: Record<string, HistPoint[]>;
  results: Record<string, number | null>;
  onClose: () => void;
}

export default function BidChart({ history, results, onClose }: Props) {
  const s = useSettings();
  const W = 1500;
  const H = 560;
  const pl = 110;
  const pr = 40;
  const pt = 24;
  const pb = 64;

  const entries = ITEMS.map((it, i) => ({ it, color: COLORS[i % COLORS.length], pts: history[it.id] ?? [] })).filter(
    (e) => e.pts.length > 0,
  );

  const maxY = Math.max(100, ...entries.flatMap((e) => e.pts.map((p) => p.amount)));
  const yStep = maxY <= 400 ? 100 : 200;
  const yMax = Math.ceil(maxY / yStep) * yStep;
  const xMax = s.auctionSeconds;
  const sx = (t: number) => pl + (Math.min(t, xMax) / xMax) * (W - pl - pr);
  const sy = (v: number) => pt + (1 - v / yMax) * (H - pt - pb);

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += yStep) yTicks.push(v);
  const xTicks: number[] = [];
  for (let t = 0; t <= xMax; t += xMax > 40 ? 10 : 5) xTicks.push(t);

  return (
    <motion.div className="backdrop chart-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.div
        className="chart-dialog"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.8, y: 60, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      >
        <div className="chart-top">
          <h2>📈 Biedgeschiedenis</h2>
          <button className="btn grey" onClick={onClose}>Sluiten ✕</button>
        </div>

        {entries.length === 0 ? (
          <p className="chart-empty">Nog geen veilingen gespeeld. Klik een advertentie aan om te beginnen!</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Lijngrafiek van alle biedingen">
            {yTicks.map((v) => (
              <g key={v}>
                <line x1={pl} x2={W - pr} y1={sy(v)} y2={sy(v)} stroke="#d9dff0" strokeWidth="2" />
                <text x={pl - 14} y={sy(v) + 8} textAnchor="end" fontSize="26" fill="#4a5578">€{v}</text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={t} x={sx(t)} y={H - 24} textAnchor="middle" fontSize="26" fill="#4a5578">{t}s</text>
            ))}
            <text x={(pl + W - pr) / 2} y={H - 2} textAnchor="middle" fontSize="22" fill="#8a93b0">tijd in de veiling</text>

            {entries.map((e, k) => {
              const path = e.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.t)},${sy(p.amount)}`).join(' ');
              return (
                <g key={e.it.id}>
                  <motion.path
                    d={path}
                    fill="none"
                    stroke={e.color}
                    strokeWidth="6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1, delay: k * 0.15 }}
                  />
                  {e.pts.map((p, i) => (
                    <circle
                      key={i}
                      cx={sx(p.t)}
                      cy={sy(p.amount)}
                      r={p.phone ? 11 : 7}
                      fill={p.phone ? '#ffd24a' : e.color}
                      stroke={p.phone ? e.color : '#fff'}
                      strokeWidth="3"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        )}

        <div className="chart-legend">
          {entries.map((e) => {
            const r = results[e.it.id];
            return (
              <span key={e.it.id} className="leg">
                <i style={{ background: e.color }} />
                {e.it.emoji} {e.it.naam}
                <b className={r === null ? '' : (r ?? 0) >= 0 ? 'plus' : 'min'}>
                  {r === null || r === undefined ? ' gehouden' : ` ${r >= 0 ? '+' : '−'}€${Math.abs(r)}`}
                </b>
              </span>
            );
          })}
          {entries.length > 0 && <span className="leg">🟡 = bod van een telefoon</span>}
        </div>
      </motion.div>
    </motion.div>
  );
}
