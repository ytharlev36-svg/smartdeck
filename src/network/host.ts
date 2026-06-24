import { GameState } from '../engine/types';
import { createBleManager, BleManager } from './ble';
import { createStateUpdate, encodeMessage, decodeMessage } from './protocol';

export class HostManager {
  private ble: BleManager;
  private clientDeviceId: string | null = null;
  private seq = 0;
  private roomCode: string;
  private onClientAction: ((action: string) => void) | null = null;

  constructor(roomCode: string) {
    this.roomCode = roomCode;
    this.ble = createBleManager();
  }

  async startAdvertising(): Promise<void> {
    await this.ble.startAdvertising(this.roomCode);
    this.ble.onReceive((data) => {
      const msg = decodeMessage(data);
      if (msg && msg.type === 'PLAY_CARD' && this.onClientAction) {
        this.onClientAction('PLAY_CARD');
      }
    });
  }

  async broadcastState(state: GameState): Promise<void> {
    if (!this.clientDeviceId) return;
    const msg = createStateUpdate(state, this.seq++);
    await this.ble.send(this.clientDeviceId, encodeMessage(msg));
  }

  setOnClientAction(callback: (action: string) => void): void {
    this.onClientAction = callback;
  }

  async disconnect(): Promise<void> {
    if (this.clientDeviceId) {
      await this.ble.disconnect(this.clientDeviceId);
      this.clientDeviceId = null;
    }
  }
}
