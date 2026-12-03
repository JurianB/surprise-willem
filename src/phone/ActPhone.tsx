import { optLetter } from '../lib/optLetter';
import { useEffect, useRef, useState } from 'react';
import { sendAct, type ActPublic } from '../net';
import { ping } from './ping';
import { SHAPES, buildMask, clipToShape, drawShapeOverlay, randomShape } from './shapes';
import SanderIcon from '../components/SanderIcon';

// een plank is pas klaar als de hele vorm geschuurd is (1 = 100%)
const PLANK_DONE = 1;
const COLS = 30;
const ROWS = 32;

interface Props {
  act: ActPublic;
  name: string;
  photo: string;
  myId: string;
  /** Meldt hoeveel vragen van dit onderdeel je goed had (en hoeveel er waren), zodra de uitslag bekend is. */
  onResult?: (actId: string, right: number, of: number) => void;
}

const PICKS_KEY = 'willem-ph-picks';
function readPicks(id: string): Array<number | null> {
  try {
    return (JSON.parse(localStorage.getItem(PICKS_KEY) ?? '{}') as Record<string, Array<number | null>>)[id] ?? [];
  } catch {
    return [];
  }
}
function savePicks(id: string, picks: Array<number | null>): void {
  try {
    const all = JSON.parse(localStorage.getItem(PICKS_KEY) ?? '{}') as Record<string, Array<number | null>>;
    all[id] = picks;
    localStorage.setItem(PICKS_KEY, JSON.stringify(all));
  } catch {
    /* geen opslag: score telt dan alleen zolang de pagina open blijft */
  }
}

