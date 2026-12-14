// Lanternmere — the leviathan boss fight: Old Lanternmere in three stages
// (The Stirring, Lantern Fury, Last Light) with glowing weak-point windows,
// plus the Lantern Offering summon at the Deep Hole.
'use strict';
const BOSS_STAGES = [
  { name: 'The Stirring',  pull: 1.0,  surgeRate: 1.0, tensionGain: 1.0,  staminaDrain: 1.0 },
  { name: 'Lantern Fury',  pull: 1.35, surgeRate: 1.6, tensionGain: 1.15, staminaDrain: 1.15 },
  { name: 'Last Light',    pull: 1.6,  surgeRate: 2.0, tensionGain: 1.3,  staminaDrain: 1.7 },
];
const BOSS_IDLE = { pull: 1, surgeRate: 1, tensionGain: 1, staminaDrain: 1 };
function initBossFight(h) {
  h.isBoss = true;
  h.bossStage = 1;
  h.stamina = 2.1;            // a long fight: three stages of stamina
  h.maxStamina = h.stamina;
  h.dist = Math.max(h.dist, 0.88);
  h.weakT = 0;                // weak-point window remaining (seconds)
  h.weakCd = 3.5;             // time until the next weak point opens
  return h;
}
function bossStageFor(h) {
  const frac = h.stamina / h.maxStamina;
  return frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
}
// Called every frame while reeling; returns the stage's fight modifiers.
function updateBossFight(h, dt) {
  if (!h || !h.isBoss) return BOSS_IDLE;
  const stage = bossStageFor(h);
  if (stage !== h.bossStage) {
    h.bossStage = stage;
    G.shake = 10;
    spawnSplash(h.x, WATER_Y + 36, 44, 1.5);
    Sound.splash(true); Sound.strain();
    showBanner(`🐉 STAGE ${stage}/3 — ${BOSS_STAGES[stage - 1].name.toUpperCase()}!`,
      stage === 2 ? 'It surges harder and faster — follow every surge with A/D!'
                  : 'It is tiring: weak points drain it fast. Hold your nerve!',
      '#ffb84d', 2.4);
    h.surge = 1.2; h.surgeDir = G.rng() < 0.5 ? -1 : 1;
  }
  // weak-point windows: reel hard now for bonus stamina drain, kinder tension
  if (h.weakT > 0) {
    h.weakT -= dt;
    if (h.weakT <= 0) h.weakCd = 4.5 + G.rng() * 2.5;
  } else {
    h.weakCd -= dt;
    if (h.weakCd <= 0) {
      h.weakT = 2.2;
      floater('★ WEAK POINT — REEL!', h.x, h.y - 110, '#8fe388', 32);
      spawnSparkles(h.x, h.y, 26, 'rgba(143,227,136,');
      Sound.bite();
    }
  }
  const m = BOSS_STAGES[h.bossStage - 1];
  if (h.weakT > 0)
    return { pull: m.pull * 0.6, surgeRate: m.surgeRate,
             tensionGain: m.tensionGain * 0.45, staminaDrain: m.staminaDrain * 2.6 };
  return m;
}
// Spend a Lantern Offering: the next bite at the Deep Hole is the leviathan.
function summonLeviathan() {
  if (G.phase === 'reeling' || G.phase === 'waiting' || G.phase === 'bite') {
    showBanner('Not mid-cast!', 'Finish this cast before making an offering.', '#ff9a7a', 1.8);
    return false;
  }
  const deepOpen = G.save.unlockedSpots.includes('deep') || hasExtra('boat');
  if (!deepOpen) {
    showBanner('The Deep Hole is locked', 'Unlock spot 4 (900¢) or buy the rowboat first.', '#ff9a7a', 2.4);
    Sound.deny();
    return false;
  }
  G.overlay = null; G.spot = 'deep'; seedShadows();
  G.phase = 'waiting'; G.bossPending = true;
  G.castPower = 0.95; G.castPerfect = true; G.castEffects = consumeCastCharges();
  G.bobber = { x: 1040, y: WATER_Y + 96, dip: 0 };
  G.waitTimer = 1.6; G.nibbleTimer = 9; // no nibbles dare
  spawnSplash(1040, WATER_Y + 96, 30, 1.1);
  spawnSparkles(1040, WATER_Y + 60, 30, 'rgba(255,205,80,');
  Sound.splash(true);
  showBanner('🏮 THE OFFERING SINKS…', 'Something enormous turns below. Strike on the !', '#ffb84d', 2.6);
  G.hint = 'The water goes very quiet. Watch the bobber…';
  return true;
}
function drawBossHud(ctx, x, y, w) {
  const h = G.hooked;
  if (!h || !h.isBoss) return;
  const stage = BOSS_STAGES[h.bossStage - 1];
  ctx.fillStyle = 'rgba(40,16,8,0.88)'; rr(ctx, x - 16, y, w + 32, 40, 13); ctx.fill();
  ctx.strokeStyle = h.weakT > 0 ? '#8fe388' : '#ffb84d'; ctx.lineWidth = 2.5;
  rr(ctx, x - 16, y, w + 32, 40, 13); ctx.stroke();
  ctx.textAlign = 'center'; ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = h.weakT > 0 ? '#8fe388' : '#ffb84d';
  const pips = '●'.repeat(h.bossStage) + '○'.repeat(3 - h.bossStage);
  ctx.fillText(h.weakT > 0
    ? `★ WEAK POINT OPEN — HOLD TO REEL! (${h.weakT.toFixed(1)}s) ★`
    : `🐉 LEVIATHAN ${pips} STAGE ${h.bossStage}/3 · ${stage.name} · weak point in ${Math.max(0, h.weakCd).toFixed(0)}s`,
    W / 2, y + 27);
}
