// Battle engine: map generation, initiative queue, movement, combat forecast,
// thornward hedges (seedling -> thorn -> bloom), skills, items, win/lose.
import { CLASSES, classById } from './data-classes.js';
import { foeById } from './data-foes.js';
import { itemById } from './data-items.js';
import { TERRAINS, OBJECTIVE_TEXT } from './data-missions.js';

export const COLS = 12, ROWS = 9;
export const key = (x, y) => x + ',' + y;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
let uidSeq = 1;
export function mulberry(seed) { let t = seed >>> 0; return () => {
  t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

export function newSave() {
  const heroes = {};
  for (const c of CLASSES) heroes[c.id] = { level: 1, xp: 0, weapon: null, armour: null, dead: false };
  return { gold: 420, unlocked: 1, cleared: {}, heroes,
    inventory: { potion: 3, antidote: 1, 'ember-bomb': 1 }, permadeath: false, muted: false };
}

const BIOME_TERRAIN = {
  meadow: ['plain','plain','plain','forest','moss','hill','forest','plain'],
  river:  ['plain','forest','moss','plain','hill','forest','plain','ruin'],
  forest: ['forest','forest','plain','moss','forest','bog','plain','forest'],
  ruin:   ['plain','ruin','ruin','plain','moss','hill','forest','ruin'],
  bog:    ['bog','moss','plain','bog','forest','moss','bog','plain'],
  ember:  ['ember','plain','ember','ruin','hill','ember','plain','forest'],
  sand:   ['sand','sand','plain','hill','sand','ruin','sand','plain'],
  ice:    ['ice','ice','plain','forest','ice','moss','ice','hill'],
};

export function generateMap(mission) {
  const rnd = mulberry(mission.seed);
  const pool = BIOME_TERRAIN[mission.biome] || BIOME_TERRAIN.meadow;
  const grid = [];
  for (let y = 0; y < ROWS; y++) { grid.push([]);
    for (let x = 0; x < COLS; x++) grid[y].push(pool[Math.floor(rnd() * pool.length)]); }
  if (mission.biome === 'river') { // a river with one bridge
    const rx = 5 + Math.floor(rnd() * 2), by = 2 + Math.floor(rnd() * 5);
    for (let y = 0; y < ROWS; y++) grid[y][rx] = y === by ? 'bridge' : 'river';
    grid[by][rx - 1] = 'bridge'; grid[by][rx + 1] = 'bridge';
  }
  // deploy columns and foe columns stay walkable; altar/gate objectives placed
  for (let y = 0; y < ROWS; y++) { grid[y][0] = 'moss'; grid[y][1] = 'plain';
    grid[y][COLS - 1] = 'plain'; grid[y][COLS - 2] = 'plain'; }
  grid[4][1] = 'altar';
  if (mission.objective === 'seize') grid[4][6] = 'altar';
  if (mission.objective === 'escape') { grid[4][COLS - 1] = 'altar'; grid[3][COLS - 1] = 'altar'; grid[5][COLS - 1] = 'altar'; }
  return grid;
}

function heroUnit(save, classId, x, y) {
  const c = classById(classId), h = save.heroes[classId];
  const w = h.weapon ? itemById(h.weapon) : null, a = h.armour ? itemById(h.armour) : null;
  const promo = h.level >= 5 ? 1 : 0;
  const maxHp = c.hp + (h.level - 1) * 3 + promo * 6 + (a ? a.hp : 0);
  return { uid: uidSeq++, side: 'hero', cls: c.id, name: c.hero, title: c.name, x, y,
    hp: maxHp, maxHp, atk: c.atk + Math.floor((h.level - 1) * 0.8) + promo * 2 + (w ? w.atk : 0),
    def: c.def + promo + (a ? a.def : 0), spd: c.spd + promo, move: c.move + promo,
    range: c.range, skill: c.skill, gear: c.gear, cloak: c.cloak, trim: c.trim, skin: c.skin,
    level: h.level, promoted: !!promo, cdLeft: 0, shield: 0, poison: 0, burn: 0, stun: 0,
    buffAtk: 0, buffRounds: 0, moved: false, acted: false, alive: true, intent: '' };
}
function foeUnit(foeId, x, y, mission, isBoss) {
  const f = foeById(foeId);
  const scale = 1 + (mission.id - 1) * 0.045;
  const maxHp = Math.round(f.hp * scale * (isBoss ? 1.25 : 1));
  return { uid: uidSeq++, side: 'foe', foe: f.id, name: f.name, title: 'Tier ' + f.tier + ' foe',
    x, y, hp: maxHp, maxHp, atk: Math.round(f.atk * scale), def: f.def, spd: f.spd,
    move: f.move, range: f.range, skill: null, foeSkill: f.skill, arch: f.arch, tier: f.tier,
    boss: !!isBoss, level: mission.id, cdLeft: 0, shield: 0, poison: 0, burn: 0, stun: 0,
    buffAtk: 0, buffRounds: 0, moved: false, acted: false, alive: true, intent: '' };
}

export function startBattle(save, mission, deployedIds) {
  const grid = generateMap(mission);
  const units = [], hedges = new Map();
  const spots = [[1,2],[1,4],[1,6],[0,3],[0,5],[1,1],[1,7],[0,4]];
  deployedIds.forEach((id, i) => units.push(heroUnit(save, id, spots[i][0], spots[i][1])));
  const fspots = [[10,2],[10,4],[10,6],[11,3],[11,5],[10,1],[10,7],[11,4],[9,4],[9,2]];
  const bossIdx = mission.objective === 'boss'
    ? mission.foes.reduce((bi, f, i) => foeById(f).tier > foeById(mission.foes[bi]).tier ? i : bi, 0) : -1;
  mission.foes.forEach((fid, i) => {
    const s = fspots[i % fspots.length];
    units.push(foeUnit(fid, s[0], s[1], mission, i === bossIdx));
  });
  // a few wild hedges already growing mid-field: the signature terrain, visible at once
  const rnd = mulberry(mission.seed + 7);
  for (let i = 0; i < 5; i++) {
    const x = 3 + Math.floor(rnd() * 6), y = Math.floor(rnd() * ROWS);
    if (!units.some(u => u.x === x && u.y === y) && grid[y][x] !== 'river')
      hedges.set(key(x, y), { x, y, stage: i % 3, hp: 12, wild: true });
  }
  const B = { mission, grid, units, hedges, round: 1, queue: [], qi: 0, events: [],
    log: [mission.title + ' — ' + OBJECTIVE_TEXT[mission.objective] + '.'],
    result: null, seizeRounds: 0, goldEarned: 0, xpEarned: {} };
  buildQueue(B);
  return B;
}

export function buildQueue(B) {
  B.queue = B.units.filter(u => u.alive)
    .sort((a, b) => (b.spd + Math.random() * 2) - (a.spd + Math.random() * 2));
  B.qi = 0;
  for (const u of B.units) { u.moved = false; u.acted = false; }
}
export const activeUnit = B => B.queue[B.qi] || null;
export const unitAt = (B, x, y) => B.units.find(u => u.alive && u.x === x && u.y === y);
export const hedgeAt = (B, x, y) => B.hedges.get(key(x, y));
export const terrainAt = (B, x, y) => TERRAINS[B.grid[y][x]];

export function passable(B, x, y, self) {
  if (!inGrid(x, y)) return false;
  const h = hedgeAt(B, x, y);
  if (h && h.stage >= 1) return false; // thorn and bloom hedges are living walls
  const u = unitAt(B, x, y);
  return !u || u === self;
}
// Dijkstra movement range honouring terrain cost and hedge walls.
export function reachable(B, unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]), prev = new Map();
  const open = [[0, unit.x, unit.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = open.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!passable(B, nx, ny, unit)) continue;
      const nc = cost + terrainAt(B, nx, ny).cost + (hedgeAt(B, nx, ny) ? 1 : 0);
      if (nc <= unit.move && nc < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y)); open.push([nc, nx, ny]);
      }
    }
  }
  return { tiles: best, prev };
}
export function pathTo(reach, unit, x, y) {
  const path = []; let k = key(x, y);
  while (k && k !== key(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number); path.unshift({ x: px, y: py });
    k = reach.prev.get(k);
  }
  return path;
}
export function tilesInRange(unit, range) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= range[0] && d <= range[1]) out.push({ x, y });
  }
  return out;
}
export function attackTargets(B, unit) {
  return B.units.filter(u => u.alive && u.side !== unit.side &&
    dist(unit, u) >= unit.range[0] && dist(unit, u) <= unit.range[1]);
}
// Danger zone: every tile any foe could strike next activation (move + range, approx).
export function dangerTiles(B) {
  const set = new Set();
  for (const f of B.units.filter(u => u.alive && u.side === 'foe')) {
    const reach = reachable(B, f).tiles;
    for (const k of reach.keys()) {
      const [x, y] = k.split(',').map(Number);
      for (let dy = -f.range[1]; dy <= f.range[1]; dy++)
        for (let dx = -f.range[1]; dx <= f.range[1]; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d >= f.range[0] && d <= f.range[1] && inGrid(x + dx, y + dy)) set.add(key(x + dx, y + dy));
        }
    }
  }
  return set;
}

