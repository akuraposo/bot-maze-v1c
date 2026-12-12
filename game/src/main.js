'use strict';
/* Paper Crane Garden — game state, simulation and boot.
   An origami garden maze: gather every paper crane, ride the periodic
   wind through paper gates, fold through portals, and leave by the torii. */
window.PCG = window.PCG || {};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const game = {
  mode: 'title', // title | play | pause | levelclear | champion | timeup
  level: 0,
  seed,
  maze: null,
  tile: 24, originX: 0, originY: 0,
  player: { x: 1.5, y: 1.5, faceX: 1, faceY: 0, moving: false },
  visited: new Set(),
  ink: [],
  lastTileKey: '',
  steps: 0, elapsed: 0, remaining: 0,
  score: 0, scoreAtLevelStart: 0,
  totalSteps: 0, totalTime: 0, totalCranes: 0,
  windT: 0, windDirIndex: 0, gusting: false, warning: false,
  portalCooldown: 0,
  path: [],
  message: '', messageUntil: 0,
  particles: [],
  popups: [],
  animT: 0,
  levelClearBonus: 0
};
window.__game = game;

function layoutBoard() {
  const v = PCG.VIEW, m = game.maze;
  game.tile = Math.floor(Math.min(v.playW / m.tw, v.playH / m.th));
  game.originX = v.playX + Math.floor((v.playW - game.tile * m.tw) / 2);
  game.originY = v.playY + Math.floor((v.playH - game.tile * m.th) / 2);
}

function say(text, seconds) {
  game.message = text;
  game.messageUntil = game.animT + (seconds || 2.6);
}

function cranesLeft() { return game.maze.cranes.filter(c => !c.taken).length; }

function gateIsOpen(gate) {
  // Parity-0 screens fold open in a gust; parity-1 screens fold shut.
  return gate.parity === 0 ? game.gusting : !game.gusting;
}

function isSolid(tx, ty) {
  const m = game.maze;
  if (tx < 0 || ty < 0 || tx >= m.tw || ty >= m.th) return true;
  if (m.wall[ty][tx]) return true;
  const gate = m.gates.get(tx + ',' + ty);
  return !!(gate && !gateIsOpen(gate));
}

function revealAround() {
  const r = PCG.TUNING.revealRadiusTiles;
  const cx = Math.floor(game.player.x), cy = Math.floor(game.player.y);
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (x >= 0 && y >= 0 && x < game.maze.tw && y < game.maze.th) game.visited.add(x + ',' + y);
  }
}

function startLevel(levelIndex) {
  game.level = levelIndex;
  game.maze = PCG.generateMaze(levelIndex, game.seed);
  layoutBoard();
  game.player.x = game.maze.start.x + 0.5;
  game.player.y = game.maze.start.y + 0.5;
  game.player.faceX = 1; game.player.faceY = 0;
  game.visited = new Set();
  game.ink = [{ x: game.maze.start.x, y: game.maze.start.y }];
  game.lastTileKey = game.maze.start.x + ',' + game.maze.start.y;
  game.steps = 0; game.elapsed = 0;
  game.remaining = game.maze.spec.seconds;
  game.scoreAtLevelStart = game.score;
  game.windT = 0; game.windDirIndex = levelIndex % 4;
  game.gusting = false; game.warning = false;
  game.portalCooldown = 0;
  game.lowTimeWarned = false;
  game.path = []; game.particles = []; game.popups = [];
  revealAround();
  game.mode = 'play';
  say(game.maze.spec.season + ' — gather ' + game.maze.cranes.length + ' paper cranes, then reach the torii!', 3.4);
}

function startGame() {
  game.score = 0; game.totalSteps = 0; game.totalTime = 0; game.totalCranes = 0;
  startLevel(0);
}

function finishLevel() {
  game.levelClearBonus = Math.round(game.remaining) * 5;
  game.score += game.levelClearBonus;
  game.totalSteps += game.steps;
  game.totalTime += game.elapsed;
  if (game.level >= PCG.LEVELS.length - 1) {
    game.mode = 'champion';
    PCG.sound.win();
  } else {
    game.mode = 'levelclear';
    PCG.sound.win();
  }
}

