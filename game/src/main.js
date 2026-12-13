// Moonmere Ledger — a dawn-to-dusk fishing day on one painted lake.
// Auto-starts mid-fight (attract mode); any input hands the rod to the player.
import { SPECIES, BAITS, RODS, QUESTS, PHASES, RARITY_COLOR } from './data.js';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 1280, H = 720, WATER_Y = 232, BED_Y = 648, LAKE_R = 884;
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';
let seed = Number(params.get('seed') || 7) >>> 0;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const rr = (a, b) => a + rnd() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const S = {
  t: 0, dayT: 0.12, demo: !shot, paused: false, help: false,
  coins: 86, caught: 7, earned: 132, rod: 1, bait: 0,
  baitStock: [9, 4, 3, 2, 1, 1],
  state: 'fighting', aimX: 620, aimY: 300, power: 62,
  bobber: { x: 618, y: 318, vx: 0, vy: 0 }, biteAt: 0, biteWindow: 0,
  hooked: null, tension: 58, distance: 34, stamina: 78, slack: 0, snap: 0,
  banner: '', bannerT: 0, card: null, cardT: 0, holding: false,
  log: [], quests: QUESTS.map(q => ({ ...q, progress: 0, done: false })),
  seen: new Set(), weather: 'light breeze', wind: 0.4, shake: 0,
  particles: [], ripples: [], buttons: [],
};
const phaseIdx = () => S.dayT < .25 ? 0 : S.dayT < .58 ? 1 : S.dayT < .85 ? 2 : 3;
const phase = () => PHASES[phaseIdx()];
const clock = () => { const m = 330 + S.dayT * 870; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
const dayWorth = () => S.log.reduce((s, e) => s + (e.sold ? 0 : e.value), 0);
const unsold = () => S.log.filter(e => !e.sold);

// --- the living lake: 16 named fish, each behaving like its label says ---
const fish = [];
function spawnFish(i) {
  const sp = SPECIES[Math.floor(rnd() * (SPECIES.length - 1))]; // Queen never ambient
  return { sp, x: rr(240, 850), y: WATER_Y + 40 + sp.depth * (BED_Y - WATER_Y - 90) + rr(-18, 18),
    dir: rnd() < .5 ? -1 : 1, speed: rr(9, 26) * (sp.behaviour.includes('darter') ? 2.1 : 1),
    size: rr(.7, 1.25), ph: rr(0, 6.28), dart: 0, label: i < 7 };
}
for (let i = 0; i < 16; i++) fish.push(spawnFish(i));
// Guarantee a readable school for the eye: perch near surface, pike deep.
fish[0] = { ...spawnFish(0), sp: SPECIES[0], x: 520, y: 300, dir: 1, label: true };
fish[1] = { ...spawnFish(1), sp: SPECIES[1], x: 660, y: 340, dir: -1, label: true };
fish[2] = { ...spawnFish(2), sp: SPECIES[4], x: 740, y: 520, dir: -1, label: true };
fish[3] = { ...spawnFish(3), sp: SPECIES[5], x: 430, y: 392, dir: 1, label: true };
fish[4] = { ...spawnFish(4), sp: SPECIES[6], x: 790, y: 596, dir: -1, label: true };
fish[5] = { ...spawnFish(5), sp: SPECIES[3], x: 340, y: 560, dir: 1, label: true };
fish[6] = { ...spawnFish(6), sp: SPECIES[10], x: 600, y: 606, dir: 1, label: true };

// --- seeded morning ledger so the day already has a worth to read ---
function seedLedger() {
  const rows = [['perch', 0.8, '06:12'], ['roach', 1.1, '06:47'], ['perch', 0.6, '07:20'],
    ['bream', 2.4, '08:05'], ['minnow', 0.2, '08:31'], ['trout', 2.9, '09:14'], ['perch', 0.9, '09:52']];
  for (const [id, kg, at] of rows) {
    const sp = SPECIES.find(s => s.id === id);
    S.log.push({ sp, kg, value: Math.round(sp.price * kg), at, sold: false });
    S.seen.add(id);
  }
  S.quests[0].progress = 3; S.quests[0].done = true;
  S.quests[2].progress = 7; S.quests[5].progress = 5; S.quests[5].done = true;
  hookFish(SPECIES[5], 3.4); // Moon Trout, mid-fight, line singing
  S.banner = 'MOON TROUT ON! Keep tension in the green'; S.bannerT = 4;
}
function hookFish(sp, kg) {
  S.hooked = { sp, kg: kg ?? rr(sp.min, sp.max), x: 618, y: 330, run: 0, jump: 0, dir: 1, tired: 0 };
  S.hooked.value = Math.round(sp.price * S.hooked.kg * (sp.rarity === 'legendary' ? 1.5 : 1));
  S.state = 'fighting'; S.distance = 34; S.tension = 58; S.stamina = 82;
}
function banner(txt, t = 3) { S.banner = txt; S.bannerT = t; }
function splash(x, y, n = 14, col = '#dff4ff') {
  for (let i = 0; i < n; i++) S.particles.push({ x, y, vx: rr(-70, 70), vy: rr(-150, -30), life: rr(.3, .8), col, r: rr(1.5, 3.5) });
  S.ripples.push({ x, y: WATER_Y + 4, r: 6, life: 1 });
}
// --- tiny synth: plucks, splashes, coin chimes. No audio files, ever. ---
let AC = null;
function tone(f, d = .15, type = 'sine', g = .08, slide = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.value = f;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), AC.currentTime + d);
    gn.gain.setValueAtTime(g, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
    o.connect(gn).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { /* silent lake is fine */ }
}
const sfx = { cast: () => tone(520, .25, 'sine', .05, -320), bite: () => { tone(880, .1, 'triangle', .09); setTimeout(() => tone(1174, .14, 'triangle', .09), 90); },
  land: () => { tone(659, .16, 'triangle', .09); setTimeout(() => tone(988, .22, 'triangle', .09), 110); },
  coin: () => { tone(1568, .1, 'square', .04); setTimeout(() => tone(2093, .18, 'square', .04), 70); },
  snap: () => tone(180, .3, 'sawtooth', .07, -120) };

