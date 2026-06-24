import { Card, FlipState, GameState, Player, WarPhase, WarPlayerState, WarRoundSnapshot } from './types';
import { createDeck, shuffle, deal, getCardValue } from './deck';
import { WAR_RULES } from '../rulebook';

const EMPTY_FLIP: FlipState = {
  player1Flipped: false,
  player2Flipped: false,
  player1Card: null,
  player2Card: null,
};

const EMPTY_WAR_PLAYER: WarPlayerState = {
  faceDownCards: [],
  faceUpCard: null,
  clicksRemaining: 0,
};

const EMPTY_WAR: WarPhase = {
  active: false,
  pot: [],
  originalCard1: null,
  originalCard2: null,
  player1: { ...EMPTY_WAR_PLAYER },
  player2: { ...EMPTY_WAR_PLAYER },
  depth: 0,
  history: [],
};

export function createGame(player1Name: string, player2Name: string): GameState {
  const deck = shuffle(createDeck());
  const [deck1, deck2] = deal(deck);

  return {
    player1: { id: 'player1', name: player1Name, deck: deck1, wonPile: [] },
    player2: { id: 'player2', name: player2Name, deck: deck2, wonPile: [] },
    currentRound: 0,
    lastResult: null,
    isGameOver: false,
    winner: null,
    pile: [],
    flipState: { ...EMPTY_FLIP },
    warPhase: { ...EMPTY_WAR, player1: { ...EMPTY_WAR_PLAYER }, player2: { ...EMPTY_WAR_PLAYER } },
    revealedCard1: null,
    revealedCard2: null,
  };
}

function recycleWonPile(player: Player): void {
  if (player.deck.length === 0 && player.wonPile.length > 0) {
    const recycled = shuffle(player.wonPile);
    player.deck.push(...recycled);
    player.wonPile = [];
  }
}

function playerTotalCards(player: Player): number {
  return player.deck.length + player.wonPile.length;
}

function isPlayerOut(player: Player): boolean {
  return player.deck.length === 0 && player.wonPile.length === 0;
}

function deepCopyState(state: GameState): GameState {
  return {
    ...state,
    player1: { ...state.player1, deck: [...state.player1.deck], wonPile: [...state.player1.wonPile] },
    player2: { ...state.player2, deck: [...state.player2.deck], wonPile: [...state.player2.wonPile] },
    flipState: { ...state.flipState },
    warPhase: {
      ...state.warPhase,
      pot: [...state.warPhase.pot],
      player1: { ...state.warPhase.player1, faceDownCards: [...state.warPhase.player1.faceDownCards] },
      player2: { ...state.warPhase.player2, faceDownCards: [...state.warPhase.player2.faceDownCards] },
      history: state.warPhase.history.map(h => ({ ...h, player1FaceDown: [...h.player1FaceDown], player2FaceDown: [...h.player2FaceDown] })),
    },
  };
}

function checkGameOver(state: GameState): void {
  if (isPlayerOut(state.player1)) {
    state.isGameOver = true;
    state.winner = state.player2.id;
  } else if (isPlayerOut(state.player2)) {
    state.isGameOver = true;
    state.winner = state.player1.id;
  }
}

export function flipCardForPlayer(state: GameState, playerId: string): GameState {
  if (state.isGameOver) return state;

  if (state.warPhase.active) {
    return warFlip(state, playerId);
  }

  const isP1 = playerId === 'player1';
  const alreadyFlipped = isP1 ? state.flipState.player1Flipped : state.flipState.player2Flipped;
  if (alreadyFlipped) return state;

  const next = deepCopyState(state);

  // Clear previous round's revealed cards when a new flip starts
  if (!next.flipState.player1Flipped && !next.flipState.player2Flipped) {
    next.revealedCard1 = null;
    next.revealedCard2 = null;
    next.lastResult = null;
  }

  const player = isP1 ? next.player1 : next.player2;
  recycleWonPile(player);
  if (player.deck.length === 0) return state;

  const card = player.deck.shift()!;

  if (isP1) {
    next.flipState.player1Flipped = true;
    next.flipState.player1Card = card;
    next.revealedCard1 = card;
  } else {
    next.flipState.player2Flipped = true;
    next.flipState.player2Card = card;
    next.revealedCard2 = card;
  }

  if (next.flipState.player1Flipped && next.flipState.player2Flipped) {
    return resolveNormalFlips(next);
  }

  return next;
}

