import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface QrScannerProps {
  onScan: (data: string) => void;
  active: boolean;
}

export function QrScanner({ onScan, active }: QrScannerProps) {
  const scannerRef = useRef<HTMLDivElement | null>(null);
  const html5QrRef = useRef<unknown>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !active) return;

    let stopped = false;

    (async () => {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (stopped) return;

      const scanner = new Html5Qrcode('qr-reader');
      html5QrRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            onScan(decodedText);
            scanner.stop().catch(() => {});
          },
          () => {}
        );
      } catch (err) {
        console.warn('QR scanner error:', err);
      }
    })();

    return () => {
      stopped = true;
      const scanner = html5QrRef.current as { stop: () => Promise<void> } | null;
      scanner?.stop().catch(() => {});
    };
  }, [active, onScan]);

  if (Platform.OS !== 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>סורק QR זמין רק בדפדפן</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <div id="qr-reader" ref={scannerRef as React.RefObject<HTMLDivElement>} style={{ width: 300 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  text: {
    color: '#aaa',
    fontSize: 14,
  },
});
