import Ambient from '../components/Ambient';
import { motion } from 'framer-motion';
import { initAudio, sfx } from '../sound';
import { burst } from '../fx';

const TITLE = 'Willems Warenhuis'.split('');

export default function Intro({ onNext }: { onNext: () => void }) {
  const open = () => {
    initAudio();
    sfx.ding();
    burst(0.5, 0.5);
    setTimeout(onNext, 700);
  };

  return (
    <div className="scene intro">
      <Ambient variant="burst" />
      <div className="lights" />

      <motion.div
        className="open-sign"
        animate={{ opacity: [1, 0.5, 1, 1, 0.7, 1] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        OPEN
      </motion.div>

      <h1 className="title">
        {TITLE.map((c, i) => (
          <motion.span
            key={i}
            initial={{ y: -300, opacity: 0, rotate: -20 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 11, delay: 0.3 + i * 0.07 }}
            style={{ display: 'inline-block', whiteSpace: 'pre' }}
          >
            {c === ' ' ? ' ' : c}
          </motion.span>
        ))}
      </h1>

      <motion.p
        className="subtitle"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.9 }}
      >
        Waar Wie Wil, Wint &middot; Sinds Willem Wist Waar de Winst Woonde
      </motion.p>

      <motion.div
        className="poster"
        initial={{ rotate: -14, x: -400, opacity: 0 }}
        animate={{ rotate: -6, x: 0, opacity: 1 }}
        transition={{ type: 'spring', delay: 1.2, stiffness: 90 }}
      >
        <img src="photos/willem-shades.jpg" alt="Willem met zonnebril" />
        <div className="poster-text">GEZOCHT: de Waanzinnigste Winkelier</div>
      </motion.div>

      <motion.div
        className="poster poster-right"
        initial={{ rotate: 14, x: 400, opacity: 0 }}
        animate={{ rotate: 6, x: 0, opacity: 1 }}
        transition={{ type: 'spring', delay: 1.4, stiffness: 90 }}
      >
        <img src="photos/willem-casual.jpg" alt="Willem" />
        <div className="poster-text">Wereldberoemd op Marktplaats</div>
      </motion.div>

      <div className="intro-btn">
        <motion.button
        className="big-btn pulse"
        onClick={open}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 2.4, type: 'spring' }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
      >
        🔔 Winkel binnenstappen
      </motion.button>
      </div>

      <div className="marquee">
        <div className="marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              ★ Wekelijks Wisselende Waanzin ★ Willem Wil Wat Waardevols ★ Wees Welkom ★ Wissel & Win ★ Weg=Weg ★
              Waar Wij Werken, Wordt Gewonnen ★{' '}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
