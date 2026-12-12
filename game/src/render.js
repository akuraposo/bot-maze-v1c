'use strict';
/* All drawing: folded-paper garden, HUD, filling minimap and overlays.
   Bright daylight palette — cream paper, coloured hedges, red torii. */
window.PCG = window.PCG || {};

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
PCG.fmtTime = fmtTime;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPaperBackground(ctx, spec) {
  ctx.fillStyle = spec.sky;
  ctx.fillRect(0, 0, PCG.VIEW.width, PCG.VIEW.height);
  // faint fold creases across the sheet
  ctx.strokeStyle = 'rgba(160,110,40,0.10)';
  ctx.lineWidth = 1;
  for (let i = -6; i < 18; i++) {
    ctx.beginPath(); ctx.moveTo(i * 110, 0); ctx.lineTo(i * 110 + 360, 720); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 110, 720); ctx.lineTo(i * 110 + 360, 0); ctx.stroke();
  }
  // sun + paper clouds
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1246, 40, 22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f0a832'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(1246, 40, 29, 0, Math.PI * 2); ctx.stroke();
}

function drawHud(ctx, game, helpers) {
  const spec = game.maze.spec;
  ctx.fillStyle = 'rgba(255,250,238,0.94)';
  roundRect(ctx, 16, 12, 1248, 68, 14); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
  // red seal stamp
  ctx.fillStyle = '#d92b2b';
  roundRect(ctx, 30, 24, 44, 44, 7); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('鶴', 52, 47);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5a3410';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('PAPER CRANE GARDEN', 88, 38);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = spec.accent === '#ffffff' ? '#c0392b' : '#8a5a18';
  ctx.fillText('Level ' + (game.level + 1) + '/5 · ' + spec.season, 88, 64);

  const stats = [
    ['TIME', fmtTime(game.remaining), game.remaining < 30 && game.mode === 'play' ? '#d92b2b' : '#5a3410'],
    ['STEPS', String(game.steps), '#5a3410'],
    ['CRANES', (game.maze.cranes.length - helpers.cranesLeft()) + '/' + game.maze.cranes.length, '#b8860b'],
    ['SCORE', String(game.score), '#5a3410']
  ];
  let x = 500;
  for (const [label, value, colour] of stats) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#9a7433';
    ctx.fillText(label, x, 32);
    ctx.font = 'bold 34px Georgia, serif'; ctx.fillStyle = colour;
    ctx.fillText(value, x, 62);
    x += label === 'CRANES' ? 150 : 138;
  }
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#8a5a18'; ctx.textAlign = 'right';
  ctx.fillText(PCG.sound.muted ? 'M sound: OFF' : 'M sound: ON', 1206, 38);
  ctx.fillText('P pause · R restart', 1150, 62);
  ctx.textAlign = 'left';
}

function drawHedgeTile(ctx, game, tx, ty) {
  const t = game.tile, spec = game.maze.spec;
  const x = game.originX + tx * t, y = game.originY + ty * t;
  const h1 = PCG.hashTile(tx, ty, game.level), h2 = PCG.hashTile(tx, ty, game.level + 31);
  ctx.fillStyle = spec.hedgeDark;
  ctx.fillRect(x, y, t, t);
  // folded-paper facets
  ctx.fillStyle = spec.hedge;
  ctx.beginPath();
  ctx.moveTo(x, y + t); ctx.lineTo(x + t * (0.25 + h1 * 0.4), y); ctx.lineTo(x + t, y + t);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.hedgeLight;
  ctx.beginPath();
  ctx.moveTo(x + t * 0.15, y + t); ctx.lineTo(x + t * (0.45 + h2 * 0.3), y + t * 0.18); ctx.lineTo(x + t * 0.85, y + t);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + t * 0.5, y + 2); ctx.lineTo(x + t * 0.5, y + t - 2); ctx.stroke();
  if (h1 > 0.72) { // blossom / lantern dot
    ctx.fillStyle = spec.flower;
    ctx.beginPath(); ctx.arc(x + t * (0.25 + h2 * 0.5), y + t * (0.25 + h1 * 0.4), Math.max(2, t * 0.11), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + t * (0.25 + h2 * 0.5), y + t * (0.25 + h1 * 0.4), Math.max(1, t * 0.045), 0, Math.PI * 2); ctx.fill();
  }
}

