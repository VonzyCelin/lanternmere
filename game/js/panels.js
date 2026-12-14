// Lanternmere — HUD, title screen, tackle shop, catch logbook, help and the
// end-of-day summary. All canvas-drawn; buttons register hitboxes for clicks.
'use strict';
const FONT = '"Trebuchet MS", Verdana, sans-serif';
let hitboxes = [];
function button(ctx, x, y, w, h, label, opts) {
  const o = opts || {};
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  ctx.fillStyle = o.disabled ? 'rgba(70,84,96,0.92)'
    : hover ? (o.color || '#e8833a') : (o.base || 'rgba(24,48,66,0.92)');
  rr(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = o.disabled ? 'rgba(160,175,185,0.5)' : 'rgba(255,215,150,0.85)';
  ctx.lineWidth = 2; rr(ctx, x, y, w, h, 11); ctx.stroke();
  ctx.fillStyle = o.disabled ? '#aebac2' : '#fff7e8';
  ctx.font = `800 ${o.size || 20}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  if (!o.disabled && o.action) hitboxes.push({ x, y, w, h, action: o.action });
  return hover;
}
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(8,22,36,0.55)'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#17384f'); g.addColorStop(1, '#102a3e');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#e8b23a'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 15); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd76a'; ctx.font = `800 34px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 48);
  }
}
function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5f08'; ctx.font = `800 ${r * 1.25}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1); ctx.textBaseline = 'alphabetic';
}
function drawHUD(ctx) {
  if (G.phase === 'title' || G.phase === 'summary') return;
  // top-left: day + clock + sun arc
  ctx.fillStyle = 'rgba(10,30,48,0.78)'; rr(ctx, 16, 14, 318, 86, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,0.6)'; ctx.lineWidth = 2; rr(ctx, 16, 14, 318, 86, 15); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff7e8';
  ctx.font = `800 27px ${FONT}`;
  ctx.fillText(`DAY ${G.save.day} · ${clockLabel()}`, 34, 52);
  ctx.font = `700 19px ${FONT}`; ctx.fillStyle = '#bfe0ee';
  const wLabel = { clear: 'Clear skies', breeze: 'Lake breeze', rain: 'Soft rain', golden: 'Golden light' }[G.weather]
    + (Math.abs(G.wind || 0) > 0.3 ? (G.wind > 0 ? ' →' : ' ←') : '');
  ctx.fillText(`${dayPartLabel()} · ${wLabel}`, 34, 80);
  // day progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, 242, 38, 76, 13, 6); ctx.fill();
  const dg = ctx.createLinearGradient(242, 0, 318, 0);
  dg.addColorStop(0, '#ffb37a'); dg.addColorStop(0.5, '#ffe98a'); dg.addColorStop(1, '#f28a5e');
  ctx.fillStyle = dg; rr(ctx, 242, 38, Math.max(10, 76 * G.dayTime), 13, 6); ctx.fill();
  // top-right: coins + catch count, big
  ctx.fillStyle = 'rgba(10,30,48,0.78)'; rr(ctx, W - 352, 14, 336, 86, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,0.6)'; rr(ctx, W - 352, 14, 336, 86, 15); ctx.stroke();
  coinIcon(ctx, W - 316, 46, 17);
  ctx.fillStyle = '#ffd76a'; ctx.font = `800 36px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(fmtCoins(G.save.coins), W - 290, 59);
  ctx.fillStyle = '#fff7e8'; ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillText(`🐟 × ${G.today ? G.today.count : 0}`, W - 34, 57);
  ctx.font = `700 18px ${FONT}`; ctx.fillStyle = '#bfe0ee';
  ctx.fillText(`Today: ${G.today ? G.today.count : 0} fish · ${fmtCoins(todayValue())} coins`, W - 34, 84);
  if (G.streak >= 2) {
    ctx.fillStyle = '#ffb84d'; ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`🔥 streak ×${G.streak} (+${Math.min(50, (G.streak - 1) * 6)}% value)`, W - 34, 124);
  }
  // order card, left under the clock
  if (G.order) {
    ctx.fillStyle = 'rgba(255,248,226,0.94)'; rr(ctx, 16, 112, 318, 94, 13); ctx.fill();
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2; rr(ctx, 16, 112, 318, 94, 13); ctx.stroke();
    ctx.fillStyle = '#7a5a1e'; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`📜 ${G.order.giver}'s order`, 32, 138);
    ctx.fillStyle = '#33302c'; ctx.font = `800 20px ${FONT}`;
    ctx.fillText(G.order.text, 32, 164);
    ctx.font = `800 18px ${FONT}`;
    ctx.fillStyle = G.orderDone ? '#2e7d4f' : '#b5502a';
    const prog = G.order.kind === 'weight'
      ? `${Math.min(G.order.have, G.order.need).toFixed(1)}/${G.order.need} kg`
      : `${Math.min(G.order.have, G.order.need)}/${G.order.need}`;
    ctx.fillText(G.orderDone ? '✓ PAID — thank you!' : `progress ${prog} · pays +${G.order.reward}¢`, 32, 190);
  }
  // spot tabs, bottom-left
  SPOTS.forEach((s, i) => {
    const x = 16 + i * 168, y = H - 58;
    const unlocked = G.save.unlockedSpots.includes(s.id) || (s.id === 'deep' && hasExtra('boat'));
    const active = G.spot === s.id;
    ctx.fillStyle = active ? '#e8833a' : unlocked ? 'rgba(16,42,62,0.88)' : 'rgba(50,60,70,0.85)';
    rr(ctx, x, y, 158, 44, 11); ctx.fill();
    ctx.strokeStyle = active ? '#ffd76a' : 'rgba(255,215,150,0.55)'; ctx.lineWidth = 2;
    rr(ctx, x, y, 158, 44, 11); ctx.stroke();
    ctx.fillStyle = unlocked ? '#fff7e8' : '#9fb0ba';
    ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(unlocked ? `${s.key} · ${s.name}` : `🔒 ${s.name} ${s.unlock}¢`, x + 79, y + 28);
    hitboxes.push({ x, y, w: 158, h: 44, action: () => chooseSpot(s) });
  });
  // menu buttons bottom-right
  button(ctx, W - 580, H - 58, 136, 44, '🛒 Shop [B]', { size: 16, action: () => { G.overlay = 'shop'; Sound.uiClick(); } });
  button(ctx, W - 436, H - 58, 136, 44, '🧪 Craft [C]', { size: 16, action: () => { G.overlay = 'craft'; Sound.uiClick(); } });
  button(ctx, W - 292, H - 58, 136, 44, '📖 Log [L]', { size: 16, action: () => { G.overlay = 'log'; Sound.uiClick(); } });
  button(ctx, W - 148, H - 58, 132, 44, '❓ Help [H]', { size: 16, action: () => { G.overlay = 'help'; Sound.uiClick(); } });
  // equipped tackle strip + hint line
  ctx.fillStyle = 'rgba(10,30,48,0.66)'; rr(ctx, 16, H - 100, 660, 34, 10); ctx.fill();
  ctx.fillStyle = '#d8ecf4'; ctx.font = `700 17px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`🎣 ${rodOf().name} · ${lineOf().name} · ${baitOf().name} · 🧪 ${activeSummary()}`, 30, H - 77);
  if (G.hint && !G.overlay) {
    ctx.font = `800 23px ${FONT}`; ctx.textAlign = 'center';
    const wdt = ctx.measureText(G.hint).width + 44;
    ctx.fillStyle = 'rgba(10,30,48,0.8)'; rr(ctx, W / 2 - wdt / 2, H - 156, wdt, 42, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,150,0.65)'; ctx.lineWidth = 2;
    rr(ctx, W / 2 - wdt / 2, H - 156, wdt, 42, 13); ctx.stroke();
    ctx.fillStyle = '#fff7e8'; ctx.fillText(G.hint, W / 2, H - 127);
  }
  // mini haul log, right side — what the day was worth, at a glance
  if (G.today && G.today.list.length) {
    const rows = G.today.list.slice(-5).reverse();
    const bx = W - 300, by = 140;
    ctx.fillStyle = 'rgba(10,30,48,0.72)'; rr(ctx, bx, by, 284, 44 + rows.length * 27, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,150,0.5)'; ctx.lineWidth = 2;
    rr(ctx, bx, by, 284, 44 + rows.length * 27, 13); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'left';
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText(`🪣 LIVEWELL · ${G.today.kg.toFixed(1)} kg · ${fmtCoins(todayValue())}¢`, bx + 16, by + 28);
    rows.forEach((c, i) => {
      const sp = speciesById(c.speciesId);
      ctx.fillStyle = c.golden ? '#ffd76a' : '#eaf4f8'; ctx.font = `700 17px ${FONT}`;
      ctx.fillText(`${c.golden ? '★ ' : ''}${sp.name}`, bx + 16, by + 58 + i * 27);
      ctx.textAlign = 'right'; ctx.fillStyle = '#bfe0ee';
      ctx.fillText(`${fmtKg(c.kg)} · ${c.value}¢`, bx + 268, by + 58 + i * 27);
      ctx.textAlign = 'left';
    });
  }
}
function chooseSpot(s) {
  const unlocked = G.save.unlockedSpots.includes(s.id) || (s.id === 'deep' && hasExtra('boat'));
  if (!unlocked) {
    if (G.save.coins >= s.unlock) {
      G.save.coins -= s.unlock; G.save.unlockedSpots.push(s.id);
      storeSave(G.save); Sound.buy();
      showBanner(`${s.name} unlocked!`, s.desc, '#8fe388', 2.4);
    } else {
      Sound.deny();
      showBanner('Locked spot', `${s.name} opens for ${s.unlock} coins — keep fishing!`, '#ff9a7a', 2.2);
      return;
    }
  }
  if (G.phase === 'reeling' || G.phase === 'waiting' || G.phase === 'bite') {
    showBanner('Not mid-cast!', 'Finish this cast before moving spots.', '#ff9a7a', 1.6); return;
  }
  G.spot = s.id; Sound.uiClick();
  G.hint = `${s.name}: ${s.desc}`;
  seedShadows();
}
function drawPowerMeter(ctx) {
  if (G.phase !== 'charging') return;
  const x = W / 2 - 260, y = 128, w = 520, h = 40;
  ctx.fillStyle = 'rgba(10,30,48,0.85)'; rr(ctx, x - 14, y - 44, w + 28, h + 66, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,0.7)'; ctx.lineWidth = 2; rr(ctx, x - 14, y - 44, w + 28, h + 66, 15); ctx.stroke();
  ctx.fillStyle = '#fff7e8'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — release in the green!', W / 2, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5fb6e8'); grad.addColorStop(0.55, '#8fe388');
  grad.addColorStop(0.8, '#ffd76a'); grad.addColorStop(1, '#e8452e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.save(); rr(ctx, x, y, w * G.power, h, 10); ctx.clip();
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h); ctx.restore();
  // sweet spot
  ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 4;
  rr(ctx, x + w * 0.72, y - 3, w * 0.18, h + 6, 9); ctx.stroke();
  ctx.fillStyle = '#8fe388'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText('SWEET SPOT', x + w * 0.81, y + h + 20);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w * G.power - 3, y - 6, 6, h + 12);
}
function drawTensionMeter(ctx) {
  if (G.phase !== 'reeling' || !G.hooked) return;
  const h = G.hooked, x = W / 2 - 290, y = 118, w = 580;
  ctx.fillStyle = 'rgba(10,30,48,0.87)'; rr(ctx, x - 16, y - 52, w + 32, 128, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,0.75)'; ctx.lineWidth = 2; rr(ctx, x - 16, y - 52, w + 32, 128, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e8'; ctx.font = `800 25px ${FONT}`;
  const r = rarityOf(h.sp);
  ctx.fillText(`🎣 ${h.golden ? '★ GOLDEN ' : ''}${h.sp.name} — ${'★'.repeat(r.stars)} ${r.label}`, W / 2, y - 18);
  // tension bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, x, y, w, 30, 9); ctx.fill();
  const tg = ctx.createLinearGradient(x, 0, x + w, 0);
  tg.addColorStop(0, '#8fe388'); tg.addColorStop(0.55, '#ffd76a'); tg.addColorStop(0.82, '#ff9a4d'); tg.addColorStop(1, '#e8452e');
  ctx.save(); rr(ctx, x, y, w * Math.min(1, G.tension), 30, 9); ctx.clip();
  ctx.fillStyle = tg; ctx.fillRect(x, y, w, 30); ctx.restore();
  ctx.fillStyle = '#fff7e8'; ctx.font = `800 18px ${FONT}`;
  ctx.fillText(G.tension > 0.8 ? '⚠ LINE STRAINING — RELEASE!' : 'LINE TENSION', W / 2, y + 22);
  // fish stamina + distance
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, x, y + 40, w * 0.62, 16, 8); ctx.fill();
  ctx.fillStyle = '#5fb6e8'; rr(ctx, x, y + 40, w * 0.62 * Math.max(0, Math.min(1, h.stamina / (h.maxStamina || 1))), 16, 8); ctx.fill();
  ctx.fillStyle = '#bfe0ee'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('fish stamina', x + 4, y + 53);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, x + w * 0.66, y + 40, w * 0.34, 16, 8); ctx.fill();
  ctx.fillStyle = '#ffb84d'; rr(ctx, x + w * 0.66, y + 40, w * 0.34 * (1 - Math.max(0, Math.min(1, h.dist))), 16, 8); ctx.fill();
  ctx.fillStyle = '#ffe3c2'; ctx.fillText('to the dock', x + w * 0.66 + 4, y + 53);
  drawBossHud(ctx, x, y + 66, w); // leviathan stage pips + weak-point cue
}
function drawBiteCue(ctx) {
  if (G.phase !== 'bite' || !G.bobber) return;
  const pulse = 1 + Math.sin(G.t * 16) * 0.14;
  ctx.save(); ctx.translate(G.bobber.x, G.bobber.y - 74); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8452e'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('!', 0, 15); ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(G.bobber.x, G.bobber.y + 5, 34 + Math.sin(G.t * 10) * 7, 11, 0, 0, 7); ctx.stroke();
}
function drawBanner(ctx) {
  if (!G.banner) return;
  const b = G.banner;
  const a = Math.min(1, b.t * 5) * Math.min(1, (b.dur - b.t) * 2.4);
  if (a <= 0) return;
  ctx.globalAlpha = a;
  ctx.font = `800 54px ${FONT}`; ctx.textAlign = 'center';
  const wdt = Math.max(ctx.measureText(b.title).width, 420) + 90;
  ctx.fillStyle = 'rgba(10,30,48,0.86)'; rr(ctx, W / 2 - wdt / 2, 196, wdt, b.sub ? 118 : 88, 18); ctx.fill();
  ctx.strokeStyle = b.color; ctx.lineWidth = 3; rr(ctx, W / 2 - wdt / 2, 196, wdt, b.sub ? 118 : 88, 18); ctx.stroke();
  ctx.fillStyle = b.color; ctx.fillText(b.title, W / 2, 258);
  if (b.sub) { ctx.fillStyle = '#fff7e8'; ctx.font = `700 21px ${FONT}`; ctx.fillText(b.sub, W / 2, 294); }
  ctx.globalAlpha = 1;
}
function drawCatchCard(ctx) {
  if (G.phase !== 'caught' || !G.lastCatch) return;
  const c = G.lastCatch, r = rarityOf(c.sp);
  const x = 560, y = 152, w = 560, h = 336;
  const pop = Math.min(1, (G.caughtT || 0) * 4);
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-w / 2, -h / 2);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1d4258'); g.addColorStop(1, '#122c40');
  ctx.fillStyle = g; rr(ctx, 0, 0, w, h, 20); ctx.fill();
  ctx.strokeStyle = c.golden ? '#ffd76a' : r.color; ctx.lineWidth = 4; rr(ctx, 0, 0, w, h, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = c.golden ? '#ffd76a' : r.color; ctx.font = `800 24px ${FONT}`;
  ctx.fillText(c.boss ? '🐉 LEVIATHAN LANDED! +500¢ bounty' : c.isNew ? '✦ NEW SPECIES! ✦' : 'CAUGHT!', w / 2, 44);
  ctx.fillStyle = '#fff7e8'; ctx.font = `800 44px ${FONT}`;
  ctx.fillText((c.golden ? '★ Golden ' : '') + c.sp.name, w / 2, 94);
  ctx.fillStyle = r.color; ctx.font = `800 23px ${FONT}`;
  ctx.fillText(`${'★'.repeat(r.stars)} ${r.label} · ${fmtKg(c.kg)}${c.isRecord ? ' · NEW RECORD!' : ''}`, w / 2, 130);
  ctx.fillStyle = '#cfe4ee'; ctx.font = `italic 700 19px ${FONT}`;
  ctx.fillText(c.sp.blurb, w / 2, 164);
  coinIcon(ctx, w / 2 - 96, 208, 20);
  ctx.fillStyle = '#ffd76a'; ctx.font = `800 42px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`+${c.value} coins`, w / 2 - 66, 223);
  ctx.textAlign = 'center'; ctx.font = `700 19px ${FONT}`; ctx.fillStyle = '#bfe0ee';
  const bits = [];
  if (c.perfectHook) bits.push('perfect hook +25%');
  if (c.streak >= 2) bits.push(`streak ×${c.streak}`);
  if (c.orderPaid) bits.push(`order complete +${c.orderPaid}¢!`);
  ctx.fillText(bits.length ? bits.join(' · ') : `Catch #${G.today.count} today · livewell worth ${fmtCoins(todayValue())}¢`, w / 2, 262);
  if (c.parts) { ctx.fillStyle = '#8fe388'; ctx.font = `800 19px ${FONT}`;
    ctx.fillText(`🧪 crafting parts: ${partsLabel(c.parts)}  [C] workbench`, w / 2, 296); }
  ctx.restore();
}
