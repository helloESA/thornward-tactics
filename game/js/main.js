// THORNWARD main: screen flow, battle activation loop, input (mouse + keyboard),
// animation tweens, juice (floaters, particles, shake), and localStorage saves.
import { CLASSES, classById } from './data-classes.js';
import { ITEMS, itemById } from './data-items.js';
import { MISSIONS, missionById, TERRAINS } from './data-missions.js';
import * as E from './engine.js';
import { planActivation, setIntents, freeTileNear } from './ai.js';
import { W, H, BOARD, COLORS, paperTexture, fitText, roundRect, drawBattleBoard,
  drawBattleBoardTop, viewCenter, tileAtView } from './render-board.js';
import { drawTopBar, drawBottomBar, drawTitle, drawCampaign, drawIntro, drawDeploy,
  drawBattlePanel, drawResult } from './ui-panels.js';
import { initAudio, setMuted, sfx } from './audio.js';
import { foeById, FOES } from './data-foes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'thornward-save-v1';
function loadSave() {
  try { const raw = localStorage.getItem(SAVE_KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.heroes) return Object.assign(E.newSave(), s); }
  } catch (e) { /* fresh save below */ }
  return E.newSave();
}
const G = { screen: 'title', save: loadSave(), B: null, mission: null,
  deployed: new Set(), selectedHero: null, shopTab: 'weapon', shopPage: 0, resultNotes: [],
  ui: { hits: [], hoverId: null, cursor: null, danger: false, dangerSet: null,
    moveTiles: null, targetTiles: null, plantTiles: null, forecast: null,
    active: null, inspect: null, mode: 'move', busy: false, hint: '',
    idleHint: null, lastInputAt: performance.now(), hoverPath: null,
    view: (() => { try { return localStorage.getItem('thornward-view') === 'top' ? 'top' : 'diorama'; } catch (e) { return 'diorama'; } })(),
    animPos: {}, flash: {}, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches } };
let floaters = [], particles = [], shake = 0, resultApplied = false;
const sleep = ms => new Promise(r => setTimeout(r, G.ui.reducedMotion ? Math.min(ms, 60) : ms));
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) {} }

// ---------- battle flow ----------
function beginBattle() {
  G.B = E.startBattle(G.save, G.mission, [...G.deployed]);
  setIntents(G.B);
  G.screen = 'battle'; resultApplied = false;
  G.ui.danger = false; G.ui.dangerSet = null;
  refreshDanger();
  advanceActivation();
}
function refreshDanger() { if (G.B) G.ui.dangerSet = E.dangerTiles(G.B); }

