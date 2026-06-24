import { GameState } from '../engine/types';
import { createBleManager, BleManager, BleDevice } from './ble';
import { decodeMessage, createPlayCard, encodeMessage } from './protocol';

export class ClientManager {
  private ble: BleManager;
  private hostDeviceId: string | null = null;
  private seq = 0;
  private onStateUpdate: ((state: GameState) => void) | null = null;

  constructor() {
    this.ble = createBleManager();
  }

  async scanForRooms(onRoomFound: (device: BleDevice) => void): Promise<void> {
    await this.ble.startScanning(onRoomFound);
  }

  stopScanning(): void {
    this.ble.stopScanning();
  }

  async connectToHost(deviceId: string): Promise<void> {
    const connection = await this.ble.connect(deviceId);
    this.hostDeviceId = connection.deviceId;

    this.ble.onReceive((data) => {
      const msg = decodeMessage(data);
      if (msg && msg.type === 'STATE_UPDATE' && this.onStateUpdate) {
        this.onStateUpdate(msg.payload as GameState);
      }
    });
  }

  async sendPlayCard(playerId: string): Promise<void> {
    if (!this.hostDeviceId) return;
    const msg = createPlayCard(playerId, this.seq++);
    await this.ble.send(this.hostDeviceId, encodeMessage(msg));
  }

  setOnStateUpdate(callback: (state: GameState) => void): void {
    this.onStateUpdate = callback;
  }

  async disconnect(): Promise<void> {
    if (this.hostDeviceId) {
      await this.ble.disconnect(this.hostDeviceId);
      this.hostDeviceId = null;
    }
  }
}
