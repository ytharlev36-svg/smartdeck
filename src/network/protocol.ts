import { GameState } from '../engine/types';

export type MessageType = 'STATE_UPDATE' | 'PLAY_CARD' | 'FLIP_CARD' | 'GAME_START' | 'PLAYER_JOIN' | 'ACK';

export interface NetworkMessage {
  type: MessageType;
  payload: unknown;
  timestamp: number;
  seq: number;
}

export function createMessage(type: MessageType, payload: unknown, seq: number): NetworkMessage {
  return { type, payload, timestamp: Date.now(), seq };
}

export function encodeMessage(msg: NetworkMessage): string {
  return JSON.stringify(msg);
}

export function decodeMessage(data: string): NetworkMessage | null {
  try {
    const parsed = JSON.parse(data);
    if (parsed && typeof parsed.type === 'string' && typeof parsed.seq === 'number') {
      return parsed as NetworkMessage;
    }
    return null;
  } catch {
    return null;
  }
}

export function createStateUpdate(state: GameState, seq: number): NetworkMessage {
  return createMessage('STATE_UPDATE', state, seq);
}

export function createPlayCard(playerId: string, seq: number): NetworkMessage {
  return createMessage('PLAY_CARD', { playerId }, seq);
}

export function createFlipCard(playerId: string, seq: number): NetworkMessage {
  return createMessage('FLIP_CARD', { playerId }, seq);
}
