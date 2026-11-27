import Ambient from '../components/Ambient';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Person from '../components/Person';
import Bubble from '../components/Bubble';
import Car from '../components/Car';
import { sfx } from '../sound';
import { burst } from '../fx';

function Sander() {
  return (
    <svg viewBox="0 0 160 100" width="220" aria-hidden="true">
      <rect x="10" y="60" width="130" height="28" rx="8" fill="#555" stroke="#111" strokeWidth="4" />
      <rect x="24" y="22" width="86" height="44" rx="16" fill="#f5b82e" stroke="#111" strokeWidth="4" />
      <rect x="110" y="34" width="40" height="14" rx="6" fill="#222" />
      <circle cx="66" cy="44" r="10" fill="#111" />
    </svg>
  );
}

export default function Werkplaats({ onNext }: { onNext: () => void }) {
  const [step, setStep] = useState(0);

  const advance = () => {
    const n = step + 1;
    setStep(n);
    if (n === 1) sfx.wrong();
    if (n === 2) sfx.boing();
    if (n === 3) {
      sfx.fanfare();
      burst(0.5, 0.6);
    }
  };

  const willemLine = [
    'Nina, afblijven! Dit is Willems Schuurmachine!',
    'Eh... dat is eigenlijk mijn schuurmachine...',
    'Ik klus steeds beter, hoor. Kijk, bijna recht!',
    'Oudste auto van het stel? Een Waardevol Wrak, ja!',
  ][step];

  const ninaLine = [
    'Waarom mag ik niet schuren?',
    'Welnee, dat is Willem’s schuurmachine 😇',
    'Willem, Wil Je De Wasmachine Even Waterpas Waarderen?',
    'Mijn nieuwe auto staat er heerlijk bij!',
  ][step];

  const buttons = [
    '⏩ Een paar weken later…',
    '🔧 Willem klust zich een weg',
    '🚗 Naar de oprit',
  ];

  return (
    <div className="scene werk">
      <Ambient />
      <div className="pegboard" />
      <div className="werk-title">🔨 Willems Werkplaats &middot; Het Nieuwe Huis</div>
      <div className="house-badge">🏠 Nieuw filiaal: Willem &amp; Nina</div>

      {step < 3 && (
        <>
          <motion.div
            className="willem-work"
            animate={step === 1 ? { x: [0, -8, 8, 0] } : { y: [0, -8, 0] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            <Person
              mood={step === 0 ? 'smug' : step === 1 ? 'sad' : 'happy'}
              hardhat
              jacket="#c9532a"
              tie={null}
              width={400}
              wave={step === 0}
            />
            {step === 0 && (
              <motion.div
                className="sander-held"
                animate={{ rotate: [-6, 6, -6] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                <Sander />
              </motion.div>
            )}
            <div className="name-tag">Willem (klust)</div>
          </motion.div>

          <motion.div className="nina-work" animate={{ y: [0, -6, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}>
            <Person
              mood={step === 0 ? 'sad' : 'happy'}
              hair="#7a4a26"
              hairStyle="long"
              coat
              tie={null}
              width={400}
              flip
              wave={step === 0}
            />
            <div className="name-tag">Nina (huisarts)</div>
          </motion.div>

          {step >= 1 && (
            <motion.div
              className="sander-live"
              initial={{ scale: 0 }}
              animate={{ scale: 1, x: [0, 4, -4, 0] }}
              transition={{ x: { duration: 0.15, repeat: Infinity } }}
            >
              <Sander />
              <div className="sander-label">Willem&rsquo;s schuurmachine™</div>
              <div className="dust">💨 ✨ 💨</div>
            </motion.div>
          )}

          {step === 0 && <div className="no-sign">🚫 Nina mag niet schuren</div>}

          <Bubble text={willemLine} style={{ left: 90, top: 150, width: 520 }} tail="bottom" />
          <Bubble text={ninaLine} style={{ left: 1260, top: 150, width: 520 }} tail="bottom" />

          <motion.button
            key={step}
            className="big-btn next-btn"
            onClick={advance}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {buttons[step]}
          </motion.button>
        </>
      )}

      {step >= 3 && (
        <>
          <div className="oprit" />
          <motion.div
            className="car old"
            initial={{ x: -700 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 60, damping: 14 }}
          >
            <Car color="#1b2f6b" width={640} />
            <motion.div
              className="trophy"
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: -8 }}
              transition={{ delay: 1, type: 'spring', stiffness: 220, damping: 10 }}
            >
              🏆 Oudste auto van het stel!
              <small>Donkerblauwe Ford Fiësta</small>
            </motion.div>
          </motion.div>
          <motion.div
            className="car new"
            initial={{ x: 900 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 60, damping: 14, delay: 0.4 }}
          >
            <Car color="#e8e8f0" width={640} shiny />
            <div className="new-label">✨ Nina&rsquo;s nieuwe auto</div>
          </motion.div>
          <Bubble text={willemLine} style={{ left: 90, top: 230, width: 540 }} tail="bottom" />
          <Bubble text={ninaLine} style={{ left: 1290, top: 230, width: 540 }} tail="bottom" />
          <motion.button
            className="big-btn next-btn pulse"
            onClick={onNext}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
          >
            🛒 Terug naar de winkel →
          </motion.button>
        </>
      )}

      <AnimatePresence />
    </div>
  );
}
