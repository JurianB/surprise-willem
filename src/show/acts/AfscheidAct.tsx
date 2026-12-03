import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../../sound';
import { playFaded } from '../fade';
import { pushAct, useCountdown } from '../ui';
import type { ActProps } from './types';

const LOCK_SECONDS = 15;

/** Een zwaaiende figuur op het dek: Sint (rood, mijter, baard) of Piet (donker gezicht, kleurige muts). */
function Waver({ x, y, who, color, delay = 0, scale = 1 }: { x: number; y: number; who: 'sint' | 'piet'; color: string; delay?: number; scale?: number }) {
  const sint = who === 'sint';
  const skin = sint ? '#f1c9a5' : '#5b3a29';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g>
      <animateTransform attributeName="transform" type="rotate" values="-2 0 0;2 0 0;-2 0 0" dur="1.8s" begin={`${delay}s`} repeatCount="indefinite" />
      {/* lijf */}
      <path d="M-46 0 L-34 -118 Q0 -140 34 -118 L46 0 Z" fill={color} />
      {sint && <path d="M-6 -126 L6 -126 L8 0 L-8 0 Z" fill="#f4c542" />}
      {!sint && <path d="M-46 0 L-40 -30 L40 -30 L46 0 Z" fill="#222" />}
      {/* andere arm (rustig) */}
      <path d="M-34 -112 Q-62 -80 -52 -44" stroke={color} strokeWidth="18" strokeLinecap="round" fill="none" />
      <circle cx="-52" cy="-42" r="10" fill={skin} />
      {/* zwaaiende arm */}
      <g transform="translate(34 -112)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-22 0 0;26 0 0;-22 0 0" dur="0.9s" begin={`${delay}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" />
          <path d="M0 0 Q34 -40 30 -92" stroke={color} strokeWidth="18" strokeLinecap="round" fill="none" />
          <circle cx="30" cy="-98" r="11" fill={skin} />
        </g>
      </g>
      {/* hoofd */}
      <circle cx="0" cy="-150" r="34" fill={skin} />
      <circle cx="-12" cy="-155" r="4" fill="#222" />
      <circle cx="12" cy="-155" r="4" fill="#222" />
      <path d="M-12 -140 Q0 -130 12 -140" stroke="#222" strokeWidth="3" fill="none" strokeLinecap="round" />
      {sint ? (
        <>
          <path d="M-34 -150 Q-40 -96 0 -88 Q40 -96 34 -150 Q20 -126 0 -128 Q-20 -126 -34 -150 Z" fill="#fff" />
          <path d="M-30 -178 L0 -246 L30 -178 Z" fill="#c62828" />
          <rect x="-34" y="-186" width="68" height="14" rx="4" fill="#f4c542" />
          <rect x="-4" y="-232" width="8" height="40" fill="#f4c542" />
        </>
      ) : (
        <>
          <path d="M-36 -168 Q0 -214 36 -168 Q0 -182 -36 -168 Z" fill={color === '#c62828' ? '#1565c0' : '#2e7d32'} />
          <circle cx="34" cy="-176" r="9" fill="#f4c542" />
        </>
      )}
      </g>
    </g>
  );
}

/** Afscheid: de stoomboot vaart bij zonsondergang weg, Sint en Pieten zwaaien. "Bekijk ranglijst" komt na 10 seconden vrij. */
export default function AfscheidAct({ onDone }: ActProps<'afscheid'>) {
  const left = useCountdown(LOCK_SECONDS, true, 0);
  const ready = left === 0;

  useEffect(() => {
    pushAct({ id: 'einde', kind: 'wait', title: 'Dag Sinterklaasje! 🎅', text: '🚢 Tot volgend jaar! Kijk naar de tv.' });
    sfx.fanfare();
    const a = new Audio('./audio/dag.mp3');
    const fx = playFaded(a, 0.85);
    return () => fx.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scene show-scene afscheid">
      <svg className="afscheid-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id="af-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2b1b5e" />
            <stop offset=".35" stopColor="#c2417a" />
            <stop offset=".62" stopColor="#ff8a3d" />
            <stop offset="1" stopColor="#ffd36b" />
          </linearGradient>
          <linearGradient id="af-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9763f" />
            <stop offset=".3" stopColor="#7a3b6e" />
            <stop offset="1" stopColor="#1d1743" />
          </linearGradient>
          <radialGradient id="af-sun" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#fff6c2" />
            <stop offset=".6" stopColor="#ffd25a" />
            <stop offset="1" stopColor="rgba(255,190,80,0)" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#af-sky)" />
        <circle cx="1280" cy="640" r="260" fill="url(#af-sun)" />
        <circle cx="1280" cy="650" r="110" fill="#fff3b0" />
        {[[260, 220, 1], [820, 140, 0.8], [1560, 260, 1.1], [1100, 360, 0.7]].map(([cx, cy, s], i) => (
          <motion.g key={i} animate={{ x: [0, 40, 0] }} transition={{ duration: 18 + i * 4, repeat: Infinity, ease: 'easeInOut' }}>
            <g transform={`translate(${cx} ${cy}) scale(${s})`} fill="rgba(255,220,200,.55)">
              <ellipse cx="0" cy="0" rx="150" ry="28" />
              <ellipse cx="-50" cy="-20" rx="70" ry="30" />
              <ellipse cx="40" cy="-26" rx="80" ry="34" />
            </g>
          </motion.g>
        ))}
        <rect y="700" width="1920" height="380" fill="url(#af-sea)" />
        {/* zonnebaan op het water */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <motion.rect key={i} x={1280 - (150 - i * 18)} y={716 + i * 46} width={(150 - i * 18) * 2} height="10" rx="5" fill="rgba(255,235,160,.7)" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 2 + i * 0.3, repeat: Infinity }} />
        ))}

        {/* de stoomboot deint rustig weg */}
        <g transform="translate(0 70)">
        <motion.g animate={{ x: [0, 90], y: [0, 0] }} transition={{ duration: 22, ease: 'linear' }}>
          <motion.g animate={{ y: [0, -10, 0], rotate: [-1.2, 1.2, -1.2] }} transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '620px 800px', transformBox: 'view-box' } as never}>
            {/* rook uit de schoorsteen */}
            {[0, 1, 2, 3].map((i) => (
              <motion.circle key={i} cx={760} cy={430} r={26} fill="rgba(60,40,70,.5)" animate={{ cx: [760, 900 + i * 40], cy: [430, 300 - i * 30], r: [20, 70], opacity: [0.7, 0] }} transition={{ duration: 4, repeat: Infinity, delay: i, ease: 'easeOut' }} />
            ))}
            {/* schoorsteen en cabine */}
            <rect x="730" y="440" width="62" height="130" fill="#222" />
            <rect x="722" y="430" width="78" height="22" rx="4" fill="#c62828" />
            <rect x="420" y="560" width="400" height="120" rx="8" fill="#f5efe3" />
            {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={470 + i * 70} cy={620} r="20" fill="#7fc4e8" stroke="#8a6a3b" strokeWidth="6" />)}
            <rect x="400" y="548" width="440" height="16" rx="6" fill="#8a6a3b" />
            {/* mast met vlag */}
            <rect x="880" y="400" width="8" height="280" fill="#6a4a2a" />
            <motion.path d="M888 404 L980 424 L888 448 Z" fill="#c62828" animate={{ d: ['M888 404 L980 424 L888 448 Z', 'M888 404 L968 416 L888 448 Z', 'M888 404 L980 424 L888 448 Z'] }} transition={{ duration: 1.4, repeat: Infinity }} />
            {/* romp */}
            <path d="M240 680 L1010 680 L940 800 L330 800 Z" fill="#26283d" />
            <path d="M246 692 L1004 692" stroke="#c62828" strokeWidth="14" />
            <path d="M330 800 L940 800" stroke="#111" strokeWidth="6" />
            {/* reling */}
            <path d="M300 680 L300 634 M1000 680 L1000 634" stroke="#f5efe3" strokeWidth="6" />
            {/* figuren op het dek */}
            <Waver x={470} y={680} who="piet" color="#c62828" delay={0.2} scale={0.9} />
            <Waver x={600} y={680} who="piet" color="#1565c0" delay={0.5} scale={0.92} />
            <Waver x={880} y={680} who="piet" color="#2e7d32" delay={0.8} scale={0.9} />
            <Waver x={740} y={680} who="sint" color="#c62828" delay={0} scale={1.1} />
          </motion.g>
        </motion.g>
        </g>
        {/* golfjes voor de boot */}
        {[0, 1, 2].map((i) => (
          <motion.path key={i} d="M-100 0 Q-50 -16 0 0 T100 0 T200 0 T300 0 T400 0 T500 0 T600 0 T700 0 T800 0 T900 0 T1000 0 T1100 0 T1200 0 T1300 0 T1400 0 T1500 0 T1600 0 T1700 0 T1800 0 T1900 0 T2000 0" transform={`translate(0 ${790 + i * 60})`} fill="none" stroke={i === 0 ? 'rgba(255,215,150,.55)' : 'rgba(255,200,180,.3)'} strokeWidth="6" animate={{ x: [0, -100] }} transition={{ duration: 3 + i, repeat: Infinity, ease: 'linear' }} />
        ))}
        <rect y="830" width="1920" height="250" fill="rgba(29,23,67,.55)" />
      </svg>

      <motion.h1 className="afscheid-title" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 3, ease: 'easeOut', delay: 0.6 }}>
        Dag Willem 👋
      </motion.h1>
      <motion.div className="afscheid-lines" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.2, duration: 3 }}>
        <p>Willem het plagen en jouw surprise zijn nu klaar,</p>
        <p>Hopelijk ben je blij, tot volgend jaar!</p>
      </motion.div>
      <motion.div className="afscheid-sign" initial={{ opacity: 0, y: 50, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 5, type: 'spring', stiffness: 110, damping: 11 }} style={{ transformOrigin: 'left bottom' }}>Groetjes Sinterklaas en zijn ICT-pieten</motion.div>
      <button className={`big-btn studio-go ${ready ? '' : 'locked'}`} disabled={!ready} onClick={onDone}>
        🏆 Bekijk ranglijst{ready ? '' : ` (${left})`}
      </button>
    </div>
  );
}
