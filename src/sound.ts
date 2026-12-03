// Alle geluiden worden live gesynthetiseerd: geen audiobestanden nodig.
let ctx: AudioContext | null = null;
let outNode: AudioNode | null = null;
function dest(): AudioNode {
  return outNode ?? out();
}
/** De mute-knop dempt alleen het achtergrondmuziekje; effecten en liedjes blijven klinken. */
let musicMuted = false;

// Tijdens de paginatransitie blijft alles stil: effecten worden uitgesteld tot de animatie voorbij is (de achtergrondloop niet).
let gateUntil = 0;
export function holdAudio(ms: number): void {
  gateUntil = performance.now() + ms;
}
/** Resterende wachttijd (ms) voordat geluid mag starten. */
export function audioHeldMs(): number {
  return Math.max(0, gateUntil - performance.now());
}
const deferred: Record<string, number> = {};
function cancelDeferred(k: string): void {
  clearTimeout(deferred[k]);
  delete deferred[k];
}
/** Start langdurige muziek pas zodra de paginatransitie voorbij is. */
function deferStart(k: string, fn: () => void): void {
  cancelDeferred(k);
  const ms = audioHeldMs();
  if (ms <= 0) fn();
  else deferred[k] = window.setTimeout(() => { delete deferred[k]; fn(); }, ms);
}
function gd(): number {
  return outNode ? 0 : audioHeldMs() / 1000;
}
let masterGain: GainNode | null = null;
/** Eén hoofdvolume voor alle geluid: mute werkt zo direct, ook op al ingeplande noten. */
/** Gezamenlijke volumeregelaar voor de spookgeluiden (storm, drone, donder), zodat ze samen zachter kunnen. */
let spookTrim: GainNode | null = null;
function spookOut(): AudioNode {
  const c = ctx as AudioContext;
  if (!spookTrim) {
    spookTrim = c.createGain();
    spookTrim.gain.value = 1;
    spookTrim.connect(out());
  }
  return spookTrim;
}
/** Spookgeluiden op een deel van het volume zetten (1 = normaal, 0.5 = helft), met een vloeiende fade. */
export function setSpookLevel(f: number, sec = 1.5): void {
  if (!ctx || !spookTrim) return;
  const t = ctx.currentTime;
  spookTrim.gain.cancelScheduledValues(t);
  spookTrim.gain.setValueAtTime(spookTrim.gain.value, t);
  spookTrim.gain.linearRampToValueAtTime(f, t + sec);
}

function out(): AudioNode {
  const c = ctx as AudioContext;
  if (!masterGain) {
    masterGain = c.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(c.destination);
  }
  return masterGain;
}

export function initAudio(): void {
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export function setMuted(m: boolean): void {
  musicMuted = m;
  rampLoop(loopTarget(), 0.25);
}

export function audioReady(): boolean {
  return !!ctx && ctx.state === 'running';
}

let suspense: { stop: () => void } | null = null;

// Spannende opbouw: laag brommen dat opstijgt, stijgende toon en een hartslag die sneller gaat.
function startSuspenseNow(totalSec: number, progress = 0): void {
  if (!ctx || suspense) return;
  const c = ctx;
  const t0 = c.currentTime;
  const dur = Math.max(totalSec, 0.5);
  const pr = Math.min(0.95, Math.max(0, progress)); // hoe ver de opbouw al is (bij herstart na versnellen)

  const master = c.createGain();
  master.gain.value = 1;
  master.connect(out());

  const filt = c.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(150 * Math.pow(12, pr), t0);
  filt.frequency.exponentialRampToValueAtTime(1800, t0 + dur);
  const dg = c.createGain();
  dg.gain.setValueAtTime(0.0001 * Math.pow(1800, pr), t0);
  dg.gain.exponentialRampToValueAtTime(0.18, t0 + dur);
  const o1 = c.createOscillator();
  const o2 = c.createOscillator();
  o1.type = 'sawtooth';
  o2.type = 'sawtooth';
  o1.frequency.value = 55;
  o2.frequency.value = 55.7;
  o1.connect(filt);
  o2.connect(filt);
  filt.connect(dg);
  dg.connect(master);

  const r = c.createOscillator();
  r.type = 'triangle';
  r.frequency.setValueAtTime(220 * Math.pow(10, pr), t0);
  r.frequency.exponentialRampToValueAtTime(2200, t0 + dur);
  const rg = c.createGain();
  rg.gain.setValueAtTime(0.0001 * Math.pow(700, pr), t0);
  rg.gain.exponentialRampToValueAtTime(0.07, t0 + dur);
  r.connect(rg);
  rg.connect(master);

  o1.start(t0);
  o2.start(t0);
  r.start(t0);


  suspense = {
    stop: () => {
      const t = c.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.3);
      [o1, o2, r].forEach((o) => o.stop(t + 0.4));
      suspense = null;
    },
  };
}