function resolveNormalFlips(state: GameState): GameState {
  const card1 = state.flipState.player1Card!;
  const card2 = state.flipState.player2Card!;
  const val1 = getCardValue(card1);
  const val2 = getCardValue(card2);

  state.currentRound++;

  if (val1 > val2) {
    state.player1.wonPile.push(card1, card2);
    state.lastResult = { type: 'normal', player1Card: card1, player2Card: card2, winner: state.player1.id, cardsWon: [card1, card2] };
    state.flipState = { ...EMPTY_FLIP };
  } else if (val2 > val1) {
    state.player2.wonPile.push(card1, card2);
    state.lastResult = { type: 'normal', player1Card: card1, player2Card: card2, winner: state.player2.id, cardsWon: [card1, card2] };
    state.flipState = { ...EMPTY_FLIP };
  } else {
    enterWarPhase(state, card1, card2);
  }

  checkGameOver(state);
  return state;
}

function enterWarPhase(state: GameState, card1: Card, card2: Card): void {
  const faceDownCount = WAR_RULES.war.faceDownCount;

  if (!state.warPhase.active) {
    state.warPhase = {
      active: true,
      pot: [card1, card2],
      originalCard1: card1,
      originalCard2: card2,
      player1: { faceDownCards: [], faceUpCard: null, clicksRemaining: faceDownCount + 1 },
      player2: { faceDownCards: [], faceUpCard: null, clicksRemaining: faceDownCount + 1 },
      depth: 1,
      history: [],
    };
  } else {
    state.warPhase.history.push({
      player1FaceDown: [...state.warPhase.player1.faceDownCards],
      player1FaceUp: state.warPhase.player1.faceUpCard,
      player2FaceDown: [...state.warPhase.player2.faceDownCards],
      player2FaceUp: state.warPhase.player2.faceUpCard,
    });
    // card1 and card2 are already in pot from warFlip
    state.warPhase.player1 = { faceDownCards: [], faceUpCard: null, clicksRemaining: faceDownCount + 1 };
    state.warPhase.player2 = { faceDownCards: [], faceUpCard: null, clicksRemaining: faceDownCount + 1 };
    state.warPhase.depth++;
  }

  state.flipState = { ...EMPTY_FLIP };
  state.lastResult = null;

  capWarClicks(state);
}

function capWarClicks(state: GameState): void {
  recycleWonPile(state.player1);
  recycleWonPile(state.player2);

  const avail1 = state.player1.deck.length;
  const avail2 = state.player2.deck.length;

  if (avail1 === 0 && WAR_RULES.war.loseIfEmpty) {
    state.player2.wonPile.push(...state.warPhase.pot);
    finishWar(state, state.player2.id);
    return;
  }
  if (avail2 === 0 && WAR_RULES.war.loseIfEmpty) {
    state.player1.wonPile.push(...state.warPhase.pot);
    finishWar(state, state.player1.id);
    return;
  }

  if (WAR_RULES.war.useAllIfInsufficient) {
    state.warPhase.player1.clicksRemaining = Math.min(state.warPhase.player1.clicksRemaining, avail1);
    state.warPhase.player2.clicksRemaining = Math.min(state.warPhase.player2.clicksRemaining, avail2);
  }
}

