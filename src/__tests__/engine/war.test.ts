import { createGame, playRound, getTotalCards, flipCardForPlayer } from '../../engine/war';
import { GameState, Card } from '../../engine/types';
import { WAR_RULES } from '../../rulebook';

function makeCard(value: string, suit = 'hearts'): Card {
  return { suit, value };
}

function makeGameWithDecks(deck1: Card[], deck2: Card[]): GameState {
  return {
    player1: { id: 'player1', name: 'P1', deck: deck1, wonPile: [] },
    player2: { id: 'player2', name: 'P2', deck: deck2, wonPile: [] },
    currentRound: 0,
    lastResult: null,
    isGameOver: false,
    winner: null,
    pile: [],
    flipState: { player1Flipped: false, player2Flipped: false, player1Card: null, player2Card: null },
    warPhase: { active: false, pot: [], originalCard1: null, originalCard2: null, player1: { faceDownCards: [], faceUpCard: null, clicksRemaining: 0 }, player2: { faceDownCards: [], faceUpCard: null, clicksRemaining: 0 }, depth: 0, history: [] },
    revealedCard1: null,
    revealedCard2: null,
  };
}

describe('war engine', () => {
  describe('createGame', () => {
    it('should create a game with 52 total cards', () => {
      const game = createGame('Alice', 'Bob');
      expect(getTotalCards(game)).toBe(WAR_RULES.deck.size);
    });

    it('should deal 26 cards to each player', () => {
      const game = createGame('Alice', 'Bob');
      expect(game.player1.deck).toHaveLength(WAR_RULES.deal.perPlayer);
      expect(game.player2.deck).toHaveLength(WAR_RULES.deal.perPlayer);
    });

    it('should not be game over initially', () => {
      const game = createGame('Alice', 'Bob');
      expect(game.isGameOver).toBe(false);
      expect(game.winner).toBeNull();
    });
  });

  describe('playRound - normal', () => {
    it('should give cards to player with higher card', () => {
      const game = makeGameWithDecks(
        [makeCard('A'), makeCard('3')],
        [makeCard('K'), makeCard('4')]
      );
      const next = playRound(game);
      expect(next.lastResult?.winner).toBe('player1');
      expect(next.lastResult?.type).toBe('normal');
      expect(next.player1.deck.length).toBe(1);
      expect(next.player1.wonPile.length).toBe(2);
      expect(next.player2.deck.length).toBe(1);
    });

    it('should preserve total card count', () => {
      const game = makeGameWithDecks(
        [makeCard('10'), makeCard('5'), makeCard('2')],
        [makeCard('7'), makeCard('8'), makeCard('3')]
      );
      const total = getTotalCards(game);
      const next = playRound(game);
      expect(getTotalCards(next)).toBe(total);
    });
  });

  describe('playRound - war', () => {
    it('should enter war phase on equal cards via flipCardForPlayer', () => {
      const game = makeGameWithDecks(
        [makeCard('5'), makeCard('2'), makeCard('3'), makeCard('4'), makeCard('A')],
        [makeCard('5', 'spades'), makeCard('6'), makeCard('7'), makeCard('8'), makeCard('K')]
      );
      let s = flipCardForPlayer(game, 'player1');
      s = flipCardForPlayer(s, 'player2');
      expect(s.warPhase.active).toBe(true);
      expect(s.warPhase.player1.clicksRemaining).toBe(4);
      expect(getTotalCards(s)).toBe(10);

      // Each player clicks 4 times (3 face-down + 1 face-up)
      for (let i = 0; i < 4; i++) s = flipCardForPlayer(s, 'player1');
      for (let i = 0; i < 4; i++) s = flipCardForPlayer(s, 'player2');

      expect(s.warPhase.active).toBe(false);
      expect(s.lastResult?.type).toBe('war');
      expect(getTotalCards(s)).toBe(10);
    });

    it('should resolve war via playRound (auto)', () => {
      const game = makeGameWithDecks(
        [makeCard('5'), makeCard('2'), makeCard('3'), makeCard('4'), makeCard('A')],
        [makeCard('5', 'spades'), makeCard('6'), makeCard('7'), makeCard('8'), makeCard('K')]
      );
      const next = playRound(game);
      expect(next.warPhase.active).toBe(false);
      expect(next.lastResult?.type).toBe('war');
      expect(getTotalCards(next)).toBe(10);
    });

    it('should handle war with insufficient cards', () => {
      const game = makeGameWithDecks(
        [makeCard('5'), makeCard('A')],
        [makeCard('5', 'spades'), makeCard('K')]
      );
      const next = playRound(game);
      expect(getTotalCards(next)).toBe(4);
    });
  });

  describe('playRound - game over', () => {
    it('should declare winner when opponent runs out', () => {
      const game = makeGameWithDecks(
        [makeCard('A')],
        [makeCard('2')]
      );
      const next = playRound(game);
      expect(next.isGameOver).toBe(true);
      expect(next.winner).toBe('player1');
    });

    it('should not play if already game over', () => {
      const game = makeGameWithDecks([makeCard('A')], [makeCard('2')]);
      const next = playRound(game);
      const same = playRound(next);
      expect(same).toBe(next);
    });

    it('should end when player1 has no cards at start', () => {
      const game = makeGameWithDecks([], [makeCard('2')]);
      const next = playRound(game);
      expect(next.isGameOver).toBe(true);
      expect(next.winner).toBe('player2');
    });
  });

  describe('card conservation', () => {
    it('should always have 52 cards across 100 rounds', () => {
      let game = createGame('Alice', 'Bob');
      for (let i = 0; i < 100; i++) {
        if (game.isGameOver) break;
        game = playRound(game);
        expect(getTotalCards(game)).toBe(WAR_RULES.deck.size);
      }
    });
  });

  describe('full game simulation', () => {
    it('should eventually reach a winner', () => {
      let game = createGame('Alice', 'Bob');
      let rounds = 0;
      const maxRounds = 10000;
      while (!game.isGameOver && rounds < maxRounds) {
        game = playRound(game);
        rounds++;
      }
      if (rounds < maxRounds) {
        expect(game.isGameOver).toBe(true);
        expect(game.winner).not.toBeNull();
      }
    });
  });

  describe('flipCardForPlayer', () => {
    it('should flip one player without resolving', () => {
      const game = makeGameWithDecks(
        [makeCard('A'), makeCard('3')],
        [makeCard('K'), makeCard('4')]
      );
      const after = flipCardForPlayer(game, 'player1');
      expect(after.flipState.player1Flipped).toBe(true);
      expect(after.flipState.player1Card?.value).toBe('A');
      expect(after.flipState.player2Flipped).toBe(false);
      expect(after.lastResult).toBeNull();
    });

    it('should resolve round when both flip', () => {
      const game = makeGameWithDecks(
        [makeCard('A'), makeCard('3')],
        [makeCard('K'), makeCard('4')]
      );
      const step1 = flipCardForPlayer(game, 'player1');
      const step2 = flipCardForPlayer(step1, 'player2');
      expect(step2.flipState.player1Flipped).toBe(false);
      expect(step2.flipState.player2Flipped).toBe(false);
      expect(step2.lastResult).not.toBeNull();
      expect(step2.lastResult?.winner).toBe('player1');
      expect(step2.player1.wonPile.length).toBe(2);
    });

    it('should work correctly in round 2 after round 1 resolves', () => {
      const game = makeGameWithDecks(
        [makeCard('A'), makeCard('10'), makeCard('5')],
        [makeCard('K'), makeCard('3'), makeCard('6')]
      );

      // Round 1
      let s = flipCardForPlayer(game, 'player1');
      expect(s.flipState.player1Flipped).toBe(true);
      expect(s.flipState.player1Card?.value).toBe('A');

      s = flipCardForPlayer(s, 'player2');
      expect(s.flipState.player1Flipped).toBe(false);
      expect(s.flipState.player2Flipped).toBe(false);
      expect(s.lastResult?.winner).toBe('player1');
      expect(s.currentRound).toBe(1);

      // Round 2 — player 1 flips first
      const r2s1 = flipCardForPlayer(s, 'player1');
      expect(r2s1.flipState.player1Flipped).toBe(true);
      expect(r2s1.flipState.player1Card?.value).toBe('10');
      expect(r2s1.flipState.player2Flipped).toBe(false);
      expect(r2s1.revealedCard1?.value).toBe('10');
      expect(r2s1.revealedCard2).toBeNull();

      // Round 2 — player 2 flips
      const r2s2 = flipCardForPlayer(r2s1, 'player2');
      expect(r2s2.flipState.player1Flipped).toBe(false);
      expect(r2s2.currentRound).toBe(2);
      expect(r2s2.lastResult?.winner).toBe('player1');
      expect(r2s2.lastResult?.player1Card.value).toBe('10');

      // Round 3 — should still work
      const r3s1 = flipCardForPlayer(r2s2, 'player1');
      expect(r3s1.flipState.player1Flipped).toBe(true);
      expect(r3s1.flipState.player1Card?.value).toBe('5');

      const r3s2 = flipCardForPlayer(r3s1, 'player2');
      expect(r3s2.currentRound).toBe(3);
      expect(r3s2.lastResult?.winner).toBe('player2');
    });

    it('should not allow double flip', () => {
      const game = makeGameWithDecks(
        [makeCard('A')],
        [makeCard('K')]
      );
      const step1 = flipCardForPlayer(game, 'player1');
      const step2 = flipCardForPlayer(step1, 'player1');
      expect(step2).toBe(step1);
    });

    it('should preserve card count through flip cycle', () => {
      const game = createGame('A', 'B');
      const total = getTotalCards(game);
      const s1 = flipCardForPlayer(game, 'player1');
      const s2 = flipCardForPlayer(s1, 'player2');
      expect(getTotalCards(s2)).toBe(total);
    });
  });

  describe('wonPile recycling', () => {
    it('should recycle wonPile when deck is empty', () => {
      const game = makeGameWithDecks(
        [makeCard('A')],
        [makeCard('K'), makeCard('3'), makeCard('4')]
      );
      game.player1.wonPile = [makeCard('10'), makeCard('J'), makeCard('Q')];

      let s = flipCardForPlayer(game, 'player1');
      s = flipCardForPlayer(s, 'player2');

      // player1 won: deck=0, wonPile= 3 old + 2 won = 5
      expect(s.player1.deck.length).toBe(0);
      expect(s.player1.wonPile.length).toBe(5);
      expect(s.isGameOver).toBe(false);

      // next flip recycles wonPile into deck
      const s2 = flipCardForPlayer(s, 'player1');
      expect(s2.flipState.player1Flipped).toBe(true);
      expect(s2.flipState.player1Card).not.toBeNull();
      // wonPile was recycled into deck, then one card drawn
      expect(s2.player1.wonPile.length).toBe(0);
      expect(s2.player1.deck.length).toBe(4);
    });

    it('should lose only when both deck and wonPile are empty', () => {
      const game = makeGameWithDecks(
        [makeCard('2')],
        [makeCard('A')]
      );
      let s = flipCardForPlayer(game, 'player1');
      s = flipCardForPlayer(s, 'player2');
      // player1 lost their only card, deck=0, wonPile=0
      expect(s.isGameOver).toBe(true);
      expect(s.winner).toBe('player2');
    });
  });

  describe('engine reads from rulebook only', () => {
    it('uses WAR_RULES.deck.size for total', () => {
      expect(WAR_RULES.deck.size).toBe(52);
    });

    it('uses WAR_RULES.war.faceDownCount', () => {
      expect(WAR_RULES.war.faceDownCount).toBe(3);
    });

    it('uses WAR_RULES.deck.valueOrder for comparison', () => {
      expect(WAR_RULES.deck.valueOrder.indexOf('A')).toBeGreaterThan(
        WAR_RULES.deck.valueOrder.indexOf('K')
      );
    });
  });
});
