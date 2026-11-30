// De draaiboek-van-de-avond. Pas hier teksten, volgorde en tijden aan; de rest van de show volgt vanzelf.
// Volgt de 20 schermen uit het gedicht van Sinterklaas (ICT-piet). Gedichtschermen (kind 'poem') zijn alleen een leesmoment.

export interface Piet {
  naam: string;
  /** Kleur van de jas, zodat je de Pieten uit elkaar kunt houden. */
  kleur: string;
  accessoire: 'pet' | 'helm' | 'bril' | 'geen';
}

export const PIETEN = {
  belasting: { naam: 'Belastingpiet', kleur: '#1d5fa8', accessoire: 'geen' },
  boekhoud: { naam: 'Boekhoudpiet', kleur: '#7a3b9d', accessoire: 'bril' },
  politie: { naam: 'Politiepiet', kleur: '#1c2b5a', accessoire: 'pet' },
  henk: { naam: 'Henk Jansen', kleur: '#b5532a', accessoire: 'geen' },
  ict: { naam: 'ICT-piet', kleur: '#1f8a5b', accessoire: 'bril' },
} satisfies Record<string, Piet>;

export type ArtKind = 'poster' | 'music' | 'market' | 'kermis' | 'sander' | 'ghost' | 'spiders' | 'house' | 'socks' | 'notebook' | 'party';

/** Hoe de show naar de volgende pagina gaat. */
export interface Flow {
  /** Na het voorlezen-scherm: handmatig (spatie) of automatisch na een aantal seconden. */
  cue: 'hand' | 'auto';
  cueSeconds: number;
  /** Na het resultaat van een onderdeel: meteen automatisch door, of wachten op "Verder". */
  result: 'auto' | 'hand';
  /** Na het cadeau-moment. */
  gift: 'hand' | 'auto';
  giftSeconds: number;
}
export const DEFAULT_FLOW: Flow = { cue: 'hand', cueSeconds: 20, result: 'auto', gift: 'hand', giftSeconds: 10 };

interface Base {
  /** Gedichtscherm: eigen kop en hint (anders: "Lees gedicht N voor" / "Klik daarna op Verder"). */
  heading?: string;
  hint?: string;
  /** Geen voorleesscherm vooraf: dit onderdeel volgt direct op het vorige (of is zelf het scherm). */
  skipCue?: boolean;
  /** Eigen doorloop-instellingen voor deze pagina (anders de globale). */
  flow?: Partial<Flow>;
  id: string;
  /** Pagina/onderdeel-nummer zoals in jouw gedicht. */
  nr: number;
  title: string;
  emoji: string;
  /** Hoe lang het onderdeel zelf duurt (zonder voorlezen en cadeau). */
  seconds: number;
  /** Vraagpagina's: seconden voordat de antwoorden in beeld komen (standaard 7). */
  optDelay?: number;
  piet: Piet;
  /** Wat de Piet zegt als het onderdeel start. */
  line: string;
  /** Eerste regel van het gedichtstuk op papier: zo weet de voorlezer waar hij moet beginnen. */
  cue: string;
  gift?: { naam: string; emoji: string; /** Eigen tekst op het cadeau-scherm (anders: "Wie heeft <naam>?") */ text?: string; /** Kleinere regel eronder */ sub?: string };
  art: ArtKind;
}

