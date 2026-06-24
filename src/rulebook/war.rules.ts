import { GameRules } from './types';

export const WAR_RULES: GameRules = {
  id: 'war',
  nameKey: 'games.war.name',
  players: { min: 2, max: 2 },
  deck: {
    size: 52,
    suits: ['hearts', 'diamonds', 'clubs', 'spades'],
    suitsAffectValue: false,
    valueOrder: ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'],
  },
  deal: {
    perPlayer: 26,
    faceDown: true,
  },
  round: {
    playTopCard: true,
    winnerTakesAll: true,
    addToBottom: true,
  },
  war: {
    faceDownCount: 3,
    useAllIfInsufficient: true,
    loseIfEmpty: true,
    recursive: true,
  },
  victory: {
    condition: 'opponent_out_of_cards',
    roundLimit: null,
  },
};
