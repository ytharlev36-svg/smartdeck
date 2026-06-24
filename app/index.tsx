import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../src/store/gameStore';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { setIsHost, startLocalGame } = useGameStore();

  const handleCreateRoom = () => {
    setIsHost(true);
    router.push('/lobby');
  };

  const handleJoinRoom = () => {
    setIsHost(false);
    router.push('/lobby');
  };

  const handleLocalPlay = () => {
    startLocalGame();
    router.push('/game/war');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('home.title')}</Text>
      <Text style={styles.subtitle}>{t('home.subtitle')}</Text>

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.button} onPress={handleCreateRoom}>
          <Text style={styles.buttonText}>{t('home.createRoom')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleJoinRoom}>
          <Text style={styles.buttonText}>{t('home.joinRoom')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.localButton]} onPress={handleLocalPlay}>
          <Text style={styles.buttonText}>{t('home.localPlay')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#e94560',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#eee',
    marginBottom: 60,
  },
  buttons: {
    width: '100%',
    maxWidth: 300,
    gap: 16,
  },
  button: {
    backgroundColor: '#e94560',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  localButton: {
    backgroundColor: '#0f3460',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
