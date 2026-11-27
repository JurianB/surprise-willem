import { useEffect, useState } from 'react';
import { onPlayers, type Player } from '../net';
import { avatarFor } from '../npc';

const MAX = 12;

/** Wie is er online? Overlappende gezichtjes rechtsboven met een groen bolletje, zoals in Google Docs. */
export default function OnlineUsers({ shifted = false }: { shifted?: boolean }) {
  const [all, setAll] = useState<Player[]>([]);
  useEffect(() => onPlayers(setAll), []);
  if (all.length === 0) return null;
  const active = all.filter((p) => !p.away).length;
  const shown = [...all].sort((a, b) => Number(!!a.away) - Number(!!b.away)).slice(0, MAX);
  const more = all.length - shown.length;
  return (
    <div className={`online ${shifted ? 'shifted' : ''}`} title={all.map((p) => p.name || 'iemand').join(', ')}>
      {more > 0 && <span className="online-more">+{more}</span>}
      {[...shown].reverse().map((p) => {
        const av = avatarFor(p.name || p.id);
        const ready = p.status === 'klaar';
        return (
          <span key={p.id} className={`online-face ${p.away ? 'away' : ready ? '' : 'joining'}`} style={{ background: av.color }} title={`${p.name || 'Nieuwe speler'}${p.away ? ' (niet actief)' : ready ? '' : ' (maakt zich klaar)'}`}>
            {p.photo ? <img src={p.photo} alt="" /> : <span>{av.emoji}</span>}
            <i className="online-dot" />
          </span>
        );
      })}
      <span className="online-label">{active} online{all.length > active ? ` · ${all.length - active} weg` : ''}</span>
    </div>
  );
}
