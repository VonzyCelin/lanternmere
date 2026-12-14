// Lanternmere — the painted lake: sky by time of day, parallax mountains,
// pine shore, animated water, the dock, the angler, fish shapes and particles.
'use strict';
const W = 1280, H = 720, WATER_Y = 468;
function lerp(a, b, t) { return a + (b - a) * t; }
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(c1, c2, t) {
  const a = hexRgb(c1), b = hexRgb(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
// sky keyframes: [dayTime, top, horizon, waterTop, waterDeep, sunColor]
const SKY = [
  [0.00, '#2c3e63', '#f2a56b', '#3d6a7d', '#1d3a4a', '#ffd9a0'],
  [0.18, '#5f9fd6', '#cfe8f2', '#4d94ad', '#22607c', '#fff3c4'],
  [0.50, '#4a9ad8', '#d8f0f7', '#3f9db8', '#1c6a8a', '#fffbe8'],
  [0.78, '#5a7fc0', '#f7c98a', '#4a84a0', '#25536e', '#ffe3a3'],
  [0.93, '#3d3468', '#f28a5e', '#3a5a7d', '#1c2f4d', '#ffb37a'],
  [1.00, '#1d2340', '#7a4a63', '#2a4460', '#14243c', '#ff9a6a'],
];
function skyAt(t) {
  for (let i = 0; i < SKY.length - 1; i++) {
    if (t <= SKY[i + 1][0]) {
      const k = (t - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]);
      return { top: mix(SKY[i][1], SKY[i + 1][1], k), horizon: mix(SKY[i][2], SKY[i + 1][2], k),
        waterTop: mix(SKY[i][3], SKY[i + 1][3], k), waterDeep: mix(SKY[i][4], SKY[i + 1][4], k),
        sun: mix(SKY[i][5], SKY[i + 1][5], k) };
    }
  }
  const l = SKY[SKY.length - 1];
  return { top: l[1], horizon: l[2], waterTop: l[3], waterDeep: l[4], sun: l[5] };
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: (i * 173.3) % W, y: (i * 97.7) % 300, r: 0.8 + (i % 3) * 0.6, tw: i * 1.7 }));
const PINES_BACK = Array.from({ length: 46 }, (_, i) => ({ x: i * 29 + ((i * 37) % 13), h: 46 + ((i * 53) % 40) }));
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({ x: i * 210 + 40, y: 46 + (i % 3) * 44, s: 0.7 + (i % 4) * 0.28, v: 2.2 + (i % 3) }));
function drawPine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.52 - i * 0.13), y = baseY - h * 0.14 - i * h * 0.27;
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, y); ctx.lineTo(x + wdt / 2, y); ctx.lineTo(x, y - h * 0.42); ctx.closePath(); ctx.fill();
  }
}
function mountainLayer(ctx, baseY, amp, color, seedOff, snow) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-20, baseY);
  const peaks = [];
  for (let x = -20; x <= W + 40; x += 90) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin((x + seedOff) * 0.011)));
    peaks.push([x, y]); ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 20, baseY); ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of peaks) {
      if (y > baseY - amp * 0.72) continue;
      ctx.beginPath(); ctx.moveTo(x - 26, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 34);
      ctx.lineTo(x + 10, y + 24); ctx.lineTo(x, y + 34); ctx.lineTo(x - 12, y + 22); ctx.closePath(); ctx.fill();
    }
  }
}
function drawSkyAndLand(ctx) {
  const sky = skyAt(G.dayTime), t = G.t;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top); grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, WATER_Y + 2);
  // stars at dawn/dusk edges
  const starA = Math.max(0, 1 - G.dayTime * 6) + Math.max(0, (G.dayTime - 0.9) * 8);
  if (starA > 0.02) for (const s of STARS) {
    ctx.globalAlpha = Math.min(0.9, starA) * (0.55 + 0.45 * Math.sin(t * 2 + s.tw));
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun travelling its arc
  const sunX = lerp(170, 1110, G.dayTime);
  const sunY = WATER_Y - 60 - Math.sin(G.dayTime * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,230,170,0.75)'); glow.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = G.weather === 'rain' ? 'rgba(90,100,120,0.8)' : 'rgba(255,255,255,0.66)';
  for (const c of CLOUDS) {
    const cx = ((c.x + t * c.v * (G.weather === 'breeze' ? 3 : 1)) % (W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 62 * c.s, 19 * c.s, 0, 0, 7);
    ctx.ellipse(cx - 38 * c.s, c.y + 7 * c.s, 40 * c.s, 14 * c.s, 0, 0, 7);
    ctx.ellipse(cx + 42 * c.s, c.y + 6 * c.s, 44 * c.s, 15 * c.s, 0, 0, 7);
    ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,45,60,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 310 + t * 14) % (W + 120)) - 60, by = 92 + i * 26 + Math.sin(t + i * 2) * 7;
    const flap = Math.sin(t * 7 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap); ctx.stroke();
  }
  const duskK = Math.max(0, (G.dayTime - 0.72) / 0.28), dawnK = Math.max(0, 1 - G.dayTime * 5);
  const shade = Math.max(duskK, dawnK * 0.7);
  mountainLayer(ctx, WATER_Y + 4, 300, mix('#7d9fc4', '#3d4470', shade), 130, true);
  mountainLayer(ctx, WATER_Y + 4, 205, mix('#4d7d8c', '#2c3a5c', shade), 420, false);
  // pine shore
  ctx.fillStyle = mix('#2e5d4a', '#1c2c40', shade);
  ctx.beginPath(); ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WATER_Y - 14 - 10 * Math.sin(x * 0.008 + 2));
  ctx.lineTo(W, WATER_Y + 2); ctx.closePath(); ctx.fill();
  for (const p of PINES_BACK) drawPine(ctx, p.x, WATER_Y - 8, p.h, mix('#26503e', '#16263a', shade));
  // far shore lanterns waking up at dusk
  const lampA = Math.max(dawnK, duskK);
  if (lampA > 0.05) for (let i = 0; i < 8; i++) {
    const lx = 90 + i * 155 + (i % 3) * 22, ly = WATER_Y - 26 - (i % 2) * 8;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
    g.addColorStop(0, `rgba(255,190,90,${0.8 * lampA})`); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 36, ly - 36, 72, 72);
    ctx.fillStyle = `rgba(255,214,140,${lampA})`; ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, 7); ctx.fill();
  }
  return sky;
}
function drawWater(ctx, sky) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.waterTop); grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sunX = lerp(170, 1110, G.dayTime);
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.4;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(G.t * 1.7 + i * 2.3) * spread * 0.55 + ((i * 67) % 41) - 20;
    ctx.globalAlpha = 0.5 - i * 0.008;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(x, y, 16 + (i % 5) * 7, 2.4);
  }
  ctx.globalAlpha = 1;
  // wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  const chop = G.weather === 'breeze' || G.weather === 'rain' ? 2.1 : 1;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 20 + row * 34;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 137 + row * 61 + G.t * (14 + row * 5) * chop) % (W + 90)) - 45;
      const len = 22 + row * 6;
      ctx.globalAlpha = 0.16 + row * 0.045;
      ctx.beginPath(); ctx.moveTo(x, y + Math.sin(G.t * 2 + i + row) * 2.2);
      ctx.quadraticCurveTo(x + len / 2, y - 4.5, x + len, y + Math.cos(G.t * 2 + i) * 2.2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // depth tint toward the deep hole (right)
  const deep = ctx.createLinearGradient(W * 0.55, 0, W, 0);
  deep.addColorStop(0, 'rgba(8,30,60,0)'); deep.addColorStop(1, 'rgba(8,30,60,0.34)');
  ctx.fillStyle = deep; ctx.fillRect(W * 0.55, WATER_Y, W * 0.45, H - WATER_Y);
  // ripples
  for (const r of G.ripples) {
    ctx.globalAlpha = Math.max(0, 0.65 * (1 - r.age / r.life));
    ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.age * 46, r.age * 13, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (G.weather === 'rain') {
    ctx.strokeStyle = 'rgba(210,230,245,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = ((i * 97.3 + G.t * 260) % (W + 60)) - 30;
      const y = ((i * 61.7 + G.t * 620) % H);
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
}
function spawnSplash(x, y, n, power) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: (Math.random() - 0.5) * 190 * (power || 1),
      vy: -(90 + Math.random() * 230) * (power || 1),
      life: 0.55 + Math.random() * 0.5, age: 0, r: 1.8 + Math.random() * 3.2,
      color: 'rgba(235,250,255,', grav: 640,
    });
  }
  G.ripples.push({ x, y: y + 3, age: 0, life: 1.15 });
}
function spawnSparkles(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 70,
      vx: (Math.random() - 0.5) * 40, vy: -22 - Math.random() * 46,
      life: 0.8 + Math.random() * 0.9, age: 0, r: 1.6 + Math.random() * 2.8,
      color: color || 'rgba(255,215,106,', grav: -30, star: true,
    });
  }
}
function updateParticles(dt) {
  for (const p of G.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  G.particles = G.particles.filter(p => p.age < p.life);
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter(r => r.age < r.life);
  for (const f of G.floaters) { f.age += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter(f => f.age < f.life);
}
function drawParticles(ctx) {
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color + '1)';
    if (p.star) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.r * 2.2); ctx.lineTo(p.x + p.r * 0.7, p.y - p.r * 0.7);
      ctx.lineTo(p.x + p.r * 2.2, p.y); ctx.lineTo(p.x + p.r * 0.7, p.y + p.r * 0.7);
      ctx.lineTo(p.x, p.y + p.r * 2.2); ctx.lineTo(p.x - p.r * 0.7, p.y + p.r * 0.7);
      ctx.lineTo(p.x - p.r * 2.2, p.y); ctx.lineTo(p.x - p.r * 0.7, p.y - p.r * 0.7);
      ctx.closePath(); ctx.fill();
    } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.font = `800 ${f.size || 26}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,30,45,0.85)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color || '#ffd76a';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
// One fish, drawn facing +x, `size` = body length in px. wag animates the tail.
function drawFishShape(ctx, x, y, size, sp, opts) {
  const o = opts || {};
  ctx.save(); ctx.translate(x, y);
  if (o.flip) ctx.scale(-1, 1);
  if (o.rot) ctx.rotate(o.rot);
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  const wag = Math.sin(G.t * (o.wagSpeed || 7) + (o.phase || 0)) * size * 0.07;
  const body = o.golden ? '#f2c14e' : sp.body, fin = o.golden ? '#d99426' : sp.fin,
        belly = o.golden ? '#ffe9a8' : sp.belly;
  if (sp.pattern === 'glow' || o.golden) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.85);
    g.addColorStop(0, o.golden ? 'rgba(255,205,80,0.5)' : 'rgba(150,220,255,0.4)');
    g.addColorStop(1, 'rgba(150,220,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-size, -size, size * 2, size * 2);
  }
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.quadraticCurveTo(-size * 0.72, -size * 0.3 + wag, -size * 0.78, -size * 0.34 + wag);
  ctx.quadraticCurveTo(-size * 0.62, 0, -size * 0.78, size * 0.34 + wag);
  ctx.quadraticCurveTo(-size * 0.72, size * 0.3 + wag, -size * 0.42, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.46, size * 0.28, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.02, -size * 0.26, -size * 0.18, -size * 0.2);
  ctx.fill();
  // body
  const bg = ctx.createLinearGradient(0, -size * 0.28, 0, size * 0.28);
  bg.addColorStop(0, body); bg.addColorStop(0.62, body); bg.addColorStop(1, belly);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-size * 0.46, 0);
  ctx.quadraticCurveTo(-size * 0.1, -size * 0.34, size * 0.3, -size * 0.24);
  ctx.quadraticCurveTo(size * 0.52, -size * 0.08, size * 0.52, 0);
  ctx.quadraticCurveTo(size * 0.52, size * 0.1, size * 0.3, size * 0.24);
  ctx.quadraticCurveTo(-size * 0.1, size * 0.34, -size * 0.46, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,40,50,0.34)';
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(-size * 0.28 + i * size * 0.18, 0); ctx.rotate(0.35);
      ctx.fillRect(-size * 0.035, -size * 0.4, size * 0.07, size * 0.8); ctx.restore();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'patches') {
    ctx.fillStyle = sp.pattern === 'patches' ? 'rgba(224,110,70,0.9)' : 'rgba(70,40,30,0.5)';
    const n = sp.pattern === 'patches' ? 4 : 12;
    for (let i = 0; i < n; i++) {
      const px = -size * 0.34 + ((i * 37) % 70) / 100 * size;
      const py = -size * 0.2 + ((i * 53) % 40) / 100 * size;
      ctx.beginPath(); ctx.ellipse(px, py, size * (sp.pattern === 'patches' ? 0.11 : 0.035), size * 0.06, i, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'scales' || sp.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(25,40,35,0.4)'; ctx.lineWidth = Math.max(1.2, size * 0.02);
    for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-size * 0.34 + i * size * 0.14 + (rI % 2) * size * 0.07, -size * 0.14 + rI * size * 0.14, size * 0.085, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,240,190,0.95)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-size * 0.34 + i * size * 0.15, Math.sin(i * 1.8) * size * 0.07, size * 0.032, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // gill + pectoral fin
  ctx.strokeStyle = 'rgba(20,40,50,0.45)'; ctx.lineWidth = Math.max(1.4, size * 0.025);
  ctx.beginPath(); ctx.arc(size * 0.26, 0, size * 0.17, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, size * 0.1);
  ctx.quadraticCurveTo(-size * 0.08, size * 0.34 + wag * 0.5, size * 0.16, size * 0.3);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, size * 0.08, size * 0.1);
  ctx.fill();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = body; ctx.lineWidth = Math.max(1.6, size * 0.03);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(size * 0.48, s * size * 0.05);
      ctx.quadraticCurveTo(size * 0.72, s * size * 0.2, size * 0.86, s * size * 0.12 + wag * 0.4); ctx.stroke();
    }
  }
  // eye + mouth
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(size * 0.37, -size * 0.08, size * 0.055, 0, 7); ctx.fill();
  ctx.fillStyle = '#14242e'; ctx.beginPath(); ctx.arc(size * 0.385, -size * 0.08, size * 0.03, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.6)'; ctx.lineWidth = Math.max(1.4, size * 0.022);
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.02, size * 0.045, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}
function drawShadows(ctx) {
  for (const s of G.shadows) {
    const x = s.x * W, y = s.y * H + Math.sin(G.t * 1.6 + s.wob) * 5;
    drawFishShape(ctx, x, y, s.size * 2.1, s.species,
      { flip: s.dir < 0, alpha: 0.34, wagSpeed: 4.5, phase: s.wob });
  }
}
function drawSpotProps(ctx) {
  const t = G.t;
  if (G.spot === 'reeds' || true) {
    // reed clumps right of dock + far right, swaying
    for (const baseX of [392, 430, 1150, 1206]) {
      for (let i = 0; i < 7; i++) {
        const x = baseX + i * 9 - 27, hgt = 86 + ((i * 29 + baseX) % 46);
        const sway = Math.sin(t * 1.4 + i * 1.3 + baseX) * 7;
        ctx.strokeStyle = i % 2 ? '#3f7a4d' : '#356b42'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26);
        ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.55, x + sway, WATER_Y - hgt); ctx.stroke();
        if (i % 3 === 0) { ctx.fillStyle = '#7a5230'; rr(ctx, x + sway - 4, WATER_Y - hgt - 16, 8, 26, 4); ctx.fill(); }
      }
    }
  }
  // slate rocks
  for (const [rx, rw, rh] of [[952, 130, 44], [1064, 92, 32], [560, 74, 24]]) {
    ctx.fillStyle = '#5d6b74';
    ctx.beginPath(); ctx.moveTo(rx - rw / 2, WATER_Y + 16);
    ctx.lineTo(rx - rw * 0.28, WATER_Y - rh); ctx.lineTo(rx + rw * 0.16, WATER_Y - rh * 1.14);
    ctx.lineTo(rx + rw / 2, WATER_Y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(rx - rw * 0.28, WATER_Y - rh); ctx.lineTo(rx + rw * 0.16, WATER_Y - rh * 1.14);
    ctx.lineTo(rx + rw * 0.3, WATER_Y - rh * 0.4); ctx.lineTo(rx - rw * 0.05, WATER_Y - rh * 0.3); ctx.closePath(); ctx.fill();
  }
  // lily pads
  for (const [lx, ly, lr] of [[700, 560, 30], [762, 592, 22], [486, 612, 26], [1010, 636, 34]]) {
    ctx.fillStyle = '#3e7d4f';
    ctx.beginPath(); ctx.ellipse(lx, ly + Math.sin(t * 1.3 + lx) * 2.4, lr, lr * 0.36, 0, 0.5, 6.5); ctx.fill();
    ctx.fillStyle = '#f2a7c3'; ctx.beginPath(); ctx.arc(lx + lr * 0.3, ly - 4, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(lx + lr * 0.3, ly - 4, 2.4, 0, 7); ctx.fill();
  }
}
function drawDockAndAngler(ctx) {
  const t = G.t;
  // dock posts + planks
  ctx.fillStyle = '#5a4230';
  for (const px of [36, 150, 262, 322]) ctx.fillRect(px, WATER_Y - 6, 15, 120);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const px of [36, 150, 262, 322]) ctx.fillRect(px, WATER_Y + 40, 15, 80);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6748' : '#7d5c40';
    rr(ctx, 8 + i * 38, WATER_Y - 26, 35, 17, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,200,0.25)'; ctx.fillRect(10 + i * 38, WATER_Y - 26, 31, 3);
  }
  // lantern posts on the dock
  for (const lx of [52, 318]) {
    ctx.fillStyle = '#4a3828'; ctx.fillRect(lx - 3, WATER_Y - 118, 6, 94);
    const flick = 0.85 + Math.sin(t * 9 + lx) * 0.08 + Math.sin(t * 23 + lx) * 0.05;
    const g = ctx.createRadialGradient(lx, WATER_Y - 128, 2, lx, WATER_Y - 128, 66);
    g.addColorStop(0, `rgba(255,196,96,${0.75 * flick})`); g.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 70, WATER_Y - 198, 140, 140);
    ctx.fillStyle = '#2e2a33'; rr(ctx, lx - 11, WATER_Y - 146, 22, 30, 5); ctx.fill();
    ctx.fillStyle = '#ffd98f'; rr(ctx, lx - 7, WATER_Y - 141, 14, 20, 4); ctx.fill();
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.ellipse(lx, WATER_Y - 130, 3.6, 6.4 * flick, 0, 0, 7); ctx.fill();
    // reflection
    ctx.globalAlpha = 0.35 * flick; ctx.fillStyle = '#ffb85e';
    for (let i = 0; i < 6; i++) ctx.fillRect(lx - 9 + Math.sin(t * 3 + i * 2) * 5, WATER_Y + 14 + i * 15, 18 - i * 2, 3.4);
    ctx.globalAlpha = 1;
  }
  // creel basket + bucket of bait on the dock
  ctx.fillStyle = '#a87f4f'; rr(ctx, 96, WATER_Y - 62, 52, 38, 7); ctx.fill();
  ctx.strokeStyle = '#7d5c33'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(98, WATER_Y - 52 + i * 9); ctx.lineTo(146, WATER_Y - 52 + i * 9); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(122, WATER_Y - 62, 22, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#b8452e'; rr(ctx, 170, WATER_Y - 56, 34, 32, 4); ctx.fill();
  ctx.fillStyle = '#8c3220'; ctx.fillRect(170, WATER_Y - 56, 34, 7);
  // ---- the angler ----
  const ax = 248, ay = WATER_Y - 26; // feet on planks
  const bob = Math.sin(t * 2.1) * 1.6;
  const lean = G.phase === 'reeling' ? -0.14 - G.tension * 0.1
    : G.phase === 'charging' ? 0.1 + G.power * 0.14
    : G.phase === 'casting' ? 0.3 * Math.sin(G.castT * Math.PI) : 0.05;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean * 0.35);
  // legs + boots
  ctx.strokeStyle = '#3d4a5c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(17, -6); ctx.stroke();
  ctx.fillStyle = '#33302c';
  rr(ctx, -26, -11, 24, 10, 4); ctx.fill(); rr(ctx, 8, -11, 25, 10, 4); ctx.fill();
  // coat
  const coat = ctx.createLinearGradient(0, -128, 0, -46);
  coat.addColorStop(0, '#d96f3c'); coat.addColorStop(1, '#b5502a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -48 + bob); ctx.quadraticCurveTo(-23, -104 + bob, -11, -122 + bob);
  ctx.lineTo(15, -122 + bob); ctx.quadraticCurveTo(25, -100 + bob, 21, -48 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-20, -66 + bob, 42, 7); // belt stripe
  ctx.fillStyle = '#8c3d1e'; ctx.fillRect(-2, -122 + bob, 5, 74);  // zip
  // scarf
  ctx.fillStyle = '#2e7d8c';
  rr(ctx, -13, -128 + bob, 30, 12, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, -118 + bob);
  ctx.quadraticCurveTo(-30, -96 + bob + Math.sin(t * 3) * 4, -24, -76 + bob);
  ctx.lineTo(-9, -84 + bob); ctx.closePath(); ctx.fill();
  // head + hat
  ctx.fillStyle = '#f0be96'; ctx.beginPath(); ctx.arc(3, -140 + bob, 16.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4230'; ctx.beginPath(); ctx.arc(-2, -146 + bob, 14, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#e8b23a';
  ctx.beginPath(); ctx.ellipse(3, -152 + bob, 27, 7.5, -0.06, 0, 7); ctx.fill();
  rr(ctx, -13, -172 + bob, 33, 21, 8); ctx.fill();
  ctx.fillStyle = '#b5502a'; ctx.fillRect(-13, -158 + bob, 33, 6);
  // face: eye + smile (or strain)
  ctx.fillStyle = '#26313a'; ctx.beginPath(); ctx.arc(12, -141 + bob, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8c5a3a'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (G.phase === 'reeling' && G.tension > 0.72) { ctx.moveTo(9, -130 + bob); ctx.lineTo(17, -132 + bob); }
  else ctx.arc(11, -134 + bob, 5, 0.3, 2.2);
  ctx.stroke();
  ctx.restore();
  // arms + rod (world space so the tip is exact for the line)
  const hand = { x: ax + 26, y: ay - 96 + bob };
  const bend = G.phase === 'reeling' ? 0.5 + G.tension * 1.15
    : G.phase === 'charging' ? -0.55 - G.power * 0.5
    : G.phase === 'casting' ? lerp(-1.1, 0.55, G.castT)
    : G.phase === 'bite' ? 0.75 : 0.16;
  const rodLen = 215;
  const tipAngle = -0.62 + bend * 0.34;
  const tip = { x: hand.x + Math.cos(tipAngle) * rodLen, y: hand.y + Math.sin(tipAngle) * rodLen };
  const ctrl = { x: hand.x + Math.cos(tipAngle - bend * 0.32) * rodLen * 0.55,
                 y: hand.y + Math.sin(tipAngle - bend * 0.32) * rodLen * 0.55 };
  ctx.strokeStyle = '#d96f3c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 112 + bob); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 104 + bob); ctx.lineTo(hand.x - 14, hand.y + 13); ctx.stroke();
  ctx.fillStyle = '#f0be96';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 14, hand.y + 13, 6.4, 0, 7); ctx.fill();
  // reel
  ctx.fillStyle = '#37414d'; ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 15, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#c8d4dc'; ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 15, 5.4, 0, 7); ctx.fill();
  if (G.phase === 'reeling') {
    const ra = G.t * 14;
    ctx.strokeStyle = '#c8d4dc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hand.x - 6, hand.y + 15);
    ctx.lineTo(hand.x - 6 + Math.cos(ra) * 15, hand.y + 15 + Math.sin(ra) * 15); ctx.stroke();
  }
  // rod blank, tapering, with guides
  for (let i = 0; i < 14; i++) {
    const u0 = i / 14, u1 = (i + 1) / 14;
    const p0 = quadPoint(hand, ctrl, tip, u0), p1 = quadPoint(hand, ctrl, tip, u1);
    ctx.strokeStyle = i < 3 ? '#6b4a30' : '#8a5a34';
    ctx.lineWidth = lerp(6.5, 1.8, u0);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    if (i % 3 === 2) { ctx.strokeStyle = '#d8e2e8'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p1.x, p1.y + 3.5, 3.4, 0, 7); ctx.stroke(); }
  }
  return { hand, tip };
}
function quadPoint(a, c, b, u) {
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x,
           y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
}
function drawLineAndBobber(ctx, tip) {
  const target = lineTarget();
  if (!target) {
    // idle: lure dangling from the tip, swaying
    const sway = Math.sin(G.t * 1.8) * 9;
    ctx.strokeStyle = 'rgba(240,248,255,0.85)'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 42, tip.x + sway, tip.y + 82); ctx.stroke();
    drawBobber(ctx, tip.x + sway, tip.y + 88, 0);
    return;
  }
  const taut = G.phase === 'reeling' || G.phase === 'bite';
  const sag = taut ? 6 + G.tension * -4 : 46;
  ctx.strokeStyle = taut && G.tension > 0.78 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = taut ? 2.3 : 1.8;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
  ctx.stroke();
  if (G.phase === 'waiting' || G.phase === 'bite' || G.phase === 'casting')
    drawBobber(ctx, target.x, target.y, G.bobber ? G.bobber.dip : 0);
}
function drawBobber(ctx, x, y, dip) {
  ctx.save(); ctx.translate(x, y + dip * 9);
  ctx.fillStyle = '#e8452e';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fdf6e8';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#26313a'; ctx.fillRect(-1.6, -19, 3.2, 10);
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, 7); ctx.fill();
  ctx.restore();
}
function lineTarget() {
  if (G.phase === 'casting' && G.castTo) {
    const u = G.castT;
    return { x: lerp(G.castFrom.x, G.castTo.x, u),
             y: lerp(G.castFrom.y, G.castTo.y, u) - Math.sin(u * Math.PI) * 190 };
  }
  if ((G.phase === 'waiting' || G.phase === 'bite') && G.bobber)
    return { x: G.bobber.x, y: G.bobber.y + Math.sin(G.t * 2.6) * 3 + G.bobber.dip * 9 };
  if (G.phase === 'reeling' && G.hooked)
    return { x: G.hooked.x + 62, y: G.hooked.y - 6 };
  if (G.phase === 'caught' && G.lastCatch)
    return { x: 392, y: 318 + Math.sin(G.t * 3) * 5 };
  return null;
}
function drawFireflies(ctx) {
  const a = Math.max(0, (G.dayTime - 0.8) * 4) + Math.max(0, 0.5 - G.dayTime * 4);
  if (a <= 0.03) return;
  for (let i = 0; i < 26; i++) {
    const x = 340 + ((i * 149.7 + Math.sin(G.t * 0.7 + i * 2.4) * 60) % 880);
    const y = 380 + ((i * 67.3) % 190) + Math.cos(G.t * 0.9 + i * 1.7) * 22;
    ctx.globalAlpha = Math.min(0.95, a) * (0.35 + 0.65 * Math.abs(Math.sin(G.t * 1.6 + i * 2.1)));
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
