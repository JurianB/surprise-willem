export interface HistPoint {
  /** Seconden sinds het begin van de veiling. */
  t: number;
  amount: number;
  /** Bod kwam van een telefoon (iemand uit de woonkamer). */
  phone: boolean;
}
