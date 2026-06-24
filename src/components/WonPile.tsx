import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../engine/types';
import { CardView } from './Card';

interface WonPileProps {
  cards: Card[];
}

export function WonPile({ cards }: WonPileProps) {
  if (cards.length === 0) return null;

  const topCard = cards[cards.length - 1];

  return (
    <View style={styles.container}>
      <View style={styles.stack}>
        {cards.length > 4 && <View style={[styles.layer, styles.layer3]} />}
        {cards.length > 2 && <View style={[styles.layer, styles.layer2]} />}
        {cards.length > 1 && <View style={[styles.layer, styles.layer1]} />}
        <View style={styles.topCard}>
          <CardView card={topCard} faceUp />
        </View>
      </View>
      <Text style={styles.count}>{cards.length}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 4,
  },
  stack: {
    position: 'relative',
    width: 80,
    height: 120,
  },
  layer: {
    position: 'absolute',
    width: 80,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#fafafa',
    borderWidth: 1,
    borderColor: '#bbb',
  },
  layer3: {
    top: -4,
    left: 4,
    transform: [{ rotate: '5deg' }],
  },
  layer2: {
    top: -2.5,
    left: 2.5,
    transform: [{ rotate: '3deg' }],
  },
  layer1: {
    top: -1,
    left: 1,
    transform: [{ rotate: '1deg' }],
  },
  topCard: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  count: {
    color: '#e8dcc8',
    fontSize: 13,
    fontWeight: '600',
  },
});