export function startSuspense(totalSec: number, progress = 0): void {
  deferStart('suspense', () => startSuspenseNow(totalSec, progress));
}

export function stopSuspense(): void {
  cancelDeferred('suspense');
  suspense?.stop();
}

export function isMuted(): boolean {
  return musicMuted;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.15): void {
  if (!ctx) return;
  const t = ctx.currentTime + start + gd();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest());
  o.start(t);
  o.stop(t + dur + 0.05);
}

function slide(from: number, to: number, dur: number, type: OscillatorType = 'sine', vol = 0.15): void {
  if (!ctx) return;
  const t = ctx.currentTime + gd();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out());
  o.start(t);
  o.stop(t + dur + 0.05);
}

function thump(off: number): void {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime + off + gd();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.55, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(g);
  g.connect(dest());
  o.start(t);
  o.stop(t + 0.3);
}

let waitTimer: number | undefined;

function waitingPhrase(): void {
  [523, 659, 784, 659].forEach((f, i) => tone(f, i * 0.2, 0.35, 'triangle', 0.05));
  tone(131, 0, 0.9, 'sine', 0.08);
}

/** Zacht, vrolijk loopje terwijl Willem het lint nog moet doorknippen. */
export function startWaiting(): void {
  stopWaiting();
  waitingPhrase();
  waitTimer = window.setInterval(waitingPhrase, 2400);
}

export function stopWaiting(): void {
  if (waitTimer !== undefined) {
    clearInterval(waitTimer);
    waitTimer = undefined;
  }
}

/** Aanhoudend geluid (geen exponentiële uitdoving): voor menigtes en applaus. */
function sustained(start: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass'): void {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime + start + gd();
  const len = Math.floor(c.sampleRate * (dur + 0.1));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.35);
  g.gain.setValueAtTime(vol, t + Math.max(0.4, dur - 1.4));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(out());
  src.start(t);
  src.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', attack = 0.05): void {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime + start + gd();
  const len = Math.max(1, Math.floor(c.sampleRate * Math.min(dur + 0.1, 4)));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest());
  src.start(t);
  src.stop(t + dur + 0.05);
}

let partyBus: GainNode | null = null;

