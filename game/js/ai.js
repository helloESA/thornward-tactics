// Enemy AI: healers mend, casters burst, hunters pick the weakest warden they can
// reach, and hedge-breakers chop through thorn walls that block their path.
import { reachable, pathTo, dist, forecast, hedgeAt, key, COLS, ROWS } from './engine.js';

export function setIntents(B) {
  for (const f of B.units.filter(u => u.alive && u.side === 'foe')) {
    if (f.foeSkill === 'heal') f.intent = '✚';
    else if (f.foeSkill === 'aoe') f.intent = '✹';
    else if (f.boss) f.intent = '♛';
    else if (f.range[1] > 1) f.intent = '➶';
    else f.intent = '⚔';
  }
}

function bestTileToward(B, unit, target, reach) {
  let best = null, bestScore = 1e9;
  for (const k of reach.tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const d = Math.abs(x - target.x) + Math.abs(y - target.y);
    const inRange = d >= unit.range[0] && d <= unit.range[1];
    const score = inRange ? d * 0.1 : d;
    if (score < bestScore) { bestScore = score; best = { x, y, inRange }; }
  }
  return best;
}

// Returns { path:[{x,y}], action:{kind, target?, hedge?} } for main.js to animate.
export function planActivation(B, unit) {
  const heroes = B.units.filter(u => u.alive && u.side === 'hero');
  const allies = B.units.filter(u => u.alive && u.side === 'foe');
  const reach = reachable(B, unit);
  if (!heroes.length) return { path: [], action: { kind: 'wait' } };

  // Healers mend the most wounded ally in reach.
  if (unit.foeSkill === 'heal') {
    const hurt = allies.filter(a => a.hp < a.maxHp * 0.7)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) {
      const tile = bestTileToward(B, unit, hurt, reach);
      const d = Math.abs(tile.x - hurt.x) + Math.abs(tile.y - hurt.y);
      return { path: pathTo(reach, unit, tile.x, tile.y),
        action: d <= 2 ? { kind: 'heal', target: hurt } : { kind: 'wait' } };
    }
  }
  // Summoners call a wolf when the pack thins.
  if (unit.foeSkill === 'summon-wolf' && allies.length <= 3 && unit.cdLeft <= 0) {
    unit.cdLeft = 4;
    return { path: [], action: { kind: 'summon' } };
  }
  // Pick the target: weakest reachable hero, weighted by kill chance.
  let bestPlan = null, bestScore = -1e9;
  for (const hero of heroes) {
    const tile = bestTileToward(B, unit, hero, reach);
    if (!tile) continue;
    const ghost = { ...unit, x: tile.x, y: tile.y };
    let score = -dist(tile, hero) * 2 - hero.hp * 0.4;
    if (tile.inRange) {
      const f = forecast(B, ghost, hero);
      score += 40 + f.dmg * 2 + (f.dmg >= hero.hp ? 60 : 0) - f.counterDmg - f.thornReflect * 2;
      if (unit.foeSkill === 'aoe') score += 8;
    }
    if (score > bestScore) { bestScore = score; bestPlan = { hero, tile }; }
  }
  if (bestPlan && bestPlan.tile.inRange) {
    const kind = unit.foeSkill === 'aoe' && unit.cdLeft <= 0 ? 'aoe' : 'attack';
    if (kind === 'aoe') unit.cdLeft = 3;
    return { path: pathTo(reach, unit, bestPlan.tile.x, bestPlan.tile.y),
      action: { kind, target: bestPlan.hero } };
  }
  // Blocked by a thorn wall? Chop it. (Hedge-breakers earn their name.)
  const adjacentHedge = [[1,0],[-1,0],[0,1],[0,-1]]
    .map(([dx, dy]) => hedgeAt(B, unit.x + dx, unit.y + dy))
    .find(h => h && h.stage >= 1);
  const nearest = heroes.sort((a, b) => dist(unit, a) - dist(unit, b))[0];
  const tile = bestTileToward(B, unit, nearest, reach);
  const stillFar = Math.abs(tile.x - nearest.x) + Math.abs(tile.y - nearest.y) > unit.range[1];
  if (adjacentHedge && stillFar && (unit.atk >= 9 || Math.random() < 0.6))
    return { path: [], action: { kind: 'chop', hedge: adjacentHedge } };
  // Otherwise advance toward the nearest warden, preferring cover.
  return { path: pathTo(reach, unit, tile.x, tile.y), action: { kind: 'wait' } };
}

export function freeTileNear(B, unit) {
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]) {
    const x = unit.x + dx, y = unit.y + dy;
    if (x >= 0 && y >= 0 && x < COLS && y < ROWS &&
        !B.units.some(u => u.alive && u.x === x && u.y === y) && !hedgeAt(B, x, y))
      return { x, y };
  }
  return null;
}
export { key };
