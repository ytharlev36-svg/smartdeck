import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../../src/store/gameStore';
import { CardView } from '../../src/components/Card';
import { CardPile } from '../../src/components/CardPile';
import { WarAnimation } from '../../src/components/WarAnimation';
import { WonPile } from '../../src/components/WonPile';
import { Card } from '../../src/engine/types';
import { loadSounds, playFlip, playWin, playWar } from '../../src/utils/sounds';

const FLY_DURATION = 250;
const SHOW_DURATION = 600;

interface FlyingCard {
  id: number;
  card: Card;
  startX: Animated.Value;
  startY: Animated.Value;
  opacity: Animated.Value;
}

export default function WarGameScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { gameState, flipCard, resetGame, startLocalGame, isOnline, myPlayerId } = useGameStore();
  const [showWarBanner, setShowWarBanner] = useState(false);
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);

  const [animating, setAnimating] = useState(false);
  const [hideCenter, setHideCenter] = useState(false);

  const warSoundPlayed = useRef(false);
  const isWarActive = !!gameState?.warPhase.active;

  if (isWarActive && !warSoundPlayed.current) {
    warSoundPlayed.current = true;
    playWar();
  }
  if (!isWarActive) {
    warSoundPlayed.current = false;
  }

  const flyId = useRef(0);
  const positions = useRef<Record<string, { x: number; y: number }>>({});
  const lastHandledRound = useRef(0);
  const prevReveal1 = useRef<Card | null>(null);
  const prevReveal2 = useRef<Card | null>(null);

  useEffect(() => {
    if (!gameState) startLocalGame();
    loadSounds();
  }, []);

  // Sound effects for flips + clear hideCenter when new cards appear
  useEffect(() => {
    if (!gameState || gameState.warPhase.active) return;
    if (gameState.revealedCard1 && gameState.revealedCard1 !== prevReveal1.current) {
      playFlip('player1');
      setHideCenter(false);
    }
    if (gameState.revealedCard2 && gameState.revealedCard2 !== prevReveal2.current) {
      playFlip('player2');
      setHideCenter(false);
    }
    prevReveal1.current = gameState.revealedCard1;
    prevReveal2.current = gameState.revealedCard2;
  }, [gameState?.revealedCard1, gameState?.revealedCard2]);

  // When round resolves — show cards, then fly to winner
  useEffect(() => {
    if (!gameState?.lastResult?.winner) {
      setAnimating(false);
      return;
    }
    if (gameState.currentRound <= lastHandledRound.current) return;
    lastHandledRound.current = gameState.currentRound;

    setAnimating(true);

    const timer = setTimeout(() => {
      setHideCenter(true);
      playWin();

      const winner = gameState.lastResult!.winner!;
      const toKey = winner === 'player1' ? 'won1' : 'won2';
      const to = positions.current[toKey];
      const from1 = positions.current['center1'];
      const from2 = positions.current['center2'];

      if (to && from1 && from2) {
        spawnFly(gameState.lastResult!.player1Card, from1, to, 0);
        spawnFly(gameState.lastResult!.player2Card, from2, to, 120);
      }

      setAnimating(false);
    }, SHOW_DURATION);

    return () => clearTimeout(timer);
  }, [gameState?.currentRound]);


  const spawnFly = useCallback((card: Card, from: { x: number; y: number }, to: { x: number; y: number }, delay: number) => {
    const id = flyId.current++;
    const startX = new Animated.Value(from.x - to.x);
    const startY = new Animated.Value(from.y - to.y);
    const opacity = new Animated.Value(1);

    setFlyingCards(prev => [...prev, { id, card, startX, startY, opacity }]);

    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(startX, { toValue: 0, duration: FLY_DURATION, useNativeDriver: true }),
        Animated.timing(startY, { toValue: 0, duration: FLY_DURATION, useNativeDriver: true }),
      ]),
      Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setFlyingCards(prev => prev.filter(f => f.id !== id));
    });
  }, []);

  const measure = useCallback((key: string) => (ref: View | null) => {
    if (!ref) return;
    setTimeout(() => {
      ref.measureInWindow((x, y) => {
        positions.current[key] = { x, y };
      });
    }, 100);
  }, []);

  if (!gameState) return null;

  const handleNewGame = () => {
    resetGame();
    startLocalGame();
    lastHandledRound.current = 0;
    setFlyingCards([]);
    setAnimating(false);
    setHideCenter(false);
  };

  const flip = gameState.flipState;
  const war = gameState.warPhase;

  const roundWinnerName =
    gameState.lastResult?.winner === 'player1'
      ? gameState.player1.name
      : gameState.lastResult?.winner === 'player2'
        ? gameState.player2.name
        : null;

  const inWar = war.active;
  const myId = isOnline ? myPlayerId : null;
  const p1CanFlip = !gameState.isGameOver && !animating
    && (inWar ? war.player1.clicksRemaining > 0 : !flip.player1Flipped)
    && (!isOnline || myId === 'player1');
  const p2CanFlip = !gameState.isGameOver && !animating
    && (inWar ? war.player2.clicksRemaining > 0 : !flip.player2Flipped)
    && (!isOnline || myId === 'player2');

  const winnerKey = gameState.lastResult?.winner;

  return (
    <View style={styles.container}>
      <WarAnimation visible={showWarBanner} />

      {/* Player 2 (top) */}
      <View style={styles.playerSection}>
        <View style={styles.playerRow}>
          <View ref={measure('won2')} collapsable={false}>
            <WonPile cards={gameState.player2.wonPile} />
            {winnerKey === 'player2' && flyingCards.map(fc => (
              <Animated.View key={fc.id} pointerEvents="none" style={[styles.flyingCard, { opacity: fc.opacity, transform: [{ translateX: fc.startX }, { translateY: fc.startY }] }]}>
                <CardView card={fc.card} faceUp />
              </Animated.View>
            ))}
          </View>
          <CardPile
            count={gameState.player2.deck.length}
            label={gameState.player2.name}
            onPress={p2CanFlip ? () => flipCard('player2') : undefined}
            disabled={!p2CanFlip}
          />
        </View>
      </View>

      {/* Center table */}
      <View style={styles.tableCenter}>
        {/* Player 2 cards */}
        <View style={styles.centerCardRow}>
          {inWar && war.originalCard2 && (
            <View style={styles.miniCard}><CardView card={war.originalCard2} faceUp /></View>
          )}
          {inWar && war.history.map((h, ri) => (
            <React.Fragment key={`h2-${ri}`}>
              {h.player2FaceDown.map((_, i) => (
                <View key={`h2fd-${ri}-${i}`} style={styles.miniCard}><CardView card={null} faceUp={false} /></View>
              ))}
              {h.player2FaceUp && (
                <View style={styles.miniCard}><CardView card={h.player2FaceUp} faceUp /></View>
              )}
            </React.Fragment>
          ))}
          {inWar && war.player2.faceDownCards.map((_, i) => (
            <View key={`fd2-${i}`} style={styles.miniCard}><CardView card={null} faceUp={false} /></View>
          ))}
          <View style={styles.centerCardSlot} ref={measure('center2')} collapsable={false}>
            {inWar && war.player2.faceUpCard ? (
              <CardView card={war.player2.faceUpCard} faceUp />
            ) : !hideCenter && gameState.revealedCard2 ? (
              <CardView card={gameState.revealedCard2} faceUp />
            ) : (
              <View style={styles.emptySlot} />
            )}
          </View>
        </View>

        {/* Center info */}
        <View style={styles.centerInfo}>
          {inWar && (
            <Text style={styles.warLabel}>{t('games.war.war')}{war.depth > 1 ? ` x${war.depth}` : ''}</Text>
          )}
          <Text style={styles.roundText}>{t('games.war.round')} {gameState.currentRound}</Text>
        </View>

        {/* Player 1 cards */}
        <View style={styles.centerCardRow}>
          {inWar && war.originalCard1 && (
            <View style={styles.miniCard}><CardView card={war.originalCard1} faceUp /></View>
          )}
          {inWar && war.history.map((h, ri) => (
            <React.Fragment key={`h1-${ri}`}>
              {h.player1FaceDown.map((_, i) => (
                <View key={`h1fd-${ri}-${i}`} style={styles.miniCard}><CardView card={null} faceUp={false} /></View>
              ))}
              {h.player1FaceUp && (
                <View style={styles.miniCard}><CardView card={h.player1FaceUp} faceUp /></View>
              )}
            </React.Fragment>
          ))}
          {inWar && war.player1.faceDownCards.map((_, i) => (
            <View key={`fd1-${i}`} style={styles.miniCard}><CardView card={null} faceUp={false} /></View>
          ))}
          <View style={styles.centerCardSlot} ref={measure('center1')} collapsable={false}>
            {inWar && war.player1.faceUpCard ? (
              <CardView card={war.player1.faceUpCard} faceUp />
            ) : !hideCenter && gameState.revealedCard1 ? (
              <CardView card={gameState.revealedCard1} faceUp />
            ) : (
              <View style={styles.emptySlot} />
            )}
          </View>
        </View>
      </View>

      {/* Player 1 (bottom) */}
      <View style={styles.playerSection}>
        {isOnline && !gameState.isGameOver && (myPlayerId === 'player1' ? flip.player1Flipped : flip.player2Flipped) && (
          <Text style={styles.waitText}>ממתין ליריב...</Text>
        )}
        <View style={styles.playerRow}>
          <CardPile
            count={gameState.player1.deck.length}
            label={gameState.player1.name}
            onPress={p1CanFlip ? () => flipCard('player1') : undefined}
            disabled={!p1CanFlip}
          />
          <View ref={measure('won1')} collapsable={false}>
            <WonPile cards={gameState.player1.wonPile} />
            {winnerKey === 'player1' && flyingCards.map(fc => (
              <Animated.View key={fc.id} pointerEvents="none" style={[styles.flyingCard, { opacity: fc.opacity, transform: [{ translateX: fc.startX }, { translateY: fc.startY }] }]}>
                <CardView card={fc.card} faceUp />
              </Animated.View>
            ))}
          </View>
        </View>
      </View>

      {/* Game Over */}
      <Modal visible={gameState.isGameOver} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.gameOverText}>{t('games.war.gameOver')}</Text>
            <Text style={styles.winnerText}>
              {t('games.war.winner')}:{' '}
              {gameState.winner === 'player1' ? gameState.player1.name : gameState.player2.name}
            </Text>
            <TouchableOpacity style={styles.newGameButton} onPress={handleNewGame}>
              <Text style={styles.flipText}>{t('games.war.newGame')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backButton} onPress={() => { resetGame(); router.back(); }}>
              <Text style={styles.backText}>{t('common.back')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a6b3c',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderWidth: 12,
    borderColor: '#4a2c0a',
  },
  flyingCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 200,
  },
  playerSection: {
    alignItems: 'center',
    gap: 8,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  tableCenter: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 6,
  },
  centerCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  centerCardSlot: {
    alignItems: 'center',
  },
  miniCard: {
    transform: [{ scale: 0.55 }],
    marginHorizontal: -12,
  },
  emptySlot: {
    width: 80,
    height: 120,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    borderStyle: 'dashed',
  },
  centerInfo: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  warLabel: {
    fontSize: 18,
    color: '#f5e6a3',
    fontWeight: 'bold',
    marginBottom: 2,
  },
  roundText: {
    fontSize: 14,
    color: '#d4c9a8',
    fontWeight: '600',
  },
  resultText: {
    fontSize: 14,
    color: '#f5e6a3',
    fontWeight: '700',
    marginTop: 2,
  },
  waitText: {
    color: '#a8e6cf',
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
  },
  flipText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#14532d',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#c9a84c',
  },
  gameOverText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f5e6a3',
    marginBottom: 16,
  },
  winnerText: {
    fontSize: 22,
    color: '#fff',
    marginBottom: 30,
  },
  newGameButton: {
    backgroundColor: '#c9a84c',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
    marginBottom: 16,
  },
  backButton: {
    marginTop: 8,
  },
  backText: {
    color: '#a8e6cf',
    fontSize: 16,
  },
});
