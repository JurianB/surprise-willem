import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../sound';
import { burst } from '../fx';

const T = 4.2; // totale duur in seconden

interface Props {
  /** Op het moment dat het scherm helemaal bedekt is: wissel naar het volgende scherm. */
  onSwap: () => void;
  onDone: () => void;
}

/** Cadeau-overgang (zoals in PowerPoint): doos valt binnen, schudt, deksel vliegt eraf, we zoomen erin. */
export default function GiftReveal({ onSwap, onDone }: Props) {
  useEffect(() => {
    const safe = (f: () => void) => () => {
      try {
        f();
      } catch (e) {
        console.error(e);
      }
    };
    const timers = [
      window.setTimeout(safe(() => sfx.whoosh()), 0.1 * T * 1000),
      window.setTimeout(safe(() => sfx.boing()), 0.2 * T * 1000),
      window.setTimeout(safe(() => sfx.tick(5)), 0.3 * T * 1000),
      window.setTimeout(safe(() => sfx.tick(4)), 0.36 * T * 1000),
      window.setTimeout(safe(() => sfx.tick(3)), 0.42 * T * 1000),
      window.setTimeout(
        safe(() => {
          sfx.pop();
          sfx.ding();
          burst(0.5, 0.45);
        }),
        0.45 * T * 1000,
      ),
      window.setTimeout(safe(() => sfx.whoosh()), 0.6 * T * 1000),
      window.setTimeout(onSwap, 0.8 * T * 1000),
      window.setTimeout(onDone, T * 1000 + 100),
    ];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ease = 'easeInOut' as const;

  return (
    <motion.div
      className="gift-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: T, times: [0, 0.1, 0.84, 1], ease: 'linear' }}
    >
      {/* lichtstralen achter de doos */}
      <motion.div
        className="gift-rays"
        initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
        animate={{ opacity: [0, 0, 1, 1], scale: [0.4, 0.4, 1.2, 2.4], rotate: [0, 0, 60, 140] }}
        transition={{ duration: T, times: [0, 0.44, 0.6, 0.82], ease: 'linear' }}
      />

      <div className="gift-stage">
        <motion.div
          className="gift"
          initial={{ scale: 0.3, y: -600 }}
          animate={{ scale: [0.3, 0.3, 1.1, 1, 1, 1, 16], y: [-600, -600, 40, 0, 0, 0, 0] }}
          transition={{ duration: T, times: [0, 0.08, 0.2, 0.26, 0.45, 0.6, 0.82], ease }}
        >
          <motion.div
            className="gift-shake"
            animate={{ rotate: [0, 0, -5, 5, -6, 6, 0, 0] }}
            transition={{ duration: T, times: [0, 0.26, 0.3, 0.34, 0.38, 0.42, 0.45, 1], ease: 'linear' }}
          >
            <div className="gift-glow" />
            <div className="gift-body">
              <div className="gift-ribbon-v" />
            </div>
            <motion.div
              className="gift-lid"
              animate={{ y: [0, 0, -900], x: [0, 0, 240], rotate: [0, 0, 40], opacity: [1, 1, 0] }}
              transition={{ duration: T, times: [0, 0.45, 0.62], ease: 'easeIn' }}
            >
              <div className="gift-ribbon-v" />
              <div className="gift-bow">🎀</div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        className="gift-caption"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: T, times: [0.12, 0.22, 0.46, 0.56], ease: 'linear' }}
      >
        🎁 Een cadeautje voor Willem!
      </motion.div>

      {/* felle flits: bedekt het scherm net voor de wissel */}
      <motion.div
        className="gift-flash"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 1] }}
        transition={{ duration: T, times: [0, 0.62, 0.78, 1], ease: 'linear' }}
      />
    </motion.div>
  );
}
