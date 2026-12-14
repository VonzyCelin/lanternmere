// Lanternmere — boot, input (mouse + keyboard), the frame loop, day cycle,
// and deterministic ?shot= staging used for the entry screenshots.
'use strict';
const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const mouse = { x: W / 2, y: H / 2 };
let rodTip = { x: 470, y: 300 };
const params = new URLSearchParams(location.search);
if (params.get('seed')) G.rng = mulberry32(hashSeed(params.get('seed')));
Sound.muted = !!G.save.muted;
function startGame() {
  Sound.ensure(); Sound.uiClick();
  startDay();
  showBanner(`DAY ${G.save.day} ON LANTERNMERE`,
    `Order: ${G.order.text} (+${G.order.reward}¢) — ${G.order.giver}`, '#ffd76a', 3.2);
}
function pressAction() {
  Sound.ensure();
  if (G.overlay) return;
  if (G.phase === 'title' || G.phase === 'summary') return; // buttons handle it
  if (G.phase === 'idle') beginCharge();
  else if (G.phase === 'waiting' || G.phase === 'bite') tryHook();
  else if (G.phase === 'caught') { G.phase = 'idle'; G.lastCatch = null; G.hint = 'Hold CLICK or SPACE to charge your cast.'; }
}
function releaseAction() {
  if (G.phase === 'charging') releaseCast(rodTip);
}
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', e => {
  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  G.aimX = Math.max(0.3, Math.min(0.97, p.x / W));
});
canvas.addEventListener('pointerdown', e => {
  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  Sound.ensure();
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const b = hitboxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  input.held = true; pressAction();
});
window.addEventListener('pointerup', () => { input.held = false; releaseAction(); });
const keysDown = {};
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  keysDown[e.code] = true;
  Sound.ensure();
  if (e.code === 'Space') { e.preventDefault(); input.held = true; pressAction(); }
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.steer = -1;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.steer = 1;
  if (e.code === 'KeyB') G.overlay = G.overlay === 'shop' ? null : 'shop';
  if (e.code === 'KeyL') G.overlay = G.overlay === 'log' ? null : 'log';
  if (e.code === 'KeyC') G.overlay = G.overlay === 'craft' ? null : 'craft';
  if (e.code === 'KeyH') G.overlay = G.overlay === 'help' ? null : 'help';
  if (e.code === 'Escape') G.overlay = null;
  if (e.code === 'KeyM') { G.save.muted = Sound.toggleMute(); storeSave(G.save);
    floater(G.save.muted ? '🔇 muted' : '🔊 sound on', W / 2, 150, '#fff7e8', 26); }
  if (e.code === 'KeyP') { G.paused = !G.paused; }
  const spotKeys = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
  if (e.code in spotKeys && !G.overlay) chooseSpot(SPOTS[spotKeys[e.code]]);
  if (e.code === 'Enter' && (G.phase === 'title' || G.phase === 'summary')) startGame();
});
window.addEventListener('keyup', e => {
  keysDown[e.code] = false;
  if (e.code === 'Space') { input.held = false; releaseAction(); }
  if ((e.code === 'KeyA' || e.code === 'ArrowLeft') && input.steer < 0) input.steer = 0;
  if ((e.code === 'KeyD' || e.code === 'ArrowRight') && input.steer > 0) input.steer = 0;
});
function update(dt) {
  G.t += dt;
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt * 22);
  updateParticles(dt);
  // ambient shadows drift and turn at the edges
  for (const s of G.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x > 0.98) s.dir = -1;
    if (s.x < 0.27) s.dir = 1;
  }
  if (G.phase === 'title' || G.phase === 'summary' || G.overlay || G.paused) return;
  // the day advances while you fish
  G.dayTime += dt / G.dayLength;
  if (G.dayTime >= 1) { G.dayTime = 1; endDay(); return; }
  updateFishing(dt);
}
function draw() {
  hitboxes = [];
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  const sky = drawSkyAndLand(ctx);
  drawWater(ctx, sky);
  drawShadows(ctx);
  drawSpotProps(ctx);
  const rig = drawDockAndAngler(ctx);
  rodTip = rig.tip;
  drawHookedFish(ctx);
  drawLineAndBobber(ctx, rig.tip);
  drawParticles(ctx);
  drawFireflies(ctx);
  ctx.restore();
  drawHUD(ctx);
  drawPowerMeter(ctx);
  drawTensionMeter(ctx);
  drawBiteCue(ctx);
  drawCatchCard(ctx);
  drawBanner(ctx);
  if (G.phase === 'title' && !G.overlay) drawTitle(ctx);
  if (G.phase === 'summary' && !G.overlay) drawSummary(ctx);
  if (G.overlay === 'shop') drawShop(ctx);
  if (G.overlay === 'log') drawLog(ctx);
  if (G.overlay === 'help') drawHelp(ctx);
  if (G.overlay === 'craft') drawCrafting(ctx);
  if (G.paused) {
    ctx.fillStyle = 'rgba(8,22,36,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff7e8'; ctx.font = `800 52px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('⏸ PAUSED — press P to resume', W / 2, H / 2);
  }
}
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!G.shotMode) update(dt);
  draw();
  requestAnimationFrame(frame);
}
// ---- deterministic screenshot staging (real renders of the game's own code) ----
function stageShot(name) {
  document.body.classList.add('kiosk');
  G.shotMode = name;
  G.rng = mulberry32(hashSeed('lanternmere-shot'));
  G.save = freshSave();
  G.save.coins = 1480; G.save.day = 3;
  G.save.rod = 'carbon'; G.save.ownedRods = ['willow', 'ash', 'carbon'];
  G.save.line = 'silk'; G.save.ownedLines = ['twine', 'silk'];
  G.save.bait = 'moth'; G.save.ownedBaits = ['crumb', 'worm', 'moth'];
  G.save.extras = ['lantern', 'basket'];
  G.save.unlockedSpots = ['dock', 'reeds', 'rocks', 'deep'];
  G.save.materials = { scale: 14, fin: 6, pearl: 3 };
  G.save.crafted = { chum: 2, lure: 1, charm: 1, offering: 1 };
  G.save.active = { chum: 2, lure: 3, charm: 0 };
  G.save.bossWins = 1;
  G.save.ledger = [
    { day: 1, count: 9, kg: 8.4, coins: 640, best: 'Ember Perch' },
    { day: 2, count: 12, kg: 15.2, coins: 1180, best: 'Slate Pike' },
  ];
  const seedLog = [['minnow', 14, 0.28], ['perch', 11, 1.02], ['dace', 8, 0.74], ['trout', 9, 2.31],
    ['carp', 6, 4.12], ['pike', 4, 5.4], ['catfish', 3, 7.2], ['koi', 2, 2.9], ['eel', 1, 3.1],
    ['sprat', 7, 0.5], ['bream', 5, 2.4], ['loach', 3, 1.4], ['darter', 2, 1.9],
    ['salamander', 1, 1.1], ['seahorse', 1, 0.6]];
  for (const [id, n, best] of seedLog)
    G.save.log[id] = { count: n, bestKg: best, totalKg: best * n * 0.55, golden: id === 'koi' ? 1 : 0 };
  G.save.records = { biggestKg: 7.2, biggestName: 'Dusk Catfish', rarest: 3, bestDayCoins: 1710, totalCaught: 58, totalEarned: 5240 };
  startDay();
  G.weather = 'clear';
  G.today = { count: 7, kg: 11.84, coins: 1240, best: { speciesId: 'pike', kg: 4.62, value: 388, golden: false },
    list: [
      { speciesId: 'trout', kg: 1.84, value: 96, golden: false },
      { speciesId: 'koi', kg: 2.1, value: 402, golden: true },
      { speciesId: 'perch', kg: 0.86, value: 31, golden: false },
      { speciesId: 'carp', kg: 2.42, value: 88, golden: false },
      { speciesId: 'pike', kg: 4.62, value: 388, golden: false },
    ] };
  G.order = { giver: 'Mara the baker', kind: 'species', speciesId: 'trout', need: 3, have: 2,
    text: 'Catch 3 × Lantern Trout', reward: 210 };
  G.streak = 3;
  G.t = 12.4;
  if (name === 'cover') {
    // the leviathan boss fight at golden hour: stage 2, weak point open
    G.dayTime = 0.84; G.spot = 'deep'; G.weather = 'golden'; G.wind = 0.5;
    const sp = speciesById('leviathan');
    G.phase = 'reeling'; G.tension = 0.66;
    G.hooked = { sp, kg: 19.6, golden: false, x: 820, y: WATER_Y - 82, dist: 0.58,
      stamina: 0.62, surge: 0.6, surgeDir: 1, leapT: 0.42, leapCd: 9,
      perfectHook: true, maxTension: 0.66, fightTime: 14 };
    initBossFight(G.hooked);
    G.hooked.maxStamina = 1.15; G.hooked.bossStage = 2; G.hooked.weakT = 1.6;
    G.hint = 'HOLD click/SPACE to reel · release when tension spikes · A/D to follow surges';
    spawnSplash(790, WATER_Y + 36, 30, 1.15);
    spawnSplash(884, WATER_Y + 40, 16, 0.8);
    G.ripples.push({ x: 836, y: WATER_Y + 42, age: 0.35, life: 1.4 });
    G.ripples.push({ x: 790, y: WATER_Y + 38, age: 0.7, life: 1.4 });
    for (let i = 0; i < 14; i++) updateParticles(0.016);
  } else if (name === 'help') {
    G.dayTime = 0.3; G.spot = 'dock'; G.overlay = 'help'; G.phase = 'idle';
  } else if (name === 'title') {
    G.dayTime = 0.14; G.phase = 'title'; G.overlay = null;
  } else if (name === 'craft') {
    G.dayTime = 0.42; G.spot = 'dock'; G.overlay = 'craft';
    G.bobber = { x: 720, y: WATER_Y + 60, dip: 0 }; G.phase = 'waiting';
  } else if (name === 'shop') {
    G.dayTime = 0.42; G.spot = 'dock'; G.overlay = 'shop'; shopTab = 'rods';
    G.bobber = { x: 720, y: WATER_Y + 60, dip: 0 }; G.phase = 'waiting';
  } else if (name === 'log') {
    G.dayTime = 0.3; G.spot = 'reeds'; G.overlay = 'log';
    G.bobber = { x: 760, y: WATER_Y + 70, dip: 0.3 }; G.phase = 'waiting';
  } else if (name === 'dusk') {
    G.dayTime = 0.94; G.spot = 'dock'; G.weather = 'rain';
    G.phase = 'bite'; G.biteTimer = 0.7;
    G.bobber = { x: 812, y: WATER_Y + 58, dip: 1 };
    G.pendingSpecies = speciesById('eel');
    G.hint = 'BITE! Click or press SPACE NOW to hook it!';
    spawnSplash(812, WATER_Y + 58, 18, 0.9);
    G.ripples.push({ x: 812, y: WATER_Y + 62, age: 0.3, life: 1.2 });
    for (let i = 0; i < 30; i++) updateParticles(0.016);
  }
  draw();
}
seedShadows();
G.dayTime = 0.14;
if (params.get('shot')) stageShot(params.get('shot'));
requestAnimationFrame(frame);
