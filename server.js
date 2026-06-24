const { WebSocketServer } = require('ws');

const PORT = 3000;
const rooms = new Map();

const wss = new WebSocketServer({ port: PORT });

wss.on('connection', (ws) => {
  let currentRoom = null;
  let role = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.action === 'CREATE_ROOM') {
      const code = msg.roomCode;
      rooms.set(code, { host: ws, client: null, code });
      currentRoom = code;
      role = 'host';
      ws.send(JSON.stringify({ action: 'ROOM_CREATED', roomCode: code }));
      console.log(`Room ${code} created`);
    }

    if (msg.action === 'JOIN_ROOM') {
      const room = rooms.get(msg.roomCode);
      if (!room) {
        ws.send(JSON.stringify({ action: 'ERROR', message: 'Room not found' }));
        return;
      }
      room.client = ws;
      currentRoom = msg.roomCode;
      role = 'client';
      ws.send(JSON.stringify({ action: 'JOINED', roomCode: msg.roomCode }));
      if (room.host && room.host.readyState === 1) {
        room.host.send(JSON.stringify({ action: 'CLIENT_JOINED' }));
      }
      console.log(`Client joined room ${msg.roomCode}`);
    }

    if (msg.action === 'GAME_MESSAGE') {
      const room = rooms.get(currentRoom);
      if (!room) return;
      const target = role === 'host' ? room.client : room.host;
      if (target && target.readyState === 1) {
        target.send(JSON.stringify({ action: 'GAME_MESSAGE', data: msg.data }));
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      const room = rooms.get(currentRoom);
      if (room) {
        const other = role === 'host' ? room.client : room.host;
        if (other && other.readyState === 1) {
          other.send(JSON.stringify({ action: 'PEER_DISCONNECTED' }));
        }
        if (role === 'host') {
          rooms.delete(currentRoom);
          console.log(`Room ${currentRoom} closed`);
        }
      }
    }
  });
});

console.log(`SmartDeck WebSocket server running on ws://localhost:${PORT}`);
console.log('Share your local IP for other devices on the same network.');
const os = require('os');
const nets = os.networkInterfaces();
for (const name of Object.keys(nets)) {
  for (const net of nets[name]) {
    if (net.family === 'IPv4' && !net.internal) {
      console.log(`  ws://${net.address}:${PORT}`);
    }
  }
}