/** Vrolijk feestmuziekje van ±10 seconden (128 bpm): beat, bas, akkoorden en een melodietje. Stopt daarna vanzelf. */
export function startParty(): void {
  if (!ctx) return;
  stopParty();
  const c = ctx;
  const bus = c.createGain();
  bus.gain.value = 0.9;
  bus.connect(out());
  partyBus = bus;
  outNode = bus;

  // Funky feestdeuntje: 124 bpm, 5 maten van 4 tellen = ~9,7 seconden
  const beat = 60 / 124;
  const eighth = beat / 2;
  const roots = [131, 110, 87.3, 98, 131];
  const chords: number[][] = [
    [523, 659, 784],
    [440, 523, 659],
    [349, 440, 523],
    [392, 494, 587],
    [523, 659, 784],
  ];
  // hook in C-pentatoon, in achtsten per maat (0 = rust)
  const lead: number[][] = [
    [659, 0, 784, 659, 0, 523, 587, 659],
    [880, 0, 784, 659, 0, 523, 659, 0],
    [698, 0, 880, 698, 0, 523, 698, 880],
    [784, 0, 988, 784, 0, 587, 784, 988],
    [1047, 0, 1319, 0, 1047, 0, 0, 0],
  ];
  const bassPat = [1, 1, 2, 1, 1, 2, 1, 1.5]; // funky octaafsprongen

  for (let bar = 0; bar < 5; bar++) {
    const t0 = bar * 4 * beat;
    for (let b = 0; b < 4; b++) {
      const tb = t0 + b * beat;
      thump(tb); // bas-drum op elke tel (four on the floor)
      noise(tb + eighth, 0.1, 8000, 1, 0.07, 'highpass', 0.005); // open hi-hat op de off-beat
      if (b === 1 || b === 3) {
        noise(tb, 0.1, 1600, 0.8, 0.16, 'bandpass', 0.003); // klap
        noise(tb + 0.025, 0.1, 1900, 0.8, 0.1, 'bandpass', 0.003);
      }
      // funky bas
      tone(roots[bar] * bassPat[b * 2], tb, 0.16, 'sawtooth', 0.09);
      tone(roots[bar] * bassPat[b * 2 + 1], tb + eighth, 0.14, 'sawtooth', 0.08);
      // koperstoten op de off-beats van 2 en 4
      if (b === 1 || b === 3) chords[bar].forEach((f) => tone(f, tb + eighth, 0.13, 'sawtooth', 0.045));
    }
    lead[bar].forEach((f, i) => {
      if (f) {
        tone(f, t0 + i * eighth, 0.15, 'square', 0.04);
        tone(f * 2, t0 + i * eighth, 0.1, 'triangle', 0.03);
      }
    });
  }
  // afsluiter: crash en slotakkoord
  const end = 4 * 4 * beat;
  noise(end, 1.4, 5000, 0.6, 0.12, 'highpass', 0.02);
  chords[4].forEach((f) => tone(f, end, 0.8, 'sawtooth', 0.06));
  tone(1047, end, 0.8, 'square', 0.04);
  tone(131, end, 0.8, 'triangle', 0.2);

  outNode = null;
  const total = 20 * beat;
  window.setTimeout(() => {
    if (partyBus === bus) partyBus = null;
  }, total * 1000 + 500);
}


// ---- Vrolijk achtergrondmuziekje dat blijft loopen (vanaf het open-scherm, ook tijdens het spel) ----
let loopState: { bus: GainNode; timer: number } | null = null;
const LOOP_VOL = 0.45;
let duckCount = 0;
/** Zachte demping (voorlezen): aantal actieve dempers en hun factor (0.3 = 70% zachter). */
let softFactors: number[] = [];
function loopTarget(): number {
  if (musicMuted || duckCount > 0) return 0;
  return LOOP_VOL * softFactors.reduce((a, b) => Math.min(a, b), 1);
}

/** Achtergrondmuziek 70% zachter (met fade) zolang er wordt voorgelezen. Geeft een functie terug die hem terugfade. */
export function softenMusic(factor = 0.3): () => void {
  softFactors.push(factor);
  rampLoop(loopTarget(), 1.2);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const i = softFactors.indexOf(factor);
    if (i >= 0) softFactors.splice(i, 1);
    rampLoop(loopTarget(), 1.5);
  };
}

/** Achtergrondmuziek zachtjes wegfaden zolang er andere muziek speelt (mediaspeler, mp3). Geeft een functie terug die hem weer terugfade. */
export function duckMusic(): () => void {
  duckCount++;
  rampLoop(0, 0.8);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    duckCount = Math.max(0, duckCount - 1);
    if (duckCount === 0) rampLoop(loopTarget(), 1.5);
  };
}

function rampLoop(to: number, sec: number): void {
  if (!ctx || !loopState) return;
  const g = loopState.bus.gain;
  const t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(to, t + sec);
}

