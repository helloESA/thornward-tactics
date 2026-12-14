// Hand-drawn canvas sprites: painterly storybook wardens and foes, each class and
// archetype with a distinct silhouette that fits inside its grid cell.
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function poly(ctx, pts, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function stroke(ctx, pts, color, w) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}
// A few translucent brush dabs so flat shapes read as painted, not vector.
function brushDabs(ctx, x, y, r, color, seed) {
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = color;
  let s = seed || 3;
  for (let i = 0; i < 5; i++) { s = (s * 16807) % 2147483647;
    const a = (s % 628) / 100, d = r * (0.3 + (s % 50) / 90);
    ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7,
      r * 0.34, r * 0.16, a, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawWarden(ctx, u, s) {
  const cloak = u.cloak, trim = u.trim;
  // heroic cloak: broad shoulders, long bell to the tile floor, painted folds
  poly(ctx, [[-0.35,0.47],[-0.26,-0.04],[-0.15,-0.20],[0.15,-0.20],[0.26,-0.04],[0.35,0.47]], cloak);
  poly(ctx, [[-0.35,0.47],[-0.26,-0.04],[-0.08,-0.17],[-0.09,0.47]], shade(cloak, -30));
  poly(ctx, [[0.12,-0.20],[0.26,-0.04],[0.35,0.47],[0.18,0.47]], shade(cloak, 26)); // lit side
  // fold lines + hem trim, two rows like the mockup's stitched cloak edge
  stroke(ctx, [[-0.16,-0.02],[-0.20,0.44]], shade(cloak, -38), 0.028 * s);
  stroke(ctx, [[0.02,-0.04],[0.01,0.44]], shade(cloak, -30), 0.024 * s);
  stroke(ctx, [[0.17,-0.02],[0.23,0.44]], shade(cloak, -18), 0.024 * s);
  stroke(ctx, [[-0.35,0.47],[0.35,0.47]], trim, 0.05 * s);
  stroke(ctx, [[-0.33,0.415],[0.33,0.415]], shade(trim, -25), 0.022 * s);
  // chest plate / tunic panel with trim piping
  poly(ctx, [[-0.14,-0.18],[0.14,-0.18],[0.11,0.10],[-0.11,0.10]], shade(cloak, 14));
  stroke(ctx, [[-0.14,-0.18],[0,0.02],[0.14,-0.18]], trim, 0.03 * s);
  stroke(ctx, [[-0.13,0.02],[0.13,0.02]], shade(cloak, -44), 0.055 * s); // belt
  blob(ctx, 0, 0.02, 0.05, 0.05, trim);
  blob(ctx, 0, 0.02, 0.026, 0.026, shade(trim, 35));
  brushDabs(ctx, 0, 0.20, 0.30, '#ffffff', u.uid * 7 + 1);
  brushDabs(ctx, -0.12, 0.30, 0.20, '#000000', u.uid * 11 + 3);
  // shoulder pads / pauldrons, gold rim on the dusk-lit (right) side
  blob(ctx, -0.24, -0.10, 0.11, 0.09, shade(cloak, -14));
  blob(ctx, 0.24, -0.10, 0.11, 0.09, shade(cloak, 18));
  ctx.save(); ctx.strokeStyle = 'rgba(245,205,120,0.9)'; ctx.lineWidth = 0.03 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0.24, -0.10, 0.105, -1.2, 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0.26, -0.02); ctx.quadraticCurveTo(0.34, 0.20, 0.35, 0.45); ctx.stroke();
  ctx.restore();
  // sleeves reaching to the weapon hand, scarf collar
  stroke(ctx, [[-0.20,-0.04],[-0.33,0.16]], shade(cloak,-16), 0.12*s);
  stroke(ctx, [[0.20,-0.04],[0.32,0.14]], shade(cloak,-6), 0.12*s);
  blob(ctx, -0.34, 0.18, 0.058, 0.058, u.skin);
  blob(ctx, 0.33, 0.16, 0.058, 0.058, u.skin);
  poly(ctx, [[-0.13,-0.18],[0.13,-0.18],[0,-0.02]], trim);
  poly(ctx, [[-0.13,-0.18],[0,-0.02],[-0.05,-0.18]], shade(trim,-30));
  // head, framed by hair falling to the shoulders
  poly(ctx, [[-0.16,-0.42],[-0.19,-0.10],[-0.10,-0.16],[-0.11,-0.40]], shade(cloak, -34));
  poly(ctx, [[0.16,-0.42],[0.19,-0.10],[0.10,-0.16],[0.11,-0.40]], shade(cloak, -22));
  blob(ctx, 0, -0.30, 0.16, 0.175, u.skin);
  blob(ctx, 0.055, -0.35, 0.095, 0.105, shade(u.skin, 18));
  ctx.save(); ctx.strokeStyle = 'rgba(245,205,120,0.75)'; ctx.lineWidth = 0.022 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -0.30, 0.16, -0.9, 0.55); ctx.stroke(); ctx.restore();
  blob(ctx, -0.057, -0.30, 0.019, 0.028, '#2b2118'); blob(ctx, 0.057, -0.30, 0.019, 0.028, '#2b2118');
  blob(ctx, -0.050, -0.312, 0.007, 0.009, '#ffffff'); blob(ctx, 0.064, -0.312, 0.007, 0.009, '#ffffff');
  stroke(ctx, [[-0.035,-0.225],[0.035,-0.225]], shade(u.skin, -70), 0.016 * s);
  ctx.save(); ctx.globalAlpha=0.35; blob(ctx,-0.095,-0.26,0.035,0.022,'#e88a7a');
  blob(ctx,0.095,-0.26,0.035,0.022,'#e88a7a'); ctx.restore();
  const g = u.gear;
  if (g === 'helm' || g === 'tower' || g === 'plume') {
    poly(ctx, [[-0.18,-0.24],[-0.16,-0.48],[0,-0.57],[0.16,-0.48],[0.18,-0.24],[0.10,-0.19],[-0.10,-0.19]], '#9fb4c4');
    poly(ctx, [[0,-0.57],[0.16,-0.48],[0.18,-0.24],[0.05,-0.21]], '#cfe0ec');
    poly(ctx, [[-0.18,-0.24],[-0.16,-0.48],[-0.06,-0.52],[-0.08,-0.21]], '#7d94a8');
    stroke(ctx, [[-0.11,-0.34],[0.11,-0.34]], '#33465c', 0.038 * s); // visor slit
    stroke(ctx, [[0,-0.34],[0,-0.20]], '#5d7488', 0.026 * s); // nose guard
    stroke(ctx, [[-0.16,-0.44],[0.16,-0.44]], trim, 0.03 * s); // gold brow band
    ctx.save(); ctx.strokeStyle = 'rgba(245,205,120,0.9)'; ctx.lineWidth = 0.026 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.10, -0.54); ctx.quadraticCurveTo(0.18, -0.42, 0.18, -0.26); ctx.stroke();
    ctx.restore();
    if (g === 'plume') poly(ctx, [[0,-0.55],[0.05,-0.72],[0.16,-0.66],[0.08,-0.52]], '#d94a4a');
    if (g === 'tower') { poly(ctx, [[0.24,-0.12],[0.42,-0.06],[0.42,0.40],[0.33,0.48],[0.24,0.40]], '#7d94a8');
      stroke(ctx, [[0.33,-0.02],[0.33,0.42]], trim, 0.03 * s); blob(ctx, 0.33, 0.18, 0.05, 0.07, trim); }
  } else if (g === 'hood' || g === 'fur' || g === 'mask') {
    // deep pointed hood with a folded rim, like the mockup ranger
    poly(ctx, [[-0.22,-0.12],[-0.20,-0.42],[-0.06,-0.58],[0.04,-0.62],[0.18,-0.46],[0.22,-0.12],[0.12,-0.18],[0.11,-0.42],[0,-0.48],[-0.11,-0.42],[-0.12,-0.18]], shade(cloak, -14));
    poly(ctx, [[0.04,-0.62],[0.18,-0.46],[0.22,-0.12],[0.12,-0.18],[0.11,-0.42],[0,-0.48]], shade(cloak, 8));
    stroke(ctx, [[-0.12,-0.18],[-0.11,-0.42],[0,-0.48],[0.11,-0.42],[0.12,-0.18]], trim, 0.028 * s);
    ctx.save(); ctx.strokeStyle = 'rgba(245,205,120,0.85)'; ctx.lineWidth = 0.026 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.05, -0.60); ctx.quadraticCurveTo(0.20, -0.44, 0.22, -0.14); ctx.stroke();
    ctx.restore();
    if (g === 'mask') poly(ctx, [[-0.13,-0.30],[0.13,-0.30],[0.10,-0.16],[-0.10,-0.16]], '#22262e');
    if (g === 'fur') { blob(ctx, -0.17, -0.44, 0.07, 0.10, '#e6ddc4'); blob(ctx, 0.17, -0.44, 0.07, 0.10, '#e6ddc4'); }
  } else if (g === 'hat' || g === 'horns' || g === 'flame' || g === 'crystal') {
    const hatC = g === 'flame' ? '#8e3a2b' : g === 'crystal' ? '#3a6e8e' : cloak;
    poly(ctx, [[-0.26,-0.40],[0.26,-0.40],[0.12,-0.46],[-0.12,-0.46]], shade(hatC, -18));
    poly(ctx, [[-0.12,-0.44],[0.02,-0.78],[0.14,-0.44]], hatC);
    blob(ctx, 0.02, -0.76, 0.045, 0.045, trim);
    if (g === 'horns') { stroke(ctx, [[-0.13,-0.44],[-0.24,-0.60]], '#e6ddc4', 0.045 * s);
      stroke(ctx, [[0.13,-0.44],[0.24,-0.60]], '#e6ddc4', 0.045 * s); }
    if (g === 'crystal') poly(ctx, [[0,-0.86],[0.06,-0.72],[0,-0.62],[-0.06,-0.72]], '#cfe8f2');
  } else if (g === 'antlers' || g === 'ears') {
    stroke(ctx, [[-0.10,-0.42],[-0.22,-0.66]], '#8a5a2b', 0.04 * s);
    stroke(ctx, [[-0.17,-0.55],[-0.28,-0.60]], '#8a5a2b', 0.03 * s);
    stroke(ctx, [[0.10,-0.42],[0.22,-0.66]], '#8a5a2b', 0.04 * s);
    stroke(ctx, [[0.17,-0.55],[0.28,-0.60]], '#8a5a2b', 0.03 * s);
    blob(ctx, 0, -0.44, 0.16, 0.07, shade(cloak, -20));
  } else if (g === 'circlet' || g === 'band' || g === 'goggles') {
    stroke(ctx, [[-0.15,-0.40],[0.15,-0.40]], trim, 0.05 * s);
    if (g === 'circlet') blob(ctx, 0, -0.40, 0.035, 0.045, '#7ac74f');
    if (g === 'goggles') { blob(ctx, -0.07, -0.32, 0.055, 0.055, '#d98e4a'); blob(ctx, 0.07, -0.32, 0.055, 0.055, '#d98e4a'); }
    blob(ctx, 0, -0.47, 0.13, 0.06, shade(cloak, -30));
  } else if (g === 'lute') {
    blob(ctx, 0, -0.46, 0.15, 0.08, '#a34a6e');
    blob(ctx, 0.26, 0.16, 0.13, 0.16, '#b07a45'); blob(ctx, 0.26, 0.16, 0.05, 0.05, '#5d3d20');
    stroke(ctx, [[0.32,0.04],[0.44,-0.16]], '#8a5a2b', 0.04 * s);
  }
  // shield on the left arm for the steel classes (mockup knight)
  if (['knight','paladin','warden'].includes(u.cls)) {
    poly(ctx, [[-0.40,-0.14],[-0.20,-0.18],[-0.20,0.22],[-0.30,0.36],[-0.40,0.22]], '#7d94a8');
    poly(ctx, [[-0.37,-0.11],[-0.23,-0.14],[-0.23,0.20],[-0.30,0.31],[-0.37,0.20]], '#a8bfd0');
    stroke(ctx, [[-0.30,-0.14],[-0.30,0.30]], trim, 0.028 * s);
    blob(ctx, -0.30, 0.04, 0.045, 0.06, trim);
    blob(ctx, -0.30, 0.04, 0.022, 0.03, shade(trim, 40));
  }
  if (['ranger','hunter'].includes(u.cls)) { // quiver over the shoulder
    poly(ctx, [[-0.30,-0.24],[-0.20,-0.28],[-0.16,0.02],[-0.26,0.05]], '#6e4a2b');
    stroke(ctx, [[-0.27,-0.26],[-0.32,-0.40]], '#e6ddc4', 0.02 * s);
    stroke(ctx, [[-0.22,-0.28],[-0.24,-0.42]], '#e6ddc4', 0.02 * s);
  }
  // weapon in right hand (silhouette cue per class), sized to read at a glance
  const w = u.cls;
  if (['ranger','hunter'].includes(w)) {
    ctx.strokeStyle = '#7a4e24'; ctx.lineWidth = 0.055 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0.28, 0.0, 0.36, -1.3, 1.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,205,120,0.8)'; ctx.lineWidth = 0.02 * s;
    ctx.beginPath(); ctx.arc(0.28, 0.0, 0.375, -0.9, 0.9); ctx.stroke();
    stroke(ctx, [[0.378,-0.345],[0.378,0.345]], '#f2ead2', 0.016 * s);
    stroke(ctx, [[0.10,0.0],[0.42,0.0]], '#d7c9a8', 0.02 * s); // nocked arrow
    poly(ctx, [[0.42,0.0],[0.36,-0.035],[0.36,0.035]], '#d7e2ea');
  } else if (['mage','druid','warlock','pyro','frost'].includes(w)) {
    stroke(ctx, [[0.31,0.46],[0.36,-0.38]], '#6e4a2b', 0.055 * s);
    stroke(ctx, [[0.36,-0.38],[0.30,-0.50]], '#6e4a2b', 0.04 * s);
    stroke(ctx, [[0.36,-0.38],[0.43,-0.48]], '#6e4a2b', 0.04 * s);
    ctx.save(); ctx.globalAlpha = 0.35; blob(ctx, 0.36, -0.46, 0.13, 0.15, trim); ctx.restore();
    blob(ctx, 0.36, -0.46, 0.085, 0.105, trim); blob(ctx, 0.36, -0.46, 0.045, 0.06, '#ffffff');
  } else if (w === 'cleric' || w === 'paladin') {
    stroke(ctx, [[0.30,0.30],[0.34,-0.16]], '#8a5a2b', 0.045 * s);
    blob(ctx, 0.34, -0.22, 0.085, 0.085, '#c9a227'); blob(ctx, 0.34, -0.22, 0.045, 0.045, '#f2ead2');
  } else if (w === 'alchemist') {
    blob(ctx, 0.32, 0.10, 0.09, 0.11, '#7ac74f'); stroke(ctx, [[0.32,0.0],[0.32,-0.10]], '#5d3d20', 0.04 * s);
  } else if (w === 'monk' || w === 'beast') {
    blob(ctx, 0.30, 0.08, 0.085, 0.085, u.skin); blob(ctx, -0.30, 0.08, 0.085, 0.085, u.skin);
    stroke(ctx, [[-0.30,0.02],[-0.30,-0.06]], '#e6ddc4', 0.03 * s);
    stroke(ctx, [[0.30,0.02],[0.30,-0.06]], '#e6ddc4', 0.03 * s);
  } else if (w === 'bard') { /* lute drawn above */ }
  else { // blade / axe, long and bright-edged
    poly(ctx, [[0.30,0.14],[0.50,-0.34],[0.54,-0.30],[0.37,0.18]], '#d7e2ea');
    poly(ctx, [[0.37,0.18],[0.54,-0.30],[0.50,-0.34],[0.34,0.10]], '#f2f7fa');
    stroke(ctx, [[0.24,0.08],[0.38,0.22]], trim, 0.04 * s); // crossguard
    stroke(ctx, [[0.30,0.16],[0.24,0.26]], '#5d3d20', 0.045 * s); // grip
    blob(ctx, 0.23, 0.28, 0.035, 0.035, trim); // pommel
    if (w === 'warden') poly(ctx, [[0.44,-0.40],[0.58,-0.28],[0.50,-0.08],[0.40,-0.18]], '#9fb4c4');
  }
  if (u.promoted) { // gold laurel for promoted wardens
    stroke(ctx, [[-0.20,-0.52],[-0.26,-0.36]], '#d9b64a', 0.035 * s);
    stroke(ctx, [[0.20,-0.52],[0.26,-0.36]], '#d9b64a', 0.035 * s);
  }
}

