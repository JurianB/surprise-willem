export default function Car({ color, width = 460, shiny = false }: { color: string; width?: number; shiny?: boolean }) {
  return (
    <svg viewBox="0 0 400 190" width={width} height={(width * 190) / 400} aria-hidden="true">
      <ellipse cx="200" cy="176" rx="170" ry="9" fill="#000" opacity="0.25" />
      <path
        d="M30 140 Q30 100 70 96 L120 90 Q150 48 205 48 Q262 48 290 90 L340 96 Q372 102 372 140 Z"
        fill={color}
        stroke="#0b0b14"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M138 90 Q160 62 205 62 L205 90 Z" fill="#bfe3f7" stroke="#0b0b14" strokeWidth="4" />
      <path d="M215 62 Q255 62 276 90 L215 90 Z" fill="#bfe3f7" stroke="#0b0b14" strokeWidth="4" />
      <rect x="352" y="108" width="20" height="14" rx="4" fill="#ffe27a" stroke="#0b0b14" strokeWidth="3" />
      <rect x="30" y="108" width="14" height="14" rx="4" fill="#d33" stroke="#0b0b14" strokeWidth="3" />
      <circle cx="105" cy="142" r="30" fill="#222" stroke="#0b0b14" strokeWidth="4" />
      <circle cx="105" cy="142" r="13" fill="#bbb" />
      <circle cx="295" cy="142" r="30" fill="#222" stroke="#0b0b14" strokeWidth="4" />
      <circle cx="295" cy="142" r="13" fill="#bbb" />
      {shiny && (
        <g fill="#fff" opacity="0.85">
          <path d="M80 104 L100 100 L92 108 Z" />
          <path d="M300 78 l6 -14 l6 14 l-14 -6 h16 Z" />
        </g>
      )}
    </svg>
  );
}
