const {
  WIDTH,
  HEIGHT,
  CELL,
  COLS,
  ROWS,
  TOTAL_CELLS,
  TICK_MS,
  GAME_TIME,
  POWERUP_EVERY,
  COUNTDOWN,
  COLORS,
} = require('./config');
const { playerRooms } = require('./rooms');
const {
  createPlayer,
  getPercent,
  publicPlayer,
  movePlayer,
} = require('./player');
const { paintAround } = require('./paint');
const { spawnPowerup, checkPickups } = require('./powerups');
const { saveMatch } = require('../services/userService');

// One step of the game (runs 30 times per second)
function tick(io, room) {
  const now = Date.now();
  const elapsed = (now - room.startTime) / 1000;
  const changes = [];

  room.players.forEach((player) => {
    movePlayer(player, now);
    paintAround(room, player, changes);
  });

  // a power up appears at 15, 30 and 45 seconds
  if (elapsed >= room.nextPowerupAt && room.nextPowerupAt < GAME_TIME) {
    spawnPowerup(room);
    room.nextPowerupAt += POWERUP_EVERY;
  }

  checkPickups(io, room, now);

  const timeLeft = Math.max(0, GAME_TIME - elapsed);

  io.to(room.id).emit('state', {
    timeLeft: timeLeft,
    players: room.players.map((p) => publicPlayer(room, p, now)),
    powerups: room.powerups,
    changes: changes,
  });

  if (timeLeft <= 0) {
    endGame(io, room, 'time', null);
  }
}

function startGame(io, first, second) {
  // if both chose the same color, the second player gets a different one
  if (second.color === first.color) {
    second.color = COLORS.find((c) => c !== first.color);
  }

  const room = {
    id: 'room-' + first.socket.id + '-' + second.socket.id,
    players: [
      createPlayer(first, 1, 100, HEIGHT / 2),
      createPlayer(second, 2, WIDTH - 100, HEIGHT / 2),
    ],
    grid: new Array(TOTAL_CELLS).fill(0), // 0 = empty, 1 = player 1, 2 = player 2
    counts: [TOTAL_CELLS, 0, 0], // number of cells: empty, player 1, player 2
    powerups: [],
    startTime: 0,
    nextPowerupAt: POWERUP_EVERY,
    interval: null,
    timeout: null,
    ended: false,
  };

  first.socket.join(room.id);
  second.socket.join(room.id);
  playerRooms[first.socket.id] = room;
  playerRooms[second.socket.id] = room;

  const now = Date.now();
  io.to(room.id).emit('matchFound', {
    width: WIDTH,
    height: HEIGHT,
    cell: CELL,
    cols: COLS,
    rows: ROWS,
    gameTime: GAME_TIME,
    countdown: COUNTDOWN,
    players: room.players.map((p) => publicPlayer(room, p, now)),
  });

  // Match starts after a short countdown
  room.timeout = setTimeout(() => {
    room.startTime = Date.now();
    room.interval = setInterval(() => tick(io, room), TICK_MS);
  }, COUNTDOWN * 1000);
}

function endGame(io, room, reason, leaverId) {
  if (room.ended) return;
  room.ended = true;

  clearInterval(room.interval);
  clearTimeout(room.timeout);

  const [p1, p2] = room.players;
  let winner = null;

  if (reason === 'disconnect') {
    winner = room.players.find((p) => p.id !== leaverId);
  } else if (room.counts[1] > room.counts[2]) {
    winner = p1;
  } else if (room.counts[2] > room.counts[1]) {
    winner = p2;
  }

  io.to(room.id).emit('gameOver', {
    reason: reason,
    winnerId: winner ? winner.id : null,
    winnerName: winner ? winner.name : null,
    results: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      guest: p.guest,
      color: p.color,
      percent: getPercent(room, p),
    })),
  });

  io.in(room.id).socketsLeave(room.id);
  delete playerRooms[p1.id];
  delete playerRooms[p2.id];

  saveResult(io, room, reason, winner);
}

// Sends the result to the user service.
function saveResult(io, room, reason, winner) {
  const registered = room.players.filter((p) => !p.guest);
  if (registered.length === 0) return; // two guests: nothing to save

  const match = {
    reason: reason,
    players: room.players.map((p) => ({
      userId: p.userId,
      name: p.name,
      percent: getPercent(room, p),
      result: winner === null ? 'draw' : winner === p ? 'win' : 'loss',
    })),
  };

  // if the user service is down, it gives back false
  saveMatch(match).then((saved) => {
    registered.forEach((p) => io.to(p.id).emit('matchSaved', { saved: saved }));
  });
}

module.exports = { startGame, endGame };
