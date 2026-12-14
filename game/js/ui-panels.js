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
    fitText(ctx, G.ui.hint || 'Click a highlighted tile to move · D danger zone · E wait · Tab next warden',
      34, 768, 900, '700 15px Nunito, sans-serif', COLORS.muted, 'left');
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

// ---------- campaign map ----------
export function drawCampaign(ctx, G, t) {
  navyPanel(ctx, 10, 92, 1260, 612);
  fitText(ctx, 'THE CAMPAIGN — sixteen stands along the Dusk Hedge', 640, 132, 1100,
    '700 30px Cinzel, serif', COLORS.goldLight, 'center');
  // winding path of mission nodes
  const pos = MISSIONS.map((m, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    return { x: 130 + (row === 0 ? col : 7 - col) * 146, y: 268 + row * 218 };
  });
  ctx.strokeStyle = 'rgba(216,164,65,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([2, 14]);
  ctx.lineCap = 'round'; ctx.beginPath();
  pos.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke(); ctx.setLineDash([]);
  MISSIONS.forEach((m, i) => {
    const p = pos[i], unlocked = m.id <= G.save.unlocked, cleared = G.save.cleared[m.id];
    const hover = G.ui.hoverId === 'mission-' + m.id;
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, hover ? 52 : 47, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(p.x - 14, p.y - 16, 8, p.x, p.y, 52);
    if (cleared) { g.addColorStop(0, '#3fae5a'); g.addColorStop(1, '#1e6e38'); }
    else if (unlocked) { g.addColorStop(0, '#e8bc5e'); g.addColorStop(1, '#a87c2a'); }
    else { g.addColorStop(0, '#3a4458'); g.addColorStop(1, '#222b3d'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = hover ? '#ffffff' : '#d9a441'; ctx.lineWidth = hover ? 3.4 : 2.4; ctx.stroke();
    ctx.restore();
    fitText(ctx, cleared ? '✓' : String(m.id), p.x, p.y - 14, 70,
      '900 32px Cinzel, serif', unlocked ? '#2e2418' : '#aab4c8', 'center');
    if (cleared) fitText(ctx, String(m.id), p.x, p.y + 8, 40,
      '800 13px Nunito, sans-serif', '#173d22', 'center');
    // objective on a dark pill: cream on near-black passes contrast on any node fill
    ctx.save(); ctx.fillStyle = 'rgba(12,20,16,0.82)';
    roundRect(ctx, p.x - 34, p.y + 18, 68, 19, 9); ctx.fill(); ctx.restore();
    fitText(ctx, m.objective.toUpperCase(), p.x, p.y + 28, 62,
      '800 11px Nunito, sans-serif', '#f7efdb', 'center');
    fitText(ctx, m.title, p.x, p.y + 72, 150, '600 16px Fredoka, sans-serif',
      unlocked ? COLORS.cream : '#a8b2c6', 'center');
    if (unlocked) G.ui.hits.push({ x: p.x - 52, y: p.y - 52, w: 104, h: 104, id: 'mission-' + m.id, data: m.id });
  });
  for (let i = 0; i < 9; i++)
    drawHedge(ctx, { x: i, y: 0, stage: i % 3, hp: 12 }, 150 + i * 122, 618, 62, t, G.ui.reducedMotion);
  drawAsset(ctx, 'decor-signpost', 58, 616, 78);
  drawAsset(ctx, 'decor-chest', 1222, 622, 74);
  const next = MISSIONS.find(m => m.id === Math.min(16, G.save.unlocked));
  fitText(ctx, 'Next stand: ' + next.title + ' — ' + OBJECTIVE_TEXT[next.objective] +
    ' · deploy ' + next.deploy + ' wardens · reward ' + next.gold + ' gold',
    640, 682, 1150, '600 19px Fredoka, sans-serif', '#cfe0b8', 'center');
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
