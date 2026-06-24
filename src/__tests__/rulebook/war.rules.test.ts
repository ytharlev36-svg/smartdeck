import { WAR_RULES } from '../../rulebook';

describe('WAR_RULES', () => {
  it('should have correct game id', () => {
    expect(WAR_RULES.id).toBe('war');
  });

  it('should support exactly 2 players', () => {
    expect(WAR_RULES.players.min).toBe(2);
    expect(WAR_RULES.players.max).toBe(2);
  });

  it('should have a 52-card deck with 4 suits', () => {
    expect(WAR_RULES.deck.size).toBe(52);
    expect(WAR_RULES.deck.suits).toHaveLength(4);
    expect(WAR_RULES.deck.valueOrder).toHaveLength(13);
  });

  it('should have Ace as highest value', () => {
    const order = WAR_RULES.deck.valueOrder;
    expect(order[0]).toBe('2');
    expect(order[order.length - 1]).toBe('A');
  });

  it('should deal 26 cards per player', () => {
    expect(WAR_RULES.deal.perPlayer).toBe(26);
  });

  it('should place 3 face-down cards in war', () => {
    expect(WAR_RULES.war.faceDownCount).toBe(3);
  });

  it('should support recursive war', () => {
    expect(WAR_RULES.war.recursive).toBe(true);
  });

  it('should win when opponent is out of cards', () => {
    expect(WAR_RULES.victory.condition).toBe('opponent_out_of_cards');
    expect(WAR_RULES.victory.roundLimit).toBeNull();
  });
});
