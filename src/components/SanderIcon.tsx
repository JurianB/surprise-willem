/** Handschuurmachine (zijaanzicht): knop bovenop, motorhuis, schuurpapier onder. */
export default function SanderIcon({ size = 110 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <ellipse cx="60" cy="112" rx="42" ry="5" fill="rgba(0,0,0,.25)" />
      <rect x="18" y="90" width="84" height="12" rx="3" fill="#d9b26f" />
      <path d="M18 98h84" stroke="#b88a45" strokeWidth="2" strokeDasharray="3 3" />
      <rect x="14" y="80" width="92" height="12" rx="5" fill="#3a3f4a" />
      <path d="M22 44c0-12 10-20 24-20h28c14 0 24 8 24 20v36H22z" fill="#ff8c1a" stroke="#c25d00" strokeWidth="3" />
      <rect x="30" y="52" width="60" height="9" rx="4" fill="#ffb457" />
      <circle cx="40" cy="70" r="3" fill="#c25d00" />
      <circle cx="52" cy="70" r="3" fill="#c25d00" />
      <circle cx="64" cy="70" r="3" fill="#c25d00" />
      <rect x="50" y="10" width="20" height="18" rx="9" fill="#2b2f38" />
      <rect x="44" y="20" width="32" height="8" rx="4" fill="#3a3f4a" />
    </svg>
  );
}