export function startLoop(): void {
  if (!ctx || loopState) return;
  const c = ctx;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(loopTarget(), c.currentTime + 1.5); // zacht inzetten
  bus.connect(out());

  // Sinterklaas-sfeer: speeldoos-melodietjes in de stijl van "Zie ginds komt de stoomboot" en "Sinterklaas kapoentje",
  // met een zachte oompah-bas en belletjes (rinkelende sleebellen). Melodieën staan hieronder als 8 achtsten per maat; 0 = rust.
  const beat = 60 / 96;
  const eighth = beat / 2;
  const C: number[] = [261.6, 329.6, 392];
  const G: number[] = [246.9, 293.7, 392];
  const F: number[] = [220, 261.6, 349.2];
  const roots = [130.8, 130.8, 98, 130.8, 130.8, 87.3, 98, 130.8];
  const chords: number[][] = [C, C, G, C, C, F, G, C];
  const melodies: number[][] = [
    [392, 523, 523, 523, 523, 587, 659, 0], // Zie ginds komt de stoomboot…
    [659, 587, 523, 0, 587, 0, 523, 0],
    [587, 587, 587, 587, 494, 587, 0, 0],
    [523, 0, 392, 0, 523, 0, 0, 0],
    [659, 659, 659, 523, 784, 659, 0, 0], // Sinterklaas kapoentje…
    [698, 698, 698, 587, 880, 698, 0, 0],
    [587, 659, 587, 494, 587, 0, 494, 0],
    [523, 0, 392, 0, 523, 0, 0, 0],
  ];

  let bar = 0;
  let next = c.currentTime + 0.1;

  const scheduleBar = (n: number, at: number) => {
    const off = Math.max(0, at - c.currentTime);
    const i = n % 8;
    outNode = bus;
    // zachte oompah: bas op 1 en 3, akkoordje op 2 en 4
    for (let b = 0; b < 4; b++) {
      const tb = off + b * beat;
      if (b % 2 === 0) tone(b === 2 ? roots[i] * 1.5 : roots[i], tb, beat * 0.9, 'sine', 0.13);
      else chords[i].forEach((f) => tone(f, tb, 0.28, 'triangle', 0.025));
    }
    // melodie als speeldoos (sinus + zachte octaaf erboven)
    melodies[i].forEach((f, k) => {
      if (!f) return;
      tone(f, off + k * eighth, 0.55, 'sine', 0.04);
      tone(f * 2, off + k * eighth, 0.25, 'sine', 0.012);
    });
    // sleebelletjes op elke tel
    for (let b = 0; b < 4; b++) {
      const tb = off + b * beat;
      noise(tb, 0.12, 6500, 6, 0.03, 'bandpass', 0.002);
      tone(2093, tb, 0.18, 'sine', 0.008);
      tone(2637, tb + eighth, 0.15, 'sine', 0.006);
    }
    outNode = null;
  };

  const timer = window.setInterval(() => {
    // ruim vooruit inplannen zodat er nooit een gat valt
    while (next - c.currentTime < 1.2) {
      scheduleBar(bar, next);
      bar++;
      next += 4 * beat;
    }
  }, 250);
  loopState = { bus, timer };
}

export function stopLoop(): void {
  if (!loopState || !ctx) return;
  const { bus, timer } = loopState;
  clearInterval(timer);
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(bus.gain.value, t);
  bus.gain.linearRampToValueAtTime(0, t + 0.8);
  loopState = null;
}

let brownBuf: AudioBuffer | null = null;
/** Bruine ruis (diep, rommelend): klinkt veel meer als echte donder dan witte ruis. */
function brown(c: AudioContext): AudioBuffer {
  if (brownBuf) return brownBuf;
  const len = c.sampleRate * 6;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  brownBuf = buf;
  return buf;
}