// --- core loop: cast -> wait -> bite -> tension fight -> land or lose ---
function cast() {
  if (S.baitStock[S.bait] <= 0) { banner(`No ${BAITS[S.bait].name} left — buy bait in the shop (keys 1-6)`); return; }
  S.baitStock[S.bait]--; S.state = 'casting'; sfx.cast();
  S.bobber = { x: 196, y: 196, vx: (S.aimX - 196) / 0.85, vy: -260 - S.power * 1.6 };
  banner(`Cast ${Math.round(S.power)}% power · ${BAITS[S.bait].name} on the hook`, 1.6);
}
function pickBiter() {
  const bait = BAITS[S.bait], pi = phaseIdx();
  let best = null, bestScore = -1;
  for (const sp of SPECIES) {
    const depthFit = 1 - Math.abs(sp.depth - bait.depth);
    const rareGate = sp.rarity === 'legendary' ? (S.bait === 5 && pi >= 2 ? .5 : .004)
      : sp.rarity === 'epic' ? .16 : sp.rarity === 'rare' ? .3 : 1;
    const score = sp.phase[pi] * depthFit * bait.attract * rareGate * rnd();
    if (score > bestScore) { bestScore = score; best = sp; }
  }
  return best;
}
function landFish() {
  const h = S.hooked; if (!h) return;
  S.caught++; S.seen.add(h.sp.id);
  S.log.push({ sp: h.sp, kg: h.kg, value: h.value, at: clock(), sold: false });
  S.card = { sp: h.sp, kg: h.kg, value: h.value }; S.cardT = 4.5; S.state = 'landed'; S.hooked = null;
  splash(250, WATER_Y + 6, 26, '#ffe9a8'); sfx.land();
  banner(`LANDED! ${h.sp.name} · ${h.kg.toFixed(1)} kg · worth ${h.value}c — catch #${S.caught}`, 4);
  updateQuests(h);
}
function loseFish(why) {
  banner(`${why} The ${S.hooked.sp.name} is gone. Cast again!`, 3.2);
  S.hooked = null; S.state = 'idle'; sfx.snap(); S.shake = 6;
}
function updateQuests(h) {
  for (const q of S.quests) {
    if (q.done) continue;
    if (q.kind === 'species' && h.sp.id === q.arg) q.progress++;
    if (q.kind === 'weight' && h.kg >= q.arg) q.progress = q.target;
    if (q.kind === 'total') q.progress = S.caught;
    if (q.kind === 'rare' && ['rare', 'epic', 'legendary'].includes(h.sp.rarity)) q.progress = 1;
    if (q.kind === 'variety') q.progress = S.seen.size;
    if (q.progress >= q.target) { q.done = true; S.coins += q.reward; banner(`QUEST DONE: ${q.text} (+${q.reward}c)`, 4); sfx.coin(); }
  }
}
function sellAll() {
  const pile = unsold(); if (!pile.length) { banner('Creel is empty — nothing to sell'); return; }
  const total = pile.reduce((s, e) => s + e.value, 0);
  pile.forEach(e => e.sold = true); S.coins += total; S.earned += total; sfx.coin();
  banner(`Sold ${pile.length} fish for ${total}c · day earnings ${S.earned}c`, 3.5);
  const q = S.quests[4]; q.progress = S.earned;
  if (!q.done && q.progress >= q.target) { q.done = true; S.coins += q.reward; }
}
function buyBait() {
  const b = BAITS[S.bait];
  if (S.coins < b.cost * 5) { banner(`Need ${b.cost * 5}c for 5× ${b.name}`); return; }
  S.coins -= b.cost * 5; S.baitStock[S.bait] += 5; sfx.coin();
  banner(`Bought 5× ${b.name} for ${b.cost * 5}c`, 2.4);
}
function buyRod() {
  const next = RODS[S.rod + 1]; if (!next) { banner('You already hold the Moonmere Master'); return; }
  if (S.coins < next.cost) { banner(`${next.name} costs ${next.cost}c — sell fish first (S)`); return; }
  S.coins -= next.cost; S.rod++; sfx.coin(); banner(`New rod: ${next.name} — ${next.note}`, 3.5);
}

