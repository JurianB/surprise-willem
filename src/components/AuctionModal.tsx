import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import ItemIcon from './ItemIcon';
import JoinQR from './JoinQR';
import Players from './Players';
import type { Item } from '../data';
import { useSettings } from '../settings';
import { avatarFor, pickBidders, type Avatar } from '../npc';
import { onBid, postState } from '../net';
import { burst, coins } from '../fx';
import { sfx } from '../sound';
import type { HistPoint } from '../types';

interface Bid {
  id: number;
  name: string;
  avatar: Avatar;
  amount: number;
  phone: boolean;
}

export interface AuctionResult {
  kind: 'sold' | 'kept';
  price: number;
  profit: number;
  buyer: string;
  buyerAvatar?: Avatar;
  history: HistPoint[];
}

interface Props {
  item: Item;
  onClose: (r: AuctionResult) => void;
}

function eur(n: number): string {
  return `${n < 0 ? '−' : ''}€${Math.abs(n)}`;
}

export default function AuctionModal({ item, onClose }: Props) {
  const s = useSettings();
  const total = s.auctionSeconds;
  const stepMax = Math.max(2, Math.round((item.vraag * s.stepPct) / 100));
  const ceiling = Math.round((item.vraag * s.maxPricePct) / 100);

  const [bids, setBids] = useState<Bid[]>([]);
  const [timeLeft, setTimeLeft] = useState(total);
  const [result, setResult] = useState<AuctionResult | null>(null);
  const bidders = useMemo(() => pickBidders(item), [item]);

  const highestRef = useRef(0);
  const highestNameRef = useRef('');
  const closedRef = useRef(false);
  const idRef = useRef(1);
  const timeRef = useRef(total);
  const lastTick = useRef(-1);
  const historyRef = useRef<HistPoint[]>([]);
  const startRef = useRef(Date.now());
  const usedRef = useRef<Record<string, number>>({});
  const [used, setUsed] = useState<Record<string, number>>({});

  const addBid = useCallback(
    (name: string, avatar: Avatar, wanted: number, phone: boolean) => {
      if (closedRef.current) return;
      const hi = highestRef.current;
      if (hi === 0 && phone) return; // telefoons kunnen de veiling niet openen
      const key = name.toLowerCase();
      if (phone && (usedRef.current[key] ?? 0) >= s.maxBidsPerUser) return; // bod-limiet bereikt
      let amount = Math.round(wanted);
      if (hi > 0) amount = Math.min(amount, hi + stepMax);
      amount = Math.min(amount, ceiling);
      if (amount <= hi) return;
      if (phone) {
        usedRef.current = { ...usedRef.current, [key]: (usedRef.current[key] ?? 0) + 1 };
        setUsed(usedRef.current);
      }
      highestRef.current = amount;
      highestNameRef.current = name;
      historyRef.current.push({ t: (Date.now() - startRef.current) / 1000, amount, phone });
      const bid: Bid = { id: idRef.current++, name, avatar, amount, phone };
      setBids((b) => [bid, ...b].slice(0, 12));
      sfx.bid(amount / item.vraag);
      if (phone) sfx.ding();
    },
    [stepMax, ceiling, item.vraag, s.maxBidsPerUser],
  );

  // timer
  useEffect(() => {
    const end = Date.now() + total * 1000;
    const t = setInterval(() => {
      const left = Math.max(0, (end - Date.now()) / 1000);
      timeRef.current = left;
      setTimeLeft(left);
      if (left <= 0) {
        closedRef.current = true;
        clearInterval(t);
      }
    }, 100);
    return () => clearInterval(t);
  }, [total]);

  // ticks in de laatste seconden
  useEffect(() => {
    const n = Math.ceil(timeLeft);
    if (n <= 5 && n > 0 && lastTick.current !== n) {
      lastTick.current = n;
      sfx.tick(n);
    }
  }, [timeLeft]);

  // NPC-bieders
  useEffect(() => {
    let alive = true;
    let t: number | undefined;
    const npc = () => {
      const hi = highestRef.current;
      if (hi === 0) {
        const b = bidders[Math.floor(Math.random() * bidders.length)];
        addBid(b.name, b.avatar, item.vraag * (0.55 + Math.random() * 0.1), false);
        return;
      }
      const able = bidders.filter((b) => b.budget > hi + 1 && b.name !== highestNameRef.current);
      if (!able.length) return;
      const b = able[Math.floor(Math.random() * able.length)];
      const raise = Math.max(1, Math.round(stepMax * (0.6 + Math.random() * 0.4)));
      addBid(b.name, b.avatar, Math.min(b.budget, hi + raise), false);
    };
    const loop = (delay: number) => {
      t = window.setTimeout(() => {
        if (!alive || closedRef.current) return;
        npc();
        const rush = timeRef.current < 6;
        loop((rush ? 1300 : 2300) + Math.random() * (rush ? 1100 : 2200));
      }, delay);
    };
    loop(700);
    return () => {
      alive = false;
      if (t !== undefined) clearTimeout(t);
    };
  }, [addBid, bidders, item.vraag, stepMax]);

  // biedingen van telefoons
  useEffect(() => onBid((m) => addBid(m.name, { ...avatarFor(m.name), photo: m.photo }, m.amount, true)), [addBid]);

  const highest = bids[0]?.amount ?? 0;
  const highestName = bids[0]?.name ?? '';
  const secs = Math.ceil(timeLeft);

  // stand naar de telefoons
  useEffect(() => {
    if (result) return;
    postState({
      phase: 'auction',
      item: { naam: item.naam, emoji: item.emoji },
      vraag: item.vraag,
      highest,
      highestName,
      stepMax,
      secondsLeft: secs,
      totalSeconds: total,
      maxBids: s.maxBidsPerUser,
      used,
    });
  }, [highest, highestName, secs, result, item, stepMax, total, used, s.maxBidsPerUser]);

  const settle = (kind: 'sold' | 'kept') => {
    if (result) return;
    closedRef.current = true;
    const price = highestRef.current;
    const buyer = highestNameRef.current;
    if (kind === 'kept' || price === 0) {
      setResult({ kind: 'kept', price: 0, profit: 0, buyer: '', history: historyRef.current });
      sfx.wrong();
      postState({ phase: 'result', text: 'Willem weigert en houdt het zelf!' });
      return;
    }
    const profit = price - item.inkoop;
    setResult({ kind: 'sold', price, profit, buyer, buyerAvatar: bids[0]?.avatar, history: historyRef.current });
    postState({ phase: 'result', text: `Verkocht aan ${buyer} voor €${price}!`, winner: { name: buyer, photo: bids[0]?.avatar.photo, emoji: bids[0]?.avatar.emoji, amount: price } });
    if (profit > 0) {
      sfx.kaching();
      burst(0.5, 0.5);
      coins();
    } else if (profit === 0) {
      sfx.ding();
    } else {
      sfx.wrong();
    }
  };

  const profitNow = highest - item.inkoop;
  const cls = highest === 0 ? 'none' : profitNow > 0 ? 'win' : profitNow === 0 ? 'draw' : 'loss';
  const timeUp = timeLeft <= 0 && !result;

  return (
    <motion.div className="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        className="auc"
        initial={{ scale: 0.7, y: 100, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      >
        <div className="auc-head">📬 Marktplaats-veiling &middot; {item.naam}</div>
        <div className="auc-timer">
          <div className={`fill ${timeLeft < 6 ? 'hot' : ''}`} style={{ transform: `scaleX(${Math.max(0, timeLeft / total)})` }} />
          <span>{timeUp ? '⏰ Tijd om!' : `${secs}s`}</span>
        </div>

        <div className="auc-main">
          <div className="auc-left">
            <div className="auc-icon">
              <ItemIcon kind={item.icon} size={190} />
            </div>
            <div className="auc-info">
              Vraagprijs <b>€{item.vraag}</b>
            </div>
            <div className="auc-info">
              Ingekocht voor <b>€{item.inkoop}</b>
            </div>
            <div className="auc-rule">Max. +€{stepMax} per bod</div>
          </div>

          <div className={`auc-center ${cls}`}>
            <div className="auc-label">Hoogste bod</div>
            <motion.div
              key={highest}
              className="auc-price"
              initial={{ scale: 1.5, y: -20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 14 }}
            >
              {highest ? `€${highest}` : '…'}
            </motion.div>
            <div className="auc-leader">
              {bids[0] ? (
                <>
                  <span className="avatar" style={{ background: bids[0].avatar.color }}>
                    {bids[0].avatar.photo ? <img src={bids[0].avatar.photo} alt="" /> : bids[0].avatar.emoji}
                  </span>
                  👑 {highestName}
                  {bids[0].phone ? ' 📱' : ''}
                </>
              ) : (
                'Wachten op bieders…'
              )}
            </div>
            <div className={`auc-profit ${cls}`}>
              {highest === 0
                ? timeUp
                  ? 'Niemand bood 😢'
                  : 'Nog geen biedingen'
                : profitNow > 0
                  ? `+${eur(profitNow)} winst`
                  : profitNow === 0
                    ? 'Gelijk spel'
                    : `${eur(profitNow)} verlies`}
            </div>
          </div>

          <div className="auc-feed">
            <div className="auc-feed-title">Biedingen</div>
            {bids.slice(0, 6).map((b, i) => (
              <motion.div
                key={b.id}
                layout
                className={`bid ${b.phone ? 'phone' : ''} ${i === 0 ? 'top' : ''}`}
                initial={{ opacity: 0, x: 80 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              >
                <span className="avatar" style={{ background: b.avatar.color }}>
                  {b.avatar.photo ? <img src={b.avatar.photo} alt="" /> : b.avatar.emoji}
                </span>
                <span className="bid-name">
                  {b.name}
                  {b.phone ? ' 📱' : ''}
                </span>
                <b>€{b.amount}</b>
              </motion.div>
            ))}
          </div>

          <div className="auc-qr">
            <div className="auc-qr-title">📱 Scan &amp; bied mee!</div>
            <JoinQR size={250} />
            <Players variant="panel" active={used} leader={highestName} />
          </div>
        </div>

        {result ? (
          <motion.div
            className={`auc-result ${result.kind === 'kept' ? 'none' : result.profit > 0 ? 'win' : result.profit === 0 ? 'draw' : 'loss'}`}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <div className="auc-result-big">
              {result.kind === 'kept'
                ? '✋ Willem houdt hem zelf!'
                : result.profit > 0
                  ? `🎉 WINST ${eur(result.profit)}!`
                  : result.profit === 0
                    ? '🤝 Gelijk spel: €0'
                    : `😬 VERLIES ${eur(result.profit)}`}
            </div>
            {result.kind === 'sold' && (
              <div className="auc-result-sub">
                Verkocht aan {result.buyer} voor €{result.price}
              </div>
            )}
            <button className="btn gold" onClick={() => onClose(result)}>
              Volgende →
            </button>
          </motion.div>
        ) : (
          <div className="auc-actions">
            <button className="btn green" disabled={highest === 0} onClick={() => settle('sold')}>
              🤝 {timeUp ? 'Verkopen' : 'Nu verkopen'} voor €{highest}
            </button>
            <button className="btn red" onClick={() => settle('kept')}>
              ✋ Willem weigert!
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
