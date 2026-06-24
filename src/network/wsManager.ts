import { GameState } from '../engine/types';
import { encodeMessage, decodeMessage, createStateUpdate, createPlayCard, createFlipCard } from './protocol';

type ConnectionCallback = () => void;
type StateCallback = (state: GameState) => void;
type ActionCallback = (action: string) => void;

export class WsManager {
  private ws: WebSocket | null = null;
  private serverUrl: string;
  private role: 'host' | 'client';
  private seq = 0;

  private onConnectedCb: ConnectionCallback | null = null;
  private onClientJoinedCb: ConnectionCallback | null = null;
  private onStateUpdateCb: StateCallback | null = null;
  private onClientActionCb: ActionCallback | null = null;
  private onDisconnectCb: ConnectionCallback | null = null;

  constructor(serverUrl: string, role: 'host' | 'client') {
    this.serverUrl = serverUrl;
    this.role = role;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.serverUrl);

      this.ws.onopen = () => {
        resolve();
      };

      this.ws.onerror = () => {
        reject(new Error('WebSocket connection failed'));
      };

      this.ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        if (msg.action === 'ROOM_CREATED' || msg.action === 'JOINED') {
          this.onConnectedCb?.();
        }

        if (msg.action === 'CLIENT_JOINED') {
          this.onClientJoinedCb?.();
        }

        if (msg.action === 'PEER_DISCONNECTED') {
          this.onDisconnectCb?.();
        }

        if (msg.action === 'GAME_MESSAGE') {
          const decoded = decodeMessage(msg.data);
          if (!decoded) return;

          if (decoded.type === 'STATE_UPDATE' && this.onStateUpdateCb) {
            this.onStateUpdateCb(decoded.payload as GameState);
          }
          if (decoded.type === 'PLAY_CARD' && this.onClientActionCb) {
            this.onClientActionCb('PLAY_CARD');
          }
          if (decoded.type === 'FLIP_CARD' && this.onClientActionCb) {
            const p = (decoded.payload as { playerId: string }).playerId;
            this.onClientActionCb(`FLIP:${p}`);
          }
        }
      };

      this.ws.onclose = () => {
        this.onDisconnectCb?.();
      };
    });
  }

  createRoom(roomCode: string): void {
    this.send({ action: 'CREATE_ROOM', roomCode });
  }

  joinRoom(roomCode: string): void {
    this.send({ action: 'JOIN_ROOM', roomCode });
  }

  broadcastState(state: GameState): void {
    const msg = createStateUpdate(state, this.seq++);
    this.send({ action: 'GAME_MESSAGE', data: encodeMessage(msg) });
  }

  sendPlayCard(playerId: string): void {
    const msg = createPlayCard(playerId, this.seq++);
    this.send({ action: 'GAME_MESSAGE', data: encodeMessage(msg) });
  }

  sendFlipCard(playerId: string): void {
    const msg = createFlipCard(playerId, this.seq++);
    this.send({ action: 'GAME_MESSAGE', data: encodeMessage(msg) });
  }

  onConnected(cb: ConnectionCallback): void {
    this.onConnectedCb = cb;
  }

  onClientJoined(cb: ConnectionCallback): void {
    this.onClientJoinedCb = cb;
  }

  onStateUpdate(cb: StateCallback): void {
    this.onStateUpdateCb = cb;
  }

  onClientAction(cb: ActionCallback): void {
    this.onClientActionCb = cb;
  }

  onDisconnect(cb: ConnectionCallback): void {
    this.onDisconnectCb = cb;
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
  }

  private send(data: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }
}
