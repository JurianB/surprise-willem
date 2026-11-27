import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface Props {
  text: string;
  style?: CSSProperties;
  tail?: 'left' | 'right' | 'bottom';
  /** 0..1: toont een slider-balk die laat zien wanneer de volgende uitspraak komt. */
  progress?: number;
}

export default function Bubble({ text, style, tail = 'left', progress }: Props) {
  return (
    <div className="bubble-slot" style={style}>
      <AnimatePresence mode="wait">
        <motion.div
          key={text}
          className={`bubble tail-${tail} ${progress !== undefined ? 'with-bar' : ''}`}
          initial={{ opacity: 0, scale: 0.7, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
        >
          {text}
          {progress !== undefined && (
            <div className="bubble-bar">
              <div style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }} />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
