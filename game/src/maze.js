'use strict';
/* Maze generation: recursive backtracker + extra loops whose openings
   become paper gates. Gates only ever sit on loop openings, so a closed
   gate can never seal off the only route to the torii. */
window.PCG = window.PCG || {};

PCG.generateMaze = function generateMaze(levelIndex, seed) {
  const spec = PCG.LEVELS[levelIndex];
  const rng = PCG.makeRng(seed * 7919 + levelIndex * 104729 + 17);
  const cols = spec.cols, rows = spec.rows;
  const tw = cols * 2 + 1, th = rows * 2 + 1;
  const wall = [];
  for (let y = 0; y < th; y++) { wall.push(new Array(tw).fill(true)); }

  const seen = new Set(['0,0']);
  const stack = [{ cx: 0, cy: 0 }];
  wall[1][1] = false;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = cur.cx + dx, ny = cur.cy + dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(nx + ',' + ny)) options.push([dx, dy, nx, ny]);
    }
    if (!options.length) { stack.pop(); continue; }
    const pick = options[Math.floor(rng() * options.length)];
    wall[cur.cy * 2 + 1 + pick[1]][cur.cx * 2 + 1 + pick[0]] = false;
    wall[pick[3] * 2 + 1][pick[2] * 2 + 1] = false;
    seen.add(pick[2] + ',' + pick[3]);
    stack.push({ cx: pick[2], cy: pick[3] });
  }

  // Extra loops: knock through some interior walls; a share become gates.
  const gates = new Map(); // "x,y" -> {x,y,parity}
  let loops = 0;
  const loopTarget = Math.floor(cols * rows / 7);
  let guard = 0;
  while (loops < loopTarget && guard++ < 4000) {
    const x = 1 + Math.floor(rng() * (tw - 2));
    const y = 1 + Math.floor(rng() * (th - 2));
    if (!wall[y][x]) continue;
    const horiz = !wall[y][x - 1] && !wall[y][x + 1] && wall[y - 1][x] && wall[y + 1][x];
    const vert = !wall[y - 1][x] && !wall[y + 1][x] && wall[y][x - 1] && wall[y][x + 1];
    if (!horiz && !vert) continue;
    wall[y][x] = false;
    loops++;
    if (rng() < 0.55) gates.set(x + ',' + y, { x, y, parity: loops % 2 });
  }

  const start = { x: 1, y: 1 };
  const exit = { x: tw - 2, y: th - 2 };

  // BFS distances from start (gates treated as passable) for placement.
  function distances() {
    const dist = new Map([[start.x + ',' + start.y, 0]]);
    const queue = [start];
    while (queue.length) {
      const c = queue.shift();
      const d = dist.get(c.x + ',' + c.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = c.x + dx, ny = c.y + dy, key = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= tw || ny >= th || wall[ny][nx] || dist.has(key)) continue;
        dist.set(key, d + 1); queue.push({ x: nx, y: ny });
      }
    }
    return dist;
  }
  const dist = distances();
  const floorCells = [];
  for (let y = 1; y < th - 1; y += 2) for (let x = 1; x < tw - 1; x += 2) {
    if (!wall[y][x]) floorCells.push({ x, y, d: dist.get(x + ',' + y) || 0 });
  }
  const far = PCG.shuffleWith(rng, floorCells.filter(c => c.d > 8 && !(c.x === exit.x && c.y === exit.y)));

  const cranes = [];
  for (const c of far) {
    if (cranes.length >= spec.cranes) break;
    if (cranes.some(k => Math.abs(k.x - c.x) + Math.abs(k.y - c.y) < 7)) continue;
    cranes.push({ x: c.x, y: c.y, taken: false, phase: rng() * Math.PI * 2 });
  }
  while (cranes.length < spec.cranes && far.length) {
    const c = far.pop();
    if (!cranes.some(k => k.x === c.x && k.y === c.y)) cranes.push({ x: c.x, y: c.y, taken: false, phase: rng() * 6 });
  }

  // Fold portals: one early, one deep in the maze.
  const early = floorCells.filter(c => c.d >= 5 && c.d <= 12);
  const deep = floorCells.filter(c => c.d > (dist.get(exit.x + ',' + exit.y) || 30) * 0.55 && !(c.x === exit.x && c.y === exit.y));
  const portalA = early.length ? early[Math.floor(rng() * early.length)] : { x: 3, y: 1 };
  let portalB = deep.length ? deep[Math.floor(rng() * deep.length)] : { x: tw - 4, y: th - 2 };
  if (portalB.x === portalA.x && portalB.y === portalA.y) portalB = { x: tw - 4, y: 1 };

  return { spec, tw, th, wall, gates, start, exit, cranes, portals: [{ x: portalA.x, y: portalA.y }, { x: portalB.x, y: portalB.y }], dist };
};

/* Shortest tile path (gates passable) — used by click-to-walk and staging. */
PCG.findPath = function findPath(maze, from, to) {
  const prev = new Map([[from.x + ',' + from.y, null]]);
  const queue = [from];
  while (queue.length) {
    const c = queue.shift();
    if (c.x === to.x && c.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = c.x + dx, ny = c.y + dy, key = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= maze.tw || ny >= maze.th || maze.wall[ny][nx] || prev.has(key)) continue;
      prev.set(key, c); queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(to.x + ',' + to.y)) return [];
  const path = [];
  let cur = to;
  while (cur) { path.unshift({ x: cur.x, y: cur.y }); cur = prev.get(cur.x + ',' + cur.y); }
  return path;
};
