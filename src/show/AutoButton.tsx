import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Uitgeschakelde primaire knop die zichzelf als voortgangsbalk vult; na `seconds` seconden gaat de show vanzelf verder. */
export default function AutoButton({ seconds = 10, onDone, children }: { seconds?: number; onDone: () => void; children: ReactNode }) {
  const [p, setP] = useState(0);
  const cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const x = (Date.now() - start) / (seconds * 1000);
      if (x >= 1) {
        clearInterval(iv);
        setP(1);
        cb.current();
      } else setP(x);
    }, 100);
    return () => clearInterval(iv);
  }, [seconds]);
  return (
    <button className="big-btn auto-btn" disabled aria-label="Automatisch verder">
      <span className="auto-fill" style={{ animationDuration: `${seconds}s` }} />
      <span className="auto-label">
        {children} <small>over {Math.max(0, Math.ceil((1 - p) * seconds))}s</small>
      </span>
    </button>
  );
}
