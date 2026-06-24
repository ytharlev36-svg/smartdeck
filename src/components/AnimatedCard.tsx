import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, ViewStyle } from 'react-native';
import { Card as CardType } from '../engine/types';
import { CardView } from './Card';

interface AnimatedCardProps {
  card: CardType | null;
  faceUp: boolean;
  from: { x: number; y: number };
  to: { x: number; y: number };
  duration?: number;
  delay?: number;
  onDone?: () => void;
  style?: ViewStyle;
}

export function AnimatedCard({ card, faceUp, from, to, duration = 500, delay = 0, onDone, style }: AnimatedCardProps) {
  const translateX = useRef(new Animated.Value(from.x)).current;
  const translateY = useRef(new Animated.Value(from.y)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(translateX, { toValue: to.x, duration, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: to.y, duration, useNativeDriver: true }),
      ]),
    ]).start(() => {
      onDone?.();
    });
  }, []);

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {
          opacity,
          transform: [{ translateX }, { translateY }],
        },
      ]}
      pointerEvents="none"
    >
      <CardView card={card} faceUp={faceUp} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 100,
  },
});
