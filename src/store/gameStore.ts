import { create } from 'zustand';
import { GameState } from '../engine/types';
import { createGame, flipCardForPlayer } from '../engine/war';
import { ConnectionManager, createHostConnection, createClientConnection } from '../network/connectionManager';

interface GameStore {
  gameState: GameState | null;
  isHost: boolean;
  isOnline: boolean;
  roomCode: string | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected';
  connection: ConnectionManager | null;
  myPlayerId: string;

  startLocalGame: () => void;
  flipCard: (playerId?: string) => void;
  resetGame: () => void;
  setRoomCode: (code: string) => void;
  setIsHost: (isHost: boolean) => void;
  setConnectionStatus: (status: GameStore['connectionStatus']) => void;
  setGameState: (state: GameState) => void;

  hostCreateRoom: (roomCode: string) => Promise<void>;
  clientJoinRoom: (roomCode: string) => Promise<void>;
  disconnect: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  gameState: null,
  isHost: false,
  isOnline: false,
  roomCode: null,
  connectionStatus: 'disconnected',
  connection: null,
  myPlayerId: 'player1',

  startLocalGame: () => {
    const game = createGame('שחקן 1', 'שחקן 2');
    set({ gameState: game, isOnline: false, myPlayerId: 'player1' });
  },

  flipCard: (playerId?: string) => {
    const { gameState, isOnline, connection, myPlayerId } = get();
    if (!gameState || gameState.isGameOver) return;

    const pid = playerId ?? myPlayerId;

    if (isOnline) {
      if (!connection) return;
      if (pid !== myPlayerId) return;
      const { isHost } = get();
      if (isHost) {
        const next = flipCardForPlayer(gameState, pid);
        set({ gameState: next });
        connection.broadcastState(next);
      } else {
        connection.sendFlipCard(pid);
      }
      return;
    }

    const next = flipCardForPlayer(gameState, pid);
    set({ gameState: next });
  },

  resetGame: () => {
    get().disconnect();
    set({ gameState: null, isOnline: false, connectionStatus: 'disconnected', roomCode: null });
  },

  setRoomCode: (code) => set({ roomCode: code }),
  setIsHost: (isHost) => set({ isHost }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setGameState: (state) => set({ gameState: state }),

  hostCreateRoom: async (roomCode: string) => {
    set({ connectionStatus: 'connecting', roomCode, isHost: true, isOnline: true, myPlayerId: 'player1' });

    try {
      const conn = await createHostConnection(roomCode, {
        onConnected: () => set({ connectionStatus: 'connected' }),
        onClientJoined: () => {
          const game = createGame('מארח', 'אורח');
          set({ gameState: game });
          conn.broadcastState(game);
        },
        onClientAction: (action: string) => {
          if (action.startsWith('FLIP:')) {
            const pid = action.split(':')[1];
            if (pid !== 'player2') return;
            const { gameState } = get();
            if (!gameState || gameState.isGameOver) return;
            const next = flipCardForPlayer(gameState, pid);
            set({ gameState: next });
            conn.broadcastState(next);
          }
        },
        onStateUpdate: () => {},
        onDisconnect: () => set({ connectionStatus: 'disconnected' }),
      });

      set({ connection: conn });
    } catch {
      set({ connectionStatus: 'disconnected', isOnline: false });
      throw new Error('Connection failed');
    }
  },

  clientJoinRoom: async (target: string) => {
    set({ connectionStatus: 'connecting', roomCode: target, isHost: false, isOnline: true, myPlayerId: 'player2' });

    try {
      const conn = await createClientConnection(target, {
        onConnected: () => set({ connectionStatus: 'connected' }),
        onClientJoined: () => {},
        onClientAction: () => {},
        onStateUpdate: (state: GameState) => set({ gameState: state }),
        onDisconnect: () => set({ connectionStatus: 'disconnected' }),
      });

      set({ connection: conn });
    } catch {
      set({ connectionStatus: 'disconnected', isOnline: false });
      throw new Error('Connection failed');
    }
  },

  disconnect: () => {
    const { connection } = get();
    connection?.disconnect();
    set({ connection: null });
  },
}));
