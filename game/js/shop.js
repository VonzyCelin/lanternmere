// Lanternmere — the tackle shop, the catch logbook / collection book,
// the help overlay, the title screen and the end-of-day summary.
'use strict';
function shopRow(ctx, x, y, w, item, state, action) {
  // state: 'equipped' | 'owned' | 'buy' | 'cant'
  ctx.fillStyle = state === 'equipped' ? 'rgba(46,125,79,0.5)' : 'rgba(255,255,255,0.07)';
  rr(ctx, x, y, w, 62, 12); ctx.fill();
  ctx.strokeStyle = state === 'equipped' ? '#8fe388' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2; rr(ctx, x, y, w, 62, 12); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff7e8'; ctx.font = `800 21px ${FONT}`;
  ctx.fillText(item.name, x + 16, y + 27);
  ctx.fillStyle = '#b9d4e2'; ctx.font = `600 16px ${FONT}`;
  ctx.fillText(item.desc, x + 16, y + 50);
  const label = state === 'equipped' ? '✓ EQUIPPED'
    : state === 'owned' ? 'EQUIP'
    : state === 'cant' ? `${item.price}¢ — need more`
    : `BUY · ${item.price}¢`;
  button(ctx, x + w - 196, y + 10, 182, 42, label, {
    size: 17, disabled: state === 'equipped' || state === 'cant',
    base: state === 'buy' ? '#2e7d4f' : undefined, action,
  });
}
function buyOrEquip(kind, item) {
  const save = G.save;
  const ownedKey = { rod: 'ownedRods', line: 'ownedLines', bait: 'ownedBaits' }[kind];
  if (kind === 'extra') {
    if (save.coins < item.price) { Sound.deny(); return; }
    save.coins -= item.price; save.extras.push(item.id);
    if (item.id === 'boat' && !save.unlockedSpots.includes('deep')) save.unlockedSpots.push('deep');
    Sound.buy(); showBanner(item.name + ' yours!', item.desc, '#8fe388', 2.2);
  } else if (save[ownedKey].includes(item.id)) {
    save[kind] = item.id; Sound.uiClick();
  } else {
    if (save.coins < item.price) { Sound.deny(); return; }
    save.coins -= item.price; save[ownedKey].push(item.id); save[kind] = item.id;
    Sound.buy();
  }
  storeSave(save);
}
let shopTab = 'rods';
function drawShop(ctx) {
  const x = 150, y = 52, w = 980, h = 616;
  panel(ctx, x, y, w, h, '🛒  MARA’S TACKLE SHOP');
  coinIcon(ctx, x + w - 196, y + 40, 16);
  ctx.fillStyle = '#ffd76a'; ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(fmtCoins(G.save.coins), x + w - 172, y + 51);
  ctx.fillStyle = '#bfe0ee'; ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`Today's haul so far: ${G.today ? G.today.count : 0} fish · worth ${fmtCoins(todayValue())} coins`, x + 36, y + 84);
  const tabs = [['rods', '🎣 Rods'], ['lines', '🧵 Lines'], ['baits', '🪱 Baits'], ['extras', '🏮 Extras']];
  tabs.forEach(([id, label], i) => {
    button(ctx, x + 36 + i * 196, y + 100, 184, 46, label, {
      size: 20, base: shopTab === id ? '#e8833a' : undefined,
      action: () => { shopTab = id; Sound.uiClick(); },
    });
  });
  const lists = { rods: RODS, lines: LINES, baits: BAITS, extras: EXTRAS };
  const kindOf = { rods: 'rod', lines: 'line', baits: 'bait', extras: 'extra' };
  const items = lists[shopTab], kind = kindOf[shopTab];
  items.forEach((item, i) => {
    let state;
    if (kind === 'extra') state = hasExtra(item.id) ? 'equipped' : (G.save.coins >= item.price ? 'buy' : 'cant');
    else if (G.save[kind] === item.id) state = 'equipped';
    else if (G.save[{ rod: 'ownedRods', line: 'ownedLines', bait: 'ownedBaits' }[kind]].includes(item.id)) state = 'owned';
    else state = G.save.coins >= item.price || item.price === 0 ? 'buy' : 'cant';
    const label = kind === 'extra' && state === 'equipped' ? { ...item } : item;
    shopRow(ctx, x + 36, y + 164 + i * 76, w - 72, label, state, () => buyOrEquip(kind, item));
  });
  ctx.fillStyle = 'rgba(255,248,226,0.1)'; rr(ctx, x + 36, y + 478, w - 72, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,0.45)'; ctx.lineWidth = 2; rr(ctx, x + 36, y + 478, w - 72, 52, 12); ctx.stroke();
  ctx.fillStyle = '#ffe3c2'; ctx.font = `italic 700 18px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('💬 Mara says: “Dusk wakes the rare ones, love. And never strike at a nibble.”', x + w / 2, y + 510);
  ctx.fillStyle = '#9fc4d8'; ctx.font = `600 17px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('Baits (except the Comet Lure) last one day · press C for the crafting workbench · B or ✕ to close', x + w / 2, y + h - 66);
  button(ctx, x + w / 2 - 110, y + h - 52, 220, 42, '✕ Back to the lake', {
    size: 18, action: () => { G.overlay = null; Sound.uiClick(); },
  });
}
function drawLog(ctx) {
  const x = 96, y = 44, w = 1088, h = 632;
  panel(ctx, x, y, w, h, '📖  THE LANTERNMERE LOGBOOK');
  const found = SPECIES.filter(sp => G.save.log[sp.id] && G.save.log[sp.id].count > 0).length;
  ctx.fillStyle = '#bfe0ee'; ctx.font = `700 19px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`Species discovered ${found} / ${SPECIES.length} · lifetime catches ${G.save.records.totalCaught} · biggest ${G.save.records.biggestName || '—'} ${G.save.records.biggestKg ? fmtKg(G.save.records.biggestKg) : ''} · best day ${fmtCoins(G.save.records.bestDayCoins)}¢`, x + w / 2, y + 82);
  const cols = 5, cw = (w - 72) / cols, ch = 104; // 20 species, 4 rows
  SPECIES.forEach((sp, i) => {
    const cx = x + 36 + (i % cols) * cw, cy = y + 96 + Math.floor(i / cols) * (ch + 8);
    const log = G.save.log[sp.id];
    const known = log && log.count > 0;
    const r = rarityOf(sp);
    ctx.fillStyle = known ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.28)';
    rr(ctx, cx, cy, cw - 14, ch, 14); ctx.fill();
    ctx.strokeStyle = known ? r.color : 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2.4;
    rr(ctx, cx, cy, cw - 14, ch, 14); ctx.stroke();
    if (known) drawFishShape(ctx, cx + (cw - 14) / 2, cy + 30, 74, sp, { wagSpeed: 3.4, phase: i * 1.7, golden: log.golden > 0 });
    else drawFishShape(ctx, cx + (cw - 14) / 2, cy + 30, 74, sp, { alpha: 0.16, wagSpeed: 2, phase: i });
    ctx.textAlign = 'center';
    ctx.fillStyle = known ? '#fff7e8' : '#7d95a5'; ctx.font = `800 15.5px ${FONT}`;
    ctx.fillText(known ? sp.name : '??? undiscovered', cx + (cw - 14) / 2, cy + 64);
    ctx.fillStyle = r.color; ctx.font = `800 14.5px ${FONT}`;
    ctx.fillText(`${'★'.repeat(r.stars)} ${r.label}`, cx + (cw - 14) / 2, cy + 82);
    ctx.fillStyle = '#b9d4e2'; ctx.font = `600 12.5px ${FONT}`;
    const shortSpot = { dock: 'Dock', reeds: 'Reeds', rocks: 'Rocks', deep: 'Deep Hole' };
    ctx.fillText(known ? `×${log.count} · best ${fmtKg(log.bestKg)}${log.golden ? ` · ★${log.golden} golden` : ''}`
      : `try: ${sp.spots.map(s => shortSpot[s]).join(' / ')}`, cx + (cw - 14) / 2, cy + 98);
  });
  // today's worth strip
  const sy = y + h - 72;
  ctx.fillStyle = 'rgba(232,131,58,0.24)'; rr(ctx, x + 36, sy - 26, w - 72, 62, 12); ctx.fill();
  ctx.fillStyle = '#ffe3c2'; ctx.font = `800 19px ${FONT}`; ctx.textAlign = 'center';
  const best = G.today && G.today.best;
  ctx.fillText(`🪣 Livewell today (day ${G.save.day}): ${G.today ? G.today.count : 0} fish · ${G.today ? G.today.kg.toFixed(2) : '0.00'} kg · worth ${fmtCoins(todayValue())} coins${best ? ` · best: ${speciesById(best.speciesId).name} ${fmtKg(best.kg)} (${best.value}¢)` : ''}`, x + w / 2, sy);
  ctx.fillStyle = '#bfe0ee'; ctx.font = `700 16px ${FONT}`;
  const led = (G.save.ledger || []).slice(-5);
  ctx.fillText(led.length ? '📒 Five-day ledger:  ' + led.map(d => `D${d.day} ${d.count}🐟 ${d.kg}kg ${fmtCoins(d.coins)}¢`).join('   ·   ')
    : '📒 Five-day ledger fills in as days are tallied.', x + w / 2, sy + 26);
  button(ctx, x + w - 74, y + 18, 52, 42, '✕', { size: 20, action: () => { G.overlay = null; Sound.uiClick(); } });
}
function drawHelp(ctx) {
  const x = 140, y = 44, w = 1000, h = 632;
  panel(ctx, x, y, w, h, '❓  HOW TO FISH LANTERNMERE');
  const lines = [
    ['🎯 CAST', 'Hold CLICK or SPACE — the power meter sweeps. Release in the green sweet spot for a perfect cast (faster bites, rarer fish). Mouse aim and wind nudge where the bobber lands.'],
    ['👀 WAIT', 'Fish shadows circle your bobber. Little dips are fake nibbles — striking early scares the fish off. Better bait means fewer fakes.'],
    ['❗ HOOK', 'When the red ! pops and the bobber plunges, click or press SPACE within a heartbeat. Early in the window = perfect hook, +25% value.'],
    ['🎣 REEL', 'HOLD to reel, RELEASE when tension nears the red or the line snaps. Follow surges with A/D or ←/→. A spent fish (empty stamina) comes in easily.'],
    ['🗺 SPOTS', 'Keys 1–4: Lantern Dock, Reed Beds, Slate Rocks, The Deep Hole. Each holds different species; the last two unlock with coins.'],
    ['🛒 SHOP [B]', 'Rods reel faster, lines forgive tension, baits lure rarities, extras lengthen the day. Catches sell instantly; streaks multiply value.'],
    ['🧪 CRAFT [C]', 'Every catch drops scales, fins and glowpearls. Craft chum, a scale lure and a golden charm — or a Lantern Offering to summon the leviathan at the Deep Hole.'],
    ['🐉 BOSS', 'Old Lanternmere fights in 3 stages: stirring, fury, last light. Reel hard on the glowing WEAK POINT windows; land it for a +500¢ bounty and a hoard of pearls.'],
    ['📜 ORDERS', 'A villager order each day pays a bonus. Dusk and dawn wake the rare fish. When the sun sets, the day is tallied into the five-day ledger — then a new dawn.'],
    ['⌨ KEYS', 'SPACE/click cast & reel · A/D steer · 1–4 spots · B shop · C craft · L logbook · H help · M mute · P pause'],
  ];
  lines.forEach(([head, body], i) => {
    const cx = x + 40 + Math.floor(i / 5) * 490;
    const ly = y + 92 + (i % 5) * 102;
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a'; ctx.font = `800 19px ${FONT}`;
    ctx.fillText(head, cx, ly);
    ctx.fillStyle = '#e6f2f8'; ctx.font = `600 15.5px ${FONT}`;
    wrapText(ctx, body, cx, ly + 22, 440, 20);
  });
  button(ctx, x + w / 2 - 110, y + h - 56, 220, 44, '✕ Back to the lake', {
    size: 18, action: () => { G.overlay = null; Sound.uiClick(); },
  });
}
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, yy); line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,22,40,0.34)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `800 96px Georgia, "Times New Roman", serif`;
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,30,48,0.8)';
  ctx.strokeText('LANTERNMERE', W / 2, 168);
  const g = ctx.createLinearGradient(0, 84, 0, 176);
  g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#ffb84d');
  ctx.fillStyle = g; ctx.fillText('LANTERNMERE', W / 2, 168);
  ctx.font = `italic 700 29px Georgia, serif`; ctx.fillStyle = '#eaf6fb';
  ctx.lineWidth = 5; ctx.strokeText('one perfect day on the mountain lake', W / 2, 212);
  ctx.fillText('one perfect day on the mountain lake', W / 2, 212);
  // feature strip
  const feats = ['🎣 20 species to discover', '🧪 crafting workbench', '🐉 3-stage leviathan boss', '🪣 livewell & 5-day ledger'];
  ctx.font = `800 18px ${FONT}`;
  feats.forEach((f, i) => {
    const fx = W / 2 - 524 + i * 264;
    ctx.fillStyle = 'rgba(10,30,48,0.78)'; rr(ctx, fx, 240, 252, 44, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,150,0.6)'; ctx.lineWidth = 2; rr(ctx, fx, 240, 252, 44, 12); ctx.stroke();
    ctx.fillStyle = '#fff7e8'; ctx.fillText(f, fx + 126, 269);
  });
  button(ctx, W / 2 - 190, 316, 380, 72, G.save.day > 1 || G.save.records.totalCaught ? `▶  FISH DAY ${G.save.day}` : '▶  START FISHING', {
    size: 30, base: '#e8833a', color: '#f59a4d', action: () => startGame(),
  });
  button(ctx, W / 2 - 190, 404, 182, 50, '📖 Logbook', { size: 19, action: () => { G.overlay = 'log'; } });
  button(ctx, W / 2 + 8, 404, 182, 50, '❓ How to fish', { size: 19, action: () => { G.overlay = 'help'; } });
  ctx.fillStyle = 'rgba(10,30,48,0.72)'; rr(ctx, W / 2 - 500, H - 96, 1000, 44, 12); ctx.fill();
  ctx.fillStyle = '#d8ecf4'; ctx.font = `700 19px ${FONT}`;
  ctx.fillText('Hold CLICK / SPACE to cast · strike on the ! · hold to reel, release on red · B shop · C craft · L log · H help', W / 2, H - 67);
  if (G.save.records.totalCaught) {
    ctx.fillStyle = '#ffd76a'; ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`Lifetime: ${G.save.records.totalCaught} fish · ${fmtCoins(G.save.records.totalEarned)} coins earned · best day ${fmtCoins(G.save.records.bestDayCoins)}¢`, W / 2, 492);
  }
}
function drawSummary(ctx) {
  const s = G.summary; if (!s) return;
  ctx.fillStyle = 'rgba(8,18,36,0.55)'; ctx.fillRect(0, 0, W, H);
  const x = 290, y = 78, w = 700, h = 564;
  panel(ctx, x, y, w, h, `🌇  DAY ${s.day} — THE TALLY`);
  ctx.textAlign = 'center';
  const rows = [
    ['🐟 Fish caught', String(s.count)],
    ['⚖ Total weight', s.kg.toFixed(2) + ' kg'],
    ['🔥 Best streak', '×' + Math.max(1, s.streak)],
    ['📜 Villager order', s.orderDone ? '✓ complete' : 'unfinished'],
  ];
  rows.forEach(([label, val], i) => {
    const ry = y + 118 + i * 56;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)';
    rr(ctx, x + 56, ry - 34, w - 112, 48, 11); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#cfe4ee'; ctx.font = `700 23px ${FONT}`;
    ctx.fillText(label, x + 84, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff7e8'; ctx.font = `800 27px ${FONT}`;
    ctx.fillText(val, x + w - 84, ry);
  });
  if (s.best) {
    const sp = speciesById(s.best.speciesId);
    drawFishShape(ctx, x + 190, y + 396, 170, sp, { golden: s.best.golden, wagSpeed: 4 });
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a'; ctx.font = `800 21px ${FONT}`;
    ctx.fillText('BEST CATCH OF THE DAY', x + 320, y + 372);
    ctx.fillStyle = '#fff7e8'; ctx.font = `800 31px ${FONT}`;
    ctx.fillText((s.best.golden ? '★ ' : '') + sp.name, x + 320, y + 408);
    ctx.fillStyle = '#bfe0ee'; ctx.font = `700 21px ${FONT}`;
    ctx.fillText(`${fmtKg(s.best.kg)} · sold for ${s.best.value} coins`, x + 320, y + 438);
  }
  coinIcon(ctx, x + w / 2 - 150, y + 486, 21);
  ctx.fillStyle = '#ffd76a'; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`Day's worth: ${fmtCoins(s.coins)} coins`, x + w / 2 - 118, y + 500);
  button(ctx, x + w / 2 - 200, y + h - 66, 400, 54, `🌅  BEGIN DAY ${G.save.day}`, {
    size: 25, base: '#e8833a', color: '#f59a4d', action: () => startGame(),
  });
}