/** Onweer: scherpe inslag, dan een rollend, golvend gerommel dat via meerdere echo's wegsterft. delay = seconden na de bliksem. */
export function thunder(delay = 0.4): void {
  if (!ctx) return;
  const c = ctx;
  const t0 = c.currentTime + delay + gd();
  const burst = (at: number, dur: number, f0: number, f1: number, vol: number, attack: number, hp = 0) => {
    const src = c.createBufferSource();
    src.buffer = brown(c);
    src.loopStart = 0;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f0, t0 + at);
    lp.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + at + dur);
    lp.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.linearRampToValueAtTime(vol, t0 + at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    src.connect(lp);
    let node: AudioNode = lp;
    if (hp) {
      const h = c.createBiquadFilter();
      h.type = 'highpass';
      h.frequency.value = hp;
      lp.connect(h);
      node = h;
    }
    node.connect(g);
    g.connect(outNode ? dest() : spookOut());
    src.start(t0 + at, Math.random() * 1.5);
    src.stop(t0 + at + dur + 0.1);
  };
  // 1. scherpe, brede inslag (kort en hard)
  noise(delay, 0.09, 4200, 0.4, 0.5, 'highpass', 0.001);
  burst(0, 0.5, 2600, 300, 1.4, 0.004, 80);
  // 2. rollende gerommel-golven, met wisselende sterkte
  const rolls = 4 + Math.floor(Math.random() * 3);
  let at = 0.12;
  for (let i = 0; i < rolls; i++) {
    const dur = 1.4 + Math.random() * 1.6;
    burst(at, dur, 500 - i * 50, 60, (1.1 - i * 0.12) * (0.7 + Math.random() * 0.5), 0.15 + Math.random() * 0.3);
    at += 0.35 + Math.random() * 0.8;
  }
  // 3. diepe onderbas die nagalmt
  burst(0.3, 4.5, 180, 35, 1.3, 0.5);
}

let storm: { stop: () => void } | null = null;

/** Aanhoudend noodweer: regen en wind, zacht in- en uitfadend. */
function startStormNow(): void {
  if (!ctx || storm) return;
  const c = ctx;
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const master = c.createGain();
  master.gain.setValueAtTime(0.0001, c.currentTime);
  master.gain.linearRampToValueAtTime(1, c.currentTime + 3);
  master.connect(spookOut());
  const mk = (type: BiquadFilterType, freq: number, q: number, vol: number) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
    return { src, f };
  };
  mk('highpass', 2500, 0.5, 0.07); // regen
  const wind = mk('lowpass', 380, 1.2, 0.22); // wind
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lfo.frequency.value = 0.13;
  lg.gain.value = 220;
  lfo.connect(lg);
  lg.connect(wind.f.frequency);
  lfo.start();
  storm = {
    stop: () => {
      const t = c.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 1.2);
      window.setTimeout(() => {
        try { lfo.stop(); } catch { /* al gestopt */ }
        master.disconnect();
      }, 1400);
      storm = null;
    },
  };
}

export function startStorm(): void {
  deferStart('storm', startStormNow);
}

export function stopStorm(): void {
  cancelDeferred('storm');
  storm?.stop();
}

// ---- Spookachtige halloweenmuziek: donkere drone, trage mineur-muziekdoos en af en toe een klokslag ----
let spooky: { stop: () => void } | null = null;

function startSpookyNow(): void {
  if (!ctx || spooky) return;
  const c = ctx;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.linearRampToValueAtTime(0.9, c.currentTime + 3.5);
  bus.connect(spookOut());

  // donkere drone: twee valse zagen door een langzaam bewegend filter
  const filt = c.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 260;
  filt.Q.value = 4;
  const lfo = c.createOscillator();
  const lfoG = c.createGain();
  lfo.frequency.value = 0.07;
  lfoG.gain.value = 150;
  lfo.connect(lfoG);
  lfoG.connect(filt.frequency);
  const dg = c.createGain();
  dg.gain.value = 0.16;
  const oscs: OscillatorNode[] = [];
  [55, 55.6, 82.4].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = i === 2 ? 'triangle' : 'sawtooth';
    o.frequency.value = f;
    o.connect(filt);
    o.start();
    oscs.push(o);
  });
  filt.connect(dg);
  dg.connect(bus);
  lfo.start();

  // muziekdoos in A-harmonisch mineur: trage, eng-wiegende melodie (toonhoogtes in Hz)
  const A4 = 440, B4 = 493.9, C5 = 523.3, D5 = 587.3, E5 = 659.3, F5 = 698.5, Gs5 = 830.6, A5 = 880;
  const tune: (number | 0)[] = [
    E5, 0, C5, 0, A4, 0, C5, E5, 0, 0, Gs5, 0, E5, 0, B4, 0,
    D5, 0, F5, 0, D5, B4, 0, 0, C5, 0, E5, 0, A4, 0, 0, 0,
    A5, 0, Gs5, 0, E5, 0, F5, 0, D5, 0, B4, 0, Gs5 / 2, 0, A4, 0,
  ];
  const step = 0.42; // seconden per stap (traag en onrustig)
  const bell = (f: number, at: number, vol: number, len = 1.6) => {
    const t = c.currentTime + at;
    [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, v]) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + len + 0.05);
    });
  };
  let i = 0;
  let next = c.currentTime + 0.5;
  const timer = window.setInterval(() => {
    while (next - c.currentTime < 1.5) {
      const n = tune[i % tune.length];
      if (n) bell(n, next - c.currentTime, 0.06);
      // diepe onheilspellende klokslag aan het begin van elke zin
      if (i % tune.length === 0) bell(55, next - c.currentTime, 0.28, 4);
      if (i % tune.length === 16 && Math.random() < 0.6) bell(73.4, next - c.currentTime, 0.2, 3.2);
      i++;
      next += step;
    }
  }, 250);

  spooky = {
    stop: () => {
      clearInterval(timer);
      const t = c.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 1.5);
      window.setTimeout(() => {
        oscs.forEach((o) => { try { o.stop(); } catch { /* al gestopt */ } });
        try { lfo.stop(); } catch { /* al gestopt */ }
        bus.disconnect();
      }, 1700);
      spooky = null;
    },
  };
}