function finishWar(state: GameState, winnerId: string): void {
  state.lastResult = {
    type: 'war',
    player1Card: state.warPhase.originalCard1!,
    player2Card: state.warPhase.originalCard2!,
    winner: winnerId,
    cardsWon: [...state.warPhase.pot],
  };
  state.warPhase = { ...EMPTY_WAR, player1: { ...EMPTY_WAR_PLAYER }, player2: { ...EMPTY_WAR_PLAYER } };
  state.flipState = { ...EMPTY_FLIP };
  checkGameOver(state);
}

function warFlip(state: GameState, playerId: string): GameState {
  const isP1 = playerId === 'player1';
  const wp = isP1 ? state.warPhase.player1 : state.warPhase.player2;

  if (wp.clicksRemaining <= 0) return state;

  const next = deepCopyState(state);
  const player = isP1 ? next.player1 : next.player2;
  const warPlayer = isP1 ? next.warPhase.player1 : next.warPhase.player2;

  recycleWonPile(player);
  if (player.deck.length === 0) {
    if (WAR_RULES.war.loseIfEmpty) {
      const otherPlayer = isP1 ? next.player2 : next.player1;
      otherPlayer.wonPile.push(...next.warPhase.pot);
      finishWar(next, otherPlayer.id);
    }
    return next;
  }

  const card = player.deck.shift()!;
  warPlayer.clicksRemaining--;

  if (warPlayer.clicksRemaining === 0) {
    warPlayer.faceUpCard = card;
    next.warPhase.pot.push(card);
  } else {
    warPlayer.faceDownCards.push(card);
    next.warPhase.pot.push(card);
  }

  const wp1 = next.warPhase.player1;
  const wp2 = next.warPhase.player2;
  if (wp1.clicksRemaining === 0 && wp2.clicksRemaining === 0 && wp1.faceUpCard && wp2.faceUpCard) {
    resolveWarCards(next);
  }

  return next;
}

function resolveWarCards(state: GameState): void {
  const card1 = state.warPhase.player1.faceUpCard!;
  const card2 = state.warPhase.player2.faceUpCard!;
  const val1 = getCardValue(card1);
  const val2 = getCardValue(card2);

  state.currentRound++;

  if (val1 > val2) {
    state.player1.wonPile.push(...state.warPhase.pot);
    finishWar(state, state.player1.id);
  } else if (val2 > val1) {
    state.player2.wonPile.push(...state.warPhase.pot);
    finishWar(state, state.player2.id);
  } else if (WAR_RULES.war.recursive) {
    enterWarPhase(state, card1, card2);
  } else {
    state.player1.wonPile.push(...state.warPhase.pot);
    finishWar(state, state.player1.id);
  }
}

export function playRound(state: GameState): GameState {
  if (state.isGameOver) return state;
  const next = deepCopyState(state);
  recycleWonPile(next.player1);
  recycleWonPile(next.player2);
  if (isPlayerOut(next.player1)) return { ...next, isGameOver: true, winner: next.player2.id };
  if (isPlayerOut(next.player2)) return { ...next, isGameOver: true, winner: next.player1.id };

  const card1 = next.player1.deck.shift()!;
  const card2 = next.player2.deck.shift()!;
  next.flipState = { player1Flipped: true, player2Flipped: true, player1Card: card1, player2Card: card2 };
  const resolved = resolveNormalFlips(next);

  if (resolved.warPhase.active) {
    while (resolved.warPhase.active) {
      while (resolved.warPhase.player1.clicksRemaining > 0) {
        Object.assign(resolved, warFlip(resolved, 'player1'));
        if (!resolved.warPhase.active) break;
      }
      if (!resolved.warPhase.active) break;
      while (resolved.warPhase.player2.clicksRemaining > 0) {
        Object.assign(resolved, warFlip(resolved, 'player2'));
        if (!resolved.warPhase.active) break;
      }
    }
  }

  return resolved;
}

export function getTotalCards(state: GameState): number {
  return playerTotalCards(state.player1) + playerTotalCards(state.player2)
    + state.warPhase.pot.length;
}