const FOE_PALETTE = {
  goblin:['#7a9e3f','#5d7a2f'], wolf:['#5a5f6e','#3d414e'], skeleton:['#e2dbc8','#b8ae94'],
  spider:['#4a3550','#2e2033'], cultist:['#5b2b2b','#3a1a1a'], imp:['#c45a35','#8e3a20'],
  bat:['#4a4460','#2e2a40'], orc:['#5d7a45','#3f552c'], wraith:['#7a8ea8','#4a5a70'],
  golem:['#7a8471','#525c4a'], darkknight:['#3a3f4a','#22262e'], troll:['#6e7a5a','#4a543c'],
  boar:['#7a5a45','#543d2c'], stag:['#8a6e4f','#5d4832'], raven:['#333a45','#1e222a'],
  shroom:['#a85a6e','#7a3d4e'], bandit:['#6e5a45','#4a3d2c'], serpent:['#3f7a6e','#2b554c'],
  horror:['#4a5d35','#2e3d20'], witch:['#4a2b4a','#2e1a2e'], drake:['#a8432b','#752c1a'],
};
function drawFoe(ctx, u, s) {
  const [main, dark] = FOE_PALETTE[u.arch] || FOE_PALETTE.goblin;
  const a = u.arch;
  if (a === 'wolf' || a === 'boar' || a === 'stag') {
    blob(ctx, 0, 0.14, 0.34, 0.20, main); blob(ctx, 0.30, -0.02, 0.16, 0.15, main);
    poly(ctx, [[0.40,-0.06],[0.56,0.02],[0.40,0.10]], dark);
    blob(ctx, 0.34, -0.06, 0.025, 0.025, '#e8c33a');
    stroke(ctx, [[-0.22,0.28],[-0.22,0.46]], dark, 0.07 * s);
    stroke(ctx, [[0.18,0.28],[0.18,0.46]], dark, 0.07 * s);
    stroke(ctx, [[-0.34,0.06],[-0.48,-0.10]], dark, 0.06 * s);
    if (a === 'stag') { stroke(ctx, [[0.24,-0.14],[0.10,-0.44]], '#e6ddc4', 0.04 * s);
      stroke(ctx, [[0.34,-0.14],[0.34,-0.46]], '#e6ddc4', 0.04 * s); }
    if (a === 'boar') { poly(ctx, [[0.44,0.06],[0.54,-0.06],[0.50,0.10]], '#f2ead2');
      for (let i = 0; i < 4; i++) stroke(ctx, [[-0.2 + i * 0.13,-0.02],[-0.24 + i * 0.13,-0.18]], dark, 0.035 * s); }
    if (a === 'wolf') { poly(ctx, [[0.18,-0.14],[0.24,-0.30],[0.30,-0.14]], dark);
      poly(ctx, [[0.34,-0.14],[0.40,-0.28],[0.44,-0.12]], dark); }
  } else if (a === 'spider') {
    for (let i = 0; i < 4; i++) { const y = -0.05 + i * 0.13;
      stroke(ctx, [[-0.14,y],[-0.42,y - 0.12],[-0.48,y + 0.16]], dark, 0.045 * s);
      stroke(ctx, [[0.14,y],[0.42,y - 0.12],[0.48,y + 0.16]], dark, 0.045 * s); }
    blob(ctx, 0, 0.16, 0.24, 0.26, main); blob(ctx, 0, -0.16, 0.15, 0.14, dark);
    blob(ctx, -0.06, -0.18, 0.03, 0.03, '#e84a4a'); blob(ctx, 0.06, -0.18, 0.03, 0.03, '#e84a4a');
    blob(ctx, 0, 0.18, 0.08, 0.10, '#b03a5b');
  } else if (a === 'bat' || a === 'raven') {
    poly(ctx, [[0,-0.05],[-0.48,-0.30],[-0.36,0.02],[-0.48,0.10],[-0.14,0.16]], dark);
    poly(ctx, [[0,-0.05],[0.48,-0.30],[0.36,0.02],[0.48,0.10],[0.14,0.16]], dark);
    blob(ctx, 0, 0.02, 0.15, 0.20, main); blob(ctx, 0, -0.20, 0.11, 0.11, main);
    blob(ctx, -0.045, -0.22, 0.022, 0.022, '#e84a4a'); blob(ctx, 0.045, -0.22, 0.022, 0.022, '#e84a4a');
    if (a === 'raven') poly(ctx, [[-0.04,-0.16],[0.04,-0.16],[0,-0.05]], '#d9a03a');
    else { poly(ctx, [[-0.10,-0.28],[-0.06,-0.42],[-0.02,-0.28]], dark);
      poly(ctx, [[0.02,-0.28],[0.06,-0.42],[0.10,-0.28]], dark); }
  } else if (a === 'serpent' || a === 'drake') {
    blob(ctx, -0.10, 0.34, 0.30, 0.14, dark); blob(ctx, 0.08, 0.20, 0.26, 0.14, main);
    stroke(ctx, [[0.16,0.14],[0.28,-0.18]], main, 0.17 * s);
    blob(ctx, 0.30, -0.26, 0.14, 0.12, main);
    poly(ctx, [[0.38,-0.30],[0.56,-0.22],[0.38,-0.14]], dark);
    blob(ctx, 0.32, -0.30, 0.025, 0.025, '#e8c33a');
    if (a === 'drake') { poly(ctx, [[-0.05,0.05],[-0.42,-0.34],[-0.30,0.12]], '#c45a35');
      poly(ctx, [[0.10,0.0],[0.44,-0.40],[0.38,0.08]], '#c45a35');
      blob(ctx, 0.52, -0.10, 0.07, 0.10, '#e8913a'); }
  } else if (a === 'shroom') {
    poly(ctx, [[-0.18,0.46],[-0.14,0.02],[0.14,0.02],[0.18,0.46]], '#e6dcc4');
    blob(ctx, 0, -0.08, 0.36, 0.24, main);
    blob(ctx, -0.16, -0.16, 0.07, 0.05, '#f2ead2'); blob(ctx, 0.14, -0.06, 0.06, 0.045, '#f2ead2');
    blob(ctx, -0.06, 0.16, 0.025, 0.035, '#2b2118'); blob(ctx, 0.06, 0.16, 0.025, 0.035, '#2b2118');
  } else if (a === 'golem' || a === 'troll' || a === 'horror') {
    poly(ctx, [[-0.34,0.46],[-0.30,-0.18],[0,-0.30],[0.30,-0.18],[0.34,0.46]], main);
    poly(ctx, [[0,-0.30],[0.30,-0.18],[0.34,0.46],[0.14,0.46]], shade(main, 20));
    blob(ctx, 0, -0.38, 0.17, 0.16, shade(main, 8));
    blob(ctx, -0.06, -0.40, 0.028, 0.028, '#e8c33a'); blob(ctx, 0.06, -0.40, 0.028, 0.028, '#e8c33a');
    stroke(ctx, [[-0.32,-0.10],[-0.46,0.34]], dark, 0.13 * s);
    stroke(ctx, [[0.32,-0.10],[0.46,0.34]], dark, 0.13 * s);
    if (a === 'golem') { blob(ctx, -0.14, -0.52, 0.10, 0.07, '#5f9e6e'); blob(ctx, 0.18, 0.05, 0.09, 0.12, '#5f9e6e'); }
    if (a === 'troll') { poly(ctx, [[-0.08,-0.28],[0.08,-0.28],[0.04,-0.14],[-0.04,-0.14]], '#f2ead2');
      stroke(ctx, [[0.42,0.30],[0.50,-0.30]], '#6e4a2b', 0.09 * s); }
    if (a === 'horror') for (let i = 0; i < 6; i++)
      stroke(ctx, [[-0.28 + i * 0.11,-0.20],[-0.34 + i * 0.13,-0.48]], '#2e3d20', 0.04 * s);
  } else { // humanoid foes: goblin, skeleton, cultist, imp, orc, wraith, darkknight, bandit, witch
    const robe = ['cultist','wraith','witch'].includes(a);
    poly(ctx, [[-0.28,0.46],[-0.18,-0.10],[0.18,-0.10],[0.28,0.46]], main);
    poly(ctx, [[0.06,-0.10],[0.18,-0.10],[0.28,0.46],[0.14,0.46]], shade(main, 20));
    const skinC = a === 'skeleton' ? '#e2dbc8' : a === 'goblin' || a === 'orc' ? '#8aa84f'
      : a === 'imp' ? '#e08a5a' : a === 'wraith' ? '#c8d4e2' : '#d9b98d';
    blob(ctx, 0, -0.28, 0.15, 0.16, skinC);
    blob(ctx, -0.055, -0.30, 0.022, 0.03, a === 'skeleton' || a === 'wraith' ? '#e84a4a' : '#2b2118');
    blob(ctx, 0.055, -0.30, 0.022, 0.03, a === 'skeleton' || a === 'wraith' ? '#e84a4a' : '#2b2118');
    if (a === 'goblin') { poly(ctx, [[-0.13,-0.34],[-0.34,-0.44],[-0.14,-0.20]], skinC);
      poly(ctx, [[0.13,-0.34],[0.34,-0.44],[0.14,-0.20]], skinC);
      stroke(ctx, [[0.28,0.40],[0.36,-0.30]], '#8a5a2b', 0.04 * s);
      poly(ctx, [[0.36,-0.44],[0.42,-0.28],[0.30,-0.28]], '#d7e2ea'); }
    if (a === 'orc') { poly(ctx, [[-0.09,-0.16],[-0.05,-0.26],[-0.02,-0.16]], '#f2ead2');
      poly(ctx, [[0.02,-0.16],[0.05,-0.26],[0.09,-0.16]], '#f2ead2');
      stroke(ctx, [[0.28,0.20],[0.42,-0.20]], '#6e4a2b', 0.06 * s);
      poly(ctx, [[0.38,-0.32],[0.52,-0.18],[0.42,-0.06]], '#9fb4c4'); }
    if (a === 'skeleton') { stroke(ctx, [[-0.12,0.02],[0.12,0.02]], '#b8ae94', 0.035 * s);
      stroke(ctx, [[-0.12,0.14],[0.12,0.14]], '#b8ae94', 0.035 * s);
      stroke(ctx, [[0.28,0.16],[0.42,-0.24]], '#d7e2ea', 0.045 * s); }
    if (robe) { poly(ctx, [[-0.19,-0.14],[-0.15,-0.44],[0,-0.54],[0.15,-0.44],[0.19,-0.14],[0.10,-0.18],[0.09,-0.38],[-0.09,-0.38],[-0.10,-0.18]], dark);
      stroke(ctx, [[0.28,0.42],[0.32,-0.28]], '#4a3421', 0.04 * s);
      blob(ctx, 0.32, -0.34, 0.06, 0.07, a === 'witch' ? '#b03a5b' : '#e8913a'); }
    if (a === 'imp') { poly(ctx, [[-0.10,-0.40],[-0.16,-0.58],[-0.02,-0.44]], '#8e3a20');
      poly(ctx, [[0.02,-0.44],[0.16,-0.58],[0.10,-0.40]], '#8e3a20');
      poly(ctx, [[-0.16,-0.08],[-0.44,-0.30],[-0.34,0.06]], dark);
      poly(ctx, [[0.16,-0.08],[0.44,-0.30],[0.34,0.06]], dark); }
    if (a === 'darkknight') { poly(ctx, [[-0.16,-0.26],[-0.14,-0.48],[0,-0.54],[0.14,-0.48],[0.16,-0.26],[0.09,-0.22],[-0.09,-0.22]], '#22262e');
      stroke(ctx, [[-0.09,-0.33],[0.09,-0.33]], '#e84a4a', 0.03 * s);
      poly(ctx, [[0,-0.54],[0.04,-0.70],[0.14,-0.62],[0.06,-0.50]], '#8e2b2b');
      stroke(ctx, [[0.28,0.16],[0.44,-0.30]], '#aebfcc', 0.055 * s); }
    if (a === 'bandit') { stroke(ctx, [[-0.15,-0.38],[0.15,-0.38]], '#8e2b2b', 0.06 * s);
      stroke(ctx, [[0.26,0.14],[0.40,-0.14]], '#d7e2ea', 0.045 * s); }
    if (a === 'wraith') { ctx.save(); ctx.globalAlpha = 0.75;
      poly(ctx, [[-0.28,0.46],[-0.14,0.34],[0,0.48],[0.14,0.34],[0.28,0.46],[0.18,-0.10],[-0.18,-0.10]], '#aebfd4');
      ctx.restore(); }
  }
  brushDabs(ctx, 0, 0.1, 0.3, '#000000', u.uid * 13 + 5);
  brushDabs(ctx, 0.12, -0.05, 0.22, '#f5cd78', u.uid * 17 + 2);
  // dusk rim light down the lit flank, matching the wardens
  ctx.save(); ctx.strokeStyle = 'rgba(245,205,120,0.65)'; ctx.lineWidth = 0.03 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0.02, 0.02, 0.40, -0.95, 0.75); ctx.stroke(); ctx.restore();
}

