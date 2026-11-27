import type { IconKind } from '../data';

export default function ItemIcon({ kind, size = 150 }: { kind: IconKind; size?: number }) {
  const emoji: Partial<Record<IconKind, string>> = {
    stoel: '💺',
    cockpit: '🏎️',
    pook: '🕹️',
    monitor: '🖥️',
    wiel: '🏁',
    stand: '🧰',
  };
  const e = emoji[kind];
  if (e) {
    return (
      <span style={{ fontSize: size * 0.8, lineHeight: 1, display: 'inline-block' }} aria-hidden="true">
        {e}
      </span>
    );
  }
  if (kind === 'stuur') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="40" fill="none" stroke="#222" strokeWidth="12" />
        <circle cx="50" cy="50" r="40" fill="none" stroke="#d0201f" strokeWidth="3" strokeDasharray="6 8" />
        <path d="M10 50 H90 M50 50 V88" stroke="#444" strokeWidth="9" strokeLinecap="round" />
        <circle cx="50" cy="50" r="13" fill="#f5b82e" stroke="#222" strokeWidth="3" />
        <rect x="46" y="6" width="8" height="14" fill="#fff" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect x="8" y="30" width="22" height="62" rx="6" fill="#333" stroke="#111" strokeWidth="3" />
      <rect x="39" y="22" width="22" height="70" rx="6" fill="#444" stroke="#111" strokeWidth="3" />
      <rect x="70" y="14" width="22" height="78" rx="6" fill="#d0201f" stroke="#111" strokeWidth="3" />
      <path d="M12 44 H26 M12 54 H26 M12 64 H26 M43 40 H57 M43 50 H57 M43 60 H57 M74 30 H88 M74 40 H88 M74 50 H88" stroke="#888" strokeWidth="3" />
    </svg>
  );
}