function update(dt) {
  S.t += dt;
  if (!shot) S.dayT = (S.dayT + dt / 420) % 1; // a full day in 7 minutes
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.cardT > 0) S.cardT -= dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 14);
  for (const f of fish) {
    const active = .45 + f.sp.phase[phaseIdx()] * .8;
    f.dart = Math.max(0, f.dart - dt);
    if (f.sp.behaviour.includes('darter') && rnd() < dt * .5) f.dart = .45;
    f.x += f.dir * f.speed * active * (f.dart ? 3.2 : 1) * dt;
    f.y += Math.sin(S.t * 1.4 + f.ph) * 7 * dt;
    if (f.x > 862) f.dir = -1; if (f.x < 235) f.dir = 1;
    const homeY = WATER_Y + 40 + f.sp.depth * (BED_Y - WATER_Y - 90);
    f.y = lerp(f.y, homeY + Math.sin(S.t + f.ph) * 12, dt * .25);
  }
  S.particles = S.particles.filter(p => (p.life -= dt) > 0);
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
  S.ripples = S.ripples.filter(r => (r.life -= dt * .7) > 0);
  for (const r of S.ripples) r.r += dt * 46;

  if (S.state === 'casting') {
    const b = S.bobber; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 640 * dt;
    if (b.y >= WATER_Y + 6 && b.vy > 0) {
      b.y = WATER_Y + 6; S.state = 'waiting'; splash(b.x, WATER_Y, 10);
      S.biteAt = S.t + rr(2.2, 6.5) / BAITS[S.bait].attract;
      banner('Bobber down… watch for the dip, click to strike!', 2.4);
    }
  } else if (S.state === 'waiting') {
    S.bobber.y = WATER_Y + 6 + Math.sin(S.t * 2.2) * 2.5;
    if (S.t >= S.biteAt) { S.state = 'bite'; S.biteWindow = .85; sfx.bite(); splash(S.bobber.x, WATER_Y, 8); banner('BITE! Click / SPACE to strike!', 1.2); }
    if (S.demo) { /* demo keeps its fight; waiting only after a landing */ }
  } else if (S.state === 'bite') {
    S.bobber.y = WATER_Y + 16 + Math.sin(S.t * 18) * 3;
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) { S.state = 'idle'; banner('Too slow — it spat the hook. Cast again.'); }
  } else if (S.state === 'fighting' && S.hooked) {
    const h = S.hooked, rod = RODS[S.rod];
    h.run = Math.max(0, h.run - dt);
    if (rnd() < dt * (.35 + h.sp.fight * .4)) { h.run = rr(.7, 1.6); h.dir = rnd() < .5 ? -1 : 1; if (rnd() < .4) { h.jump = 1; splash(h.x, WATER_Y, 16); } }
    h.jump = Math.max(0, h.jump - dt * 1.4);
    const reeling = S.demo ? (S.tension < 72) : S.holding;
    const fishPull = h.sp.fight * (h.run ? 26 : 8) * rod.tension;
    S.tension += ((reeling ? 30 * rod.power : -34) + (h.run ? fishPull : fishPull * .3) - 14) * dt;
    S.tension = clamp(S.tension, 0, 112);
    if (reeling && S.tension > 32 && S.tension < 86) S.distance -= dt * (7.5 * rod.power - h.sp.fight * 2.2);
    else if (h.run) S.distance += dt * 6.5 * h.sp.fight;
    else if (!reeling) S.distance += dt * 1.6;
    S.distance = clamp(S.distance, 0, 60);
    S.stamina = clamp(S.stamina + (reeling ? -7 : 11) * dt, 0, 100);
    h.x = 238 + S.distance * 11.5 + Math.sin(S.t * 2.1) * 14;
    h.y = WATER_Y + 66 + h.sp.depth * 190 + Math.sin(S.t * 3.1) * 16 - (h.jump ? Math.sin(h.jump * Math.PI) * 118 : 0);
    if (rnd() < dt * 2.4) splash(h.x, Math.min(h.y, WATER_Y + 8), 5);
    S.snap = S.tension > 98 ? S.snap + dt : Math.max(0, S.snap - dt * 2);
    S.slack = S.tension < 12 ? S.slack + dt : Math.max(0, S.slack - dt * 2);
    if (!S.demo && S.snap > .8) loseFish('LINE SNAPPED!');
    else if (!S.demo && S.slack > 2.2) loseFish('Too much slack — hook shaken free!');
    else if (S.distance <= 1.2) landFish();
    else if (S.demo && S.distance < 9) S.distance = 26; // attract loop never ends
  } else if (S.state === 'landed' && S.cardT <= 0) S.state = 'idle';
  if (S.demo && S.state === 'idle') { hookFish(SPECIES[Math.floor(rr(0, 11))]); banner('Attract mode — click or press SPACE to take the rod', 3); }
}

