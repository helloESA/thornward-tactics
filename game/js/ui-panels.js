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
  // laurel branches
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 214, 30);
    ctx.quadraticCurveTo(side * 244, -4, side * 226, -44); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const t = i / 4, lx = side * (220 + Math.sin(t * 2.2) * 14), ly = 26 - t * 66;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(side * (0.7 - t * 0.5));
      ctx.fillStyle = i % 2 ? '#d9b64a' : '#b8912e';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  const g = ctx.createLinearGradient(0, -44, 0, 30);
  g.addColorStop(0, '#f7e2a0'); g.addColorStop(0.5, '#e0b84f'); g.addColorStop(1, '#a87c2a');
  ctx.fillStyle = g; ctx.font = '900 56px Cinzel, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('THORNWARD', 0, -6);
  ctx.fillStyle = darkSub ? '#5d6e3a' : '#d8e6c8'; ctx.font = '600 17px Fredoka, sans-serif';
  ctx.fillText('L E A F   &   S T E E L', 0, 34);
  ctx.restore();
}

export function drawTopBar(ctx, G, t) {
  drawLogo(ctx, 192, 44, 0.68);
  const B = G.B;
  if (G.screen === 'battle' && B) {
    // initiative strip: round badge + next activations as portrait coins
    navyPanel(ctx, 372, 10, 600, 78);
    fitText(ctx, 'ROUND', 404, 30, 70, '600 14px Fredoka, sans-serif', COLORS.muted, 'center');
    fitText(ctx, B.round + (B.mission.objective === 'defend' ? ' / ' + B.mission.rounds : ''),
      404, 58, 74, '700 26px Fredoka, sans-serif', COLORS.goldLight, 'center');
    const order = [];
    for (let i = B.qi; i < B.queue.length && order.length < 9; i++)
      if (B.queue[i].alive) order.push(B.queue[i]);
    order.forEach((u, i) => {
      const cx = 478 + i * 56, cy = 44, active = i === 0;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, active ? 27 : 22, 0, Math.PI * 2);
      ctx.fillStyle = u.side === 'hero' ? '#1e4a30' : '#4a2222'; ctx.fill();
      ctx.strokeStyle = active ? '#f0c75e' : '#a87c2a'; ctx.lineWidth = active ? 3.4 : 2; ctx.stroke();
      ctx.clip();
      drawUnitSprite(ctx, u, cx, cy + 14, 52, t, G.ui.reducedMotion);
      ctx.restore();
      fitText(ctx, u.name.split(' ')[0], cx, 80, 54, '800 10px Nunito, sans-serif',
        active ? '#f0c75e' : COLORS.muted, 'center');
    });
  } else {
    fitText(ctx, '16 classes · 16 missions · 48 wares · 44 named foes · 12 terrains',
      672, 46, 590, '600 19px Fredoka, sans-serif', '#cfe0b8', 'center');
  }
  // gold + mute, top right
  navyPanel(ctx, 992, 10, 264, 78);
  if (!drawAsset(ctx, 'decor-coins', 1030, 49, 40)) {
    ctx.fillStyle = '#f0c75e'; ctx.beginPath(); ctx.arc(1030, 49, 15, 0, Math.PI * 2); ctx.fill();
    fitText(ctx, 'G', 1030, 50, 24, '900 16px Cinzel, serif', '#7a5410', 'center');
  }
  fitText(ctx, String(G.save.gold), 1056, 49, 92, '700 26px Fredoka, sans-serif', COLORS.cream, 'left');
  button(ctx, G.ui, 'mute', 1156, 26, 86, 46, G.save.muted ? '♪ off' : '♪ on', { dark: true, fontSize: 17 });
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
  fitText(ctx, 'Mouse + keyboard · progress saves in your browser', 400, 552, 560,
    '700 15px Nunito, sans-serif', COLORS.muted, 'center');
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
    fitText(ctx, cleared ? '✓' : String(m.id), p.x, p.y - 8, 70,
      '900 34px Cinzel, serif', unlocked ? '#2e2418' : '#8a94a8', 'center');
    fitText(ctx, m.objective.toUpperCase(), p.x, p.y + 22, 84,
      '800 12px Nunito, sans-serif', unlocked ? '#4a3a18' : '#8a94a8', 'center');
    fitText(ctx, m.title, p.x, p.y + 72, 150, '600 16px Fredoka, sans-serif',
      unlocked ? COLORS.cream : '#7a8498', 'center');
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
      trim: c.trim, skin: c.skin, promoted: h.level >= 5 }, x + 40, y + 52, 84, t, G.ui.reducedMotion);
    const ink = chosen ? COLORS.ink : COLORS.cream;
    fitText(ctx, c.hero, x + 78, y + 24, 86, '600 17px Fredoka, sans-serif', ink, 'left');
    fitText(ctx, c.name, x + 78, y + 46, 88, '800 11px Nunito, sans-serif',
      chosen ? '#6e5a35' : COLORS.muted, 'left');
    fitText(ctx, h.dead ? 'FALLEN' : 'Lv ' + h.level + (h.level >= 5 ? ' ★' : '') +
      ' · HP ' + c.hp, x + 78, y + 66, 88, '800 12px Nunito, sans-serif', ink, 'left');
    fitText(ctx, '⚔' + c.atk + ' ◆' + c.def + ' ➶' + c.range[1], x + 78, y + 86, 88,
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
    drawUnitSprite(ctx, u, PANEL.x + 76, y + 72, 104, t, ui.reducedMotion);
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
    y += 150;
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
    y += 106;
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
    rows.push(['act-wait', '✓  Wait / End Turn', {}]);
    rows.forEach(([id, label, opts], i) =>
      button(ctx, ui, id, bx, y + i * 50, bw, 44, label, { ...opts, fontSize: 18 }));
    y += rows.length * 50 + 6;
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
  // battle log, last lines that fit
  const logTop = Math.min(Math.max(y + 6, PANEL.y + PANEL.h - 120), PANEL.y + PANEL.h - 72);
  parchmentPanel(ctx, PANEL.x + 16, logTop, PANEL.w - 32, PANEL.y + PANEL.h - logTop - 14);
  const lines = B.log.slice(PANEL.y + PANEL.h - logTop > 96 ? -4 : -2);
  lines.forEach((line, i) =>
    fitText(ctx, line, PANEL.x + 32, logTop + 22 + i * 22, PANEL.w - 64,
      '700 14px Nunito, sans-serif', i === lines.length - 1 ? COLORS.ink : '#6e5a35', 'left'));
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
