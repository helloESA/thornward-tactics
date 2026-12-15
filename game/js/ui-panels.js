// Screens and panels: title lore, campaign map, deploy + hedge-market shop,
// mission intro cards, battle side panel (unit card, forecast, actions, log).
import { W, H, BOARD, PANEL, COLORS, navyPanel, parchmentPanel, button, fitText, wrapText, roundRect } from './render-board.js';
import { drawUnitSprite, drawHedge } from './render-sprites.js';
import { CLASSES, classById } from './data-classes.js';
import { ITEMS, itemById } from './data-items.js';
import { MISSIONS, LORE, OBJECTIVE_TEXT, TERRAINS } from './data-missions.js';
import { FOES } from './data-foes.js';
import { drawAsset, itemIcon } from './assets.js';

export function drawLogo(ctx, x, y, scale, darkSub) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // carved laurel-and-thorn branches flanking the wordmark (mockup crest)
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#a87c2a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 208, 38);
    ctx.quadraticCurveTo(side * 252, 2, side * 230, -52); ctx.stroke();
    ctx.strokeStyle = '#e0b84f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(side * 210, 34);
    ctx.quadraticCurveTo(side * 246, 2, side * 226, -48); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = i / 6, lx = side * (216 + Math.sin(t * 2.4) * 17), ly = 34 - t * 82;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(side * (0.85 - t * 0.65));
      const lg = ctx.createLinearGradient(-14, 0, 14, 0);
      lg.addColorStop(0, '#b8912e'); lg.addColorStop(0.6, '#e8c96a'); lg.addColorStop(1, '#f7e2a0');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(122,84,16,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke(); ctx.restore();
      if (i % 2 === 0) { // thorn spikes between leaves
        ctx.fillStyle = '#e6ddc4';
        ctx.beginPath();
        ctx.moveTo(lx - side * 2, ly + 4); ctx.lineTo(lx + side * 12, ly - 3); ctx.lineTo(lx, ly + 9);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  // engraved gold wordmark: deep gradient, bright top edge, flat (no dark outline)
  const g = ctx.createLinearGradient(0, -48, 0, 28);
  if (darkSub) { // on parchment: deeper bronze-gold so it stays readable
    g.addColorStop(0, '#c9973a'); g.addColorStop(0.4, '#a87c2a');
    g.addColorStop(0.7, '#8a6420'); g.addColorStop(1, '#6e4e14');
  } else {
    g.addColorStop(0, '#fbeec0'); g.addColorStop(0.35, '#f0cd78');
    g.addColorStop(0.62, '#d9a441'); g.addColorStop(1, '#9a6e1e');
  }
  ctx.font = '900 58px Cinzel, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(90,60,10,0.55)';
  ctx.fillText('THORNWARD', 0, -3); // carved depth, offset not outline
  ctx.fillStyle = g;
  ctx.fillText('THORNWARD', 0, -6);
  // thorn vine rule under the name with a centre diamond
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-150, 24); ctx.quadraticCurveTo(0, 32, 150, 24); ctx.stroke();
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const vx = i * 34, vy = 27 - Math.abs(i) * 0.8;
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath(); ctx.ellipse(vx, vy - 4, 7, 3, i > 0 ? -0.5 : 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save(); ctx.translate(0, 27); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#f0c75e'; ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  ctx.fillStyle = darkSub ? '#5d6e3a' : '#d8e6c8'; ctx.font = '600 17px Fredoka, sans-serif';
  ctx.fillText('L E A F   &   S T E E L', 0, 46);
  ctx.restore();
}

export function drawTopBar(ctx, G, t) {
  drawLogo(ctx, 192, 44, 0.68);
  const B = G.B;
  if (G.screen === 'battle' && B) {
    // initiative strip: round badge + big gold-ringed portraits with name
    // pills underneath, the active one glowing with a green NOW tag (mockup)
    navyPanel(ctx, 372, 6, 600, 90);
    fitText(ctx, 'ROUND', 414, 32, 66, '600 14px Fredoka, sans-serif', COLORS.muted, 'center');
    fitText(ctx, B.round + (B.mission.objective === 'defend' ? ' / ' + B.mission.rounds : ''),
      414, 62, 70, '700 28px Fredoka, sans-serif', COLORS.goldLight, 'center');
    const order = [];
    for (let i = B.qi; i < B.queue.length && order.length < 8; i++)
      if (B.queue[i].alive) order.push(B.queue[i]);
    order.forEach((u, i) => {
      const cx = 492 + i * 63, cy = 40, active = i === 0, rad = active ? 29 : 25;
      if (active) { // golden glow halo
        ctx.save();
        const halo = ctx.createRadialGradient(cx, cy, rad * 0.5, cx, cy, rad + 13);
        halo.addColorStop(0, 'rgba(240,199,94,0.55)'); halo.addColorStop(1, 'rgba(240,199,94,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(cx, cy, rad + 13, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      const bg = ctx.createRadialGradient(cx - 8, cy - 10, 6, cx, cy, rad);
      if (u.side === 'hero') { bg.addColorStop(0, '#2e6e45'); bg.addColorStop(1, '#173d27'); }
      else { bg.addColorStop(0, '#6e3232'); bg.addColorStop(1, '#3d1a1a'); }
      ctx.fillStyle = bg; ctx.fill();
      ctx.clip();
      drawUnitSprite(ctx, u, cx, cy + 17, 60, t, G.ui.reducedMotion, 1.12);
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = active ? '#f0c75e' : '#c9a227'; ctx.lineWidth = active ? 3.6 : 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, rad - 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(240,220,170,0.5)'; ctx.lineWidth = 1.1; ctx.stroke();
      // parchment name pill, full first name fitted, never clipped
      const label = active ? 'NOW · ' + u.name.split(' ')[0] : u.name.split(' ')[0];
      ctx.save(); ctx.font = '800 11px Nunito, sans-serif';
      const pw = Math.min(62, ctx.measureText(label).width + 14);
      const pg = ctx.createLinearGradient(cx, 70, cx, 88);
      if (active) { pg.addColorStop(0, '#27a356'); pg.addColorStop(1, '#145c30'); }
      else { pg.addColorStop(0, '#f8efD6'); pg.addColorStop(1, '#e6d3a4'); }
      roundRect(ctx, cx - pw / 2, 70, pw, 17, 8); ctx.fillStyle = pg; ctx.fill();
      roundRect(ctx, cx - pw / 2, 70, pw, 17, 8);
      ctx.strokeStyle = active ? '#0f4423' : '#8a6420'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
      fitText(ctx, label, cx, 79, pw - 8, '800 11px Nunito, sans-serif',
        active ? '#f7efdb' : '#3a2c14', 'center');
    });
  } else {
    fitText(ctx, '16 classes · 16 missions · 48 wares · 44 named foes · 12 terrains',
      672, 46, 590, '600 19px Fredoka, sans-serif', '#cfe0b8', 'center');
  }
  // gold + mute, top right
  navyPanel(ctx, 992, 6, 264, 90);
  if (!drawAsset(ctx, 'decor-coins', 1030, 51, 42)) {
    ctx.fillStyle = '#f0c75e'; ctx.beginPath(); ctx.arc(1030, 51, 15, 0, Math.PI * 2); ctx.fill();
    fitText(ctx, 'G', 1030, 52, 24, '900 16px Cinzel, serif', '#7a5410', 'center');
  }
  fitText(ctx, String(G.save.gold), 1056, 51, 92, '700 26px Fredoka, sans-serif', COLORS.cream, 'left');
  button(ctx, G.ui, 'mute', 1156, 28, 86, 46, G.save.muted ? 'Sound off' : 'Sound on', { dark: true, fontSize: 15 });
}

export function drawBottomBar(ctx, G) {
  navyPanel(ctx, 10, 716, 1260, 72);
  const B = G.B;
  if (G.screen === 'battle' && B) {
    fitText(ctx, '⚑ ' + B.mission.title + ' — ' + OBJECTIVE_TEXT[B.mission.objective],
      34, 740, 560, '600 20px Fredoka, sans-serif', COLORS.goldLight, 'left');
    fitText(ctx, G.ui.hint || 'Click a highlighted tile to move · D danger · V view · E wait · Tab next warden',
      34, 768, 826, '700 15px Nunito, sans-serif', COLORS.muted, 'left');
    button(ctx, G.ui, 'view-toggle', 876, 730, 144, 44,
      G.ui.view === 'top' ? '◈ Diorama' : '▦ Top-down', { dark: true, fontSize: 16 });
    button(ctx, G.ui, 'danger', 1032, 730, 104, 44, G.ui.danger ? 'Danger ✓' : 'Danger', { dark: true, fontSize: 16 });
    button(ctx, G.ui, 'retreat', 1148, 730, 104, 44, 'Retreat', { dark: true, fontSize: 16 });
  } else {
    fitText(ctx, 'Plant living thorn hedges — seedling, thorn wall, blooming ward. Terrain you grow yourself.',
      640, 752, 1100, '600 19px Fredoka, sans-serif', '#cfe0b8', 'center');
  }
}

// ---------- title / lore ----------
export function drawTitle(ctx, G, t) {
  navyPanel(ctx, 10, 92, 1260, 612);
  ctx.save(); roundRect(ctx, 24, 106, 1232, 584, 12); ctx.clip();
  // a painted hedgewood vista behind the lore card
  const horizon = 560;
  const sky = ctx.createLinearGradient(0, 90, 0, horizon);
  sky.addColorStop(0, '#2b3a63'); sky.addColorStop(0.55, '#7a5a6e'); sky.addColorStop(1, '#d98e5a');
  ctx.fillStyle = sky; ctx.fillRect(24, 100, 1232, horizon - 100);
  ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(1030, 300, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(247,215,116,0.3)'; ctx.beginPath(); ctx.arc(1030, 300, 92, 0, Math.PI * 2); ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#3a4a63', '#2e4a38', '#1e3a28'][layer];
    ctx.beginPath(); ctx.moveTo(24, horizon);
    for (let x = 24; x <= 1256; x += 46) {
      const peak = horizon - 60 - layer * -34 - Math.abs(Math.sin(x * 0.011 + layer * 2.4)) * (150 - layer * 36);
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(1256, horizon); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#24402c'; ctx.fillRect(24, horizon, 1232, 140);
  // hedge row + hero wardens standing watch
  for (let i = 0; i < 9; i++)
    drawHedge(ctx, { x: i, y: 0, stage: i % 3, hp: 12 }, 120 + i * 128, 648, 118, t, G.ui.reducedMotion);
  const heroes = ['knight', 'ranger', 'mage', 'druid', 'paladin'];
  heroes.forEach((id, i) => {
    const c = classById(id);
    drawUnitSprite(ctx, { uid: 900 + i, side: 'hero', cls: id, gear: c.gear, cloak: c.cloak,
      trim: c.trim, skin: c.skin }, 330 + i * 155, 606, 128, t, G.ui.reducedMotion);
  });
  ctx.restore();
  parchmentPanel(ctx, 90, 118, 620, 332);
  drawLogo(ctx, 400, 182, 0.9, true);
  let y = 244;
  for (const line of LORE) y = wrapText(ctx, line, 400, y, 540, 25,
    '700 17px Nunito, sans-serif', COLORS.ink, 'center');
  drawAsset(ctx, 'decor-lantern', 120, 560, 92);
  drawAsset(ctx, 'prop-campfire', 1170, 600, 110);
  button(ctx, G.ui, 'to-campaign', 210, 466, 380, 62, '⚔  Begin the Campaign', { green: true, fontSize: 24 });
  button(ctx, G.ui, 'toggle-permadeath', 760, 466, 380, 62,
    'Permadeath: ' + (G.save.permadeath ? 'ON' : 'OFF'), { dark: true, fontSize: 21 });
  ctx.save(); ctx.fillStyle = 'rgba(10,17,34,0.72)';
  roundRect(ctx, 400, 664, 480, 30, 15); ctx.fill(); ctx.restore();
  fitText(ctx, 'Mouse + keyboard · progress saves in your browser', 640, 680, 460,
    '700 15px Nunito, sans-serif', COLORS.cream, 'center');
}

// ---------- campaign map: illustrated world map of the Dusk Hedge ----------
// Revision-3 (Esa, 15 Dec): the campaign screen is a painted storybook map —
// parchment land, soft biome territories matching the 8 stage themes, a
// winding road, landmarks, compass rose — and the living hedge itself grows
// along the road already travelled (seedling -> thorn -> bloom).
const MAP = { x: 24, y: 150, w: 1232, h: 514 };
const NODE_POS = [
  [118, 318], [264, 246], [410, 306], [554, 240], [698, 300], [844, 244],
  [988, 304], [1134, 252], [1150, 462], [1004, 524], [858, 462], [714, 526],
  [568, 466], [424, 528], [278, 470], [130, 530],
];
const BIOME_TINT = { meadow: '#a9c46a', river: '#7fb3c8', forest: '#4e7a4a',
  ruin: '#9a8fb0', bog: '#86a05e', ember: '#d98a5a', sand: '#e8cc8a', ice: '#cfe4ee' };
const BIOME_DEEP = { meadow: '#6e9440', river: '#3e7a96', forest: '#2e5230',
  ruin: '#5e5480', bog: '#4e6e3a', ember: '#a8542e', sand: '#b08a44', ice: '#7aa8c0' };
function mapRng(seed) { let t = seed >>> 0; return () => { t = (t * 16807) % 2147483647; return t / 2147483647; }; }
// smooth road through the mission nodes (Catmull-Rom -> bezier segments)
function roadPath(ctx, pts, upto) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  const n = upto == null ? pts.length - 1 : upto;
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1],
      p3 = pts[Math.min(pts.length - 1, i + 2)];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
}
function roadPoint(pts, seg, u) { // point on segment seg at u in [0,1]
  const p0 = pts[Math.max(0, seg - 1)], p1 = pts[seg], p2 = pts[seg + 1],
    p3 = pts[Math.min(pts.length - 1, seg + 2)];
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
  const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  const v = 1 - u;
  return [v * v * v * p1[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p2[0],
          v * v * v * p1[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p2[1]];
}
let mapCanvas = null;
function paintWorldMap() {
  if (mapCanvas) return mapCanvas;
  mapCanvas = document.createElement('canvas');
  mapCanvas.width = MAP.w; mapCanvas.height = MAP.h;
  const c = mapCanvas.getContext('2d'), r = mapRng(20261215);
  const X = x => x - MAP.x, Y = y => y - MAP.y;
  // parchment land
  const base = c.createLinearGradient(0, 0, MAP.w, MAP.h);
  base.addColorStop(0, '#ecdcae'); base.addColorStop(0.5, '#e2cd96'); base.addColorStop(1, '#d3b87e');
  c.fillStyle = base; c.fillRect(0, 0, MAP.w, MAP.h);
  // soft biome territories, one wash per mission ground, blended together
  MISSIONS.forEach((m, i) => {
    const [nx, ny] = NODE_POS[i];
    const g = c.createRadialGradient(X(nx), Y(ny), 10, X(nx), Y(ny), 215);
    g.addColorStop(0, BIOME_TINT[m.biome] + 'd9');
    g.addColorStop(0.65, BIOME_TINT[m.biome] + '80');
    g.addColorStop(1, BIOME_TINT[m.biome] + '00');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(X(nx), Y(ny), 225, 165, (i % 5 - 2) * 0.16, 0, Math.PI * 2); c.fill();
  });
  // broad watercolour blotches + paper grain
  for (let i = 0; i < 110; i++) {
    c.save(); c.globalAlpha = 0.05 + r() * 0.07;
    c.fillStyle = ['#fff3d0', '#b08a44', '#6e9440', '#7fb3c8'][i % 4];
    c.beginPath(); c.ellipse(r() * MAP.w, r() * MAP.h, 40 + r() * 130, 22 + r() * 60, r() * 3, 0, Math.PI * 2);
    c.fill(); c.restore();
  }
  for (let i = 0; i < 3200; i++) {
    c.fillStyle = `rgba(${110 + r() * 60},${84 + r() * 40},${40 + r() * 30},${0.05 + r() * 0.09})`;
    c.fillRect(r() * MAP.w, r() * MAP.h, 1.6, 1.6);
  }
  // the Mossbell river, winding down through the ford country
  c.lineCap = 'round';
  const river = [[330, 150], [300, 250], [352, 360], [318, 480], [372, 590], [340, 680]];
  for (const [wdt, col] of [[30, 'rgba(94,150,175,0.55)'], [19, 'rgba(110,172,196,0.85)'], [8, 'rgba(190,226,238,0.9)']]) {
    c.strokeStyle = col; c.lineWidth = wdt; c.beginPath();
    river.forEach(([x, y], i) => i === 0 ? c.moveTo(X(x), Y(y)) : c.lineTo(X(x), Y(y)));
    c.stroke();
  }
  // frozen mere lake + dune ripples + ember cracks: terrain signatures
  c.save(); c.fillStyle = 'rgba(214,236,244,0.9)';
  c.beginPath(); c.ellipse(X(1004), Y(560), 128, 44, -0.08, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(122,168,192,0.8)'; c.lineWidth = 2.4; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2;
  for (let i = 0; i < 5; i++) { c.beginPath();
    c.moveTo(X(920 + i * 36), Y(548 + (i % 3) * 14)); c.lineTo(X(952 + i * 36), Y(540 + (i % 3) * 14)); c.stroke(); }
  c.restore();
  c.save(); c.strokeStyle = 'rgba(176,138,68,0.65)'; c.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) { c.beginPath();
    c.arc(X(1086 + (i % 3) * 62), Y(392 + Math.floor(i / 3) * 34), 34, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
  c.restore();
  c.save(); c.strokeStyle = 'rgba(255,120,50,0.85)'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const cx = 1052 + r() * 170, cy = 168 + r() * 120;
    c.beginPath(); c.moveTo(X(cx), Y(cy));
    c.lineTo(X(cx + 16 - r() * 32), Y(cy + 14 + r() * 18));
    c.lineTo(X(cx + 30 - r() * 40), Y(cy + 30 + r() * 16)); c.stroke(); }
  c.restore();
  // mountain ranges: north rim + ruin highlands, inked like an old atlas
  const peak = (x, y, s, snow) => {
    c.beginPath(); c.moveTo(X(x - s), Y(y)); c.lineTo(X(x), Y(y - s * 1.25)); c.lineTo(X(x + s), Y(y));
    c.closePath();
    const g = c.createLinearGradient(X(x - s), Y(y), X(x + s), Y(y));
    g.addColorStop(0, '#8a7a66'); g.addColorStop(0.55, '#6e5f4e'); g.addColorStop(1, '#54463a');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(62,46,32,0.75)'; c.lineWidth = 2; c.stroke();
    if (snow) { c.beginPath(); c.moveTo(X(x - s * 0.34), Y(y - s * 0.82));
      c.lineTo(X(x), Y(y - s * 1.25)); c.lineTo(X(x + s * 0.34), Y(y - s * 0.82));
      c.lineTo(X(x + s * 0.12), Y(y - s * 0.94)); c.lineTo(X(x), Y(y - s * 0.84));
      c.lineTo(X(x - s * 0.12), Y(y - s * 0.94)); c.closePath();
      c.fillStyle = '#f4ecd8'; c.fill(); }
  };
  [[70, 216, 46], [150, 206, 58], [238, 218, 42], [640, 204, 52], [726, 214, 40],
   [1090, 202, 56], [1178, 214, 44], [470, 620, 48], [560, 630, 38]].forEach(
    ([x, y, s], i) => peak(x, y, s, i % 2 === 0));
  // pine forests as inked tree clusters (canvas glyphs, atlas style)
  const pine = (x, y, s, col) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(X(x), Y(y - s)); c.lineTo(X(x + s * 0.42), Y(y - s * 0.28));
    c.lineTo(X(x + s * 0.2), Y(y - s * 0.28)); c.lineTo(X(x + s * 0.48), Y(y));
    c.lineTo(X(x - s * 0.48), Y(y)); c.lineTo(X(x - s * 0.2), Y(y - s * 0.28));
    c.lineTo(X(x - s * 0.42), Y(y - s * 0.28)); c.closePath(); c.fill();
    c.fillStyle = '#5d422c'; c.fillRect(X(x) - 2, Y(y), 4, 6);
  };
  const groves = [[410, 392], [452, 408], [372, 414], [566, 372], [606, 392], [130, 430],
    [176, 448], [92, 458], [700, 404], [742, 424], [856, 560], [902, 576], [1120, 566],
    [1170, 548], [640, 596], [690, 610], [250, 596], [296, 610]];
  groves.forEach(([x, y], i) => pine(x, y, 34 + (i % 4) * 7,
    ['#33543a', '#2a4a34', '#3d6440'][i % 3]));
  // burnt-edge vignette
  const vg = c.createRadialGradient(MAP.w / 2, MAP.h / 2, MAP.h * 0.42, MAP.w / 2, MAP.h / 2, MAP.w * 0.62);
  vg.addColorStop(0, 'rgba(94,64,28,0)'); vg.addColorStop(1, 'rgba(94,64,28,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, MAP.w, MAP.h);
  return mapCanvas;
}
// small inked landmarks beside their mission grounds
function mapLandmark(ctx, kind, x, y, t, reduced) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ink = '#4a3826';
  if (kind === 'windmill') {
    ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-13, 22); ctx.lineTo(-8, -26); ctx.lineTo(8, -26); ctx.lineTo(13, 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a8542e'; ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(0, -40);
    ctx.lineTo(12, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
    const rot = reduced ? 0.6 : t * 0.35;
    ctx.strokeStyle = '#6e5136'; ctx.lineWidth = 3.4;
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, -30);
      ctx.lineTo(Math.cos(a) * 26, -30 + Math.sin(a) * 26); ctx.stroke();
      ctx.fillStyle = 'rgba(247,239,219,0.92)';
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 26, -30 + Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a + 0.5) * 15, -30 + Math.sin(a + 0.5) * 15);
      ctx.lineTo(0, -30); ctx.closePath(); ctx.fill(); }
  } else if (kind === 'tower') {
    ctx.fillStyle = '#8d84a0'; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-14, 24); ctx.lineTo(-11, -30); ctx.lineTo(-3, -22);
    ctx.lineTo(3, -36); ctx.lineTo(9, -24); ctx.lineTo(13, -30); ctx.lineTo(15, 24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7d774'; ctx.fillRect(-4, -14, 8, 11);
    ctx.strokeRect(-4, -14, 8, 11);
    ctx.strokeStyle = 'rgba(74,56,38,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(14, -2); ctx.moveTo(-13, 14); ctx.lineTo(15, 11); ctx.stroke();
  } else if (kind === 'gianttree') {
    ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-4, 2, -16, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(5, 0, 18, -14); ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, -8); ctx.stroke();
    for (const [cx, cy, rr, col] of [[-20, -24, 24, '#2e5230'], [20, -22, 22, '#35603a'],
        [0, -40, 27, '#3d6e42'], [-6, -18, 20, '#477c46']]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e8a8c8';
    for (let i = 0; i < 6; i++) { ctx.beginPath();
      ctx.arc(-26 + i * 10, -34 + (i % 3) * 12, 2.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'volcano') {
    ctx.beginPath(); ctx.moveTo(-34, 24); ctx.lineTo(-9, -26); ctx.lineTo(9, -26); ctx.lineTo(34, 24);
    ctx.closePath();
    const g = ctx.createLinearGradient(-34, 0, 34, 0);
    g.addColorStop(0, '#6e4636'); g.addColorStop(0.55, '#54403a'); g.addColorStop(1, '#3e2c28');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.ellipse(0, -26, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(2, -24); ctx.quadraticCurveTo(8, -6, 4, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -24); ctx.quadraticCurveTo(-12, -4, -16, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(90,80,84,0.55)';
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      ctx.arc(-4 + i * 7, -38 - i * 9, 7 + i * 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'obelisk') {
    ctx.fillStyle = '#d9c08a'; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(-6, -26); ctx.lineTo(0, -38);
    ctx.lineTo(6, -26); ctx.lineTo(8, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b08a44'; ctx.fillRect(-13, 20, 26, 7); ctx.strokeRect(-13, 20, 26, 7);
    ctx.fillStyle = '#7a5a26'; ctx.font = '900 13px Cinzel, serif';
    ctx.textAlign = 'center'; ctx.fillText('✦', 0, -8); ctx.fillText('☾', 0, 10);
  } else if (kind === 'gate') {
    ctx.strokeStyle = '#2e4a20'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-24, 26); ctx.quadraticCurveTo(-26, -18, 0, -30);
    ctx.quadraticCurveTo(26, -18, 24, 26); ctx.stroke();
    ctx.strokeStyle = '#477c36'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-19, 26); ctx.quadraticCurveTo(-20, -12, 0, -24);
    ctx.quadraticCurveTo(20, -12, 19, 26); ctx.stroke();
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.08 + i * 0.14);
      const lx = Math.cos(a) * -25, ly = -2 - Math.sin(a) * 27;
      ctx.fillStyle = i % 2 ? '#e8a8c8' : '#6ea84f';
      ctx.beginPath(); ctx.arc(lx, ly, 4.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e6ddc4';
    for (const sx of [-24, 24]) { ctx.beginPath(); ctx.moveTo(sx - 4, 2);
      ctx.lineTo(sx + 4, 2); ctx.lineTo(sx, -9); ctx.closePath(); ctx.fill(); }
  } else if (kind === 'altar') {
    ctx.fillStyle = '#cbb98a'; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    ctx.fillRect(-18, 8, 36, 14); ctx.strokeRect(-18, 8, 36, 14);
    ctx.fillRect(-12, -4, 24, 12); ctx.strokeRect(-12, -4, 24, 12);
    ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(247,215,116,0.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, -14 + Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 14, -14 + Math.sin(a) * 14); ctx.stroke(); }
  }
  ctx.restore();
}
function compassRose(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(247,239,219,0.72)'; ctx.fill();
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(138,100,32,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, len = i % 2 ? r * 0.55 : r;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, -len); ctx.lineTo(5, 0); ctx.lineTo(0, 7); ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#b08a44' : '#7a5410'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -len); ctx.lineTo(5, 0); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = '#e8c96a'; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = '#7a5410'; ctx.fill();
  fitText(ctx, 'N', 0, -r - 16, 24, '900 17px Cinzel, serif', '#5d4210', 'center');
  ctx.restore();
}
export function drawCampaign(ctx, G, t) {
  navyPanel(ctx, 10, 92, 1260, 612);
  fitText(ctx, 'THE CAMPAIGN — sixteen stands along the Dusk Hedge', 640, 126, 1100,
    '700 29px Cinzel, serif', COLORS.goldLight, 'center');
  ctx.save(); roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14); ctx.clip();
  ctx.drawImage(paintWorldMap(), MAP.x, MAP.y);
  // library props scattered as map dressing (JaySpiffy painted pieces)
  const props = [['prop-oak', 486, 398, 62], ['prop-pine', 618, 430, 56],
    ['prop-birch', 196, 404, 52], ['prop-toadstool', 790, 356, 44],
    ['prop-toadstool', 668, 612, 40], ['prop-campfire', 1062, 356, 46],
    ['prop-rune', 470, 196, 40], ['decor-crystal', 936, 600, 52],
    ['prop-berry', 330, 584, 42], ['prop-flowers', 160, 224, 40],
    ['prop-reed', 292, 452, 42], ['prop-rock', 902, 196, 44]];
  for (const [name, x, y, s] of props) drawAsset(ctx, name, x, y, s, 0.96);
  // landmarks beside their grounds
  mapLandmark(ctx, 'windmill', 196, 262, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'gianttree', 486, 252, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'tower', 622, 206, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'altar', 698, 382, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'volcano', 1206, 330, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'obelisk', 1076, 452, t, G.ui.reducedMotion);
  mapLandmark(ctx, 'gate', 64, 470, t, G.ui.reducedMotion);
  drawAsset(ctx, 'decor-signpost', 58, 616, 70);
  drawAsset(ctx, 'decor-chest', 1218, 624, 66);
  // the winding road: pale underlay, inked dashes, living hedge on the
  // travelled stretch, gold dashes toward the next stand
  const clearedCount = MISSIONS.filter(m => G.save.cleared[m.id]).length;
  const nextId = Math.min(16, G.save.unlocked);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(250,242,214,0.85)'; ctx.lineWidth = 13;
  roadPath(ctx, NODE_POS); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,90,44,0.9)'; ctx.lineWidth = 3.4;
  ctx.setLineDash([1, 11]); roadPath(ctx, NODE_POS); ctx.stroke(); ctx.setLineDash([]);
  if (clearedCount > 0) {
    ctx.strokeStyle = 'rgba(62,122,52,0.85)'; ctx.lineWidth = 7;
    roadPath(ctx, NODE_POS, Math.min(15, clearedCount)); ctx.stroke();
    // hedge growth along the travelled road: bloom behind, seedling ahead
    for (let seg = 0; seg < Math.min(15, clearedCount); seg++)
      for (const u of [0.3, 0.62]) {
        const [hx, hy] = roadPoint(NODE_POS, seg, u);
        const stage = seg < clearedCount - 2 ? 2 : seg < clearedCount - 1 ? 1 : 0;
        drawHedge(ctx, { x: seg * 3 + u * 7, y: seg, stage, hp: 12 },
          hx, hy + 4, 44, t, G.ui.reducedMotion);
      }
  }
  if (nextId > 1 && nextId <= 16) { // gold dashes on the segment to the next stand
    ctx.strokeStyle = 'rgba(217,164,65,0.95)'; ctx.lineWidth = 4;
    ctx.setLineDash([9, 8]); ctx.lineDashOffset = G.ui.reducedMotion ? 0 : -t * 26;
    ctx.beginPath();
    const seg = nextId - 2;
    for (let i = 0; i <= 24; i++) {
      const [px, py] = roadPoint(NODE_POS, seg, i / 24);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }
  compassRose(ctx, 1212, 198, 22);
  // legend, bottom-left parchment chip
  ctx.save();
  roundRect(ctx, 438, 614, 404, 40, 10);
  ctx.fillStyle = 'rgba(247,239,219,0.88)'; ctx.fill();
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  fitText(ctx, '✓ stand held · ❧ hedge grown · gold ring = next · ☠ boss',
    640, 634, 392, '800 13.5px Nunito, sans-serif', '#3a2c14', 'center');
  // mission medallions
  MISSIONS.forEach((m, i) => {
    const [px, py] = NODE_POS[i];
    const unlocked = m.id <= G.save.unlocked, cleared = G.save.cleared[m.id];
    const isNext = m.id === nextId && !cleared;
    const hover = G.ui.hoverId === 'mission-' + m.id ||
      G.ui.campaignFocus === m.id;
    const boss = m.objective === 'boss';
    const rad = (boss ? 34 : 30) + (hover ? 3 : 0);
    if (isNext && !G.ui.reducedMotion) { // pulsing beacon ring
      const pr = rad + 8 + Math.sin(t * 3.2) * 4;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(240,199,94,0.85)'; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, pr + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(240,199,94,0.35)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(46,32,14,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(px - 10, py - 12, 6, px, py, rad);
    if (cleared) { g.addColorStop(0, '#5cb85e'); g.addColorStop(1, '#2e7a3a'); }
    else if (isNext) { g.addColorStop(0, '#f7dc9a'); g.addColorStop(1, '#c9973a'); }
    else if (unlocked) { g.addColorStop(0, BIOME_TINT[m.biome]); g.addColorStop(1, BIOME_DEEP[m.biome]); }
    else { g.addColorStop(0, '#a89a80'); g.addColorStop(1, '#6e6250'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.strokeStyle = hover ? '#ffffff' : boss ? '#8e3a2b' : '#7a5410';
    ctx.lineWidth = hover ? 3.6 : 2.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, rad - 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(250,242,214,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (!unlocked) { // locked grounds stay beautiful, just veiled
      ctx.save(); ctx.beginPath(); ctx.arc(px, py, rad - 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(38,44,58,0.34)'; ctx.fill(); ctx.restore();
    }
    fitText(ctx, cleared ? '✓' : String(m.id), px, py - 9, 56,
      '900 27px Cinzel, serif',
      cleared ? '#f2f8e4' : unlocked ? '#2e2418' : '#e8e0cc', 'center');
    if (boss) fitText(ctx, '☠', px + rad - 3, py - rad + 3, 22,
      '900 17px Nunito, sans-serif', '#8e2b2b', 'center');
    // objective pill on the medallion's lower rim
    ctx.save(); ctx.fillStyle = 'rgba(12,20,16,0.86)';
    roundRect(ctx, px - 31, py + 9, 62, 18, 9); ctx.fill(); ctx.restore();
    fitText(ctx, m.objective.toUpperCase(), px, py + 18.5, 56,
      '800 10.5px Nunito, sans-serif', '#f7efdb', 'center');
    // mission name on a parchment label under the medallion
    ctx.save(); ctx.font = '600 15px Fredoka, sans-serif';
    const lw = Math.min(158, ctx.measureText(m.title).width + 20);
    ctx.shadowColor = 'rgba(46,32,14,0.4)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    roundRect(ctx, px - lw / 2, py + rad + 5, lw, 23, 11);
    ctx.fillStyle = isNext ? '#fdf3d0' : 'rgba(247,239,219,0.92)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    roundRect(ctx, px - lw / 2, py + rad + 5, lw, 23, 11);
    ctx.strokeStyle = isNext ? '#c9973a' : 'rgba(138,100,32,0.7)';
    ctx.lineWidth = isNext ? 2.2 : 1.4; ctx.stroke();
    ctx.restore();
    fitText(ctx, m.title, px, py + rad + 17, lw - 12,
      '600 15px Fredoka, sans-serif', unlocked ? '#2e2418' : '#5d5342', 'center');
    if (unlocked) G.ui.hits.push({ x: px - 46, y: py - 46, w: 92, h: 104, id: 'mission-' + m.id, data: m.id });
  });
  ctx.restore();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.strokeStyle = '#a87c2a'; ctx.lineWidth = 2.6; ctx.stroke();
  roundRect(ctx, MAP.x + 5, MAP.y + 5, MAP.w - 10, MAP.h - 10, 11);
  ctx.strokeStyle = 'rgba(122,84,16,0.6)'; ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  const next = MISSIONS.find(m => m.id === nextId);
  fitText(ctx, 'Next stand: ' + next.title + ' — ' + OBJECTIVE_TEXT[next.objective] +
    ' · deploy ' + next.deploy + ' wardens · reward ' + next.gold + ' gold',
    640, 686, 1150, '600 19px Fredoka, sans-serif', '#cfe0b8', 'center');
}

// ---------- mission intro ----------
export function drawIntro(ctx, G, t) {
  const m = G.mission;
  navyPanel(ctx, 190, 120, 900, 540);
  fitText(ctx, 'MISSION ' + m.id + ' OF 16', 640, 176, 700, '600 18px Fredoka, sans-serif', COLORS.muted, 'center');
  fitText(ctx, m.title, 640, 226, 820, '900 46px Cinzel, serif', COLORS.goldLight, 'center');
  fitText(ctx, '⚑ ' + OBJECTIVE_TEXT[m.objective] + (m.rounds ? ' (' + m.rounds + ' rounds)' : ''),
    640, 278, 800, '600 22px Fredoka, sans-serif', '#cfe0b8', 'center');
  wrapText(ctx, m.intro, 640, 336, 760, 32, '700 21px Nunito, sans-serif', COLORS.cream, 'center');
  fitText(ctx, 'Enemy force:', 640, 424, 400, '600 18px Fredoka, sans-serif', COLORS.muted, 'center');
  m.foes.forEach((fid, i) => {
    const f = FOES.find(x => x.id === fid);
    const cx = 640 + (i - (m.foes.length - 1) / 2) * 118;
    drawUnitSprite(ctx, { uid: 700 + i, side: 'foe', arch: f.arch }, cx, 492, 92, t, G.ui.reducedMotion);
    fitText(ctx, f.name, cx, 552, 116, '800 12px Nunito, sans-serif', COLORS.muted, 'center');
  });
  button(ctx, G.ui, 'to-deploy', 440, 584, 400, 58, 'Choose your wardens →', { green: true, fontSize: 22 });
  button(ctx, G.ui, 'back-campaign', 228, 584, 180, 58, '← Map', { dark: true, fontSize: 19 });
}

// ---------- deploy + shop ----------
export function drawDeploy(ctx, G, t) {
  const m = G.mission;
  navyPanel(ctx, 10, 92, 1260, 612);
  fitText(ctx, 'DEPLOY — ' + m.title, 44, 130, 640, '700 28px Cinzel, serif', COLORS.goldLight, 'left');
  fitText(ctx, G.deployed.size + ' / ' + m.deploy + ' wardens chosen · click to add or remove',
    44, 164, 640, '700 16px Nunito, sans-serif', COLORS.muted, 'left');
  // roster grid 4x4
  CLASSES.forEach((c, i) => {
    const x = 36 + (i % 4) * 178, y = 188 + Math.floor(i / 4) * 118;
    const h = G.save.heroes[c.id], chosen = G.deployed.has(c.id);
    const selected = G.selectedHero === c.id;
    if (chosen) parchmentPanel(ctx, x, y, 168, 108);
    else { roundRect(ctx, x, y, 168, 108, 12);
      ctx.fillStyle = h.dead ? '#2a2226' : '#1d2c4e'; ctx.fill();
      ctx.strokeStyle = selected ? '#ffffff' : '#a87c2a'; ctx.lineWidth = selected ? 3 : 1.8; ctx.stroke(); }
    drawUnitSprite(ctx, { uid: 500 + i, side: 'hero', cls: c.id, gear: c.gear, cloak: c.cloak,
      trim: c.trim, skin: c.skin, promoted: h.level >= 5 }, x + 34, y + 54, 66, t, G.ui.reducedMotion);
    const ink = chosen ? COLORS.ink : COLORS.cream;
    fitText(ctx, c.hero, x + 72, y + 24, 92, '600 17px Fredoka, sans-serif', ink, 'left');
    fitText(ctx, c.name, x + 72, y + 46, 92, '800 11px Nunito, sans-serif',
      chosen ? '#6e5a35' : COLORS.muted, 'left');
    fitText(ctx, h.dead ? 'FALLEN' : 'Lv ' + h.level + (h.level >= 5 ? ' ★' : '') +
      ' · HP ' + c.hp, x + 72, y + 66, 92, '800 12px Nunito, sans-serif', ink, 'left');
    fitText(ctx, '⚔' + c.atk + ' ◆' + c.def + ' ➶' + c.range[1], x + 72, y + 86, 92,
      '800 12px Nunito, sans-serif', chosen ? '#6e5a35' : COLORS.muted, 'left');
    if (!h.dead) G.ui.hits.push({ x, y, w: 168, h: 108, id: 'hero-' + c.id, data: c.id });
  });
  // shop column
  const sx = 776;
  drawAsset(ctx, 'decor-stall', sx + 442, 136, 54);
  fitText(ctx, '❧ HEDGE-MARKET', sx + 16, 130, 400, '700 24px Cinzel, serif', COLORS.goldLight, 'left');
  const sel = G.selectedHero ? classById(G.selectedHero) : null;
  fitText(ctx, sel ? 'Buying for ' + sel.hero + ' (' + sel.name + ')' : 'Select a warden, then buy gear',
    sx + 16, 164, 440, '700 15px Nunito, sans-serif', COLORS.muted, 'left');
  const tabs = [['weapon', 'Weapons'], ['armour', 'Armour'], ['use', 'Supplies']];
  tabs.forEach(([id, label], i) =>
    button(ctx, G.ui, 'tab-' + id, sx + 16 + i * 152, 184, 142, 40, label,
      { dark: G.shopTab !== id, green: G.shopTab === id, fontSize: 16 }));
  const wares = ITEMS.filter(it => it.kind === G.shopTab);
  const perPage = 8, page = G.shopPage || 0;
  wares.slice(page * perPage, page * perPage + perPage).forEach((it, i) => {
    const y = 238 + i * 52;
    const owned = it.kind === 'use' ? (G.save.inventory[it.id] || 0)
      : sel && (G.save.heroes[sel.id].weapon === it.id || G.save.heroes[sel.id].armour === it.id) ? 1 : 0;
    const fits = it.kind !== 'weapon' || (sel && sel.weapon === it.fits);
    roundRect(ctx, sx + 16, y, 456, 46, 10);
    ctx.fillStyle = owned ? '#1e4a30' : '#16233f'; ctx.fill();
    ctx.strokeStyle = 'rgba(216,164,65,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    drawAsset(ctx, itemIcon(it), sx + 38, y + 23, 40);
    fitText(ctx, it.name + (owned ? '  ✓' + (it.kind === 'use' ? ' ×' + owned : '') : ''),
      sx + 66, y + 16, 272, '600 16px Fredoka, sans-serif', fits ? COLORS.cream : '#7a8498', 'left');
    fitText(ctx, it.desc, sx + 66, y + 34, 292, '700 12px Nunito, sans-serif', COLORS.muted, 'left');
    button(ctx, G.ui, 'buy-' + it.id, sx + 384, y + 6, 80, 34, it.price + 'g',
      { fontSize: 15, disabled: G.save.gold < it.price || !fits || (it.kind !== 'use' && !sel), data: it.id });
  });
  const pages = Math.ceil(wares.length / perPage);
  if (pages > 1) {
    button(ctx, G.ui, 'shop-prev', sx + 16, 662, 90, 36, '← Prev', { dark: true, fontSize: 15, disabled: page === 0 });
    fitText(ctx, 'Page ' + (page + 1) + ' / ' + pages, sx + 244, 680, 160,
      '700 15px Nunito, sans-serif', COLORS.muted, 'center');
    button(ctx, G.ui, 'shop-next', sx + 382, 662, 90, 36, 'Next →',
      { dark: true, fontSize: 15, disabled: page >= pages - 1 });
  }
  button(ctx, G.ui, 'start-battle', 200, 656, 380, 40,
    '⚔  To Battle (' + G.deployed.size + '/' + m.deploy + ')',
    { green: true, fontSize: 19, disabled: G.deployed.size === 0 });
  button(ctx, G.ui, 'back-intro', 36, 656, 140, 40, '← Back', { dark: true, fontSize: 16 });
}

// ---------- battle side panel ----------
export function drawBattlePanel(ctx, G, t) {
  const B = G.B, ui = G.ui;
  navyPanel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  const u = ui.inspect || ui.active;
  let y = PANEL.y + 18;
  if (u) {
    parchmentPanel(ctx, PANEL.x + 16, y, PANEL.w - 32, 136);
    drawUnitSprite(ctx, u, PANEL.x + 70, y + 74, 104, t, ui.reducedMotion, 1.04);
    fitText(ctx, u.name, PANEL.x + 142, y + 28, 240, '700 24px Cinzel, serif', COLORS.ink, 'left');
    fitText(ctx, u.title + ' · Lv ' + u.level, PANEL.x + 142, y + 52, 240,
      '800 14px Nunito, sans-serif', '#6e5a35', 'left');
    const stats = [['⚔ ATK', u.atk + (u.buffAtk ? '+' + u.buffAtk : '')], ['◆ DEF', u.def],
      ['➤ MOVE', u.move], ['➶ RANGE', u.range[0] + '–' + u.range[1]]];
    stats.forEach(([label, v], i) => {
      const sx = PANEL.x + 142 + (i % 2) * 122, sy = y + 78 + Math.floor(i / 2) * 24;
      fitText(ctx, label, sx, sy, 74, '800 13px Nunito, sans-serif', '#6e5a35', 'left');
      fitText(ctx, String(v), sx + 76, sy, 40, '700 17px Fredoka, sans-serif', COLORS.ink, 'left');
    });
    // HP bar
    roundRect(ctx, PANEL.x + 142, y + 114, 226, 12, 6); ctx.fillStyle = '#c9b98f'; ctx.fill();
    roundRect(ctx, PANEL.x + 142, y + 114, 226 * Math.max(0, u.hp / u.maxHp), 12, 6);
    ctx.fillStyle = u.side === 'hero' ? '#2e9e4f' : '#d94a4a'; ctx.fill();
    fitText(ctx, u.hp + ' / ' + u.maxHp + (u.shield ? '  +' + u.shield + ' shield' : ''),
      PANEL.x + 255, y + 120, 220, '800 12px Nunito, sans-serif', '#2e2418', 'center');
    y += 146;
  }
  // forecast card
  if (ui.forecast) {
    const f = ui.forecast;
    parchmentPanel(ctx, PANEL.x + 16, y, PANEL.w - 32, 112);
    fitText(ctx, '⚖ FORECAST', PANEL.x + PANEL.w / 2, y + 21, 300,
      '700 17px Cinzel, serif', '#7a5410', 'center');
    fitText(ctx, f.atk.name + '  →  ' + f.def.name, PANEL.x + PANEL.w / 2, y + 45, 360,
      '600 18px Fredoka, sans-serif', COLORS.ink, 'center');
    fitText(ctx, 'Damage ' + f.f.dmg + ' · Hit ' + f.f.hit + '% · Crit ' + f.f.crit + '%',
      PANEL.x + PANEL.w / 2, y + 69, 360, '800 16px Nunito, sans-serif', '#1e6e38', 'center');
    fitText(ctx, f.def.name + ' HP ' + f.def.hp + ' → ' + f.f.defHpAfter +
      (f.f.canCounter ? '   ·   Counter ' + f.f.counterDmg + ' (' + f.atk.name + ' → ' + f.f.atkHpAfter + ')'
        : '   ·   No counter') + (f.f.thornReflect ? '   ·   ❧ thorns bite ' + f.f.thornReflect : ''),
      PANEL.x + PANEL.w / 2, y + 93, 368, '700 14px Nunito, sans-serif', '#8e3a2b', 'center');
    y += 124;
  } else if (u && u.skill) {
    parchmentPanel(ctx, PANEL.x + 16, y, PANEL.w - 32, 92);
    fitText(ctx, '✦ ' + u.skill.name + (u.cdLeft ? '  (ready in ' + u.cdLeft + ')' : '  (ready)'),
      PANEL.x + 34, y + 28, 350, '600 19px Fredoka, sans-serif', '#4e2f78', 'left');
    wrapText(ctx, u.skill.desc, PANEL.x + 34, y + 58, 350, 22, '700 15px Nunito, sans-serif', COLORS.ink, 'left');
    y += 100;
  } else if (u && u.foeSkill && u.foeSkill !== 'none') {
    parchmentPanel(ctx, PANEL.x + 16, y, PANEL.w - 32, 70);
    fitText(ctx, 'Intent: ' + u.intent + '  ' + u.foeSkill.replace('-', ' '),
      PANEL.x + 34, y + 36, 350, '600 18px Fredoka, sans-serif', '#8e2b2b', 'left');
    y += 84;
  }
  // action menu for the active warden
  const a = ui.active;
  if (a && a.side === 'hero' && !ui.busy && !B.result) {
    const bx = PANEL.x + 16, bw = PANEL.w - 32;
    const rows = [];
    if (!a.acted) {
      rows.push(['act-attack', '⚔  Attack', {}]);
      if (a.skill) rows.push(['act-skill', '✦  ' + a.skill.name, { purple: true, disabled: a.cdLeft > 0 }]);
      rows.push(['act-plant', '❧  Plant Thorn Hedge', { green: true }]);
      rows.push(['act-item', '✚  Use Item', { dark: true }]);
    }
    rows.push(['act-wait', '✓  Wait / End Turn', { dark: true }]);
    rows.forEach(([id, label, opts], i) =>
      button(ctx, ui, id, bx, y + i * 47, bw, 42, label, { ...opts, fontSize: 18 }));
    y += rows.length * 47 + 6;
    if (ui.mode === 'item') {
      const uses = ITEMS.filter(it => it.kind === 'use' && (G.save.inventory[it.id] || 0) > 0);
      if (!uses.length) fitText(ctx, 'No supplies carried.', bx + 8, y + 14, 340,
        '700 15px Nunito, sans-serif', COLORS.muted, 'left');
      uses.slice(0, 4).forEach((it, i) =>
        button(ctx, ui, 'use-' + it.id, bx, y + i * 48, bw, 40,
          it.name + ' ×' + G.save.inventory[it.id] + ' — ' + it.desc,
          { dark: true, fontSize: 15, data: it.id }));
      y += Math.max(1, Math.min(4, uses.length)) * 48 + 6;
    }
  } else if (a && a.side === 'foe') {
    fitText(ctx, 'Enemy activation — ' + a.name + ' moves…', PANEL.x + PANEL.w / 2, y + 26, 380,
      '600 18px Fredoka, sans-serif', '#e8a8a8', 'center');
    y += 56;
  }
  // battle log, last lines that fit — or the idle-hint advice card while the
  // player has been still for a while (gentle, dismisses on any input)
  const logTop = Math.min(Math.max(y + 6, PANEL.y + PANEL.h - 120), PANEL.y + PANEL.h - 72);
  parchmentPanel(ctx, PANEL.x + 16, logTop, PANEL.w - 32, PANEL.y + PANEL.h - logTop - 14);
  if (ui.idleHint) {
    fitText(ctx, '✦ A QUIET SUGGESTION', PANEL.x + 32, logTop + 16, PANEL.w - 64,
      '700 14px Cinzel, serif', '#7a5410', 'left');
    wrapText(ctx, ui.idleHint.text.replace(/^Hint: /, ''), PANEL.x + 32, logTop + 36,
      PANEL.w - 64, 18, '700 14px Nunito, sans-serif', COLORS.ink, 'left');
  } else {
    const lines = B.log.slice(PANEL.y + PANEL.h - logTop > 96 ? -4 : -2);
    lines.forEach((line, i) =>
      fitText(ctx, line, PANEL.x + 32, logTop + 22 + i * 22, PANEL.w - 64,
        '700 14px Nunito, sans-serif', i === lines.length - 1 ? COLORS.ink : '#6e5a35', 'left'));
  }
}

// ---------- result ----------
export function drawResult(ctx, G, t) {
  const B = G.B, win = B.result === 'victory';
  ctx.fillStyle = 'rgba(8,12,24,0.55)'; ctx.fillRect(0, 0, W, H);
  navyPanel(ctx, 340, 150, 600, 470);
  drawLogo(ctx, 640, 232, 0.8);
  fitText(ctx, win ? '⚑ VICTORY' : '✝ THE HEDGE FALLS', 640, 318, 540,
    '900 44px Cinzel, serif', win ? COLORS.goldLight : '#e8a8a8', 'center');
  fitText(ctx, B.mission.title + ' · ' + B.round + ' rounds · +' + B.goldEarned + ' gold',
    640, 364, 540, '600 20px Fredoka, sans-serif', COLORS.cream, 'center');
  let y = 408;
  for (const note of (G.resultNotes || []).slice(0, 5)) {
    fitText(ctx, note, 640, y, 540, '700 17px Nunito, sans-serif', '#cfe0b8', 'center'); y += 30;
  }
  if (win && B.mission.id === 16)
    fitText(ctx, 'The Hedge-Eater is dead. The Dusk Hedge blooms again.', 640, y + 6, 540,
      '600 19px Fredoka, sans-serif', COLORS.goldLight, 'center');
  button(ctx, G.ui, 'result-continue', 470, 528, 340, 58, 'Return to the Map →', { green: true, fontSize: 21 });
}
export { TERRAINS, itemById };
