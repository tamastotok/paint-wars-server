const {
  WIDTH,
  HEIGHT,
  TOTAL_CELLS,
  BRUSH_RADIUS,
  BASE_SPEED,
} = require('./config');

function createPlayer(info, num, x, y) {
  return {
    id: info.socket.id,
    userId: info.userId, // id of the account in the user service (null for a guest)
    guest: info.guest, // true = playing without an account, no save
    num: num, // 1 or 2 – painted cells are marked with this number
    name: info.name,
    color: info.color,
    x: x,
    y: y,
    keys: { w: false, a: false, s: false, d: false },
    speedUntil: 0,
    slowUntil: 0,
    frozenUntil: 0,
  };
}

// Painted area of the player in %
function getPercent(room, player) {
  const percent = (room.counts[player.num] / TOTAL_CELLS) * 100;
  return Math.round(percent * 10) / 10;
}

// Send player data to the clients
function publicPlayer(room, player, now) {
  return {
    id: player.id,
    num: player.num,
    name: player.name,
    guest: player.guest,
    color: player.color,
    x: player.x,
    y: player.y,
    percent: getPercent(room, player),
    effects: {
      speed: now < player.speedUntil,
      slow: now < player.slowUntil,
      frozen: now < player.frozenUntil,
    },
  };
}

function getSpeed(player, now) {
  if (now < player.frozenUntil) return 0;
  let speed = BASE_SPEED;
  if (now < player.speedUntil) speed = speed * 1.8;
  if (now < player.slowUntil) speed = speed * 0.5;
  return speed;
}

// Makes a direction vector length 1
function normalize(dx, dy) {
  const length = Math.hypot(dx, dy);
  if (length === 0) return { dx: 0, dy: 0 };
  return { dx: dx / length, dy: dy / length };
}

function movePlayer(player, now) {
  let dx = 0;
  let dy = 0;
  if (player.keys.w) dy -= 1;
  if (player.keys.s) dy += 1;
  if (player.keys.a) dx -= 1;
  if (player.keys.d) dx += 1;

  // the direction is normalized, so diagonal movement is not faster
  const dir = normalize(dx, dy);
  const speed = getSpeed(player, now);
  player.x += dir.dx * speed;
  player.y += dir.dy * speed;

  // keep the player inside the board
  player.x = Math.max(BRUSH_RADIUS, Math.min(WIDTH - BRUSH_RADIUS, player.x));
  player.y = Math.max(BRUSH_RADIUS, Math.min(HEIGHT - BRUSH_RADIUS, player.y));
}

module.exports = { createPlayer, getPercent, publicPlayer, movePlayer };
