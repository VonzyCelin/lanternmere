// Lanternmere — the fishing loop: charge & cast, nibbles and the bite window,
// the tension reel fight with surges and leaps, and landing the catch.
'use strict';
function showBanner(title, sub, color, dur) {
  G.banner = { title, sub: sub || '', color: color || '#ffd76a', t: 0, dur: dur || 2.6 };
}
function floater(text, x, y, color, size) {
  G.floaters.push({ text, x, y, color: color || '#ffd76a', size: size || 28, age: 0, life: 1.7 });
}
function beginCharge() {
  if (G.phase !== 'idle' || G.overlay) return;
  G.phase = 'charging'; G.power = 0; G.powerDir = 1;
  G.hint = 'Release in the GREEN sweet spot for a perfect cast!';
}
function releaseCast(tip) {
  if (G.phase !== 'charging') return;
  const p = G.power;
  const perfect = p > 0.72 && p < 0.9;
  const spot = spotOf();
  const reach = (0.3 + p * 0.62) * rodOf().power;
  const tx = Math.min(0.965, Math.max(0.3, spot.castX * 0.45 + reach * 0.62 + (G.aimX - 0.55) * 0.12 + (G.wind || 0) * 0.035)); // wind drifts the cast
  G.castFrom = { x: tip.x, y: tip.y };
  G.castTo = { x: tx * W, y: WATER_Y + 26 + p * 120 };
  G.castPower = p; G.castPerfect = perfect;
  G.castT = 0; G.phase = 'casting';
  Sound.cast();
  G.hint = perfect ? 'PERFECT CAST! The ripples say dinner is served…' : 'Cast away! Watch the bobber…';
  if (perfect) floater('PERFECT CAST!', G.castTo.x, WATER_Y - 60, '#8fe388', 34);
}
function landBobber() {
  G.bobber = { x: G.castTo.x, y: G.castTo.y, dip: 0 };
  G.phase = 'waiting';
  const bait = baitOf();
  const base = 2.2 + G.rng() * 4.2;
  G.castEffects = consumeCastCharges(); // crafted chum/lure/charm apply to this cast
  G.waitTimer = base / (1 + bait.rareBoost * 0.16) * (G.castPerfect ? 0.62 : 1)
    * (G.castEffects.chum ? 0.55 : 1);
  if (G.castEffects.chum) floater('🧪 chum slick!', G.bobber.x, G.bobber.y - 52, '#8fe388', 24);
  G.nibbleTimer = 0.7 + G.rng() * 1.2;
  spawnSplash(G.bobber.x, G.bobber.y, 16, 0.7);
  Sound.splash(false);
  // a curious shadow turns toward the bait
  const s = G.shadows[0];
  if (s) { s.dir = G.bobber.x / W > s.x ? 1 : -1; }
}
function pickSpecies() {
  const spot = G.spot, bait = baitOf();
  const depth = G.castPower || 0.5;
  const duskBoost = G.dayTime > 0.82 || G.dayTime < 0.1 ? 1.5 : 1;
  const pool = SPECIES.filter(sp => sp.spots.includes(spot));
  let total = 0; const weights = pool.map(sp => {
    let w = Math.pow(0.42, sp.rarity);
    const fx = G.castEffects || {};
    if (fx.lure) w *= 1 + sp.rarity * 0.5;   // Scale Lure: rarities take notice
    if (fx.chum) w *= 1 + sp.rarity * 0.3;   // Chum Slick draws the big shadows
    w *= 1 + bait.rareBoost * sp.rarity * 0.55;
    if (hasExtra('boat')) w *= 1 + sp.rarity * 0.06;
    w *= duskBoost ** (sp.rarity >= 2 ? 1 : 0.25);
    const depthFit = 1 - Math.min(0.75, Math.abs(depth - sp.depth) * 1.15);
    w *= depthFit;
    if (G.castPerfect) w *= 1 + sp.rarity * 0.22;
    if (G.weather === 'rain' && sp.rarity >= 1) w *= 1.25;
    if (G.weather === 'golden' && sp.rarity >= 2) w *= 1.3;
    total += w; return w;
  });
  let roll = G.rng() * total;
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[0];
}
function startBite() {
  G.phase = 'bite';
  G.biteTimer = 0.85; // hook window, seconds
  G.pendingSpecies = G.bossPending ? speciesById('leviathan') : pickSpecies();
  G.bossPending = false;
  if (G.bobber) G.bobber.dip = 1;
  spawnSplash(G.bobber.x, G.bobber.y, 12, 0.8);
  Sound.bite();
  G.hint = 'BITE! Click or press SPACE NOW to hook it!';
}
function tryHook() {
  if (G.phase === 'waiting') {
    // struck at a nibble: scare the fish off
    floater('Too soon!', G.bobber.x, G.bobber.y - 56, '#ff9a7a', 30);
    Sound.escape(); endCast('You struck at a nibble — the fish bolted. Patience…');
    return;
  }
  if (G.phase !== 'bite') return;
  const sp = G.pendingSpecies;
  const sizeFrac = Math.pow(G.rng(), 1.6);
  const kg = sp.minKg + (sp.maxKg - sp.minKg) * sizeFrac;
  const golden = G.rng() < (0.035 + sp.rarity * 0.004) * (G.castEffects && G.castEffects.charm ? 4 : 1); // Glowpearl Charm
  G.hooked = {
    sp, kg, golden,
    x: G.bobber.x, y: G.bobber.y + 14,
    dist: 0.55 + (G.castPower || 0.5) * 0.4, // 0 at dock .. 1 far
    stamina: 0.55 + sp.strength * 0.5 + kg / sp.maxKg * 0.35,
    surge: 0, surgeDir: 1, leapT: 0, leapCd: 1.6 + G.rng() * 2,
    perfectHook: G.biteTimer > 0.62, maxTension: 0, fightTime: 0,
  };
  if (sp.id === 'leviathan') initBossFight(G.hooked); // the three-stage boss fight
  G.phase = 'reeling'; G.tension = 0.32;
  G.surgeTimer = 1.1 + G.rng();
  spawnSplash(G.hooked.x, WATER_Y + 30, 26, 1.1);
  Sound.hook();
  if (G.hooked.isBoss) showBanner('🐉 OLD LANTERNMERE RISES!', 'Stage 1/3 · The Stirring — reel the weak points, survive the fury!', '#ffb84d', 2.8);
  else showBanner('HOOKED!', G.hooked.perfectHook ? 'Perfect hook — bonus value if you land it clean!' : 'Hold to reel, release to ease the tension!', '#8fe388', 1.7);
  G.hint = 'HOLD click/SPACE to reel · release when tension spikes · A/D to follow surges';
}
function endCast(msg) {
  G.phase = 'idle'; G.bobber = null; G.hooked = null; G.tension = 0;
  G.hint = msg || 'Hold CLICK or SPACE to charge your cast.';
}
function loseFish(reason) {
  const sp = G.hooked ? G.hooked.sp : null;
  if (G.hooked) spawnSplash(G.hooked.x, WATER_Y + 34, 30, 1.2);
  G.streak = 0;
  if (reason === 'snap') { Sound.snap(); showBanner('LINE SNAPPED!', sp ? `The ${sp.name} took your tackle and your dignity.` : '', '#ff8a6a', 2.4); }
  else { Sound.escape(); showBanner(G.hooked && G.hooked.isBoss ? 'THE LEVIATHAN DIVES…' : 'IT GOT AWAY…',
    sp ? `The ${sp.name} slipped the hook. Craft another offering and try again.` : '', '#ff9a7a', 2.4); }
  endCast('Gone. Shake it off — cast again. (B shop · L logbook)');
}
function landFish() {
  const h = G.hooked, sp = h.sp;
  const sizeBonus = 0.7 + (h.kg / sp.maxKg) * 0.9;
  let value = sp.base * sizeBonus * (h.golden ? 5 : 1);
  if (h.perfectHook) value *= 1.25;
  if (h.maxTension < 0.55) value *= 1.15; // clean fight
  G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
  const streakMult = 1 + Math.min(0.5, (G.streak - 1) * 0.06);
  value *= streakMult;
  if (hasExtra('basket')) value *= 1.15;
  if (h.isBoss) { value += 500; G.save.bossWins++; } // leviathan bounty
  value = Math.max(2, Math.round(value));
  G.save.coins += value;
  const res = recordCatch(sp, h.kg, value, h.golden);
  const parts = grantMaterials(sp, h.kg, h.golden, h.isBoss); // scales/fins/pearls for crafting
  G.lastCatch = { sp, kg: h.kg, value, golden: h.golden, ...res, streak: G.streak,
    perfectHook: h.perfectHook, parts, boss: !!h.isBoss };
  G.phase = 'caught'; G.caughtT = 0; G.hooked = null; G.bobber = null; G.tension = 0;
  spawnSplash(392, WATER_Y + 8, 22, 0.9);
  spawnSparkles(392, 300, sp.rarity >= 3 || h.golden ? 42 : 20,
    h.golden ? 'rgba(255,205,80,' : undefined);
  if (sp.rarity >= 3) G.shake = 9;
  Sound.catchJingle(sp.rarity); Sound.coin();
  G.hint = 'Click or press SPACE to cast again · B shop · L logbook';
}
const input = { held: false, steer: 0 };
function updateFishing(dt) {
  const h = G.hooked;
  switch (G.phase) {
    case 'charging': {
      G.power += G.powerDir * dt * 1.15;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    }
    case 'casting': {
      G.castT += dt * 1.55;
      if (G.castT >= 1) { G.castT = 1; landBobber(); }
      break;
    }
    case 'waiting': {
      G.waitTimer -= dt; G.nibbleTimer -= dt;
      if (G.bobber) G.bobber.dip = Math.max(0, G.bobber.dip - dt * 5);
      if (G.nibbleTimer <= 0 && G.waitTimer > 0.55) {
        // fake nibble — unless good bait talks them out of it
        if (G.rng() > baitOf().nibbleCut + (G.castEffects && G.castEffects.lure ? 0.35 : 0)) {
          if (G.bobber) G.bobber.dip = 0.55;
          G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 4, age: 0, life: 0.9 });
          Sound.nibble();
          floater('nibble…', G.bobber.x, G.bobber.y - 44, 'rgba(220,240,250,1)', 21);
        }
        G.nibbleTimer = 0.8 + G.rng() * 1.5;
      }
      if (G.waitTimer <= 0) startBite();
      break;
    }
    case 'bite': {
      G.biteTimer -= dt;
      if (G.bobber) G.bobber.dip = 1;
      if (G.biteTimer <= 0) {
        floater('Too late!', G.bobber.x, G.bobber.y - 56, '#ff9a7a', 30);
        Sound.escape(); G.streak = 0;
        endCast('It spat the bait and left. Watch for the ! and strike fast.');
      }
      break;
    }
    case 'reeling': {
      if (!h) break;
      h.fightTime += dt;
      const rod = rodOf(), line = lineOf();
      const boss = updateBossFight(h, dt); // stage modifiers + weak-point windows
      G.surgeTimer -= dt;
      if (G.surgeTimer <= 0) {
        h.surge = 0.65 + G.rng() * 0.75;
        h.surgeDir = G.rng() < 0.5 ? -1 : 1;
        G.surgeTimer = (1.5 + G.rng() * 1.6) / h.sp.speed / boss.surgeRate;
        if (h.sp.rarity >= 2) floater(h.surgeDir < 0 ? '◀ SURGE!' : 'SURGE! ▶', h.x, h.y - 84, '#ffb84d', 27);
      }
      h.surge = Math.max(0, h.surge - dt * 1.15);
      const follow = input.steer === h.surgeDir && h.surge > 0.15 ? 0.45 : 1;
      const pull = h.sp.strength * (0.34 + h.surge * 0.85) * follow * boss.pull;
      if (input.held) {
        G.tension += (0.34 + pull) * dt / line.strength * boss.tensionGain;
        h.dist -= dt * 0.16 * rod.reel * (h.stamina < 0.35 ? 1.5 : 1);
        h.stamina -= dt * 0.11 * rod.reel * boss.staminaDrain;
        if (Math.random() < dt * 16) Sound.reelClick();
      } else {
        G.tension -= dt * 0.85;
        h.dist += dt * 0.045 * h.sp.strength * (0.5 + h.surge);
        h.stamina = Math.min(1.4, h.stamina + dt * 0.03);
      }
      G.tension = Math.max(0, Math.min(1.12, G.tension));
      h.maxTension = Math.max(h.maxTension, G.tension);
      if (G.tension > 0.8 && Math.random() < dt * 3) Sound.strain();
      // fish position: distance maps to x, thrashing near the surface
      const targetX = lerp(392, 1160, Math.max(0, Math.min(1, h.dist)));
      h.x += (targetX - h.x) * Math.min(1, dt * 3.2) + h.surgeDir * h.surge * 46 * dt;
      h.x = Math.max(360, Math.min(1210, h.x));
      h.leapCd -= dt;
      if (h.leapCd <= 0 && h.stamina > 0.25) {
        h.leapT = 0.0001; h.leapCd = 2 + G.rng() * 2.6 / h.sp.speed;
        spawnSplash(h.x, WATER_Y + 36, 20, 1);
        Sound.splash(true);
      }
      if (h.leapT > 0) {
        h.leapT += dt * 1.5;
        if (h.leapT >= 1) { h.leapT = 0; spawnSplash(h.x + 40, WATER_Y + 36, 24, 1.1); Sound.splash(true); }
      }
      const baseY = WATER_Y + 44 + Math.sin(G.t * 5.2) * 7;
      h.y = h.leapT > 0 ? baseY - Math.sin(h.leapT * Math.PI) * 168 : baseY;
      if (h.stamina <= 0) h.dist -= dt * 0.22; // spent fish comes to hand
      if (G.tension >= 1.1) { loseFish('snap'); break; }
      if (h.dist > 1.06) { loseFish('escape'); break; }
      if (h.dist <= 0.015) { landFish(); break; }
      break;
    }
    case 'caught': {
      G.caughtT = (G.caughtT || 0) + dt;
      break;
    }
  }
}
function drawHookedFish(ctx) {
  const h = G.hooked;
  if (G.phase === 'reeling' && h) {
    const size = 66 + (h.kg / h.sp.maxKg) * 88 + h.sp.rarity * 8;
    const leaping = h.leapT > 0;
    if (!leaping) {
      // thrashing silhouette + wake at the surface
      drawFishShape(ctx, h.x, h.y + 16, size, h.sp,
        { flip: h.surgeDir < 0, alpha: 0.55, wagSpeed: 13, golden: h.golden });
      ctx.strokeStyle = 'rgba(240,252,255,0.75)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(h.x, WATER_Y + 40, size * 0.52, 13, 0, 0, 7); ctx.stroke();
      if (Math.random() < 0.35) spawnSplash(h.x + (Math.random() - 0.5) * size, WATER_Y + 38, 3, 0.55);
    } else {
      const rot = lerp(-0.75, 0.85, h.leapT) * (h.surgeDir < 0 ? -1 : 1);
      drawFishShape(ctx, h.x, h.y, size, h.sp,
        { flip: h.surgeDir < 0, rot, wagSpeed: 16, golden: h.golden });
    }
  }
  if (G.phase === 'caught' && G.lastCatch) {
    const c = G.lastCatch;
    const size = 118 + (c.kg / c.sp.maxKg) * 120 + c.sp.rarity * 10;
    const y = 318 + Math.sin(G.t * 3) * 5;
    drawFishShape(ctx, 392, y, size, c.sp, { wagSpeed: 9, golden: c.golden, rot: Math.sin(G.t * 2.2) * 0.08 });
  }
}