export function startSpooky(): void {
  deferStart('spooky', startSpookyNow);
}

export function stopSpooky(): void {
  cancelDeferred('spooky');
  spooky?.stop();
}

// ---- Politiesirene op de achtergrond (Gezocht-pagina): zacht "ta-too ta-too" onder de gewone muziek ----
let siren: { stop: () => void; level: (f: number) => void } | null = null;

function startSirenNow(): void {
  if (!ctx || siren) return;
  const c = ctx;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.linearRampToValueAtTime(0.5, c.currentTime + 1.2); // zacht inzetten
  bus.connect(out());
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800;
  lp.connect(bus);
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  const vol = c.createGain();
  vol.gain.value = 0.045;
  osc.connect(vol);
  vol.connect(lp);
  osc.frequency.setValueAtTime(660, c.currentTime);
  osc.start();
  // tweetonige sirene: afwisselend hoog en laag (440/587 Hz-achtige "ta-too"), ruim vooruit ingepland
  const HI = 960;
  const LO = 720;
  const STEP = 0.62;
  let next = c.currentTime;
  let hi = true;
  const plan = () => {
    while (next - c.currentTime < 2) {
      osc.frequency.setTargetAtTime(hi ? HI : LO, next, 0.025);
      hi = !hi;
      next += STEP;
    }
  };
  plan();
  const timer = window.setInterval(plan, 500);
  siren = {
    /** Sirene zachter/harder (1 = normaal, 0.2 = 80% zachter), met een vloeiende fade. */
    level: (f: number) => {
      const t = c.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0.5 * f, t + 1);
    },
    stop: () => {
      clearInterval(timer);
      const t = c.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0.0001, t + 0.6);
      osc.stop(t + 0.7);
      siren = null;
    },
  };
}

export function startSiren(): void {
  deferStart('siren', startSirenNow);
}

export function setSirenLevel(f: number): void {
  siren?.level(f);
}

export function stopSiren(): void {
  cancelDeferred('siren');
  siren?.stop();
}

export function stopParty(): void {
  if (!partyBus || !ctx) return;
  const bus = partyBus;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(bus.gain.value, t);
  bus.gain.linearRampToValueAtTime(0, t + 0.25);
  partyBus = null;
}

