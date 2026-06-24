import { Card } from './types';
import { WAR_RULES } from '../rulebook';

export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of WAR_RULES.deck.suits) {
    for (const value of WAR_RULES.deck.valueOrder) {
      cards.push({ suit, value });
    }
  }
  return cards;
}

export function shuffle(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function deal(cards: Card[]): [Card[], Card[]] {
  const perPlayer = WAR_RULES.deal.perPlayer;
  return [cards.slice(0, perPlayer), cards.slice(perPlayer, perPlayer * 2)];
}

export function getCardValue(card: Card): number {
  return WAR_RULES.deck.valueOrder.indexOf(card.value);
}