export type Act = Base &
  (
    | { kind: 'poem' }
    | { kind: 'bouwquiz'; subtitle: string; audio?: string; /** Tekstpagina: regels i.p.v. titel, en vanzelf door na dit aantal seconden */ lines?: string[]; autoSeconds?: number }
    | { kind: 'qr'; who: string; step1: string; step2: string; step3: string; scan: string; button: string }
    | { kind: 'wanted'; intro: string; question: string; maxLines: number; reveal: string }
    | { kind: 'song'; query: string; audio?: string; title: string; artist: string; titleOptions: string[]; titleCorrect: number; artistOptions: string[]; artistCorrect: number }
    | { kind: 'anim'; variant: 'ghost' | 'socks'; caption: string }
    | { kind: 'vote'; question: string; options: string[]; reveal: string; poster?: boolean; studio?: boolean }
    | { kind: 'quiz'; intro?: string; poster?: boolean; question: string; options: string[]; correct: number; explain: string; audio?: string; studio?: boolean }
    | { kind: 'tap'; mode: 'versus' | 'coop'; teams: string[]; handicap?: number[]; goal?: number; prompt: string; song?: string; audio?: string }
    | { kind: 'squash'; prompt: string; maxSpiders: number }
    | { kind: 'text'; prompt: string; maxLines: number; examples?: string[]; /** 'blok': optionele tips op een notitieblok met avatars; zonder punten en vanzelf door na de tijd */ variant?: 'blok' }
    | { kind: 'handel'; pitchSeconds?: number; intro?: string[] }
    | { kind: 'finale' }
    | { kind: 'winners' }
  );