// ---------- idle hint ----------
// After ~12s without deliberate input on a player activation, offer a gentle
// suggestion: a pulsing ring on the recommended tile/target plus one line of
// advice in the panel. Any click or keypress dismisses it; the timer resets
// every activation. It never moves a unit by itself.
const IDLE_HINT_MS = 12000;
function noteInput() { G.ui.lastInputAt = performance.now(); G.ui.idleHint = null; }
function computeIdleHint() {
  const B = G.B, ui = G.ui, a = ui.active;
  if (!B || !a || a.side !== 'hero' || ui.busy || B.result) return null;
  const danger = ui.dangerSet || new Set();
  const spots = (!a.moved && !a.acted)
    ? [...E.reachable(B, a).tiles.keys()].map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; })
    : [{ x: a.x, y: a.y }];
  const foes = B.units.filter(u => u.alive && u.side === 'foe');
  if (!foes.length) return null;
  const home = { x: a.x, y: a.y };
  let best = null;
  for (const spot of spots) {
    a.x = spot.x; a.y = spot.y; // forecast reads attacker position; restored below
    for (const foe of foes) {
      const d = E.dist(a, foe);
      if (d < a.range[0] || d > a.range[1]) continue;
      const f = E.forecast(B, a, foe);
      const kill = f.dmg >= foe.hp + foe.shield;
      let score = f.dmg * f.hit / 100 + (kill ? 60 : 0)
        - (f.canCounter ? f.counterDmg * 0.55 : 0)
        - (danger.has(E.key(spot.x, spot.y)) ? 2.5 : 0)
        - (spot.x === home.x && spot.y === home.y ? 0 : 0.4);
      if (!best || score > best.score) best = { score, spot, foe, f, kill };
    }
  }
  a.x = home.x; a.y = home.y;
  if (best && !a.acted) {
    const moved = best.spot.x !== home.x || best.spot.y !== home.y;
    const skillReady = a.skill && a.cdLeft === 0 &&
      ['aoe', 'poison', 'stun', 'drain', 'knock'].includes(a.skill.type);
    const text = moved
      ? `Hint: move ${a.name} to the glowing tile, then strike ${best.foe.name} ` +
        `(${best.f.dmg} dmg, ${best.f.hit}%${best.kill ? ' — a kill' : ''})` +
        (skillReady ? `, or unleash ${a.skill.name}.` : '.')
      : `Hint: strike ${best.foe.name} now — ${best.f.dmg} damage at ${best.f.hit}%` +
        (best.kill ? ', enough to finish it.' : '.') +
        (skillReady ? ` ${a.skill.name} is ready too.` : '');
    return { x: best.spot.x, y: best.spot.y, tx: best.foe.x, ty: best.foe.y, text };
  }
  if (!a.moved && !a.acted) { // no strike in reach: close in, preferring safe ground
    let bestSpot = null;
    for (const spot of spots) {
      const nearest = Math.min(...foes.map(f => Math.abs(f.x - spot.x) + Math.abs(f.y - spot.y)));
      const score = -nearest * 3 - (danger.has(E.key(spot.x, spot.y)) ? 4 : 0)
        + (E.terrainAt(B, spot.x, spot.y).def || 0);
      if (!bestSpot || score > bestSpot.score) bestSpot = { score, spot, nearest };
    }
    if (bestSpot && (bestSpot.spot.x !== home.x || bestSpot.spot.y !== home.y)) {
      const foe = foes.reduce((m, f) =>
        Math.abs(f.x - home.x) + Math.abs(f.y - home.y) < Math.abs(m.x - home.x) + Math.abs(m.y - home.y) ? f : m);
      return { x: bestSpot.spot.x, y: bestSpot.spot.y, tx: foe.x, ty: foe.y,
        text: `Hint: no strike in reach — move ${a.name} to the glowing tile to close on ${foe.name}` +
          (danger.has(E.key(bestSpot.spot.x, bestSpot.spot.y)) ? ', but mind the danger there.' : ' from safe ground.') };
    }
  }
  if (!a.acted) { // plant a hedge toward the nearest foe
    const foe = foes.reduce((m, f) => E.dist(a, f) < E.dist(a, m) ? f : m);
    const tiles = [[1,0],[-1,0],[0,1],[0,-1]]
      .map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy }))
      .filter(p => E.inGrid(p.x, p.y) && !E.unitAt(B, p.x, p.y) && !E.hedgeAt(B, p.x, p.y) &&
        B.grid[p.y][p.x] !== 'river')
      .sort((p, q) => (Math.abs(p.x - foe.x) + Math.abs(p.y - foe.y)) -
        (Math.abs(q.x - foe.x) + Math.abs(q.y - foe.y)));
    if (tiles.length) return { x: tiles[0].x, y: tiles[0].y, tx: foe.x, ty: foe.y,
      text: `Hint: plant a thorn hedge on the glowing tile — it will grow between ${a.name} and ${foe.name}.` };
  }
  return { x: a.x, y: a.y, tx: null, ty: null,
    text: `Hint: nothing better on offer — Wait ends ${a.name}'s activation safely.` };
}
function updateIdleHint(now) {
  const ui = G.ui;
  if (G.screen !== 'battle' || !G.B || G.B.result || ui.busy ||
      !ui.active || ui.active.side !== 'hero') { ui.idleHint = null; return; }
  if (!ui.idleHint && now - ui.lastInputAt > IDLE_HINT_MS) ui.idleHint = computeIdleHint();
}
function setMode(mode) {
  const ui = G.ui, B = G.B, a = ui.active;
  ui.mode = mode; ui.moveTiles = null; ui.targetTiles = null; ui.plantTiles = null; ui.forecast = null;
  ui.hoverPath = null; ui.reach = null;
  if (!a || a.side !== 'hero' || ui.busy) return;
  if (mode === 'move' && !a.moved && !a.acted) { ui.reach = E.reachable(B, a); ui.moveTiles = ui.reach.tiles; }
  if (mode === 'attack') ui.targetTiles = E.attackTargets(B, a).map(u => ({ x: u.x, y: u.y }));
  if (mode === 'plant') ui.plantTiles = [[1,0],[-1,0],[0,1],[0,-1]]
    .map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy }))
    .filter(p => E.inGrid(p.x, p.y) && !E.unitAt(B, p.x, p.y) && !E.hedgeAt(B, p.x, p.y) &&
      B.grid[p.y][p.x] !== 'river');
  if (mode === 'skill' && a.skill) {
    const s = a.skill;
    if (s.type === 'aoe') ui.targetTiles = E.tilesInRange(a, [1, s.range]);
    else if (s.type === 'heal') ui.targetTiles = B.units
      .filter(u => u.alive && u.side === 'hero' && E.dist(a, u) <= s.range).map(u => ({ x: u.x, y: u.y }));
    else if (['poison','stun','drain','knock'].includes(s.type))
      ui.targetTiles = B.units.filter(u => u.alive && u.side === 'foe' &&
        E.dist(a, u) >= 1 && E.dist(a, u) <= s.range).map(u => ({ x: u.x, y: u.y }));
  }
  ui.hint = { move: 'Click a green tile to move, or choose an action →',
    attack: 'Hover a foe for the forecast, click to strike · Esc cancels',
    plant: 'Choose a tile beside you: the seedling grows each round',
    skill: 'Choose a target for ' + (a.skill ? a.skill.name : 'the skill') + ' · Esc cancels',
    item: 'Choose a supply to use', 'item-target': 'Choose a foe to throw at · Esc cancels',
    done: 'Activation spent — Wait to end the turn' }[mode] || '';
}
async function animatePath(unit, path) {
  for (const step of path) {
    unit.face = { dx: Math.sign(step.x - unit.x), dy: Math.sign(step.y - unit.y) };
    const from = viewCenter(unit.x, unit.y, G.ui.view), to = viewCenter(step.x, step.y, G.ui.view);
    const t0 = performance.now(), dur = G.ui.reducedMotion ? 30 : 150;
    sfx.step();
    await new Promise(res => { const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      G.ui.animPos[unit.uid] = { cx: from.cx + (to.cx - from.cx) * k,
        cy: from.cy + (to.cy - from.cy) * k - Math.sin(k * Math.PI) * 7 };
      if (k < 1) requestAnimationFrame(tick); else res(); };
      requestAnimationFrame(tick); });
    unit.x = step.x; unit.y = step.y;
  }
  delete G.ui.animPos[unit.uid];
}
function drainEvents() {
  const B = G.B; if (!B) return;
  for (const ev of B.events.splice(0)) {
    const { cx, cy } = viewCenter(ev.x, ev.y, G.ui.view);
    if (ev.type === 'damage') { floaters.push({ x: cx, y: cy - 30, text: '-' + ev.amount + (ev.label ? ' ' + ev.label : ''),
        color: ev.label === 'CRIT' ? '#ffd24a' : '#ff8a7a', t0: performance.now() });
      if (ev.unit) {} sfx.hit(); shake = Math.max(shake, ev.label === 'CRIT' ? 7 : 3); }
    if (ev.type === 'heal') { floaters.push({ x: cx, y: cy - 30, text: '+' + ev.amount,
        color: '#8ed45f', t0: performance.now() }); sfx.heal(); burst(cx, cy, '#8ed45f', 10); }
    if (ev.type === 'miss') { floaters.push({ x: cx, y: cy - 30, text: 'MISS',
        color: '#cfe0f2', t0: performance.now() }); sfx.miss(); }
    if (ev.type === 'death') { sfx.death(); burst(cx, cy, '#e8dcc0', 22); }
    if (ev.type === 'plant') { sfx.plant(); burst(cx, cy, '#7ac74f', 12); }
    if (ev.type === 'grow') { burst(cx, cy, '#a8e88a', 8); }
    if (ev.type === 'burst') { burst(cx, cy, '#f0a04a', 26); shake = Math.max(shake, 5); sfx.skill(); }
    if (ev.type === 'skill') floaters.push({ x: cx, y: cy - 44, text: ev.name,
      color: '#d8b8f2', t0: performance.now() });
    if (ev.type === 'shield') floaters.push({ x: cx, y: cy - 30, text: '◆ +' + ev.amount,
      color: '#a8dcff', t0: performance.now() });
  }
}
function burst(x, y, color, n) {
  if (G.ui.reducedMotion) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 130;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      color, t0: performance.now(), life: 550 + Math.random() * 450 }); }
}
async function finishActivation(unit) {
  if (!G.B) return; // retreated mid-activation
  E.endActivation(G.B, unit);
  drainEvents(); refreshDanger(); setIntents(G.B);
  if (await checkEnd()) return;
  G.B.qi++;
  advanceActivation();
}
async function checkEnd() {
  const res = E.checkBattleEnd(G.B);
  if (!res) return false;
  G.ui.busy = true; setMode('done');
  await sleep(650);
  if (!resultApplied) { resultApplied = true;
    G.resultNotes = E.applyRewards(G.save, G.B); persist();
    if (res === 'victory') { sfx.victory(); sfx.coin(); } else sfx.defeat();
    if (G.resultNotes.some(n => n.includes('level'))) sfx.levelup();
  }
  G.ui.busy = false;
  return true;
}
async function advanceActivation() {
  const B = G.B, ui = G.ui;
  if (await checkEnd()) return;
  while (B.qi < B.queue.length && !B.queue[B.qi].alive) B.qi++;
  if (B.qi >= B.queue.length) { // round ends: hedges grow, seize counter, new queue
    if (B.mission.objective === 'seize' &&
        B.units.some(u => u.alive && u.side === 'hero' && u.x === 6 && u.y === 4)) B.seizeRounds++;
    B.round++;
    E.startRound(B); drainEvents();
    if (await checkEnd()) return;
    E.buildQueue(B);
    return advanceActivation();
  }
  const unit = B.queue[B.qi];
  ui.active = unit; ui.inspect = unit; ui.activeUid = unit.uid;
  ui.cursor = { x: unit.x, y: unit.y };
  if (unit.stun > 0) {
    unit.stun = 0;
    E.logLine(B, unit.name + ' is rooted and loses the activation.');
    floaters.push({ ...viewCenter(unit.x, unit.y, G.ui.view), y: viewCenter(unit.x, unit.y, G.ui.view).cy - 34,
      text: 'ROOTED', color: '#a8dcff', t0: performance.now() });
    await sleep(600);
    return finishActivation(unit);
  }
  if (unit.side === 'hero') { ui.busy = false; setMode('move'); sfx.select(); noteInput(); }
  else { ui.busy = true; setMode('done'); await runEnemy(unit); }
}
async function runEnemy(unit) {
  const B = G.B;
  await sleep(420);
  const plan = planActivation(B, unit);
  if (plan.path.length) { await animatePath(unit, plan.path); unit.moved = true; }
  const act = plan.action;
  if (act.kind === 'attack' && act.target.alive) { sfx.swing(); await sleep(160);
    E.performAttack(B, unit, act.target); }
  else if (act.kind === 'aoe' && act.target.alive) {
    E.logLine(B, unit.name + ' unleashes a cinder burst!');
    for (const h of B.units.filter(u => u.alive && u.side === 'hero' &&
        Math.abs(u.x - act.target.x) <= 1 && Math.abs(u.y - act.target.y) <= 1))
      E.dealDamage(B, h, 7, unit, '');
    B.events.push({ type: 'burst', x: act.target.x, y: act.target.y });
  }
  else if (act.kind === 'heal' && act.target.alive) { E.healUnit(B, act.target, 12);
    E.logLine(B, unit.name + ' mends ' + act.target.name + '.'); }
  else if (act.kind === 'chop') { sfx.chop(); E.chopHedge(B, unit, act.hedge); }
  else if (act.kind === 'summon') {
    const spot = freeTileNear(B, unit);
    if (spot) { const f = foeById('wolf');
      B.units.push({ uid: 10000 + B.units.length, side: 'foe', foe: 'wolf', name: 'Summoned Wolf',
        title: 'Tier 1 foe', x: spot.x, y: spot.y, hp: f.hp, maxHp: f.hp, atk: f.atk, def: f.def,
        spd: f.spd, move: f.move, range: f.range, skill: null, foeSkill: 'none', arch: 'wolf',
        tier: 1, boss: false, level: B.mission.id, cdLeft: 0, shield: 0, poison: 0, burn: 0,
        stun: 0, buffAtk: 0, buffRounds: 0, moved: true, acted: true, alive: true, intent: '⚔' });
      E.logLine(B, unit.name + ' howls — a wolf joins the hunt!');
    }
  }
  drainEvents();
  await sleep(380);
  G.ui.busy = false;
  finishActivation(unit);
}

