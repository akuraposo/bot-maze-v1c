'use strict';
/* Paper Crane Garden — tuning, seasons and layout constants. */
window.PCG = window.PCG || {};

PCG.VIEW = { width: 1280, height: 720, hudH: 88, playX: 24, playY: 108, playW: 876, playH: 588, panelX: 924, panelW: 332 };

PCG.LEVELS = [
  { cols: 17, rows: 11, cranes: 4, seconds: 170, season: 'Spring Blossom', sky: '#fff3d6', path: '#fbe8bd', pathEdge: '#e8cf9a', hedge: '#58a65c', hedgeDark: '#35703f', hedgeLight: '#93cf7e', accent: '#ef7fa8', flower: '#ff9ec4' },
  { cols: 19, rows: 12, cranes: 5, seconds: 190, season: 'Summer Bamboo', sky: '#eaf7d8', path: '#f3e5b8', pathEdge: '#dcc98d', hedge: '#2e8b57', hedgeDark: '#1c5c39', hedgeLight: '#6fc98a', accent: '#ffb340', flower: '#ffd94d' },
  { cols: 21, rows: 13, cranes: 6, seconds: 215, season: 'Rainy Hydrangea', sky: '#e3f0fb', path: '#eee3c2', pathEdge: '#d3c49c', hedge: '#3f7f8c', hedgeDark: '#26555f', hedgeLight: '#79b8c4', accent: '#7d8fe8', flower: '#a9b6ff' },
  { cols: 23, rows: 14, cranes: 7, seconds: 240, season: 'Autumn Maple', sky: '#fdeeda', path: '#f7dfae', pathEdge: '#dfbd7e', hedge: '#c65b2e', hedgeDark: '#8f3a1a', hedgeLight: '#ef9a4d', accent: '#d92b2b', flower: '#ffb03a' },
  { cols: 25, rows: 15, cranes: 8, seconds: 270, season: 'Winter Lanterns', sky: '#eef4fb', path: '#f4ead2', pathEdge: '#d8c9a8', hedge: '#5b7fa6', hedgeDark: '#37536f', hedgeLight: '#a9c6de', accent: '#e8452c', flower: '#ffffff' }
];

PCG.TUNING = {
  playerSpeed: 178,
  windPush: 62,
  windCycleSeconds: 14,
  windWarnAt: 9,
  windGustAt: 11,
  portalCooldownSeconds: 1.2,
  revealRadiusTiles: 2
};

PCG.WIND_DIRS = [
  { x: 1, y: 0, label: 'EAST →' },
  { x: 0, y: 1, label: 'SOUTH ↓' },
  { x: -1, y: 0, label: '← WEST' },
  { x: 0, y: -1, label: '↑ NORTH' }
];
