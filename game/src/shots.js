'use strict';
/* Staged scenes for screenshots: ?shot=play|level|win|title&seed=1
   Each scene is the real game state, arranged mid-run: the ink trail and
   minimap are genuinely filled by revealing along the solution route. */
window.PCG = window.PCG || {};

function stageMidRun(game, api, levelIndex, progress, gusting) {
  api.startLevel(levelIndex);
  const m = game.maze;
  const route = PCG.findPath(m, m.start, m.exit);
  const upto = Math.max(4, Math.floor(route.length * progress));
  const walked = route.slice(0, upto);
  game.ink = walked.slice();
  game.steps = walked.length + 23;
  for (const pt of walked) {
    for (let y = pt.y - 3; y <= pt.y + 3; y++) for (let x = pt.x - 3; x <= pt.x + 3; x++) {
      if (x >= 0 && y >= 0 && x < m.tw && y < m.th) game.visited.add(x + ',' + y);
    }
  }
  // also reveal the exit corner so the torii shows on the minimap
  for (let y = m.exit.y - 2; y <= m.exit.y + 2; y++) for (let x = m.exit.x - 2; x <= m.exit.x + 2; x++) {
    if (x >= 0 && y >= 0 && x < m.tw && y < m.th) game.visited.add(x + ',' + y);
  }
  const here = walked[walked.length - 1];
  game.player.x = here.x + 0.5;
  game.player.y = here.y + 0.5;
  game.player.faceX = 1; game.player.faceY = 0;
  game.player.moving = true;
  game.lastTileKey = here.x + ',' + here.y;
  // some cranes already gathered, the rest still glowing in the maze
  const takeCount = Math.max(1, Math.floor(m.cranes.length / 2));
  m.cranes.forEach((crane, i) => { crane.taken = i < takeCount; });
  game.totalCranes = takeCount;
  game.score = takeCount * 100 + 240;
  game.elapsed = 74;
  game.remaining = m.spec.seconds - 74;
  if (gusting) {
    game.windT = PCG.TUNING.windGustAt + 0.6;
    game.gusting = true;
    game.windDirIndex = 0;
    const dir = PCG.WIND_DIRS[0];
    for (let i = 0; i < 46; i++) {
      game.particles.push({
        x: 2 + PCG.hashTile(i, 3, 9) * (m.tw - 4),
        y: 1 + PCG.hashTile(i, 7, 4) * (m.th - 2),
        vx: dir.x * 4, vy: (PCG.hashTile(i, 11, 2) - 0.5),
        life: 1.2, hue: PCG.hashTile(i, 5, 6)
      });
    }
    api.say('Wind EAST → paper gates fold open — ride the gust!', 99);
  } else {
    game.windT = 4;
    api.say('Gather every paper crane, then escape through the torii!', 99);
  }
  game.mode = 'play';
}

PCG.stageShot = function stageShot(game, shot, api) {
  if (shot === 'play') {
    stageMidRun(game, api, 1, 0.58, true);
  } else if (shot === 'level') {
    stageMidRun(game, api, 3, 0.46, false);
  } else if (shot === 'win') {
    stageMidRun(game, api, 4, 0.9, false);
    game.maze.cranes.forEach(c => { c.taken = true; });
    game.totalCranes = 30;
    game.totalSteps = 612;
    game.totalTime = 548;
    game.score = 4850;
    game.steps = 148;
    game.mode = 'champion';
  } else if (shot === 'title') {
    stageMidRun(game, api, 0, 0.4, false);
    game.mode = 'title';
    game.message = '';
  }
};