// Draw a unit centred at (cx, cy); size = cell size in px. t = seconds for idle
// bob. boost enlarges the figure inside its cell (battle board passes >1 so
// wardens fill the tile like the mockup, heroic rather than chibi).
export function drawUnitSprite(ctx, u, cx, cy, size, t, reducedMotion, boost) {
  const k = boost || 1;
  const bob = reducedMotion ? 0 : Math.sin(t * 2.4 + u.uid * 1.7) * size * 0.014;
  ctx.save();
  ctx.translate(cx, cy + bob + size * 0.05 * (k - 1));
  ctx.scale(size * k, size * k);
  // soft painted shadow, wider under a bigger figure
  ctx.fillStyle = 'rgba(20,30,18,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 0.47, 0.32, 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,18,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0.47, 0.42, 0.12, 0, 0, Math.PI * 2); ctx.fill();
  if (u.side === 'hero') drawWarden(ctx, u, 1); else drawFoe(ctx, u, 1);
  ctx.restore();
}

// Hedge stages: 0 seedling, 1 thorn wall, 2 blooming ward.
export function drawHedge(ctx, h, cx, cy, size, t, reducedMotion) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(size, size);
  const sway = reducedMotion ? 0 : Math.sin(t * 1.6 + h.x * 2 + h.y) * 0.02;
  if (h.stage === 0) {
    stroke(ctx, [[0,0.42],[sway,0.05]], '#4a7c2f', 0.05);
    blob(ctx, -0.10 + sway, 0.02, 0.11, 0.06, '#6ea84f');
    blob(ctx, 0.10 + sway, -0.04, 0.11, 0.06, '#7ac74f');
    blob(ctx, sway, -0.14, 0.07, 0.09, '#8ed45f');
  } else {
    const tall = h.stage === 2 ? 0.52 : 0.44;
    for (let i = 0; i < 7; i++) {
      const x = -0.36 + i * 0.12, lean = (i % 2 ? 0.06 : -0.06) + sway;
      stroke(ctx, [[x, 0.46], [x + lean, 0.46 - tall]], '#2e4a20', 0.06);
      poly(ctx, [[x + lean - 0.045, 0.46 - tall + 0.10], [x + lean + 0.045, 0.46 - tall + 0.10],
        [x + lean, 0.40 - tall]], '#e6ddc4'); // thorn tip
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.34 + (i % 3) * 0.3 + (i > 5 ? 0.08 : 0), y = 0.34 - Math.floor(i / 3) * 0.24;
      blob(ctx, x + sway, y, 0.14, 0.10, i % 2 ? '#35632c' : '#477c36');
    }
    if (h.stage === 2) for (let i = 0; i < 5; i++) {
      const x = -0.30 + i * 0.15, y = 0.16 - (i % 2) * 0.22;
      blob(ctx, x + sway, y, 0.055, 0.055, '#e8a8c8');
      blob(ctx, x + sway, y, 0.025, 0.025, '#f7d774');
    }
  }
  ctx.restore();
}
