export const SLOGANS: string[] = [
  'Welkom in Willems Waanzinnige Warenhuis!',
  'Wie Wil, Wint. Willem Weet Waarde!',
  'Wekelijkse Wereldprijzen, Wauw!',
  'Wat Willem Weigert, Wil Niemand!',
  'Wissel, Win, Wegwezen!',
  'Willems Woeste Weekdeals!',
  'Wow, Wat Een Waanzinnige Winst!',
  'Waarde Winkelaar, Wat Wenst U?',
  'Wie Wacht, Wint Weinig!',
  'Wereldklasse Waar, Willem Waarborgt!',
];

export type IconKind = 'stoel' | 'stuur' | 'pedalen' | 'cockpit' | 'pook' | 'monitor' | 'wiel' | 'stand';

export interface Item {
  id: string;
  naam: string;
  icon: IconKind;
  /** Emoji voor op de telefoon. */
  emoji: string;
  /** Vraagprijs op Marktplaats. */
  vraag: number;
  /** Wat Willem er zelf voor betaald heeft. Verkopen onder dit bedrag = verlies. */
  inkoop: number;
  /** Wat de bieders er gemiddeld voor over hebben (hun budget schommelt hier omheen). */
  waarde: number;
  verkocht: string;
  /** Korte omschrijving voor in het verkoop-dialoog. */
  omschrijving: string;
  /** Foto in public/photos (bv. 'stoel.jpg'); ontbreekt het bestand dan wordt het icoon getoond. */
  foto?: string;
}

export const ITEMS: Item[] = [
  { id: 'stoel', naam: 'Wervelende Sim-Stoel', icon: 'stoel', emoji: '💺', vraag: 280, inkoop: 180, waarde: 250, verkocht: 'Een Waanzinnige Stoelendans! Weer een Wouter blij!', foto: 'stoel.jpg',
    omschrijving: 'Een comfortabele racestoel waar je uren in kunt zitten zonder dat je rug klaagt. Net zo goed als nieuw!' },
  { id: 'stuur', naam: 'Wereldklasse Direct-Drive Stuur', icon: 'stuur', emoji: '🛞', vraag: 450, inkoop: 290, waarde: 400, verkocht: 'Wauw, Wat een Wielen-Winst!', foto: 'stuur.jpg',
    omschrijving: 'Voel elke kerb en elke slip in je handen. Een direct-drive stuur voor serieuze simracers.' },
  { id: 'pedalen', naam: 'Woeste Pedalenset', icon: 'pedalen', emoji: '🦶', vraag: 120, inkoop: 75, waarde: 105, verkocht: 'Pedaal-Perfectie! Wesley Wordt Wereldkampioen!', foto: 'pedalen.jpg',
    omschrijving: 'Gas, rem en koppeling met echt remgevoel. Trap hem maar lekker door!' },
];
