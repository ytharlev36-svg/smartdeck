import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Card as CardType } from '../engine/types';

interface CardProps {
  card: CardType | null;
  faceUp?: boolean;
}

const SUIT_SYMBOLS: Record<string, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const SUIT_COLORS: Record<string, string> = {
  hearts: '#d63031',
  diamonds: '#d63031',
  clubs: '#2d3436',
  spades: '#2d3436',
};

export function CardView({ card, faceUp = true }: CardProps) {
  if (!card || !faceUp) {
    if (Platform.OS === 'web') {
      return (
        <View style={[styles.card, styles.faceDown]}>
          <div style={{ width: 68, height: 108, display: 'flex', alignItems: 'center', justifyContent: 'center' } as React.CSSProperties}>
            <svg width="68" height="108" viewBox="0 0 68 108">
              <rect x="0" y="0" width="68" height="108" rx="5" fill="#a52222" stroke="#c9a84c" strokeWidth="1.5"/>
              <path d="M34 12 L52 20 L52 48 Q52 72 34 85 Q16 72 16 48 L16 20Z" fill="none" stroke="#c9a84c" strokeWidth="1.2"/>
              <path d="M34 20 L45 26 L45 46 Q45 63 34 73 Q23 63 23 46 L23 26Z" fill="none" stroke="#c9a84c" strokeWidth="0.7"/>
              <line x1="34" y1="20" x2="34" y2="73" stroke="#c9a84c" strokeWidth="0.5"/>
              <line x1="23" y1="44" x2="45" y2="44" stroke="#c9a84c" strokeWidth="0.5"/>
              <path d="M29 33 L34 27 L39 33 L34 39Z" fill="#c9a84c"/>
              <path d="M28 92 L34 86 L40 92" fill="none" stroke="#c9a84c" strokeWidth="0.7"/>
              <path d="M28 16 L34 22 L40 16" fill="none" stroke="#c9a84c" strokeWidth="0.7" transform="rotate(180 34 19)"/>
            </svg>
          </div>
        </View>
      );
    }
    return (
      <View style={[styles.card, styles.faceDown]}>
        <View style={styles.backInner}>
          <Text style={styles.shieldTop}>⌃</Text>
          <Text style={styles.backCenter}>◆</Text>
          <View style={styles.shieldLines}>
            <Text style={styles.backDiamond}>―</Text>
          </View>
          <Text style={styles.backCenter}>S</Text>
          <Text style={styles.shieldBottom}>⌄</Text>
        </View>
      </View>
    );
  }

  const color = SUIT_COLORS[card.suit] ?? '#2d3436';
  const symbol = SUIT_SYMBOLS[card.suit] ?? '?';

  return (
    <View style={[styles.card, styles.faceUp]}>
      <View style={styles.cornerTop}>
        <Text style={[styles.cornerValue, { color }]}>{card.value}</Text>
        <Text style={[styles.cornerSuit, { color }]}>{symbol}</Text>
      </View>
      <Text style={[styles.centerSuit, { color }]}>{symbol}</Text>
      <View style={styles.cornerBottom}>
        <Text style={[styles.cornerValue, { color }]}>{card.value}</Text>
        <Text style={[styles.cornerSuit, { color }]}>{symbol}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 80,
    height: 120,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  faceUp: {
    backgroundColor: '#fafafa',
    borderWidth: 1.5,
    borderColor: '#bbb',
  },
  faceDown: {
    backgroundColor: '#8b1a1a',
    borderWidth: 2,
    borderColor: '#5c0e0e',
  },
  backInner: {
    width: 68,
    height: 108,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#c9a84c',
    backgroundColor: '#a52222',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  shieldTop: {
    color: '#c9a84c',
    fontSize: 14,
    marginBottom: -4,
  },
  shieldBottom: {
    color: '#c9a84c',
    fontSize: 14,
    marginTop: -4,
  },
  shieldLines: {
    flexDirection: 'row',
  },
  backDiamond: {
    color: '#c9a84c',
    fontSize: 10,
  },
  backCenter: {
    color: '#c9a84c',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cornerTop: {
    position: 'absolute',
    top: 6,
    left: 6,
    alignItems: 'center',
  },
  cornerBottom: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    alignItems: 'center',
    transform: [{ rotate: '180deg' }],
  },
  cornerValue: {
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 16,
  },
  cornerSuit: {
    fontSize: 12,
    lineHeight: 14,
  },
  centerSuit: {
    fontSize: 32,
  },
});