export function effectiveAtk(B, u) {
  return u.atk + u.buffAtk + (terrainAt(B, u.x, u.y).atk || 0);
}
export function forecast(B, atk, def) {
  const t = terrainAt(B, def.x, def.y);
  const raw = effectiveAtk(B, atk) - def.def - t.def;
  const dmg = Math.max(1, raw);
  const hit = Math.max(35, Math.min(100, 88 + (atk.spd - def.spd) * 3 - t.avoid));
  const crit = Math.max(0, Math.min(40, 6 + (atk.spd - def.spd) * 2));
  const canCounter = def.alive && dist(atk, def) >= def.range[0] && dist(atk, def) <= def.range[1];
  const counterDmg = canCounter ? Math.max(1, effectiveAtk(B, def) - atk.def - terrainAt(B, atk.x, atk.y).def) : 0;
  const thorn = [...B.hedges.values()].some(h => h.stage >= 1 &&
    Math.abs(h.x - def.x) + Math.abs(h.y - def.y) === 1);
  return { dmg, hit, crit, counterDmg, canCounter,
    defHpAfter: Math.max(0, def.hp - Math.max(0, dmg - def.shield)),
    atkHpAfter: Math.max(0, atk.hp - Math.max(0, counterDmg - atk.shield)),
    thornReflect: thorn && dist(atk, def) === 1 ? 3 : 0, terrain: t.name };
}

