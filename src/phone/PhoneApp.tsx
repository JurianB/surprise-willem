import { useEffect, useRef, useState } from 'react';
import ActPhone from './ActPhone';
import { ping, unlockPing } from './ping';
import { connect, onState, postAway, postPresence, sendBid, sendJoin, type PlayerStatus, type PublicState } from '../net';

const NAME_KEY = 'willem-naam';

/** Willekeurig id voor deze telefoon (crypto.randomUUID werkt niet op http via wifi). */
function makeId(): string {
  try {
    const old = sessionStorage.getItem('willem-id');
    if (old) return old;
    const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    sessionStorage.setItem('willem-id', id);
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 12);
  }
}
const MY_ID = makeId();
const PHOTO_KEY = 'willem-selfie';

function readPhoto(): string {
  try {
    return localStorage.getItem(PHOTO_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Foto verkleinen naar een vierkant van 160 px (JPEG) zodat hij snel verstuurd wordt. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 160;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      if (!g) {
        reject(new Error('canvas'));
        return;
      }
      const side = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('img'));
    };
    img.src = url;
  });
}

function readName(): string {
  try {
    return (localStorage.getItem(NAME_KEY) ?? '').slice(0, 10);
  } catch {
    return '';
  }
}

export default function PhoneApp() {
  const [name, setName] = useState(readName);
  const [photo, setPhoto] = useState(readPhoto);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [joined, setJoined] = useState(false);
  const [state, setState] = useState<PublicState>({ phase: 'idle' });
  const [cool, setCool] = useState(false);
  const [toast, setToast] = useState('');
  // score: per vraag-onderdeel hoeveel goed / hoeveel vragen (bewaard, dus ook na een refresh)
  const [results, setResults] = useState<Record<string, [number, number]>>(() => {
    try {
      return JSON.parse(localStorage.getItem('willem-ph-res') ?? '{}') as Record<string, [number, number]>;
    } catch {
      return {};
    }
  });
  const onResult = (id: string, right: number, of: number) =>
    setResults((r) => {
      if (r[id]?.[0] === right && r[id]?.[1] === of) return r;
      const n = { ...r, [id]: [right, of] as [number, number] };
      try {
        localStorage.setItem('willem-ph-res', JSON.stringify(n));
      } catch {
        /* geen opslag */
      }
      return n;
    });
  // tv terug naar de homepage: score op de telefoon wissen
  useEffect(() => {
    if (!state.resetAt) return;
    try {
      if (localStorage.getItem('willem-ph-reset') === String(state.resetAt)) return;
      localStorage.setItem('willem-ph-reset', String(state.resetAt));
      localStorage.removeItem('willem-ph-res');
    } catch {
      /* geen opslag */
    }
    setResults({});
  }, [state.resetAt]);
  const scoreRight = Object.values(results).reduce((a, [r]) => a + r, 0);
  const scoreOf = Object.values(results).reduce((a, [, o]) => a + o, 0);

  // direct verbinden (ook voor het aanmelden), zodat de tv ziet dat je er bent
  useEffect(() => {
    connect('phone', MY_ID);
    // online = browser-tab actief: melden bij minimaliseren/terugkomen, plus een hartslag
    const report = () => postAway(MY_ID, document.hidden);
    report();
    const hb = setInterval(() => !document.hidden && report(), 10_000);
    document.addEventListener('visibilitychange', report);
    const hide = () => postAway(MY_ID, true);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', report);
    window.addEventListener('focus', report);
    const off = onState(setState);
    return () => {
      off();
      clearInterval(hb);
      document.removeEventListener('visibilitychange', report);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', report);
      window.removeEventListener('focus', report);
    };
  }, []);

  // geluid ontgrendelen bij de eerste aanraking (nodig op telefoons)
  useEffect(() => {
    window.addEventListener('pointerdown', unlockPing);
    return () => window.removeEventListener('pointerdown', unlockPing);
  }, []);
  // nieuwe veiling: aandachtstrekker
  const auctionKey = state.phase === 'auction' ? state.item?.naam : undefined;
  useEffect(() => {
    if (joined && auctionKey) ping();
  }, [auctionKey, joined]);

  // status doorgeven aan de tv: verbonden / naam typen / selfie maken / bijna klaar
  const picking = useRef(false);
  const statusNow = (): PlayerStatus => {
    if (picking.current) return 'selfie';
    if (name.trim().length >= 2 && photo) return 'bijna';
    return name.trim().length > 0 ? 'naam' : 'verbonden';
  };
  useEffect(() => {
    if (joined) return;
    const t = setTimeout(() => postPresence(MY_ID, name.trim(), statusNow()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, photo, joined]);
  useEffect(() => {
    if (joined) return;
    // terug uit de camera (ook als je annuleert): status opnieuw bepalen
    const back = () => {
      if (!picking.current) return;
      picking.current = false;
      postPresence(MY_ID, name.trim(), statusNow());
    };
    window.addEventListener('focus', back);
    return () => window.removeEventListener('focus', back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, photo, joined]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const p = await shrink(f);
      picking.current = false;
      setPhoto(p);
      try {
        localStorage.setItem(PHOTO_KEY, p);
      } catch {
        /* negeren */
      }
    } catch {
      setToast('Foto lukt niet, probeer opnieuw');
      setTimeout(() => setToast(''), 2200);
    }
  };

  const join = async () => {
    const n = name.trim().slice(0, 10);
    if (n.length < 2 || busy) return; // selfie is optioneel
    setBusy(true);
    const ok = await sendJoin(n, photo, MY_ID);
    setBusy(false);
    if (!ok) {
      setToast('Aanmelden mislukt, probeer opnieuw');
      setTimeout(() => setToast(''), 2200);
      return;
    }
    try {
      localStorage.setItem(NAME_KEY, n);
    } catch {
      /* negeren */
    }
    setName(n);
    setJoined(true);
  };

  const highest = state.highest ?? 0;
  const step = Math.max(2, state.stepMax ?? 5);
  const incs = Array.from(new Set([Math.max(1, Math.round(step * 0.3)), Math.max(1, Math.round(step * 0.65)), step])).sort(
    (a, b) => a - b,
  );
  const secs = state.secondsLeft ?? 0;
  const total = state.totalSeconds ?? 20;
  const maxBids = state.maxBids ?? 3;
  const usedBids = state.used?.[name.toLowerCase()] ?? 0;
  const left = Math.max(0, maxBids - usedBids);
  const live = state.phase === 'auction' && highest > 0 && secs > 0 && left > 0;
  const leading = state.highestName?.toLowerCase() === name.toLowerCase();

  const bid = async (inc: number) => {
    if (cool || !live) return;
    setCool(true);
    navigator.vibrate?.(30);
    const ok = await sendBid(name, highest + inc, photo, MY_ID);
    setToast(ok ? 'Bod verstuurd! 🎉' : 'Mislukt, probeer opnieuw');
    setTimeout(() => setCool(false), 1500);
    setTimeout(() => setToast(''), 2200);
  };

  return (
    <div className="phone-root">
      <div className="phone-wrap">
        <header className="ph-head">
          <div className="ph-logo">W</div>
          <div className="ph-title">
            Willems Surprise
            <small>Doe mee{joined ? `, ${name}` : ''}!</small>
          </div>
          {joined && scoreOf > 0 && <div className="ph-score" title="Goede antwoorden">🎯 {scoreRight}/{scoreOf} goed</div>}
        </header>

        {!joined ? (
          <div className="ph-card">
            <div className="ph-name">Doe mee met Willems Surprise</div>
            <p className="ph-sub">Vul je naam in en maak eventueel een selfie: dan zie je jezelf straks op de tv als je meespeelt!</p>
            {/* Geen verborgen input + .click(): dat blokkeren sommige Android-browsers (o.a. die van QR-scanners). Een label werkt overal. */}
            <input
              id="selfie-input"
              ref={fileRef}
              className="ph-file"
              type="file"
              accept="image/*"
              capture="user"
              onClick={() => {
                picking.current = true;
                postPresence(MY_ID, name.trim(), 'selfie');
              }}
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <label htmlFor="selfie-input" className={`ph-selfie ${photo ? 'has' : ''}`}>
              {photo ? <img src={photo} alt="Jouw selfie" /> : <span>📸</span>}
            </label>
            <label htmlFor="selfie-input" className="ph-btn ghost">
              {photo ? '🔄 Andere selfie maken' : '📸 Selfie maken (optioneel)'}
            </label>
            <p className="ph-privacy">🔒 Je foto wordt alleen tijdens het spel op de tv getoond. Hij wordt niet opgeslagen en er wordt verder niks mee gedaan.</p>
            <input
              className="ph-input"
              value={name}
              maxLength={10}
              placeholder="Jouw naam"
              autoComplete="nickname"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void join()}
            />
            <button className="ph-btn" disabled={name.trim().length < 2 || busy} onClick={() => void join()}>
              {busy ? 'Even geduld…' : name.trim().length < 2 ? 'Vul eerst je naam in' : photo ? 'Doe mee!' : 'Doe mee zonder foto'}
            </button>
          </div>
        ) : state.phase === 'act' && state.act ? (
          <ActPhone act={state.act} name={name} photo={photo} myId={MY_ID} onResult={onResult} />
        ) : state.phase === 'auction' && state.item ? (
          <div className="ph-card">
            <div className="ph-timer">
              <div style={{ width: `${Math.max(0, Math.min(1, secs / total)) * 100}%` }} className={secs <= 5 ? 'hot' : ''} />
              <span>{secs > 0 ? `${secs}s` : '⏰ Tijd om!'}</span>
            </div>
            <div className="ph-emoji">{state.item.emoji}</div>
            <div className="ph-name">{state.item.naam}</div>
            <div className="ph-sub">Vraagprijs €{state.vraag}</div>
            <div className="ph-label">Hoogste bod</div>
            <div className="ph-price">{highest ? `€${highest}` : '…'}</div>
            <div className={`ph-leader ${leading ? 'me' : ''}`}>
              {highest
                ? leading
                  ? '🏆 Jij hebt het hoogste bod!'
                  : `👑 ${state.highestName}`
                : 'Wachten op het eerste bod…'}
            </div>
            <div className={`ph-pips ${left === 0 ? 'out' : left === 1 ? 'last' : ''}`}>
              <div className="ph-pips-dots">
                {Array.from({ length: maxBids }).map((_, i) => (
                  <span key={i} className={i < usedBids ? 'used' : 'free'} />
                ))}
              </div>
              <div className="ph-pips-text">
                {left === 0
                  ? '🙈 Je biedingen zijn op bij deze advertentie'
                  : left === 1
                    ? '⚠️ Laatste bod! Maak hem goed.'
                    : `Je mag nog ${left}× bieden (van ${maxBids}) bij deze advertentie`}
              </div>
            </div>
            <div className="ph-btns">
              {incs.map((inc) => (
                <button key={inc} className="ph-btn" disabled={cool || !live} onClick={() => bid(inc)}>
                  Bied €{highest + inc} <small>(+€{inc})</small>
                </button>
              ))}
            </div>
            <p className="ph-rule">
              Max. +€{step} per bod.
            </p>
          </div>
        ) : state.phase === 'poem' ? (
          <div className="ph-card">
            <div className="ph-emoji">📜</div>
            <div className="ph-name">Willem leest gedicht voor</div>
          </div>
        ) : state.phase === 'result' ? (
          <div className="ph-card">
            {state.winner ? (
              <>
                <div className="ph-win-photo">{state.winner.photo ? <img src={state.winner.photo} alt="" /> : <span>{state.winner.emoji ?? '🎉'}</span>}</div>
                <div className="ph-name">{state.winner.name}</div>
                <div className="ph-price">€{state.winner.amount}</div>
                <p className="ph-sub">Gewonnen!</p>
              </>
            ) : (
              <>
                <div className="ph-emoji">🎉</div>
                <div className="ph-name">{state.text}</div>
              </>
            )}
            <p className="ph-sub">De volgende veiling begint zo.</p>
          </div>
        ) : (
          <div className="ph-card">
            <div className="ph-emoji">⏳</div>
            <div className="ph-name">Even wachten…</div>
            <p className="ph-sub">Zodra het volgende onderdeel start, kun je hier meedoen.</p>
          </div>
        )}
      </div>
      {toast && <div className="ph-toast">{toast}</div>}
    </div>
  );
}
