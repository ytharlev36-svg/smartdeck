export interface GameRules {
  id: string;
  nameKey: string;
  players: { min: number; max: number };
  deck: {
    size: number;
    suits: string[];
    suitsAffectValue: boolean;
    valueOrder: string[];
  };
  deal: { perPlayer: number; faceDown: boolean };
  round: {
    playTopCard: boolean;
    winnerTakesAll: boolean;
    addToBottom: boolean;
  };
  war: {
    faceDownCount: number;
    useAllIfInsufficient: boolean;
    loseIfEmpty: boolean;
    recursive: boolean;
  };
  victory: {
    condition: string;
    roundLimit: number | null;
  };
}