export const PLAN: Act[] = [
  {
    id: 'intro', nr: 1, title: 'Woonkamer: scan en speel mee!', emoji: '📱', seconds: 0, piet: PIETEN.ict, skipCue: true,
    line: 'Iedereen in de woonkamer: pak je telefoon en scan de QR-code om mee te spelen!',
    cue: '(Landing page: de QR-code staat meteen op het scherm)', art: 'party', kind: 'qr',
    who: '🛋️ Iedereen in de woonkamer doet mee!', step1: 'Pak je telefoon en scan de QR-code', step2: 'Vul je naam in (selfie mag, hoeft niet)', step3: 'Doe mee met alle opdrachten en win cadeaus 🎁',
    scan: '👇 Scan mij!', button: '✔ Iedereen doet mee, lees voor!',
  },
  {
    id: 'intro-gedicht', nr: 2, title: 'Beste Willem…', emoji: '📜', seconds: 0, piet: PIETEN.ict,
    line: 'De Sint zat met zijn handen in het haar…',
    cue: 'Beste Willem, De Sint zat met zijn handen in het haar,', art: 'party', kind: 'poem',
  },
  {
    id: 'wanted', nr: 2, title: 'Gezocht in heel Nederland!', emoji: '🕵️', seconds: 25, piet: PIETEN.belasting, skipCue: true,
    line: 'Willem wordt gezocht! Maar waarvoor? Kies op je telefoon!',
    cue: '(Geen gedicht: de vraag staat meteen op het scherm)', art: 'poster', kind: 'vote', poster: true,
    question: 'Waarom wordt Willem gezocht?',
    options: ['🔧 Hij heeft Nina’s schuurmachine ingepikt', '💰 Onverklaarbare inkomsten uit een illegale handel op Marktplaats', '🕷️ Hij is op de vlucht voor de spinnen uit de kruipruimte', '👖 Hij liet zijn broek zakken op de kermis'],
    reveal: '',
  },
  {
    id: 'wanted-gedicht', nr: 3, title: 'Onverklaarbare inkomsten', emoji: '📜', seconds: 0, piet: PIETEN.belasting,
    line: 'Ik, Belastingpiet, zag het meteen!',
    cue: 'Belastingpiet zag bij Willem verschillende inkomsten, allemaal onverklaarbaar,', art: 'poster', kind: 'poem',
  },
  {
    id: 'handel-gedicht', nr: 4, title: 'Handelstechnieken', emoji: '📜', seconds: 0, piet: PIETEN.boekhoud,
    line: 'Tijd voor Willems Warenhuis!',
    cue: 'Willem, laat nu je handelstechnieken maar eens zien,', art: 'market', kind: 'poem',
  },
  {
    id: 'handel', nr: 5, title: 'Willems Warenhuis: geld verdienen', emoji: '🛒', seconds: 360, piet: PIETEN.boekhoud, skipCue: true,
    gift: { naam: 'cadeau 1', emoji: '🎁', text: 'Open cadeau 1', sub: 'We hebben gehoord dat jouw verkooppraatjes nog wat te wensen over laat,\nDit cadeau zorgt ervoor dat je nog makkelijker praat...' },
    line: 'Verdien geld voor de Rubensstraat! Praat de kamer om, daarna wordt er geboden!',
    cue: '(Uitlegscherm: staat meteen op het scherm)', art: 'market', kind: 'handel', pitchSeconds: 30,
    intro: [
      'Willem klikt een item aan uit de voorraad',
      'Willem houdt een verkooppraatje',
      'Iedereen stemt of dit een goed verkooppraatje was',
      'Resultaten: was het een goed verkooppraatje?',
      'Bieden maar!',
    ],
  },
  {
    id: 'schuur-gedicht', nr: 5, title: 'Willems schuurmachine', emoji: '📜', seconds: 0, piet: PIETEN.ict,
    line: 'Een schuurmachine met een verhaal…',
    cue: 'Naast deze beruchte zaken kwam mij nog iets tegemoet waaien,', art: 'sander', kind: 'poem',
  },
  {
    id: 'schuur', nr: 6, title: 'Schuren maar!', emoji: '🛠️', seconds: 25, piet: PIETEN.ict, skipCue: true,
    line: 'Wie schuurt het hardst: Team Willem of Team Nina? (Willems schuurmachine is wel zwaar…)',
    cue: '(Muziek: Bizzey – Schuren)', art: 'sander', kind: 'tap', mode: 'versus', teams: ['Team Willem', 'Team Nina'], handicap: [0.8, 1],
    prompt: 'Schuur het hele plankje glad: wrijf over elk stukje hout!', song: 'Bizzey Schuren', audio: './audio/schuren.mp3',
  },
  {
    id: 'liedje', nr: 7, title: 'Welk liedje is dit?', emoji: '🎶', seconds: 30, piet: PIETEN.henk, skipCue: true,
    line: 'Kermis, vorig jaar. Welk liedje klonk er toen de broeken…? Raad titel én artiest!',
    cue: '(Het liedje speelt vanzelf)', art: 'music', kind: 'song',
    // @ts-expect-error `title` bestaat ook in Base; hier bedoeld als liedtitel (bestaand gedrag)
    query: 'In de blote kont Mooi Wark', audio: './audio/kermis-refrein.mp3', title: 'In de blote kont', artist: 'Mooi Wark',
    titleOptions: ['In de blote kont', 'Zie ginds komt de stoomboot', 'Hoera, een zesje!', 'Lang zal hij leven'], titleCorrect: 0,
    artistOptions: ['Mooi Wark', 'Normaal', 'Snollebollekes', 'Jan Smit'], artistCorrect: 0,
  },
  {
    id: 'liedje-gedicht', nr: 8, title: 'Het kermis-liedje', emoji: '🎪', seconds: 0, piet: PIETEN.politie,
    line: 'DJ-piet draaide het, Willem deed de rest.',
    cue: 'Dit liedje komt Willem vast heel bekend voor,', gift: { naam: 'cadeau 2', emoji: '🎁', text: 'Open cadeau 2' }, art: 'kermis', kind: 'poem',
  },
  {
    id: 'spook', nr: 9, title: 'De spooktocht', emoji: '👻', seconds: 0, piet: PIETEN.politie, skipCue: true,
    line: 'Doetinchem, de spooktocht… een hart dat bijna stilstond!',
    cue: 'Tijdens de spooktocht in Doetinchem heb je ook nog bijna een hart stil laten staan,',
    art: 'ghost', kind: 'anim', variant: 'ghost', caption: 'Spooktocht Doetinchem', heading: 'Lees gedicht 4 voor',
    gift: { naam: 'cadeau 3', emoji: '🎁', text: 'Open cadeau 3' },
  },
  {
    id: 'kruipruimte', nr: 10, title: 'Wie ging de kruipruimte in?', emoji: '🕷️', seconds: 25, piet: PIETEN.ict, skipCue: true,
    line: 'In de kruipruimte… Wie durfde? Stem op je telefoon!',
    cue: '(Geen gedicht: de vraag staat meteen op het scherm)', art: 'spiders', kind: 'quiz',
    intro: 'Voor de verbouwing van het huis moesten er buizen worden weggehaald in de kruipruimte…',
    question: 'Wie ging de kruipruimte in?', options: ['Willem', 'Nina', 'Maarten', 'Miranda'], correct: 1,
    explain: 'Nina! Want Willem is bang voor spinnen 🕷️',
  },
  {
    id: 'kruipruimte-gedicht', nr: 11, title: 'Spoedeisende hulp', emoji: '🚑', seconds: 0, piet: PIETEN.ict,
    line: 'Zenuwen van staal… behalve bij spinnen.',
    cue: 'Willem, op de spoedeisende hulp ga jij alle uitdagingen tegemoet,', art: 'spiders', kind: 'poem', gift: { naam: 'cadeau 4', emoji: '🎁', text: 'Open cadeau 4' },
  },
  {
    id: 'gedicht-6', nr: 12, title: 'Gedicht 6', emoji: '📜', seconds: 0, piet: PIETEN.ict,
    line: 'Nog een gedicht voor Willem!',
    cue: 'Nog een gedicht voor Willem,', art: 'house', kind: 'poem',
  },
  {
    id: 'bouwquiz', nr: 12, title: 'De Bouwwoordenschatquiz', emoji: '🏗️', seconds: 0, piet: PIETEN.boekhoud, skipCue: true,
    line: 'Kunnen wij het fixen? Ja wij kunnen het!',
    cue: '(Geen gedicht: de studio staat meteen aan)', art: 'house', kind: 'bouwquiz',
    subtitle: 'Spreken jullie ook Willems bouwtaal?',
  },
  {
    id: 'bouwturk-gedicht', nr: 12, title: 'Verbouwen: veel zelf doen', emoji: '🧱', seconds: 0, piet: PIETEN.boekhoud,
    line: 'Vloerverwarming, helemaal zelf gelegd!',
    cue: 'Bij het verbouwen van een woning kun je ook veel kosten voorkomen,', art: 'house', kind: 'poem',
  },
  {
    id: 'bouwturk', nr: 13, title: 'Wat is een bouwturk?', emoji: '🧱', seconds: 25, piet: PIETEN.boekhoud, skipCue: true,
    line: 'Spreekt u de bouwtaal? Stem op je telefoon!',
    cue: '(Geen gedicht: de vraag staat meteen op het scherm)', art: 'house', kind: 'vote', studio: true,
    question: 'Wat is een bouwturk?', options: ['Iemand die zelf zijn huis verbouwt', 'Een bouwvakker die alles aanpakt', 'Een soort bouwkraan', 'Een stoere tegelzetter'],
    reveal: '',
  },
  {
    id: 'muurvarken-intro', nr: 14, title: 'Het muurvarken', emoji: '🐷', seconds: 0, piet: PIETEN.boekhoud, skipCue: true,
    line: 'Een muurvarken?', cue: '(Geen gedicht: de studio-tekst staat meteen op het scherm)', art: 'house', kind: 'bouwquiz',
    subtitle: '', lines: ['Ook een ‘muurvarken’ was mij nog niet bekend voorgekomen,', 'Ook dit is niet het werk van mijn dromen.'], autoSeconds: 15,
  },
  {
    id: 'muurvarken-gedicht', nr: 14, title: 'Het muurvarken', emoji: '🐷', seconds: 0, piet: PIETEN.boekhoud,
    line: 'Een muurvarken? Nooit van gehoord.',
    cue: 'Ook een ‘muurvarken’ was mij nog niet bekend voorgekomen,', art: 'house', kind: 'poem',
  },
  {
    id: 'muurvarken', nr: 15, title: 'Wat is een muurvarken?', emoji: '🐷', seconds: 25, piet: PIETEN.boekhoud, skipCue: true,
    line: 'Wat is een muurvarken? Stem op je telefoon!',
    cue: '(Geen gedicht: de vraag staat meteen op het scherm)', art: 'house', kind: 'quiz', studio: true,
    question: 'Wat is een muurvarken?', options: ['Een pool die muren stuct', 'Een spaarvarken voor in de muur', 'Een soort bouwkraan', 'Een loopjongen'], correct: 0,
    explain: 'Een muurvarken heet ook wel een ‘stucpool’ 🧱',
  },
  {
    id: 'muurvarken-antwoord', nr: 16, title: 'Het antwoord: stucpool', emoji: '📜', seconds: 0, piet: PIETEN.boekhoud,
    line: 'Een stucpool dus!',
    cue: 'Een muurvarken heet ook wel een ‘stucpool’ blijkt,', art: 'house', kind: 'poem',
    gift: { naam: 'cadeau 5', emoji: '🎁', text: 'Open cadeau 5' },
  },
  {
    id: 'notitieblok', nr: 17, title: 'Het notitieblok', emoji: '📓', seconds: 30, piet: PIETEN.ict, skipCue: true,
    line: 'Wat mag Willem niet (meer) vergeten? Stuur het in!',
    cue: '(Geen gedicht: het notitieblok staat meteen op het scherm)', art: 'notebook', kind: 'text', variant: 'blok',
    prompt: 'Wat mag Willem niet (meer) vergeten?', maxLines: 2,
  },
  {
    id: 'sokken', nr: 17, title: 'Happy Socks in het ziekenhuis', emoji: '🧦', seconds: 0, piet: PIETEN.ict, skipCue: true,
    line: 'Welke sokken draagt Willem straks op de SEH?',
    cue: 'Jij vroeg sokken die je in het ziekenhuis kan dragen,', gift: { naam: 'de sokken', emoji: '🧦' },
    art: 'socks', kind: 'anim', variant: 'socks', caption: 'Happy Socks in het ziekenhuis',
  },
  {
    id: 'strafregels', nr: 18, title: 'Strafregels voor Willem', emoji: '📓', seconds: 90, piet: PIETEN.politie,
    line: 'Een notitieblok vol belangrijke regels. Stuur jouw idee naar het scherm!',
    cue: 'Jij vroeg een notitieblok om je gedachten niet te verliezen,', gift: { naam: 'het notitieblok', emoji: '📓' },
    art: 'notebook', kind: 'text', prompt: 'Schrijf een strafregel voor Willem!', maxLines: 2,
    examples: [
      'Als ik en Maarten iets fout hebben gedaan geef ik Nina niet de schuld, het foutje wordt publiekelijk onthuld.',
      'De jas van Miranda is lichtgroen van kleur, ik controleer dit met de lamp naast de deur.',
      'Ik laat mijn broek aan tijdens de kermis in de tent, zodat ik er niet uit word gezet door een hele grote vent.',
      'Alles wat van Willem is, is ook van Nina.',
      'Ik ben in te huren voor het aanleggen van vloerverwarming, het uurtarief is voor mij geen ding.',
      'De tegels die moeilijk van de muur af komen haal ik van de muur, ik belast niet mijn schoonouders, ouders, Nina of een buur.',
      'Alles wat van Nina is, is van Nina.',
      'Patiënten op de spoedeisende hulp hebben geluk met mij, ik maak ze erg blij!',
    ],
  },
  {
    id: 'finale', nr: 19, title: 'Tot volgend jaar!', emoji: '🎉', seconds: 40, piet: PIETEN.ict,
    line: 'Het is nu klaar! Geniet van de avond en je cadeautjes!',
    cue: 'Willem, ik hou je niet meer voor de gek, het is nu klaar,', art: 'party', kind: 'finale',
  },  {
    id: 'slot', nr: 20, title: 'De beste meespeler', emoji: '🏆', seconds: 0, piet: PIETEN.ict, skipCue: true,
    line: 'En de winnaar is…', cue: '(Slotpagina: de uitslag staat meteen op het scherm)', art: 'party', kind: 'winners',
  },

];

/** Bouwbudget (winst uit de veilingen) waarbij de Rubensstraat klaar is. */
export const BUDGET_GOAL = 400;
