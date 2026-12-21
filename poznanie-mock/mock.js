'use strict';
// Макет окна «Познание» (Пелена). Открывать index.html?view=a..h ; &still=1 — один кадр (для PNG).
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const VIEW = Q.get('view') || 'a';
const STILL = Q.has('still');
const CV = document.getElementById('c');
let ctx = CV.getContext('2d');

// ---------------------------------------------------------------- utils
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; };
const col3 = c => Array.isArray(c) ? c : hex(c);
const rgba = (c, a) => { c = col3(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; };
const mix = (a, b, t) => { a = col3(a); b = col3(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function hash(...n) { let h = 2166136261 | 0; for (const v of n) { h ^= Math.imul((v * 1000) | 0, 374761393); h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000003) / 1000003; }
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function withCtx(g, fn) { const old = ctx; ctx = g; try { fn(); } finally { ctx = old; } }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// палитра Пелены + панель F7
const P = {
  ink: '#ece8f2', lav: '#b9a7e0', lav2: '#8f80bf', dim: '#6c6488', dim2: '#4a4462', gold: '#f0b45a', gold2: '#ffd58f',
  cyan: '#8fd8ff', ice: '#cfe6ff', vio: '#a78bfa', panel: '#14121a', row: '#2c2738', rowHi: '#3a3350', green: '#9be5b0', red: '#ff8a8a',
};

// ---------------------------------------------------------------- images
const IMG = {};
function loadImg(src) { const i = new Image(); i.src = src; return i; }
let SHEETS = [];
const ICON = {};

// ---------------------------------------------------------------- пиксельный шрифт (шрифт Minecraft)
const CUSTOM = {
  '✦': ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  '✧': ['...#...', '...#...', '..#.#..', '##...##', '..#.#..', '...#...', '...#...'],
  '✓': ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....', '.......'],
};
function initFont() {
  const keys = Object.keys(CUSTOM);
  const c = mk(8 * keys.length, 8), g = c.getContext('2d');
  g.fillStyle = '#fff';
  keys.forEach((ch, i) => {
    CUSTOM[ch].forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') g.fillRect(i * 8 + x, y, 1, 1); });
    FONT_GLYPHS[ch] = [SHEETS.length, i * 8, 0, 7, 8, 8, 0];
  });
  SHEETS.push(c);
}
const tintC = new Map();
function tint(si, color) {
  const k = si + '|' + color; let c = tintC.get(k); if (c) return c;
  const s = SHEETS[si]; c = mk(s.width, s.height); const g = c.getContext('2d');
  g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  tintC.set(k, c); return c;
}
const glyph = ch => FONT_GLYPHS[ch] || FONT_GLYPHS['?'];
function tw(s, u = 2, bold = false) { let w = 0; for (const ch of s) { if (ch === ' ') { w += 4 * u; continue; } const g = glyph(ch); w += (g[3] + 1) * u + (bold ? u : 0); } return Math.max(0, w - u); }
function shadowOf(c) { c = col3(c); return rgba(mul(c, 0.25), 1); }
// text(s, x, y, {u: масштаб, c: цвет, b: жирный, align, g: цвет свечения, gb: радиус, sh: тень, a: прозрачность})
function text(s, x, y, o = {}) {
  s = String(s);
  const u = o.u || 2, colr = o.c || P.ink, bold = !!o.b;
  const w = tw(s, u, bold);
  if (o.align === 'center') x -= w / 2; else if (o.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  ctx.save(); ctx.imageSmoothingEnabled = false; if (o.a != null) ctx.globalAlpha *= o.a;
  const pass = (dx, dy, color, glow) => {
    let cx = x + dx;
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = o.gb || 14; } else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }
    for (const ch of s) {
      if (ch === ' ') { cx += 4 * u; continue; }
      const g = glyph(ch), t = tint(g[0], color);
      const oy = y + dy + (g[6] || 0) * u;
      ctx.drawImage(t, g[1], g[2], g[3], g[5], cx, oy, g[3] * u, g[5] * u);
      if (bold) ctx.drawImage(t, g[1], g[2], g[3], g[5], cx + u, oy, g[3] * u, g[5] * u);
      cx += (g[3] + 1) * u + (bold ? u : 0);
    }
  };
  if (o.sh) pass(u, u, o.sh === true ? shadowOf(colr) : o.sh, null);
  pass(0, 0, colr, o.g || null);
  ctx.restore();
  return w;
}
function wrap(s, maxW, u = 2) {
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (tw(t, u) > maxW && line) { out.push(line); line = word; } else line = t; }
    out.push(line);
  }
  return out;
}
function para(s, x, y, maxW, o = {}) { const u = o.u || 2, lh = o.lh || u * 11; const ls = wrap(s, maxW, u); ls.forEach((l, i) => text(l, x, y + i * lh, o)); return ls.length * lh; }

