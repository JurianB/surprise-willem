import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { audioHeldMs, duckMusic, setSpookLevel, startSpooky, startStorm, stopSpooky, stopStorm, thunder } from '../../sound';

const DROPS = Array.from({ length: 90 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 100) / 100 * 1.2,
  dur: 0.55 + ((i * 17) % 40) / 100,
  h: 40 + ((i * 29) % 50),
}));
const STARS = Array.from({ length: 40 }, (_, i) => ({ x: (i * 61) % 100, y: (i * 23) % 45, s: 2 + (i % 3), d: (i % 7) / 3 }));
const BATS = [
  { y: 8, size: 70, dur: 13, delay: 0, dir: 1 },
  { y: 20, size: 48, dur: 9, delay: 2.5, dir: -1 },
  { y: 32, size: 90, dur: 16, delay: 5, dir: 1 },
  { y: 12, size: 56, dur: 11, delay: 7, dir: -1 },
  { y: 26, size: 40, dur: 8, delay: 1, dir: 1 },
  { y: 40, size: 64, dur: 14, delay: 9, dir: -1 },
];
const PUMPKINS = [
  { x: 6, size: 150, d: 0 },
  { x: 24, size: 100, d: 0.6 },
  { x: 47, size: 125, d: 1.1 },
  { x: 70, size: 95, d: 0.3 },
  { x: 86, size: 160, d: 0.9 },
];

/** Snoepogen: zweven door het beeld, de pupil kijkt rond en af en toe knippert hij. */
const EYES = [
  { y: 14, size: 96, dur: 19, delay: 1, dir: 1, iris: '#4ade80' },
  { y: 31, size: 72, dur: 23, delay: 7, dir: -1, iris: '#38bdf8' },
  { y: 22, size: 118, dur: 27, delay: 12, dir: 1, iris: '#f59e0b' },
  { y: 40, size: 64, dur: 17, delay: 4, dir: -1, iris: '#a78bfa' },
  { y: 8, size: 80, dur: 25, delay: 16, dir: -1, iris: '#f472b6' },
];
/** Snoepvingers: kruipen kronkelend omhoog uit de grond, en een paar zweven langs. */
const FINGERS = [
  { x: 11, size: 120, d: 0, c: '#8bdc3a' },
  { x: 27, size: 140, d: 0.8, c: '#ff6fa8' },
  { x: 72, size: 110, d: 0.3, c: '#b6e03a' },
  { x: 87, size: 140, d: 1.2, c: '#ff8a3d' },
];
const FLY_FINGERS = [
  { y: 55, size: 90, dur: 30, delay: 3, dir: 1, c: '#8bdc3a' },
  { y: 46, size: 76, dur: 34, delay: 14, dir: -1, c: '#ff6fa8' },
];

function CandyEye({ iris }: { iris: string }) {
  return (
    <svg className="sp-eye-svg" viewBox="0 0 100 100" width="1em" height="1em">
      <defs>
        <radialGradient id={`eg-${iris.slice(1)}`} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f3e9e4" />
          <stop offset="1" stopColor="#d9bfb8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#eg-${iris.slice(1)})`} stroke="#b88b86" strokeWidth="2" />
      <g stroke="#d94a4a" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".75">
        <path d="M8 46 Q22 44 30 50" />
        <path d="M10 62 Q22 58 28 56" />
        <path d="M92 40 Q78 42 72 48" />
        <path d="M90 60 Q78 58 72 54" />
        <path d="M50 6 Q52 18 50 26" />
      </g>
      <g className="sp-pupil">
        <circle cx="50" cy="50" r="24" fill={iris} stroke="#1a1a1a" strokeWidth="2" />
        <circle cx="50" cy="50" r="11" fill="#111" />
        <circle cx="42" cy="42" r="5" fill="#fff" opacity=".9" />
      </g>
      <ellipse cx="34" cy="26" rx="14" ry="7" fill="#fff" opacity=".55" transform="rotate(-30 34 26)" />
    </svg>
  );
}

