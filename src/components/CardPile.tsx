import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

interface CardPileProps {
  count: number;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}

export function CardPile({ count, label, onPress, disabled }: CardPileProps) {
  const { t } = useTranslation();
  const interactive = !!onPress && !disabled;

  if (count === 0 && !onPress) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyPile}>
          <Text style={styles.emptyText}>—</Text>
        </View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.cardsLeft}>0 {t('games.war.cardsLeft')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.stackShadow}>
        {count > 2 && <View style={[styles.stackLayer, styles.stackLayer3]} />}
        {count > 1 && <View style={[styles.stackLayer, styles.stackLayer2]} />}
        <TouchableOpacity
          style={[styles.pile, interactive && styles.pileActive]}
          onPress={onPress}
          disabled={!interactive}
          activeOpacity={0.7}
        >
          <View style={[styles.backInner, interactive && styles.backInnerActive]}>
            {Platform.OS === 'web' ? (
              <div style={{ position: 'relative', width: 68, height: 108, display: 'flex', alignItems: 'center', justifyContent: 'center' } as React.CSSProperties}>
                <svg width="68" height="108" viewBox="0 0 68 108" style={{ position: 'absolute', top: 0, left: 0 } as React.CSSProperties}>
                  <path d="M34 12 L52 20 L52 48 Q52 72 34 85 Q16 72 16 48 L16 20Z" fill="none" stroke={interactive ? '#f0d060' : '#c9a84c'} strokeWidth="1.2" opacity="0.5"/>
                  <path d="M34 20 L45 26 L45 46 Q45 63 34 73 Q23 63 23 46 L23 26Z" fill="none" stroke={interactive ? '#f0d060' : '#c9a84c'} strokeWidth="0.7" opacity="0.5"/>
                  <path d="M29 33 L34 27 L39 33 L34 39Z" fill={interactive ? '#f0d060' : '#c9a84c'} opacity="0.5"/>
                </svg>
                <View style={styles.countBadge}>
                  <Text style={styles.count}>{count}</Text>
                </View>
              </div>
            ) : (
              <View style={styles.countBadge}>
                <Text style={styles.count}>{count}</Text>
              </View>
            )}
          </View>
          {interactive && <Text style={styles.tapHint}>לחץ להפוך</Text>}
        </TouchableOpacity>
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.cardsLeft}>{count} {t('games.war.cardsLeft')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  stackShadow: {
    position: 'relative',
  },
  stackLayer: {
    position: 'absolute',
    width: 80,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#6e1515',
    borderWidth: 2,
    borderColor: '#5c0e0e',
  },
  stackLayer3: {
    top: -4,
    left: 4,
  },
  stackLayer2: {
    top: -2,
    left: 2,
  },
  pile: {
    width: 80,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#8b1a1a',
    borderWidth: 2,
    borderColor: '#5c0e0e',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
  },
  pileActive: {
    borderColor: '#c9a84c',
    borderWidth: 2.5,
  },
  backInner: {
    width: 68,
    height: 108,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#c9a84c',
    backgroundColor: '#a52222',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  backInnerActive: {
    borderColor: '#f0d060',
    backgroundColor: '#c03030',
  },
  countBadge: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  count: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  tapHint: {
    position: 'absolute',
    bottom: -16,
    color: '#f0d060',
    fontSize: 11,
    fontWeight: '600',
  },
  emptyPile: {
    width: 80,
    height: 120,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 24,
  },
  label: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#e8dcc8',
  },
  cardsLeft: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
});