// ---------------------------------------------------------------- свечение
function halo(x, y, r, c, a) {
  if (r <= 0 || a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(0.3, rgba(c, a * 0.35)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function star4(x, y, l, c, a, fat = 0.13) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = typeof c === 'string' && c.startsWith('rgba') ? c : rgba(c, 1);
  const k = l * fat;
  ctx.beginPath(); ctx.moveTo(x, y - l);
  ctx.quadraticCurveTo(x + k, y - k, x + l, y); ctx.quadraticCurveTo(x + k, y + k, x, y + l);
  ctx.quadraticCurveTo(x - k, y + k, x - l, y); ctx.quadraticCurveTo(x - k, y - k, x, y - l);
  ctx.fill(); ctx.restore();
}
function diamond(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); }
function ring(x, y, r, c, a, lw = 1.5, dash = null, rot = 0) {
  ctx.save(); ctx.strokeStyle = rgba(c, a); ctx.lineWidth = lw; if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = rot; }
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore();
}
function cursor(x, y) {
  ctx.save(); ctx.translate(x, y);
  const pts = [[0, 0], [0, 17], [4, 13], [7, 20], [9, 19], [6, 12], [12, 12]];
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0] * 1.3, p[1] * 1.3) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke(); ctx.fill(); ctx.restore();
}

