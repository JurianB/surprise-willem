import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { burst } from '../../fx';
import { ActArt, PietHost, pushAct, useActMessages, useCountdown } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import type { ActProps } from './types';

interface Spider {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  dur: number;
  by?: string;
}
interface Splat {
  id: number;
  x: number;
  y: number;
}

/** Spinnen komen op de tv (automatisch en gestuurd vanaf telefoons); Willem klikt ze één voor één weg. */
export default function SquashAct({ act, players, onDone, addPoints }: ActProps<'squash'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'ready' | 'go' | 'done'>(preview ? 'go' : 'ready');
  const [ready, setReady] = useState(3);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [spiders, setSpiders] = useState<Spider[]>(
    preview
      ? [
          { id: 1001, x: 300, y: 420, dx: 0, dy: 0, dur: 3 },
          { id: 1002, x: 700, y: 640, dx: 0, dy: 0, dur: 3 },
          { id: 1003, x: 1000, y: 380, dx: 0, dy: 0, dur: 3 },
        ]
      : [],
  );
  const [splats, setSplats] = useState<Splat[]>([]);
  const [squashed, setSquashed] = useState(0);
  const [overrun, setOverrun] = useState(false);
  const nextId = useRef(1);
  const lastSend = useRef<Record<string, number>>({});
  const left = useCountdown(act.seconds, phase === 'go' && !preview, phase);

  const spawn = (by?: string) => {
    setSpiders((list) => {
      if (list.length >= act.maxSpiders + 4) return list;
      const id = nextId.current++;
      const sp: Spider = {
        id,
        x: 100 + Math.random() * 1150,
        y: 250 + Math.random() * 600,
        dx: (Math.random() - 0.5) * 300,
        dy: (Math.random() - 0.5) * 200,
        dur: 2.2 + Math.random() * 2,
        by,
      };
      return [...list, sp];
    });
    sfx.pop();
  };

  useEffect(() => {
    if (preview) return;
    pushAct({ id: act.id, kind: 'squash', title: act.title, question: act.prompt, endsIn: 0 });
    let n = 3;
    let iv: ReturnType<typeof setInterval> | undefined;
    // de 3-2-1 (en het geluid) start pas als de gordijn-transitie (2s) voorbij is
    const start = setTimeout(() => {
      setReady(3);
      sfx.tick(3);
      iv = setInterval(() => {
        n -= 1;
        setReady(n);
        if (n <= 0) {
          clearInterval(iv);
          setPhase('go');
          sfx.boing();
          pushAct({ id: act.id, kind: 'squash', title: act.title, question: act.prompt, endsIn: act.seconds * 1000 });
        } else sfx.tick(n);
      }, 1000);
    }, 2000);
    return () => {
      clearTimeout(start);
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // automatische spinnen, steeds iets sneller
  useEffect(() => {
    if (phase !== 'go' || preview) return;
    const iv = setInterval(() => spawn(), 1500);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'go' || payload !== 'spin') return;
    const k = name.toLowerCase();
    const now = Date.now();
    if (now - (lastSend.current[k] ?? 0) < 800) return;
    lastSend.current[k] = now;
    spawn(name);
  });

  const squash = (sp: Spider) => {
    if (preview || phaseRef.current !== 'go') return;
    setSpiders((l) => l.filter((x) => x.id !== sp.id));
    setSquashed((n) => n + 1);
    const sid = sp.id;
    setSplats((l) => [...l, { id: sid, x: sp.x, y: sp.y }]);
    setTimeout(() => setSplats((l) => l.filter((x) => x.id !== sid)), 600);
    sfx.boing();
    if (sp.by) addPoints(sp.by, 15);
  };

  useEffect(() => {
    if (phase === 'go' && spiders.length >= act.maxSpiders) {
      setOverrun(true);
      setPhase('done');
    }
  }, [spiders.length, phase, act.maxSpiders]);
  useEffect(() => {
    if (phase === 'go' && left === 0) setPhase('done');
  }, [left, phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    pushAct({ id: act.id, kind: 'squash', title: act.title, locked: true });
    if (!overrun) {
      for (const p of players) addPoints(p.name, 50);
      sfx.fanfare();
      burst(0.5, 0.5);
    } else sfx.wrong();
    const t = setTimeout(onDone, 6500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <div className="scene show-scene squash">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix={`${act.emoji} `} />
      </Movable>

      {phase === 'ready' && (
        <div className="tap-ready">
          <div className="q-text"><Editable actId={act.id} field="prompt" value={act.prompt} /></div>
          <motion.div key={ready} className="tap-count" initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            {ready}
          </motion.div>
        </div>
      )}

      {phase !== 'ready' && (
        <>
          <div className="squash-hud">
            <span>🕷️ {spiders.length} / {act.maxSpiders}</span>
            <span>💥 {squashed} weggeklikt</span>
            <span>{phase === 'go' ? `⏱ ${left}s` : overrun ? 'De spinnen winnen! 🕸️' : 'Spinnenvrij! 🎉'}</span>
          </div>
          {spiders.map((sp) => (
            <motion.button
              key={sp.id}
              className="spider"
              style={{ left: sp.x, top: sp.y }}
              initial={{ scale: 0, rotate: 0 }}
              animate={{ scale: 1, x: [0, sp.dx, 0, -sp.dx, 0], y: [0, sp.dy, -sp.dy, 0], rotate: [0, 15, -15, 0] }}
              transition={{ scale: { type: 'spring', stiffness: 300, damping: 12 }, x: { duration: sp.dur, repeat: Infinity }, y: { duration: sp.dur * 1.3, repeat: Infinity }, rotate: { duration: 0.6, repeat: Infinity } }}
              onPointerDown={() => squash(sp)}
              aria-label="Spin"
            >
              🕷️
            </motion.button>
          ))}
          {splats.map((sp) => (
            <motion.div key={sp.id} className="splat" style={{ left: sp.x, top: sp.y }} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.6 }}>
              💥
            </motion.div>
          ))}
        </>
      )}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