// ---------- player actions ----------
async function playerMoveTo(x, y) {
  const a = G.ui.active, reach = E.reachable(G.B, a);
  const path = E.pathTo(reach, a, x, y);
  G.ui.busy = true; setMode('done');
  await animatePath(a, path);
  a.moved = true; G.ui.busy = false;
  noteInput(); // fresh decision point: restart the idle timer
  refreshDanger();
  if (await checkEnd()) return;
  setMode('attack'); // flow straight into choosing a strike; Esc returns to menu
  G.ui.hint = 'Moved. Attack, plant, use a skill — or Wait.';
  if (!E.attackTargets(G.B, a).length) setMode('done');
}
async function playerAct(fn) {
  G.ui.busy = true; setMode('done');
  fn(); drainEvents(); refreshDanger(); setIntents(G.B);
  await sleep(420);
  G.ui.busy = false;
  finishActivation(G.ui.active);
}
function skillNeedsTarget(s) {
  return ['aoe','heal','poison','stun','drain','knock'].includes(s.type);
}

function toggleView() {
  G.ui.view = G.ui.view === 'top' ? 'diorama' : 'top';
  G.ui.animPos = {}; // projection changed; drop in-flight pixel positions
  try { localStorage.setItem('thornward-view', G.ui.view); } catch (e) {}
  G.ui.hint = G.ui.view === 'top' ? 'Top-down view · V or the View button returns to the diorama'
    : 'Diorama view · V or the View button switches to top-down';
}
// ---------- input ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function tileAt(p) { return tileAtView(p, G.ui.view); } // hit-test follows the active view
canvas.addEventListener('pointermove', ev => {
  const p = canvasPos(ev);
  const hit = [...G.ui.hits].reverse().find(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  G.ui.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
  if (G.screen === 'battle' && G.B) {
    const t = tileAt(p);
    if (t) { G.ui.cursor = t; updateHoverForecast(t); }
  }
});
function updateHoverForecast(t) {
  const ui = G.ui, B = G.B, a = ui.active;
  const u = E.unitAt(B, t.x, t.y);
  if (u && (!a || u !== a)) ui.inspect = u;
  if (a && a.side === 'hero' && ui.mode === 'attack' && u && u.side === 'foe' &&
      E.dist(a, u) >= a.range[0] && E.dist(a, u) <= a.range[1]) {
    ui.forecast = { atk: a, def: u, f: E.forecast(B, a, u) };
    a.face = { dx: Math.sign(u.x - a.x), dy: Math.sign(u.y - a.y) };
  } else if (ui.mode === 'attack') ui.forecast = null;
  // movement path arrow follows the hovered destination tile
  ui.hoverPath = (a && a.side === 'hero' && ui.mode === 'move' && ui.reach &&
    ui.moveTiles && ui.moveTiles.has(E.key(t.x, t.y)) && !(t.x === a.x && t.y === a.y))
    ? E.pathTo(ui.reach, a, t.x, t.y) : null;
}
canvas.addEventListener('pointerdown', ev => {
  noteInput();
  initAudio(G.save.muted);
  const p = canvasPos(ev);
  const hit = [...G.ui.hits].reverse().find(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if (hit) { handleHit(hit); return; }
  if (G.screen === 'battle' && G.B && !G.B.result) {
    const t = tileAt(p);
    if (t) handleTile(t);
  }
});
function handleTile(t) {
  const ui = G.ui, B = G.B, a = ui.active;
  if (ui.busy || !a || a.side !== 'hero') {
    const u = E.unitAt(B, t.x, t.y); if (u) ui.inspect = u; return;
  }
  const u = E.unitAt(B, t.x, t.y);
  if (ui.mode === 'move' && ui.moveTiles && ui.moveTiles.has(E.key(t.x, t.y)) && !(t.x === a.x && t.y === a.y))
    return playerMoveTo(t.x, t.y);
  if (ui.mode === 'attack' && u && u.side === 'foe' &&
      E.dist(a, u) >= a.range[0] && E.dist(a, u) <= a.range[1]) {
    sfx.swing();
    return playerAct(() => E.performAttack(B, a, u));
  }
  if (ui.mode === 'plant' && ui.plantTiles.some(p => p.x === t.x && p.y === t.y))
    return playerAct(() => E.plantHedge(B, a, t.x, t.y));
  if (ui.mode === 'skill' && ui.targetTiles && ui.targetTiles.some(p => p.x === t.x && p.y === t.y))
    return playerAct(() => E.performSkill(B, a, u || t));
  if (ui.mode === 'item-target' && u && u.side === 'foe')
    return playerAct(() => E.useConsumable(B, G.save, a, ui.pendingItem, u));
  if (u) ui.inspect = u;
  else if (ui.mode !== 'move') setMode(a.moved || a.acted ? 'done' : 'move');
}
function handleHit(hit) {
  const id = hit.id, ui = G.ui;
  sfx.click();
  if (id === 'mute') { G.save.muted = !G.save.muted; setMuted(G.save.muted); persist(); return; }
  if (id === 'to-campaign') { G.screen = 'campaign'; return; }
  if (id === 'toggle-permadeath') { G.save.permadeath = !G.save.permadeath; persist(); return; }
  if (id.startsWith('mission-')) { G.mission = missionById(hit.data); G.screen = 'intro'; return; }
  if (id === 'back-campaign') { G.screen = 'campaign'; return; }
  if (id === 'to-deploy') {
    G.screen = 'deploy'; G.shopPage = 0;
    if (!G.deployed.size) for (const c of CLASSES.slice(0, G.mission.deploy))
      if (!G.save.heroes[c.id].dead) G.deployed.add(c.id);
    while (G.deployed.size > G.mission.deploy) G.deployed.delete([...G.deployed].pop());
    G.selectedHero = [...G.deployed][0] || CLASSES[0].id;
    return;
  }
  if (id === 'back-intro') { G.screen = 'intro'; return; }
  if (id.startsWith('hero-')) {
    const cid = hit.data; G.selectedHero = cid;
    if (G.deployed.has(cid)) G.deployed.delete(cid);
    else if (G.deployed.size < G.mission.deploy) G.deployed.add(cid);
    return;
  }
  if (id.startsWith('tab-')) { G.shopTab = id.slice(4); G.shopPage = 0; return; }
  if (id === 'shop-prev') { G.shopPage = Math.max(0, G.shopPage - 1); return; }
  if (id === 'shop-next') { G.shopPage++; return; }
  if (id.startsWith('buy-')) {
    const item = itemById(hit.data);
    if (!item || G.save.gold < item.price) return;
    G.save.gold -= item.price; sfx.coin();
    if (item.kind === 'use') G.save.inventory[item.id] = (G.save.inventory[item.id] || 0) + 1;
    else if (G.selectedHero) G.save.heroes[G.selectedHero][item.kind === 'weapon' ? 'weapon' : 'armour'] = item.id;
    persist(); return;
  }
  if (id === 'start-battle') { if (G.deployed.size) beginBattle(); return; }
  if (id === 'danger') { ui.danger = !ui.danger; refreshDanger(); return; }
  if (id === 'view-toggle') { toggleView(); return; }
  if (id === 'retreat') { G.B = null; G.screen = 'campaign'; return; }
  if (id === 'result-continue') { G.B = null; G.screen = 'campaign'; return; }
  // battle action menu
  const a = ui.active;
  if (!a || a.side !== 'hero' || ui.busy) return;
  if (id === 'act-attack') setMode('attack');
  else if (id === 'act-plant') setMode('plant');
  else if (id === 'act-skill') {
    if (skillNeedsTarget(a.skill)) setMode('skill');
    else playerAct(() => E.performSkill(G.B, a, null));
  }
  else if (id === 'act-item') setMode('item');
  else if (id.startsWith('use-')) {
    const item = itemById(hit.data);
    if (item.use === 'bomb') { ui.pendingItem = item.id; setMode('item-target'); }
    else if (item.use === 'revive') {
      const fallen = G.B.units.find(u => u.side === 'hero' && !u.alive);
      if (fallen) playerAct(() => { E.useConsumable(G.B, G.save, a, item.id, fallen); persist(); });
      else ui.hint = 'No fallen warden to revive.';
    } else playerAct(() => { E.useConsumable(G.B, G.save, a, item.id, null); persist(); });
  }
  else if (id === 'act-wait') { ui.busy = true; finishActivation(a).then(() => { ui.busy = false; }); }
}
document.addEventListener('keydown', ev => {
  noteInput();
  initAudio(G.save.muted);
  const ui = G.ui;
  if (G.screen !== 'battle' || !G.B) {
    if (ev.key === 'Enter' && G.screen === 'title') G.screen = 'campaign';
    else if (G.screen === 'campaign') {
      // keyboard walk along the campaign road: arrows/Tab pick a stand, Enter opens it
      const open = MISSIONS.filter(m => m.id <= G.save.unlocked);
      let i = open.findIndex(m => m.id === ui.campaignFocus);
      if (i < 0) i = open.length - 1;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown' || ev.key === 'Tab') {
        ev.preventDefault(); ui.campaignFocus = open[(i + 1) % open.length].id;
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
        ev.preventDefault(); ui.campaignFocus = open[(i + open.length - 1) % open.length].id;
      } else if (ev.key === 'Enter' || ev.key === 'z' || ev.key === 'Z') {
        ev.preventDefault();
        handleHit({ id: 'mission-' + open[i].id, data: open[i].id });
      }
    }
    return;
  }
  const cur = ui.cursor || { x: 0, y: 0 };
  const moves = { ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0],
    ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1] };
  if (ev.key === 'd' && ev.shiftKey) { /* fallthrough to danger below */ }
  if (moves[ev.key] && !(ev.key === 'd' && ev.shiftKey)) {
    ev.preventDefault();
    ui.cursor = { x: Math.max(0, Math.min(E.COLS - 1, cur.x + moves[ev.key][0])),
      y: Math.max(0, Math.min(E.ROWS - 1, cur.y + moves[ev.key][1])) };
    updateHoverForecast(ui.cursor);
  }
  else if (ev.key === 'Enter' || ev.key === 'z' || ev.key === 'Z') { ev.preventDefault(); handleTile(ui.cursor); }
  else if (ev.key === 'Escape' || ev.key === 'x' || ev.key === 'X')
    setMode(ui.active && (ui.active.moved || ui.active.acted) ? 'done' : 'move');
  else if (ev.key === 'Tab') { ev.preventDefault();
    const heroes = G.B.units.filter(u => u.alive && u.side === 'hero');
    const i = heroes.indexOf(ui.inspect);
    ui.inspect = heroes[(i + 1) % heroes.length];
    ui.cursor = { x: ui.inspect.x, y: ui.inspect.y };
  }
  else if (ev.key === 'D') { ui.danger = !ui.danger; refreshDanger(); }
  else if (ev.key === 'v' || ev.key === 'V') toggleView();
  else if (ev.key === 'e' || ev.key === 'E') {
    const a = ui.active;
    if (a && a.side === 'hero' && !ui.busy) { ui.busy = true;
      finishActivation(a).then(() => { ui.busy = false; }); }
  }
});

