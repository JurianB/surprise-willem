import type { ReactNode } from 'react';

export type Mood = 'happy' | 'smug' | 'shocked' | 'sad' | 'cool';

export interface PersonProps {
  mood?: Mood;
  hair?: string;
  hairStyle?: 'quiff' | 'short' | 'long';
  skin?: string;
  jacket?: string;
  tie?: string | null;
  shades?: boolean;
  hardhat?: boolean;
  cap?: boolean;
  coat?: boolean;
  vest?: boolean;
  vestText?: string;
  vestColor?: string;
  wave?: boolean;
  width?: number;
  flip?: boolean;
  extra?: ReactNode;
}

const INK = '#4a2418';

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'shocked':
      return <ellipse cx="150" cy="194" rx="15" ry="19" fill="#5a1a1a" stroke={INK} strokeWidth="4" />;
    case 'sad':
      return <path d="M124 200 Q150 176 176 200" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
    case 'smug':
    case 'cool':
      return <path d="M120 186 Q150 206 184 178" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
    default:
      return (
        <path d="M116 180 Q150 226 184 180 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      );
  }
}

function Eyes({ mood }: { mood: Mood }) {
  const big = mood === 'shocked';
  const r = big ? 12 : 9;
  return (
    <g>
      <circle cx="126" cy="152" r={r} fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="174" cy="152" r={r} fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx={mood === 'smug' ? 129 : 126} cy="153" r={big ? 3.5 : 5} fill="#244a7a" />
      <circle cx={mood === 'smug' ? 177 : 174} cy="153" r={big ? 3.5 : 5} fill="#244a7a" />
      <path
        d={mood === 'sad' ? 'M110 132 Q126 140 142 130' : 'M110 134 Q126 124 142 132'}
        fill="none"
        stroke="#6a4520"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d={mood === 'sad' ? 'M158 130 Q174 140 190 132' : 'M158 132 Q174 124 190 134'}
        fill="none"
        stroke="#6a4520"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );
}

