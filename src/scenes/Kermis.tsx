import Ambient from '../components/Ambient';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Person from '../components/Person';
import Bubble from '../components/Bubble';
import { sfx, startLoop, stopLoop } from '../sound';
import { fadeVolume } from '../show/fade';
import { useSettings } from '../settings';
import { burst } from '../fx';

const PRICES = [100, 75, 50, 25, 0];

const CHAPTERS = ['De aankomst', 'Het refrein', 'De broeken zakken', 'De hele kermis kijkt', 'De kermis-medewerker'];
const BTN = ['🎶 Zet het refrein op!', '⬇️ En toen…', '⬇️ Nog lager!', '👀 Wat gebeurde er toen?'];

export default function Kermis({ onNext }: { onNext: () => void }) {
  const s = useSettings();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [step, setStep] = useState(0);

  // Eigen mp3 (public/audio/kermis-refrein.mp3): speelt het refrein, achtergrondmuziek even uit
  useEffect(() => {
    if (!s.kermisMusic) return;
    const a = new Audio('./audio/kermis-refrein.mp3');
    a.loop = true;
    a.volume = 0;
    audioRef.current = a;
    let playing = false;
    let stopFade = () => undefined as void;
    a.play()
      .then(() => {
        playing = true;
        stopLoop();
        stopFade = fadeVolume(a, 0.85, 800);
      })
      .catch(() => {
        /* geen bestand of geen toestemming: kermis blijft stil */
      });
    return () => {
      stopFade();
      fadeVolume(a, 0, 600, () => a.pause());
      audioRef.current = null;
      if (playing) startLoop();
    };
  }, [s.kermisMusic]);
  const caught = step >= PRICES.length - 1;
  const price = PRICES[step];

  const lower = () => {
    if (caught) return;
    const next = step + 1;
    setStep(next);
    if (next >= PRICES.length - 1) {
      sfx.wrong();
    } else {
      sfx.down();
    }
  };

  const lines = [
    '🎪 Vorig jaar, op de kermis… weten jullie het nog?',
    'Het refrein knalde uit de boxen en de stemming zat er goed in. Willem & Maarten voelden zich onoverwinnelijk!',
    'Toen zakten de broeken sneller dan de prijzen… 🍑 “Alles moet weg!”',
    'De hele kermis keek mee. Maarten grijnsde, Willem lachte… tot er iemand in een hesje aankwam.',
    'Heren, rustig aan… dit is een kermis, geen uitverkoop. Even meekomen? 🎡',
  ];

  return (
    <div className="scene kermis">
      <Ambient />
      <div className="tent" />
      <div className="bulbs" />

      <div className="kermis-title">🎪 Willems Wilde Kermis-Korting</div>
      <div className="chapter">📖 Vorig jaar op de kermis · hoofdstuk {step + 1}/5: {CHAPTERS[step]}</div>

      <div className="price-board">
        <div className="price-label">Alles Moet Weg!</div>
        <motion.div
          key={price}
          className="price-value"
          initial={{ y: -40, scale: 1.3, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12 }}
        >
          €{price}
        </motion.div>
        <div className="price-sub">per Wow-Waar</div>
      </div>

      <motion.div
        className="duo willem-side"
        animate={caught ? { x: [0, -10, 10, -10, 10, -700], rotate: [0, -3, 3, -3, 3, -10] } : { y: [0, -14, 0] }}
        transition={caught ? { duration: 1.6, delay: 1.2, times: [0, 0.15, 0.3, 0.45, 0.6, 1] } : { duration: 1.4, repeat: Infinity }}
      >
        <Person mood={caught ? 'shocked' : 'happy'} wave={!caught} width={380} />
        <div className="name-tag">Willem</div>
      </motion.div>

      <motion.div
        className="duo maarten-side"
        animate={caught ? { x: [0, 10, -10, 10, -10, -1100], rotate: [0, 3, -3, 3, -3, -10] } : { y: [0, -14, 0] }}
        transition={caught ? { duration: 1.6, delay: 1.35, times: [0, 0.15, 0.3, 0.45, 0.6, 1] } : { duration: 1.4, repeat: Infinity, delay: 0.4 }}
      >
        <Person
          mood={caught ? 'shocked' : 'happy'}
          hair="#6b4a2a"
          hairStyle="short"
          jacket="#2d6a3f"
          tie={null}
          wave={!caught}
          width={380}
          flip
        />
        <div className="name-tag">Maarten</div>
      </motion.div>

      <AnimatePresence>
        {caught && (
          <motion.div
            className="guard"
            initial={{ x: 1000, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 4.8, delay: 0.8, ease: 'easeOut' }}
          >
            {/* rustig komen aanwandelen: licht wiegende pas */}
            <motion.div
              animate={{ y: [0, -9, 0], rotate: [-1.5, 1.5, -1.5] }}
              transition={{ duration: 1.2, repeat: 4, ease: 'easeInOut', delay: 0.8 }}
              style={{ transformOrigin: '50% 100%' }}
            >
              <Person
                mood="smug"
                hair="#3a2a1a"
                hairStyle="short"
                jacket="#2b2b2b"
                tie={null}
                cap
                vest
                vestText="KERMIS"
                vestColor="#ff8a00"
                width={400}
                flip
              />
            </motion.div>
            <div className="name-tag dark">🎡 Kermis-medewerker</div>
          </motion.div>
        )}
      </AnimatePresence>

      <Bubble
        text={lines[step]}
        style={{ left: 640, top: 150, width: 640 }}
        tail="bottom"
      />

      {!caught && (
        <div className="lower-wrap">
        <motion.button
          className="big-btn lower-btn"
          onClick={lower}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.92 }}
        >
          {BTN[step]}
        </motion.button>
        </div>
      )}

      <AnimatePresence>
        {caught && (
          <motion.button
            className="big-btn next-btn pulse"
            onClick={() => {
              burst(0.5, 0.6);
              sfx.whoosh();
              onNext();
            }}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 6.2 }}
          >
            🛒 Terug naar de winkel →
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
