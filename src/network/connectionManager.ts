import { Platform } from 'react-native';
import { GameState } from '../engine/types';
import { encodeMessage, decodeMessage, createStateUpdate, createFlipCard } from './protocol';

export interface ConnectionCallbacks {
  onConnected: () => void;
  onClientJoined: () => void;
  onStateUpdate: (state: GameState) => void;
  onClientAction: (action: string) => void;
  onDisconnect: () => void;
}

export interface ConnectionManager {
  broadcastState: (state: GameState) => Promise<void>;
  sendFlipCard: (playerId: string) => Promise<void>;
  disconnect: () => Promise<void>;
}

export async function createHostConnection(
  roomCode: string,
  callbacks: ConnectionCallbacks
): Promise<ConnectionManager> {
  if (Platform.OS === 'web') {
    return createWebSocketHost(roomCode, callbacks);
  }
  return createBleHost(roomCode, callbacks);
}

export async function createClientConnection(
  target: string,
  callbacks: ConnectionCallbacks
): Promise<ConnectionManager> {
  if (Platform.OS === 'web') {
    return createWebSocketClient(target, callbacks);
  }
  return createBleClient(target, callbacks);
}

let seq = 0;

async function createBleHost(roomCode: string, cb: ConnectionCallbacks): Promise<ConnectionManager> {
  const { BlePeripheral } = await import('./ble');
  const peripheral = new BlePeripheral();

  peripheral.onData((data) => {
    const msg = decodeMessage(data);
    if (!msg) return;
    if (msg.type === 'FLIP_CARD') {
      const p = (msg.payload as { playerId: string }).playerId;
      cb.onClientAction(`FLIP:${p}`);
    }
    if (msg.type === 'PLAYER_JOIN') {
      cb.onClientJoined();
    }
  });

  await peripheral.startAdvertising(roomCode);
  cb.onConnected();

  return {
    broadcastState: async (state) => {
      const msg = createStateUpdate(state, seq++);
      await peripheral.send(encodeMessage(msg));
    },
    sendFlipCard: async () => {},
    disconnect: async () => {
      await peripheral.stopAdvertising();
    },
  };
}

async function createBleClient(deviceId: string, cb: ConnectionCallbacks): Promise<ConnectionManager> {
  const { BleCentral } = await import('./ble');
  const central = new BleCentral();

  central.onData((data) => {
    const msg = decodeMessage(data);
    if (!msg) return;
    if (msg.type === 'STATE_UPDATE') {
      cb.onStateUpdate(msg.payload as GameState);
    }
  });

  await central.connect(deviceId);
  cb.onConnected();

  const joinMsg = createFlipCard('__JOIN__', 0);
  await central.send(encodeMessage({ ...joinMsg, type: 'PLAYER_JOIN' }));

  return {
    broadcastState: async () => {},
    sendFlipCard: async (playerId) => {
      const msg = createFlipCard(playerId, seq++);
      await central.send(encodeMessage(msg));
    },
    disconnect: async () => {
      await central.disconnect();
      central.destroy();
    },
  };
}

async function createWebSocketHost(roomCode: string, cb: ConnectionCallbacks): Promise<ConnectionManager> {
  const { WsManager } = await import('./wsManager');

  const serverUrl = typeof window !== 'undefined' && window.location
    ? `ws://${window.location.hostname}:3000`
    : 'ws://localhost:3000';

  const ws = new WsManager(serverUrl, 'host');

  ws.onConnected(() => cb.onConnected());
  ws.onClientJoined(() => cb.onClientJoined());
  ws.onClientAction((action) => cb.onClientAction(action));
  ws.onDisconnect(() => cb.onDisconnect());

  await ws.connect();
  ws.createRoom(roomCode);

  return {
    broadcastState: async (state) => ws.broadcastState(state),
    sendFlipCard: async () => {},
    disconnect: async () => ws.disconnect(),
  };
}

async function createWebSocketClient(roomCode: string, cb: ConnectionCallbacks): Promise<ConnectionManager> {
  const { WsManager } = await import('./wsManager');

  const serverUrl = typeof window !== 'undefined' && window.location
    ? `ws://${window.location.hostname}:3000`
    : 'ws://localhost:3000';

  const ws = new WsManager(serverUrl, 'client');

  ws.onConnected(() => cb.onConnected());
  ws.onStateUpdate((state) => cb.onStateUpdate(state));
  ws.onDisconnect(() => cb.onDisconnect());

  await ws.connect();
  ws.joinRoom(roomCode);

  return {
    broadcastState: async () => {},
    sendFlipCard: async (playerId) => ws.sendFlipCard(playerId),
    disconnect: async () => ws.disconnect(),
  };
}
