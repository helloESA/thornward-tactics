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

function paintBackdrop(ctx, B, t) {
  const x0 = BOARD.x, y0 = BOARD.y, w = BOARD.w, h = BOARD.h;
  const sky = ctx.createLinearGradient(x0, y0, x0, y0 + h * 0.62);
  sky.addColorStop(0, '#1c2a52'); sky.addColorStop(0.45, '#3c4a7d');
  sky.addColorStop(0.78, '#b0766a'); sky.addColorStop(1, '#e8a56b');
  ctx.fillStyle = sky; ctx.fillRect(x0, y0, w, h);
  const r = rng(B.mission.seed * 3 + 77);
  for (let i = 0; i < 70; i++) { // early stars in the indigo
    ctx.fillStyle = `rgba(247,239,219,${0.25 + r() * 0.6})`;
    ctx.beginPath(); ctx.arc(x0 + r() * w, y0 + r() * h * 0.30, 0.8 + r() * 1.3, 0, Math.PI * 2); ctx.fill();
  }
  // low dusk sun with halo, upper right — the warm pole of the palette
  const sunX = x0 + w * 0.80, sunY = y0 + h * 0.30;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(250,205,130,0.85)'); halo.addColorStop(0.25, 'rgba(240,170,95,0.35)');
  halo.addColorStop(1, 'rgba(240,170,95,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fbe8ae'; ctx.beginPath(); ctx.arc(sunX - 6, sunY - 6, 22, 0, Math.PI * 2); ctx.fill();
  // layered hills + pine silhouettes, coolest and palest farthest away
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
  ridge(y0 + h * 0.40, 52, '#46538a', 11, false);
  ridge(y0 + h * 0.47, 44, '#33456e', 23, true);
  // mist band drifting over the far meadow
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#f2e6c8';
  for (let i = 0; i < 5; i++) {
    const mx = x0 + ((r() * w + t * 6) % (w + 240)) - 120;
    ctx.beginPath(); ctx.ellipse(mx, y0 + h * (0.44 + i * 0.03), 150, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ridge(y0 + h * 0.55, 36, '#24365c', 37, true);
}
// The island slab: board diamond extruded into banded earth with roots, so
// the map reads as a physical diorama object, not a flat sheet.
function paintIslandSlab(ctx) {
  const top = cellCenter(0, 0), right = cellCenter(COLS - 1, 0);
  const bottom = cellCenter(COLS - 1, ROWS - 1), left = cellCenter(0, ROWS - 1);
  const T = { x: top.cx, y: top.cy - ISO.th / 2 }, R = { x: right.cx + ISO.tw / 2, y: right.cy };
  const Bo = { x: bottom.cx, y: bottom.cy + ISO.th / 2 }, L = { x: left.cx - ISO.tw / 2, y: left.cy };
  const depth = 62;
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
  face(L, Bo, ['#6e5136', '#5d422c', '#4a3423', '#38271a']);       // shaded left cliff
  face(Bo, R, ['#86643f', '#735334', '#5d422a', '#46311f']);       // sunlit right cliff
  const r = rng(555);
  ctx.strokeStyle = 'rgba(30,20,12,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { // hanging roots
    const rx = L.x + 60 + r() * (R.x - L.x - 120), ry = Bo.y + 6 + r() * 30;
    ctx.beginPath(); ctx.moveTo(rx, ry - 26);
    ctx.quadraticCurveTo(rx + (r() - 0.5) * 16, ry, rx + (r() - 0.5) * 26, ry + 22 + r() * 26);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,16,30,0.35)'; // soft shadow the island casts below
  ctx.beginPath(); ctx.ellipse(Bo.x, Bo.y + depth + 34, 300, 26, 0, 0, Math.PI * 2); ctx.fill();
}
function paintTileBase(ctx, B, x, y, t) {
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
// Full diorama battle scene: backdrop, island slab, iso tiles, depth-sorted
// props / hedges / big units, overlays, forecast telegraphs, idle hint.
export function drawBattleBoard(ctx, B, ui, t) {
  navyPanel(ctx, BOARD.x - 14, BOARD.y - 14, BOARD.w + 28, BOARD.h + 28);
  ctx.save(); roundRect(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 10); ctx.clip();
  paintBackdrop(ctx, B, t);
  paintIslandSlab(ctx);
  for (let s = 0; s <= COLS + ROWS - 2; s++)
    for (let x = 0; x < COLS; x++) { const y = s - x;
      if (y >= 0 && y < ROWS) paintTileBase(ctx, B, x, y, t); }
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
  for (const h of B.hedges.values()) ents.push({ d: h.x + h.y, kind: 'hedge', h });
  for (const u of B.units) if (u.alive) ents.push({ d: u.x + u.y + 0.1, kind: 'unit', u });
  ents.sort((a, b) => a.d - b.d);
  const anim = ui.animPos || {}, namePlates = [];
  for (const e of ents) {
    if (e.kind === 'prop') {
      const { cx, cy } = cellCenter(e.x, e.y);
      const big = e.tileKind === 'forest' || e.tileKind === 'altar';
      ctx.save(); ctx.fillStyle = 'rgba(24,38,20,0.28)';
      ctx.beginPath(); ctx.ellipse(cx + 3, cy + 6, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.filter = 'saturate(0.92) brightness(0.98)';
      drawAsset(ctx, e.prop, cx, cy - (big ? 24 : 10), big ? 68 : 40, 0.96);
      ctx.restore();
    } else if (e.kind === 'hedge') {
      const h = e.h, { cx, cy } = cellCenter(h.x, h.y);
      drawHedge(ctx, h, cx, cy - 16, 96, t, ui.reducedMotion);
      hedgeBadge(ctx, h, cx, cy - 78);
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
