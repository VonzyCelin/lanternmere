// Lanternmere — species table, fishing spots, tackle shop stock and villager orders.
// Every fish, place and name here is original to this game.
'use strict';
const RARITIES = [
  { id: 'common',    label: 'Common',    color: '#b8c7c2', stars: 1 },
  { id: 'uncommon',  label: 'Uncommon',  color: '#7fd08a', stars: 2 },
  { id: 'rare',      label: 'Rare',      color: '#5fb6e8', stars: 3 },
  { id: 'epic',      label: 'Epic',      color: '#c792ea', stars: 4 },
  { id: 'legendary', label: 'Legendary', color: '#ffb84d', stars: 5 },
];
// strength: how hard it pulls (tension gain) · speed: surge frequency ·
// nibble: fake-nibble tendency · depth: preferred cast power band centre (0..1)
const SPECIES = [
  { id:'minnow',   name:'Pale Minnow',       rarity:0, minKg:0.05, maxKg:0.3,  base:6,   strength:0.25, speed:0.6, nibble:0.7, depth:0.25, body:'#cfd8cf', fin:'#9fb4a4', belly:'#f2f4ea', pattern:'plain',  spots:['dock','reeds'], blurb:'A silver flicker that lives under the dock planks.' },
  { id:'perch',    name:'Ember Perch',       rarity:0, minKg:0.2,  maxKg:1.1,  base:14,  strength:0.4,  speed:0.7, nibble:0.5, depth:0.4,  body:'#e08a4c', fin:'#b85c2e', belly:'#f7d9a8', pattern:'stripes',spots:['dock','reeds','rocks'], blurb:'Orange as banked coals, bold as a campfire spark.' },
  { id:'dace',     name:'Reed Dace',         rarity:0, minKg:0.15, maxKg:0.8,  base:11,  strength:0.35, speed:0.9, nibble:0.8, depth:0.3,  body:'#8fb573', fin:'#5d8a4a', belly:'#e6efc8', pattern:'plain',  spots:['reeds'], blurb:'Hides in the reed beds and steals bait for sport.' },
  { id:'trout',    name:'Lantern Trout',     rarity:1, minKg:0.4,  maxKg:2.4,  base:34,  strength:0.6,  speed:1.0, nibble:0.35,depth:0.55, body:'#d98e6a', fin:'#a85a3c', belly:'#fbe3c2', pattern:'spots',  spots:['dock','rocks','deep'], blurb:'Its flank glows amber where the lantern light lands.' },
  { id:'carp',     name:'Mossback Carp',     rarity:1, minKg:0.8,  maxKg:4.5,  base:42,  strength:0.75, speed:0.5, nibble:0.45,depth:0.45, body:'#7a8a4f', fin:'#55663a', belly:'#d9dfae', pattern:'scales', spots:['reeds','deep'], blurb:'Old, slow and wearing a garden on its back.' },
  { id:'pike',     name:'Slate Pike',        rarity:2, minKg:1.2,  maxKg:6.0,  base:95,  strength:0.95, speed:1.2, nibble:0.15,depth:0.6,  body:'#5f7d8c', fin:'#3d5766', belly:'#cfdde2', pattern:'stripes',spots:['reeds','rocks'], blurb:'A grey arrow with opinions about your lure.' },
  { id:'catfish',  name:'Dusk Catfish',      rarity:2, minKg:1.5,  maxKg:8.0,  base:110, strength:1.05, speed:0.55,nibble:0.3, depth:0.8,  body:'#5a5f7d', fin:'#3c4060', belly:'#b9bcd4', pattern:'whiskers',spots:['deep','dock'], blurb:'Whiskers first, questions later. Feeds at last light.' },
  { id:'koi',      name:'Paper Koi',         rarity:2, minKg:0.6,  maxKg:3.2,  base:130, strength:0.65, speed:0.8, nibble:0.55,depth:0.5,  body:'#f2ede2', fin:'#e07856', belly:'#ffffff', pattern:'patches',spots:['dock','reeds'], blurb:'White as a folded letter, sealed with vermilion.' },
  { id:'eel',      name:'Moonwire Eel',      rarity:3, minKg:0.9,  maxKg:4.0,  base:210, strength:1.15, speed:1.4, nibble:0.2, depth:0.85, body:'#7d6fb8', fin:'#544a8a', belly:'#d8d2f2', pattern:'glow',   spots:['deep','rocks'], blurb:'It writes bright cursive under the black water.' },
  { id:'sturgeon', name:'Bastion Sturgeon',  rarity:3, minKg:4.0,  maxKg:16.0, base:320, strength:1.35, speed:0.6, nibble:0.1, depth:0.9,  body:'#6b6f66', fin:'#484c44', belly:'#c9ccc0', pattern:'plates', spots:['deep'], blurb:'Armoured like the old fort that named the lake road.' },
  { id:'salamander',name:'Glass Salamander', rarity:3, minKg:0.3,  maxKg:1.4,  base:260, strength:0.8,  speed:1.5, nibble:0.4, depth:0.65, body:'#a8d8d0', fin:'#e88ca0', belly:'#eefaf6', pattern:'glow',   spots:['rocks','reeds'], blurb:'Not quite a fish. The logbook accepts it anyway.' },
  { id:'sprat',    name:'Copper Sprat',      rarity:0, minKg:0.1,  maxKg:0.6,  base:9,   strength:0.3,  speed:1.1, nibble:0.6, depth:0.35, body:'#c97b4a', fin:'#9a5527', belly:'#f6ddba', pattern:'plain',  spots:['dock','rocks'], blurb:'A penny-bright sprat that flashes in the shallows.' },
  { id:'bream',    name:'Velvet Bream',      rarity:1, minKg:0.5,  maxKg:2.8,  base:48,  strength:0.55, speed:0.65,nibble:0.5, depth:0.45, body:'#6a7fa8', fin:'#46587e', belly:'#dbe4f4', pattern:'scales', spots:['reeds','dock'], blurb:'Deep-bodied and soft as dusk velvet.' },
  { id:'loach',    name:'Inkfin Loach',      rarity:1, minKg:0.3,  maxKg:1.6,  base:56,  strength:0.7,  speed:1.25,nibble:0.35,depth:0.7,  body:'#4a4a5e', fin:'#23232e', belly:'#b8b8cc', pattern:'stripes',spots:['rocks','deep'], blurb:'It signs its name in ink along the slate.' },
  { id:'darter',   name:'Aurora Darter',     rarity:2, minKg:0.4,  maxKg:2.2,  base:145, strength:0.85, speed:1.6, nibble:0.25,depth:0.6,  body:'#3fae8c', fin:'#7a5fd0', belly:'#d8f6e8', pattern:'glow',   spots:['rocks','dock'], blurb:'Green fire, violet fins, gone before you blink.' },
  { id:'turtle',   name:'Copperback Turtle', rarity:3, minKg:2.0,  maxKg:9.0,  base:280, strength:1.2,  speed:0.45,nibble:0.15,depth:0.55, body:'#8a6a42', fin:'#5e4626', belly:'#e8d8ae', pattern:'plates', spots:['reeds','deep'], blurb:'A slow copper roof with a patient heart.' },
  { id:'seahorse', name:'Lantern Seahorse',  rarity:3, minKg:0.1,  maxKg:0.7,  base:340, strength:0.6,  speed:1.3, nibble:0.3, depth:0.5,  body:'#e8a13a', fin:'#c46a1e', belly:'#fdeec8', pattern:'glow',   spots:['reeds','rocks'], blurb:'A tiny lantern that swims upright to greet you.' },
  { id:'widow',    name:'Widow of the Deep', rarity:4, minKg:3.0,  maxKg:12.0, base:820, strength:1.5,  speed:1.15,nibble:0.08,depth:0.92, body:'#2e2a4a', fin:'#e8e4f4', belly:'#8a84b8', pattern:'glow',   spots:['deep'], blurb:'White fins in black water. The lake holds its breath.' },
  { id:'leviathan',name:'Old Lanternmere',   rarity:4, minKg:9.0,  maxKg:28.0, base:900, strength:1.6,  speed:0.9, nibble:0.05,depth:0.95, body:'#2e6f7e', fin:'#ffb84d', belly:'#bfe6dd', pattern:'glow',   spots:['deep'], blurb:'The lake itself, wearing scales. One perfect day finds it.' },
  { id:'comet',    name:'Comet Gar',         rarity:4, minKg:2.0,  maxKg:7.5,  base:750, strength:1.45, speed:1.7, nibble:0.1, depth:0.75, body:'#3a4a8c', fin:'#ffd76a', belly:'#dbe4ff', pattern:'glow',   spots:['rocks','deep'], blurb:'It crosses the shallows like a falling star, once a season.' },
];
const SPOTS = [
  { id:'dock',  name:'Lantern Dock', key:'1', unlock:0,   desc:'Calm water by the planks. Friendly fish, honest bites.', castX:0.42 },
  { id:'reeds', name:'Reed Beds',    key:'2', unlock:0,   desc:'Shallow and weedy. Nibblers everywhere, koi among them.', castX:0.55 },
  { id:'rocks', name:'Slate Rocks',  key:'3', unlock:350, desc:'Cold current over stone. Pike, trout and stranger things.', castX:0.66 },
  { id:'deep',  name:'The Deep Hole',key:'4', unlock:900, desc:'Black water past the drop-off. Legends keep office hours here.', castX:0.8 },
];
const RODS = [
  { id:'willow', name:'Willow Switch',    price:0,    power:1.0,  reel:1.0,  desc:'A bent branch and optimism.' },
  { id:'ash',    name:'Ashwood Rod',      price:220,  power:1.25, reel:1.2,  desc:'Straighter casts, kinder tension.' },
  { id:'carbon', name:'Carbon Lark Rod',  price:650,  power:1.5,  reel:1.45, desc:'Feather-light, sings on the cast.' },
  { id:'master', name:'Lanternmere Master',price:1600,power:1.85, reel:1.8,  desc:'Built for the fish with a name.' },
];
const LINES = [
  { id:'twine', name:'Hemp Twine',      price:0,   strength:1.0,  desc:'Snaps if you bully it.' },
  { id:'silk',  name:'Braided Silk',    price:180, strength:1.35, desc:'Forgives a surge or two.' },
  { id:'wire',  name:'Moonwire Line',   price:520, strength:1.8,  desc:'Nearly invisible, nearly unbreakable.' },
];
const BAITS = [
  { id:'crumb', name:'Bread Crumb',   price:0,   perDay:true,  rareBoost:0,    nibbleCut:0,    desc:'Free from the bakery bin. Fish tolerate it.' },
  { id:'worm',  name:'Garden Worms',  price:40,  perDay:true,  rareBoost:0.5,  nibbleCut:0.25, desc:'Honest bait. Fewer fake nibbles.' },
  { id:'moth',  name:'Lantern Moths', price:120, perDay:true,  rareBoost:1.1,  nibbleCut:0.4,  desc:'They glow faintly. Rare fish notice.' },
  { id:'lure',  name:'Comet Lure',    price:300, perDay:false, rareBoost:1.8,  nibbleCut:0.55, desc:'A tin star that never gets eaten. Yours forever.' },
];
const EXTRAS = [
  { id:'lantern', name:'Storm Lantern', price:260, desc:'Dusk lasts longer: +25% day length, every day.' },
  { id:'basket',  name:'Woven Creel',   price:200, desc:'Catches sell for +15%. Presentation matters.' },
  { id:'boat',    name:'Little Rowboat',price:1100,desc:'Reach the Deep Hole free, and +10% rare odds everywhere.' },
];
const ORDER_GIVERS = ['Mara the baker','Old Fen','Priya the ferryman','Tom the beekeeper','Sister Wren','Hob the net-mender'];
function makeOrder(rng, day) {
  const giver = ORDER_GIVERS[Math.floor(rng() * ORDER_GIVERS.length)];
  const kind = rng();
  if (kind < 0.4) {
    const sp = SPECIES[Math.floor(rng() * 9)];
    const n = 2 + Math.floor(rng() * 3);
    return { giver, kind:'species', speciesId: sp.id, need: n, have: 0,
      text: `Catch ${n} × ${sp.name}`, reward: Math.round(sp.base * n * 0.9) + 30 * day };
  } else if (kind < 0.75) {
    const n = 5 + Math.floor(rng() * 5) + day;
    return { giver, kind:'count', need: n, have: 0,
      text: `Catch ${n} fish of any kind`, reward: 60 + n * 18 + 25 * day };
  }
  const kg = 4 + Math.floor(rng() * 6) + day * 2;
  return { giver, kind:'weight', need: kg, have: 0,
    text: `Land ${kg} kg of fish in total`, reward: 90 + kg * 22 + 25 * day };
}
function speciesById(id) { return SPECIES.find(s => s.id === id); }
function rarityOf(sp) { return RARITIES[sp.rarity]; }
