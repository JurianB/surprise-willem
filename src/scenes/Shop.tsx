import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Ambient from '../components/Ambient';
import Person from '../components/Person';
import Bubble from '../components/Bubble';
import ItemIcon from '../components/ItemIcon';
import AuctionModal, { type AuctionResult } from '../components/AuctionModal';
import EventCard from '../components/EventCard';
import PitchModal from '../show/PitchModal';
import { ITEMS, type Item } from '../data';
import { rollEvent, type RolledEvent } from '../events';
import { useSettings } from '../settings';
import { postState } from '../net';
import { sfx } from '../sound';
import { Movable } from '../show/EditContext';
import type { HistPoint } from '../types';

interface Props {
  results: Record<string, number | null>;
  adsLive: number;
  onAdUploaded: () => void;
  onResult: (id: string, profit: number | null, history: HistPoint[]) => void;
  onEventDelta: (delta: number) => void;
  onRoundClosed: () => void;
  /** v2: melding bij een verkoop (koper, prijs, winst). */
  onSold?: (buyer: string, price: number, profit: number) => void;
  /** v2: eerst een verkooppraatje (aantal seconden) met stemronde voordat de veiling begint. */
  pitchSeconds?: number;
}

type Reaction = 'winst' | 'gelijk' | 'verlies' | null;

function stampText(r: number | null): [string, string] {
  if (r === null) return ['GEHOUDEN', ''];
  if (r > 0) return ['VERKOCHT', `winst €${r}`];
  if (r === 0) return ['VERKOCHT', 'gelijk spel'];
  return ['VERKOCHT', `verlies €${-r}`];
}

// Moment waarop Willem een advertentie hield; blijft bewaard als je tussendoor naar kermis/werkplaats gaat.
const keptAt: Record<string, number> = {};

