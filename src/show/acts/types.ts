import type { Player } from '../../net';
import type { Act } from '../plan';

export interface ActProps<K extends Act['kind']> {
  act: Extract<Act, { kind: K }>;
  /** Alleen spelers die “klaar voor de strijd” zijn. */
  players: Player[];
  onDone: () => void;
  addPoints: (name: string, pts: number) => void;
  /** Stiekem bijhouden hoeveel goede antwoorden iemand geeft (voor de slotpagina). */
  addCorrect: (name: string, n?: number) => void;
}
