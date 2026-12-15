// Painterly board rendering: watercolour terrain, hedge walls, range overlays,
// danger zone, forecast telegraphs, and the shared parchment/gold UI kit.
import { COLS, ROWS, key, terrainAt, hedgeAt } from './engine.js';
import { drawUnitSprite, drawHedge } from './render-sprites.js';
import { drawAsset, terrainProp } from './assets.js';

export const W = 1280, H = 800;
export const BOARD = { x: 24, y: 106, cell: 66 };
BOARD.w = COLS * BOARD.cell; BOARD.h = ROWS * BOARD.cell;
export const PANEL = { x: 840, y: 106, w: 416, h: BOARD.h };

export const COLORS = { navy: '#0f172a', navy2: '#16213a', felt: '#15803d', feltDark: '#166534',
  gold: '#d97706', goldLight: '#f0c75e', parchment: '#f2e6c8', parchmentDark: '#e0cfa3',
  ink: '#2e2418', cream: '#f7efdb', muted: '#b8c4d4', danger: '#e84a4a' };

function rng(seed) { let t = seed >>> 0; return () => { t = (t * 16807) % 2147483647; return t / 2147483647; }; }

// Pre-rendered watercolour paper texture, reused every frame.
let paperCanvas = null;
export function paperTexture() {
  if (paperCanvas) return paperCanvas;
  paperCanvas = document.createElement('canvas'); paperCanvas.width = W; paperCanvas.height = H;
  const c = paperCanvas.getContext('2d'), r = rng(987654);
  const grad = c.createRadialGradient(W / 2, H * 0.42, 200, W / 2, H / 2, 950);
  grad.addColorStop(0, '#1b2a4a'); grad.addColorStop(0.6, '#121e38'); grad.addColorStop(1, '#0a1122');
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { // paper grain
    c.fillStyle = `rgba(${200 + r() * 55},${190 + r() * 40},${150 + r() * 40},${0.025 + r() * 0.05})`;
    c.fillRect(r() * W, r() * H, 1.6, 1.6);
  }
  for (let i = 0; i < 90; i++) { // broad watercolour washes
    c.save(); c.globalAlpha = 0.05 + r() * 0.06;
    c.fillStyle = ['#2e5d3a', '#274a6e', '#6e5a2b', '#3a2b5d'][i % 4];
    c.beginPath(); c.ellipse(r() * W, r() * H, 60 + r() * 190, 30 + r() * 90, r() * 3, 0, Math.PI * 2);
    c.fill(); c.restore();
  }
  // drifting dusk motes
  for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(240,199,94,${0.12 + r() * 0.3})`;
    c.beginPath(); c.arc(r() * W, r() * H, 0.8 + r() * 1.6, 0, Math.PI * 2); c.fill(); }
  return paperCanvas;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// Gold leaf corner flourish, like the carved frame corners in the mockup.
// (sx, sy) point inward from the corner.
export function cornerFlourish(ctx, x, y, sx, sy, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx * s, sy * s);
  ctx.strokeStyle = '#c9a227'; ctx.lineCap = 'round';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(2, 26); ctx.quadraticCurveTo(2, 4, 26, 2); ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(8, 26); ctx.quadraticCurveTo(8, 10, 26, 8); ctx.stroke();
  for (let i = 0; i < 3; i++) { // leaves along the curl
    const lx = 6 + i * 8, ly = 22 - i * 8;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.7 + i * 0.35);
    ctx.fillStyle = i % 2 ? '#d9b64a' : '#b8912e';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#f0c75e';
  ctx.save(); ctx.translate(5, 5); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
  ctx.restore();
}
// Parchment panel with stitched gold border (skeuomorphic storybook kit).
export function parchmentPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, '#f8efD6'); g.addColorStop(0.45, '#f0e1bc'); g.addColorStop(1, '#e2cd9c');
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  const r = rng(x * 31 + y * 7);
  ctx.save(); roundRect(ctx, x, y, w, h, 14); ctx.clip();
  for (let i = 0; i < w * h / 1500; i++) { // paper fibre blotches
    ctx.fillStyle = `rgba(160,120,60,${0.05 + r() * 0.07})`;
    ctx.beginPath(); ctx.ellipse(x + r() * w, y + r() * h, 8 + r() * 30, 5 + r() * 14, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < w * h / 900; i++) { // fine grain
    ctx.fillStyle = `rgba(120,90,45,${0.05 + r() * 0.08})`;
    ctx.fillRect(x + r() * w, y + r() * h, 1.5, 1.5);
  }
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3,
    x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(120,85,35,0)'); vg.addColorStop(1, 'rgba(120,85,35,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14); ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 2.5; ctx.stroke();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 12);
  ctx.strokeStyle = 'rgba(201,162,39,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 10);
  ctx.strokeStyle = 'rgba(150,100,35,0.85)'; ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
}
export function navyPanel(ctx, x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1d2c4e'); g.addColorStop(1, '#111c33');
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  roundRect(ctx, x, y, w, h, 16); ctx.strokeStyle = '#a87c2a'; ctx.lineWidth = 2.5; ctx.stroke();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 14);
  ctx.strokeStyle = 'rgba(240,199,94,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 12);
  ctx.strokeStyle = 'rgba(216,164,65,0.75)'; ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
  if (w >= 180 && h >= 110) { // carved leaf corners on roomy frames
    cornerFlourish(ctx, x + 4, y + 4, 1, 1, 1);
    cornerFlourish(ctx, x + w - 4, y + 4, -1, 1, 1);
    cornerFlourish(ctx, x + 4, y + h - 4, 1, -1, 1);
    cornerFlourish(ctx, x + w - 4, y + h - 4, -1, -1, 1);
  } else {
    for (const [cx, cy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
      ctx.fillStyle = '#d9a441'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8); ctx.restore();
    }
  }
}
// Flat text, fit-to-box: shrinks until it fits, never overflows its box.
export function fitText(ctx, text, x, y, maxW, font, color, align) {
  ctx.save(); ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  let size = parseInt(font.match(/(\d+)px/)[1], 10);
  ctx.font = font;
  while (ctx.measureText(text).width > maxW && size > 9) {
    size--; ctx.font = font.replace(/\d+px/, size + 'px');
  }
  ctx.fillText(text, x, y); ctx.restore();
  return size;
}
export function wrapText(ctx, text, x, y, maxW, lineH, font, color, align) {
  ctx.save(); ctx.font = font; ctx.fillStyle = color;
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) { ctx.fillText(line, x, yy); yy += lineH; line = word; }
    else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  ctx.restore();
  return yy + lineH;
}
// Gold storybook button; registers a hit-box in ui.hits.
export function button(ctx, ui, id, x, y, w, h, label, opts) {
  opts = opts || {};
  const hover = ui.hoverId === id, disabled = opts.disabled;
  ctx.save();
  if (!disabled) { ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.green) { g.addColorStop(0, hover ? '#35b96a' : '#27a356'); g.addColorStop(0.55, '#1b8a47'); g.addColorStop(1, '#12522b'); }
  else if (opts.purple) { g.addColorStop(0, hover ? '#9a6ed0' : '#8458ba'); g.addColorStop(0.55, '#7448a8'); g.addColorStop(1, '#462a6e'); }
  else if (opts.dark) { g.addColorStop(0, hover ? '#364b78' : '#2a3d63'); g.addColorStop(0.55, '#223354'); g.addColorStop(1, '#131f38'); }
  else { g.addColorStop(0, hover ? '#f7dc9a' : '#f0cd78'); g.addColorStop(0.55, '#e0af4c'); g.addColorStop(1, '#b07e26'); }
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = disabled ? '#8a8474' : g; ctx.fill();
  ctx.restore();
  // bevel: bright top lip, shaded bottom lip, stitched inner line
  ctx.save(); roundRect(ctx, x, y, w, h, h / 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,250,230,0.35)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.16, w * 0.46, h * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(40,25,5,0.18)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 1.02, w * 0.46, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.strokeStyle = disabled ? '#6e685a' : '#7a5410'; ctx.lineWidth = 2; ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, (h - 8) / 2);
  ctx.strokeStyle = 'rgba(255,244,210,0.45)'; ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
  const tc = opts.green || opts.purple || opts.dark ? '#f7efdb' : '#3a2a10';
  fitText(ctx, label, x + w / 2, y + h / 2 + 1, w - 24,
    `600 ${opts.fontSize || 19}px Fredoka, sans-serif`, disabled ? '#33302a' : tc, 'center');
  if (!disabled) ui.hits.push({ x, y, w, h, id, data: opts.data });
}

// ---- 2.5D isometric diorama battle scene (revision, 15 Dec 2026) ----
// Technique, stated plainly: 2.5D isometric. The board is a physical island
// slab floating in a layered dusk landscape — sky, sun, far hills, pine
// silhouettes, mist — with big upright units depth-sorted on diamond tiles.
// Palette discipline, four clusters + one accent:
//   1 dusk indigo (sky, UI navy)   2 moss-sage meadow (tiles, hedges)
//   3 parchment gold (panels, trim) 4 bark umber (cliff strata, wood)
//   accent: bloom coral-pink (hedge flowers, heal) against the cool dusk.
export const ISO = { tw: 74, th: 37, ox: 364, oy: 214 };
export const cellCenter = (x, y) => ({ cx: ISO.ox + (x - y) * ISO.tw / 2,
  cy: ISO.oy + (x + y) * ISO.th / 2 });
export function isoTileAt(p) {
  const dx = (p.x - ISO.ox) / (ISO.tw / 2), dy = (p.y - ISO.oy) / (ISO.th / 2);
  const x = Math.round((dx + dy) / 2), y = Math.round((dy - dx) / 2);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}
function diamond(ctx, cx, cy, w, h) {
  ctx.beginPath(); ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy); ctx.closePath();
}
const SOFT_TINT = { plain: '#7d9c58', forest: '#527a45', moss: '#67966b', ruin: '#a2947a',
  river: '#5d8aa8', bridge: '#a89474', hill: '#a89a62', bog: '#75804c', ember: '#96684a',
  ice: '#bcd6dc', sand: '#cdb183', altar: '#c2af82' };

// Stage identity per biome: every mission is staged on its own little world —
// sky, celestial body, backdrop silhouette, board landmark, island surface
// wash, cliff strata, ambient particles and light. Palette stays disciplined
// per scene (3–4 clusters + one accent); only the staging changes.
export const STAGE_THEMES = {
  meadow: { label: 'Dawn Meadow', sky: ['#2c3d72', '#8a6a92', '#f0af72'], orb: 'sun',
    orbColor: '#f7d774', stars: 26, ridges: ['#55629a', '#3d4f7e', '#2a3c66'], sil: '#22335c',
    silhouette: 'windmill', landmark: 'gate', particle: 'leaves', waterfall: 0.7,
    cliffL: ['#77573a', '#654830', '#513826', '#3d2b1d'], cliffR: ['#8f6c44', '#7a5a38', '#62472c', '#4c3621'],
    wash: 'rgba(255,196,110,0.07)', light: 'rgba(255,205,130,0.13)', mist: '#f2e2c0' },
  river: { label: 'Teal Mist Ford', sky: ['#16384a', '#2e6474', '#a8cbb4'], orb: 'sun',
    orbColor: '#f2ecc8', stars: 8, ridges: ['#3d6a72', '#2c545e', '#1e4049'], sil: '#17323c',
    silhouette: 'bridge', landmark: 'well', particle: 'mist', waterfall: 1,
    cliffL: ['#5d6050', '#4c4f42', '#3b3e33', '#2b2e25'], cliffR: ['#74765f', '#61634f', '#4e5040', '#3a3c2f'],
    wash: 'rgba(140,220,205,0.06)', light: 'rgba(190,240,220,0.10)', mist: '#dff2e4' },
  forest: { label: 'Dusk Webwood', sky: ['#1c2a52', '#3c4a7d', '#e8a56b'], orb: 'sun',
    orbColor: '#f7d774', stars: 70, ridges: ['#46538a', '#33456e', '#24365c'], sil: '#1a2a4c',
    silhouette: 'gianttree', landmark: 'statue', particle: 'fireflies', waterfall: 0.45,
    cliffL: ['#6e5136', '#5d422c', '#4a3423', '#38271a'], cliffR: ['#86643f', '#735334', '#5d422a', '#46311f'],
    wash: 'rgba(90,140,220,0.05)', light: 'rgba(250,205,130,0.12)', mist: '#f2e6c8' },
  ruin: { label: 'Storm Violet Ruin', sky: ['#221839', '#4a3566', '#9a7396'], orb: 'moon',
    orbColor: '#e8e2f4', stars: 46, ridges: ['#4c3d6e', '#3a2f58', '#2a2144'], sil: '#1e1736',
    silhouette: 'tower', landmark: 'arch', particle: 'ash', waterfall: 0,
    cliffL: ['#5c5468', '#4b4457', '#3a3446', '#2a2534'], cliffR: ['#70667e', '#5d546a', '#4a4256', '#382f42'],
    wash: 'rgba(170,140,230,0.07)', light: 'rgba(205,185,245,0.11)', mist: '#d8cce8', crystals: '#b79af0' },
  bog: { label: 'Sporecap Hollow', sky: ['#12302a', '#2c5646', '#84ac8c'], orb: 'sun',
    orbColor: '#e6e8b0', stars: 4, ridges: ['#38604e', '#2a4c3e', '#1c382e'], sil: '#122a22',
    silhouette: 'deadtree', landmark: 'mushrooms', particle: 'spores', waterfall: 0.3,
    cliffL: ['#54482e', '#453b26', '#362e1e', '#282216'], cliffR: ['#685a3a', '#564a30', '#443a26', '#332b1c'],
    wash: 'rgba(150,220,140,0.06)', light: 'rgba(200,245,170,0.09)', mist: '#d4ecc4' },
  ember: { label: 'Cinder Dusk', sky: ['#2c1220', '#6e2a30', '#e07840'], orb: 'sun',
    orbColor: '#ffb060', stars: 18, ridges: ['#5e2c38', '#48222e', '#341824'], sil: '#28101c',
    silhouette: 'volcano', landmark: 'campfire', particle: 'embers', waterfall: 0,
    cliffL: ['#4c3630', '#3e2b27', '#30201d', '#221614'], cliffR: ['#63463c', '#523932', '#402c26', '#2e1f1a'],
    wash: 'rgba(255,130,60,0.08)', light: 'rgba(255,160,80,0.14)', mist: '#e8b490', crystals: '#ff9a4a' },
  sand: { label: 'Golden Dunes', sky: ['#36497e', '#c1845c', '#f7d774'], orb: 'sun',
    orbColor: '#ffe9a0', stars: 6, ridges: ['#a87a5c', '#8a6248', '#6e4c38'], sil: '#5c3e2c',
    silhouette: 'obelisk', landmark: 'arch', particle: 'sand', waterfall: 0,
    cliffL: ['#a87f52', '#8f6a44', '#755536', '#5c4229'], cliffR: ['#c09664', '#a87f52', '#8a6844', '#6e5234'],
    wash: 'rgba(255,215,140,0.10)', light: 'rgba(255,225,150,0.15)', mist: '#f7e2b0' },
  ice: { label: 'Starlit Frozen Mere', sky: ['#0c1734', '#22365e', '#5c7ca8'], orb: 'moon',
    orbColor: '#eef2fb', stars: 130, ridges: ['#3a5480', '#2c4468', '#1e3252'], sil: '#16263e',
    silhouette: 'pines', landmark: 'crystals', particle: 'snow', waterfall: 0.25, aurora: true,
    cliffL: ['#54687e', '#44566a', '#354556', '#283644'], cliffR: ['#6a8098', '#576c82', '#46586c', '#364656'],
    wash: 'rgba(210,235,255,0.10)', light: 'rgba(190,225,255,0.12)', mist: '#e2eef8', crystals: '#9adcf5' },
};
export const stageTheme = B => STAGE_THEMES[B.mission.biome] || STAGE_THEMES.forest;

// Backdrop silhouettes: one unmistakable landmark shape per stage, drawn as
// dark cut-paper against the sky so the biome reads at thumbnail size.
function paintSilhouette(ctx, theme, x0, y0, w, h, t) {
  const base = y0 + h * 0.50, sil = theme.sil;
  ctx.save(); // scaled up so the landmark clears the island's back edge
  ctx.translate(x0, base); ctx.scale(1.38, 1.38); ctx.translate(-x0, -base);
  ctx.fillStyle = sil; ctx.strokeStyle = sil; ctx.lineCap = 'round';
  const pine = (px, py, s) => { ctx.beginPath(); ctx.moveTo(px - s * 0.36, py);
    ctx.lineTo(px, py - s); ctx.lineTo(px + s * 0.36, py); ctx.closePath(); ctx.fill();
    ctx.fillRect(px - 2, py - 2, 4, 8); };
  if (theme.silhouette === 'windmill') {
    const mx = x0 + w * 0.10;
    ctx.beginPath(); ctx.moveTo(mx - 17, base); ctx.lineTo(mx - 8, base - 108);
    ctx.lineTo(mx + 8, base - 108); ctx.lineTo(mx + 17, base); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(mx - 13, base - 106); ctx.lineTo(mx, base - 130);
    ctx.lineTo(mx + 13, base - 106); ctx.closePath(); ctx.fill();
    const a = t * 0.25;
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) { const ang = a + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(mx, base - 112);
      ctx.lineTo(mx + Math.cos(ang) * 46, base - 112 + Math.sin(ang) * 46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + Math.cos(ang) * 46, base - 112 + Math.sin(ang) * 46);
      ctx.lineTo(mx + Math.cos(ang + 0.5) * 40, base - 112 + Math.sin(ang + 0.5) * 40);
      ctx.lineWidth = 9; ctx.stroke(); ctx.lineWidth = 5; }
    pine(x0 + w * 0.90, base, 66); pine(x0 + w * 0.95, base, 48);
  } else if (theme.silhouette === 'bridge') {
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(x0 + w * 0.13, base + 6, 74, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
    ctx.lineWidth = 7;
    for (const fx of [0.055, 0.13, 0.205]) { ctx.beginPath();
      ctx.moveTo(x0 + w * fx, base - 52); ctx.lineTo(x0 + w * fx, base + 2); ctx.stroke(); }
    pine(x0 + w * 0.92, base, 74); pine(x0 + w * 0.865, base, 52);
  } else if (theme.silhouette === 'gianttree') {
    const tx = x0 + w * 0.09;
    ctx.beginPath(); ctx.moveTo(tx - 15, base); ctx.quadraticCurveTo(tx - 7, base - 92, tx - 4, base - 128);
    ctx.lineTo(tx + 7, base - 128); ctx.quadraticCurveTo(tx + 11, base - 70, tx + 17, base);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 9;
    for (const [dx, dy] of [[-58, -158], [52, -166], [-30, -186], [30, -192], [0, -204]]) {
      ctx.beginPath(); ctx.moveTo(tx, base - 122);
      ctx.quadraticCurveTo(tx + dx * 0.5, base - 150, tx + dx, base + dy + 40); ctx.stroke(); }
    for (const [dx, dy, r] of [[-52, -168, 42], [48, -176, 46], [0, -206, 52], [-16, -150, 38], [24, -146, 36]]) {
      ctx.beginPath(); ctx.ellipse(tx + dx, base + dy + 34, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); }
    pine(x0 + w * 0.93, base, 70);
  } else if (theme.silhouette === 'tower') {
    const tx = x0 + w * 0.11;
    ctx.beginPath(); ctx.moveTo(tx - 24, base); ctx.lineTo(tx - 19, base - 132);
    ctx.lineTo(tx - 4, base - 118); ctx.lineTo(tx + 6, base - 140); ctx.lineTo(tx + 16, base - 126);
    ctx.lineTo(tx + 24, base); ctx.closePath(); ctx.fill();
    ctx.fillRect(tx - 27, base - 66, 54, 9);
    ctx.fillStyle = 'rgba(247,215,140,0.9)'; // one lit window in the ruin
    ctx.beginPath(); ctx.arc(tx + 2, base - 92, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sil;
    ctx.beginPath(); ctx.moveTo(x0 + w * 0.90, base); ctx.lineTo(x0 + w * 0.915, base - 64);
    ctx.lineTo(x0 + w * 0.94, base - 50); ctx.lineTo(x0 + w * 0.955, base); ctx.closePath(); ctx.fill();
  } else if (theme.silhouette === 'deadtree') {
    for (const [fx, s] of [[0.08, 1], [0.93, 0.8]]) {
      const tx = x0 + w * fx;
      ctx.lineWidth = 11 * s; ctx.beginPath(); ctx.moveTo(tx, base);
      ctx.quadraticCurveTo(tx + 8 * s, base - 62 * s, tx - 4 * s, base - 108 * s); ctx.stroke();
      ctx.lineWidth = 6 * s;
      for (const [dx, dy] of [[-44, -138], [38, -146], [-18, -164], [22, -172]]) {
        ctx.beginPath(); ctx.moveTo(tx - 3 * s, base - 100 * s);
        ctx.quadraticCurveTo(tx + dx * 0.5 * s, base - 126 * s, tx + dx * s, base + dy * s + 30 * s);
        ctx.stroke(); }
    }
  } else if (theme.silhouette === 'volcano') {
    const vx = x0 + w * 0.12;
    ctx.beginPath(); ctx.moveTo(vx - 96, base); ctx.lineTo(vx - 26, base - 118);
    ctx.lineTo(vx + 30, base - 118); ctx.lineTo(vx + 104, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,140,60,0.95)';
    ctx.beginPath(); ctx.ellipse(vx + 2, base - 118, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,50,0.85)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(vx + 8, base - 114);
    ctx.quadraticCurveTo(vx + 26, base - 66, vx + 44, base - 8); ctx.stroke();
    ctx.strokeStyle = sil; pine(x0 + w * 0.93, base, 58);
  } else if (theme.silhouette === 'obelisk') {
    const ox2 = x0 + w * 0.10;
    ctx.beginPath(); ctx.moveTo(ox2 - 13, base); ctx.lineTo(ox2 - 9, base - 128);
    ctx.lineTo(ox2, base - 148); ctx.lineTo(ox2 + 9, base - 128); ctx.lineTo(ox2 + 13, base);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x0 + w * 0.86, base);
    ctx.quadraticCurveTo(x0 + w * 0.93, base - 56, x0 + w * 1.0, base); ctx.closePath(); ctx.fill();
    ctx.fillRect(x0 + w * 0.905, base - 58, 7, 58);
    ctx.beginPath(); ctx.moveTo(x0 + w * 0.885, base - 58); ctx.lineTo(x0 + w * 0.908, base - 78);
    ctx.lineTo(x0 + w * 0.932, base - 58); ctx.closePath(); ctx.fill();
  } else { // pines under aurora
    pine(x0 + w * 0.07, base, 96); pine(x0 + w * 0.13, base, 70);
    pine(x0 + w * 0.90, base, 88); pine(x0 + w * 0.955, base, 64);
  }
  ctx.restore();
}
function paintBackdrop(ctx, B, t, theme) {
  const x0 = BOARD.x, y0 = BOARD.y, w = BOARD.w, h = BOARD.h;
  const sky = ctx.createLinearGradient(x0, y0, x0, y0 + h * 0.62);
  sky.addColorStop(0, theme.sky[0]); sky.addColorStop(0.55, theme.sky[1]);
  sky.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(x0, y0, w, h);
  const r = rng(B.mission.seed * 3 + 77);
  for (let i = 0; i < theme.stars; i++) {
    ctx.fillStyle = `rgba(247,239,219,${0.25 + r() * 0.65})`;
    ctx.beginPath(); ctx.arc(x0 + r() * w, y0 + r() * h * 0.34, 0.8 + r() * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  if (theme.aurora) for (let band = 0; band < 3; band++) {
    ctx.save(); ctx.globalAlpha = 0.16 - band * 0.04;
    ctx.strokeStyle = band === 1 ? '#7af0c8' : '#5ab8e8'; ctx.lineWidth = 17 - band * 4;
    ctx.lineCap = 'round'; ctx.beginPath();
    for (let px = 0; px <= w; px += 40) {
      const py = y0 + 44 + band * 30 + Math.sin(px / 150 + t * 0.35 + band * 1.7) * 22;
      px === 0 ? ctx.moveTo(x0 + px, py) : ctx.lineTo(x0 + px, py);
    }
    ctx.stroke(); ctx.restore();
  }
  const orbX = x0 + w * 0.80, orbY = y0 + h * 0.30;
  const halo = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 190);
  halo.addColorStop(0, theme.orb === 'moon' ? 'rgba(225,235,250,0.55)' : 'rgba(250,205,130,0.85)');
  halo.addColorStop(0.3, 'rgba(240,190,120,0.22)'); halo.addColorStop(1, 'rgba(240,190,120,0)');
  ctx.fillStyle = halo; ctx.fillRect(orbX - 200, orbY - 200, 400, 400);
  ctx.fillStyle = theme.orbColor;
  ctx.beginPath(); ctx.arc(orbX, orbY, theme.orb === 'moon' ? 24 : 30, 0, Math.PI * 2); ctx.fill();
  if (theme.orb === 'moon') { // crescent shadow + craters
    ctx.fillStyle = theme.sky[1]; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(orbX + 11, orbY - 6, 20, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(255,246,210,0.9)';
    ctx.beginPath(); ctx.arc(orbX - 6, orbY - 6, 21, 0, Math.PI * 2); ctx.fill();
  }
  const ridge = (baseY, amp, color, seed, pines) => {
    const rr = rng(seed); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x0, baseY);
    for (let px = 0; px <= w; px += 44)
      ctx.quadraticCurveTo(x0 + px + 22, baseY - amp * (0.4 + rr()), x0 + px + 44, baseY - amp * rr() * 0.5);
    ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.closePath(); ctx.fill();
    if (pines) for (let i = 0; i < 26; i++) {
      const px = x0 + rr() * w, py = baseY - rr() * amp * 0.55, s = 12 + rr() * 20;
      ctx.beginPath(); ctx.moveTo(px - s * 0.36, py); ctx.lineTo(px, py - s);
      ctx.lineTo(px + s * 0.36, py); ctx.closePath(); ctx.fill();
    }
  };
  ridge(y0 + h * 0.40, 52, theme.ridges[0], 11, false);
  ridge(y0 + h * 0.47, 44, theme.ridges[1], 23, true);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = theme.mist;
  for (let i = 0; i < 5; i++) {
    const mx = x0 + ((r() * w + t * 6) % (w + 240)) - 120;
    ctx.beginPath(); ctx.ellipse(mx, y0 + h * (0.44 + i * 0.03), 150, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ridge(y0 + h * 0.55, 36, theme.ridges[2], 37, true);
  paintSilhouette(ctx, theme, x0, y0, w, h, t);
}
// The island slab: board diamond extruded into banded earth with roots, so
// the map reads as a physical diorama object, not a flat sheet.
function paintIslandSlab(ctx, B, theme, t) {
  const top = cellCenter(0, 0), right = cellCenter(COLS - 1, 0);
  const bottom = cellCenter(COLS - 1, ROWS - 1), left = cellCenter(0, ROWS - 1);
  const T = { x: top.cx, y: top.cy - ISO.th / 2 }, R = { x: right.cx + ISO.tw / 2, y: right.cy };
  const Bo = { x: bottom.cx, y: bottom.cy + ISO.th / 2 }, L = { x: left.cx - ISO.tw / 2, y: left.cy };
  const depth = 62;
  ctx.fillStyle = 'rgba(10,16,30,0.35)';
  ctx.beginPath(); ctx.ellipse(Bo.x, Bo.y + depth + 34, 300, 26, 0, 0, Math.PI * 2); ctx.fill();
  const face = (a, b, cols) => {
    for (let i = 0; i < cols.length; i++) {
      const d0 = depth * i / cols.length, d1 = depth * (i + 1) / cols.length;
      const taper = d => 1 - d / depth * 0.16, mid = (T.x + Bo.x) / 2;
      const px = (p, d) => mid + (p.x - mid) * taper(d);
      ctx.fillStyle = cols[i]; ctx.beginPath();
      ctx.moveTo(px(a, d0), a.y + d0); ctx.lineTo(px(b, d0), b.y + d0);
      ctx.lineTo(px(b, d1), b.y + d1); ctx.lineTo(px(a, d1), a.y + d1);
      ctx.closePath(); ctx.fill();
    }
  };
  face(L, Bo, theme.cliffL);
  face(Bo, R, theme.cliffR);
  const r = rng(B.mission.seed + 555);
  // strata cracks + embedded stones so the cliff face has character
  ctx.strokeStyle = 'rgba(20,14,8,0.4)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const onRight = r() > 0.5, f = 0.15 + r() * 0.7;
    const ax = onRight ? Bo.x + (R.x - Bo.x) * f : L.x + (Bo.x - L.x) * f;
    const ay = (onRight ? Bo.y + (R.y - Bo.y) * f : L.y + (Bo.y - L.y) * f) + 8 + r() * 40;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.lineTo(ax + (r() - 0.5) * 26, ay + 9 + r() * 12); ctx.stroke();
  }
  if (theme.crystals) for (let i = 0; i < 9; i++) { // glowing shards in the cliff
    const onRight = r() > 0.45, f = 0.12 + r() * 0.76;
    const ax = onRight ? Bo.x + (R.x - Bo.x) * f : L.x + (Bo.x - L.x) * f;
    const ay = (onRight ? Bo.y + (R.y - Bo.y) * f : L.y + (Bo.y - L.y) * f) + 12 + r() * 38;
    const s = 6 + r() * 9, pulse = 0.65 + 0.35 * Math.sin(t * 2.2 + i * 1.7);
    ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = theme.crystals;
    ctx.shadowColor = theme.crystals; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(ax, ay - s); ctx.lineTo(ax + s * 0.42, ay);
    ctx.lineTo(ax, ay + s * 0.7); ctx.lineTo(ax - s * 0.42, ay); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(30,20,12,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { // hanging roots
    const rx = L.x + 60 + r() * (R.x - L.x - 120), ry = Bo.y + 6 + r() * 30;
    ctx.beginPath(); ctx.moveTo(rx, ry - 26);
    ctx.quadraticCurveTo(rx + (r() - 0.5) * 16, ry, rx + (r() - 0.5) * 26, ry + 22 + r() * 26);
    ctx.stroke();
  }
  if (theme.waterfall > 0) { // a fall spilling off the island's front edge
    const fx = Bo.x + (R.x - Bo.x) * 0.42, fy = Bo.y + (R.y - Bo.y) * 0.42;
    const fw = 26 * theme.waterfall + 8, fh = 128;
    const g = ctx.createLinearGradient(fx, fy, fx, fy + fh);
    g.addColorStop(0, 'rgba(205,238,250,0.92)'); g.addColorStop(1, 'rgba(160,215,240,0.12)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(fx - fw / 2, fy);
    ctx.quadraticCurveTo(fx - fw * 0.28, fy + fh * 0.55, fx - fw * 0.62, fy + fh);
    ctx.lineTo(fx + fw * 0.62, fy + fh);
    ctx.quadraticCurveTo(fx + fw * 0.28, fy + fh * 0.55, fx + fw / 2, fy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.7;
    for (let i = 0; i < 4; i++) {
      const sx = fx - fw / 2 + (i + 0.5) * fw / 4, off = (t * 90 + i * 31) % 44;
      ctx.beginPath(); ctx.moveTo(sx, fy + off); ctx.lineTo(sx, fy + off + 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, fy + off + 52); ctx.lineTo(sx, fy + off + 78); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,246,252,0.5)';
    ctx.beginPath(); ctx.ellipse(fx, fy + fh + 4, fw * 1.5, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function paintTileBase(ctx, B, x, y, t, theme) {
  const { cx, cy } = cellCenter(x, y), kind = B.grid[y][x];
  const r = rng(B.mission.seed + x * 131 + y * 17);
  const tint = SOFT_TINT[kind] || terrainAt(B, x, y).tint;
  const lift = kind === 'hill' ? 7 : 0;
  const g = ctx.createLinearGradient(cx - 34, cy - 17, cx + 34, cy + 17);
  g.addColorStop(0, shadeHex(tint, 14)); g.addColorStop(1, shadeHex(tint, -16));
  diamond(ctx, cx, cy - lift, ISO.tw, ISO.th); ctx.fillStyle = g; ctx.fill();
  ctx.save(); diamond(ctx, cx, cy - lift, ISO.tw, ISO.th); ctx.clip();
  for (let i = 0; i < 7; i++) { // painterly dabs inside the diamond
    ctx.save(); ctx.globalAlpha = 0.07 + r() * 0.09;
    ctx.fillStyle = r() > 0.45 ? '#f4ecd2' : '#24381e';
    ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * 52, cy - lift + (r() - 0.5) * 24,
      8 + r() * 16, 4 + r() * 7, r() * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  if (kind === 'river') {
    ctx.strokeStyle = 'rgba(225,244,255,0.65)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      const yy = cy - 8 + i * 8, ph = t * 1.6 + x + y + i;
      ctx.moveTo(cx - 26, yy + Math.sin(ph) * 1.6);
      ctx.quadraticCurveTo(cx, yy - 4, cx + 26, yy + Math.cos(ph) * 1.6); ctx.stroke(); }
  } else if (kind === 'bridge') {
    ctx.fillStyle = '#8a6f4c'; diamond(ctx, cx, cy, ISO.tw * 0.92, ISO.th * 0.92); ctx.fill();
    ctx.strokeStyle = '#6e5638'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath();
      ctx.moveTo(cx + i * 12 - 8, cy - 8); ctx.lineTo(cx + i * 12 + 8, cy + 8); ctx.stroke(); }
  } else if (kind === 'ember') {
    ctx.fillStyle = '#e8913a'; ctx.beginPath();
    ctx.moveTo(cx, cy - 22); ctx.quadraticCurveTo(cx + 9, cy - 4, cx + 4, cy + 6);
    ctx.quadraticCurveTo(cx, cy + 10, cx - 4, cy + 6);
    ctx.quadraticCurveTo(cx - 9, cy - 4, cx, cy - 22); ctx.fill();
    ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(cx, cy + 1, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 4); ctx.lineTo(cx - 4, cy - 4);
    ctx.lineTo(cx + 10, cy + 3); ctx.lineTo(cx + 24, cy - 5); ctx.stroke();
  } else if (kind === 'altar') {
    ctx.strokeStyle = 'rgba(240,199,94,0.9)'; ctx.lineWidth = 2.2;
    diamond(ctx, cx, cy, ISO.tw * 0.8, ISO.th * 0.8); ctx.stroke();
    ctx.fillStyle = '#7ac74f'; ctx.beginPath(); ctx.arc(cx, cy - 16, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8f2b8'; ctx.beginPath(); ctx.arc(cx - 2, cy - 18, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'bog' || kind === 'moss' || kind === 'sand') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = kind === 'bog' ? 'rgba(160,190,80,0.55)'
        : kind === 'moss' ? 'rgba(90,160,105,0.6)' : 'rgba(190,150,90,0.55)';
      ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * 44, cy + (r() - 0.5) * 18,
        5 + r() * 7, 2.6 + r() * 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else { // meadow grass strokes
    ctx.strokeStyle = 'rgba(38,78,34,0.6)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const gx = cx + (r() - 0.5) * 46, gy = cy + (r() - 0.5) * 16;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx - 2, gy - 7, gx - 5, gy - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 8, gx + 5, gy - 9); ctx.stroke(); }
  }
  ctx.restore();
  // stage surface wash + themed speckle: snow dust, sand sparkle, ember
  // cracks, spore dots — the island floor itself carries the biome
  ctx.save(); diamond(ctx, cx, cy - lift, ISO.tw, ISO.th); ctx.clip();
  ctx.fillStyle = theme.wash; ctx.fillRect(cx - 38, cy - lift - 20, 76, 40);
  const sr = rng(B.mission.seed * 7 + x * 71 + y * 37);
  if (theme.particle === 'snow') {
    ctx.fillStyle = 'rgba(245,250,255,0.75)';
    for (let i = 0; i < 5; i++) { ctx.beginPath();
      ctx.ellipse(cx + (sr() - 0.5) * 48, cy - lift + (sr() - 0.5) * 18,
        5 + sr() * 8, 2.4 + sr() * 2.6, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (theme.particle === 'embers') {
    ctx.strokeStyle = `rgba(255,${120 + Math.floor(sr() * 60)},50,0.8)`; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx - 20 + sr() * 10, cy - lift + 4);
    ctx.lineTo(cx - 4, cy - lift - 3); ctx.lineTo(cx + 12 + sr() * 10, cy - lift + 3); ctx.stroke();
  } else if (theme.particle === 'sand') {
    ctx.strokeStyle = 'rgba(190,150,90,0.65)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      ctx.moveTo(cx - 24, cy - lift - 6 + i * 7);
      ctx.quadraticCurveTo(cx, cy - lift - 11 + i * 7, cx + 24, cy - lift - 6 + i * 7); ctx.stroke(); }
  } else if (theme.particle === 'spores' || theme.particle === 'fireflies') {
    ctx.fillStyle = theme.particle === 'spores' ? 'rgba(190,240,160,0.7)' : 'rgba(247,231,160,0.55)';
    for (let i = 0; i < 4; i++) { ctx.beginPath();
      ctx.arc(cx + (sr() - 0.5) * 50, cy - lift + (sr() - 0.5) * 18, 1.6 + sr() * 1.4, 0, Math.PI * 2);
      ctx.fill(); }
  }
  ctx.restore();
  diamond(ctx, cx, cy - lift, ISO.tw, ISO.th);
  ctx.strokeStyle = 'rgba(26,40,24,0.28)'; ctx.lineWidth = 1.1; ctx.stroke();
  if (lift) { // hill side faces
    ctx.fillStyle = 'rgba(90,76,44,0.85)'; ctx.beginPath();
    ctx.moveTo(cx - ISO.tw / 2, cy - lift); ctx.lineTo(cx, cy + ISO.th / 2 - lift);
    ctx.lineTo(cx, cy + ISO.th / 2); ctx.lineTo(cx - ISO.tw / 2, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,100,58,0.9)'; ctx.beginPath();
    ctx.moveTo(cx + ISO.tw / 2, cy - lift); ctx.lineTo(cx, cy + ISO.th / 2 - lift);
    ctx.lineTo(cx, cy + ISO.th / 2); ctx.lineTo(cx + ISO.tw / 2, cy); ctx.closePath(); ctx.fill();
  }
}
export function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function tileOverlay(ctx, x, y, fill, stroke) {
  const { cx, cy } = cellCenter(x, y);
  diamond(ctx, cx, cy, ISO.tw - 4, ISO.th - 3); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke(); }
}
// Small parchment chip that makes the hedge mechanic legible in the scene:
// thorn wall reflects, bloom heals, seedling is still growing.
function hedgeBadge(ctx, h, cx, topY) {
  const label = h.stage === 2 ? '+ BLOOM HEAL' : h.stage === 1 ? '↩ THORN REFLECT' : '❧ GROWING';
  ctx.save(); ctx.font = '700 10.5px Fredoka, sans-serif';
  const w = ctx.measureText(label).width + 16;
  const g = ctx.createLinearGradient(cx, topY, cx, topY + 17);
  if (h.stage === 2) { g.addColorStop(0, '#fbe3ee'); g.addColorStop(1, '#f3c3d8'); }
  else { g.addColorStop(0, '#eef6da'); g.addColorStop(1, '#d4e6ae'); }
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  roundRect(ctx, cx - w / 2, topY, w, 17, 8); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  roundRect(ctx, cx - w / 2, topY, w, 17, 8);
  ctx.strokeStyle = h.stage === 2 ? '#b04a78' : '#4a7c2f'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  fitText(ctx, label, cx, topY + 9, w - 8, '700 10.5px Fredoka, sans-serif',
    h.stage === 2 ? '#7c2a50' : '#2e521f', 'center');
}
function drawUnitBars(ctx, u, cx, topY) {
  const w = 58, x = cx - w / 2, y = topY;
  ctx.fillStyle = 'rgba(16,24,18,0.85)'; roundRect(ctx, x - 2, y - 2, w + 4, 21, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.55)'; ctx.lineWidth = 1;
  roundRect(ctx, x - 2, y - 2, w + 4, 21, 7); ctx.stroke();
  const frac = Math.max(0, u.hp / u.maxHp);
  const g = ctx.createLinearGradient(x, y, x, y + 7);
  if (u.side === 'hero') { g.addColorStop(0, '#63d17e'); g.addColorStop(1, '#2e8a45'); }
  else { g.addColorStop(0, '#f07070'); g.addColorStop(1, '#b83333'); }
  ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(4, w * frac), 5, 2); ctx.fill();
  ctx.fillStyle = '#f7efdb'; ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('HP ' + u.hp + ' / ' + u.maxHp, cx, y + 13);
  const tags = [];
  if (u.poison) tags.push('☠' + u.poison);
  if (u.burn) tags.push('♨' + u.burn);
  if (u.stun) tags.push('✦stun');
  if (u.buffAtk) tags.push('▲' + u.buffAtk);
  if (tags.length) { ctx.font = '800 10px Nunito, sans-serif'; ctx.fillStyle = '#f0c75e';
    ctx.fillText(tags.join(' '), cx, y + 27); }
}
// Board landmark: one big set-piece per stage at the island's back corner,
// depth-sorted with the units so the stage has a place, not just a palette.
function drawLandmark(ctx, theme, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(1.28, 1.28); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(20,30,18,0.30)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 8, 44, 11, 0, 0, Math.PI * 2); ctx.fill();
  const stone = '#8d8474', stoneD = '#6a6252', wood = '#6e5136', woodD = '#4e3823';
  if (theme.landmark === 'gate') { // thorn gate with a hanging lantern
    for (const s of [-1, 1]) {
      ctx.fillStyle = wood; roundRect(ctx, cx + s * 34 - 6, cy - 96, 12, 104, 4); ctx.fill();
      ctx.fillStyle = woodD; roundRect(ctx, cx + s * 34 - 6, cy - 96, 5, 104, 3); ctx.fill();
    }
    ctx.strokeStyle = wood; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy - 62, 36, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#3f6e33'; ctx.lineWidth = 4.5;
    for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6;
      const gx = cx + Math.cos(a) * 36, gy = cy - 62 + Math.sin(a) * 36;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * 13, gy + Math.sin(a) * 13 - 6);
      ctx.stroke(); }
    ctx.fillStyle = '#e88bb0';
    for (const [dx, dy] of [[-34, -84], [30, -92], [-6, -104], [36, -58]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4.6, 0, Math.PI * 2); ctx.fill(); }
    const sway = Math.sin(t * 1.6) * 3;
    ctx.strokeStyle = woodD; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - 98); ctx.lineTo(cx + sway, cy - 76); ctx.stroke();
    ctx.fillStyle = '#f7c95e'; ctx.shadowColor = '#f7c95e'; ctx.shadowBlur = 13;
    roundRect(ctx, cx + sway - 6, cy - 76, 12, 15, 3); ctx.fill(); ctx.shadowBlur = 0;
  } else if (theme.landmark === 'well') { // mossy stone well
    ctx.fillStyle = stone; ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 34, 15, 0, 0, Math.PI); ctx.fill();
    ctx.fillRect(cx - 34, cy - 26, 68, 19);
    ctx.fillStyle = stoneD; ctx.beginPath();
    ctx.ellipse(cx, cy - 26, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e4049'; ctx.beginPath();
    ctx.ellipse(cx, cy - 26, 26, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,240,230,0.75)'; ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 28, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
    for (const s of [-1, 1]) { ctx.fillStyle = wood;
      roundRect(ctx, cx + s * 30 - 4, cy - 86, 8, 64, 3); ctx.fill(); }
    ctx.fillStyle = '#4a6e5a'; ctx.beginPath();
    ctx.moveTo(cx - 44, cy - 82); ctx.lineTo(cx, cy - 108); ctx.lineTo(cx + 44, cy - 82);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = woodD; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - 84); ctx.lineTo(cx, cy - 52); ctx.stroke();
    ctx.fillStyle = wood; ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 52); ctx.lineTo(cx + 9, cy - 52); ctx.lineTo(cx + 6, cy - 36);
    ctx.lineTo(cx - 6, cy - 36); ctx.closePath(); ctx.fill();
  } else if (theme.landmark === 'statue') { // hooded warden statue, moss on stone
    ctx.fillStyle = stoneD; roundRect(ctx, cx - 26, cy - 14, 52, 20, 4); ctx.fill();
    ctx.fillStyle = stone; roundRect(ctx, cx - 20, cy - 30, 40, 18, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 19, cy - 28);
    ctx.quadraticCurveTo(cx - 15, cy - 78, cx - 8, cy - 96);
    ctx.quadraticCurveTo(cx, cy - 108, cx + 8, cy - 96);
    ctx.quadraticCurveTo(cx + 16, cy - 74, cx + 19, cy - 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = stoneD; ctx.beginPath();
    ctx.ellipse(cx, cy - 92, 10.5, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,150,80,0.85)';
    for (const [dx, dy, r] of [[-13, -58, 7], [12, -44, 6], [-8, -96, 5], [15, -80, 5]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r, r * 0.6, 0.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = stoneD; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 24, cy - 26); ctx.lineTo(cx + 29, cy - 104); ctx.stroke();
    ctx.fillStyle = '#8ed45f'; ctx.shadowColor = '#8ed45f'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(cx + 29, cy - 110, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  } else if (theme.landmark === 'arch') { // broken stone arch, vines in the cracks
    for (const [s, hh] of [[-1, 92], [1, 64]]) {
      ctx.fillStyle = stone; roundRect(ctx, cx + s * 32 - 9, cy - hh, 18, hh + 6, 4); ctx.fill();
      ctx.fillStyle = stoneD; roundRect(ctx, cx + s * 32 - 9, cy - hh, 7, hh + 6, 3); ctx.fill();
      ctx.fillStyle = stone; roundRect(ctx, cx + s * 32 - 13, cy - 12, 26, 13, 3); ctx.fill();
    }
    ctx.strokeStyle = stone; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy - 58, 33, Math.PI * 1.02, Math.PI * 1.62); ctx.stroke();
    ctx.strokeStyle = '#4a7c3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 38, cy - 88);
    ctx.quadraticCurveTo(cx - 30, cy - 50, cx - 40, cy - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 26, cy - 62);
    ctx.quadraticCurveTo(cx + 36, cy - 38, cx + 30, cy - 14); ctx.stroke();
    ctx.fillStyle = '#7ac74f';
    for (const [dx, dy] of [[-36, -66], [-33, -36], [31, -44], [-24, -92]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (theme.landmark === 'mushrooms') { // glowing sporecap cluster
    drawAsset(ctx, 'prop-toadstool', cx - 8, cy - 34, 104, 1);
    drawAsset(ctx, 'prop-toadstool', cx + 34, cy - 14, 62, 1);
    drawAsset(ctx, 'prop-fern', cx - 40, cy - 8, 52, 0.95);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.fillStyle = `rgba(190,240,160,${0.35 + pulse * 0.3})`;
    ctx.shadowColor = '#b8f0a0'; ctx.shadowBlur = 12;
    for (const [dx, dy] of [[-26, -76], [2, -92], [22, -64]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.shadowBlur = 0;
  } else if (theme.landmark === 'campfire') { // great war-camp fire
    const glow = ctx.createRadialGradient(cx, cy - 26, 6, cx, cy - 26, 86);
    glow.addColorStop(0, 'rgba(255,170,80,0.5)'); glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx - 90, cy - 116, 180, 180);
    drawAsset(ctx, 'prop-campfire', cx, cy - 20, 96, 1);
    ctx.strokeStyle = woodD; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.beginPath();
      ctx.moveTo(cx + s * 40, cy + 4); ctx.lineTo(cx + s * 12, cy - 74); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 34, cy - 62); ctx.lineTo(cx + 34, cy - 62); ctx.stroke();
    ctx.fillStyle = '#3a2c20'; roundRect(ctx, cx - 13, cy - 64, 26, 20, 5); ctx.fill();
    ctx.fillStyle = '#574434'; ctx.beginPath();
    ctx.ellipse(cx, cy - 64, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  } else { // crystals: a glowing shard cluster
    const pulse = 0.7 + 0.3 * Math.sin(t * 2);
    ctx.save(); ctx.shadowColor = theme.crystals || '#9adcf5'; ctx.shadowBlur = 16 * pulse;
    for (const [dx, hh, ww, lean] of [[0, 104, 17, 0], [-26, 66, 12, -0.22], [27, 78, 13, 0.2],
        [-44, 40, 9, -0.4], [45, 46, 10, 0.38]]) {
      const g = ctx.createLinearGradient(cx + dx, cy - hh, cx + dx, cy);
      g.addColorStop(0, '#eaf7ff'); g.addColorStop(1, theme.crystals || '#9adcf5');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(cx + dx + lean * hh, cy - hh);
      ctx.lineTo(cx + dx + ww, cy - hh * 0.32); ctx.lineTo(cx + dx + ww * 0.6, cy + 4);
      ctx.lineTo(cx + dx - ww * 0.6, cy + 4); ctx.lineTo(cx + dx - ww, cy - hh * 0.32);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
// Ambient particles per stage: fireflies, falling leaves, snow, embers, ash,
// spores, sand drift, mist motes. Deterministic field, animated by time.
function paintParticles(ctx, B, theme, t, reduced) {
  const r = rng(B.mission.seed * 13 + 31);
  const n = reduced ? 14 : 42;
  for (let i = 0; i < n; i++) {
    const bx = BOARD.x + r() * BOARD.w, by = BOARD.y + r() * BOARD.h;
    const sp = 0.5 + r(), ph = r() * Math.PI * 2, sz = 1.4 + r() * 2.2;
    let px = bx, py = by, alpha = 0.5, color = '#f7efdb';
    if (theme.particle === 'fireflies') {
      px = bx + Math.sin(t * sp + ph) * 26; py = by + Math.cos(t * sp * 0.8 + ph) * 16;
      alpha = 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.8 + ph * 3));
      color = '#f2e28a';
    } else if (theme.particle === 'leaves') {
      py = BOARD.y + ((by - BOARD.y + t * 22 * sp) % BOARD.h);
      px = bx + Math.sin(t * 1.4 + ph) * 20; color = i % 3 ? '#a8c86a' : '#e8b56a'; alpha = 0.75;
    } else if (theme.particle === 'snow') {
      py = BOARD.y + ((by - BOARD.y + t * 30 * sp) % BOARD.h);
      px = bx + Math.sin(t + ph) * 12; color = '#ffffff'; alpha = 0.85;
    } else if (theme.particle === 'embers') {
      py = BOARD.y + BOARD.h - ((BOARD.y + BOARD.h - by + t * 36 * sp) % BOARD.h);
      px = bx + Math.sin(t * 2 + ph) * 14;
      color = i % 3 ? '#ffb060' : '#ff7a3a'; alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + ph));
    } else if (theme.particle === 'ash') {
      py = BOARD.y + ((by - BOARD.y + t * 16 * sp) % BOARD.h);
      px = bx + Math.sin(t * 0.9 + ph) * 18; color = '#cfc4de'; alpha = 0.55;
    } else if (theme.particle === 'spores') {
      px = bx + Math.sin(t * sp * 0.7 + ph) * 30; py = by + Math.cos(t * sp + ph) * 20;
      color = '#c8f0a8'; alpha = 0.3 + 0.55 * Math.abs(Math.sin(t * 1.5 + ph));
    } else if (theme.particle === 'sand') {
      px = BOARD.x + ((bx - BOARD.x + t * 46 * sp) % BOARD.w);
      py = by + Math.sin(t * 2.2 + ph) * 7; color = '#f2d89a'; alpha = 0.5;
    } else { // mist motes
      px = bx + Math.sin(t * 0.4 + ph) * 34; py = by + Math.cos(t * 0.3 + ph) * 10;
      color = '#dff2e4'; alpha = 0.32;
    }
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    if (theme.particle === 'fireflies' || theme.particle === 'embers') {
      ctx.shadowColor = color; ctx.shadowBlur = 7;
    }
    ctx.beginPath();
    if (theme.particle === 'leaves') ctx.ellipse(px, py, sz * 1.7, sz, t + ph, 0, Math.PI * 2);
    else ctx.arc(px, py, sz, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }
}
// Full diorama battle scene: backdrop, island slab, iso tiles, depth-sorted
// props / hedges / big units, overlays, forecast telegraphs, idle hint.
export function drawBattleBoard(ctx, B, ui, t) {
  navyPanel(ctx, BOARD.x - 14, BOARD.y - 14, BOARD.w + 28, BOARD.h + 28);
  ctx.save(); roundRect(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 10); ctx.clip();
  const theme = stageTheme(B);
  paintBackdrop(ctx, B, t, theme);
  paintIslandSlab(ctx, B, theme, t);
  for (let s = 0; s <= COLS + ROWS - 2; s++)
    for (let x = 0; x < COLS; x++) { const y = s - x;
      if (y >= 0 && y < ROWS) paintTileBase(ctx, B, x, y, t, theme); }
  if (ui.danger && ui.dangerSet) for (const k of ui.dangerSet) {
    const [x, y] = k.split(',').map(Number);
    tileOverlay(ctx, x, y, 'rgba(232,74,74,0.34)', 'rgba(255,130,118,0.6)'); }
  if (ui.moveTiles) for (const k of ui.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    tileOverlay(ctx, x, y, 'rgba(96,224,140,0.38)', 'rgba(200,255,218,0.9)'); }
  if (ui.targetTiles) for (const p of ui.targetTiles)
    tileOverlay(ctx, p.x, p.y, 'rgba(255,120,80,0.34)', 'rgba(255,196,150,0.95)');
  if (ui.plantTiles) for (const p of ui.plantTiles) {
    tileOverlay(ctx, p.x, p.y, 'rgba(170,255,150,0.34)', 'rgba(220,255,200,0.9)');
    const { cx, cy } = cellCenter(p.x, p.y);
    ctx.fillStyle = '#2e6e2a'; ctx.font = '700 20px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❧', cx, cy - 2); }
  // depth-sorted upright entities: library props, hedges, units
  const ents = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const kind = B.grid[y][x];
    const prop = terrainProp(kind, (x * 31 + y * 57 + B.mission.seed) >>> 0);
    const occupied = B.units.some(u => u.alive && u.x === x && u.y === y) || hedgeAt(B, x, y);
    if (prop && !occupied) ents.push({ d: x + y - 0.4, kind: 'prop', x, y, prop, tileKind: kind });
  }
  const lmTile = { x: 2, y: 0 };
  if (!B.units.some(u => u.alive && u.x === lmTile.x && u.y === lmTile.y) && !hedgeAt(B, lmTile.x, lmTile.y))
    ents.push({ d: lmTile.x + lmTile.y - 0.2, kind: 'landmark', x: lmTile.x, y: lmTile.y });
  for (const h of B.hedges.values()) ents.push({ d: h.x + h.y, kind: 'hedge', h });
  for (const u of B.units) if (u.alive) ents.push({ d: u.x + u.y + 0.1, kind: 'unit', u });
  ents.sort((a, b) => a.d - b.d);
  const anim = ui.animPos || {}, namePlates = [], hedgeBadges = [];
  for (const e of ents) {
    if (e.kind === 'prop') {
      const { cx, cy } = cellCenter(e.x, e.y);
      const big = e.tileKind === 'forest' || e.tileKind === 'altar';
      ctx.save(); ctx.fillStyle = 'rgba(24,38,20,0.28)';
      ctx.beginPath(); ctx.ellipse(cx + 3, cy + 6, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.filter = 'saturate(0.92) brightness(0.98)';
      drawAsset(ctx, e.prop, cx, cy - (big ? 24 : 10), big ? 68 : 40, 0.96);
      ctx.restore();
    } else if (e.kind === 'landmark') {
      const { cx, cy } = cellCenter(e.x, e.y);
      drawLandmark(ctx, theme, cx, cy + 4, t);
    } else if (e.kind === 'hedge') {
      const h = e.h, { cx, cy } = cellCenter(h.x, h.y);
      drawHedge(ctx, h, cx, cy - 16, 96, t, ui.reducedMotion);
      hedgeBadges.push({ h, cx, cy }); // drawn topmost, never under a unit
      if (h.stage >= 1) {
        ctx.fillStyle = 'rgba(20,30,18,0.65)';
        roundRect(ctx, cx - 20, cy + 12, 40, 9, 4); ctx.fill();
        ctx.fillStyle = '#8ed45f';
        roundRect(ctx, cx - 18, cy + 14, 36 * Math.max(0, h.hp / 20), 5, 2); ctx.fill();
      }
    } else {
      const u = e.u, base = cellCenter(u.x, u.y);
      const pos = anim[u.uid] || base;
      const size = u.boss ? 126 : u.side === 'hero' ? 112 : 104; // 12.5–15% of screen height
      const feetY = pos.cy + 12, centreY = feetY - size * 0.42;
      // team base: gold-green for wardens, crimson for foes
      ctx.save();
      ctx.fillStyle = u.side === 'hero' ? 'rgba(38,120,62,0.85)' : 'rgba(150,44,44,0.85)';
      ctx.beginPath(); ctx.ellipse(pos.cx, feetY + 2, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = u.side === 'hero' ? '#f0c75e' : '#f0a08a'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
      if (ui.activeUid === u.uid) {
        const pulse = ui.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.4);
        ctx.save(); ctx.strokeStyle = `rgba(240,199,94,${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 3.6; ctx.shadowColor = 'rgba(240,199,94,0.95)';
        ctx.shadowBlur = ui.reducedMotion ? 0 : 8 + pulse * 8;
        ctx.beginPath(); ctx.ellipse(pos.cx, feetY + 2, 38 + pulse * 4, 13 + pulse * 2, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
      if (ui.flash && ui.flash[u.uid] > performance.now()) {
        ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(pos.cx, centreY, size * 0.34, size * 0.46, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
      }
      drawUnitSprite(ctx, u, pos.cx, centreY, size, t, ui.reducedMotion, 1);
      drawUnitBars(ctx, u, pos.cx, feetY - size - 30);
      if (ui.activeUid === u.uid || u.boss || (ui.forecast && ui.forecast.def === u) || ui.inspect === u)
        namePlates.push({ u, cx: pos.cx, feetY });
      if (u.side === 'foe' && u.intent) {
        const ix = pos.cx + 42, iy = feetY - size - 8;
        ctx.fillStyle = u.boss ? '#8e2b2b' : 'rgba(24,32,52,0.9)';
        ctx.beginPath(); ctx.arc(ix, iy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#f7efdb'; ctx.font = '700 12px Nunito, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(u.intent, ix, iy + 1);
      }
      if (u.shield > 0) { ctx.strokeStyle = 'rgba(150,220,255,0.85)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(pos.cx, centreY, size * 0.40, size * 0.50, 0, 0, Math.PI * 2);
        ctx.stroke(); }
    }
  }
  for (const { u, cx, feetY } of namePlates) {
    const label = u.name.toUpperCase();
    ctx.save(); ctx.font = '700 11px Fredoka, sans-serif';
    const w = Math.min(150, ctx.measureText(label).width + 18);
    const x = Math.max(BOARD.x + 2, Math.min(cx - w / 2, BOARD.x + BOARD.w - w - 2));
    const y = Math.min(feetY + 14, BOARD.y + BOARD.h - 22);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    const g = ctx.createLinearGradient(x, y, x, y + 17);
    g.addColorStop(0, '#f8efd6'); g.addColorStop(1, '#e6d3a4');
    roundRect(ctx, x, y, w, 17, 8); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    roundRect(ctx, x, y, w, 17, 8);
    ctx.strokeStyle = u.side === 'hero' ? '#8a6420' : '#8e3a2b'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    fitText(ctx, label, x + w / 2, y + 9, w - 10, '700 11px Fredoka, sans-serif',
      u.side === 'hero' ? '#3a2c14' : '#6e2418', 'center');
  }
  if (ui.idleHint) {
    const h = ui.idleHint, c1 = cellCenter(h.x, h.y);
    const pulse = ui.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.6);
    if (h.tx !== null && (h.tx !== h.x || h.ty !== h.y)) {
      const c2 = cellCenter(h.tx, h.ty);
      ctx.save(); ctx.strokeStyle = `rgba(240,199,94,${0.5 + pulse * 0.35})`;
      ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(c1.cx, c1.cy - 30); ctx.lineTo(c2.cx, c2.cy - 30); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.ellipse(c2.cx, c2.cy + 12, 40, 14, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,150,110,${0.6 + pulse * 0.4})`; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    diamond(ctx, c1.cx, c1.cy, ISO.tw - 2, ISO.th - 2);
    ctx.fillStyle = `rgba(240,199,94,${0.16 + pulse * 0.14})`; ctx.fill();
    ctx.strokeStyle = `rgba(240,199,94,${0.7 + pulse * 0.3})`; ctx.lineWidth = 3.2;
    ctx.shadowColor = 'rgba(240,199,94,0.9)'; ctx.shadowBlur = ui.reducedMotion ? 0 : 6 + pulse * 10;
    ctx.stroke();
    ctx.fillStyle = '#f7e2a0'; ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', c1.cx, c1.cy - 34);
    ctx.restore();
  }
  if (ui.cursor) {
    const { cx, cy } = cellCenter(ui.cursor.x, ui.cursor.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    diamond(ctx, cx, cy, ISO.tw + 4, ISO.th + 3); ctx.stroke();
  }
  drawArrows(ctx, B, ui, t, 'diorama');
  for (const { h, cx, cy } of hedgeBadges) hedgeBadge(ctx, h, cx, cy - 92);
  paintParticles(ctx, B, theme, t, ui.reducedMotion);
  const light = ctx.createRadialGradient(BOARD.x + BOARD.w * 0.8, BOARD.y + BOARD.h * 0.3, 40,
    BOARD.x + BOARD.w * 0.8, BOARD.y + BOARD.h * 0.3, BOARD.w * 0.85);
  light.addColorStop(0, theme.light); light.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = light; ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
  // foreground silhouettes: dark grass + leaves framing the diorama's base
  const fr = rng(B.mission.seed + 909);
  ctx.fillStyle = '#16263e';
  ctx.beginPath(); ctx.moveTo(BOARD.x, BOARD.y + BOARD.h);
  for (let px = 0; px <= BOARD.w; px += 36)
    ctx.quadraticCurveTo(BOARD.x + px + 18, BOARD.y + BOARD.h - 16 - fr() * 30,
      BOARD.x + px + 36, BOARD.y + BOARD.h - 8 - fr() * 14);
  ctx.lineTo(BOARD.x + BOARD.w, BOARD.y + BOARD.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1d3350'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const gx = BOARD.x + fr() * BOARD.w, gy = BOARD.y + BOARD.h - 4;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + (fr() - 0.5) * 14, gy - 22, gx + (fr() - 0.5) * 30, gy - 34 - fr() * 22);
    ctx.stroke();
  }
  ctx.restore();
}
export { key, hedgeAt };

// Direction arrows (Esa, 15 Dec): movement path, attack arc + counter,
// enemy intent when danger is shown, and a facing tick on every unit base.
// Elegant gold/parchment ink, drawn above units but below badges/plates.
function arrowHead(ctx, x, y, ang, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, size * 0.55);
  ctx.lineTo(-size * 0.32, 0); ctx.lineTo(-size * 0.7, -size * 0.55);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function curvedArrow(ctx, p1, p2, lift, color, width, dash, t, reduced) {
  const mx = (p1.cx + p2.cx) / 2, my = Math.min(p1.cy, p2.cy) - lift;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = reduced ? 0 : 7;
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = reduced ? 0 : -t * 30; }
  ctx.beginPath(); ctx.moveTo(p1.cx, p1.cy);
  ctx.quadraticCurveTo(mx, my, p2.cx, p2.cy); ctx.stroke();
  ctx.setLineDash([]);
  const ang = Math.atan2(p2.cy - my, p2.cx - mx);
  arrowHead(ctx, p2.cx, p2.cy, ang, width * 3.4, color);
  ctx.restore();
}
function drawArrows(ctx, B, ui, t, view) {
  const C = (x, y) => viewCenter(x, y, view);
  const lift = view === 'top' ? 26 : 44;
  const chest = u => { const p = (ui.animPos || {})[u.uid] || C(u.x, u.y);
    return { cx: p.cx, cy: p.cy - (view === 'top' ? 16 : 46) }; };
  // facing tick on each unit's base (heroes face east, foes west, until moved)
  for (const u of B.units) {
    if (!u.alive) continue;
    const p = (ui.animPos || {})[u.uid] || C(u.x, u.y);
    const f = u.face || (u.side === 'hero' ? { dx: 1, dy: 0 } : { dx: -1, dy: 0 });
    if (!f.dx && !f.dy) continue;
    let vx, vy;
    if (view === 'top') { vx = f.dx; vy = f.dy; }
    else { vx = (f.dx - f.dy) * 37; vy = (f.dx + f.dy) * 18.5; }
    const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m;
    const bx = p.cx + vx * (view === 'top' ? 27 : 34);
    const by = p.cy + (view === 'top' ? 24 : 14) + vy * (view === 'top' ? 10 : 12);
    arrowHead(ctx, bx, by, Math.atan2(vy, vx), 7,
      u.side === 'hero' ? 'rgba(240,199,94,0.95)' : 'rgba(240,140,120,0.95)');
  }
  // enemy intent: thin crimson threads to the hero each foe would strike
  if (ui.danger) {
    const heroes = B.units.filter(u => u.alive && u.side === 'hero');
    for (const foe of B.units) {
      if (!foe.alive || foe.side !== 'foe') continue;
      const inReach = heroes.filter(h =>
        Math.abs(h.x - foe.x) + Math.abs(h.y - foe.y) <= foe.move + foe.range[1]);
      if (!inReach.length) continue;
      const target = inReach.reduce((m, h) => h.hp < m.hp ? h : m);
      curvedArrow(ctx, chest(foe), chest(target), lift * 0.8,
        'rgba(232,90,80,0.72)', 2.6, [5, 6], t, ui.reducedMotion);
    }
  }
  // movement path: gold road with step dots and a parchment arrowhead
  if (ui.hoverPath && ui.hoverPath.length && ui.active) {
    const pts = [C(ui.active.x, ui.active.y),
      ...ui.hoverPath.map(p => C(p.x, p.y))];
    const yOff = view === 'top' ? 0 : -4;
    ctx.save(); ctx.strokeStyle = 'rgba(217,164,65,0.95)'; ctx.lineWidth = 4;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(240,199,94,0.8)'; ctx.shadowBlur = ui.reducedMotion ? 0 : 6;
    ctx.setLineDash([11, 7]); ctx.lineDashOffset = ui.reducedMotion ? 0 : -t * 42;
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.cx, p.cy + yOff) : ctx.lineTo(p.cx, p.cy + yOff));
    ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    ctx.fillStyle = '#f7e2a0';
    for (const p of pts.slice(1, -1)) {
      ctx.beginPath(); ctx.arc(p.cx, p.cy + yOff, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    arrowHead(ctx, last.cx, last.cy + yOff,
      Math.atan2(last.cy - prev.cy, last.cx - prev.cx), 13, '#f0c75e');
    ctx.restore();
  }
  // attack arc attacker -> target, counter arc back in crimson
  if (ui.forecast) {
    const { atk, def, f } = ui.forecast;
    curvedArrow(ctx, chest(atk), chest(def), lift + 40,
      'rgba(255,210,74,0.98)', 5, null, t, ui.reducedMotion);
    if (f && f.canCounter)
      curvedArrow(ctx, chest(def), chest(atk), lift * 0.55,
        'rgba(240,100,88,0.92)', 3.2, [6, 5], t, ui.reducedMotion);
  }
}

// ---- Top-down view (Esa, 15 Dec): the same battle from directly above —
// square grid read at a glance, painterly terrain, stage theme in the frame,
// wash and particles. State and logic are untouched; only projection differs.
export const TOP = { cell: 62, ox: 54, oy: 134 };
export const topCenter = (x, y) => ({ cx: TOP.ox + x * TOP.cell + TOP.cell / 2,
  cy: TOP.oy + y * TOP.cell + TOP.cell / 2 });
export function topTileAt(p) {
  const x = Math.floor((p.x - TOP.ox) / TOP.cell), y = Math.floor((p.y - TOP.oy) / TOP.cell);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}
export const viewCenter = (x, y, view) => view === 'top' ? topCenter(x, y) : cellCenter(x, y);
export const tileAtView = (p, view) => view === 'top' ? topTileAt(p) : isoTileAt(p);
function topTile(ctx, B, x, y, t, theme) {
  const { cx, cy } = topCenter(x, y), kind = B.grid[y][x], s = TOP.cell;
  const r = rng(B.mission.seed + x * 131 + y * 17);
  const tint = SOFT_TINT[kind] || terrainAt(B, x, y).tint;
  const g = ctx.createLinearGradient(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2);
  g.addColorStop(0, shadeHex(tint, 16)); g.addColorStop(1, shadeHex(tint, -14));
  ctx.fillStyle = g; ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - s / 2, cy - s / 2, s, s); ctx.clip();
  for (let i = 0; i < 8; i++) {
    ctx.save(); ctx.globalAlpha = 0.07 + r() * 0.09;
    ctx.fillStyle = r() > 0.45 ? '#f4ecd2' : '#24381e';
    ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * 46, cy + (r() - 0.5) * 46,
      7 + r() * 14, 5 + r() * 9, r() * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = theme.wash; ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
  if (kind === 'river') {
    ctx.strokeStyle = 'rgba(225,244,255,0.7)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      const yy = cy - 16 + i * 16, ph = t * 1.6 + x + y + i;
      ctx.moveTo(cx - 26, yy + Math.sin(ph) * 2);
      ctx.quadraticCurveTo(cx, yy - 6, cx + 26, yy + Math.cos(ph) * 2); ctx.stroke(); }
  } else if (kind === 'bridge') {
    ctx.fillStyle = '#8a6f4c'; ctx.fillRect(cx - s / 2 + 3, cy - 17, s - 6, 34);
    ctx.strokeStyle = '#6e5638'; ctx.lineWidth = 2.2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath();
      ctx.moveTo(cx + i * 12, cy - 17); ctx.lineTo(cx + i * 12, cy + 17); ctx.stroke(); }
  } else if (kind === 'ember') {
    ctx.strokeStyle = 'rgba(255,140,60,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 20, cy + 12); ctx.lineTo(cx - 4, cy - 2);
    ctx.lineTo(cx + 10, cy + 8); ctx.lineTo(cx + 22, cy - 8); ctx.stroke();
  } else if (kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 24, cy + 10); ctx.lineTo(cx - 6, cy - 6);
    ctx.lineTo(cx + 12, cy + 6); ctx.lineTo(cx + 25, cy - 12); ctx.stroke();
  } else if (kind === 'altar') {
    ctx.strokeStyle = 'rgba(240,199,94,0.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, cy, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7ac74f'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'hill') {
    ctx.strokeStyle = 'rgba(90,76,44,0.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - 20, cy + 14); ctx.lineTo(cx, cy - 16);
    ctx.lineTo(cx + 20, cy + 14); ctx.stroke();
    ctx.fillStyle = '#f4ecd8'; ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 7); ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 6, cy - 7);
    ctx.lineTo(cx, cy - 3); ctx.closePath(); ctx.fill();
  } else if (kind === 'bog' || kind === 'moss' || kind === 'sand' || kind === 'ruin') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = kind === 'bog' ? 'rgba(160,190,80,0.55)'
        : kind === 'moss' ? 'rgba(90,160,105,0.6)'
        : kind === 'sand' ? 'rgba(190,150,90,0.55)' : 'rgba(90,82,66,0.5)';
      ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * 42, cy + (r() - 0.5) * 42,
        5 + r() * 8, 4 + r() * 5, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(38,78,34,0.6)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const gx = cx + (r() - 0.5) * 44, gy = cy + (r() - 0.5) * 40;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx - 2, gy - 8, gx - 6, gy - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 9, gx + 6, gy - 10); ctx.stroke(); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(26,40,24,0.35)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - s / 2 + 0.6, cy - s / 2 + 0.6, s - 1.2, s - 1.2);
}
function topOverlay(ctx, x, y, fill, stroke) {
  const { cx, cy } = topCenter(x, y), s = TOP.cell - 5;
  roundRect(ctx, cx - s / 2, cy - s / 2, s, s, 9);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.2; ctx.stroke(); }
}
export function drawBattleBoardTop(ctx, B, ui, t) {
  navyPanel(ctx, BOARD.x - 14, BOARD.y - 14, BOARD.w + 28, BOARD.h + 28);
  ctx.save(); roundRect(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 10); ctx.clip();
  const theme = stageTheme(B);
  paintBackdrop(ctx, B, t, theme); // stage sky frames the tactical sheet
  // parchment sheet the grid is painted on, gold-stitched like the panels
  const gx = TOP.ox - 12, gy = TOP.oy - 12, gw = COLS * TOP.cell + 24, gh = ROWS * TOP.cell + 24;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  roundRect(ctx, gx, gy, gw, gh, 14); ctx.fillStyle = '#e9dcba'; ctx.fill(); ctx.restore();
  roundRect(ctx, gx, gy, gw, gh, 14); ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 2.6; ctx.stroke();
  roundRect(ctx, gx + 5, gy + 5, gw - 10, gh - 10, 11);
  ctx.strokeStyle = 'rgba(150,100,35,0.8)'; ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) topTile(ctx, B, x, y, t, theme);
  if (ui.danger && ui.dangerSet) for (const k of ui.dangerSet) {
    const [x, y] = k.split(',').map(Number);
    topOverlay(ctx, x, y, 'rgba(232,74,74,0.36)', 'rgba(255,130,118,0.65)'); }
  if (ui.moveTiles) for (const k of ui.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    topOverlay(ctx, x, y, 'rgba(96,224,140,0.40)', 'rgba(220,255,232,0.95)'); }
  if (ui.targetTiles) for (const p of ui.targetTiles)
    topOverlay(ctx, p.x, p.y, 'rgba(255,120,80,0.36)', 'rgba(255,196,150,0.95)');
  if (ui.plantTiles) for (const p of ui.plantTiles) {
    topOverlay(ctx, p.x, p.y, 'rgba(170,255,150,0.36)', 'rgba(230,255,210,0.95)');
    const { cx, cy } = topCenter(p.x, p.y);
    ctx.fillStyle = '#2e6e2a'; ctx.font = '700 24px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❧', cx, cy); }
  // props first (under units), then hedges, then units row by row
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const kind = B.grid[y][x];
    const prop = terrainProp(kind, (x * 31 + y * 57 + B.mission.seed) >>> 0);
    const occupied = B.units.some(u => u.alive && u.x === x && u.y === y) || hedgeAt(B, x, y);
    if (prop && !occupied) {
      const { cx, cy } = topCenter(x, y);
      ctx.save(); ctx.fillStyle = 'rgba(24,38,20,0.26)';
      ctx.beginPath(); ctx.ellipse(cx + 2, cy + 16, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      drawAsset(ctx, prop, cx, cy - 4, kind === 'forest' ? 56 : 38, 0.96);
      ctx.restore();
    }
  }
  const hedgeBadges = [], namePlates = [];
  for (const h of B.hedges.values()) {
    const { cx, cy } = topCenter(h.x, h.y);
    drawHedge(ctx, h, cx, cy - 6, 66, t, ui.reducedMotion);
    hedgeBadges.push({ h, cx, cy });
    if (h.stage >= 1) {
      ctx.fillStyle = 'rgba(20,30,18,0.65)';
      roundRect(ctx, cx - 20, cy + 20, 40, 9, 4); ctx.fill();
      ctx.fillStyle = '#8ed45f';
      roundRect(ctx, cx - 18, cy + 22, 36 * Math.max(0, h.hp / 20), 5, 2); ctx.fill();
    }
  }
  const anim = ui.animPos || {};
  const units = B.units.filter(u => u.alive).sort((a, b) => a.y - b.y);
  for (const u of units) {
    const base = topCenter(u.x, u.y), pos = anim[u.uid] || base;
    const size = u.boss ? 66 : 58, feetY = pos.cy + 24, centreY = feetY - size * 0.42;
    ctx.save();
    ctx.fillStyle = u.side === 'hero' ? 'rgba(38,120,62,0.88)' : 'rgba(150,44,44,0.88)';
    ctx.beginPath(); ctx.ellipse(pos.cx, feetY + 2, 25, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#f0c75e' : '#f0a08a'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
    if (ui.activeUid === u.uid) {
      const pulse = ui.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.4);
      ctx.save(); ctx.strokeStyle = `rgba(240,199,94,${0.7 + pulse * 0.3})`;
      ctx.lineWidth = 3.4; ctx.shadowColor = 'rgba(240,199,94,0.95)';
      ctx.shadowBlur = ui.reducedMotion ? 0 : 8 + pulse * 8;
      roundRect(ctx, pos.cx - 30 - pulse * 3, pos.cy - 30 - pulse * 3,
        60 + pulse * 6, 60 + pulse * 6, 12); ctx.stroke(); ctx.restore();
    }
    if (ui.flash && ui.flash[u.uid] > performance.now()) {
      ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(pos.cx, centreY, size * 0.34, size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.restore();
    }
    drawUnitSprite(ctx, u, pos.cx, centreY, size, t, ui.reducedMotion, 1);
    drawUnitBars(ctx, u, pos.cx, pos.cy - 44);
    if (ui.activeUid === u.uid || u.boss || (ui.forecast && ui.forecast.def === u) || ui.inspect === u)
      namePlates.push({ u, cx: pos.cx, feetY });
    if (u.side === 'foe' && u.intent) {
      const ix = pos.cx + 27, iy = pos.cy + 20;
      ctx.fillStyle = u.boss ? '#8e2b2b' : 'rgba(24,32,52,0.9)';
      ctx.beginPath(); ctx.arc(ix, iy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#f7efdb'; ctx.font = '700 11px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(u.intent, ix, iy + 1);
    }
    if (u.shield > 0) { ctx.strokeStyle = 'rgba(150,220,255,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(pos.cx, centreY, size * 0.40, size * 0.50, 0, 0, Math.PI * 2);
      ctx.stroke(); }
  }
  for (const { u, cx, feetY } of namePlates) {
    const label = u.name.toUpperCase();
    ctx.save(); ctx.font = '700 11px Fredoka, sans-serif';
    const w = Math.min(150, ctx.measureText(label).width + 18);
    const x = Math.max(BOARD.x + 2, Math.min(cx - w / 2, BOARD.x + BOARD.w - w - 2));
    const y = Math.min(feetY + 12, BOARD.y + BOARD.h - 22);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    const g = ctx.createLinearGradient(x, y, x, y + 17);
    g.addColorStop(0, '#f8efd6'); g.addColorStop(1, '#e6d3a4');
    roundRect(ctx, x, y, w, 17, 8); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    roundRect(ctx, x, y, w, 17, 8);
    ctx.strokeStyle = u.side === 'hero' ? '#8a6420' : '#8e3a2b'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    fitText(ctx, label, x + w / 2, y + 9, w - 10, '700 11px Fredoka, sans-serif',
      u.side === 'hero' ? '#3a2c14' : '#6e2418', 'center');
  }
  if (ui.idleHint) {
    const h = ui.idleHint, c1 = topCenter(h.x, h.y);
    const pulse = ui.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.6);
    if (h.tx !== null && (h.tx !== h.x || h.ty !== h.y)) {
      const c2 = topCenter(h.tx, h.ty);
      ctx.save(); ctx.strokeStyle = `rgba(217,164,65,${0.6 + pulse * 0.35})`;
      ctx.lineWidth = 2.8; ctx.setLineDash([7, 6]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(c1.cx, c1.cy); ctx.lineTo(c2.cx, c2.cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(c2.cx, c2.cy, 30, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,120,90,${0.65 + pulse * 0.35})`; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    roundRect(ctx, c1.cx - 30, c1.cy - 30, 60, 60, 12);
    ctx.fillStyle = `rgba(240,199,94,${0.18 + pulse * 0.14})`; ctx.fill();
    ctx.strokeStyle = `rgba(217,164,65,${0.75 + pulse * 0.25})`; ctx.lineWidth = 3.2;
    ctx.shadowColor = 'rgba(240,199,94,0.9)'; ctx.shadowBlur = ui.reducedMotion ? 0 : 6 + pulse * 10;
    ctx.stroke();
    ctx.fillStyle = '#7a5410'; ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', c1.cx, c1.cy - 38);
    ctx.restore();
  }
  if (ui.cursor) {
    const { cx, cy } = topCenter(ui.cursor.x, ui.cursor.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8;
    roundRect(ctx, cx - 32, cy - 32, 64, 64, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(46,36,24,0.65)'; ctx.lineWidth = 1.4;
    roundRect(ctx, cx - 35, cy - 35, 70, 70, 13); ctx.stroke();
  }
  drawArrows(ctx, B, ui, t, 'top');
  for (const { h, cx, cy } of hedgeBadges) hedgeBadge(ctx, h, cx, cy - 58);
  paintParticles(ctx, B, theme, t, ui.reducedMotion);
  ctx.restore();
}