function CandyFinger({ color, curl = true }: { color: string; curl?: boolean }) {
  return (
    <svg className="sp-fing-svg" viewBox="0 0 60 170" width="1em" height="2.83em">
      {/* onderste stuk met rafelige 'bloed'-rand */}
      <path d="M12 168 L10 100 Q10 88 30 88 Q50 88 50 100 L48 168 Q40 160 34 168 Q28 158 20 168 Q16 164 12 168Z" fill={color} stroke="rgba(0,0,0,.35)" strokeWidth="2" />
      <path d="M12 168 Q18 158 24 168 Q30 156 36 168 Q42 158 48 168 L48 160 L12 160Z" fill="#c1121f" />
      <path d="M12 118 Q30 126 48 118 M12 138 Q30 146 48 138" stroke="rgba(0,0,0,.25)" strokeWidth="2" fill="none" />
      <g className={curl ? 'sp-fing-tip' : ''}>
        <path d="M11 92 L10 40 Q10 10 30 10 Q50 10 50 40 L49 92 Q30 100 11 92Z" fill={color} stroke="rgba(0,0,0,.35)" strokeWidth="2" />
        <path d="M12 66 Q30 74 48 66" stroke="rgba(0,0,0,.25)" strokeWidth="2" fill="none" />
        <path d="M19 38 Q19 20 30 19 Q41 20 41 38 Q41 46 30 46 Q19 46 19 38Z" fill="#f6efe0" stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />
        <ellipse cx="22" cy="28" rx="3" ry="8" fill="#fff" opacity=".7" />
        <path d="M16 20 Q14 40 17 70" stroke="#fff" strokeWidth="4" opacity=".4" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function boltPath(): { main: string; branch: string } {
  let x = 200 + Math.random() * 400;
  let y = 0;
  const pts = [`${x},${y}`];
  const branchAt = 3 + Math.floor(Math.random() * 3);
  let branchStart = '';
  for (let i = 0; i < 9; i++) {
    x += (Math.random() - 0.5) * 120;
    y += 60 + Math.random() * 40;
    pts.push(`${x.toFixed(0)},${y.toFixed(0)}`);
    if (i === branchAt) branchStart = `${x.toFixed(0)},${y.toFixed(0)}`;
  }
  const [bx, by] = branchStart.split(',').map(Number);
  const branch = `${bx},${by} ${bx + 60 + Math.random() * 50},${by + 60} ${bx + 40 + Math.random() * 60},${by + 130} ${bx + 100},${by + 200}`;
  return { main: pts.join(' '), branch };
}

// extra regen voor de overdreven intro (dichter en veel sneller)
const STORM_DROPS = Array.from({ length: 170 }, (_, i) => ({
  left: (i * 29 + 7) % 100,
  delay: ((i * 41) % 100) / 100 * 0.5,
  dur: 0.28 + ((i * 13) % 20) / 100,
  h: 70 + ((i * 19) % 60),
}));

/** Schermvullend spookbeeld: onweer met bliksem en donder, regen, vleermuizen, brandende pompoenen en mist. */
export default function SpookScene({ quiet = false }: { quiet?: boolean }) {
  const [strike, setStrike] = useState<{ id: number; x: number; main: string; branch: string } | null>(null);
  const [intro, setIntro] = useState(!quiet); // 2 seconden overdreven regen en onweer bij het binnenkomen

  useEffect(() => {
    if (quiet) return;
    startStorm();
    startSpooky();
    const release = duckMusic();
    // het gedicht wordt voorgelezen: de eerste 5 seconden normaal volume (gerekend vanaf het begin van het geluid), daarna de helft
    setSpookLevel(1, 0.05);
    // intro: de eerste 2 s luider (onweer en regen overdreven), dan normaal, na 5 s de helft
    const h = audioHeldMs() + 60;
    const timers = [
      setTimeout(() => setSpookLevel(1.7, 0.1), h),
      setTimeout(() => setSpookLevel(1, 0.6), h + 2000),
      setTimeout(() => setSpookLevel(0.5), h + 5000),
    ];
    return () => {
      timers.forEach(clearTimeout);
      stopStorm();
      stopSpooky();
      release();
    };
  }, [quiet]);

  useEffect(() => {
    let alive = true;
    let id = 0;
    let t: number;
    const next = (ms: number) => {
      t = window.setTimeout(() => {
        if (!alive) return;
        id++;
        const p = boltPath();
        setStrike({ id, x: Math.random() * 60 + 10, ...p });
        if (!quiet) thunder(0.25 + Math.random() * 0.9);
        next(4000 + Math.random() * 5000);
      }, ms);
    };
    // intro: vier bliksems met donder vlak achter elkaar (gerekend vanaf het moment dat het geluid mag starten)
    const h = quiet ? 0 : audioHeldMs();
    const introTimers = quiet
      ? []
      : [0, 350, 800, 1300].map((ms) =>
          setTimeout(() => {
            if (!alive) return;
            id++;
            setStrike({ id, x: Math.random() * 70 + 10, ...boltPath() });
          }, h + ms),
        );
    if (!quiet) [0.05, 0.4, 0.85, 1.35].forEach((d) => thunder(d));
    const endIntro = setTimeout(() => setIntro(false), h + 2000);
    next(h + 3800);
    return () => {
      alive = false;
      clearTimeout(t);
      clearTimeout(endIntro);
      introTimers.forEach(clearTimeout);
    };
  }, [quiet]);

  const flicker = useMemo(() => PUMPKINS.map((p) => ({ ...p, dur: 1.6 + p.d })), []);

  return (
    <div className="spook-full" aria-hidden="true">
      <div className="sp-sky" />
      {STARS.map((s, i) => (
        <span key={i} className="sp-star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
      ))}
      <div className="sp-moon">🌕</div>
      <div className="sp-cloud c1" />
      <div className="sp-cloud c2" />
      <div className="sp-cloud c3" />

      {strike && (
        <svg key={strike.id} className="sp-bolt" style={{ left: `${strike.x}%` }} viewBox="0 0 800 800">
          <polyline points={strike.main} fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" />
          <polyline points={strike.branch} fill="none" stroke="#dfe9ff" strokeWidth="5" strokeLinejoin="round" />
        </svg>
      )}

      {/* silhouet: heuvel, kale bomen en een spookhuis met flikkerende ramen */}
      <svg className="sp-hill" viewBox="0 0 1920 400" preserveAspectRatio="none">
        <path d="M0 400 V250 Q300 140 620 230 T1240 210 T1920 240 V400 Z" fill="#06050d" />
      </svg>
      <svg className="sp-house" viewBox="0 0 300 300">
        <path d="M20 300 V150 L70 150 L70 100 L100 100 L100 60 L130 20 L160 60 L160 100 L200 100 L200 130 L280 130 L280 300 Z" fill="#050409" />
        <rect className="sp-win w1" x="110" y="170" width="26" height="36" fill="#ffb300" />
        <rect className="sp-win w2" x="170" y="190" width="26" height="36" fill="#ffb300" />
        <rect className="sp-win w3" x="225" y="170" width="26" height="36" fill="#ff8f00" />
      </svg>
      <svg className="sp-tree t1" viewBox="0 0 200 400"><path d="M95 400 L100 200 L60 120 M100 200 L150 140 L170 90 M100 250 L40 190 M100 160 L110 60 M130 170 L180 160" stroke="#050409" strokeWidth="12" fill="none" strokeLinecap="round" /></svg>
      <svg className="sp-tree t2" viewBox="0 0 200 400"><path d="M95 400 L100 220 L50 150 L20 90 M100 220 L160 130 M100 180 L90 70 M70 200 L10 190" stroke="#050409" strokeWidth="14" fill="none" strokeLinecap="round" /></svg>

      {BATS.map((b, i) => (
        <div
          key={i}
          className={`sp-bat ${b.dir > 0 ? 'ltr' : 'rtl'}`}
          style={{ top: `${b.y}%`, fontSize: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}
        >
          <span style={{ animationDuration: `${0.25 + (i % 3) * 0.08}s` }}>🦇</span>
        </div>
      ))}
      {EYES.map((e, i) => (
        <div
          key={`eye${i}`}
          className={`sp-eye ${e.dir > 0 ? 'ltr' : 'rtl'}`}
          style={{ top: `${e.y}%`, fontSize: e.size, animationDuration: `${e.dur}s`, animationDelay: `${e.delay}s` }}
        >
          <span className="sp-eye-in" style={{ animationDelay: `${i * 0.7}s` }}>
            <span className="sp-eye-look" style={{ animationDuration: `${3 + (i % 3)}s`, animationDelay: `${i * 0.4}s` }}>
              <CandyEye iris={e.iris} />
            </span>
          </span>
        </div>
      ))}
      {FLY_FINGERS.map((f, i) => (
        <div
          key={`ff${i}`}
          className={`sp-flyfing ${f.dir > 0 ? 'ltr' : 'rtl'}`}
          style={{ top: `${f.y}%`, fontSize: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
        >
          <span className="sp-flyfing-in" style={{ animationDuration: `${6 + i * 2}s` }}>
            <CandyFinger color={f.c} />
          </span>
        </div>
      ))}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="sp-ghost"
          style={{ left: `${18 + i * 30}%`, bottom: `${30 + (i % 2) * 12}%` }}
          animate={{ y: [0, -40, 0], x: [0, i % 2 ? 50 : -50, 0], opacity: [0.25, 0.7, 0.25] }}
          transition={{ duration: 5 + i, repeat: Infinity }}
        >
          👻
        </motion.span>
      ))}

      <div className="sp-ground" />
      {FINGERS.map((f, i) => (
        <div key={`f${i}`} className="sp-fing" style={{ left: `${f.x}%`, fontSize: f.size, animationDelay: `${f.d}s` }}>
          <CandyFinger color={f.c} />
        </div>
      ))}
      {flicker.map((p, i) => (
        <div key={i} className="sp-pk" style={{ left: `${p.x}%`, fontSize: p.size }}>
          <div className="sp-glow" style={{ animationDuration: `${p.dur}s`, animationDelay: `${p.d}s` }} />
          <span className="sp-pk-body" style={{ animationDuration: `${p.dur}s`, animationDelay: `${p.d}s` }}>🎃</span>
          <span className="sp-candle" style={{ animationDelay: `${p.d}s` }}>🕯️</span>
        </div>
      ))}

      <div className="sp-fog f1" />
      <div className="sp-fog f2" />
      <div className={`sp-rain ${intro ? 'heavy' : ''}`}>
        {DROPS.map((d, i) => (
          <i key={i} style={{ left: `${d.left}%`, height: d.h, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
        ))}
        {intro && STORM_DROPS.map((d, i) => (
          <i key={`s${i}`} className="storm" style={{ left: `${d.left}%`, height: d.h, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
        ))}
      </div>
      {strike && <div key={`f${strike.id}`} className="sp-flash" />}
      <div className="sp-vignette" />
    </div>
  );
}
