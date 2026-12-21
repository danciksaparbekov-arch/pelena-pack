'use strict';
// Мир: блоковый рендер Планетария снаружи (g) и внутри (h); панель ведущего (f); запуск.

// ---------------------------------------------------------------- камера и блоки
class Cam {
  constructor(pos, target, f, cx = W / 2, cy = H / 2) {
    const d = sub(target, pos);
    Object.assign(this, { pos, f, cx, cy, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) });
  }
  tf(p) {
    let x = p[0] - this.pos[0], y = p[1] - this.pos[1], z = p[2] - this.pos[2];
    const cy = Math.cos(-this.yaw), sy = Math.sin(-this.yaw); [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    const cp = Math.cos(-this.pitch), sp = Math.sin(-this.pitch); [y, z] = [y * cp - z * sp, y * sp + z * cp];
    return [x, y, z];
  }
  pr(q) { const d = -q[2]; return [this.cx + q[0] * this.f / d, this.cy - q[1] * this.f / d, d]; }
  P(p) { return this.pr(this.tf(p)); }
  ray(qx, qy) {
    let v = [(qx - this.cx) / this.f, -(qy - this.cy) / this.f, -1];
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); v = [v[0], v[1] * cp - v[2] * sp, v[1] * sp + v[2] * cp];
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); v = [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    return nrm(v);
  }
}
const BT = {
  stone: { c: [118, 118, 124] }, stonebr: { c: [104, 104, 112] }, cobble: { c: [96, 96, 100] }, moss: { c: [70, 96, 58] }, leaf: { c: [52, 84, 46] },
  andes: { c: [140, 142, 146] }, white: { c: [208, 210, 214] }, smooth: { c: [176, 178, 184] }, dome: { c: [168, 174, 186] }, domeD: { c: [132, 138, 152] },
  glassLit: { c: [120, 190, 255], e: 1 }, doorLit: { c: [150, 200, 255], e: 1 }, iron: { c: [90, 92, 100] }, starRed: { c: [255, 70, 60], e: 1 },
  lamp: { c: [255, 205, 130], e: 1 }, mB: { c: [40, 80, 170] }, mG: { c: [220, 170, 70] }, mW: { c: [225, 225, 230] }, mR: { c: [190, 60, 50] },
  panel: { c: [112, 110, 108] }, winD: { c: [40, 44, 58] }, winL: { c: [255, 200, 120], e: 1 }, roof: { c: [80, 78, 84] },
  seat: { c: [128, 34, 46] }, seatD: { c: [94, 24, 34] }, oak: { c: [62, 44, 30] }, carpet: { c: [52, 24, 40] }, projB: { c: [52, 56, 70] }, projL: { c: [190, 225, 255], e: 1 },
  wallD: { c: [44, 38, 52] }, rail: { c: [150, 120, 70] },
};
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function faceCorners(x, y, z, d) {
  if (d[0] === 1) return [[x + 1, y, z], [x + 1, y, z + 1], [x + 1, y + 1, z]];
  if (d[0] === -1) return [[x, y, z + 1], [x, y, z], [x, y + 1, z + 1]];
  if (d[1] === 1) return [[x, y + 1, z], [x + 1, y + 1, z], [x, y + 1, z + 1]];
  if (d[1] === -1) return [[x, y, z], [x + 1, y, z], [x, y, z + 1]];
  if (d[2] === 1) return [[x, y, z + 1], [x + 1, y, z + 1], [x, y + 1, z + 1]];
  return [[x + 1, y, z], [x, y, z], [x + 1, y + 1, z]];
}
class Vox {
  constructor() { this.m = new Map(); }
  k(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, t) { this.m.set(this.k(x, y, z), t); }
  get(x, y, z) { return this.m.get(this.k(x, y, z)); }
  del(x, y, z) { this.m.delete(this.k(x, y, z)); }
}
const SHADE = d => d[1] === 1 ? 1 : d[1] === -1 ? 0.45 : d[0] === 1 ? 0.8 : d[0] === -1 ? 0.62 : d[2] === 1 ? 0.88 : 0.56;
// рендер блоков; o.light — общий свет, o.fog — цвет тумана, o.fogNear/Far
function renderVox(v, cam, o = {}) {
  const faces = [];
  for (const [key, t] of v.m) {
    const [x, y, z] = key.split(',').map(Number), bt = BT[t];
    for (const d of DIRS) {
      const nt = v.get(x + d[0], y + d[1], z + d[2]);
      if (nt && !(BT[nt].tr)) continue;
      const fc = [x + 0.5 + d[0] * 0.5, y + 0.5 + d[1] * 0.5, z + 0.5 + d[2] * 0.5], toCam = sub(cam.pos, fc);
      if (dot(toCam, d) <= 0) continue;
      const cs = faceCorners(x, y, z, d), C = add(cs[1], sub(cs[2], cs[0]));
      const q = [cs[0], cs[1], C, cs[2]].map(p => cam.tf(p));
      if (q.some(p => -p[2] < 0.25)) continue;
      faces.push({ x, y, z, t, bt, d, q, dist: len(toCam) });
    }
  }
  faces.sort((a, b) => b.dist - a.dist);
  const glows = [];
  const light = o.light ?? 1, tintL = o.tint || [1, 1, 1];
  for (const f of faces) {
    const p = f.q.map(q => cam.pr(q));
    const size = Math.max(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]));
    const N = clamp(Math.round(size / 6), 1, 4);
    const fogK = o.fog ? clamp((f.dist - (o.fogNear ?? 30)) / ((o.fogFar ?? 160) - (o.fogNear ?? 30)), 0, 0.92) : 0;
    const sh = f.bt.e ? 1 : SHADE(f.d) * light;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const bl = (u, w) => { const a = [lerp(p[0][0], p[1][0], u), lerp(p[0][1], p[1][1], u)], b = [lerp(p[3][0], p[2][0], u), lerp(p[3][1], p[2][1], u)]; return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; };
      const c4 = [bl(i / N, j / N), bl((i + 1) / N, j / N), bl((i + 1) / N, (j + 1) / N), bl(i / N, (j + 1) / N)];
      const nz = f.bt.e ? 0.92 + 0.16 * hash(f.x, f.y, f.z, i, j) : 0.82 + 0.3 * hash(f.x, f.y, f.z, i * 3 + j, f.d[0] + 2 * f.d[1] + 4 * f.d[2]);
      let c = f.bt.e ? mul(f.bt.c, nz) : [f.bt.c[0] * sh * nz * tintL[0], f.bt.c[1] * sh * nz * tintL[1], f.bt.c[2] * sh * nz * tintL[2]];
      if (fogK) c = mix(c, o.fog, fogK);
      ctx.beginPath(); ctx.moveTo(c4[0][0], c4[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(c4[k][0], c4[k][1]); ctx.closePath();
      ctx.fillStyle = rgba(c, 1); ctx.fill(); ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = 0.7; ctx.stroke();
    }
    if (f.bt.e) glows.push({ x: (p[0][0] + p[2][0]) / 2, y: (p[0][1] + p[2][1]) / 2, s: size, c: f.bt.c, fogK });
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const g of glows) halo(g.x, g.y, g.s * 2.2, g.c, 0.16 * (1 - g.fogK));
  ctx.restore();
}

