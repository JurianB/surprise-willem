import { useMemo } from 'react';

const SPARKS = ['✦', '✧', '★', '✨'];
const BOKEH = ['#ff4a8a', '#ffd24a', '#4af0ff', '#7dff6a', '#ffffff'];

// Sfeerlaag: draaiende lichtbundels, sterretjes en zwevende lichtbolletjes.
export default function Ambient({ variant = 'beams' }: { variant?: 'beams' | 'burst' }) {
  const sparks = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        left: (i * 677) % 1880,
        top: (i * 389) % 1000,
        size: 18 + ((i * 13) % 34),
        delay: (i % 9) * 0.37,
        dur: 1.4 + (i % 5) * 0.5,
        ch: SPARKS[i % SPARKS.length],
      })),
    [],
  );
  const bokeh = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => ({
        left: (i * 251) % 1850,
        size: 60 + ((i * 37) % 120),
        delay: (i * 1.3) % 9,
        dur: 9 + (i % 6) * 2,
        color: BOKEH[i % BOKEH.length],
      })),
    [],
  );

  return (
    <div className="ambient" aria-hidden="true">
      {variant === 'burst' && <div className="sunburst" />}
      <div className="beam b1" />
      <div className="beam b2" />
      <div className="beam b3" />
      {bokeh.map((b, i) => (
        <span
          key={`b${i}`}
          className="bokeh"
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
          }}
        />
      ))}
      {sparks.map((s, i) => (
        <span
          key={`s${i}`}
          className="spark"
          style={{
            left: s.left,
            top: s.top,
            fontSize: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        >
          {s.ch}
        </span>
      ))}
    </div>
  );
}
