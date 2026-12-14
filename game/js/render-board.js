// Painterly board rendering: watercolour terrain, hedge walls, range overlays,
// danger zone, forecast telegraphs, and the shared parchment/gold UI kit.
import { COLS, ROWS, key, terrainAt, hedgeAt } from './engine.js';
import { drawUnitSprite, drawHedge } from './render-sprites.js';
import { drawAsset, terrainProp } from './assets.js';

export const W = 1280, H = 800;
export const BOARD = { x: 24, y: 106, cell: 66 };
BOARD.w = COLS * BOARD.cell; BOARD.h = ROWS * BOARD.cell;
export const PANEL = { x: 840, y: 106, w: 416, h: BOARD.h };
export const cellCenter = (x, y) => ({ cx: BOARD.x + x * BOARD.cell + BOARD.cell / 2,
  cy: BOARD.y + y * BOARD.cell + BOARD.cell / 2 });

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
// Parchment panel with stitched gold border (skeuomorphic storybook kit).
export function parchmentPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f6ecd2'); g.addColorStop(0.5, '#efe0ba'); g.addColorStop(1, '#e6d3a4');
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  const r = rng(x * 31 + y * 7);
  ctx.save(); roundRect(ctx, x, y, w, h, 14); ctx.clip();
  for (let i = 0; i < w * h / 2600; i++) {
    ctx.fillStyle = `rgba(160,120,60,${0.04 + r() * 0.06})`;
    ctx.beginPath(); ctx.ellipse(x + r() * w, y + r() * h, 8 + r() * 30, 5 + r() * 14, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  } ctx.restore();
  roundRect(ctx, x, y, w, h, 14); ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 2.5; ctx.stroke();
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 10);
  ctx.strokeStyle = 'rgba(160,110,40,0.65)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
}
export function navyPanel(ctx, x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1d2c4e'); g.addColorStop(1, '#111c33');
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  roundRect(ctx, x, y, w, h, 16); ctx.strokeStyle = '#a87c2a'; ctx.lineWidth = 2.5; ctx.stroke();
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 12);
  ctx.strokeStyle = 'rgba(216,164,65,0.5)'; ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  for (const [cx, cy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
    ctx.fillStyle = '#d9a441'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8); ctx.restore();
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
  if (opts.green) { g.addColorStop(0, hover ? '#22a355' : '#1b8a47'); g.addColorStop(1, '#145c30'); }
  else if (opts.purple) { g.addColorStop(0, hover ? '#8a5cc0' : '#7448a8'); g.addColorStop(1, '#4e2f78'); }
  else if (opts.dark) { g.addColorStop(0, hover ? '#2c3f66' : '#223354'); g.addColorStop(1, '#16233f'); }
  else { g.addColorStop(0, hover ? '#f2cd7e' : '#e8bc5e'); g.addColorStop(1, '#c08a2e'); }
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = disabled ? '#8a8474' : g; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.strokeStyle = disabled ? '#6e685a' : '#7a5410'; ctx.lineWidth = 2; ctx.stroke();
  const tc = opts.green || opts.purple || opts.dark ? '#f7efdb' : '#3a2a10';
  fitText(ctx, label, x + w / 2, y + h / 2 + 1, w - 24,
    `600 ${opts.fontSize || 19}px Fredoka, sans-serif`, disabled ? '#e8e2d2' : tc, 'center');
  if (!disabled) ui.hits.push({ x, y, w, h, id, data: opts.data });
}