function pushEvent(B, ev) { B.events.push(ev); }
export function logLine(B, s) { B.log.push(s); if (B.log.length > 40) B.log.shift(); }

export function dealDamage(B, target, amount, source, label) {
  let left = amount;
  if (target.shield > 0) { const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed; left -= absorbed; }
  target.hp -= left;
  pushEvent(B, { type: 'damage', x: target.x, y: target.y, amount: left, label: label || '' });
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    pushEvent(B, { type: 'death', x: target.x, y: target.y, unit: target });
    logLine(B, target.name + ' falls!');
    if (target.side === 'foe') {
      B.goldEarned += 12 + target.tier * 8;
      if (source && source.side === 'hero')
        B.xpEarned[source.cls] = (B.xpEarned[source.cls] || 0) + 34 + target.tier * 10;
    }
  }
  return left;
}
export function healUnit(B, target, amount) {
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  if (target.hp > before) pushEvent(B, { type: 'heal', x: target.x, y: target.y, amount: target.hp - before });
}

export function performAttack(B, atk, def) {
  const f = forecast(B, atk, def);
  if (Math.random() * 100 > f.hit) {
    pushEvent(B, { type: 'miss', x: def.x, y: def.y });
    logLine(B, atk.name + ' strikes at ' + def.name + ' — missed (' + f.hit + '% on ' + f.terrain + ').');
  } else {
    const crit = Math.random() * 100 < f.crit;
    const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    dealDamage(B, def, dmg, atk, crit ? 'CRIT' : '');
    logLine(B, atk.name + ' hits ' + def.name + ' for ' + dmg + (crit ? ' (critical!)' : '') + '.');
    if (atk.foeSkill === 'poison') def.poison = Math.max(def.poison, 3);
    if (atk.foeSkill === 'burn') def.burn = Math.max(def.burn, 2);
    if (atk.foeSkill === 'drain') healUnit(B, atk, Math.ceil(dmg / 2));
    if (f.thornReflect && atk.alive) {
      dealDamage(B, atk, f.thornReflect, def, 'THORN');
      logLine(B, 'The thorn hedge beside ' + def.name + ' bites back for ' + f.thornReflect + '.');
    }
  }
  if (def.alive && f.canCounter && atk.alive) {
    const cf = forecast(B, def, atk);
    if (Math.random() * 100 <= cf.hit) {
      dealDamage(B, atk, cf.dmg, def, '');
      logLine(B, def.name + ' counters for ' + cf.dmg + '.');
    } else pushEvent(B, { type: 'miss', x: atk.x, y: atk.y });
  }
  atk.acted = true;
}