export default function Person({
  mood = 'happy',
  hair = '#b88a4a',
  hairStyle = 'quiff',
  skin = '#f4c9a4',
  jacket = '#1c2b5a',
  tie = '#8c1c34',
  shades = false,
  hardhat = false,
  cap = false,
  coat = false,
  vest = false,
  vestText = 'SECURITY',
  vestColor = '#f7d417',
  wave = false,
  width = 300,
  flip = false,
  extra,
}: PersonProps) {
  const bodyColor = coat ? '#ffffff' : jacket;
  const armPath = wave ? 'M72 268 Q18 244 34 176' : 'M72 268 Q40 330 50 384';
  const handCy = wave ? 164 : 392;
  const handCx = wave ? 34 : 50;

  return (
    <svg
      viewBox="0 0 300 440"
      width={width}
      height={(width * 440) / 300}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, overflow: 'visible' }}
      aria-hidden="true"
    >
      {/* lang haar achter het hoofd */}
      {hairStyle === 'long' && (
        <path d="M82 140 Q64 290 98 312 L202 312 Q236 290 218 140 Z" fill={hair} />
      )}

      {/* lichaam */}
      <path d="M52 440 L66 262 Q150 218 234 262 L248 440 Z" fill={bodyColor} stroke="#0d1633" strokeWidth="3" />
      {coat && <path d="M150 260 L150 440" stroke="#cfd6e6" strokeWidth="3" />}
      {!coat && <path d="M125 236 L175 236 L150 330 Z" fill="#fff" />}
      {coat && <path d="M122 236 L178 236 L150 320 Z" fill="#dff0ff" />}
      {tie && !coat && (
        <path d="M143 246 L157 246 L163 332 L150 348 L137 332 Z" fill={tie} stroke="#4a0e1c" strokeWidth="2" />
      )}
      {coat && (
        <path
          d="M118 240 Q100 330 132 340 M182 240 Q200 330 168 340"
          fill="none"
          stroke="#2a2a2a"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {vest && (
        <g>
          <path d="M72 262 L134 246 L134 440 L56 440 Z" fill={vestColor} />
          <path d="M228 262 L166 246 L166 440 L244 440 Z" fill={vestColor} />
          <rect x="56" y="360" width="188" height="14" fill="#cfcfcf" />
          <text
            x="150"
            y="410"
            textAnchor="middle"
            fontSize="22"
            fontWeight="700"
            fill="#222"
            fontFamily="sans-serif"
            transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}
          >
            {vestText}
          </text>
        </g>
      )}

      {/* hals */}
      <rect x="133" y="188" width="34" height="56" fill={skin} />

      {/* armen */}
      <g className={wave ? 'wave' : ''}>
        <path d={armPath} stroke={bodyColor} strokeWidth="40" strokeLinecap="round" fill="none" />
        <circle cx={handCx} cy={handCy} r="23" fill={skin} stroke="#b98a64" strokeWidth="2" />
      </g>
      <path d="M228 268 Q260 330 250 384" stroke={bodyColor} strokeWidth="40" strokeLinecap="round" fill="none" />
      <circle cx="250" cy="392" r="23" fill={skin} stroke="#b98a64" strokeWidth="2" />

      {/* hoofd */}
      <circle cx="92" cy="156" r="12" fill={skin} stroke="#b98a64" strokeWidth="2" />
      <circle cx="208" cy="156" r="12" fill={skin} stroke="#b98a64" strokeWidth="2" />
      <ellipse cx="150" cy="150" rx="58" ry="68" fill={skin} stroke="#b98a64" strokeWidth="2" />
      <ellipse cx="116" cy="178" rx="12" ry="7" fill="#f0a08a" opacity="0.45" />
      <ellipse cx="184" cy="178" rx="12" ry="7" fill="#f0a08a" opacity="0.45" />
      <path d="M150 156 Q144 172 152 176" fill="none" stroke="#c98f68" strokeWidth="3" strokeLinecap="round" />

      {!shades && <Eyes mood={mood} />}
      <Mouth mood={mood} />

      {shades && (
        <g>
          <path d="M100 140 H198 V158 Q198 176 174 176 Q150 176 150 158 Q150 176 126 176 Q100 176 100 158 Z" fill="#111" />
          <path d="M104 144 L122 144 L112 156 Z" fill="#555" opacity="0.7" />
          <path d="M156 144 L174 144 L164 156 Z" fill="#555" opacity="0.7" />
        </g>
      )}

      {/* haar */}
      {hairStyle === 'quiff' && (
        <g fill={hair} stroke="#8a6230" strokeWidth="2">
          <path d="M90 142 Q80 84 140 70 Q206 60 214 130 Q200 96 164 96 Q116 92 100 138 Z" />
          <path d="M112 86 Q146 22 214 64 Q172 56 150 84 Z" />
        </g>
      )}
      {hairStyle === 'short' && (
        <path d="M92 138 Q84 84 144 80 Q210 78 208 138 Q196 104 150 104 Q106 104 92 138 Z" fill={hair} stroke="#3a2412" strokeWidth="2" />
      )}
      {hairStyle === 'long' && (
        <path d="M88 150 Q80 84 150 78 Q222 80 212 150 Q196 100 150 104 Q110 104 88 150 Z" fill={hair} />
      )}

      {hardhat && (
        <g>
          <path d="M84 116 Q150 20 216 116 Z" fill="#f5b82e" stroke="#a87408" strokeWidth="3" />
          <rect x="72" y="112" width="156" height="14" rx="7" fill="#e0a21c" stroke="#a87408" strokeWidth="3" />
          <rect x="140" y="52" width="20" height="62" fill="#e0a21c" />
        </g>
      )}
      {cap && (
        <g>
          <path d="M86 112 Q150 40 214 112 Z" fill="#1a1a1a" stroke="#000" strokeWidth="3" />
          <path d="M80 112 H236 Q220 128 170 124 H86 Z" fill="#111" />
          <circle cx="150" cy="82" r="9" fill="#f7d417" />
        </g>
      )}

      {coat && (
        <g transform="translate(150 292)">
          <circle r="10" fill="#9aa5b8" stroke="#333" strokeWidth="3" />
        </g>
      )}

      {extra}
    </svg>
  );
}

export function Willem(props: PersonProps) {
  return <Person {...props} />;
}