// --- painting: one cross-section lake, everything labelled like a ledger ---
function rr2(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, title) {
  ctx.fillStyle = 'rgba(8,24,38,.88)'; rr2(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) { ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 13px Georgia'; ctx.fillText(title, x + 12, y + 20); }
}
function text(s, x, y, size = 13, col = '#eaf4fb', bold = false, align = 'left') {
  ctx.fillStyle = col; ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia`; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.textAlign = 'left';
}
function drawFishShape(x, y, len, dir, sp, flip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(flip * dir);
  const wag = Math.sin(S.t * 7 + x * .05) * len * .1;
  ctx.fillStyle = sp.color;
  ctx.beginPath(); ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * .1, -len * .3, len * .32, -len * .1);
  ctx.quadraticCurveTo(len / 2, 0, len * .32, len * .12);
  ctx.quadraticCurveTo(-len * .1, len * .3, -len / 2, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(-len * .78, -len * .24 + wag);
  ctx.lineTo(-len * .7, wag * .4); ctx.lineTo(-len * .78, len * .24 + wag); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sp.belly; ctx.beginPath(); ctx.ellipse(len * .05, len * .1, len * .3, len * .1, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = sp.color; ctx.beginPath(); ctx.moveTo(-len * .05, -len * .2); ctx.lineTo(len * .12, -len * .38); ctx.lineTo(len * .22, -len * .16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(len * (.08 - i * .16), 0, len * .16, -1.1, 1.1); ctx.stroke(); }
  ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(len * .34, -len * .05, Math.max(2, len * .045), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * .36, -len * .07, Math.max(1, len * .018), 0, 6.29); ctx.fill();
  ctx.restore();
}
function drawScene() {
  const p = phase();
  const sky = ctx.createLinearGradient(0, 54, 0, WATER_Y);
  sky.addColorStop(0, p.sky[0]); sky.addColorStop(.65, p.sky[1]); sky.addColorStop(1, p.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 54, LAKE_R, WATER_Y - 54);
  // sun / moon on its arc
  const sx = 120 + p.sun * 660, sy = WATER_Y - 26 - Math.sin(p.sun * Math.PI) * 105;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
  glow.addColorStop(0, phaseIdx() === 3 ? 'rgba(230,238,255,.95)' : 'rgba(255,236,180,.95)');
  glow.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 95, sy - 95, 190, 190);
  ctx.fillStyle = phaseIdx() === 3 ? '#e8eeff' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, sy, phaseIdx() === 3 ? 21 : 27, 0, 6.29); ctx.fill();
  if (phaseIdx() === 3) for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${.35 + ((i * 37) % 10) / 16})`; ctx.fillRect((i * 149) % 870, 66 + (i * 53) % 130, 2, 2); }
  // far shore hills + pines + the bell tower the catfish haunts
  ctx.fillStyle = 'rgba(24,52,66,.85)';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= LAKE_R; x += 44) ctx.lineTo(x, WATER_Y - 34 - Math.sin(x * .011) * 26 - ((x * 7) % 23));
  ctx.lineTo(LAKE_R, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(14,38,44,.95)';
  for (let i = 0; i < 26; i++) { const x = 18 + i * 34 + (i % 3) * 6, h = 34 + (i * 29) % 42, y = WATER_Y - 18 - Math.sin(x * .011) * 22;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#20384a'; ctx.fillRect(806, WATER_Y - 108, 30, 92);
  ctx.beginPath(); ctx.moveTo(800, WATER_Y - 108); ctx.lineTo(821, WATER_Y - 140); ctx.lineTo(842, WATER_Y - 108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(821, WATER_Y - 88, 7, 0, 6.29); ctx.fill();
  text('bell tower', 821, WATER_Y - 146, 10, 'rgba(255,255,255,.75)', false, 'center');
  // water body
  const wat = ctx.createLinearGradient(0, WATER_Y, 0, BED_Y + 30);
  wat.addColorStop(0, p.water[0]); wat.addColorStop(1, p.water[1]);
  ctx.fillStyle = wat; ctx.fillRect(0, WATER_Y, LAKE_R, H - WATER_Y);
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); for (let x = 0; x <= LAKE_R; x += 8) ctx.lineTo(x, WATER_Y + Math.sin(x * .05 + S.t * 2.4) * 2.4); ctx.stroke();
  // sun glitter path + light rays
  ctx.fillStyle = 'rgba(255,240,190,.16)';
  for (let i = 0; i < 22; i++) ctx.fillRect(sx - 70 + ((i * 61 + Math.floor(S.t * 18)) % 140), WATER_Y + 10 + i * 17, 26 - i * .7, 3);
  ctx.fillStyle = 'rgba(190,230,255,.07)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); const x = 300 + i * 130; ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 42, WATER_Y); ctx.lineTo(x - 30, BED_Y); ctx.lineTo(x - 86, BED_Y); ctx.closePath(); ctx.fill(); }
  // lake bed, weeds, rocks, depth ruler
  ctx.fillStyle = '#274b3f'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= LAKE_R; x += 40) ctx.lineTo(x, BED_Y + Math.sin(x * .02) * 9);
  ctx.lineTo(LAKE_R, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 34; i++) { const x = 230 + (i * 53) % 630, h = 42 + (i * 37) % 88;
    ctx.strokeStyle = i % 3 ? '#2f7d5c' : '#3f9d6e'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(x, BED_Y + 8); ctx.quadraticCurveTo(x + Math.sin(S.t * 1.3 + i) * 9, BED_Y - h * .6, x + Math.sin(S.t + i * 2) * 13, BED_Y - h); ctx.stroke(); }
  ctx.fillStyle = '#3d5a66';
  for (const [x, r] of [[330, 26], [560, 34], [760, 24], [450, 18]]) { ctx.beginPath(); ctx.ellipse(x, BED_Y + 12, r, r * .55, 0, 0, 6.29); ctx.fill(); }
  for (let d = 1; d <= 4; d++) { const y = WATER_Y + d * 100; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(210, y); ctx.lineTo(LAKE_R - 8, y); ctx.stroke(); ctx.setLineDash([]);
    text(`${d * 2}m`, LAKE_R - 34, y - 5, 10, 'rgba(255,255,255,.55)'); }
}

