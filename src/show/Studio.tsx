import { motion } from 'framer-motion';
import Person from '../components/Person';

/** Quiz-studio sfeer: donkerblauwe set met spotlights, ledbalken en een glanzende vloer. */
export function StudioBackdrop() {
  return (
    <div className="studio-bg" aria-hidden>
      <div className="studio-beam b1" />
      <div className="studio-beam b2" />
      <div className="studio-beam b3" />
      <div className="studio-leds">
        {Array.from({ length: 24 }).map((_, i) => (
          <motion.i key={i} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.6, repeat: Infinity, delay: (i % 6) * 0.25 }} />
        ))}
      </div>
      <div className="studio-floor" />
    </div>
  );
}

/** Willem achter het quizmaster-standje; op het standje staat de aftelklok voor de vraag. */
export function QuizStand({ left, label = 'Nog te gaan' }: { left?: number | string | null; label?: string }) {
  const urgent = typeof left === 'number' && left <= 5;
  const idle = typeof left === 'string';
  return (
    <div className="quiz-stand">
      <motion.div className="qs-willem" animate={{ y: [0, -6, 0] }} transition={{ duration: 2.2, repeat: Infinity }}>
        <Person mood={urgent ? 'shocked' : 'happy'} skin="#e8b48a" hair="#3a2a1a" hairStyle="quiff" jacket="#2b3a67" tie="#c0392b" hardhat width={340} />
      </motion.div>
      <div className="qs-desk">
        <div className="qs-top" />
        <div className="qs-screen">
          <small>{label}</small>
          <motion.b key={left ?? 'x'} className={urgent ? 'urgent' : ''} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 0.25 }}>
            {left ?? '–'}
          </motion.b>
          {!idle && <small>seconden</small>}
        </div>
        <div className="qs-name">WILLEM</div>
      </div>
    </div>
  );
}