/** Telefoon-kant van de show: quiz, stemmen, tikspel, strafregel, cadeau- en wachtscherm. */
export default function ActPhone({ act, name, photo, myId, onResult }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const [line, setLine] = useState('');
  const [sent, setSent] = useState(0);
  const pending = useRef(0);
  const [taps, setTaps] = useState(0);
  const [padX, setPadX] = useState(50);
  const rub = useRef<{ x: number; y: number } | null>(null);
  // schuren: plank met raster; elk vakje dat je met je vinger raakt is geschuurd
  const plankRef = useRef<HTMLCanvasElement>(null);
  const grid = useRef<boolean[]>([]);
  const reported = useRef(0); // % van de huidige plank dat al is doorgegeven
  const lastVib = useRef(0);
  const [padY, setPadY] = useState(50);
  const [pct, setPct] = useState(0);
  const [planks, setPlanks] = useState(0);
  const [flash, setFlash] = useState(false);
  // schuren: elke plank heeft een willekeurige vorm, alleen schuren binnen die vorm telt mee
  const shapeRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const mask = useRef<boolean[]>([]);
  const maskCount = useRef(1);
  const [shape, setShape] = useState(() => randomShape());
  const [cool, setCool] = useState(false);
  const [spun, setSpun] = useState(0);
  const [songPicks, setSongPicks] = useState<Array<number | null>>([null, null]);

  // aandachtstrekker zodra er van jou iets verwacht wordt
  const pinged = useRef('');
  useEffect(() => {
    if (act.locked || act.kind === 'wait') return;
    const k = `${act.id}|${act.kind}|${act.endsIn ? 1 : 0}`;
    if (pinged.current === k) return;
    pinged.current = k;
    ping();
  }, [act]);

  // nieuw onderdeel → alles resetten
  useEffect(() => {
    setPicked(null);
    setLine('');
    setSent(0);
    setTaps(0);
    setSpun(0);
    setSongPicks([null, null]);
    pending.current = 0;
    grid.current = [];
    reported.current = 0;
    setPct(0);
    setPlanks(0);
    setFlash(false);
    setShape((p) => randomShape(p));
    const c = plankRef.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  }, [act.id]);

  // plank klaarzetten: canvas-maten, vorm (donker eromheen), raster-masker en lege schuurlaag
  useEffect(() => {
    if (act.kind !== 'rub') return;
    const box = boxRef.current;
    const c = plankRef.current;
    const o = shapeRef.current;
    if (!box || !c || !o) return;
    const w = Math.round(box.clientWidth);
    const h = Math.round(box.clientHeight);
    if (!w || !h) return;
    c.width = o.width = w;
    c.height = o.height = h;
    drawShapeOverlay(o, shape);
    mask.current = buildMask(shape, w, h, COLS, ROWS);
    maskCount.current = Math.max(1, mask.current.filter(Boolean).length);
    grid.current = new Array(COLS * ROWS).fill(false);
    reported.current = 0;
    setPct(0);
  }, [act.kind, act.id, shape, act.teamIntro]);

  // uitslag bekend: tel hoeveel je er goed had (keuzes staan in localStorage, dus ook na een refresh)
  useEffect(() => {
    if (!act.locked || !onResult) return;
    const picks = readPicks(act.id);
    if (act.kind === 'quiz' && act.correct !== undefined) onResult(act.id, picks[0] === act.correct ? 1 : 0, 1);
    else if (act.kind === 'song' && act.corrects) onResult(act.id, act.corrects.filter((c, g) => picks[g] === c).length, act.corrects.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.locked, act.id]);

  // tikken in batches versturen (max 5x per seconde)
  useEffect(() => {
    if (act.kind !== 'tap' && act.kind !== 'rub') return;
    const iv = setInterval(() => {
      if (pending.current > 0) {
        const n = Math.min(12, pending.current);
        pending.current -= n;
        void sendAct(name, act.id, n, photo, myId);
      }
    }, 200);
    return () => clearInterval(iv);
  }, [act.kind, act.id, name, photo, myId]);

  const choose = (i: number) => {
    if (picked !== null || act.locked) return;
    navigator.vibrate?.(30);
    setPicked(i);
    savePicks(act.id, [i]);
    void sendAct(name, act.id, i, photo, myId);
  };

  const tap = () => {
    if (act.locked || !act.endsIn) return;
    navigator.vibrate?.(10);
    pending.current += 1;
    setTaps((t) => t + 1);
  };

  const submit = () => {
    const t = line.trim();
    if (!t || sent >= (act.maxLines ?? 1) || act.locked) return;
    void sendAct(name, act.id, t, photo, myId);
    setSent((n) => n + 1);
    setLine('');
  };

  if (act.kind === 'song') {
    const pickSong = (g: number, i: number) => {
      if (songPicks[g] !== null || act.locked) return;
      navigator.vibrate?.(30);
      const next = songPicks.map((v, x) => (x === g ? i : v));
      setSongPicks(next);
      savePicks(act.id, next);
      void sendAct(name, act.id, { g, i }, photo, myId);
    };
    return (
      <div className="ph-card">
        <div className="ph-name">🎧 {act.title && act.locked ? act.title : 'Welk liedje is dit?'}</div>
        {(act.questions ?? []).every((q) => q.options.length === 0) && !act.locked && <p className="ph-sub">👀 Luister goed… zo kun je kiezen</p>}
        {(act.questions ?? []).map((q, g) => q.options.length === 0 ? null : (
          <div key={q.q} className="ph-group">
            <div className="ph-gq">{q.q}</div>
            <div className="ph-opts">
              {q.options.map((o, i) => {
                const right = act.corrects?.[g];
                const cls = act.locked && right !== undefined ? (i === right ? 'right' : songPicks[g] === i ? 'wrong' : '') : songPicks[g] === i ? 'picked' : '';
                return (
                  <button key={o} className={`ph-opt ${cls}`} disabled={songPicks[g] !== null || !!act.locked} onClick={() => pickSong(g, i)}>
                    {optLetter(i)}. {o}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <p className="ph-sub">{act.locked ? 'Kijk naar de tv! 📺' : songPicks[0] !== null && songPicks[1] !== null ? '✅ Alles ontvangen!' : 'Kies bij allebei je antwoord'}</p>
      </div>
    );
  }
  if (act.kind === 'rub') {
    const go = !!act.endsIn && !act.locked;
    const R = 27; // straal van de schuurmachine (px): krap genoeg dat de hoeken van de vorm echt moeite kosten
    const myTeam = act.teamOf?.[name.toLowerCase()];
    const teamName = myTeam !== undefined ? act.teams?.[myTeam] : undefined;
    const newPlank = () => setShape((p) => randomShape(p)); // het effect hierboven maakt de nieuwe plank klaar
    if (act.teamIntro) {
      return (
        <div className={`ph-card ph-team t${myTeam ?? 0}`}>
          {teamName === undefined ? (
            <>
              <div className="ph-team-kicker">Schuren maar!</div>
              <div className="ph-team-name">Wie zit in welk team?</div>
              <div className="ph-team-emoji">👀</div>
              <p className="ph-sub">Kijk naar de tv… zodra jij aan de beurt bent hoor je in welk team je zit.</p>
            </>
          ) : teamName ? (
            <>
              <div className="ph-team-kicker">Jij zit in</div>
              <div className="ph-team-name">{teamName}</div>
              <div className="ph-team-emoji">{myTeam === 0 ? '🛠️' : '🪚'}</div>
              <p className="ph-sub">Zo meteen start de muziek: schuur het hout glad voor jouw team!</p>
            </>
          ) : (
            <>
              <div className="ph-team-name">Schuren maar!</div>
              <p className="ph-sub">Zo meteen start de muziek: schuur het hout glad!</p>
            </>
          )}
        </div>
      );
    }
    // schuur het stuk tussen twee vingerposities en geef nieuw geschuurd oppervlak door
    const sand = (box: DOMRect, x0: number, y0: number, x1: number, y1: number) => {
      const c = plankRef.current;
      if (!c) return;
      if (!c.width || grid.current.length !== COLS * ROWS) return; // plank nog niet klaar
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.save();
        clipToShape(ctx, shape, c.width, c.height); // buiten de vorm verschijnt niks
        ctx.strokeStyle = '#f0d9a8';
        ctx.lineWidth = R * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.restore();
      }
      const cw = c.width / COLS;
      const ch = c.height / ROWS;
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
      for (let i = 0; i <= steps; i++) {
        const px = x0 + ((x1 - x0) * i) / steps;
        const py = y0 + ((y1 - y0) * i) / steps;
        const cx0 = Math.max(0, Math.floor((px - R) / cw));
        const cx1 = Math.min(COLS - 1, Math.floor((px + R) / cw));
        const cy0 = Math.max(0, Math.floor((py - R) / ch));
        const cy1 = Math.min(ROWS - 1, Math.floor((py + R) / ch));
        for (let cy = cy0; cy <= cy1; cy++)
          for (let cx = cx0; cx <= cx1; cx++) {
            if (mask.current[cy * COLS + cx] && Math.hypot((cx + 0.5) * cw - px, (cy + 0.5) * ch - py) <= R) grid.current[cy * COLS + cx] = true;
          }
      }
      const done = grid.current.filter(Boolean).length / maskCount.current;
      const now = Math.min(100, Math.floor((done / PLANK_DONE) * 100));
      if (now > reported.current) {
        pending.current += now - reported.current;
        reported.current = now;
        setPct(now);
        setTaps((t) => t + 1);
      }
      if (done >= PLANK_DONE) {
        // hele plank glad: de rest meetellen en een verse plank pakken
        if (reported.current < 100) pending.current += 100 - reported.current;
        setPlanks((n) => n + 1);
        setFlash(true);
        navigator.vibrate?.([40, 50, 40]);
        setTimeout(() => {
          setFlash(false);
          newPlank();
        }, 450);
        reported.current = 100;
        grid.current = mask.current.slice();
      }
    };
    const down = (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const box = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      rub.current = { x, y };
      setPadX(Math.max(5, Math.min(95, (x / box.width) * 100)));
      setPadY(Math.max(8, Math.min(92, (y / box.height) * 100)));
      if (go && !flash) sand(box, x, y, x, y);
    };
    const move = (e: React.PointerEvent<HTMLDivElement>) => {
      const r = rub.current;
      if (!r) return;
      const box = e.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(box.width, e.clientX - box.left));
      const y = Math.max(0, Math.min(box.height, e.clientY - box.top));
      setPadX(Math.max(5, Math.min(95, (x / box.width) * 100)));
      setPadY(Math.max(8, Math.min(92, (y / box.height) * 100)));
      if (go && !flash) {
        sand(box, r.x, r.y, x, y);
        // trillen zolang je schuurt (korte pulsjes, Android)
        const now = Date.now();
        if (now - lastVib.current > 60 && (x !== r.x || y !== r.y)) {
          lastVib.current = now;
          navigator.vibrate?.(70);
        }
      }
      r.x = x;
      r.y = y;
    };
    const up = () => {
      rub.current = null;
      navigator.vibrate?.(0);
    };
    return (
      <div className="ph-card">
        <div className="ph-name">{act.title}{teamName ? <span className={`ph-chip t${myTeam}`}>{teamName}</span> : null}</div>
        <div ref={boxRef} className={`ph-rub ${go ? 'go' : ''} ${flash ? 'flash' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <canvas ref={plankRef} className="ph-rub-canvas" />
          <canvas ref={shapeRef} className="ph-rub-canvas" />
          <span className="ph-rub-tool" style={{ left: `${padX}%`, top: `${padY}%` }}><SanderIcon size={80} /></span>
          <div className="ph-rub-text">{act.locked ? '🏁 Klaar!' : flash ? '✨ Glad! Nieuwe vorm…' : go ? `Schuur de vorm: ${SHAPES[shape].name}` : 'Wacht… 3-2-1'}</div>
        </div>
        <div className="ph-rub-count">{pct}% geschuurd · {planks} {planks === 1 ? 'plank' : 'planken'}</div>
        <p className="ph-sub">{act.question}</p>
      </div>
    );
  }
  if (act.kind === 'squash') {
    const go = !!act.endsIn && !act.locked;
    const send = () => {
      if (!go || cool) return;
      setCool(true);
      setSpun((n) => n + 1);
      navigator.vibrate?.(30);
      void sendAct(name, act.id, 'spin', photo, myId);
      setTimeout(() => setCool(false), 1000);
    };
    return (
      <div className="ph-card">
        <div className="ph-name">{act.title}</div>
        <button className={`ph-tap spin ${go && !cool ? 'go' : ''}`} onPointerDown={send} disabled={!go || cool}>
          {act.locked ? '🏁 Klaar!' : !go ? 'Wacht… 3-2-1' : cool ? '🕷️ …' : '🕷️ STUUR EEN SPIN'}
          <small>{spun} spinnen gestuurd</small>
        </button>
        <p className="ph-sub">{act.question}</p>
      </div>
    );
  }
  if (act.kind === 'winners') {
    const ws = act.winners ?? [];
    const rank = act.ranking ?? [];
    const mine = rank.findIndex(([n]) => n.toLowerCase() === name.toLowerCase());
    const iWon = ws.some((w) => w.name.toLowerCase() === name.toLowerCase());
    return (
      <div className="ph-card ph-final">
        <div className="ph-name">{iWon ? '🏆 Jij bent de beste meespeler!' : ws.length ? `🏆 Beste meespeler${ws.length > 1 ? 's' : ''}` : '🎉 Bedankt voor het meespelen!'}</div>
        <div className="ph-final-faces">
          {ws.map((w) => (
            <div key={w.name} className="ph-final-face">
              <div className="ph-win-photo small">{w.photo ? <img src={w.photo} alt="" /> : <span>🏆</span>}</div>
              <b>{w.name}</b>
            </div>
          ))}
        </div>
        {mine >= 0 && (
          <div className="ph-final-me">
            <div className="ph-label">Jouw score</div>
            <div className="ph-price">{rank[mine][1]} punten</div>
            <p className="ph-sub">Plek {mine + 1} van {rank.length}</p>
          </div>
        )}
      </div>
    );
  }
  if (act.kind === 'gift') {
    return (
      <div className="ph-card">
        <div className="ph-emoji">🎁</div>
        <div className="ph-name">{act.title || "Cadeau-moment!"}</div>
        <p className="ph-sub">{(act as { custom?: boolean }).custom ? act.text : `Heb jij ${act.text}? Geef het aan Willem!`}</p>
        {(act as { sub?: string }).sub && <p className="ph-sub" style={{ whiteSpace: 'pre-line' }}>{(act as { sub?: string }).sub}</p>}
      </div>
    );
  }
  if (act.kind === 'wait') {
    return (
      <div className="ph-card">
        <div className="ph-emoji">📜</div>
        <div className="ph-name">{act.title}</div>
        {act.text !== '' && <p className="ph-sub">{act.text ?? 'Even luisteren…'}</p>}
      </div>
    );
  }
  if (act.kind === 'quiz' || act.kind === 'vote') {
    return (
      <div className="ph-card">
        <div className="ph-name">{act.question}</div>
        <div className="ph-opts">
          {(act.options ?? []).map((o, i) => {
            const cls = act.locked && act.correct !== undefined ? (i === act.correct ? 'right' : picked === i ? 'wrong' : '') : picked === i ? 'picked' : '';
            return (
              <button key={o} className={`ph-opt ${cls}`} disabled={picked !== null || !!act.locked} onClick={() => choose(i)}>
                {act.kind === 'quiz' ? `${optLetter(i)}. ` : ''}
                {o}
              </button>
            );
          })}
        </div>
        <p className="ph-sub">{act.locked ? 'Kijk naar de tv! 📺' : !(act.options ?? []).length ? '👀 Kijk naar de tv… zo verschijnen de antwoorden' : picked !== null ? '✅ Antwoord ontvangen!' : 'Kies je antwoord'}</p>
      </div>
    );
  }
  if (act.kind === 'tap') {
    const go = !!act.endsIn && !act.locked;
    return (
      <div className="ph-card">
        <div className="ph-name">{act.title}</div>
        <button className={`ph-tap ${go ? 'go' : ''}`} onPointerDown={tap} disabled={!go}>
          {act.locked ? '🏁 Klaar!' : go ? 'TIK!' : 'Wacht… 3-2-1'}
          <small>{taps} tikken</small>
        </button>
        <p className="ph-sub">{act.question}</p>
      </div>
    );
  }
  // text
  const max = act.maxLines ?? 1;
  return (
    <div className="ph-card">
      <div className="ph-name">{act.question}</div>
      <input className="ph-input" value={line} maxLength={act.id === 'notitieblok' ? 60 : 90} placeholder={act.id === 'wanted' ? 'Willem wordt gezocht omdat…' : act.id === 'notitieblok' ? 'Vergeet niet…' : 'Ik mag nooit meer…'} disabled={sent >= max || !!act.locked} onChange={(e) => setLine(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      {act.id === 'notitieblok' && <div className="ph-count">{line.length}/60 tekens · kort en krachtig past het mooist op het blok</div>}
      <button className="ph-btn" disabled={!line.trim() || sent >= max || !!act.locked} onClick={submit}>
        {act.id === 'notitieblok' ? 'Zet op het blok' : 'Schrijf op'} ✍️{act.id === 'notitieblok' ? '' : ` (${sent}/${max})`}
      </button>
      <p className="ph-sub">{act.locked ? 'Klaar! Kijk naar de tv 📺' : sent >= max ? 'Al je regels staan erop!' : act.id === 'notitieblok' ? `${sent > 0 ? `✅ ${sent} verstuurd · ` : ''}Helemaal optioneel: stuur er zoveel je wilt, ze komen met jouw gezicht op het blok 📓` : act.id === 'wanted' ? 'Wie het goed heeft krijgt punten 🕵️' : 'Wie het gekst bedenkt wint 🏆'}</p>
    </div>
  );
}
