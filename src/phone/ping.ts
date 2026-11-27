// Korte aandachtstrekker op de telefoon als er van de client een actie wordt verwacht.
let ctx: AudioContext | null = null;

export function unlockPing(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    void ctx.resume();
  } catch {
    /* negeren */
  }
}

export function ping(): void {
  try {
    navigator.vibrate?.([60, 40, 60]);
    if (!ctx) return;
    const c = ctx;
    const t = c.currentTime;
    const g = c.createGain();
    g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    [880, 1175, 1568].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t + i * 0.1);
      o.connect(g);
      o.start(t + i * 0.1);
      o.stop(t + i * 0.1 + 0.18);
    });
  } catch {
    /* negeren */
  }
}
