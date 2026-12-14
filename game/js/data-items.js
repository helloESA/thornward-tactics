// 48 wares of the travelling hedge-market: 24 weapons, 12 armours, 12 consumables.
// kind: weapon (atk bonus, fits weapon types) | armour (def/hp) | use (battle consumable)
const W = [
  ['thornblade','Thornblade','blade',3,120],['dawnbrand','Dawnbrand','blade',5,340],
  ['hedge-knife','Hedge Knife','blade',2,70],['widow-fang','Widow Fang','blade',6,520],
  ['yew-bow','Yew Longbow','bow',3,130],['barb-bow','Barbwood Bow','bow',5,360],
  ['star-bow','Starfall Bow','bow',7,640],['short-bow','Scout Shortbow','bow',2,65],
  ['oak-staff','Oakheart Staff','staff',3,125],['dusk-staff','Duskwood Staff','staff',5,355],
  ['bloom-staff','Bloomcaller Staff','staff',7,630],['ember-rod','Ember Rod','staff',4,230],
  ['moss-mace','Moss Mace','holy',3,115],['sun-mace','Sunlit Mace','holy',5,345],
  ['dawn-axe','Dawn Axe','axe',4,210],['gate-axe','Gatebreaker Axe','axe',6,480],
  ['war-lute','War Lute','lute',3,110],['thorn-lute','Thornstring Lute','lute',5,330],
  ['stone-wraps','Stone Wraps','fist',3,105],['avalanche-wraps','Avalanche Wraps','fist',5,320],
  ['sap-flask-kit','Sap Flask Kit','flask',3,115],['ember-flask-kit','Ember Flask Kit','flask',5,335],
  ['wolf-claws','Wolf Claws','claw',3,120],['alpha-claws','Alpha Claws','claw',6,500],
];
const A = [
  ['padded','Padded Hedge Coat',1,0,60],['leather','Briar Leather',2,0,140],
  ['chain','Thornmail Shirt',3,2,280],['plate','Dawn Plate',4,4,520],
  ['moss-cloak','Moss Cloak',1,6,180],['ward-cloak','Wardweave Cloak',2,6,340],
  ['bark-shield','Bark Shield',2,2,200],['tower-shield','Gate Tower Shield',3,6,460],
  ['swift-boots','Swiftroot Boots',1,2,220],['heart-amulet','Heartwood Amulet',0,10,300],
  ['thorn-crown','Thorn Crown',2,8,560],['dusk-mantle','Dusk Mantle',3,8,600],
];
const U = [
  ['potion','Sap Potion','heal',12,40],['greater-potion','Greater Sap Potion','heal',24,90],
  ['elixir','Bloom Elixir','heal',40,180],['antidote','Antidote Leaf','cure',0,35],
  ['smoke','Smoke Seed','shield',8,55],['ward-seed','Ward Seed','shield',14,110],
  ['ember-bomb','Ember Bomb','bomb',10,80],['frost-bomb','Frost Bomb','bomb',8,75],
  ['thorn-bomb','Thorn Bomb','bomb',12,120],['rally-horn','Rally Horn','buff',3,95],
  ['swift-tonic','Swiftroot Tonic','buff',2,70],['phoenix-sap','Phoenix Sap','revive',16,260],
];
export const ITEMS = [
  ...W.map(([id,name,fits,atk,price]) => ({ id, name, kind:'weapon', fits, atk, price,
    desc:`+${atk} ATK for ${fits} wielders.` })),
  ...A.map(([id,name,def,hp,price]) => ({ id, name, kind:'armour', def, hp, price,
    desc:`+${def} DEF${hp?`, +${hp} max HP`:''}.` })),
  ...U.map(([id,name,use,power,price]) => ({ id, name, kind:'use', use, power, price,
    desc: use==='heal' ? `Restore ${power} HP.` : use==='bomb' ? `Throw for ${power} damage.`
      : use==='shield' ? `Gain a ${power}-point shield.` : use==='buff' ? `+${power} ATK for 2 rounds.`
      : use==='revive' ? `Revive a fallen ally at ${power} HP.` : 'Cure poison and burning.' })),
];
export const itemById = id => ITEMS.find(i => i.id === id);