export function plantHedge(B, unit, x, y) {
  B.hedges.set(key(x, y), { x, y, stage: 0, hp: 12, wild: false });
  pushEvent(B, { type: 'plant', x, y });
  logLine(B, unit.name + ' plants a thorn seedling. It will grow each round.');
  unit.acted = true;
}
export function chopHedge(B, unit, hedge) {
  const dmg = Math.max(2, effectiveAtk(B, unit));
  hedge.hp -= dmg;
  pushEvent(B, { type: 'damage', x: hedge.x, y: hedge.y, amount: dmg, label: 'CHOP' });
  if (hedge.hp <= 0) { B.hedges.delete(key(hedge.x, hedge.y));
    logLine(B, unit.name + ' hacks the hedge down!'); }
  else logLine(B, unit.name + ' chops the hedge (' + hedge.hp + ' HP left).');
  unit.acted = true;
}

// Skill execution. target may be a unit, a tile {x,y}, or null for self/area skills.
export function performSkill(B, unit, target) {
  const s = unit.skill;
  if (!s || unit.cdLeft > 0) return false;
  unit.cdLeft = s.cd; unit.acted = true;
  logLine(B, unit.name + ' uses ' + s.name + '!');
  pushEvent(B, { type: 'skill', x: unit.x, y: unit.y, name: s.name });
  const foesNear = (cx, cy, r) => B.units.filter(u => u.alive && u.side !== unit.side &&
    Math.abs(u.x - cx) + Math.abs(u.y - cy) <= r);
  const alliesNear = (cx, cy, r) => B.units.filter(u => u.alive && u.side === unit.side &&
    Math.abs(u.x - cx) + Math.abs(u.y - cy) <= r);
  switch (s.type) {
    case 'aoe': {
      const cx = target ? target.x : unit.x, cy = target ? target.y : unit.y;
      pushEvent(B, { type: 'burst', x: cx, y: cy });
      for (const f of B.units.filter(u => u.alive && u.side !== unit.side &&
          Math.abs(u.x - cx) <= 1 && Math.abs(u.y - cy) <= 1)) {
        dealDamage(B, f, s.power, unit, '');
        if (unit.cls === 'pyro' || unit.cls === 'alchemist') f.burn = Math.max(f.burn, 2);
      } break; }
    case 'heal': healUnit(B, target, s.power); break;
    case 'mend-all': for (const a of alliesNear(unit.x, unit.y, 2)) healUnit(B, a, s.power); break;
    case 'shield': unit.shield += s.power;
      pushEvent(B, { type: 'shield', x: unit.x, y: unit.y, amount: s.power }); break;
    case 'poison': dealDamage(B, target, s.power, unit, ''); if (target.alive) target.poison = 3; break;
    case 'stun': dealDamage(B, target, s.power, unit, ''); if (target.alive) target.stun = 1; break;
    case 'drain': { const d = dealDamage(B, target, s.power, unit, '');
      healUnit(B, unit, Math.ceil(d / 2)); break; }
    case 'knock': { dealDamage(B, target, s.power, unit, '');
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      for (let i = 0; i < 2 && target.alive; i++) {
        const nx = target.x + dx, ny = target.y + dy;
        if (passable(B, nx, ny, target)) { target.x = nx; target.y = ny; }
        else { dealDamage(B, target, 3, unit, 'SLAM'); break; }
      } break; }
    case 'buff': for (const a of alliesNear(unit.x, unit.y, 2)) {
      a.buffAtk = s.power; a.buffRounds = 2; } break;
    case 'volley': for (const f of foesNear(unit.x, unit.y, 1)) dealDamage(B, f, s.power, unit, ''); break;
    case 'thornburst': for (const h of B.hedges.values()) {
      if (Math.abs(h.x - unit.x) + Math.abs(h.y - unit.y) <= 2)
        for (const f of foesNear(h.x, h.y, 1)) dealDamage(B, f, s.power, unit, 'THORN');
    } pushEvent(B, { type: 'burst', x: unit.x, y: unit.y }); break;
  }
  return true;
}

