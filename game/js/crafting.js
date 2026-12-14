// Lanternmere — the crafting workbench: every catch drops scales, fins and
// glowpearls; craft chum, lures and charms with real effects, or a Lantern
// Offering that summons the leviathan boss at the Deep Hole.
'use strict';
const MATERIALS = [
  { id: 'scale', name: 'Scales',    icon: '🐚' },
  { id: 'fin',   name: 'Fins',      icon: '🪶' },
  { id: 'pearl', name: 'Glowpearls', icon: '🔮' },
];
const RECIPES = [
  { id: 'chum', name: 'Chum Slick', icon: '🧪', cost: { scale: 3, fin: 1 },
    desc: 'Scatter on the water: faster bites, rarer fish drift in.',
    effect: 'next 3 casts: faster bites, rarer fish', charges: 3 },
  { id: 'lure', name: 'Scale Lure', icon: '✨', cost: { scale: 6, fin: 2 },
    desc: 'Polished scales flash. Rarities notice; nibblers back off.',
    effect: 'next 5 casts: much rarer fish, fewer fake nibbles', charges: 5 },
  { id: 'charm', name: 'Glowpearl Charm', icon: '🔮', cost: { pearl: 1, scale: 4 },
    desc: 'Tie a glowpearl to your line; the lake gilds its gifts.',
    effect: 'next 5 casts: golden-fish chance ×4', charges: 5 },
  { id: 'offering', name: 'Lantern Offering', icon: '🏮', cost: { pearl: 1, fin: 2, scale: 6 },
    desc: 'Sink it at the Deep Hole and Old Lanternmere answers.',
    effect: 'USE: summon the 3-stage leviathan boss fight', charges: 0 },
];
function recipeById(id) { return RECIPES.find(r => r.id === id); }
// Parts dropped by a landed catch — bigger, rarer, golden and boss fish give more.
function grantMaterials(sp, kg, golden, isBoss) {
  const parts = {
    scale: 1 + sp.rarity + Math.floor(kg / 3),
    fin: sp.rarity >= 1 ? 1 + (sp.rarity >= 3 ? 1 : 0) : 0,
    pearl: (sp.rarity >= 3 ? 1 : 0) + (golden ? 1 : 0) + (isBoss ? 2 : 0),
  };
  for (const m of MATERIALS) G.save.materials[m.id] += parts[m.id];
  storeSave(G.save);
  return parts;
}
function partsLabel(parts) {
  return MATERIALS.filter(m => parts[m.id] > 0)
    .map(m => `+${parts[m.id]} ${m.name.toLowerCase()}`).join(' · ') || 'no parts';
}
function canCraft(recipe) {
  return MATERIALS.every(m => G.save.materials[m.id] >= (recipe.cost[m.id] || 0));
}
function craftRecipe(id) {
  const r = recipeById(id);
  if (!canCraft(r)) { Sound.deny(); return; }
  for (const m of MATERIALS) G.save.materials[m.id] -= (r.cost[m.id] || 0);
  G.save.crafted[id]++;
  storeSave(G.save); Sound.buy();
  floater(`${r.icon} ${r.name} crafted!`, W / 2, 150, '#8fe388', 30);
}
function useCrafted(id) {
  const r = recipeById(id);
  if (G.save.crafted[id] <= 0) { Sound.deny(); return; }
  if (id === 'offering') {
    if (!summonLeviathan()) return; // only spend it if the summon happens
    G.save.crafted[id]--; storeSave(G.save);
    return;
  }
  G.save.crafted[id]--;
  G.save.active[id] += r.charges;
  storeSave(G.save); Sound.buy();
  showBanner(`${r.icon} ${r.name} active!`, r.effect, '#8fe388', 2.2);
}
// Snapshot this cast's crafted effects, then spend one charge of each.
function consumeCastCharges() {
  const fx = { chum: G.save.active.chum > 0, lure: G.save.active.lure > 0,
               charm: G.save.active.charm > 0 };
  for (const id of ['chum', 'lure', 'charm'])
    if (G.save.active[id] > 0) G.save.active[id]--;
  if (fx.chum || fx.lure || fx.charm) storeSave(G.save);
  return fx;
}
function activeSummary() {
  const a = G.save.active, bits = [];
  if (a.chum) bits.push(`chum×${a.chum}`);
  if (a.lure) bits.push(`lure×${a.lure}`);
  if (a.charm) bits.push(`charm×${a.charm}`);
  return bits.length ? bits.join(' ') : 'C to craft';
}
function drawCrafting(ctx) {
  const x = 170, y = 40, w = 940, h = 640;
  panel(ctx, x, y, w, h, '🧪  THE LANTERNMERE WORKBENCH');
  ctx.fillStyle = '#bfe0ee'; ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('Every catch drops crafting parts. Craft gear with real effects — or summon the leviathan.',
    x + w / 2, y + 80);
  // materials on hand
  MATERIALS.forEach((m, i) => {
    const mx = x + 36 + i * 220;
    ctx.fillStyle = 'rgba(255,248,226,0.12)'; rr(ctx, mx, y + 94, 204, 46, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,150,0.55)'; ctx.lineWidth = 2;
    rr(ctx, mx, y + 94, 204, 46, 12); ctx.stroke();
    ctx.fillStyle = '#fff7e8'; ctx.font = `800 21px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`${m.icon} ${m.name}: ${G.save.materials[m.id]}`, mx + 102, y + 124);
  });
  ctx.fillStyle = 'rgba(255,184,77,0.18)'; rr(ctx, x + 696, y + 94, 208, 46, 12); ctx.fill();
  ctx.strokeStyle = '#ffb84d'; rr(ctx, x + 696, y + 94, 208, 46, 12); ctx.stroke();
  ctx.fillStyle = '#ffb84d'; ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`🐉 Leviathan ×${G.save.bossWins}`, x + 800, y + 124);
  // recipe rows
  RECIPES.forEach((r, i) => {
    const ry = y + 156 + i * 104, rw = w - 72;
    const ok = canCraft(r), owned = G.save.crafted[r.id];
    ctx.fillStyle = r.id === 'offering' ? 'rgba(255,184,77,0.14)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x + 36, ry, rw, 92, 14); ctx.fill();
    ctx.strokeStyle = r.id === 'offering' ? '#ffb84d' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2; rr(ctx, x + 36, ry, rw, 92, 14); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff7e8'; ctx.font = `800 23px ${FONT}`;
    ctx.fillText(`${r.icon} ${r.name}${owned ? `  (owned ×${owned})` : ''}`, x + 56, ry + 32);
    ctx.fillStyle = '#b9d4e2'; ctx.font = `600 16px ${FONT}`;
    ctx.fillText(r.desc, x + 56, ry + 56);
    ctx.fillStyle = '#8fe388'; ctx.font = `800 16px ${FONT}`;
    ctx.fillText(r.effect, x + 56, ry + 79);
    button(ctx, x + rw - 316, ry + 14, 150, 46, ok ? '🔨 CRAFT' : 'need parts',
      { size: 18, disabled: !ok, base: ok ? '#2e7d4f' : undefined,
        action: () => craftRecipe(r.id) });
    button(ctx, x + rw - 154, ry + 14, 140, 46,
      r.id === 'offering' ? '🏮 SUMMON' : `▶ USE ×${owned}`,
      { size: 18, disabled: owned <= 0, base: owned > 0 ? '#e8833a' : undefined,
        action: () => useCrafted(r.id) });
    // cost line, green when every part is covered
    ctx.textAlign = 'right'; ctx.font = `800 15px ${FONT}`;
    const costText = MATERIALS.filter(m => r.cost[m.id])
      .map(m => `${m.icon} ${G.save.materials[m.id]}/${r.cost[m.id]}`).join('   ');
    ctx.fillStyle = ok ? '#8fe388' : '#ff9a7a';
    ctx.fillText(costText, x + rw - 166, ry + 82);
  });
  ctx.fillStyle = '#ffe3c2'; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`Active now: 🧪 ${activeSummary()}   ·   parts drop from every catch (rarer = more, golden/epic = glowpearls)`,
    x + w / 2, y + h - 62);
  button(ctx, x + w / 2 - 110, y + h - 50, 220, 40, '✕ Back to the lake',
    { size: 18, action: () => { G.overlay = null; Sound.uiClick(); } });
}