export const sfx = {
  /** Attentie-pling: er is iets op het scherm veranderd (bijv. de antwoorden verschijnen). */
  pling() {
    tone(1319, 0, 0.45, 'sine', 0.22);
    tone(1760, 0.13, 0.55, 'sine', 0.2);
    tone(2637, 0.13, 0.4, 'triangle', 0.06);
  },
  /** Geluidje bij een nieuw bod: hoe hoger het bod, hoe hoger de toon. */
  bid(ratio = 0.7) {
    const base = 520 + Math.min(1.3, Math.max(0.3, ratio)) * 520;
    tone(base, 0, 0.07, 'square', 0.05);
    tone(base * 1.5, 0.07, 0.22, 'triangle', 0.13);
  },
  /** Juichend publiek: aanzwellend geroezemoes, applaus en fluitjes. */
  cheer() {
    // menigte: aanhoudend gejuich + applaus + joelende stemmen, ~6 seconden, duidelijk hoorbaar
    sustained(0, 6, 700, 0.6, 0.55);
    sustained(0, 6, 1500, 0.8, 0.4);
    sustained(0.1, 5.8, 3000, 1.2, 0.18);
    // applaus: veel losse klappen
    for (let i = 0; i < 260; i++) {
      const at = 0.3 + Math.random() * 5;
      noise(at, 0.05, 1800 + Math.random() * 2500, 1.2, 0.35, 'bandpass', 0.003);
    }
    // joelende stemmen: stijgende "woohoo"-glijders
    for (let i = 0; i < 16; i++) {
      window.setTimeout(() => {
        const f = 380 + Math.random() * 380;
        slide(f, f * (1.6 + Math.random() * 0.6), 0.55, 'sawtooth', 0.07);
        slide(f * 2, f * 3.2, 0.55, 'sine', 0.06);
      }, 80 + i * 330 + Math.random() * 200);
    }
  },
  /** Vuurwerkknal met nasist. */
  boom() {
    noise(0, 0.7, 220, 0.5, 0.32, 'lowpass', 0.01);
    tone(70, 0, 0.45, 'sine', 0.28);
    for (let i = 0; i < 6; i++) noise(0.18 + i * 0.07, 0.05, 4200, 1, 0.08);
  },
  /** Kort, stoer intro-deuntje bij het lint-scherm. */
  jingle() {
    tone(523, 0, 0.18, 'triangle', 0.16);
    tone(659, 0.14, 0.18, 'triangle', 0.16);
    tone(784, 0.28, 0.18, 'triangle', 0.16);
    tone(1047, 0.42, 0.45, 'triangle', 0.18);
    [523, 659, 784].forEach((f) => tone(f, 0.75, 1.3, 'sine', 0.11));
    tone(1319, 0.75, 0.9, 'triangle', 0.07);
    tone(131, 0.75, 0.9, 'sine', 0.2);
    tone(2093, 0.8, 0.3, 'square', 0.03);
  },
  /** Eén hartslag (lub-dub): wordt exact op elke secondewissel van de countdown afgespeeld. */
  heartbeat(gap = 0.2) {
    thump(0);
    thump(gap);
  },
  snip() {
    tone(2600, 0, 0.05, 'square', 0.07);
    tone(1900, 0.06, 0.06, 'square', 0.07);
  },
  tick(n: number) {
    tone(n <= 3 ? 1320 : 880, 0, 0.18, 'square', 0.1);
  },
  kaching() {
    tone(1318, 0, 0.12, 'square', 0.07);
    tone(1760, 0.09, 0.6, 'triangle', 0.18);
    tone(2637, 0.09, 0.45, 'sine', 0.1);
  },
  pop() {
    slide(300, 900, 0.12, 'triangle', 0.15);
  },
  ding() {
    tone(1568, 0, 0.5, 'sine', 0.18);
    tone(2093, 0.05, 0.5, 'sine', 0.1);
  },
  boing() {
    slide(180, 520, 0.35, 'sine', 0.2);
  },
  whoosh() {
    slide(900, 120, 0.4, 'sawtooth', 0.05);
  },
  down() {
    slide(900, 150, 0.45, 'square', 0.07);
  },
  wrong() {
    tone(220, 0, 0.25, 'sawtooth', 0.1);
    tone(165, 0.2, 0.3, 'sawtooth', 0.1);
  },
  fanfare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.16));
  },
};

// Dev: bij een hot-reload van deze module moet de oude audio helemaal stoppen, anders speelt de oude loop naast de nieuwe.
const hot = (import.meta as unknown as { hot?: { dispose: (cb: () => void) => void } }).hot;
if (hot) {
  hot.dispose(() => {
    if (loopState) clearInterval(loopState.timer);
    loopState = null;
    void ctx?.close();
  });
}