function drawDockAndAngler() {
  // wooden dock
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(0, WATER_Y + 26, 238, 14);
  ctx.fillStyle = '#825a36'; for (let x = 4; x < 234; x += 30) ctx.fillRect(x, WATER_Y + 22, 26, 8);
  ctx.fillStyle = '#54381f'; for (const x of [26, 110, 206]) ctx.fillRect(x, WATER_Y + 38, 13, 128);
  // creel bucket with today's catch peeking out
  ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.moveTo(52, WATER_Y - 2); ctx.lineTo(96, WATER_Y - 2); ctx.lineTo(90, WATER_Y + 24); ctx.lineTo(58, WATER_Y + 24); ctx.closePath(); ctx.fill();
  if (unsold().length) drawFishShape(74, WATER_Y - 8, 44, 1, unsold()[unsold().length - 1].sp, -.5);
  text(`creel ${unsold().length}`, 74, WATER_Y + 58, 11, '#ffe9c4', true, 'center');
  // angler: Maren, keeper of the ledger
  const ax = 168, ay = WATER_Y + 22, lean = S.state === 'fighting' ? clamp(S.tension / 260, .08, .42) : .06;
  ctx.strokeStyle = '#22303c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 14, ay); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 17, ay); ctx.stroke();
  ctx.strokeStyle = '#b84a5e'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + lean * 34, ay - 104); ctx.stroke();
  const hx = ax + lean * 40, hy = ay - 118;
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hx, hy, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2c22'; ctx.beginPath(); ctx.arc(hx - 3, hy - 4, 14, Math.PI * .9, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#e8a13a'; ctx.fillRect(hx - 19, hy - 13, 38, 6); // hat brim
  ctx.fillRect(hx - 11, hy - 24, 22, 12);
  text('MAREN · ledger keeper', ax - 6, ay - 146, 11, 'rgba(255,255,255,.9)', true, 'center');
  // rod, bent by tension
  const bend = S.state === 'fighting' ? S.tension * .55 : 6;
  const tipX = hx + 118, tipY = hy - 58 + bend * .55;
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4.5; ctx.beginPath();
  ctx.moveTo(hx + 8, hy + 22); ctx.quadraticCurveTo(hx + 74, hy - 34 + bend * .25, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(hx + 20, hy + 14, 8, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx + 12, hy + 26); ctx.lineTo(hx + 28, hy + 30); ctx.stroke();
  return { tipX, tipY };
}
function drawLineAndFish(tip) {
  // ambient labelled fish
  for (const f of fish) {
    drawFishShape(f.x, f.y, 52 * f.size, f.dir, f.sp);
    if (f.label) {
      const depthM = ((f.y - WATER_Y) / 50).toFixed(1);
      const label = `${f.sp.name.toUpperCase()} · ${f.sp.behaviour} · ${depthM}m`;
      ctx.font = 'bold 10px Georgia'; const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(6,20,32,.72)'; rr2(f.x - w / 2, f.y - 42, w, 17, 8); ctx.fill();
      text(label, f.x, f.y - 30, 10, RARITY_COLOR[f.sp.rarity], true, 'center');
    }
  }
  let end = null;
  if (S.state === 'fighting' && S.hooked) {
    const h = S.hooked; end = { x: h.x - 34, y: h.y - 4 };
    drawFishShape(h.x, h.y, 96, h.dir * (h.x > 300 ? -1 : 1) * -1, h.sp, h.jump ? -.45 : Math.sin(S.t * 5) * .12);
    if (h.sp.rarity !== 'common') for (let i = 0; i < 7; i++) {
      const a = S.t * 3 + i; ctx.fillStyle = RARITY_COLOR[h.sp.rarity];
      ctx.fillRect(h.x + Math.cos(a) * 52, h.y + Math.sin(a * 1.3) * 24, 3.5, 3.5);
    }
    const label = `ON THE LINE: ${h.sp.name} · ${h.kg.toFixed(1)}kg · ${h.sp.behaviour} · ${Math.round(S.distance)}m out`;
    ctx.font = 'bold 13px Georgia'; const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(90,20,20,.88)'; rr2(clamp(h.x - w / 2, 220, LAKE_R - w - 6), Math.max(WATER_Y + 10, h.y - 86), w, 26, 9); ctx.fill();
    ctx.strokeStyle = '#ffd94a'; ctx.stroke();
    text(label, clamp(h.x, 220 + w / 2, LAKE_R - w / 2 - 6), Math.max(WATER_Y + 28, h.y - 68), 13, '#fff3c4', true, 'center');
  } else if (['casting', 'waiting', 'bite'].includes(S.state)) {
    end = { x: S.bobber.x, y: S.bobber.y };
    ctx.fillStyle = '#e84a4a'; ctx.beginPath(); ctx.arc(end.x, end.y, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(end.x, end.y, 7, 0, Math.PI); ctx.fill();
    if (S.state === 'bite') text('!', end.x, end.y - 22, 30, '#ffd94a', true, 'center');
  } else if (S.state === 'idle') {
    // aim arc preview
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([4, 7]); ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 22; i++) { const t = i / 22;
      const x = lerp(tip.tipX, S.aimX, t), y = lerp(tip.tipY, WATER_Y + 6, t) - Math.sin(t * Math.PI) * (60 + S.power);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(S.aimX, WATER_Y + 6, 15 + Math.sin(S.t * 4) * 3, 0, 6.29); ctx.stroke();
    text(`cast ${Math.round(S.power)}%`, S.aimX, WATER_Y - 16, 12, '#fff3c4', true, 'center');
    end = { x: tip.tipX + 26, y: tip.tipY + 44 };
    ctx.fillStyle = '#e84a4a'; ctx.beginPath(); ctx.arc(end.x, end.y, 6, 0, 6.29); ctx.fill();
  }
  if (end) { // the line itself: sagging when slack, straight and trembling when tight
    const sag = S.state === 'fighting' ? clamp(46 - S.tension * .42, 2, 46) : 34;
    ctx.strokeStyle = S.tension > 88 && S.state === 'fighting' ? '#ff7a6e' : 'rgba(255,255,255,.92)';
    ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + end.x) / 2, (tip.tipY + end.y) / 2 + sag + (S.tension > 88 ? Math.sin(S.t * 40) * 2 : 0), end.x, end.y);
    ctx.stroke();
  }
  for (const r of S.ripples) { ctx.strokeStyle = `rgba(255,255,255,${r.life * .55})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .26, 0, 0, 6.29); ctx.stroke(); }
  for (const p of S.particles) { ctx.fillStyle = p.col; ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1; }
}

function meter(x, y, w, label, val, col) {
  text(label, x, y + 4, 11, '#cfe3ee', true);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; rr2(x + 74, y - 7, w, 13, 6); ctx.fill();
  ctx.fillStyle = col; rr2(x + 74, y - 7, w * clamp(val, 0, 100) / 100, 13, 6); ctx.fill();
  text(`${Math.round(val)}`, x + 82 + w, y + 4, 11, '#fff', true);
}
function drawHUD() {
  ctx.fillStyle = 'rgba(7,20,32,.94)'; ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = 'rgba(255,217,160,.5)'; ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  text('MOONMERE LEDGER', 16, 24, 21, '#ffd9a0', true);
  text('14 species · 6 baits · 8 quests · 5 rods · one dawn-to-dusk day', 16, 44, 11.5, '#a9c8da');
  const items = [
    [`${phase().name} ${clock()}`, S.weather], [`CAUGHT ${S.caught}`, `species seen ${S.seen.size}/14`],
    [`COINS ${S.coins}c`, `day worth ${dayWorth()}c unsold`], [`ROD: ${RODS[S.rod].name}`, `power ×${RODS[S.rod].power}`],
  ];
  items.forEach(([a, b], i) => { const x = 470 + i * 202;
    ctx.fillStyle = 'rgba(255,255,255,.07)'; rr2(x, 7, 192, 40, 8); ctx.fill();
    text(a, x + 12, 25, 14.5, '#fff3c4', true); text(b, x + 12, 42, 11, '#a9c8da'); });
  if (S.bannerT > 0) {
    ctx.font = 'bold 17px Georgia'; const w = ctx.measureText(S.banner).width + 36;
    ctx.fillStyle = 'rgba(70,34,10,.92)'; rr2(442 - w / 2, 64, w, 34, 10); ctx.fill();
    ctx.strokeStyle = '#ffd94a'; ctx.stroke();
    text(S.banner, 442, 87, 17, '#fff3c4', true, 'center');
  }
  // bottom control strip over the lake
  panel(12, 652, 860, 58);
  if (S.state === 'fighting') {
    text('LINE TENSION — keep it in the GREEN', 26, 674, 12, '#ffd9a0', true);
    const x = 26, w = 470;
    ctx.fillStyle = '#3a6ea8'; rr2(x, 682, w * .32, 16, 5); ctx.fill();
    ctx.fillStyle = '#3fae5e'; ctx.fillRect(x + w * .32, 682, w * .46, 16);
    ctx.fillStyle = '#d94a3a'; rr2(x + w * .78, 682, w * .22, 16, 5); ctx.fill();
    const nx = x + w * clamp(S.tension, 0, 100) / 100;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(nx, 678); ctx.lineTo(nx - 7, 666); ctx.lineTo(nx + 7, 666); ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2, 680, 4, 20);
    text(S.tension > 88 ? 'DANGER: line about to snap — RELEASE!' : S.tension < 20 ? 'SLACK: reel, or the hook shakes free!' : 'HOLD mouse / SPACE to reel · release on runs', 520, 676, 13, S.tension > 88 ? '#ff9a8a' : '#eaf4fb', true);
    meter(520, 696, 150, 'STAMINA', S.stamina, '#e8a13a');
    text(`distance ${Math.round(S.distance)}m`, 770, 700, 13, '#fff3c4', true);
  } else {
    text(S.state === 'bite' ? 'BITE! Click or SPACE — strike now!' :
      S.state === 'waiting' ? 'Waiting… deep bait finds deep fish. Watch the bobber dip.' :
      S.state === 'casting' ? 'Cast away…' : 'Mouse aims · click casts · hold to reel · 1-6 bait · S sell · H help · P pause', 26, 678, 15, '#eaf4fb', true);
    meter(26, 698, 180, 'CAST POWER', S.power, '#6fc3ff');
    text(`bait: ${BAITS[S.bait].name} ×${S.baitStock[S.bait]} (${BAITS[S.bait].note})`, 330, 702, 13, '#ffd9a0', true);
  }
}
function button(x, y, w, label, action, col = '#2e6f8e') {
  ctx.fillStyle = col; rr2(x, y, w, 30, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.stroke();
  text(label, x + w / 2, y + 20, 12.5, '#fff', true, 'center');
  S.buttons.push({ x, y, w, h: 30, action });
}
function drawSidePanel() {
  const x = 896, w = 372;
  ctx.fillStyle = 'rgba(7,20,32,.96)'; ctx.fillRect(x - 6, 54, W - x + 6, H - 54);
  // quests
  panel(x, 64, w, 168, 'QUESTS — today at Moonmere');
  S.quests.slice(0, 6).forEach((q, i) => {
    const y = 100 + i * 21;
    text(q.done ? '✓' : '○', x + 14, y, 14, q.done ? '#8fe3a8' : '#a9c8da', true);
    text(q.text, x + 36, y, 12.5, q.done ? '#8fe3a8' : '#eaf4fb');
    text(`${Math.min(q.progress, q.target)}/${q.target} · +${q.reward}c`, x + w - 12, y, 11.5, '#ffd9a0', false, 'right');
  });
  text(`+ 2 legend quests: 9kg fish (+120c) · the Queen (+500c)`, x + 14, 224, 11, '#a9c8da');
  // ledger log
  panel(x, 242, w, 218, `DAY LEDGER — log · caught ${S.caught} · unsold worth ${dayWorth()}c`);
  const rows = S.log.slice(-8).reverse();
  rows.forEach((e, i) => { const y = 282 + i * 21;
    drawFishShape(x + 26, y - 4, 30, 1, e.sp);
    text(`${e.at}  ${e.sp.name}`, x + 54, y, 12.5, RARITY_COLOR[e.sp.rarity], true);
    text(`${e.kg.toFixed(1)}kg`, x + 238, y, 12.5, '#eaf4fb');
    text(e.sold ? 'SOLD' : `${e.value}c`, x + w - 14, y, 12.5, e.sold ? '#8fe3a8' : '#ffd94a', true, 'right');
  });
  text(`Day so far: ${S.caught} caught · ${S.earned}c earned · ${dayWorth()}c in creel`, x + 14, 450, 12.5, '#fff3c4', true);
  // shop
  panel(x, 470, w, 182, 'SHOP');
  text(`what the day is worth · coins ${S.coins}c · creel ${dayWorth()}c`, x + w - 14, 490, 12.5, '#ffd94a', true, 'right');
  S.buttons = S.buttons.filter(b => b.y < 470);
  button(x + 14, 510, 164, `SELL ALL (${dayWorth()}c) [S]`, sellAll, '#3f7d3a');
  button(x + 190, 510, 168, `BUY 5× ${BAITS[S.bait].name} (${BAITS[S.bait].cost * 5}c)`, buyBait);
  const next = RODS[S.rod + 1];
  button(x + 14, 548, 344, next ? `UPGRADE ROD → ${next.name} (${next.cost}c) · ${next.note}` : 'ROD: Moonmere Master (max)', buyRod, '#7a4a8e');
  text('Bait hotbar (keys 1-6):', x + 14, 600, 11.5, '#a9c8da', true);
  BAITS.forEach((b, i) => { const bx = x + 14 + i * 59;
    ctx.fillStyle = i === S.bait ? '#e8a13a' : 'rgba(255,255,255,.1)'; rr2(bx, 608, 54, 34, 7); ctx.fill();
    text(`${i + 1} ${b.name.split(' ')[0]}`, bx + 27, 622, 10, i === S.bait ? '#23160a' : '#eaf4fb', true, 'center');
    text(`×${S.baitStock[i]}`, bx + 27, 636, 10.5, i === S.bait ? '#23160a' : '#ffd9a0', true, 'center');
    S.buttons.push({ x: bx, y: 608, w: 54, h: 34, action: () => { S.bait = i; banner(`Bait: ${b.name} — ${b.note}`, 1.8); } });
  });
  text('Fish bite by depth, bait & hour: mayfly at dawn, glow grub at night.', x + 14, 662, 11, '#a9c8da');
  // catch card
  if (S.card && S.cardT > 0) {
    const c = S.card, cx = 442;
    panel(cx - 210, 118, 420, 118);
    drawFishShape(cx - 130, 168, 118, 1, c.sp);
    text('CATCH COUNTED!', cx - 52, 146, 15, '#ffd94a', true);
    text(`${c.sp.name} · ${c.kg.toFixed(1)} kg`, cx - 52, 172, 20, RARITY_COLOR[c.sp.rarity], true);
    text(`${c.sp.rarity} · ${c.sp.behaviour} · worth ${c.value}c`, cx - 52, 196, 13, '#eaf4fb');
    text(`catch #${S.caught} today · in the ledger →`, cx - 52, 218, 12.5, '#a9c8da');
  }
  if (S.help) {
    panel(240, 150, 560, 330, 'HOW TO FISH MOONMERE');
    const lines = ['Mouse: aim the cast ring. Click: cast. Click again on the BITE dip to strike.',
      'Fight: HOLD mouse or SPACE to reel. Keep tension in the GREEN band.',
      'Red tension snaps the line; slack lets the hook shake free. Release on runs.',
      'Keys 1-6 choose bait — depth matters: mayfly skims, glow grub sinks.',
      'Fish feed by the clock: perch at dawn, eels and catfish after dark.',
      'S sells the creel, shop buttons buy bait and better rods.',
      'Finish quests for coin. The Queen of Moonmere rises at dusk and night…',
      'H closes help · P pauses. A full day runs dawn to night in 7 minutes.'];
    lines.forEach((l, i) => text(l, 264, 196 + i * 34, 14.5, '#eaf4fb'));
  }
  if (S.paused) text('PAUSED — P to resume', 442, 360, 30, '#fff3c4', true, 'center');
}

