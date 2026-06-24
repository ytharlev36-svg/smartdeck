export interface Card {
  suit: string;
  value: string;
}

export interface Player {
  id: string;
  name: string;
  deck: Card[];
  wonPile: Card[];
}

export interface RoundResult {
  type: 'normal' | 'war';
  player1Card: Card;
  player2Card: Card;
  winner: string | null;
  cardsWon: Card[];
  warDetails?: WarRoundDetail[];
}

export interface WarRoundDetail {
  faceDownCards: { player1: Card[]; player2: Card[] };
  faceUpCard: { player1: Card | null; player2: Card | null };
}

export interface FlipState {
  player1Flipped: boolean;
  player2Flipped: boolean;
  player1Card: Card | null;
  player2Card: Card | null;
}

export interface WarPlayerState {
  faceDownCards: Card[];
  faceUpCard: Card | null;
  clicksRemaining: number;
}

export interface WarRoundSnapshot {
  player1FaceDown: Card[];
  player1FaceUp: Card | null;
  player2FaceDown: Card[];
  player2FaceUp: Card | null;
}

export interface WarPhase {
  active: boolean;
  pot: Card[];
  originalCard1: Card | null;
  originalCard2: Card | null;
  player1: WarPlayerState;
  player2: WarPlayerState;
  depth: number;
  history: WarRoundSnapshot[];
}

export interface GameState {
  player1: Player;
  player2: Player;
  currentRound: number;
  lastResult: RoundResult | null;
  isGameOver: boolean;
  winner: string | null;
  pile: Card[];
  flipState: FlipState;
  warPhase: WarPhase;
  revealedCard1: Card | null;
  revealedCard2: Card | null;
}