// ---------------------------------------------------------------- Планетарий: снаружи
function buildExterior() {
  const v = new Vox(), r = rng(3);
  for (let x = -44; x <= 34; x++) for (let z = -36; z <= 70; z++) {
    const h = hash(x, z, 5);
    v.set(x, -1, z, h < 0.06 ? 'moss' : h < 0.14 ? 'cobble' : ((x + z) & 3) ? 'stone' : 'stonebr');
  }
  for (let x = -15; x <= 15; x++) for (let z = -15; z <= 18; z++) for (let y = 0; y <= 1; y++) v.set(x, y, z, 'andes');
  for (let x = -8; x <= 8; x++) { v.set(x, 0, 19, 'andes'); v.set(x, 0, 20, 'andes'); v.set(x, 1, 19, 'andes'); }
  // барабан
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) {
    const d = Math.hypot(x, z); if (d < 10.4 || d > 11.6) continue;
    const a = Math.atan2(z, x), slot = ((a * 16 / TAU) % 1 + 1) % 1;
    for (let y = 2; y <= 8; y++) v.set(x, y, z, (Math.abs(slot - 0.5) < 0.16 && y >= 3 && y <= 7) ? 'glassLit' : 'white');
  }
  for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) { const d = Math.hypot(x, z); if (d >= 10.4 && d <= 12.7) v.set(x, 9, z, 'smooth'); }
  // купол
  const R = 11.6;
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) for (let y = 10; y <= 21; y++) {
    const d = Math.hypot(x, y - 9, z); if (d > R || d < R - 1.25) continue;
    v.set(x, y, z, (y % 3 === 0) ? 'domeD' : 'dome');
  }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.hypot(x, z) > 2.3) continue; v.set(x, 21, z, 'glassLit'); v.set(x, 22, z, 'smooth'); }
  for (let y = 23; y <= 27; y++) v.set(0, y, 0, 'iron');
  for (const [dx, dy] of [[0, 0], [0, 1], [0, 2], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1]]) v.set(dx, 29 + dy, 0, 'starRed');
  // портик и вход
  for (let x = -7; x <= 7; x++) for (let z = 11; z <= 17; z++) { v.set(x, 8, z, 'smooth'); }
  for (let x = -7; x <= 7; x++) { v.set(x, 9, 17, 'white'); v.set(x, 10, 17, 'white'); }
  for (const cx of [-6, -3, 3, 6]) for (let y = 2; y <= 7; y++) v.set(cx, y, 17, 'white');
  for (let x = -2; x <= 2; x++) for (let y = 2; y <= 6; y++) for (let z = 9; z <= 12; z++) { if (v.get(x, y, z)) v.set(x, y, z, 'doorLit'); }
  // мозаика «космос» на стене слева
  const art = ['BBBBBBBBB', 'BWBBBGBBB', 'BBBBGGGBB', 'BBBBWRWBB', 'BGBBWRWBB', 'BBBGWWWGB', 'BBBBGBGBB', 'BBWBBBBBW'];
  for (let j = 0; j < art.length; j++) for (let i = 0; i < 9; i++) { const ch = art[j][i]; v.set(-31 + i, 9 - j, 4, { B: 'mB', W: 'mW', G: 'mG', R: 'mR' }[ch]); }
  for (let y = 0; y <= 9; y++) { v.set(-32, y, 4, 'white'); v.set(-22, y, 4, 'white'); }
  for (let x = -32; x <= -22; x++) { v.set(x, 10, 4, 'smooth'); v.set(x, 0, 4, 'white'); v.set(x, 1, 4, 'white'); }
  // фонари
  for (const [lx, lz] of [[-20, 26], [12, 28], [-30, 4]]) { for (let y = 0; y <= 4; y++) v.set(lx, y, lz, 'iron'); v.set(lx, 5, lz, 'lamp'); v.set(lx, 6, lz, 'iron'); }
  // запустение: мох, листва, лианы
  for (const [key, t] of [...v.m]) {
    const [x, y, z] = key.split(',').map(Number);
    if ((t === 'andes' && y === 1) && !v.get(x, 2, z) && hash(x, z, 9) < 0.08) v.set(x, 2, z, 'leaf');
    if ((t === 'dome' || t === 'domeD') && y <= 13 && hash(x, y, z, 2) < 0.12) v.set(x, y, z, 'moss');
    if (t === 'white' && y === 8 && hash(x, z, 4) < 0.25) { const n = 1 + (hash(x, z, 6) * 4 | 0); const dd = Math.hypot(x, z); for (let k = 1; k <= n; k++) { const ox = Math.round(x * (dd + 1) / dd), oz = Math.round(z * (dd + 1) / dd); if (!v.get(ox, 8 - k + 1, oz)) v.set(ox, 8 - k + 1, oz, 'leaf'); } }
  }
  // панельные дома на фоне
  const house = (x0, x1, z0, z1, h) => {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = 0; y < h; y++) {
      const edge = x === x0 || x === x1 || z === z0 || z === z1; if (!edge && y !== h - 1) continue;
      const m3 = n => ((n % 3) + 3) % 3; const win = edge && y % 3 === 1 && m3((x0 === x || x1 === x) ? z : x) === 1 && y < h - 1;
      v.set(x, y, z, y === h - 1 ? 'roof' : win ? (hash(x, y, z) < 0.07 ? 'winL' : 'winD') : 'panel');
    }
  };
  house(-80, -46, -70, -60, 24); house(30, 64, -80, -70, 30); house(-30, 10, -120, -110, 36); house(60, 70, -40, 0, 21);
  return v;
}
function skyAndFar(cam, t) {
  const hy = cam.P([cam.pos[0] - 1000 * Math.sin(cam.yaw), cam.pos[1], cam.pos[2] - 1000 * Math.cos(cam.yaw)])[1];
  const g = ctx.createLinearGradient(0, 0, 0, hy + 40);
  g.addColorStop(0, '#07061a'); g.addColorStop(0.45, '#1c1a4a'); g.addColorStop(0.8, '#3e4a8c'); g.addColorStop(1, '#7f93c8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy + 40);
  dust(t, 0.9, (x, y) => y < hy - 80);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(1520, 170, 160, '#cfe0ff', 0.35); ctx.restore();
  ctx.fillStyle = '#e6eeff'; ctx.beginPath(); ctx.arc(1520, 170, 34, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(150,170,220,0.5)'; ctx.beginPath(); ctx.arc(1508, 160, 8, 0, TAU); ctx.arc(1530, 182, 6, 0, TAU); ctx.fill();
  // далёкие острова над Пеленой
  const isl = [[180, 0.6, 160], [520, 0.35, 90], [1250, 0.45, 120], [1700, 0.7, 200]];
  for (const [x, k, w] of isl) {
    const y = hy - 20 - k * 60;
    ctx.fillStyle = rgba(mix('#2a2f5c', '#7f93c8', 0.55 - k * 0.3), 1);
    ctx.beginPath(); ctx.moveTo(x - w, y); for (let i = 0; i <= 10; i++) ctx.lineTo(x - w + i * w / 5, y - 10 - hash(i, x) * 22 * k); ctx.lineTo(x + w, y);
    ctx.lineTo(x + w * 0.4, y + 40 * k + 20); ctx.lineTo(x, y + 90 * k + 30); ctx.lineTo(x - w * 0.5, y + 30 * k + 10); ctx.closePath(); ctx.fill();
  }
  // Пелена — море тумана у горизонта
  const fg = ctx.createLinearGradient(0, hy - 60, 0, hy + 60); fg.addColorStop(0, 'rgba(150,170,230,0)'); fg.addColorStop(0.6, 'rgba(150,170,230,0.75)'); fg.addColorStop(1, 'rgba(120,140,210,0.95)');
  ctx.fillStyle = fg; ctx.fillRect(0, hy - 60, W, 120);
  ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(FOG.low, 0, hy - 300, W, 360); ctx.restore();
  const gg = ctx.createLinearGradient(0, hy, 0, H); gg.addColorStop(0, '#3a4270'); gg.addColorStop(1, '#1a1a2a'); ctx.fillStyle = gg; ctx.fillRect(0, hy + 40, W, H);
  return hy;
}
let EXT = null;
function viewG(t) {
  EXT = EXT || buildExterior();
  const cam = new Cam([-34, 7.5, 50], [-6, 11.5, 0], 1000);
  skyAndFar(cam, t);
  renderVox(EXT, cam, { light: 0.66, tint: [0.84, 0.9, 1.12], fog: [96, 112, 170], fogNear: 60, fogFar: 320 });
  // луч из фонаря купола
  const top = cam.P([0, 23, 0]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const bg = ctx.createLinearGradient(top[0], top[1], top[0], 0); bg.addColorStop(0, 'rgba(150,170,255,0.35)'); bg.addColorStop(1, 'rgba(150,170,255,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(top[0] - 20, top[1]); ctx.lineTo(top[0] + 20, top[1]); ctx.lineTo(top[0] + 90, 0); ctx.lineTo(top[0] - 90, 0); ctx.closePath(); ctx.fill();
  halo(top[0], top[1], 120, '#a8b8ff', 0.35);
  // звёзды-созвездие над куполом
  const cs = [[-60, -260], [-10, -330], [70, -300], [120, -380], [30, -420]];
  ctx.strokeStyle = 'rgba(190,200,255,0.35)'; ctx.setLineDash([2, 5]); ctx.beginPath(); cs.forEach(([dx, dy], i) => i ? ctx.lineTo(top[0] + dx, top[1] + dy) : ctx.moveTo(top[0] + dx, top[1] + dy)); ctx.stroke(); ctx.setLineDash([]);
  for (const [dx, dy] of cs) { halo(top[0] + dx, top[1] + dy, 16, P.lav, 0.5); star4(top[0] + dx, top[1] + dy, 9, '#fff', 0.9); }
  ctx.restore();
  // надпись на портике
  const a = cam.P([-7, 10.9, 18.01]), b = cam.P([8, 10.9, 18.01]), c = cam.P([-7, 9, 18.01]);
  const sc = mk(15 * 16, 2 * 16), g = sc.getContext('2d');
  withCtx(g, () => { text('ПЛАНЕТАРИЙ', 120, 9, { u: 2, b: true, c: '#3a3a8a', align: 'center' }); });
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.setTransform((b[0] - a[0]) / sc.width, (b[1] - a[1]) / sc.width, (c[0] - a[0]) / sc.height, (c[1] - a[1]) / sc.height, a[0], a[1]); ctx.drawImage(sc, 0, 0); ctx.restore();
  // игрок у входа
  const pp = cam.P([3.5, 2, 23.5]);
  const pv = new View(pp[0], pp[1] - 16 * (cam.f / pp[2]) / 16, cam.f / pp[2] / 16, -0.9, 0.05, 1e6);
  pv.tf = function (p) { let q = rotYp(p, this.yaw); return [q[0], q[1], q[2]]; };
  pv.cy = pp[1]; pv.pr = function (q) { return [this.cx + q[0] * this.S, this.cy - q[1] * this.S, q[2]]; };
  drawFigure(pv, { skin: 'steve', gb: 0, glow: 'transparent', eyes: false });
  vignette(0.55);
  // подпись места (как титр при входе в локацию)
  text('ПЛАНЕТАРИЙ', 70, H - 170, { u: 5, b: true, c: '#e6e0ff', g: 'rgba(150,140,255,0.8)', gb: 22 });
  text('заброшенный город · здесь открывается Познание', 74, H - 104, { u: 2, c: P.lav });
  text('Сядь в кресло под куполом (ПКМ)', 74, H - 74, { u: 2, c: P.dim });
}

// ---------------------------------------------------------------- Планетарий: внутри
function buildInterior(cam) {
  const v = new Vox();
  for (const [ring_, n] of [[4.9, 22], [6.9, 30]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.round(Math.cos(a) * ring_), z = Math.round(Math.sin(a) * ring_);
    if (Math.hypot(x - cam.pos[0], z - cam.pos[2]) < 4.2) continue;
    const ox = Math.round(Math.cos(a) * (ring_ + 1)), oz = Math.round(Math.sin(a) * (ring_ + 1));
    if (v.get(x, 0, z)) continue;
    v.set(x, 0, z, 'seat'); if (!v.get(ox, 1, oz)) v.set(ox, 1, oz, 'seatD'); if (!v.get(ox, 0, oz)) v.set(ox, 0, oz, 'oak');
  }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = Math.round(Math.cos(a) * 3.2), z = Math.round(Math.sin(a) * 3.2); v.set(x, 0, z, 'rail'); }
  for (let y = 0; y <= 1; y++) v.set(0, y, 0, 'iron');
  const ball = (cx, cy, cz, R) => { for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { if (Math.hypot(x, y, z) > R) continue; v.set(cx + x, cy + y, cz + z, 'projB'); } };
  ball(-2, 2, 0, 1.15); ball(2, 3, 0, 1.15);
  v.set(-1, 2, 0, 'iron'); v.set(0, 2, 0, 'iron'); v.set(1, 3, 0, 'iron');
  return v;
}
const DOME = { c: [0, 4, 0], R: 11.5 };
function domeTrace(cam, scale, dark) {
  const w = W / scale | 0, h = H / scale | 0, c = mk(w, h), g = c.getContext('2d'), id = g.createImageData(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const d = cam.ray(px * scale + scale / 2, py * scale + scale / 2), o = sub(cam.pos, DOME.c);
    const b = dot(o, d), cc = dot(o, o) - DOME.R * DOME.R, tt = -b + Math.sqrt(b * b - cc);
    let p = add(cam.pos, scl(d, tt)), col;
    if (p[1] >= 4) {
      const bx = Math.floor(p[0]), by = Math.floor(p[1]), bz = Math.floor(p[2]);
      const v = 0.85 + 0.25 * hash(bx, by, bz), panel = (by % 3 === 0) ? 0.8 : 1;
      const zen = clamp((p[1] - 4) / 11, 0, 1);
      col = mul([20, 20, 44], v * panel * (0.75 + 0.5 * zen));
      if (p[1] < 4.6) col = mix(col, [90, 170, 255], 0.55 * (1 - (p[1] - 4) / 0.6));
    } else {
      const a2 = d[0] * d[0] + d[2] * d[2], b2 = cam.pos[0] * d[0] + cam.pos[2] * d[2], c2 = cam.pos[0] ** 2 + cam.pos[2] ** 2 - DOME.R ** 2;
      const t2 = (-b2 + Math.sqrt(b2 * b2 - a2 * c2)) / a2; p = add(cam.pos, scl(d, t2));
      if (p[1] >= 0) { const v = 0.85 + 0.25 * hash(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2]), 3); col = mul([46, 38, 54], v); if (p[1] > 3.3) col = mix(col, [90, 170, 255], 0.35); }
      else { const t3 = -cam.pos[1] / d[1]; p = add(cam.pos, scl(d, t3)); const v = 0.85 + 0.25 * hash(Math.floor(p[0]), Math.floor(p[2]), 7); col = mul([52, 24, 40], v * 0.9); }
    }
    col = mul(col, dark);
    const i = (py * w + px) * 4; id.data[i] = col[0]; id.data[i + 1] = col[1]; id.data[i + 2] = col[2]; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); return c;
}
const IN_CAM = () => new Cam([0.6, 2.2, 9.9], [-0.3, 8.4, -3], 760);
let IN_VOX = null, IN_DOME = null;
const DOME_STARS = (() => { const r = rng(21), out = []; for (let i = 0; i < 1100; i++) { const u = r(), a = r() * TAU, y = Math.sqrt(u) * 0.98 + 0.02, rr_ = Math.sqrt(1 - y * y); out.push({ p: [Math.cos(a) * rr_, y, Math.sin(a) * rr_], s: 0.6 + r() ** 4 * 3, ph: r() * TAU, c: [P.ink, P.lav, P.cyan, P.ice, '#ffe7c2'][(r() * 5) | 0] }); } return out; })();
function domePoint(dir) { return add(DOME.c, scl(dir, DOME.R * 0.985)); }
function drawInterior(t, o = {}) {
  const cam = IN_CAM();
  IN_VOX = IN_VOX || buildInterior(cam);
  IN_DOME = IN_DOME || domeTrace(cam, 2, 1);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(IN_DOME, 0, 0, W, H); ctx.restore();
  // звёзды на куполе
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of DOME_STARS) {
    const q = cam.tf(domePoint(s.p)); if (-q[2] < 0.5) continue; const p = cam.pr(q);
    if (p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H) continue;
    const tw_ = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph));
    ctx.fillStyle = rgba(s.c, 0.8 * tw_); ctx.fillRect(p[0], p[1], s.s, s.s);
    if (s.s > 2.6) { halo(p[0], p[1], 10, s.c, 0.3 * tw_); star4(p[0], p[1], 7 * tw_, s.c, 0.9); }
  }
  // млечная полоса
  ctx.globalAlpha = 0.18; ctx.save(); ctx.translate(W / 2, 300); ctx.rotate(-0.35); ctx.drawImage(FOG.b, -1100, -160, 2200, 320); ctx.restore(); ctx.globalAlpha = 1;
  ctx.restore();
  if (o.figure !== false) {
    // созвездия по куполу
    const CONS = [[-0.55, 0.62, 'ВЕНЕЦ', '#c4b5fd'], [0.62, 0.55, 'ШУЙЦА', '#c99bff'], [-0.95, 0.25, 'ДЕСНИЦА', '#93c5fd'], [0.98, 0.2, 'СТОПЫ', '#67e8f9']];
    CONS.forEach(([ax, el, name, colr], ci) => {
      const r = rng(40 + ci), base = [ax, el, -0.6]; const pts = [];
      for (let i = 0; i < 6; i++) pts.push(nrm(add(base, [(r() - 0.5) * 0.35, (r() - 0.5) * 0.25, (r() - 0.5) * 0.2])));
      const sp = pts.map(d => cam.P(domePoint(d)));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(colr, 0.4); ctx.setLineDash([2, 5]); ctx.lineWidth = 1.2;
      ctx.beginPath(); sp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
      sp.forEach((p, i) => { halo(p[0], p[1], 14, colr, 0.45); star4(p[0], p[1], i % 2 ? 6 : 9, '#fff', 0.85); });
      ctx.restore();

    });
  }
  renderVox(IN_VOX, cam, { light: 0.42, tint: [0.75, 0.8, 1.25] });
  // лучи проектора
  const balls = [cam.P([-1.5, 2.5, 0.5]), cam.P([2.5, 3.5, 0.5])];
  if (o.figure !== false) {
    const view = new View(960, 360, 10.5, -0.35, 0.05, 120);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const n of NODES) { const p = view.P(nodePt(n)); const b = balls[p[0] < 960 ? 0 : 1]; const g = ctx.createLinearGradient(b[0], b[1], p[0], p[1]); g.addColorStop(0, rgba(n.col, 0.25)); g.addColorStop(1, rgba(n.col, 0.03)); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
    const cone = ctx.createRadialGradient(960, 360, 10, 960, 360, 420); cone.addColorStop(0, 'rgba(110,120,255,0.16)'); cone.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = cone; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const pos = drawBody(view, t, { holo: true, skin: 'holo', alpha: 0.55, ground: false, nodeSize: 6.5, hover: 'des' });
    for (const n of NODES) { const p = pos[n.id]; if (n.id === 'hre' || n.id === 'kry') continue; const left = p.x < 958; text(n.name, p.x + (left ? -24 : 24), p.y - 8, { c: n.col, align: left ? 'right' : 'left', a: 0.9, g: rgba(n.col, 0.6) }); }
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const b of balls) { halo(b[0], b[1], 90, '#bfe0ff', 0.3); const r = rng(b[0] | 0); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 70; const x = b[0] + Math.cos(a) * d, y = b[1] + Math.sin(a) * d * 0.9; halo(x, y, 7, '#d8ecff', 0.6); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); } } ctx.restore();
  if (o.ui !== false) {
    vignette(0.6);
    topBar('Тело');
    statusBar('ЛКМ по точке — созвездие · тяни — вращать · Shift — встать');
  }
}
function viewH(t) { drawInterior(t, {}); }

