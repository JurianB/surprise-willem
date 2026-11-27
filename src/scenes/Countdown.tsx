import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import Ambient from '../components/Ambient';
import { audioReady, initAudio, sfx, startParty, startSuspense, stopLoop, stopParty, stopSuspense } from '../sound';
import { burst, fireworks, rain } from '../fx';

interface Props {
  target: number;
  onDone: () => void;
}

const TRACK = 1590; // schaar begint op x=20 en is ±150 breed: eindigt precies aan het einde van het lint (1760)
const CUT_AT = 1575; // het lint moet echt van links naar rechts helemaal doorgeknipt worden

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function format(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function Countdown({ target, onDone }: Props) {
  const [now, setNow] = useState(Date.now());
  const [armed, setArmed] = useState(audioReady());
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState(false);
  const [fast, setFast] = useState(false);
  const startRem = useRef(30);
  const musicStarted = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const lastBeat = useRef(-1);
  const lastSnip = useRef(0);
  const x = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ px: number; x: number } | null>(null);
  const dragScale = useRef(1);
  // loslaten voor het einde: schaar glijdt terug naar links, het lint blijft heel
  const release = () => {
    if (!dragStart.current) return;
    dragStart.current = null;
    setDragging(false);
    animate(x, 0, { type: 'spring', stiffness: 220, damping: 24 });
  };

  const virt = useRef(Date.now());
  const lastReal = useRef(Date.now());
  const spaceDown = useRef(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        spaceDown.current = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceDown.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    // eigen klok: spatie ingedrukt houden = 5x zo snel, maar alleen bij nog ≤45 s
    stopLoop();
    const t = setInterval(() => {
      const real = Date.now();
      const dt = real - lastReal.current;
      lastReal.current = real;
      const left = (target - virt.current) / 1000;
      const f = spaceDown.current && left <= 45 && left > 0;
      virt.current += dt * (f ? 5 : 1);
      setFast(f);
      setNow(virt.current);
    }, 50);
    return () => {
      clearInterval(t);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      stopSuspense();
      stopParty();
    };
  }, [target]);

  const remaining = Math.max(0, Math.ceil((target - now) / 1000));
  const alarm = remaining <= 30 && !ready && !opened;
  const final = remaining <= 10 && !ready && !opened;

  useEffect(() => {
    if (alarm && !musicStarted.current) {
      musicStarted.current = true;
      startRem.current = Math.max(remaining, 1);
      startSuspense(remaining);
    }
  }, [alarm, remaining]);

  // bij versnellen/vertragen: muziek opnieuw starten met de juiste snelheid en voortgang
  const lastFast = useRef(false);
  useEffect(() => {
    if (lastFast.current === fast) return;
    lastFast.current = fast;
    if (!musicStarted.current || ready || opened) return;
    const rem = Math.max(1, (target - virt.current) / 1000);
    stopSuspense();
    startSuspense(rem / (fast ? 5 : 1), 1 - rem / startRem.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fast]);

  // hartslag + tik precies op elke secondewissel
  useEffect(() => {
    if (alarm && remaining > 0 && lastBeat.current !== remaining) {
      lastBeat.current = remaining;
      sfx.heartbeat(fast ? 0.07 : 0.2);
      if (final) sfx.tick(remaining);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alarm, final, remaining]);

  // tijd is om: het lint verschijnt, Willem moet zelf knippen
  useEffect(() => {
    if (!ready && !opened && target - now <= 0) {
      setReady(true);
      stopSuspense();
      startParty();
    }
  }, [now, target, ready, opened]);

  const cut = () => {
    if (opened) return;
    setOpened(true);
    // elk effect apart beschermd: een fout in geluid/confetti mag het vervolg nooit blokkeren
    const safe = (f: () => void) => {
      try {
        f();
      } catch (e) {
        console.error(e);
      }
    };
    safe(stopParty);
    safe(() => sfx.snip());
    safe(() => sfx.whoosh());
    safe(() => sfx.fanfare());
    safe(() => burst(0.5, 0.5));
    safe(() => rain(3000));
    safe(() => sfx.cheer());
    window.setTimeout(() => safe(() => sfx.cheer()), 2800);
    safe(() => fireworks(6000, true));
    window.setTimeout(() => onDoneRef.current(), 4500);
  };

  const arm = () => {
    initAudio();
    sfx.ding();
    setArmed(true);
  };

  return (
    <div className={`scene countdown ${final ? 'shake' : ''} ${fast ? 'fast' : ''}`}>
      <div className="backstage">
        <Ambient variant="burst" />
        <div className="open-sign big">OPEN</div>
        <div className="backstage-title">Willems Warenhuis</div>
        <div className="backstage-sub">Wees Welkom, Waarde Winkelaars!</div>
      </div>

      <motion.div
        className="curtain curtain-l"
        animate={{ x: opened ? '-102%' : 0 }}
        transition={{ duration: 2.6, ease: [0.6, 0, 0.3, 1], delay: opened ? 0.5 : 0 }}
      />
      <motion.div
        className="curtain curtain-r"
        animate={{ x: opened ? '102%' : 0 }}
        transition={{ duration: 2.6, ease: [0.6, 0, 0.3, 1], delay: opened ? 0.5 : 0 }}
      />
      <div className="valance" />

      <motion.div
        className="count-panel"
        animate={{ opacity: opened ? 0 : 1 }}
        transition={{ duration: 0.6 }}
      >
        {ready ? (
          <>
            <div className="count-kicker">🎀 Het is zover!</div>
            <div className="count-name">Willems Warenhuis</div>
            <div className="count-cut">Knip het lint door, Willem!</div>
          </>
        ) : (
          <>
            <div className="count-kicker">🎭 De Grote Opening van</div>
            <div className="count-name">Willems Warenhuis</div>
            <div className="count-label">{alarm ? 'Nog maar…' : 'Opent over'}</div>
            <motion.div
              key={alarm ? remaining : 'idle'}
              className={`count-digits ${alarm ? 'alarm' : ''} ${final ? 'final' : ''}`}
              initial={alarm ? { scale: 1.35 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 14 }}
            >
              {format(remaining)}
            </motion.div>
          </>
        )}
      </motion.div>

      {alarm && <div key={remaining} className="vignette beat" style={{ animationDuration: fast ? '0.2s' : '1s' }} />}

      {ready && (
        <>
          {!opened && (
            <>
              <div className="ribbon">
                <div className="ribbon-bow">🎀</div>
              </div>
              <motion.div className="ribbon-slit" style={{ width: x }} />
              <motion.div
                className="scissors"
                style={{ x }}
                animate={{ scale: dragging ? 1.12 : 1 }}
                transition={{ duration: 0.15 }}
                onPointerDown={(e) => {
                  initAudio();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  // schaal van het 1920x1080-podium: pointer-pixels omrekenen naar podium-pixels
                  const scene = e.currentTarget.closest('.scene') as HTMLElement | null;
                  dragScale.current = scene ? scene.getBoundingClientRect().width / 1920 || 1 : 1;
                  dragStart.current = { px: e.clientX, x: x.get() };
                  lastSnip.current = x.get();
                  setDragging(true);
                }}
                onPointerMove={(e) => {
                  if (!dragStart.current || opened) return;
                  const dx = (e.clientX - dragStart.current.px) / dragScale.current;
                  const v = Math.min(TRACK, Math.max(0, dragStart.current.x + dx));
                  x.set(v);
                  if (Math.abs(v - lastSnip.current) > 90) {
                    lastSnip.current = v;
                    sfx.snip();
                  }
                  // pas knippen als de schaar echt het hele lint over is
                  if (v >= CUT_AT) {
                    dragStart.current = null;
                    setDragging(false);
                    cut();
                  }
                }}
                onPointerUp={release}
                onPointerCancel={release}
              >
                <motion.span
                  style={{ display: 'inline-block' }}
                  animate={{ rotate: [0, -6, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                >
                  ✂️
                </motion.span>
              </motion.div>
              <div className="ribbon-hint">Sleep de schaar naar rechts ➜</div>
            </>
          )}
          {opened && (
            <>
              <motion.div
                className="ribbon half l"
                initial={{ rotate: 0, y: 0, opacity: 1 }}
                animate={{ rotate: -28, y: 420, x: -120, opacity: 0 }}
                transition={{ duration: 1.4, ease: 'easeIn' }}
              />
              <motion.div
                className="ribbon half r"
                initial={{ rotate: 0, y: 0, opacity: 1 }}
                animate={{ rotate: 28, y: 420, x: 120, opacity: 0 }}
                transition={{ duration: 1.4, ease: 'easeIn' }}
              />
            </>
          )}
        </>
      )}

      {!armed && (
        <button className="arm-btn" onClick={arm}>
          🔈 Klik eenmalig om het geluid te activeren
        </button>
      )}
      {armed && !ready && !opened && <div className="arm-ok">✅ Geluid staat klaar</div>}
    </div>
  );
}