// --- input: any touch takes the rod from the attract demo ---
function takeOver() { if (S.demo) { S.demo = false; banner('Your rod now. Hold to reel — keep tension green!', 2.6); } }
function toGame(e) { const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
cv.addEventListener('mousemove', e => { const p = toGame(e);
  if (p.x < LAKE_R) { S.aimX = clamp(p.x, 300, 856); S.power = clamp(18 + (S.aimX - 260) / 7.2, 15, 100); } });
cv.addEventListener('mousedown', e => {
  const p = toGame(e); takeOver();
  for (const b of S.buttons) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  S.holding = true;
  if (S.state === 'idle' || S.state === 'landed') cast();
  else if (S.state === 'bite') { hookFish(pickBiter()); splash(S.bobber.x, WATER_Y, 18);
    banner(`HOOKED: ${S.hooked.sp.name} (${S.hooked.sp.rarity}) — hold to reel!`, 2.6); }
});
addEventListener('mouseup', () => S.holding = false);
addEventListener('keydown', e => {
  takeOver(); const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); S.holding = true;
    if (S.state === 'idle' || S.state === 'landed') cast();
    else if (S.state === 'bite') hookFish(pickBiter()); }
  if (k >= '1' && k <= '6') { S.bait = Number(k) - 1; banner(`Bait: ${BAITS[S.bait].name} — ${BAITS[S.bait].note}`, 1.8); }
  if (k === 's') sellAll(); if (k === 'b') buyBait(); if (k === 'r') buyRod();
  if (k === 'h') S.help = !S.help; if (k === 'p') S.paused = !S.paused;
  if (k === 'arrowleft') S.aimX = clamp(S.aimX - 24, 300, 856);
  if (k === 'arrowright') S.aimX = clamp(S.aimX + 24, 300, 856);
  S.power = clamp(18 + (S.aimX - 260) / 7.2, 15, 100);
});
addEventListener('keyup', e => { if (e.key === ' ') S.holding = false; });

