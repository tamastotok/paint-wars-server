const { CELL, COLS, ROWS, BRUSH_RADIUS } = require('./config');

// Paints the cells around the brush and puts the changes into the changes array
function paintAround(room, player, changes) {
  const minCol = Math.max(0, Math.floor((player.x - BRUSH_RADIUS) / CELL));
  const maxCol = Math.min(
    COLS - 1,
    Math.floor((player.x + BRUSH_RADIUS) / CELL),
  );
  const minRow = Math.max(0, Math.floor((player.y - BRUSH_RADIUS) / CELL));
  const maxRow = Math.min(
    ROWS - 1,
    Math.floor((player.y + BRUSH_RADIUS) / CELL),
  );

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const cellX = col * CELL + CELL / 2;
      const cellY = row * CELL + CELL / 2;
      const dist = Math.hypot(cellX - player.x, cellY - player.y);

      if (dist <= BRUSH_RADIUS) {
        const index = row * COLS + col;
        const oldOwner = room.grid[index];
        if (oldOwner !== player.num) {
          room.counts[oldOwner]--;
          room.counts[player.num]++;
          room.grid[index] = player.num;
          changes.push([index, player.num]);
        }
      }
    }
  }
}

module.exports = { paintAround };
