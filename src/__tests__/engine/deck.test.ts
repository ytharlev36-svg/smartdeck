import { createDeck, shuffle, deal, getCardValue } from '../../engine/deck';
import { WAR_RULES } from '../../rulebook';

describe('deck', () => {
  describe('createDeck', () => {
    it('should create 52 cards', () => {
      const deck = createDeck();
      expect(deck).toHaveLength(WAR_RULES.deck.size);
    });

    it('should have 13 cards per suit', () => {
      const deck = createDeck();
      for (const suit of WAR_RULES.deck.suits) {
        const suitCards = deck.filter((c) => c.suit === suit);
        expect(suitCards).toHaveLength(13);
      }
    });

    it('should contain all values for each suit', () => {
      const deck = createDeck();
      for (const suit of WAR_RULES.deck.suits) {
        const values = deck.filter((c) => c.suit === suit).map((c) => c.value);
        expect(values.sort()).toEqual([...WAR_RULES.deck.valueOrder].sort());
      }
    });
  });

  describe('shuffle', () => {
    it('should return same number of cards', () => {
      const deck = createDeck();
      const shuffled = shuffle(deck);
      expect(shuffled).toHaveLength(52);
    });

    it('should not mutate the original', () => {
      const deck = createDeck();
      const original = [...deck];
      shuffle(deck);
      expect(deck).toEqual(original);
    });

    it('should contain same cards', () => {
      const deck = createDeck();
      const shuffled = shuffle(deck);
      const sortFn = (a: { suit: string; value: string }, b: { suit: string; value: string }) =>
        `${a.suit}${a.value}`.localeCompare(`${b.suit}${b.value}`);
      expect([...shuffled].sort(sortFn)).toEqual([...deck].sort(sortFn));
    });
  });

  describe('deal', () => {
    it('should split deck into two equal halves', () => {
      const deck = shuffle(createDeck());
      const [hand1, hand2] = deal(deck);
      expect(hand1).toHaveLength(26);
      expect(hand2).toHaveLength(26);
    });
  });

  describe('getCardValue', () => {
    it('should return 0 for 2 and 12 for A', () => {
      expect(getCardValue({ suit: 'hearts', value: '2' })).toBe(0);
      expect(getCardValue({ suit: 'spades', value: 'A' })).toBe(12);
    });

    it('should rank K above Q', () => {
      const king = getCardValue({ suit: 'hearts', value: 'K' });
      const queen = getCardValue({ suit: 'hearts', value: 'Q' });
      expect(king).toBeGreaterThan(queen);
    });
  });
});