// --- deterministic screenshot scenes: real gameplay states, staged by seed ---
seedLedger();
if (shot === 'landed') {
  S.dayT = .34; S.state = 'idle'; S.aimX = 640; S.power = 71;
  S.card = { sp: SPECIES[11], kg: 5.6, value: 672 }; S.cardT = 99; S.caught = 8;
  S.log.push({ sp: SPECIES[11], kg: 5.6, value: 672, at: clock(), sold: false }); S.seen.add('salmon');
  S.quests[1].progress = 1; S.quests[1].done = true; S.quests[2].progress = 8; S.quests[2].done = true;
  banner('LANDED! Ember Salmon · 5.6 kg · worth 672c — catch #8', 99);
  hookFish(SPECIES[4], 4.2); S.distance = 22; S.tension = 64; // next fight already on
} else if (shot === 'shop') {
  S.dayT = .45; S.coins = 214; S.earned = 286; S.bait = 4;
  hookFish(SPECIES[8], 8.7); S.distance = 27; S.tension = 71;
  banner('OLD BELL CATFISH ON! Shop prices the day at right →', 99);
} else if (shot === 'dusk') {
  S.dayT = .78; S.weather = 'dusk calm, moths rising';
  hookFish(SPECIES[12], 6.3); S.distance = 19; S.tension = 55; S.hooked.jump = .55;
  banner('MOTHWING RAY LEAPS AT DUSK — hold… release… hold!', 99);
} else if (shot === 'cover') {
  S.dayT = .14; banner('MOON TROUT ON! Keep tension in the green', 99);
}
document.getElementById('status').textContent =
  'Moonmere Ledger: 14 species, 6 baits, 8 quests, 5 rods. Catch counted in the day ledger; shop shows what the day is worth.';

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!S.paused) update(dt);
  ctx.save();
  if (S.shake) ctx.translate(rr(-S.shake, S.shake), rr(-S.shake, S.shake));
  drawScene();
  const tip = drawDockAndAngler();
  drawLineAndFish(tip);
  ctx.restore();
  S.buttons = [];
  drawHUD(); drawSidePanel();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
