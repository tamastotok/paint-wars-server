const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const { PORT, CLIENT_URL } = require('./config');
const { COLORS } = require('./game/config');
const { playerRooms } = require('./game/rooms');
const { startGame, endGame } = require('./game/game');
const { getUserFromToken } = require('./services/userService');

const allowedOrigins = CLIENT_URL === '*' ? '*' : CLIENT_URL.split(',');

// Server setup
const app = express();
app.use(cors({ origin: allowedOrigins }));

app.get('/', (req, res) => {
  res.send('Festő párbaj szerver fut!');
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins },
});

// The player who is waiting for an opponent: { socket, userId, name, guest, color }
let waitingPlayer = null;

// Who is searching for a match (logged-in player (token) or guest (guestName)).
// Returns { userId, name, guest }, or null if an error message was sent to the player.
async function identifyPlayer(socket, data) {
  // guest: plays with the typed name, nothing is saved (works even if the user service is down)
  if (data && data.guest) {
    let name = String(data.guestName || '')
      .trim()
      .slice(0, 15);
    if (!name) name = 'Vendég';
    return { userId: null, name: name, guest: true };
  }

  // logged in: the user service tells us the name (it does not come from the client)
  const result = await getUserFromToken(data && data.token);
  if (result.error) {
    // bad token: log in again / service problem: just show the message in the menu
    socket.emit(result.badToken ? 'authError' : 'searchError', result.error);
    return null;
  }
  return { userId: result.user.id, name: result.user.username, guest: false };
}

// Socket events
io.on('connection', (socket) => {
  console.log('Connected:', socket.id);

  socket.on('findMatch', async (data) => {
    if (playerRooms[socket.id]) return; // already in a game

    const player = await identifyPlayer(socket, data);
    if (!player) return; // the error message was already sent

    // while we were waiting for the user service, the player may have left or started a game
    if (!socket.connected || playerRooms[socket.id]) return;

    const color = data && COLORS.includes(data.color) ? data.color : COLORS[0];
    const info = { socket: socket, ...player, color: color };

    if (
      waitingPlayer &&
      waitingPlayer.socket.id !== socket.id &&
      waitingPlayer.socket.connected
    ) {
      // the same account can not play against itself (e.g. from two browser tabs)
      if (player.userId && waitingPlayer.userId === player.userId) {
        socket.emit(
          'searchError',
          'Ezzel a fiókkal már keresel meccset egy másik ablakban.',
        );
        return;
      }
      const opponent = waitingPlayer;
      waitingPlayer = null;
      startGame(io, opponent, info);
    } else {
      waitingPlayer = info;
      socket.emit('waiting');
    }
  });

  socket.on('cancelSearch', () => {
    if (waitingPlayer && waitingPlayer.socket.id === socket.id) {
      waitingPlayer = null;
    }
  });

  socket.on('keys', (keys) => {
    const room = playerRooms[socket.id];
    if (!room || !keys) return;
    const player = room.players.find((p) => p.id === socket.id);
    player.keys = { w: !!keys.w, a: !!keys.a, s: !!keys.s, d: !!keys.d };
  });

  socket.on('disconnect', () => {
    console.log('Disconnected:', socket.id);
    if (waitingPlayer && waitingPlayer.socket.id === socket.id) {
      waitingPlayer = null;
    }
    const room = playerRooms[socket.id];
    if (room) {
      endGame(io, room, 'disconnect', socket.id);
    }
  });
});

server.listen(PORT, () => {
  console.log('Server is running at: http://localhost:' + PORT);
});