export default function Shop({ results, adsLive, onAdUploaded, onResult, onEventDelta, onRoundClosed, onSold, pitchSeconds }: Props) {
  const s = useSettings();
  const [sloganIdx, setSloganIdx] = useState(0);
  const [sloganP, setSloganP] = useState(0);
  const [adP, setAdP] = useState(0);
  const [override, setOverride] = useState<string | null>(null);
  const [reaction, setReaction] = useState<Reaction>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [event, setEvent] = useState<RolledEvent | null>(null);
  const [adToast, setAdToast] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const prevAds = useRef(adsLive);
  const [now, setNow] = useState(Date.now());
  const [pitchFor, setPitchFor] = useState<Item | null>(null);

  // gehouden advertenties verdwijnen na een tijdje; tikt 4x per seconde voor een vloeiende fade
  useEffect(() => {
    if (Object.keys(results).length === 0) for (const k of Object.keys(keptAt)) delete keptAt[k];
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // slider voor de uitspraken
  useEffect(() => {
    let start = Date.now();
    const iv = setInterval(() => {
      const p = (Date.now() - start) / (s.sloganIntervalSeconds * 1000);
      if (p >= 1) {
        start = Date.now();
        setSloganIdx((i) => i + 1);
        setSloganP(0);
      } else {
        setSloganP(p);
      }
    }, 100);
    return () => clearInterval(iv);
  }, [s.sloganIntervalSeconds]);

  // Willem uploadt automatisch een nieuwe advertentie
  useEffect(() => {
    if (adsLive >= ITEMS.length) return;
    const start = Date.now();
    setAdP(0);
    const iv = setInterval(() => {
      const p = (Date.now() - start) / (s.adIntervalSeconds * 1000);
      if (p >= 1) {
        clearInterval(iv);
        onAdUploaded();
      } else {
        setAdP(p);
      }
    }, 100);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adsLive, s.adIntervalSeconds]);

  useEffect(() => {
    if (adsLive > prevAds.current) {
      const it = ITEMS[adsLive - 1];
      sfx.pop();
      sfx.ding();
      setAdToast(it.naam);
      setFreshId(it.id);
      setTimeout(() => setAdToast(null), 3500);
      setTimeout(() => setFreshId(null), 7000);
    }
    prevAds.current = adsLive;
  }, [adsLive]);

  const line = override ?? s.slogans[sloganIdx % s.slogans.length];
  const mood = selected ? 'smug' : override ? (reaction === 'verlies' ? 'sad' : 'cool') : 'happy';

  const open = (item: Item) => {
    if (results[item.id] !== undefined || selected || event || pitchFor) return;
    sfx.pop();
    setOverride(null);
    if (pitchSeconds) setPitchFor(item);
    else setSelected(item);
  };

  const finish = (item: Item, r: AuctionResult) => {
    setSelected(null);
    afterAuction(item, r);
  };

  const afterAuction = (item: Item, r: AuctionResult) => {
    postState({ phase: 'idle' });
    if (r.kind === 'sold') {
      const react: Reaction = r.profit > 0 ? 'winst' : r.profit === 0 ? 'gelijk' : 'verlies';
      setReaction(react);
      setOverride(
        react === 'winst'
          ? item.verkocht
          : react === 'gelijk'
            ? 'Gelijk spel! Wel Wat Wijsheid Waard.'
            : 'Au! Verlies... Wat Was Willems Waardering Weer?',
      );
      onResult(item.id, r.profit, r.history);
      onSold?.(r.buyer, r.price, r.profit);
    } else {
      setReaction(null);
      setOverride('Willem Weigert! Wat Willem Wil Weghouden, Wordt Weggehouden.');
      keptAt[item.id] = Date.now();
      onResult(item.id, null, r.history);
    }
    setTimeout(() => setOverride(null), 4500);

    if (Math.random() * 100 < s.eventChance) {
      const rolled = rollEvent();
      setEvent(rolled);
      postState({ phase: 'result', text: `${rolled.ev.titel} ${rolled.delta < 0 ? '−' : '+'}€${Math.abs(rolled.delta)}` });
    } else {
      onRoundClosed();
    }
  };

  const eventDone = () => {
    if (!event) return;
    onEventDelta(event.delta);
    setEvent(null);
    postState({ phase: 'idle' });
    onRoundClosed();
  };

  return (
    <div className="scene shop">
      <Ambient />
      <Movable id="bord" style={{ position: 'absolute', top: 22, left: '50%', zIndex: 20 }} baseTransform="translateX(-50%)">
        <div className="shop-sign in-mv">
          <span>Willems Warenhuis</span>
          <small>Afdeling Sim-Racing</small>
        </div>
      </Movable>

      <Movable id="willem" style={{ position: 'absolute', left: 110, bottom: 150, zIndex: 5 }}>
        <div className="willem-spot" style={{ position: 'static' }}>
          <Person mood={mood} shades={mood === 'cool'} wave width={400} />
        </div>
      </Movable>
      <Movable id="bubbel" style={{ position: 'absolute', left: 90, top: 190, width: 560, zIndex: 30 }}>
        <Bubble text={line} progress={sloganP} style={{ position: 'static' }} tail="bottom" />
      </Movable>

      <Movable id="balie" className="counter">
        <span>🧾 Willems Winkelbalie</span>
        <span className="counter-sub">Pinnen, Pakken, Plezier</span>
      </Movable>

      <Movable id="advertenties" className="shelf-grid">
        {ITEMS.map((item, i) => {
          if (i >= adsLive) {
            const next = i === adsLive;
            return (
              <div key={item.id} className={`slot ${next ? 'next' : ''}`}>
                {next ? (
                  <>
                    <div className="slot-icon">📢</div>
                    <div className="slot-text">Willem uploadt een nieuwe advertentie…</div>
                    <div className="slot-bar">
                      <div style={{ width: `${adP * 100}%` }} />
                    </div>
                    <div className="slot-sec">over {Math.max(0, Math.ceil((1 - adP) * s.adIntervalSeconds))}s</div>
                  </>
                ) : (
                  <div className="slot-q">?</div>
                )}
              </div>
            );
          }
          const r = results[item.id];
          const done = r !== undefined;
          const keptSince = r === null ? keptAt[item.id] : undefined;
          const keptMs = keptSince !== undefined ? now - keptSince : 0;
          const removeMs = s.keptRemoveSeconds * 1000;
          if (keptSince !== undefined && keptMs >= removeMs + 600) {
            return <div key={item.id} className="slot gone" />; // plek blijft leeg zodat de rest niet verschuift
          }
          const fading = keptSince !== undefined && keptMs >= removeMs;
          const [big, small] = done ? stampText(r) : ['', ''];
          return (
            <motion.button
              key={item.id}
              className={`card ${done ? 'sold' : ''} ${freshId === item.id ? 'fresh-card' : ''}`}
              onClick={() => open(item)}
              initial={{ y: -80, opacity: 0, scale: 0.6 }}
              animate={fading ? { y: 40, opacity: 0, scale: 0.6 } : { y: 0, opacity: 1, scale: 1 }}
              transition={fading ? { duration: 0.55 } : { type: 'spring', stiffness: 170, damping: 13 }}
              whileHover={done ? undefined : { scale: 1.05 }}
              whileTap={done ? undefined : { scale: 0.97 }}
              disabled={done}
            >
              {freshId === item.id && <div className="new-ribbon">NIEUW!</div>}
              <div className="tag">€{item.vraag}</div>
              <div className="card-icon">
                <ItemIcon kind={item.icon} size={190} />
              </div>
              <div className="card-name">{item.naam}</div>
              {done && (
                <motion.div
                  className="stamp"
                  initial={{ scale: 3, opacity: 0, rotate: -40 }}
                  animate={{ scale: 1, opacity: 1, rotate: -14 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                >
                  {big}
                  {small && <small>{small}</small>}
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </Movable>

      <Movable id="hint" className="hint">👆 Klik een advertentie aan &middot; 📱 scan de QR-code in de veiling om mee te bieden</Movable>

      <div className="toast-wrap">
        <AnimatePresence>
          {adToast && (
            <motion.div
              className="ad-toast"
              initial={{ y: -60, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              📢 Nieuwe advertentie: <b>{adToast}</b>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {pitchFor && (
        <PitchModal
          key={pitchFor.id}
          item={pitchFor}
          seconds={pitchSeconds ?? 30}
          onClose={() => {
            setPitchFor(null);
            postState({ phase: 'idle' });
          }}
          onDone={(bonus) => {
            const it = pitchFor;
            setPitchFor(null);
            if (bonus > 0) onEventDelta(bonus);
            setSelected(it);
          }}
        />
      )}
      {selected && <AuctionModal key={selected.id} item={selected} onClose={(r) => finish(selected, r)} />}
      {event && <EventCard rolled={event} onDone={eventDone} />}
    </div>
  );
}