function tryMove(dx, dy) {
  const radius = 0.30;
  const p = game.player;
  function blocked(nx, ny) {
    const x0 = Math.floor(nx - radius), x1 = Math.floor(nx + radius);
    const y0 = Math.floor(ny - radius), y1 = Math.floor(ny + radius);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!isSolid(tx, ty)) continue;
      const nearX = Math.max(tx, Math.min(nx, tx + 1));
      const nearY = Math.max(ty, Math.min(ny, ty + 1));
      if ((nx - nearX) ** 2 + (ny - nearY) ** 2 < radius * radius) return true;
    }
    return false;
  }
  if (dx && !blocked(p.x + dx, p.y)) p.x += dx;
  if (dy && !blocked(p.x, p.y + dy)) p.y += dy;
}

function onEnterTile(tx, ty) {
  game.steps++;
  game.ink.push({ x: tx, y: ty });
  if (game.ink.length > 900) game.ink.shift();
  PCG.sound.step();
  revealAround();

  for (const crane of game.maze.cranes) {
    if (!crane.taken && crane.x === tx && crane.y === ty) {
      crane.taken = true;
      game.totalCranes++;
      game.score += 100;
      game.popups.push({ x: tx + 0.5, y: ty, text: '+100 crane', born: game.animT });
      PCG.sound.crane();
      say(cranesLeft() === 0 ? 'All cranes gathered — the torii glows open!' : 'Paper crane gathered! ' + cranesLeft() + ' to go.', 2.4);
    }
  }

  if (game.portalCooldown <= 0) {
    const idx = game.maze.portals.findIndex(pt => pt.x === tx && pt.y === ty);
    if (idx >= 0) {
      const other = game.maze.portals[1 - idx];
      game.player.x = other.x + 0.5;
      game.player.y = other.y + 0.5;
      game.portalCooldown = PCG.TUNING.portalCooldownSeconds;
      game.path = [];
      game.lastTileKey = other.x + ',' + other.y;
      game.ink.push({ x: other.x, y: other.y });
      revealAround();
      game.popups.push({ x: other.x + 0.5, y: other.y, text: 'fold!', born: game.animT });
      PCG.sound.portal();
      say('Fold portal! The garden creases and you slip through.', 2.2);
      return;
    }
  }

  if (tx === game.maze.exit.x && ty === game.maze.exit.y) {
    if (cranesLeft() === 0) finishLevel();
    else {
      PCG.sound.locked();
      say('The torii is sealed by ' + cranesLeft() + ' missing paper crane(s).', 2.4);
    }
  }
}