// ---------------------------------------------------------------- (f) панель ведущего F7
function pill(x, y, label, on, o = {}) {
  const w = tw(label, 2) + 30;
  rr(x, y, w, 30, 15); ctx.fillStyle = on ? '#ece8f2' : 'rgba(20,18,26,0.9)'; ctx.fill(); ctx.strokeStyle = on ? '#ece8f2' : '#3d3750'; ctx.lineWidth = 1.5; ctx.stroke();
  text(label, x + 15, y + 8, { c: on ? '#14121a' : (o.c || '#d8d2e6') });
  return w;
}
function pbtn(x, y, w, label, kind = 'row', o = {}) {
  const h = o.h || 34;
  rr(x, y, w, h, 3);
  ctx.fillStyle = kind === 'gold' ? '#f0b45a' : kind === 'dis' ? '#1c1924' : '#2c2738'; ctx.fill();
  ctx.strokeStyle = kind === 'gold' ? '#f7cd8a' : kind === 'dis' ? '#2c2738' : '#4a4262'; ctx.lineWidth = 1; ctx.stroke();
  text(label, x + w / 2, y + h / 2 - 7, { c: kind === 'gold' ? '#1e1408' : kind === 'dis' ? '#5a546c' : '#ece8f2', align: 'center' });
}
function viewF(t) {
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(IMG.game, 0, 0, W, H); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H);
  const X = 300, Y = 120, PW = 1320, PH = 830;
  rr(X, Y, PW, PH, 6); ctx.fillStyle = '#14121a'; ctx.fill(); ctx.strokeStyle = '#2c2738'; ctx.lineWidth = 2; ctx.stroke();
  text('ПЕЛЕНА', X + 18, Y + 12, { c: '#b9a7e0', b: true }); text('ведущий · F7', X + 18, Y + 32, { c: '#8a83a0' });
  const tabs = ['1 Обзор', '2 Мир', '3 Колонии', '4 Порт', '5 Игроки', '6 Инструменты'];
  let tx = X + 195;
  tabs.forEach(s => { const on = s.startsWith('5'); const w = tw(s, 2) + 30; if (on) { ctx.fillStyle = '#1e1b28'; ctx.fillRect(tx - 10, Y + 6, w, 40); ctx.fillStyle = '#f0b45a'; ctx.fillRect(tx - 10, Y + 44, w, 2); } text(s[0], tx, Y + 18, { c: on ? '#f0b45a' : '#8a83a0' }); text(s.slice(1), tx + 10, Y + 18, { c: on ? '#ece8f2' : '#b4aec6' }); tx += w + 22; });
  rr(X + PW - 186, Y + 9, 170, 34, 3); ctx.fillStyle = '#1c1924'; ctx.fill(); ctx.strokeStyle = '#3d3750'; ctx.stroke(); text('F1', X + PW - 172, Y + 19, { c: '#ece8f2', b: true }); text('Подсказки', X + PW - 140, Y + 19, { c: '#ece8f2' });
  ctx.fillStyle = '#2c2738'; ctx.fillRect(X, Y + 52, PW, 1);
  let px = X + 22;
  for (const s of ['Действия', 'Атрибуты', 'Эффекты', 'Умения', 'Познание', 'Метки', 'Шрамы', 'Ведущие']) px += pill(px, Y + 64, s, s === 'Познание') + 8;
  const onW = text('Онлайн 4 из 5', X + PW - 22, Y + 72, { c: '#ece8f2', align: 'right' }); text('День 3 · 18:40', X + PW - 46 - onW, Y + 72, { c: '#8a83a0', align: 'right' });
  ctx.fillStyle = '#2c2738'; ctx.fillRect(X, Y + 106, PW, 1);
  const top = Y + 120;
  text('Познание', X + 22, top, { b: true }); text('Искры, звёзды и следы игроков · места: Планетарий (город) и Звёздные камни (2)', X + 150, top, { c: '#8a83a0' });
  // колонка 1: игроки
  const c1 = X + 22; let y = top + 36;
  text('Игроки', c1, y, { c: '#b4aec6' }); y += 26;
  const pl = [['Mirra', '✦ 3 · изуч. 21 · следов 5', 1, 1], ['Bekzat', '✦ 1 · изуч. 17 · следов 2', 1, 0], ['Kirito_07', '✦ 0 · изуч. 24 · следов 3', 1, 0], ['Тимур', '✦ 2 · изуч. 9 · не в сети', 0, 0]];
  for (const [n, s, on, sel] of pl) {
    rr(c1, y, 300, 52, 3); ctx.fillStyle = sel ? '#3a3350' : '#2c2738'; ctx.fill(); if (sel) { ctx.strokeStyle = '#b9a7e0'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = on ? '#b9a7e0' : '#4a4462'; ctx.beginPath(); ctx.arc(c1 + 16, y + 17, 5, 0, TAU); ctx.fill();
    text(n, c1 + 30, y + 9, { c: on ? '#ece8f2' : '#8a83a0' }); text(s, c1 + 30, y + 29, { c: '#8a83a0' }); y += 58;
  }
  y += 8;
  pbtn(c1, y, 300, '✦ +1 Искра всем в сети'); y += 42;
  pbtn(c1, y, 300, 'Записки…'); y += 42;
  pbtn(c1, y, 300, 'Мои условия (3)'); y += 54;
  text('Места познания', c1, y, { c: '#b4aec6' }); y += 26;
  pbtn(c1, y, 300, 'Поставить Звёздный камень'); y += 42;
  pbtn(c1, y, 300, 'Убрать камень'); y += 42;
  pbtn(c1, y, 300, 'Планетарий: построен ✓', 'dis');
  // колонка 2: выбранный игрок
  const c2 = X + 344; y = top + 36;
  text('Mirra', c2, y, { b: true }); text('в сети · Болото', c2 + 80, y, { c: '#8a83a0' }); y += 30;
  rr(c2, y, 400, 64, 3); ctx.fillStyle = '#1c1924'; ctx.fill(); ctx.strokeStyle = '#2c2738'; ctx.stroke();
  text('Искры', c2 + 14, y + 10, { c: '#8a83a0' }); text('✦ 3', c2 + 14, y + 30, { c: '#f0b45a', u: 3, b: true });
  pbtn(c2 + 130, y + 15, 56, '−1'); pbtn(c2 + 194, y + 15, 56, '+1', 'gold'); pbtn(c2 + 258, y + 15, 56, '+3');
  y += 80;
  text('Созвездия', c2, y, { c: '#b4aec6' }); text('изуч. · осм. · всего', c2 + 400, y, { c: '#5a546c', align: 'right' }); y += 26;
  NODES.forEach((n, i) => {
    const cx = c2 + (i % 3) * 136, cy = y + Math.floor(i / 3) * 76, sel = n.id === 'des';
    rr(cx, cy, 128, 68, 3); ctx.fillStyle = sel ? '#3a3350' : '#2c2738'; ctx.fill(); if (sel) { ctx.strokeStyle = '#f0b45a'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = n.col; diamond(cx + 14, cy + 17, 4); ctx.fill();
    text(n.name[0] + n.name.slice(1).toLowerCase(), cx + 26, cy + 10, { c: '#ece8f2' });
    text(`${n.L} · ${n.K} · ${n.T}`, cx + 12, cy + 32, { c: '#b4aec6' });
    ctx.fillStyle = '#1c1924'; ctx.fillRect(cx + 12, cy + 54, 104, 4); ctx.fillStyle = rgba(n.col, 0.4); ctx.fillRect(cx + 12, cy + 54, 104 * n.K / n.T, 4); ctx.fillStyle = n.col; ctx.fillRect(cx + 12, cy + 54, 104 * n.L / n.T, 4);
  });
  y += 3 * 76 + 14;
  text('Последнее', c2, y, { c: '#b4aec6' }); y += 26;
  const log = [['19:02', 'осмыслила «Обратный серп»'], ['18:40', 'след: пала рядом с Колоссом'], ['18:10', 'изучила «Прыжок-удар» (✦ 1)'], ['вчера', 'нашла записку «Часовщик»']];
  for (const [tm, s] of log) { text(tm, c2, y, { c: '#5a546c' }); text(s, c2 + 70, y, { c: '#d8d2e6' }); y += 24; }
  // колонка 3: звёзды созвездия
  const c3 = X + 768, cw3 = PW - 768 - 22; y = top + 36;
  text('Десница', c3, y, { c: '#b4aec6' });
  let fx = c3 + cw3; for (const f of ['все', '?', 'осм.', 'изуч.'].reverse()) { const w = tw(f, 2) + 30; fx -= w; pill(fx, y - 8, f, f === '?'); fx -= 6; }
  y += 30;
  const rows = [['?', 'Небесный камень', 'ульта · следы 2 из 3', 1], ['?', 'Приговор', 'ульта · следы 0 из 2', 0], ['?', 'Хоровод клинков', 'следы 1 из 2', 0], ['?', 'Прожектор', 'следы 0 из 2', 0]];
  for (const [st, n, s, sel] of rows) {
    rr(c3, y, cw3, 40, 3); ctx.fillStyle = sel ? '#3a3350' : '#2c2738'; ctx.fill(); if (sel) { ctx.strokeStyle = '#b9a7e0'; ctx.lineWidth = 1.5; ctx.stroke(); }
    text(st, c3 + 14, y + 12, { c: '#f0b45a', b: true }); text(n, c3 + 36, y + 12, { c: '#ece8f2' }); text(s, c3 + cw3 - 14, y + 12, { c: '#8a83a0', align: 'right' }); y += 46;
  }
  y += 6;
  rr(c3, y, cw3, 300, 3); ctx.fillStyle = '#1c1924'; ctx.fill(); ctx.strokeStyle = '#3a3350'; ctx.lineWidth = 1; ctx.stroke();
  let yy = y + 14;
  text('Небесный камень', c3 + 14, yy, { b: true }); text('для Mirra: ?', c3 + cw3 - 14, yy, { c: '#f0b45a', align: 'right' }); yy += 26;
  yy += para('Загадка: «Камень падает дважды: раз — с неба, раз — в память…»', c3 + 14, yy, cw3 - 28, { c: '#b4aec6', lh: 22 });
  text('Ответы: метеор, метеорит, звездопад', c3 + 14, yy, { c: '#8a83a0' }); yy += 30;
  const tr = [[1, 'Побывать в Каньонах'], [1, 'Пережить бой с Колоссом'], [0, 'Разгадать загадку']];
  for (const [ok, s] of tr) { text(ok ? '✓' : '○', c3 + 16, yy, { c: ok ? '#9be5b0' : '#8a83a0' }); text(s, c3 + 40, yy, { c: ok ? '#ece8f2' : '#b4aec6' }); if (!ok) pbtn(c3 + cw3 - 134, yy - 8, 120, 'Засчитать', 'row', { h: 30 }); yy += 30; }
  yy += 10;
  pbtn(c3 + 14, yy, 190, 'Открыть звезду', 'gold'); pbtn(c3 + 212, yy, 180, 'Изучить даром'); pbtn(c3 + 400, yy, cw3 - 414, 'Скрыть', 'dis'); yy += 46;
  pbtn(c3 + 14, yy, cw3 - 28, '+ Своё условие для этой звезды…');
  // подсказка при наведении
  const hx = c3 - 30, hy = yy + 46;
  rr(hx, hy, 534, 70, 3); ctx.fillStyle = '#14121a'; ctx.fill(); ctx.strokeStyle = '#ece8f2'; ctx.lineWidth = 1; ctx.stroke();
  text('Открыть звезду: Mirra сразу увидит название', hx + 12, hy + 12, { c: '#ece8f2' });
  text('и сможет изучить её за Искры. Следы не нужны.', hx + 12, hy + 38, { c: '#ece8f2' });
  cursor(c3 + 110, yy - 34);
  // низ
  ctx.fillStyle = '#2c2738'; ctx.fillRect(X, Y + PH - 46, PW, 1);
  ctx.fillStyle = '#b9a7e0'; ctx.beginPath(); ctx.arc(X + 30, Y + PH - 23, 10, 0, TAU); ctx.fill(); text('i', X + 28, Y + PH - 30, { c: '#14121a', b: true });
  text('Панель открыта. Всё делается кнопками, без команд.', X + 50, Y + PH - 30, { c: '#ece8f2' });
  text('F1 — что делает кнопка', X + PW - 18, Y + PH - 30, { c: '#b4aec6', align: 'right' });
}

// ---------------------------------------------------------------- запуск
const VIEWS = { a: viewA, b: viewB, c: viewC, d: viewD, e: viewE, f: viewF, g: viewG, h: viewH };
const HEAVY = { g: 1, h: 1, f: 1, e: 1 };
function frame(t) { ctx.save(); ctx.clearRect(0, 0, W, H); (VIEWS[VIEW] || viewA)(t); ctx.restore(); }
async function start() {
  console.log('start');
  SHEETS = FONT_SHEETS.map(loadImg);
  for (const [k, v] of Object.entries(ICONS)) ICON[k] = loadImg(v);
  IMG.game = loadImg(BG_GAME);
  await Promise.all([...SHEETS, ...Object.values(ICON), IMG.game].map(i => i.complete && i.naturalWidth ? Promise.resolve() : new Promise((res, rej) => { i.onload = res; i.onerror = rej; })));
  console.log('decoded'); initFont(); initFog(); console.log('init');
  const nav = document.getElementById('nav');
  if (STILL) nav.remove();
  else nav.innerHTML = 'Познание: ' + [['a', 'тело'], ['b', 'созвездие'], ['c', 'карточка ?'], ['d', 'осмыслена'], ['e', 'всплывашка'], ['f', 'F7'], ['g', 'Планетарий'], ['h', 'под куполом']].map(([k, n]) => `<a href="?view=${k}" class="${k === VIEW ? 'on' : ''}">${k} ${n}</a>`).join('');
  const T0 = 3.2;
  if (STILL || HEAVY[VIEW]) { frame(T0); document.title = 'ready'; console.log('ready'); return; }
  const t0 = performance.now();
  const loop = now => { frame(T0 + (now - t0) / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
start().catch(e => { console.log('ERR ' + e + ' ' + (e && e.stack)); });