function drawGate(ctx, game, gate, open) {
  const t = game.tile;
  const x = game.originX + gate.x * t, y = game.originY + gate.y * t;
  ctx.save();
  ctx.translate(x + t / 2, y + t / 2);
  if (open) {
    // screen folded flat against both sides
    ctx.fillStyle = '#f4c95d';
    ctx.fillRect(-t / 2, -t / 2, t * 0.16, t);
    ctx.fillRect(t / 2 - t * 0.16, -t / 2, t * 0.16, t);
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    ctx.strokeRect(-t / 2, -t / 2, t * 0.16, t);
    ctx.strokeRect(t / 2 - t * 0.16, -t / 2, t * 0.16, t);
    ctx.fillStyle = '#2e8b57';
    ctx.font = 'bold ' + Math.max(11, t * 0.5) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('›', 0, 0);
  } else {
    ctx.fillStyle = '#f7d774';
    ctx.fillRect(-t / 2 + 1, -t / 2 + 1, t - 2, t - 2);
    ctx.strokeStyle = '#a86e12'; ctx.lineWidth = 2;
    ctx.strokeRect(-t / 2 + 1, -t / 2 + 1, t - 2, t - 2);
    ctx.strokeStyle = 'rgba(168,110,18,0.65)'; ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * t * 0.28, -t / 2 + 2); ctx.lineTo(i * t * 0.28, t / 2 - 2); ctx.stroke();
    }
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath(); ctx.arc(0, 0, t * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.font = 'bold ' + Math.max(10, t * 0.34) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('風', 0, 1);
  }
  ctx.restore();
}

