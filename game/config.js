// Game settings
const WIDTH = 800; // board width (px)
const HEIGHT = 500; // board height (px)
const CELL = 10; // size of one paintable cell (px)
const COLS = WIDTH / CELL;
const ROWS = HEIGHT / CELL;
const TOTAL_CELLS = COLS * ROWS;

const BRUSH_RADIUS = 18; // the brush paints in a circle of this radius (px)
const BASE_SPEED = 4; // px / tick
const TICK_MS = 1000 / 30; // 30 updates per second
const GAME_TIME = 60; // seconds
const POWERUP_EVERY = 15; // a power up appears every N seconds
const COUNTDOWN = 3; // countdown before the match starts (seconds)
const PICKUP_DISTANCE = 30; // how close a player must get to pick up a power up

const POWERUP_TYPES = ['slow', 'speed', 'freeze'];

// The same 7 colors as on the client
const COLORS = [
  '#e53935',
  '#fb8c00',
  '#fdd835',
  '#43a047',
  '#1e88e5',
  '#8e24aa',
  '#ec407a',
];

module.exports = {
  WIDTH,
  HEIGHT,
  CELL,
  COLS,
  ROWS,
  TOTAL_CELLS,
  BRUSH_RADIUS,
  BASE_SPEED,
  TICK_MS,
  GAME_TIME,
  POWERUP_EVERY,
  COUNTDOWN,
  PICKUP_DISTANCE,
  POWERUP_TYPES,
  COLORS,
};
