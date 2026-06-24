import {
  createMessage,
  encodeMessage,
  decodeMessage,
  createStateUpdate,
  createPlayCard,
} from '../../network/protocol';
import { GameState } from '../../engine/types';

describe('protocol', () => {
  describe('createMessage', () => {
    it('should create a message with correct fields', () => {
      const msg = createMessage('PLAY_CARD', { playerId: 'p1' }, 1);
      expect(msg.type).toBe('PLAY_CARD');
      expect(msg.seq).toBe(1);
      expect(msg.timestamp).toBeDefined();
      expect(msg.payload).toEqual({ playerId: 'p1' });
    });
  });

  describe('encode/decode', () => {
    it('should round-trip a message', () => {
      const msg = createMessage('ACK', null, 5);
      const encoded = encodeMessage(msg);
      const decoded = decodeMessage(encoded);
      expect(decoded).toEqual(msg);
    });

    it('should return null for invalid JSON', () => {
      expect(decodeMessage('not json')).toBeNull();
    });

    it('should return null for missing fields', () => {
      expect(decodeMessage('{"foo": "bar"}')).toBeNull();
    });
  });

  describe('state update messages', () => {
    it('should encode 10 state updates correctly', () => {
      const mockState: GameState = {
        player1: { id: 'p1', name: 'A', deck: [{ suit: 'hearts', value: 'A' }], wonPile: [] },
        player2: { id: 'p2', name: 'B', deck: [{ suit: 'spades', value: 'K' }], wonPile: [] },
        currentRound: 1,
        lastResult: null,
        isGameOver: false,
        winner: null,
        pile: [],
        flipState: { player1Flipped: false, player2Flipped: false, player1Card: null, player2Card: null },
        warPhase: { active: false, pot: [], originalCard1: null, originalCard2: null, player1: { faceDownCards: [], faceUpCard: null, clicksRemaining: 0 }, player2: { faceDownCards: [], faceUpCard: null, clicksRemaining: 0 }, depth: 0, history: [] },
        revealedCard1: null,
        revealedCard2: null,
      };

      for (let i = 0; i < 10; i++) {
        const msg = createStateUpdate(
          { ...mockState, currentRound: i },
          i
        );
        const encoded = encodeMessage(msg);
        const decoded = decodeMessage(encoded);
        expect(decoded).not.toBeNull();
        expect(decoded!.type).toBe('STATE_UPDATE');
        expect(decoded!.seq).toBe(i);
        const payload = decoded!.payload as GameState;
        expect(payload.currentRound).toBe(i);
      }
    });
  });

  describe('play card messages', () => {
    it('should create play card message', () => {
      const msg = createPlayCard('player1', 3);
      expect(msg.type).toBe('PLAY_CARD');
      expect((msg.payload as { playerId: string }).playerId).toBe('player1');
    });
  });
});
