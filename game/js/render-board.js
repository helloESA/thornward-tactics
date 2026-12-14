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
    `600 ${opts.fontSize || 19}px Fredoka, sans-serif`, disabled ? '#e8e2d2' : tc, 'center');
  if (!disabled) ui.hits.push({ x, y, w, h, id, data: opts.data });
}

// ---- terrain tiles, painted per type with seeded brushwork ----
// Soft watercolour washes (render-only palette; terrain data untouched): muted
// moss-sage tones close in value so the board reads as one painted meadow,
// not a high-contrast checkerboard.
const SOFT_TINT = { plain: '#8ba468', forest: '#5f814e', moss: '#729c74', ruin: '#a99d84',
  river: '#7196ab', bridge: '#b2a68e', hill: '#aea26f', bog: '#7f8754', ember: '#9c6c4c',
  ice: '#c5dade', sand: '#d4bc8e', altar: '#cbb98e' };
function paintTile(ctx, B, x, y, t) {
  const px = BOARD.x + x * BOARD.cell, py = BOARD.y + y * BOARD.cell, c = BOARD.cell;
  const terr = terrainAt(B, x, y), r = rng(B.mission.seed + x * 131 + y * 17);
  const tint = SOFT_TINT[B.grid[y][x]] || terr.tint;
  const g = ctx.createLinearGradient(px, py, px + c, py + c);
  g.addColorStop(0, shadeHex(tint, 7)); g.addColorStop(1, shadeHex(tint, -9));
  ctx.fillStyle = g; ctx.fillRect(px, py, c, c);
  for (let i = 0; i < 9; i++) { // watercolour dabs, low alpha so tiles melt together
    ctx.save(); ctx.globalAlpha = 0.06 + r() * 0.08;
    ctx.fillStyle = r() > 0.45 ? '#f4ecd2' : '#2c4423';
    ctx.beginPath(); ctx.ellipse(px + r() * c, py + r() * c, 10 + r() * 22, 6 + r() * 12, r() * 3, 0, Math.PI * 2);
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
  if (prop) { // painted library prop, grounded so it sits IN the wash, not on it
    ctx.save(); ctx.fillStyle = 'rgba(24,38,20,0.20)';
    ctx.beginPath(); ctx.ellipse(cx + 2, py + c - 6, c * 0.32, c * 0.10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(24,38,20,0.14)';
    ctx.beginPath(); ctx.ellipse(cx + 2, py + c - 6, c * 0.42, c * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const big = kind === 'forest' || kind === 'altar';
    ctx.save(); ctx.filter = 'saturate(0.88) brightness(0.97)';
    drawAsset(ctx, prop, cx, py + c - (big ? c * 0.50 : c * 0.40), big ? c * 0.92 : c * 0.74, 0.94);
    ctx.restore();
    // dusk glaze over the prop's feet so it melts into the tile
    const glaze = ctx.createLinearGradient(px, py + c * 0.55, px, py + c);
    glaze.addColorStop(0, 'rgba(90,110,60,0)'); glaze.addColorStop(1, 'rgba(70,92,48,0.20)');
    ctx.fillStyle = glaze; ctx.fillRect(px, py + c * 0.55, c, c * 0.45);
  }
  ctx.strokeStyle = 'rgba(30,44,26,0.13)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, c - 1, c - 1);
}
export function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// One painted sheet over all tiles: broad washes crossing cell borders, paper
// grain, warm dusk light from the top-right and a soft vignette — the mockup's
// unified watercolour meadow instead of separate squares.
function paintBoardWash(ctx, B) {
  const r = rng(B.mission.seed * 7 + 4242);
  for (let i = 0; i < 46; i++) {
    ctx.save(); ctx.globalAlpha = 0.05 + r() * 0.06;
    ctx.fillStyle = ['#f2e4b8', '#3d5c30', '#6e8a4a', '#8a6e3a'][i % 4];
    ctx.beginPath();
    ctx.ellipse(BOARD.x + r() * BOARD.w, BOARD.y + r() * BOARD.h,
      70 + r() * 170, 34 + r() * 80, r() * 3, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 1500; i++) { // paper grain over the paint
    ctx.fillStyle = `rgba(246,238,214,${0.03 + r() * 0.05})`;
    ctx.fillRect(BOARD.x + r() * BOARD.w, BOARD.y + r() * BOARD.h, 1.6, 1.6);
  }
  const dusk = ctx.createRadialGradient(BOARD.x + BOARD.w * 0.82, BOARD.y - 40, 60,
    BOARD.x + BOARD.w * 0.82, BOARD.y - 40, BOARD.w * 0.95);
  dusk.addColorStop(0, 'rgba(245,190,100,0.20)'); dusk.addColorStop(1, 'rgba(245,190,100,0)');
  ctx.fillStyle = dusk; ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
  const vg = ctx.createRadialGradient(BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2, BOARD.h * 0.42,
    BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2, BOARD.w * 0.72);
  vg.addColorStop(0, 'rgba(18,28,20,0)'); vg.addColorStop(1, 'rgba(18,28,20,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
}

// Full battle board: terrain, overlays, hedges, units, bars, intent icons.
export function drawBattleBoard(ctx, B, ui, t) {
  navyPanel(ctx, BOARD.x - 14, BOARD.y - 14, BOARD.w + 28, BOARD.h + 28);
  ctx.save(); roundRect(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 8); ctx.clip();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) paintTile(ctx, B, x, y, t);
  paintBoardWash(ctx, B);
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
  const namePlates = [];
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
    drawUnitSprite(ctx, u, pos.cx, pos.cy + 3, BOARD.cell * 0.98, t, ui.reducedMotion,
      u.side === 'hero' ? 1.30 : 1.16);
    drawUnitBars(ctx, u, pos);
    if (isActive || u.boss || (ui.forecast && ui.forecast.def === u) || ui.inspect === u)
      namePlates.push({ u, pos });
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
  // parchment name plates under the active / boss / forecast units (mockup)
  for (const { u, pos } of namePlates) {
    const label = u.name.toUpperCase();
    ctx.save(); ctx.font = '700 11px Fredoka, sans-serif';
    const w = Math.min(BOARD.cell * 1.5, ctx.measureText(label).width + 18);
    const x = Math.max(BOARD.x + 2, Math.min(pos.cx - w / 2, BOARD.x + BOARD.w - w - 2));
    const y = Math.min(pos.cy + BOARD.cell * 0.40, BOARD.y + BOARD.h - 20);
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    const g = ctx.createLinearGradient(x, y, x, y + 17);
    g.addColorStop(0, '#f8efD6'); g.addColorStop(1, '#e6d3a4');
    roundRect(ctx, x, y, w, 17, 8); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    roundRect(ctx, x, y, w, 17, 8);
    ctx.strokeStyle = u.side === 'hero' ? '#8a6420' : '#8e3a2b'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    fitText(ctx, label, x + w / 2, y + 9, w - 10, '700 11px Fredoka, sans-serif',
      u.side === 'hero' ? '#3a2c14' : '#6e2418', 'center');
  }
  // idle hint: pulsing gold ring on the suggested tile (static when the
  // player prefers reduced motion), dashed thread to the suggested target
  if (ui.idleHint) {
    const h = ui.idleHint, c1 = cellCenter(h.x, h.y);
    const pulse = ui.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.6);
    if (h.tx !== null && (h.tx !== h.x || h.ty !== h.y)) {
      const c2 = cellCenter(h.tx, h.ty);
      ctx.save(); ctx.strokeStyle = `rgba(240,199,94,${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 2.4; ctx.setLineDash([7, 6]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(c1.cx, c1.cy); ctx.lineTo(c2.cx, c2.cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(c2.cx, c2.cy, BOARD.cell * 0.46, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,150,110,${0.55 + pulse * 0.4})`; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = `rgba(240,199,94,${0.14 + pulse * 0.12})`;
    ctx.fillRect(BOARD.x + h.x * BOARD.cell + 2, BOARD.y + h.y * BOARD.cell + 2,
      BOARD.cell - 4, BOARD.cell - 4);
    ctx.strokeStyle = `rgba(240,199,94,${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 3.4; ctx.shadowColor = 'rgba(240,199,94,0.9)';
    ctx.shadowBlur = ui.reducedMotion ? 0 : 6 + pulse * 10;
    ctx.beginPath();
    ctx.ellipse(c1.cx, c1.cy + BOARD.cell * 0.34,
      BOARD.cell * (0.36 + pulse * 0.07), BOARD.cell * (0.14 + pulse * 0.03), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f7e2a0'; ctx.font = '700 20px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', c1.cx, c1.cy - BOARD.cell * 0.30);
    ctx.restore();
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
  const w = BOARD.cell * 0.84, x = pos.cx - w / 2, y = pos.cy - BOARD.cell * 0.56;
  ctx.fillStyle = 'rgba(16,24,18,0.80)'; roundRect(ctx, x - 2, y - 2, w + 4, 16, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.55)'; ctx.lineWidth = 1;
  roundRect(ctx, x - 2, y - 2, w + 4, 16, 7); ctx.stroke();
  const frac = Math.max(0, u.hp / u.maxHp);
  const g = ctx.createLinearGradient(x, y, x, y + 7);
  if (u.side === 'hero') { g.addColorStop(0, '#63d17e'); g.addColorStop(1, '#2e8a45'); }
  else { g.addColorStop(0, '#f07070'); g.addColorStop(1, '#b83333'); }
  ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(4, w * frac), 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, x + 1, y + 1, Math.max(2, w * frac - 2), 2.5, 1); ctx.fill();
  ctx.fillStyle = '#f7efdb'; ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('HP ' + u.hp + ' / ' + u.maxHp, pos.cx, y + 4);
  const tags = [];
  if (u.poison) tags.push('☠' + u.poison);
  if (u.burn) tags.push('♨' + u.burn);
  if (u.stun) tags.push('✦stun');
  if (u.buffAtk) tags.push('▲' + u.buffAtk);
  if (tags.length) { ctx.font = '800 10px Nunito, sans-serif'; ctx.fillStyle = '#f0c75e';
    ctx.fillText(tags.join(' '), pos.cx, y + 22); }
}
export { key, hedgeAt };