// ---------------------------------------------------------------- шум и туман
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
function fogCanvas(w, h, seed, sc, color, pow, vmask) {
  const c = mk(w, h), g = c.getContext('2d'), id = g.createImageData(w, h), cc = col3(color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0, amp = 0.55, f = 1 / sc;
    for (let o = 0; o < 5; o++) { v += amp * vnoise(x * f, y * f * 1.6, seed + o * 17); amp *= 0.5; f *= 2.03; }
    v = Math.pow(clamp((v - 0.25) / 0.6, 0, 1), pow);
    if (vmask) v *= vmask(y / h);
    const i = (y * w + x) * 4; id.data[i] = cc[0]; id.data[i + 1] = cc[1]; id.data[i + 2] = cc[2]; id.data[i + 3] = v * 255;
  }
  g.putImageData(id, 0, 0); return c;
}
let FOG = null;
function initFog() {
  FOG = {
    a: fogCanvas(320, 180, 11, 60, [120, 100, 220], 1.6),
    b: fogCanvas(320, 180, 47, 38, [80, 140, 230], 1.8),
    low: fogCanvas(320, 180, 91, 30, [150, 190, 255], 1.3, t => clamp((t - 0.55) / 0.45, 0, 1) ** 1.4),
  };
}
const DUST = (() => { const r = rng(7), out = []; for (let i = 0; i < 420; i++) out.push({ x: r() * W, y: r() * H, s: 0.5 + r() ** 3 * 2.2, ph: r() * TAU, sp: 0.6 + r() * 2.2, c: [P.ink, P.lav, P.cyan, P.ice][(r() * 4) | 0], big: r() < 0.05 }); return out; })();
function dust(t, a = 1, region) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const d of DUST) {
    if (region && !region(d.x, d.y)) continue;
    const tw_ = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * d.sp + d.ph));
    ctx.fillStyle = rgba(d.c, 0.75 * tw_ * a); ctx.fillRect(d.x, d.y, d.s, d.s);
    if (d.big) { halo(d.x, d.y, 9, d.c, 0.25 * tw_ * a); star4(d.x + 0.5, d.y + 0.5, 6 * tw_ + 2, d.c, 0.8 * a * tw_); }
  }
  ctx.restore();
}
function vignette(k = 0.7) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(2,1,6,${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// Фон окна: размытый вид из-под купола Планетария, затемнение, туман и пыль-звёзды.
let BACKDROP = null;
function backdrop(t, o = {}) {
  if (!BACKDROP) {
    const sc = mk(W, H); withCtx(sc.getContext('2d'), () => drawInterior(0, { figure: false, ui: false }));
    BACKDROP = mk(W, H); const g = BACKDROP.getContext('2d'); g.filter = 'blur(14px)'; g.drawImage(sc, 0, 0); g.filter = 'none';
  }
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(BACKDROP, 0, 0);
  ctx.fillStyle = `rgba(5,4,13,${o.dark ?? 0.8})`; ctx.fillRect(0, 0, W, H);
  const cx = o.cx ?? 960, cy = o.cy ?? 500;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 700);
  g.addColorStop(0, 'rgba(90,76,200,0.20)'); g.addColorStop(0.5, 'rgba(60,60,160,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.22; ctx.drawImage(FOG.a, -60 + Math.sin(t * 0.05) * 40, -40, W + 120, H + 80);
  ctx.globalAlpha = 0.14; ctx.drawImage(FOG.b, -80 - t * 3 % 80, -30, W + 160, H + 60);
  ctx.globalAlpha = 0.30; ctx.drawImage(FOG.low, -40 + Math.sin(t * 0.08) * 30, 0, W + 80, H);
  ctx.restore();
  dust(t, o.dust ?? 0.8);
  vignette(0.75);
}

// ---------------------------------------------------------------- фигура игрока (блочная, как в Minecraft)
const rotYp = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotXp = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
function rotZp(p, a, piv) { const c = Math.cos(a), s = Math.sin(a), x = p[0] - piv[0], y = p[1] - piv[1]; return [piv[0] + x * c - y * s, piv[1] + x * s + y * c, p[2]]; }
class View {
  constructor(cx, cy, S, yaw, pitch = 0.1, D = 120) { Object.assign(this, { cx, cy, S, yaw, pitch, D }); }
  tf(p) { let q = rotYp(p, this.yaw); q = [q[0], q[1] - 16, q[2]]; return rotXp(q, this.pitch); }
  pr(q) { const k = this.D / (this.D - q[2]); return [this.cx + q[0] * this.S * k, this.cy - q[1] * this.S * k, q[2]]; }
  P(p) { return this.pr(this.tf(p)); }
}
const PARTS = {
  head: { b: [-4, 4, 24, 32, -4, 4] },
  body: { b: [-4, 4, 12, 24, -2, 2] },
  armR: { b: [-8, -4, 12, 24, -2, 2], rz: -0.15, piv: [-5, 22, 0] },
  armL: { b: [4, 8, 12, 24, -2, 2], rz: 0.15, piv: [5, 22, 0] },
  legR: { b: [-4, 0, 0, 12, -2, 2], rz: -0.035, piv: [-2, 12, 0] },
  legL: { b: [0, 4, 0, 12, -2, 2], rz: 0.035, piv: [2, 12, 0] },
};
const SKINS = {
  astral: { head: [48, 44, 90], body: [36, 33, 68], armR: [41, 38, 76], armL: [41, 38, 76], legR: [30, 28, 60], legL: [30, 28, 60], eye: [160, 225, 255] },
  steve: { head: [176, 124, 96], body: [40, 160, 170], armR: [170, 120, 92], armL: [170, 120, 92], legR: [60, 56, 150], legL: [60, 56, 150], eye: [80, 60, 140], hair: [70, 45, 25] },
  holo: { head: [120, 130, 255], body: [90, 105, 230], armR: [100, 115, 240], armL: [100, 115, 240], legR: [80, 95, 220], legL: [80, 95, 220], eye: [220, 250, 255] },
};
function partPt(name, p) { const pt = PARTS[name]; return pt.rz ? rotZp(p, pt.rz, pt.piv) : p; }
const corner = (b, i) => [i & 1 ? b[1] : b[0], i & 2 ? b[3] : b[2], i & 4 ? b[5] : b[4]];
const FACES = { front: [4, 5, 6], back: [1, 0, 3], right: [5, 1, 7], left: [0, 4, 2], top: [6, 7, 2], bottom: [0, 1, 4] };
const LIGHT = nrm([-0.55, 0.7, 0.75]);
function renderFigure(view, skinName = 'astral') {
  const skin = SKINS[skinName];
  const faces = [];
  for (const [name, part] of Object.entries(PARTS)) {
    const b = part.b, ctr = view.tf(partPt(name, [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2]));
    for (const [fname, f] of Object.entries(FACES)) {
      const A = partPt(name, corner(b, f[0])), B = partPt(name, corner(b, f[1])), D = partPt(name, corner(b, f[2]));
      const C = add(B, sub(D, A)), fc = scl(add(A, C), 0.5), fcT = view.tf(fc);
      const n = nrm(sub(fcT, ctr)); if (dot(n, sub([0, 0, view.D], fcT)) <= 0) continue;
      faces.push({ name, fname, A, B, D, z: fcT[2], n });
    }
  }
  faces.sort((a, b) => a.z - b.z);
  for (const f of faces) {
    const U = sub(f.B, f.A), V = sub(f.D, f.A), nu = Math.round(len(U)), nv = Math.round(len(V));
    const light = 0.4 + 0.6 * Math.max(0, dot(f.n, LIGHT));
    const base = skin[f.name];
    const grid = [];
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(view.P(add(f.A, add(scl(U, i / nu), scl(V, j / nv))))); grid.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const my = f.A[1] + V[1] * (j + 0.5) / nv + U[1] * (i + 0.5) / nu;
      let c = mul(base, light * (0.86 + 0.26 * hash(i, j, nu * 7 + nv, f.name.length, f.fname.length)) * (0.74 + 0.26 * my / 32));
      if (f.name === 'head' && f.fname === 'front' && j === 3 && (i === 1 || i === 2 || i === 5 || i === 6)) c = skin.eye;
      if (skin.hair && f.name === 'head' && (f.fname === 'top' || j >= nv - 2 || (f.fname === 'back'))) c = mul(skin.hair, light);
      if (skinName === 'astral' && hash(i, j, f.fname.length * 3 + nu, f.name.charCodeAt(3) || 1) > 0.975) c = mix(c, [150, 140, 255], 0.45);
      const p = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(p[k][0], p[k][1]); ctx.closePath();
      ctx.fillStyle = rgba(c, 1); ctx.fill(); ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = 0.8; ctx.stroke();
    }
    const o = [grid[0][0], grid[0][nu], grid[nv][nu], grid[nv][0]];
    ctx.beginPath(); ctx.moveTo(o[0][0], o[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(o[k][0], o[k][1]); ctx.closePath();
    ctx.strokeStyle = skinName === 'steve' ? 'rgba(0,0,0,0.25)' : 'rgba(175,185,255,0.17)'; ctx.lineWidth = 1; ctx.stroke();
  }
}
// фигура со свечением по краю
function drawFigure(view, o = {}) {
  const off = mk(W, H);
  withCtx(off.getContext('2d'), () => renderFigure(view, o.skin || 'astral'));
  ctx.save();
  if (o.holo) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = o.alpha ?? 0.5;
    ctx.shadowColor = 'rgba(140,150,255,0.9)'; ctx.shadowBlur = 40; ctx.drawImage(off, 0, 0);
  } else {
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.shadowColor = o.glow || 'rgba(110,125,255,0.55)'; ctx.shadowBlur = o.gb ?? 55; ctx.drawImage(off, 0, 0);
    ctx.shadowBlur = 0; ctx.drawImage(off, 0, 0);
  }
  ctx.restore();
  if (o.eyes !== false && (o.skin || 'astral') !== 'steve') {
    const e = view.P([0, 27.5, 4.2]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(e[0], e[1], 4.5 * view.S, P.cyan, 0.25); ctx.restore();
  }
}

// ---------------------------------------------------------------- точки тела и течения
// L — изучено, K — осмыслено (включая изученные), T — всего звёзд
const NODES = [
  { id: 'ven', name: 'ВЕНЕЦ', sub: 'Разум', col: '#c4b5fd', p: [0, 34.4, 0], L: 2, K: 10, T: 18 },
  { id: 'dyh', name: 'ДЫХАНИЕ', sub: 'Пелена', col: '#7dd3fc', p: [0, 23.0, 2.5], L: 2, K: 10, T: 15, trace: 'след 2 из 3' },
  { id: 'ser', name: 'СЕРДЦЕ', sub: 'Жизнь', col: '#f5b8ff', p: [1.8, 19.6, 2.5], L: 3, K: 7, T: 12 },
  { id: 'nut', name: 'НУТРО', sub: 'Зверь', col: '#a5b4fc', p: [0, 14.4, 2.5], L: 0, K: 4, T: 9 },
  { id: 'des', name: 'ДЕСНИЦА', sub: 'Удар', col: '#93c5fd', part: 'armR', p: [-6, 11.0, 0], L: 6, K: 13, T: 20, isNew: true },
  { id: 'shu', name: 'ШУЙЦА', sub: 'Хватка', col: '#c99bff', part: 'armL', p: [6, 11.0, 0], L: 4, K: 9, T: 18 },
  { id: 'sto', name: 'СТОПЫ', sub: 'Путь', col: '#67e8f9', p: [0, 0.3, 3.4], L: 3, K: 8, T: 14 },
  { id: 'hre', name: 'ХРЕБЕТ', sub: 'Опора', col: '#a7f3d0', p: [0, 15.2, -2.5], L: 1, K: 9, T: 16 },
  { id: 'kry', name: 'КРЫЛЬЯ', sub: 'Небо', col: '#e0e7ff', p: [0, 21.2, -2.5], L: 0, K: 6, T: 12 },
];
const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
const nodePt = n => n.part ? partPt(n.part, n.p) : n.p;
const A_ = (part, p) => ({ part, p });
const FLOWS = [
  { from: 'ser', to: 'dyh', pts: ['ser', [0.9, 21.6, 2.4], 'dyh'] },
  { from: 'dyh', to: 'ven', pts: ['dyh', [0, 26.5, 4.4], [0, 30.6, 4.4], [0, 33.0, 2.6], 'ven'] },
  { from: 'ser', to: 'des', pts: ['ser', [-1.4, 21.8, 2.4], [-3.6, 22.6, 2.4], A_('armR', [-6, 20, 2.3]), A_('armR', [-6, 15, 2.3]), 'des'] },
  { from: 'ser', to: 'shu', pts: ['ser', [3.6, 22.6, 2.4], A_('armL', [6, 20, 2.3]), A_('armL', [6, 15, 2.3]), 'shu'] },
  { from: 'ser', to: 'nut', pts: ['ser', [0.9, 16.8, 2.4], 'nut'] },
  { from: 'nut', to: 'sto', pts: ['nut', [-0.5, 11.4, 2.4], A_('legR', [-2, 6.5, 2.3]), A_('legR', [-2, 1.6, 2.3]), 'sto'] },
  { from: 'nut', to: 'sto', pts: ['nut', [0.5, 11.4, 2.4], A_('legL', [2, 6.5, 2.3]), A_('legL', [2, 1.6, 2.3]), 'sto'] },
  { from: 'ser', to: 'kry', back: true, pts: ['ser', [1.4, 20.6, 0], 'kry'] },
  { from: 'kry', to: 'hre', back: true, pts: ['kry', [0, 18.2, -2.4], 'hre'] },
];
function catmull(pts, n = 10) {
  if (pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(d => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]); return out;
}
function polyAt(poly, u) {
  const L = []; let tot = 0;
  for (let i = 1; i < poly.length; i++) { const d = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]); L.push(d); tot += d; }
  let want = u * tot;
  for (let i = 0; i < L.length; i++) { if (want <= L[i]) { const k = L[i] ? want / L[i] : 0; return [lerp(poly[i][0], poly[i + 1][0], k), lerp(poly[i][1], poly[i + 1][1], k)]; } want -= L[i]; }
  return poly[poly.length - 1];
}
function strokePoly(poly) { ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
function drawFlows(view, t, k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  FLOWS.forEach((f, fi) => {
    const pts = f.pts.map(p => typeof p === 'string' ? view.P(nodePt(NODE[p])) : p.part ? view.P(partPt(p.part, p.p)) : view.P(p));
    const poly = catmull(pts, 12);
    const a0 = (f.back ? 0.35 : 1) * k;
    const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1]);
    g.addColorStop(0, rgba(NODE[f.from].col, 1)); g.addColorStop(1, rgba(NODE[f.to].col, 1));
    ctx.strokeStyle = g;
    if (f.back) ctx.setLineDash([3 * view.S / 17 * 2, 7]);
    ctx.globalAlpha = 0.10 * a0; ctx.lineWidth = 10 * view.S / 17; strokePoly(poly);
    ctx.globalAlpha = 0.22 * a0; ctx.lineWidth = 4.5 * view.S / 17; strokePoly(poly);
    ctx.globalAlpha = 0.75 * a0; ctx.lineWidth = 1.6 * view.S / 17; strokePoly(poly);
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const u = ((t * 0.22 + i / n + fi * 0.137) % 1 + 1) % 1, p = polyAt(poly, u);
      const fade = Math.sin(u * Math.PI);
      halo(p[0], p[1], 9 * view.S / 17, NODE[f.to].col, 0.55 * fade * a0);
      star4(p[0], p[1], 5 * view.S / 17, '#ffffff', 0.85 * fade * a0);
    }
  });
  ctx.restore();
}
function drawNode(x, y, n, t, o = {}) {
  const prog = n.L / n.T, size = (o.size || 8) * (0.8 + 0.6 * prog) * (o.hover ? 1.35 : 1);
  const a = o.behind ? 0.45 : 1, tw_ = 0.85 + 0.15 * Math.sin(t * 2.3 + x * 0.01);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  halo(x, y, size * 5.5, n.col, 0.32 * a * tw_);
  halo(x, y, size * 2.2, n.col, 0.55 * a);
  ctx.restore();
  ring(x, y, size * 1.7, n.col, 0.85 * a, 1.6, o.behind ? [3, 4] : null);
  ctx.save(); ctx.strokeStyle = rgba(n.col, 0.7 * a); ctx.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) { const an = t * 0.4 + i * TAU / 8, r1 = size * 2.15, r2 = size * (i % 2 ? 2.5 : 2.9); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); ctx.stroke(); }
  ctx.restore();
  if (o.hover) { ring(x, y, size * 3.6, n.col, 0.6, 1.2, [6, 6], -t * 20); ring(x, y, size * 4.4, n.col, 0.25, 1, [2, 9], t * 14); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  star4(x, y, size * 2.1 * tw_, '#ffffff', 0.95 * a); halo(x, y, size * 0.9, '#ffffff', 0.9 * a);
  ctx.restore();
}
function groundRing(view, t, a = 1) {
  const ringPts = (r, y = 0) => { const out = []; for (let i = 0; i <= 72; i++) { const an = i / 72 * TAU; out.push(view.P([Math.cos(an) * r, y, Math.sin(an) * r])); } return out; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(P.lav, 0.45 * a); ctx.lineWidth = 1.6; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 12; strokePoly(ringPts(11));
  ctx.setLineDash([]); ctx.strokeStyle = rgba(P.cyan, 0.18 * a); ctx.lineWidth = 6; strokePoly(ringPts(11));
  ctx.strokeStyle = rgba(P.lav, 0.22 * a); ctx.lineWidth = 1; strokePoly(ringPts(7.5));
  for (let i = 0; i < 36; i++) { const an = i / 36 * TAU + t * 0.05, p1 = view.P([Math.cos(an) * 7.5, 0, Math.sin(an) * 7.5]), p2 = view.P([Math.cos(an) * (i % 3 ? 8.2 : 9), 0, Math.sin(an) * (i % 3 ? 8.2 : 9)]); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); }
  const c = view.P([0, 0, 0]); ctx.globalAlpha = 0.5 * a;
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 11 * view.S); g.addColorStop(0, 'rgba(120,130,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c[0], c[1], 11 * view.S, 11 * view.S * 0.3, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
function crownRing(view, t) {
  const pts = []; for (let i = 0; i <= 60; i++) { const an = i / 60 * TAU; pts.push(view.P([Math.cos(an) * 5, 34.4, Math.sin(an) * 5])); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(NODE.ven.col, 0.55); ctx.lineWidth = 1.4; ctx.setLineDash([4, 5]); ctx.lineDashOffset = t * 8; strokePoly(pts);
  ctx.setLineDash([]); ctx.strokeStyle = rgba(NODE.ven.col, 0.15); ctx.lineWidth = 6; strokePoly(pts); ctx.restore();
}
// всё тело: фигура, течения, точки. Возвращает экранные позиции точек.
function drawBody(view, t, o = {}) {
  if (o.ground !== false) groundRing(view, t, o.holo ? 0.6 : 1);
  drawFigure(view, o);
  crownRing(view, t);
  drawFlows(view, t, o.flowK ?? 1);
  const pos = {};
  for (const n of NODES) {
    const q = view.tf(nodePt(n)), p = view.pr(q);
    pos[n.id] = { x: p[0], y: p[1], behind: q[2] < -0.5 };
  }
  for (const n of NODES) { const p = pos[n.id]; drawNode(p.x, p.y, n, t, { behind: p.behind, hover: o.hover === n.id, size: (o.nodeSize || 8) * view.S / 17 }); }
  return pos;
}