export function useConsumable(B, save, unit, itemId, target) {
  const item = itemById(itemId);
  if (!item || !(save.inventory[itemId] > 0)) return false;
  save.inventory[itemId]--;
  logLine(B, unit.name + ' uses ' + item.name + '.');
  if (item.use === 'heal') healUnit(B, unit, item.power);
  else if (item.use === 'cure') { unit.poison = 0; unit.burn = 0; }
  else if (item.use === 'shield') unit.shield += item.power;
  else if (item.use === 'buff') { unit.buffAtk = item.power; unit.buffRounds = 2; }
  else if (item.use === 'bomb' && target) { pushEvent(B, { type: 'burst', x: target.x, y: target.y });
    dealDamage(B, target, item.power, unit, ''); }
  else if (item.use === 'revive' && target) { target.alive = true; target.hp = item.power;
    pushEvent(B, { type: 'heal', x: target.x, y: target.y, amount: item.power }); }
  unit.acted = true;
  return true;
}

// Start-of-round: hedges grow, blooms mend, poison and fire tick, cooldowns cool.
export function startRound(B) {
  for (const h of B.hedges.values()) if (h.stage < 2) {
    h.stage++; h.hp += 4;
    pushEvent(B, { type: 'grow', x: h.x, y: h.y, stage: h.stage });
  }
  for (const u of B.units.filter(u => u.alive)) {
    if (u.cdLeft > 0) u.cdLeft--;
    if (u.buffRounds > 0 && --u.buffRounds === 0) u.buffAtk = 0;
    const bloom = [...B.hedges.values()].some(h => h.stage === 2 &&
      Math.abs(h.x - u.x) + Math.abs(h.y - u.y) === 1);
    if (bloom && u.side === 'hero') healUnit(B, u, 4);
    if (u.poison > 0) { u.poison--; dealDamage(B, u, 3, null, 'POISON'); }
    if (u.alive && u.burn > 0) { u.burn--; dealDamage(B, u, 3, null, 'BURN'); }
  }
  logLine(B, '— Round ' + B.round + ': the hedges grow taller. —');
}

export function endActivation(B, unit) {
  const t = terrainAt(B, unit.x, unit.y);
  if (unit.alive && t.heal) healUnit(B, unit, t.heal);
  if (unit.alive && t.hurt) dealDamage(B, unit, t.hurt, null, t.name.toUpperCase());
  unit.acted = true;
}

export function checkBattleEnd(B) {
  if (B.result) return B.result;
  const heroes = B.units.filter(u => u.side === 'hero' && u.alive);
  const foes = B.units.filter(u => u.side === 'foe' && u.alive);
  const m = B.mission;
  if (!heroes.length) B.result = 'defeat';
  else if (m.objective === 'rout' && !foes.length) B.result = 'victory';
  else if (m.objective === 'boss' && !foes.some(f => f.boss)) B.result = 'victory';
  else if (m.objective === 'escape' && heroes.some(h => h.x === COLS - 1 && B.grid[h.y][h.x] === 'altar'))
    B.result = 'victory';
  else if (m.objective === 'seize' && heroes.some(h => h.x === 6 && h.y === 4) && B.seizeRounds >= 1)
    B.result = 'victory';
  else if (m.objective === 'defend' && B.round > (m.rounds || 6)) B.result = 'victory';
  if (B.result === 'victory') B.goldEarned += m.gold;
  return B.result;
}

export function applyRewards(save, B) {
  const notes = [];
  save.gold += B.goldEarned;
  for (const u of B.units.filter(u => u.side === 'hero')) {
    const h = save.heroes[u.cls];
    if (!u.alive && save.permadeath) { h.dead = true; notes.push(u.name + ' has died for good.'); continue; }
    const xp = (B.xpEarned[u.cls] || 0) + (u.alive ? 20 : 8);
    h.xp += xp;
    while (h.xp >= h.level * 100) { h.xp -= h.level * 100; h.level++;
      notes.push(u.name + ' reaches level ' + h.level + (h.level === 5 ? ' — PROMOTED!' : '') + '.'); }
  }
  if (B.result === 'victory') {
    save.cleared[B.mission.id] = true;
    save.unlocked = Math.max(save.unlocked, Math.min(16, B.mission.id + 1));
  }
  return notes;
}
