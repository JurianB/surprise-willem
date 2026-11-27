import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { audioHeldMs, duckMusic } from '../sound';
import { fadeVolume } from './fade';

interface Props {
  src?: string | null;
  title: string;
  artist: string;
  art?: string;
  /** Titel, artiest en hoes verbergen (liedje raden). */
  hidden?: boolean;
  autoPlay?: boolean;
  /** Bezig met zoeken naar het liedje. */
  loading?: boolean;
  /** Kleinere variant onderin het scherm. */
  compact?: boolean;
  onEnded?: () => void;
  /** Zodra gezet: volume in zoveel ms langzaam naar 0 laten lopen. */
  fadeOutMs?: number;
}

const fmt = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Elk nummer fadet langzaam in, en uit tijdens de laatste seconden en bij het verlaten van de pagina. */
const FADE_IN_MS = 2000;
const FADE_OUT_MS = 1500;
const TAIL_S = 3;
const BARS = Array.from({ length: 28 }, (_, i) => i);

/** Grote, mooie mediaspeler: draaiende plaat, equalizer, voortgang, play/pauze, opnieuw en volume. */
export default function MediaPlayer({ src, title, artist, art, hidden = false, autoPlay = true, loading = false, compact = false, onEnded, fadeOutMs }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const outCancel = useRef<() => void>(() => undefined);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(30);
  const [vol, setVol] = useState(1);
  const [blocked, setBlocked] = useState(false);
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;

  // nieuw nummer → laden en (als dat mag) meteen afspelen
  useEffect(() => {
    const a = ref.current;
    if (!a || !src) return;
    outCancel.current();
    a.load();
    setTime(0);
    let cancel = () => undefined as void;
    let startT: ReturnType<typeof setTimeout> | undefined;
    if (autoPlay) {
      a.volume = 0;
      // pas starten als de paginatransitie voorbij is
      startT = setTimeout(() => {
        a.play().then(() => { setBlocked(false); cancel = fadeVolume(a, volRef.current, FADE_IN_MS); }).catch(() => setBlocked(true));
      }, audioHeldMs());
    }
    return () => {
      clearTimeout(startT);
      cancel();
      outCancel.current = fadeVolume(a, 0, FADE_OUT_MS, () => a.pause()); // zacht uitfaden bij wisselen/verlaten
    };
  }, [src, autoPlay]);

  useEffect(() => {
    const a = ref.current;
    if (!fadeOutMs || !a) return;
    return fadeVolume(a, 0, fadeOutMs);
  }, [fadeOutMs]);

  // laatste seconden van het nummer: volume loopt geleidelijk naar 0
  useEffect(() => {
    const iv = setInterval(() => {
      const a = ref.current;
      if (!a || a.paused || !Number.isFinite(a.duration) || a.currentTime < 3) return;
      const rem = a.duration - a.currentTime;
      if (rem < TAIL_S) a.volume = Math.max(0, Math.min(1, (volRef.current * rem) / TAIL_S));
    }, 100);
    return () => clearInterval(iv);
  }, []);

  const volRef = useRef(vol);
  volRef.current = vol;
  useEffect(() => {
    if (ref.current && !ref.current.paused && ref.current.volume > 0) ref.current.volume = vol;
  }, [vol]);

  // zolang de speler speelt gaat de achtergrondmuziek zacht uit
  useEffect(() => {
    if (!playing) return;
    return duckMusic();
  }, [playing]);

  const toggle = () => {
    const a = ref.current;
    if (!a || !src) return;
    if (a.paused) {
      a.volume = 0;
      a.play().then(() => { setBlocked(false); fadeVolume(a, vol, 500); }).catch(() => setBlocked(true));
    } else fadeVolume(a, 0, 350, () => { a.pause(); a.volume = vol; });
  };
  const restart = () => {
    const a = ref.current;
    if (!a) return;
    a.currentTime = 0;
    a.volume = 0;
    void a.play().then(() => fadeVolume(a, volRef.current, FADE_IN_MS)).catch(() => undefined);
  };
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = ref.current;
    if (!a) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (a.duration || dur);
    if (!a.paused) a.volume = volRef.current;
  };

  const pct = dur ? Math.min(100, (time / dur) * 100) : 0;

  return (
    <div className={`mp ${compact ? 'compact' : ''} ${playing ? 'on' : ''}`}>
      <audio
        ref={ref}
        src={src ?? undefined}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 30)}
        onEnded={() => {
          setPlaying(false);
          endedRef.current?.();
        }}
      />
      <div className={`mp-disc ${playing ? 'spin' : ''}`}>
        <div className="mp-art" style={!hidden && art ? { backgroundImage: `url(${art})` } : undefined}>
          {(hidden || !art) && <span>{hidden ? '❓' : '🎵'}</span>}
        </div>
        <div className="mp-hole" />
      </div>
      <div className="mp-body">
        <div className="mp-label">{loading ? '🔎 Liedje zoeken…' : src ? (hidden ? '🎧 Welk liedje is dit?' : '🎧 Nu aan het spelen') : '⚠️ Geen muziek gevonden'}</div>
        <div className="mp-title">{hidden ? '? ? ?' : title}</div>
        <div className="mp-artist">{hidden ? 'Wie zingt dit?' : artist}</div>
        <div className="mp-eq" aria-hidden>
          {BARS.map((i) => (
            <span key={i} style={{ animationDelay: `${(i * 97) % 700}ms`, animationDuration: `${500 + ((i * 53) % 500)}ms`, animationPlayState: playing ? 'running' : 'paused' }} />
          ))}
        </div>
        <div className="mp-prog" onClick={seek}>
          <div className="mp-prog-fill" style={{ width: `${pct}%` }} />
          <div className="mp-prog-dot" style={{ left: `${pct}%` }} />
        </div>
        <div className="mp-times">
          <span>{fmt(time)}</span>
          <span>-{fmt(Math.max(0, dur - time))}</span>
        </div>
        <div className="mp-ctrl">
          <button className="mp-btn" onClick={restart} title="Opnieuw" disabled={!src}>⏮</button>
          <motion.button className="mp-play" onClick={toggle} whileTap={{ scale: 0.92 }} disabled={!src}>
            {playing ? '⏸' : '▶'}
          </motion.button>
          <div className="mp-vol">
            <span>{vol === 0 ? '🔇' : vol < 0.5 ? '🔉' : '🔊'}</span>
            <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(parseFloat(e.target.value))} aria-label="Volume" />
          </div>
        </div>
        {blocked && src && <div className="mp-blocked">👆 Druk op ▶ om het liedje te starten</div>}
      </div>
    </div>
  );
}
