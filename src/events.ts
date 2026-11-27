export interface GameEvent {
  id: string;
  kind: 'bad' | 'good';
  emoji: string;
  titel: string;
  tekst: string;
  min: number;
  max: number;
}

export const EVENTS: GameEvent[] = [
  { id: 'oplichter', kind: 'bad', emoji: '🦹', titel: 'Oplichter!', tekst: 'Wim de Wolf betaalde met een nep-betaalverzoek en liep er met je geld vandoor…', min: 25, max: 60 },
  { id: 'scam', kind: 'bad', emoji: '🎣', titel: 'Gescamd!', tekst: 'Een phishing-mailtje van "Marktplaatz Support" heeft je rekening geplunderd.', min: 20, max: 45 },
  { id: 'transport', kind: 'bad', emoji: '📦', titel: 'Transportschade!', tekst: 'De koerier gebruikte je pakket als voetbal. Schadevergoeding betaald.', min: 15, max: 35 },
  { id: 'portemonnee', kind: 'bad', emoji: '🕳️', titel: 'Portemonnee kwijt!', tekst: 'Je jaszak bleek een gat te hebben. Wat een Waardeloze Woensdag.', min: 15, max: 30 },
  { id: 'fan', kind: 'good', emoji: '🏁', titel: 'F1-fan in de winkel!', tekst: 'Een Verstappen-fan koopt nog snel wat accessoires.', min: 20, max: 50 },
  { id: 'geluk', kind: 'good', emoji: '🍀', titel: 'Geluksdag!', tekst: 'Wouter betaalt extra voor snelle ophaling. Wat een Weldaad!', min: 15, max: 40 },
  { id: 'fooi', kind: 'good', emoji: '💶', titel: 'Fooi!', tekst: 'Een tevreden klant laat een fooi achter in Willems potje.', min: 10, max: 30 },
];

export interface RolledEvent {
  ev: GameEvent;
  /** Positief bij winst, negatief bij verlies. */
  delta: number;
}

export function rollEvent(): RolledEvent {
  const bad = Math.random() < 0.6;
  const pool = EVENTS.filter((e) => (bad ? e.kind === 'bad' : e.kind === 'good'));
  const ev = pool[Math.floor(Math.random() * pool.length)];
  const amount = ev.min + Math.floor(Math.random() * (ev.max - ev.min + 1));
  return { ev, delta: ev.kind === 'bad' ? -amount : amount };
}
