import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

interface WarAnimationProps {
  visible: boolean;
}

export function WarAnimation({ visible }: WarAnimationProps) {
  const { t } = useTranslation();

  if (!visible) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      <Text style={styles.text}>{t('games.war.war')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 10,
  },
  text: {
    fontSize: 52,
    fontWeight: 'bold',
    color: '#f5e6a3',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
});
