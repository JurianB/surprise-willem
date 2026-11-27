import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import ItemIcon from '../components/ItemIcon';
import { onPlayers, type Player } from '../net';
import { burst } from '../fx';
import { sfx } from '../sound';
import type { Item } from '../data';
import { pushAct, useActMessages, useCountdown, useSpaceNext } from './ui';

const OPTIONS = ['👎 Bagger', '😐 Matig', '👍 Goed', '🤩 Geweldig'];
const VERDICT = ['Au… dat kan beter! 😬', 'Net niet overtuigend 🤔', 'Best goed gepraat! 👏', 'Een geboren verkoper! 🤩'];
const MAX_BONUS = 25;

const KEY = 'pitch-text-';
function loadText(id: string, field: string, fallback: string): string {
  try { return localStorage.getItem(`${KEY}${id}-${field}`) ?? fallback; } catch { return fallback; }
}
/** Tekst die je direct in het dialoog kunt aanpassen (klik erop en typ); blijft bewaard per item. */
function EditText({ id, field, value, className }: { id: string; field: string; value: string; className: string }) {
  const [text] = useState(() => loadText(id, field, value));
  return (
    <div
      className={`${className} pitch-edit`}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      title="Klik om aan te passen"
      onBlur={(e) => {
        const t = (e.currentTarget.textContent ?? '').trim() || value;
        try { localStorage.setItem(`${KEY}${id}-${field}`, t); } catch { /* geen opslag */ }
      }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
    >
      {text}
    </div>
  );
}

/** Verkooppraatje: Willem praat, de kamer stemt of het goed was, daarna volgt de veiling. Geeft een bonus op de winst. */
export default function PitchModal({ item, onDone, onClose }: { item: Item; seconds?: number; onDone: (bonus: number) => void; onClose?: () => void }) {
  const actId = `pitch-${item.id}`;
  const [phase, setPhase] = useState<'talk' | 'vote' | 'result'>('talk');
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [players, setPlayers] = useState<Player[]>([]);
  const [imgFail, setImgFail] = useState(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const voteLeft = useCountdown(15, phase === 'vote', phase);
  useEffect(() => onPlayers((all) => setPlayers(all.filter((p) => p.status === 'klaar'))), []);

  useEffect(() => {
    if (phase === 'talk') {
      pushAct({ id: `${actId}-talk`, kind: 'wait', title: 'Verkooppraatje', text: `🗣️ Willem verkoopt: ${item.naam}. Luister goed, straks stem jij!` });
      sfx.pop();
    } else if (phase === 'vote') {
      pushAct({ id: actId, kind: 'vote', title: 'Verkooppraatje', question: `Was het praatje over “${item.naam}” goed?`, options: OPTIONS, endsIn: 15000 });
    } else {
      pushAct({ id: actId, kind: 'vote', title: 'Verkooppraatje', question: `Was het praatje over “${item.naam}” goed?`, options: OPTIONS, locked: true });
    }
  }, [phase, actId, item.naam]);

  useActMessages(actId, (name, payload) => {
    if (phaseRef.current !== 'vote' || typeof payload !== 'number' || !Number.isInteger(payload) || payload < 0 || payload >= OPTIONS.length) return;
    setVotes((v) => ({ ...v, [name.toLowerCase()]: payload }));
    sfx.pop();
  });
  const voted = Object.keys(votes).length;
  useEffect(() => {
    if (phase === 'vote' && (voteLeft === 0 || (players.length > 0 && voted >= players.length))) setPhase('result');
  }, [voteLeft, voted, players.length, phase]);

  const counts = OPTIONS.map((_, i) => Object.values(votes).filter((v) => v === i).length);
  const max = Math.max(1, ...counts);
  const avg = voted ? Object.values(votes).reduce((a, b) => a + b, 0) / voted : 1.5;
  const bonus = voted ? Math.round((avg / 3) * MAX_BONUS) : 0;
  const verdict = VERDICT[Math.min(3, Math.round(avg))];

  useEffect(() => {
    if (phase !== 'result') return;
    if (avg >= 2) {
      sfx.fanfare();
      burst(0.5, 0.5);
    } else sfx.wrong();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    if (phase === 'talk') setPhase('vote');
    else if (phase === 'vote') setPhase('result');
    else onDone(bonus);
  };
  useSpaceNext(next);

  return (
    <div className="pitch-overlay">
      <motion.div className="pitch-card" initial={{ scale: 0.7, opacity: 0, y: 60 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 15 }}>
        {onClose && (
          <button className="pitch-close" onClick={onClose} aria-label="Sluiten" title="Sluiten">✕</button>
        )}
        {phase === 'talk' ? (
          <div className="pitch-product">
            <div className="pitch-photo">
              {item.foto && !imgFail ? (
                <img src={`./photos/${item.foto}`} alt={item.naam} onError={() => setImgFail(true)} />
              ) : (
                <ItemIcon kind={item.icon} size={260} />
              )}
            </div>
            <div className="pitch-info">
              <div className="pitch-kicker">🗣️ Willem houdt zijn verkooppraatje</div>
              <EditText id={item.id} field="naam" value={item.naam} className="pitch-name" />
              <EditText id={item.id} field="omschrijving" value={item.omschrijving} className="pitch-desc" />
              <div className="pitch-prices">
                <div><small>Aankoopprijs</small><b>€{item.inkoop}</b></div>
                <div><small>Vraagprijs</small><b>€{item.vraag}</b></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="pitch-item">
            <ItemIcon kind={item.icon} size={110} />
            <div>
              <div className="pitch-name">{item.naam}</div>
              <div className="pitch-ask">vraagprijs €{item.vraag}</div>
            </div>
          </div>
        )}
        {phase !== 'talk' && (
          <>
            <div className="pitch-title">{phase === 'vote' ? '🗳️ Was het een goed praatje?' : `📊 ${verdict}`}</div>
            <div className="pitch-bars">
              {OPTIONS.map((o, i) => (
                <div key={o} className="pitch-row">
                  <span className="pitch-opt">{o}</span>
                  <div className="opt-bar">
                    <motion.div animate={{ width: `${(counts[i] / max) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
                  </div>
                  <span className="opt-count">{counts[i]}</span>
                </div>
              ))}
            </div>
            <div className="pitch-sub">
              {phase === 'vote' ? `${voted} van ${players.length} gestemd · nog ${voteLeft}s` : bonus > 0 ? `Pitch-bonus: +€${bonus} op de winst!` : 'Geen bonus deze keer.'}
            </div>
          </>
        )}
        <button className="big-btn pulse pitch-btn" onClick={next}>
          {phase === 'talk' ? '📣 Start veiling' : phase === 'vote' ? '⏭ Stemmen sluiten' : '🔨 Bieden maar!'}
        </button>
      </motion.div>
    </div>
  );
}
