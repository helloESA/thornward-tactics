// Painted prop & icon library (JaySpiffy medieval-fantasy packs, resized to
// webp under game/assets/). Images load once; drawing is a no-op until ready,
// so the canvas-painted fallback underneath always shows first.
const FILES = [
  'prop-oak', 'prop-pine', 'prop-birch', 'prop-berry', 'prop-fern', 'prop-rock',
  'prop-rocks', 'prop-reed', 'prop-flowers', 'prop-toadstool', 'prop-stump',
  'prop-log', 'prop-sapling', 'prop-campfire', 'prop-rune',
  'icon-potion', 'icon-mana', 'icon-herb', 'icon-crystal', 'icon-feather',
  'icon-poison', 'icon-antidote', 'icon-elixir', 'icon-speed', 'icon-sword',
  'icon-staff', 'icon-wand', 'icon-tome', 'icon-bone', 'icon-stone', 'icon-claw',
  'icon-amulet', 'icon-crown', 'icon-cloth', 'icon-leather', 'icon-iron',
  'icon-dust', 'icon-chalice',
  'decor-coins', 'decor-chest', 'decor-stall', 'decor-lantern', 'decor-signpost',
  'decor-fountain', 'decor-crystal',
];
const images = {};
for (const name of FILES) {
  const img = new Image();
  img.src = 'assets/' + name + '.webp';
  images[name] = img;
}
export function assetReady(name) {
  const img = images[name];
  return !!(img && img.complete && img.naturalWidth > 0);
}
// Draw an asset centred on (cx, cy), fitted inside size x size, aspect kept.
export function drawAsset(ctx, name, cx, cy, size, alpha = 1) {
  const img = images[name];
  if (!img || !img.complete || !img.naturalWidth) return false;
  const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
  return true;
}
// Terrain prop for a board tile: painted library piece per terrain kind,
// variant picked by tile hash so a forest is not one tree stamped twelve times.
export function terrainProp(kind, hash) {
  switch (kind) {
    case 'forest': return hash % 4 === 3 ? 'prop-fern' : ['prop-oak', 'prop-pine', 'prop-birch'][hash % 3];
    case 'moss': return hash % 3 === 0 ? 'prop-flowers' : 'prop-fern';
    case 'ruin': return hash % 2 ? 'prop-stump' : 'prop-rock';
    case 'river': return hash % 2 ? 'prop-reed' : 'prop-rocks';
    case 'hill': return 'prop-rocks';
    case 'bog': return hash % 2 ? 'prop-toadstool' : 'prop-fern';
    case 'ember': return hash % 3 === 0 ? 'prop-campfire' : null;
    case 'altar': return 'prop-rune';
    case 'sand': return hash % 4 === 0 ? 'prop-log' : null;
    case 'plain': return hash % 6 === 0 ? 'prop-flowers'
      : hash % 6 === 3 ? 'prop-berry' : hash % 6 === 5 ? 'prop-sapling' : null;
    default: return null; // bridge / ice keep their painted glyphs
  }
}
// Shop icon for a ware, by weapon type / armour cut / consumable use.
export function itemIcon(it) {
  if (it.kind === 'weapon') return {
    blade: 'icon-sword', bow: 'icon-feather', staff: 'icon-staff', holy: 'icon-tome',
    axe: 'icon-bone', lute: 'icon-wand', fist: 'icon-stone', flask: 'icon-mana',
    claw: 'icon-claw',
  }[it.fits] || 'icon-sword';
  if (it.kind === 'use') return {
    heal: 'icon-potion', cure: 'icon-antidote', shield: 'icon-crystal',
    bomb: 'icon-poison', buff: 'icon-speed', revive: 'icon-elixir',
  }[it.use] || 'icon-herb';
  if (it.id.includes('amulet')) return 'icon-amulet';
  if (it.id.includes('crown')) return 'icon-crown';
  if (it.id.includes('cloak') || it.id.includes('coat')) return 'icon-cloth';
  if (it.id.includes('leather')) return 'icon-leather';
  if (it.id.includes('shield')) return 'icon-stone';
  if (it.id.includes('boots')) return 'icon-feather';
  if (it.id.includes('mantle')) return 'icon-dust';
  if (it.id.includes('plate')) return 'icon-chalice';
  return 'icon-iron';
}