function updateWind(dt) {
  const cycle = PCG.TUNING.windCycleSeconds;
  const before = game.windT;
  game.windT += dt;
  if (game.windT >= cycle) {
    game.windT -= cycle;
    game.windDirIndex = (game.windDirIndex + 1) % 4;
  }
  const wasWarning = game.warning, wasGusting = game.gusting;
  game.warning = game.windT >= PCG.TUNING.windWarnAt && game.windT < PCG.TUNING.windGustAt;
  game.gusting = game.windT >= PCG.TUNING.windGustAt;
  if (game.warning && !wasWarning) {
    say('Leaves stir… wind ' + PCG.WIND_DIRS[game.windDirIndex].label + ' is coming. Paper gates will fold!', 2.0);
  }
  if (game.gusting && !wasGusting) { PCG.sound.wind(); PCG.sound.gate(); }
  if (!game.gusting && wasGusting) PCG.sound.gate();
  if (before < PCG.TUNING.windGustAt && game.gusting) { /* gust begins this frame */ }

  if (game.gusting) {
    const dir = PCG.WIND_DIRS[game.windDirIndex];
    const push = (PCG.TUNING.windPush / game.tile) * dt;
    tryMove(dir.x * push, dir.y * push);
    if (Math.random() < 0.75) {
      game.particles.push({
        x: game.player.x + (Math.random() - 0.5) * 16 - dir.x * 8,
        y: game.player.y + (Math.random() - 0.5) * 12 - dir.y * 6,
        vx: dir.x * (3 + Math.random() * 2), vy: dir.y * (3 + Math.random() * 2) + (Math.random() - 0.5),
        life: 1.4, hue: Math.random()
      });
    }
  }
  for (const pt of game.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  game.particles = game.particles.filter(pt => pt.life > 0);
}

function updatePlay(dt) {
  game.elapsed += dt;
  game.remaining -= dt;
  if (game.remaining <= 0) {
    game.remaining = 0;
    game.mode = 'timeup';
    PCG.sound.lose();
    return;
  }
  game.portalCooldown = Math.max(0, game.portalCooldown - dt);
  if (game.remaining < 30 && !game.lowTimeWarned) {
    game.lowTimeWarned = true;
    say('⏰ Under 30 seconds of light left — head for the torii!', 2.6);
    PCG.sound.locked();
  }
  updateWind(dt);

  const move = PCG.input.moveVector();
  game.player.moving = false;
  if (move.x || move.y) {
    game.path = [];
    const speed = PCG.TUNING.playerSpeed / game.tile;
    tryMove(move.x * speed * dt, move.y * speed * dt);
    game.player.faceX = move.x; game.player.faceY = move.y;
    game.player.moving = true;
  } else if (game.path.length) {
    const target = game.path[0];
    const dx = target.x + 0.5 - game.player.x;
    const dy = target.y + 0.5 - game.player.y;
    const dist = Math.hypot(dx, dy);
    const speed = PCG.TUNING.playerSpeed / game.tile;
    if (dist < 0.06) game.path.shift();
    else {
      // A gate may have folded shut on the planned route: wait beside it.
      if (!isSolid(target.x, target.y)) {
        tryMove((dx / dist) * speed * dt, (dy / dist) * speed * dt);
        game.player.faceX = dx / dist; game.player.faceY = dy / dist;
        game.player.moving = true;
      }
    }
  }

  const tx = Math.floor(game.player.x), ty = Math.floor(game.player.y);
  const key = tx + ',' + ty;
  if (key !== game.lastTileKey) {
    game.lastTileKey = key;
    onEnterTile(tx, ty);
  } else {
    revealAround();
  }
  game.popups = game.popups.filter(p => game.animT - p.born < 1.4);
}

function handleMetaKeys() {
  const input = PCG.input;
  if (input.wasPressed('m')) { PCG.sound.muted = !PCG.sound.muted; say(PCG.sound.muted ? 'Sound off' : 'Sound on', 1.2); }
  if (game.mode === 'title' && (input.wasPressed('enter') || input.wasPressed(' ') || input.wasPressed('click'))) startGame();
  else if (game.mode === 'play' && (input.wasPressed('p') || input.wasPressed('escape'))) game.mode = 'pause';
  else if (game.mode === 'pause' && (input.wasPressed('p') || input.wasPressed('escape') || input.wasPressed('enter'))) game.mode = 'play';
  else if (game.mode === 'levelclear' && (input.wasPressed('enter') || input.wasPressed(' ') || input.wasPressed('click'))) startLevel(game.level + 1);
  else if (game.mode === 'champion' && (input.wasPressed('enter') || input.wasPressed('r') || input.wasPressed('click'))) startGame();
  else if (game.mode === 'timeup' && (input.wasPressed('enter') || input.wasPressed('r') || input.wasPressed('click'))) {
    game.score = game.scoreAtLevelStart;
    startLevel(game.level);
  } else if ((game.mode === 'play' || game.mode === 'pause') && input.wasPressed('r')) {
    game.score = game.scoreAtLevelStart;
    startLevel(game.level);
  }

  if (game.mode === 'play' && input.clickTile) {
    const t = input.clickTile;
    if (t.x >= 0 && t.y >= 0 && t.x < game.maze.tw && t.y < game.maze.th && !game.maze.wall[t.y][t.x]) {
      const from = { x: Math.floor(game.player.x), y: Math.floor(game.player.y) };
      const path = PCG.findPath(game.maze, from, t);
      if (path.length > 1) { game.path = path.slice(1); say('Following the ink path…', 1.0); }
    }
  }
}

PCG.input.attach(canvas, (px, py) => ({
  x: Math.floor((px - game.originX) / game.tile),
  y: Math.floor((py - game.originY) / game.tile)
}));

// Boot on a staged garden behind the title so the maze is visible at once.
game.maze = PCG.generateMaze(1, game.seed);
layoutBoard();
game.level = 1;
game.remaining = game.maze.spec.seconds;
game.player.x = game.maze.start.x + 0.5;
game.player.y = game.maze.start.y + 0.5;
revealAround();

if (params.get('shot')) PCG.stageShot(game, params.get('shot'), { startLevel, startGame, revealAround, say, finishLevel });

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  game.animT += dt;
  handleMetaKeys();
  if (game.mode === 'play') updatePlay(dt);
  PCG.render(ctx, game, { cranesLeft, gateIsOpen });
  PCG.input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__shotReady = true;

// Handles for headless playtests (not used by the game itself).
window.__pcg = { game, startGame, startLevel, cranesLeft, gateIsOpen, isSolid };
