import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Person from '../components/Person';
import Bubble from '../components/Bubble';
import { Movable } from './EditContext';
import { onAct, postState, type ActPublic, type Player } from '../net';
import { avatarFor } from '../npc';
import { sfx } from '../sound';
import type { ArtKind, Piet } from './plan';

/** Aftellen in hele seconden. Start opnieuw als `key` verandert. */
export function useCountdown(seconds: number, running = true, key: string | number = 0): number {
  const [left, setLeft] = useState(seconds);
  const endAt = useRef(Date.now() + seconds * 1000);
  useEffect(() => {
    endAt.current = Date.now() + seconds * 1000;
    setLeft(seconds);
  }, [seconds, key]);
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setLeft(Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000))), 200);
    return () => clearInterval(iv);
  }, [running, seconds, key]);
  return left;
}

/** Eerst alleen de vraag; na `ms` komen de antwoorden in beeld, met een attentie-pling. `gated` uit = meteen. */
export function useOptionsDelay(gated: boolean, ms = 7000): boolean {
  const [show, setShow] = useState(!gated);
  useEffect(() => {
    if (!gated) return;
    const t = setTimeout(() => {
      setShow(true);
      sfx.pling();
    }, ms);
    return () => clearTimeout(t);
  }, [gated, ms]);
  return show;
}

/** Balk over de hele breedte onderin: loopt vol tot de antwoorden verschijnen. */
export function OptionsDelayBar({ ms, show }: { ms: number; show: boolean }) {
  if (show || ms <= 0) return null;
  return (
    <div className="opt-delay" aria-hidden="true">
      <div className="opt-delay-fill" style={{ animationDuration: `${ms}ms` }} />
    </div>
  );
}

/** Berichten van telefoons voor één onderdeel (antwoord, stem, tik, regel). */
export function useActMessages(actId: string, cb: (name: string, payload: unknown) => void): void {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => onAct((m) => (m.id === actId ? ref.current(m.name, m.payload) : undefined)), [actId]);
}

/** Spatie/Enter doet hetzelfde als de knop (voor schermen waar de show-engine niet meeluistert). */
export function useSpaceNext(cb: () => void, enabled = true): void {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!enabled) return;
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [enabled]);
}

/** Stuur de huidige status naar alle telefoons. */
export function pushAct(act: ActPublic): void {
  postState({ phase: 'act', act });
}

export function PlayerFace({ name, players, size = 64 }: { name: string; players: Player[]; size?: number }) {
  const p = players.find((x) => x.name.toLowerCase() === name.toLowerCase());
  const av = avatarFor(name);
  return (
    <span className="sf-face" style={{ width: size, height: size, background: av.color, fontSize: size * 0.55 }} title={name}>
      {p?.photo ? <img src={p.photo} alt="" /> : av.emoji}
    </span>
  );
}

/** Een Piet die het onderdeel presenteert, met praatwolkje. */
const SHOW_PIET = false;
export function PietHost({ piet, line }: { piet: Piet; line: string }) {
  // De Pieten staan niet meer in beeld: alle ruimte is voor de inhoud (props blijven voor de bewerk-modus bestaan).
  if (SHOW_PIET) return (
    <Movable id="piet" className="piet-host">
      <Bubble text={line} tail="bottom" style={{ position: 'relative', width: 460 }} />
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
        <Person
          mood="happy"
          skin="#e8b48a"
          hair="#3a2a1a"
          hairStyle="short"
          jacket={piet.kleur}
          tie={null}
          cap={piet.accessoire === 'pet'}
          hardhat={piet.accessoire === 'helm'}
          shades={piet.accessoire === 'bril'}
          wave
          width={240}
        />
      </motion.div>
      <div className="name-tag dark">{piet.naam}</div>
    </Movable>
  );
  return null;
}

const ART: Record<ArtKind, string[]> = {
  poster: ['🕵️', '📰', '🔎', '💶'],
  music: ['🎵', '🎶', '🎤', '🕺'],
  market: ['🛒', '💰', '🏷️', '📦'],
  kermis: ['🎪', '🎡', '🎠', '🍭'],
  sander: ['🛠️', '🪚', '🧰', '✨'],
  ghost: ['👻', '🎃', '🦇', '🔦'],
  spiders: ['🕷️', '🕸️', '🕷️', '🔦'],
  house: ['🧱', '🏠', '🧰', '🔨'],
  socks: ['🧦', '🧦', '🩺', '🏥'],
  notebook: ['📓', '✏️', '📝', '🖊️'],
  party: ['🎉', '🎊', '🏠', '🚗'],
};

/** Zwevende emoji's als sfeerlaag per onderdeel (animaties van de dingen uit het gedicht). */
export function ActArt({ kind }: { kind: ArtKind }) {
  const items = ART[kind];
  return (
    <div className="act-art" aria-hidden>
      {Array.from({ length: 10 }).map((_, i) => (
        <motion.span
          key={i}
          style={{ left: `${(i * 173 + 60) % 1800}px`, fontSize: 60 + ((i * 29) % 60) }}
          initial={{ y: 1120, opacity: 0 }}
          animate={{ y: [1120, -160], opacity: [0, 0.9, 0.9, 0], rotate: [0, i % 2 ? 25 : -25] }}
          transition={{ duration: 9 + (i % 4) * 2, repeat: Infinity, delay: i * 0.9, ease: 'linear' }}
        >
          {items[i % items.length]}
        </motion.span>
      ))}
    </div>
  );
}
