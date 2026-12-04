const { WIDTH, HEIGHT, POWERUP_TYPES, PICKUP_DISTANCE } = require('./config');

let powerupIdCounter = 1;

// Puts a random power up at a random place on the board
function spawnPowerup(room) {
  const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
  const margin = 40;
  room.powerups.push({
    id: powerupIdCounter++,
    type: type,
    x: margin + Math.random() * (WIDTH - margin * 2),
    y: margin + Math.random() * (HEIGHT - margin * 2),
  });
}

function applyPowerup(io, room, player, type, now) {
  const opponent = room.players.find((p) => p.id !== player.id);

  if (type === 'speed') {
    player.speedUntil = now + 5000; // 5s speed boost
  } else if (type === 'slow') {
    opponent.slowUntil = now + 5000; // 5s slowdown for the opponent
  } else if (type === 'freeze') {
    opponent.frozenUntil = now + 3000; // the opponent freezes for 3s
  }

  io.to(room.id).emit('powerupTaken', {
    name: player.name,
    color: player.color,
    type: type,
  });
}

// Checks whether a player picked up a power up
function checkPickups(io, room, now) {
  const remaining = [];

  room.powerups.forEach((powerup) => {
    const picker = room.players.find(
      (p) => Math.hypot(p.x - powerup.x, p.y - powerup.y) < PICKUP_DISTANCE,
    );
    if (picker) {
      applyPowerup(io, room, picker, powerup.type, now);
    } else {
      remaining.push(powerup);
    }
  });

  room.powerups = remaining;
}

module.exports = { spawnPowerup, checkPickups };
