import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { useGameStore } from '../src/store/gameStore';
import { QrScanner } from '../src/components/QrScanner';

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export default function LobbyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const {
    isHost,
    roomCode,
    connectionStatus,
    gameState,
    hostCreateRoom,
    clientJoinRoom,
  } = useGameStore();
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (gameState && connectionStatus === 'connected') {
      router.push('/game/war');
    }
  }, [gameState, connectionStatus, router]);

  useEffect(() => {
    if (isHost && connectionStatus === 'disconnected') {
      const code = generateRoomCode();
      hostCreateRoom(code).catch(() => setError('לא ניתן להתחבר'));
    }
  }, [isHost]);

  const connectionInfo = Platform.OS === 'web'
    ? `ws://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:3000`
    : 'BLE';

  const qrData = roomCode ? JSON.stringify({ room: roomCode, type: connectionInfo }) : '';

  const handleScan = useCallback((data: string) => {
    try {
      const parsed = JSON.parse(data);
      if (parsed.room) {
        setScanning(false);
        clientJoinRoom(parsed.room).catch(() => setError('לא ניתן להתחבר'));
      }
    } catch {
      setError('QR לא תקין');
    }
  }, [clientJoinRoom]);

  const handleManualJoin = () => {
    if (manualCode.length < 4) return;
    clientJoinRoom(manualCode.toUpperCase()).catch(() => setError('לא ניתן להתחבר'));
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {isHost ? (
        <>
          <Text style={styles.title}>{t('lobby.waitingTitle')}</Text>
          <Text style={styles.codeLabel}>{t('lobby.roomCode')}</Text>
          <Text style={styles.code}>{roomCode}</Text>

          {qrData !== '' && (
            <View style={styles.qrContainer}>
              <QRCode value={qrData} size={200} bgColor="#1a1a2e" fgColor="#e94560" />
            </View>
          )}

          <Text style={styles.hint}>
            {Platform.OS === 'web' ? 'השחקן השני צריך לסרוק את הקוד' : 'חיבור BLE — השחקן השני יסרוק'}
          </Text>
          <Text style={styles.statusText}>
            {connectionStatus === 'connecting' ? t('lobby.connecting') : ''}
          </Text>
        </>
      ) : (
        <>
          {scanning ? (
            <>
              <Text style={styles.title}>סרוק את ה-QR של המארח</Text>
              <QrScanner onScan={handleScan} active={scanning} />
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setScanning(false)}>
                <Text style={styles.secondaryText}>הזן קוד ידנית</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity style={styles.button} onPress={() => setScanning(true)}>
                <Text style={styles.buttonText}>סרוק QR</Text>
              </TouchableOpacity>

              <Text style={styles.orText}>— או —</Text>

              <Text style={styles.title}>{t('lobby.enterCode')}</Text>
              <TextInput
                style={styles.input}
                value={manualCode}
                onChangeText={setManualCode}
                placeholder="ABCD"
                placeholderTextColor="#666"
                autoCapitalize="characters"
                maxLength={4}
              />
              <TouchableOpacity style={styles.button} onPress={handleManualJoin}>
                <Text style={styles.buttonText}>{t('lobby.join')}</Text>
              </TouchableOpacity>
            </>
          )}

          {connectionStatus === 'connecting' && (
            <Text style={styles.statusText}>{t('lobby.connecting')}</Text>
          )}
        </>
      )}

      {error !== '' && <Text style={styles.errorText}>{error}</Text>}

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>{t('lobby.back')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 20,
    paddingVertical: 60,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#eee',
    marginBottom: 20,
    textAlign: 'center',
  },
  codeLabel: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 8,
  },
  code: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#e94560',
    letterSpacing: 8,
    marginBottom: 20,
  },
  qrContainer: {
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    marginBottom: 16,
  },
  hint: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 8,
  },
  orText: {
    color: '#666',
    fontSize: 16,
    marginVertical: 20,
  },
  input: {
    backgroundColor: '#16213e',
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e94560',
    width: 200,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#e94560',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 12,
    marginBottom: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  secondaryText: {
    color: '#e94560',
    fontSize: 16,
  },
  statusText: {
    color: '#2ecc71',
    fontSize: 16,
    marginTop: 16,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 16,
  },
  backButton: {
    marginTop: 30,
  },
  backText: {
    color: '#aaa',
    fontSize: 16,
  },
});
