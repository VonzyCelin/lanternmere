// Lanternmere — seeded RNG, persistent save, day state, economy and records.
'use strict';
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const SAVE_KEY = 'lanternmere-save-v1';
function freshSave() {
  return {
    coins: 60, day: 1, rod: 'willow', line: 'twine', bait: 'crumb',
    ownedRods: ['willow'], ownedLines: ['twine'], ownedBaits: ['crumb'],
    extras: [], unlockedSpots: ['dock', 'reeds'],
    materials: { scale: 0, fin: 0, pearl: 0 },   // crafting parts from catches
    crafted: { chum: 0, lure: 0, charm: 0, offering: 0 },
    active: { chum: 0, lure: 0, charm: 0 },      // casts of effect remaining
    bossWins: 0, ledger: [],                     // last 5 days: {day,count,kg,coins,best}
    log: {},           // speciesId -> {count, bestKg, totalKg, golden}
    records: { biggestKg: 0, biggestName: '', rarest: -1, bestDayCoins: 0, totalCaught: 0, totalEarned: 0 },
    muted: false,
  };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const s = Object.assign(freshSave(), JSON.parse(raw));
    const f = freshSave(); // merge nested fields so old saves gain crafting/ledger
    s.materials = Object.assign(f.materials, s.materials);
    s.crafted = Object.assign(f.crafted, s.crafted);
    s.active = Object.assign(f.active, s.active);
    if (!Array.isArray(s.ledger)) s.ledger = [];
    return s;
  } catch (e) { return freshSave(); }
}
function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
}
// The live game state. phase drives the fishing loop; overlay is a panel on top.
const G = {
  save: loadSave(),
  rng: Math.random,
  phase: 'title',        // title | idle | charging | casting | waiting | bite | reeling | caught | summary
  overlay: null,         // null | shop | log | help
  spot: 'dock',
  dayTime: 0.08,         // 0 dawn .. 1 dusk
  dayLength: 300,        // seconds of fishing per day
  weather: 'clear',      // clear | breeze | rain | golden
  wind: 0,               // -1..1, drifts the cast sideways
  bossPending: false,    // a Lantern Offering is sinking at the Deep Hole
  castEffects: null,     // crafted effects active for the current cast
  aimX: 0.55,            // mouse aim, fraction of width
  power: 0, powerDir: 1,
  castT: 0, castFrom: null, castTo: null,
  bobber: null,          // {x, y, dip}
  shadows: [],           // ambient fish silhouettes under the surface
  particles: [], ripples: [], floaters: [],
  waitTimer: 0, nibbleTimer: 0, biteTimer: 0, hooked: null,
  tension: 0, fishDist: 0, fishStamina: 1, fishDir: 0, surgeTimer: 0,
  streak: 0, bestStreak: 0,
  today: null,           // {count, kg, coins, list:[{speciesId,kg,value,golden}], best}
  order: null, orderDone: false,
  banner: null,          // {title, sub, color, t, dur}
  hint: '', shake: 0, t: 0, paused: false,
  lastCatch: null, summary: null, shotMode: null,
};
function rodOf()  { return RODS.find(r => r.id === G.save.rod); }
function lineOf() { return LINES.find(l => l.id === G.save.line); }
function baitOf() { return BAITS.find(b => b.id === G.save.bait); }
function spotOf() { return SPOTS.find(s => s.id === G.spot); }
function hasExtra(id) { return G.save.extras.includes(id); }
function startDay() {
  G.dayTime = 0.04;
  G.dayLength = 300 * (hasExtra('lantern') ? 1.25 : 1);
  const weathers = ['clear', 'clear', 'breeze', 'golden', 'rain'];
  G.weather = weathers[Math.floor(G.rng() * weathers.length)];
  G.wind = (G.rng() * 2 - 1) * (G.weather === 'breeze' ? 1 : 0.35);
  G.bossPending = false;
  G.today = { count: 0, kg: 0, coins: 0, list: [], best: null };
  G.order = makeOrder(G.rng, G.save.day); G.orderDone = false;
  G.streak = 0; G.phase = 'idle'; G.overlay = null; G.hooked = null; G.bobber = null;
  G.hint = 'Hold CLICK or SPACE to charge your cast — release in the green!';
  seedShadows();
}
function seedShadows() {
  G.shadows = [];
  for (let i = 0; i < 9; i++) {
    G.shadows.push({
      x: 0.3 + G.rng() * 0.65, y: 0.66 + G.rng() * 0.26,
      size: 14 + G.rng() * 30, dir: G.rng() < 0.5 ? -1 : 1,
      speed: 0.008 + G.rng() * 0.02, wob: G.rng() * 6.28,
      species: SPECIES[Math.floor(G.rng() * SPECIES.length)],
    });
  }
}
function todayValue() { return G.today ? G.today.coins : 0; }
function fmtCoins(n) { return Math.round(n).toLocaleString('en-US'); }
function fmtKg(kg) { return kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toFixed(2) + ' kg'; }
function clockLabel() {
  // dayTime 0..1 maps to 05:40 .. 20:10
  const mins = 340 + G.dayTime * 870;
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function dayPartLabel() {
  const t = G.dayTime;
  if (t < 0.12) return 'Dawn';
  if (t < 0.38) return 'Morning';
  if (t < 0.58) return 'Midday';
  if (t < 0.8) return 'Afternoon';
  if (t < 0.93) return 'Golden hour';
  return 'Dusk';
}
function recordCatch(sp, kg, value, golden) {
  const log = G.save.log[sp.id] || (G.save.log[sp.id] = { count: 0, bestKg: 0, totalKg: 0, golden: 0 });
  const isNew = log.count === 0;
  log.count++; log.totalKg += kg; if (golden) log.golden++;
  const isRecord = kg > log.bestKg; if (isRecord) log.bestKg = kg;
  const rec = G.save.records;
  rec.totalCaught++; rec.totalEarned += value;
  if (kg > rec.biggestKg) { rec.biggestKg = kg; rec.biggestName = sp.name; }
  if (sp.rarity > rec.rarest) rec.rarest = sp.rarity;
  G.today.count++; G.today.kg += kg; G.today.coins += value;
  G.today.list.push({ speciesId: sp.id, kg, value, golden });
  if (!G.today.best || value > G.today.best.value)
    G.today.best = { speciesId: sp.id, kg, value, golden };
  // villager order progress
  let orderPaid = 0;
  if (G.order && !G.orderDone) {
    if (G.order.kind === 'species' && G.order.speciesId === sp.id) G.order.have++;
    if (G.order.kind === 'count') G.order.have++;
    if (G.order.kind === 'weight') G.order.have = Math.round((G.order.have + kg) * 100) / 100;
    if (G.order.have >= G.order.need) {
      G.orderDone = true; orderPaid = G.order.reward;
      G.save.coins += orderPaid; G.today.coins += orderPaid;
    }
  }
  storeSave(G.save);
  return { isNew, isRecord, orderPaid };
}
function endDay() {
  const rec = G.save.records;
  if (G.today.coins > rec.bestDayCoins) rec.bestDayCoins = G.today.coins;
  G.summary = {
    day: G.save.day, count: G.today.count, kg: G.today.kg, coins: G.today.coins,
    best: G.today.best, orderDone: G.orderDone, order: G.order,
    streak: G.bestStreak,
  };
  G.save.ledger.push({ day: G.save.day, count: G.today.count,
    kg: Math.round(G.today.kg * 100) / 100, coins: G.today.coins,
    best: G.today.best ? speciesById(G.today.best.speciesId).name : '—' });
  G.save.ledger = G.save.ledger.slice(-5); // the five-day ledger
  G.save.day++;
  // per-day baits are eaten by the lake overnight; the Comet Lure is forever
  if (baitOf().perDay && G.save.bait !== 'crumb') {
    G.save.ownedBaits = G.save.ownedBaits.filter(b => b !== G.save.bait);
    G.save.bait = 'crumb';
  }
  storeSave(G.save);
  G.phase = 'summary'; G.hooked = null; G.bobber = null;
  Sound.fanfare();
}