// ---- terrain tiles, painted per type with seeded brushwork ----
function paintTile(ctx, B, x, y, t) {
  const px = BOARD.x + x * BOARD.cell, py = BOARD.y + y * BOARD.cell, c = BOARD.cell;
  const terr = terrainAt(B, x, y), r = rng(B.mission.seed + x * 131 + y * 17);
  const g = ctx.createLinearGradient(px, py, px + c, py + c);
  g.addColorStop(0, terr.tint); g.addColorStop(1, shadeHex(terr.tint, -24));
  ctx.fillStyle = g; ctx.fillRect(px, py, c, c);
  for (let i = 0; i < 7; i++) { // watercolour dabs
    ctx.save(); ctx.globalAlpha = 0.13 + r() * 0.14;
    ctx.fillStyle = r() > 0.5 ? '#ffffff' : '#1c2b16';
    ctx.beginPath(); ctx.ellipse(px + r() * c, py + r() * c, 8 + r() * 18, 5 + r() * 10, r() * 3, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }
  const cx = px + c / 2, cy = py + c / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(c, c);
  const kind = B.grid[y][x];
  if (kind === 'forest') for (let i = 0; i < 3; i++) {
    const tx = -0.28 + i * 0.28, ty = (i % 2) * 0.16 - 0.08;
    ctx.fillStyle = '#5d4020'; ctx.fillRect(tx - 0.03, ty + 0.12, 0.06, 0.16);
    ctx.fillStyle = i % 2 ? '#2f5c2a' : '#3a6e33';
    ctx.beginPath(); ctx.moveTo(tx - 0.17, ty + 0.16); ctx.lineTo(tx, ty - 0.34); ctx.lineTo(tx + 0.17, ty + 0.16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,220,150,0.35)';
    ctx.beginPath(); ctx.moveTo(tx, ty - 0.34); ctx.lineTo(tx + 0.17, ty + 0.16); ctx.lineTo(tx + 0.04, ty + 0.16);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'river') {
    ctx.strokeStyle = 'rgba(220,240,255,0.55)'; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      const yy = -0.26 + i * 0.26, ph = t * 1.4 + x + y + i;
      ctx.moveTo(-0.4, yy + Math.sin(ph) * 0.03);
      ctx.quadraticCurveTo(0, yy - 0.08 + Math.cos(ph) * 0.03, 0.4, yy + Math.sin(ph + 1) * 0.03);
      ctx.stroke(); }
  } else if (kind === 'bridge') {
    ctx.fillStyle = '#8a7a5e'; ctx.fillRect(-0.5, -0.34, 1, 0.68);
    ctx.strokeStyle = '#6e5f45'; ctx.lineWidth = 0.04;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 0.2, -0.34); ctx.lineTo(i * 0.2, 0.34); ctx.stroke(); }
    ctx.fillStyle = '#a89a80'; ctx.fillRect(-0.5, -0.42, 1, 0.09); ctx.fillRect(-0.5, 0.33, 1, 0.09);
  } else if (kind === 'ruin') {
    ctx.fillStyle = '#c4b896'; ctx.fillRect(-0.30, -0.34, 0.13, 0.62); ctx.fillRect(0.16, -0.22, 0.13, 0.50);
    ctx.fillStyle = '#a89a80'; ctx.fillRect(-0.34, -0.42, 0.21, 0.09); ctx.fillRect(-0.34, 0.28, 0.21, 0.09);
    ctx.fillStyle = 'rgba(95,158,110,0.7)';
    ctx.beginPath(); ctx.ellipse(0.05, 0.36, 0.24, 0.08, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'hill') {
    ctx.fillStyle = 'rgba(240,230,190,0.5)';
    ctx.beginPath(); ctx.moveTo(-0.42, 0.34); ctx.quadraticCurveTo(0, -0.42, 0.42, 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a7a4a'; ctx.beginPath(); ctx.arc(0.2, 0.18, 0.09, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'bog' || kind === 'ember') {
    for (let i = 0; i < 4; i++) {
      const bx = -0.3 + r() * 0.6, by = -0.3 + r() * 0.6;
      ctx.fillStyle = kind === 'bog' ? 'rgba(150,180,70,0.55)' : 'rgba(255,140,50,0.65)';
      ctx.beginPath(); ctx.arc(bx, by, 0.05 + r() * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    if (kind === 'ember') { ctx.fillStyle = '#e8913a';
      ctx.beginPath(); ctx.moveTo(0, -0.30); ctx.quadraticCurveTo(0.16, -0.02, 0.07, 0.22);
      ctx.quadraticCurveTo(0, 0.30, -0.07, 0.22); ctx.quadraticCurveTo(-0.16, -0.02, 0, -0.30); ctx.fill();
      ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(0, 0.10, 0.06, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.035;
    ctx.beginPath(); ctx.moveTo(-0.36, 0.2); ctx.lineTo(-0.05, -0.05); ctx.lineTo(0.18, 0.12); ctx.lineTo(0.38, -0.14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.2, -0.34); ctx.lineTo(0.05, -0.1); ctx.lineTo(0.3, -0.3); ctx.stroke();
  } else if (kind === 'sand') {
    ctx.strokeStyle = 'rgba(180,140,80,0.6)'; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      ctx.moveTo(-0.4, -0.22 + i * 0.24); ctx.quadraticCurveTo(0, -0.36 + i * 0.24, 0.4, -0.22 + i * 0.24); ctx.stroke(); }
  } else if (kind === 'altar') {
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.ellipse(0, 0.22, 0.36, 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbb98a'; ctx.fillRect(-0.07, -0.28, 0.14, 0.5);
    ctx.fillStyle = '#7ac74f'; ctx.beginPath(); ctx.arc(0, -0.36, 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8f2b8'; ctx.beginPath(); ctx.arc(-0.03, -0.40, 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(240,199,94,0.8)'; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.ellipse(0, 0.24, 0.42, 0.17, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'moss') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#79b98a' : '#4a8a5e';
      ctx.beginPath(); ctx.ellipse(-0.32 + r() * 0.64, -0.3 + r() * 0.6, 0.11, 0.06, r() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e8a8c8'; ctx.beginPath(); ctx.arc(0.18, -0.2, 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(-0.22, 0.24, 0.04, 0, Math.PI * 2); ctx.fill();
  } else { // meadow grass tufts
    ctx.strokeStyle = 'rgba(46,94,40,0.65)'; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const gx = -0.34 + r() * 0.68, gy = -0.2 + r() * 0.55;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx - 0.04, gy - 0.14, gx - 0.08, gy - 0.18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 0.03, gy - 0.15, gx + 0.09, gy - 0.17); ctx.stroke(); }
  }
  ctx.restore();
  const prop = terrainProp(kind, (x * 31 + y * 57 + B.mission.seed) >>> 0);
  if (prop) { // painted library prop, grounded with a soft contact shadow
    ctx.save(); ctx.fillStyle = 'rgba(16,28,16,0.30)';
    ctx.beginPath(); ctx.ellipse(cx, py + c - 7, c * 0.30, c * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const big = kind === 'forest' || kind === 'altar';
    drawAsset(ctx, prop, cx, py + c - (big ? c * 0.50 : c * 0.40), big ? c * 0.94 : c * 0.76, 0.95);
  }
  ctx.strokeStyle = 'rgba(24,36,22,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, c - 1, c - 1);
}
export function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// Full battle board: terrain, overlays, hedges, units, bars, intent icons.
export function drawBattleBoard(ctx, B, ui, t) {
  navyPanel(ctx, BOARD.x - 14, BOARD.y - 14, BOARD.w + 28, BOARD.h + 28);
  ctx.save(); roundRect(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 8); ctx.clip();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) paintTile(ctx, B, x, y, t);
  const tileFill = (x, y, color) => { ctx.fillStyle = color;
    ctx.fillRect(BOARD.x + x * BOARD.cell + 2, BOARD.y + y * BOARD.cell + 2, BOARD.cell - 4, BOARD.cell - 4); };
  if (ui.danger && ui.dangerSet) for (const k of ui.dangerSet) {
    const [x, y] = k.split(',').map(Number); tileFill(x, y, 'rgba(232,74,74,0.32)');
    ctx.strokeStyle = 'rgba(255,120,110,0.55)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(BOARD.x + x * BOARD.cell + 3, BOARD.y + y * BOARD.cell + 3, BOARD.cell - 6, BOARD.cell - 6); }
  if (ui.moveTiles) for (const k of ui.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number); tileFill(x, y, 'rgba(90,220,130,0.34)');
    ctx.strokeStyle = 'rgba(190,255,210,0.8)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(BOARD.x + x * BOARD.cell + 3, BOARD.y + y * BOARD.cell + 3, BOARD.cell - 6, BOARD.cell - 6); }
  if (ui.targetTiles) for (const p of ui.targetTiles) {
    tileFill(p.x, p.y, 'rgba(255,120,80,0.30)');
    ctx.strokeStyle = 'rgba(255,190,140,0.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD.x + p.x * BOARD.cell + 3, BOARD.y + p.y * BOARD.cell + 3, BOARD.cell - 6, BOARD.cell - 6); }
  if (ui.plantTiles) for (const p of ui.plantTiles) {
    tileFill(p.x, p.y, 'rgba(160,255,150,0.30)');
    const { cx, cy } = cellCenter(p.x, p.y);
    ctx.fillStyle = '#2e6e2a'; ctx.font = '700 26px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❧', cx, cy); }
  // hedges under units
  for (const h of B.hedges.values()) {
    const { cx, cy } = cellCenter(h.x, h.y);
    drawHedge(ctx, h, cx, cy + 4, BOARD.cell * 0.96, t, ui.reducedMotion);
    if (h.stage >= 1) { // hedge HP pips
      ctx.fillStyle = 'rgba(20,30,18,0.65)';
      roundRect(ctx, cx - 20, cy + BOARD.cell / 2 - 13, 40, 9, 4); ctx.fill();
      ctx.fillStyle = '#8ed45f'; roundRect(ctx, cx - 18, cy + BOARD.cell / 2 - 11,
        36 * Math.max(0, h.hp / 20), 5, 2); ctx.fill();
    }
  }
  // units sorted by row for gentle overlap
  const anim = ui.animPos || {};
  const units = B.units.filter(u => u.alive).sort((a, b) => a.y - b.y);
  for (const u of units) {
    const pos = anim[u.uid] || cellCenter(u.x, u.y);
    const isActive = ui.activeUid === u.uid;
    if (isActive) { // golden selection ring, inside the cell
      ctx.save(); ctx.strokeStyle = '#f0c75e'; ctx.lineWidth = 3.5;
      ctx.shadowColor = 'rgba(240,199,94,0.9)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(pos.cx, pos.cy + BOARD.cell * 0.40, BOARD.cell * 0.40, BOARD.cell * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.restore();
    }
    const flash = ui.flash && ui.flash[u.uid] > performance.now();
    if (flash) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(pos.cx, pos.cy, BOARD.cell * 0.36, BOARD.cell * 0.44, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.restore(); }
    drawUnitSprite(ctx, u, pos.cx, pos.cy + 2, BOARD.cell * 0.98, t, ui.reducedMotion);
    drawUnitBars(ctx, u, pos);
    if (u.side === 'foe' && u.intent) { // intent icon badge
      ctx.fillStyle = u.boss ? '#8e2b2b' : 'rgba(24,32,52,0.88)';
      ctx.beginPath(); ctx.arc(pos.cx + BOARD.cell * 0.36, pos.cy - BOARD.cell * 0.40, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#f7efdb'; ctx.font = '700 12px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(u.intent, pos.cx + BOARD.cell * 0.36, pos.cy - BOARD.cell * 0.40 + 1);
    }
    if (u.shield > 0) { ctx.strokeStyle = 'rgba(150,220,255,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(pos.cx, pos.cy + 2, BOARD.cell * 0.40, BOARD.cell * 0.47, 0, 0, Math.PI * 2);
      ctx.stroke(); }
  }
  // cursor
  if (ui.cursor) { const { cx, cy } = cellCenter(ui.cursor.x, ui.cursor.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    const s = BOARD.cell / 2 - 3, L = 13;
    for (const [sx, sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * s, cy + sy * s - sy * L);
      ctx.lineTo(cx + sx * s, cy + sy * s); ctx.lineTo(cx + sx * s - sx * L, cy + sy * s); ctx.stroke();
    } }
  ctx.restore();
}
function drawUnitBars(ctx, u, pos) {
  const w = BOARD.cell * 0.78, x = pos.cx - w / 2, y = pos.cy - BOARD.cell * 0.52;
  ctx.fillStyle = 'rgba(16,24,18,0.78)'; roundRect(ctx, x - 2, y - 2, w + 4, 15, 6); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? '#3fae5a' : '#d94a4a';
  roundRect(ctx, x, y, w * Math.max(0, u.hp / u.maxHp), 6, 3); ctx.fill();
  ctx.fillStyle = '#f7efdb'; ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(u.hp + '/' + u.maxHp, pos.cx, y + 3.5);
  const tags = [];
  if (u.poison) tags.push('☠' + u.poison);
  if (u.burn) tags.push('♨' + u.burn);
  if (u.stun) tags.push('✦stun');
  if (u.buffAtk) tags.push('▲' + u.buffAtk);
  if (tags.length) { ctx.font = '800 10px Nunito, sans-serif'; ctx.fillStyle = '#f0c75e';
    ctx.fillText(tags.join(' '), pos.cx, y + 22); }
}
export { key, hedgeAt };