// ---------- render loop ----------
function frame(now) {
  const t = now / 1000;
  updateIdleHint(now);
  G.ui.hits = [];
  ctx.save();
  if (shake > 0.2) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake *= 0.82; } else shake = 0;
  ctx.drawImage(paperTexture(), 0, 0);
  drawTopBar(ctx, G, t);
  if (G.screen === 'title') drawTitle(ctx, G, t);
  else if (G.screen === 'campaign') drawCampaign(ctx, G, t);
  else if (G.screen === 'intro') drawIntro(ctx, G, t);
  else if (G.screen === 'deploy') drawDeploy(ctx, G, t);
  else if (G.screen === 'battle' && G.B) {
    if (G.ui.view === 'top') drawBattleBoardTop(ctx, G.B, G.ui, t);
    else drawBattleBoard(ctx, G.B, G.ui, t);
    drawBattlePanel(ctx, G, t);
  }
  drawBottomBar(ctx, G);
  // floaters + particles above everything
  floaters = floaters.filter(f => now - f.t0 < 1150);
  for (const f of floaters) {
    const k = (now - f.t0) / 1150;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    ctx.font = '700 21px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * 42); ctx.restore();
  }
  particles = particles.filter(p => now - p.t0 < p.life);
  for (const p of particles) {
    const dt = (now - p.t0) / 1000;
    ctx.save(); ctx.globalAlpha = 1 - (now - p.t0) / p.life; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x + p.vx * dt, p.y + p.vy * dt + 130 * dt * dt, 3.2, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }
  if (G.screen === 'battle' && G.B && G.B.result && resultApplied) drawResult(ctx, G, t);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks: lets automated checks drive real screens and battles.
window.THORNWARD = { G, beginBattle, handleHit, handleTile, setMode,
  goto(screen, missionId) { if (missionId) G.mission = missionById(missionId); G.screen = screen; },
  counts: () => ({ classes: CLASSES.length, missions: MISSIONS.length,
    items: ITEMS.length, foes: FOES.length, terrains: Object.keys(TERRAINS).length }) };