function drawCrane(ctx, cx, cy, size, flap, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  const wing = Math.sin(flap) * size * 0.28;
  ctx.fillStyle = colour || '#ffffff';
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 1.6;
  // body diamond
  ctx.beginPath();
  ctx.moveTo(-size, size * 0.25); ctx.lineTo(0, -size * 0.15); ctx.lineTo(size * 0.9, size * 0.1); ctx.lineTo(0, size * 0.55);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // wings
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, 0); ctx.lineTo(-size * 0.75, -size * 0.75 - wing); ctx.lineTo(size * 0.35, -size * 0.05);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.1, 0); ctx.lineTo(size * 0.8, -size * 0.6 + wing); ctx.lineTo(size * 0.45, size * 0.2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // neck + head + tail
  ctx.beginPath();
  ctx.moveTo(size * 0.55, 0); ctx.lineTo(size * 1.05, -size * 0.55); ctx.lineTo(size * 1.25, -size * 0.42); ctx.lineTo(size * 0.8, size * 0.12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath(); ctx.arc(size * 1.08, -size * 0.5, size * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPortal(ctx, game, portal, index) {
  const t = game.tile;
  const cx = game.originX + (portal.x + 0.5) * t;
  const cy = game.originY + (portal.y + 0.5) * t;
  const spin = game.animT * 1.6 + index * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  const colours = ['#7d4fd0', '#1fa8a0', '#ef7fa8'];
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = colours[i]; ctx.lineWidth = 3;
    const r = t * (0.46 - i * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#5b2ea6';
  ctx.font = 'bold ' + Math.max(10, t * 0.42) + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('折', cx, cy + 1);
}

function drawTorii(ctx, game, unlocked) {
  const t = game.tile, m = game.maze;
  const cx = game.originX + (m.exit.x + 0.5) * t;
  const baseY = game.originY + (m.exit.y + 1) * t;
  const w = t * 2.3, h = t * 2.35;
  if (unlocked) {
    const glow = 0.55 + Math.sin(game.animT * 4) * 0.25;
    ctx.fillStyle = 'rgba(255,205,60,' + glow + ')';
    ctx.beginPath(); ctx.arc(cx, baseY - h * 0.45, t * 1.05, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d92b2b';
  ctx.fillRect(cx - w * 0.36, baseY - h * 0.82, t * 0.20, h * 0.82);
  ctx.fillRect(cx + w * 0.36 - t * 0.20, baseY - h * 0.82, t * 0.20, h * 0.82);
  // curved top lintel
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY - h * 0.92);
  ctx.quadraticCurveTo(cx, baseY - h * 1.08, cx + w / 2, baseY - h * 0.92);
  ctx.lineTo(cx + w / 2, baseY - h * 0.78);
  ctx.quadraticCurveTo(cx, baseY - h * 0.94, cx - w / 2, baseY - h * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - w * 0.42, baseY - h * 0.62, w * 0.84, t * 0.16);
  ctx.fillRect(cx - t * 0.07, baseY - h * 0.92, t * 0.14, h * 0.30);
  ctx.strokeStyle = '#8f1414'; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - w * 0.42, baseY - h * 0.62, w * 0.84, t * 0.16);
  // EXIT sign
  ctx.fillStyle = unlocked ? '#1c7a3d' : '#7a4a12';
  const label = unlocked ? 'EXIT OPEN' : 'EXIT · LOCKED';
  ctx.font = 'bold ' + Math.max(12, t * 0.52) + 'px Georgia, serif';
  const tw = ctx.measureText(label).width + 14;
  roundRect(ctx, cx - tw / 2, baseY - h - t * 0.62, tw, Math.max(20, t * 0.72), 6); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, baseY - h - t * 0.62 + Math.max(20, t * 0.72) / 2 + 1);
}

function drawPlayer(ctx, game) {
  const t = game.tile, p = game.player;
  const cx = game.originX + p.x * t;
  const bob = p.moving ? Math.abs(Math.sin(game.animT * 11)) * t * 0.07 : Math.sin(game.animT * 2.4) * t * 0.02;
  const cy = game.originY + p.y * t - bob;
  ctx.fillStyle = 'rgba(90,52,16,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, game.originY + p.y * t + t * 0.34, t * 0.34, t * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // kimono
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath();
  ctx.moveTo(cx - t * 0.34, cy + t * 0.42);
  ctx.lineTo(cx - t * 0.16, cy - t * 0.08);
  ctx.lineTo(cx + t * 0.16, cy - t * 0.08);
  ctx.lineTo(cx + t * 0.34, cy + t * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8f1414'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = Math.max(2, t * 0.09);
  ctx.beginPath(); ctx.moveTo(cx - t * 0.13, cy - t * 0.06); ctx.lineTo(cx, cy + t * 0.14); ctx.lineTo(cx + t * 0.13, cy - t * 0.06); ctx.stroke();
  ctx.fillStyle = '#f4c95d';
  ctx.fillRect(cx - t * 0.20, cy + t * 0.16, t * 0.40, t * 0.11);
  // head + straw hat
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(cx, cy - t * 0.22, t * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c95e';
  ctx.beginPath(); ctx.ellipse(cx, cy - t * 0.34, t * 0.42, t * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#e8b83e';
  ctx.beginPath(); ctx.arc(cx, cy - t * 0.36, t * 0.20, Math.PI, 0); ctx.fill();
  // scarf trailing against facing
  ctx.strokeStyle = '#1fa8a0'; ctx.lineWidth = Math.max(3, t * 0.13); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - t * 0.05);
  ctx.quadraticCurveTo(cx - p.faceX * t * 0.4, cy + t * 0.05 - p.faceY * t * 0.3, cx - p.faceX * t * 0.62, cy + t * 0.22 - p.faceY * t * 0.45);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // white ring so the player pops on any tile
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy + t * 0.05, t * 0.62, 0, Math.PI * 2); ctx.stroke();
}

function drawBoard(ctx, game, helpers) {
  const m = game.maze, spec = m.spec, t = game.tile;
  // board frame
  ctx.fillStyle = '#fffaf0';
  roundRect(ctx, game.originX - 10, game.originY - 10, m.tw * t + 20, m.th * t + 20, 16); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();

  for (let y = 0; y < m.th; y++) for (let x = 0; x < m.tw; x++) {
    if (m.wall[y][x]) { drawHedgeTile(ctx, game, x, y); continue; }
    const px = game.originX + x * t, py = game.originY + y * t;
    ctx.fillStyle = (x + y) % 2 ? spec.path : '#fff3d9';
    ctx.fillRect(px, py, t, t);
    ctx.strokeStyle = spec.pathEdge; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
    if (PCG.hashTile(x, y, 77) > 0.86) { // stepping stone
      ctx.fillStyle = 'rgba(150,130,100,0.35)';
      ctx.beginPath(); ctx.ellipse(px + t / 2, py + t / 2, t * 0.24, t * 0.15, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ink trail of the route already walked
  if (game.ink.length > 1) {
    ctx.strokeStyle = 'rgba(38,64,140,0.55)';
    ctx.lineWidth = Math.max(3, t * 0.20); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    game.ink.forEach((pt, i) => {
      const px = game.originX + (pt.x + 0.5) * t, py = game.originY + (pt.y + 0.5) * t;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }
  // planned click path
  if (game.path.length) {
    ctx.fillStyle = 'rgba(38,64,140,0.75)';
    for (const pt of game.path) {
      ctx.beginPath();
      ctx.arc(game.originX + (pt.x + 0.5) * t, game.originY + (pt.y + 0.5) * t, Math.max(2.5, t * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // start marker
  ctx.fillStyle = '#1c7a3d';
  ctx.font = 'bold ' + Math.max(11, t * 0.5) + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('始', game.originX + (m.start.x + 0.5) * t, game.originY + (m.start.y + 0.5) * t);

  for (const gate of m.gates.values()) drawGate(ctx, game, gate, helpers.gateIsOpen(gate));
  m.portals.forEach((portal, i) => drawPortal(ctx, game, portal, i));
  for (const crane of m.cranes) {
    if (crane.taken) continue;
    const cx = game.originX + (crane.x + 0.5) * t;
    const cy = game.originY + (crane.y + 0.5) * t + Math.sin(game.animT * 2.6 + crane.phase) * t * 0.08;
    ctx.fillStyle = 'rgba(255,205,60,0.45)';
    ctx.beginPath(); ctx.arc(cx, cy, t * 0.68, 0, Math.PI * 2); ctx.fill();
    drawCrane(ctx, cx, cy, t * 0.58, game.animT * 6 + crane.phase);
  }
  drawTorii(ctx, game, helpers.cranesLeft() === 0);
  drawPlayer(ctx, game);

  // wind-blown petals / leaves
  for (const pt of game.particles) {
    const px = game.originX + pt.x * t, py = game.originY + pt.y * t;
    ctx.save(); ctx.translate(px, py); ctx.rotate(game.animT * 5 + pt.hue * 9);
    ctx.fillStyle = pt.hue > 0.5 ? spec.flower : spec.hedgeLight;
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // score popups
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  for (const pop of game.popups) {
    const age = game.animT - pop.born;
    ctx.fillStyle = 'rgba(150,100,0,' + Math.max(0, 1 - age / 1.4) + ')';
    ctx.fillText(pop.text, game.originX + pop.x * t, game.originY + (pop.y - age * 0.7) * t);
  }

  // wind banner across the top of the board
  if (game.gusting || game.warning) {
    const dir = PCG.WIND_DIRS[game.windDirIndex];
    const label = game.gusting ? 'WIND ' + dir.label + ' — gates fold, you are pushed!' : 'Leaves stir… wind ' + dir.label + ' coming';
    ctx.font = 'bold 22px Georgia, serif';
    const w = ctx.measureText(label).width + 36;
    ctx.fillStyle = game.gusting ? 'rgba(31,120,168,0.92)' : 'rgba(240,168,50,0.94)';
    roundRect(ctx, game.originX + (m.tw * t - w) / 2, game.originY + 8, w, 38, 19); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, game.originX + m.tw * t / 2, game.originY + 28);
  }
}

function drawPanel(ctx, game, helpers) {
  const v = PCG.VIEW, m = game.maze, spec = m.spec;
  const x = v.panelX, y = v.playY - 10, w = v.panelW, h = v.playH + 20;
  ctx.fillStyle = 'rgba(255,250,238,0.96)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();

  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5a3410';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('GARDEN MAP', x + 20, y + 30);
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#9a7433';
  const pct = Math.round(100 * game.visited.size / (m.tw * m.th));
  ctx.fillText('explored ' + pct + '% — fills as you walk', x + 20, y + 56);

  // minimap
  const mapX = x + 20, mapY = y + 72, mapW = w - 40;
  const cell = Math.min(mapW / m.tw, 252 / m.th);
  const mapH = cell * m.th, mapOffX = mapX + (mapW - cell * m.tw) / 2;
  ctx.fillStyle = '#f3e3bd';
  roundRect(ctx, mapX - 6, mapY - 6, mapW + 12, mapH + 12, 10); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2; ctx.stroke();
  for (let ty = 0; ty < m.th; ty++) for (let tx = 0; tx < m.tw; tx++) {
    const px = mapOffX + tx * cell, py = mapY + ty * cell;
    if (!game.visited.has(tx + ',' + ty)) {
      ctx.fillStyle = (tx + ty) % 2 ? '#e8d5a8' : '#efdfba';
      ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
    } else if (m.wall[ty][tx]) {
      ctx.fillStyle = spec.hedgeDark; ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
    } else {
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
    }
  }
  for (const gate of m.gates.values()) {
    if (!game.visited.has(gate.x + ',' + gate.y)) continue;
    ctx.fillStyle = helpers.gateIsOpen(gate) ? '#2e8b57' : '#d92b2b';
    ctx.fillRect(mapOffX + gate.x * cell - 1, mapY + gate.y * cell - 1, cell + 2, cell + 2);
  }
  m.portals.forEach(portal => {
    if (!game.visited.has(portal.x + ',' + portal.y)) return;
    ctx.fillStyle = '#7d4fd0';
    ctx.beginPath(); ctx.arc(mapOffX + (portal.x + 0.5) * cell, mapY + (portal.y + 0.5) * cell, Math.max(3, cell * 0.55), 0, Math.PI * 2); ctx.fill();
  });
  for (const crane of m.cranes) {
    if (crane.taken || !game.visited.has(crane.x + ',' + crane.y)) continue;
    ctx.fillStyle = '#f0a832';
    ctx.beginPath(); ctx.arc(mapOffX + (crane.x + 0.5) * cell, mapY + (crane.y + 0.5) * cell, Math.max(3, cell * 0.5), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  if (game.visited.has(m.exit.x + ',' + m.exit.y)) {
    ctx.fillStyle = '#d92b2b';
    const ex = mapOffX + (m.exit.x + 0.5) * cell, ey = mapY + (m.exit.y + 0.5) * cell;
    ctx.beginPath(); ctx.moveTo(ex, ey - 8); ctx.lineTo(ex + 7, ey + 6); ctx.lineTo(ex - 7, ey + 6); ctx.closePath(); ctx.fill();
  }
  const ppx = mapOffX + game.player.x * cell, ppy = mapY + game.player.y * cell;
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath(); ctx.arc(ppx, ppy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();

  // legend + wind + controls
  let ly = mapY + mapH + 34;
  const legend = [
    ['#f0a832', 'paper crane — collect them all'],
    ['#7d4fd0', 'fold portal — teleports you'],
    ['#d92b2b', 'torii exit (opens when cranes done)'],
    ['#2e8b57', 'paper gate open · red = folded shut']
  ];
  ctx.font = 'bold 17px Georgia, serif';
  for (const [colour, text] of legend) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(x + 30, ly, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#5a3410';
    ctx.fillText(text, x + 48, ly);
    ly += 27;
  }
  ly += 6;
  const dir = PCG.WIND_DIRS[game.windDirIndex];
  ctx.fillStyle = game.gusting ? '#1f78a8' : game.warning ? '#e08a00' : '#e9f2e2';
  roundRect(ctx, x + 20, ly - 17, w - 40, 40, 10); ctx.fill();
  ctx.fillStyle = game.gusting || game.warning ? '#fff' : '#3c5a2e';
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(game.gusting ? 'WIND ' + dir.label : game.warning ? 'Wind ' + dir.label + ' incoming…' : 'Calm · next wind ' + dir.label, x + w / 2, ly + 3);
  ctx.textAlign = 'left';
  ly += 52;
  ctx.fillStyle = '#5a3410'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('WASD / arrows — walk', x + 20, ly); ly += 26;
  ctx.fillText('Click a path — auto-walk there', x + 20, ly); ly += 26;
  ctx.fillText('P pause · M mute · R restart', x + 20, ly);
}

function drawMessage(ctx, game) {
  if (!game.message || game.animT > game.messageUntil) return;
  ctx.font = 'bold 23px Georgia, serif';
  const w = Math.min(1180, ctx.measureText(game.message).width + 44);
  ctx.fillStyle = 'rgba(90,52,16,0.92)';
  roundRect(ctx, (1280 - w) / 2, 664, w, 44, 22); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(game.message, 640, 687);
}

function overlayPanel(ctx, title, titleColour) {
  ctx.fillStyle = 'rgba(255,246,227,0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,252,244,0.97)';
  roundRect(ctx, 290, 96, 700, 528, 24); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = titleColour || '#5a3410';
  ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 640, 168);
}

function drawOverlay(ctx, game, helpers) {
  if (game.mode === 'title') {
    overlayPanel(ctx, 'PAPER CRANE GARDEN', '#b81f1f');
    drawCrane(ctx, 640, 248, 46, game.animT * 5);
    ctx.fillStyle = '#5a3410'; ctx.font = 'bold 23px Georgia, serif'; ctx.textAlign = 'center';
    const lines = [
      'An origami maze in bright daylight.',
      'Gather every paper crane, then escape through the red torii.',
      'Periodic wind pushes you and folds paper gates open or shut.',
      '折 Fold portals crease the garden and teleport you across it.',
      'Your ink trail and garden map fill in as you explore.',
      '5 seasonal gardens · timed · every step counted.'
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 322 + i * 36));
    ctx.fillStyle = '#1c7a3d'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('▶  Press ENTER or click to begin', 640, 566);
    ctx.fillStyle = '#8a5a18'; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText('WASD / arrows walk · click a path to auto-walk · P pause · M mute', 640, 600);
  } else if (game.mode === 'pause') {
    overlayPanel(ctx, 'PAUSED', '#5a3410');
    ctx.fillStyle = '#5a3410'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('The garden holds its breath.', 640, 300);
    ctx.fillText('Level ' + (game.level + 1) + ' · ' + game.maze.spec.season, 640, 356);
    ctx.fillText('Time left ' + fmtTime(game.remaining) + ' · Steps ' + game.steps + ' · Cranes ' + (game.maze.cranes.length - helpers.cranesLeft()) + '/' + game.maze.cranes.length, 640, 402);
    ctx.fillStyle = '#1c7a3d'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Press P or ENTER to continue', 640, 500);
  } else if (game.mode === 'levelclear') {
    overlayPanel(ctx, 'GARDEN CLEARED!', '#1c7a3d');
    drawCrane(ctx, 640, 252, 42, game.animT * 6);
    ctx.fillStyle = '#5a3410'; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(game.maze.spec.season + ' complete', 640, 336);
    ctx.fillText('Time ' + fmtTime(game.elapsed) + ' · Steps ' + game.steps + ' · Time bonus +' + game.levelClearBonus, 640, 386);
    ctx.fillText('Score ' + game.score, 640, 432);
    ctx.fillStyle = '#1c7a3d'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('▶ ENTER — next garden: ' + PCG.LEVELS[game.level + 1].season, 640, 530);
  } else if (game.mode === 'champion') {
    overlayPanel(ctx, '🏆 GARDEN MASTER!', '#b8860b');
    drawCrane(ctx, 560, 262, 40, game.animT * 6);
    drawCrane(ctx, 720, 262, 40, game.animT * 6 + 2);
    ctx.fillStyle = '#5a3410'; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('All five seasonal gardens cleared!', 640, 348);
    ctx.fillText('Paper cranes gathered: ' + game.totalCranes, 640, 398);
    ctx.fillText('Total time ' + fmtTime(game.totalTime) + ' · Total steps ' + game.totalSteps, 640, 444);
    ctx.font = 'bold 36px Georgia, serif'; ctx.fillStyle = '#b81f1f';
    ctx.fillText('FINAL SCORE ' + game.score, 640, 506);
    ctx.fillStyle = '#1c7a3d'; ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('Press ENTER to fold a new garden', 640, 572);
  } else if (game.mode === 'timeup') {
    overlayPanel(ctx, '⏰ TIME UP', '#b81f1f');
    ctx.fillStyle = '#5a3410'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('The light faded over ' + game.maze.spec.season + '.', 640, 320);
    ctx.fillText('Cranes ' + (game.maze.cranes.length - helpers.cranesLeft()) + '/' + game.maze.cranes.length + ' · Steps ' + game.steps + ' · Score ' + game.score, 640, 374);
    ctx.fillText('Tip: fold portals and open paper gates are shortcuts —', 640, 436);
    ctx.fillText('watch the wind banner and plan around the gust.', 640, 472);
    ctx.fillStyle = '#1c7a3d'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Press ENTER to retry this garden', 640, 552);
  }
}

PCG.render = function render(ctx, game, helpers) {
  drawPaperBackground(ctx, game.maze.spec);
  drawBoard(ctx, game, helpers);
  drawPanel(ctx, game, helpers);
  drawHud(ctx, game, helpers);
  if (game.mode === 'play' || game.mode === 'pause') drawMessage(ctx, game);
  if (game.mode !== 'play') drawOverlay(ctx, game, helpers);
};
