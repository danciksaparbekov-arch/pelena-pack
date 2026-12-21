'use strict';
// Экраны «Познания»: (a) тело, (b) созвездие, (c) карточка «?», (d) карточка осмысленной звезды, (e) всплывашка.

// ---------------------------------------------------------------- рамки окна
function topBar(active = 'Тело') {
  const g = ctx.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, 'rgba(8,6,18,0.92)'); g.addColorStop(1, 'rgba(8,6,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 96);
  text('ПОЗНАНИЕ', 40, 24, { u: 3, b: true, c: '#d9ccff', g: 'rgba(160,140,255,0.8)', gb: 18 });
  text('Планетарий · заброшенный город', 42, 56, { u: 2, c: P.dim });
  const tabs = [['Тело'], ['Следы', '5'], ['Гнёзда'], ['Летопись']];
  let x = 470;
  for (const [name, badge] of tabs) {
    const w = tw(name, 2) + (badge ? 34 : 0) + 36, on = name === active;
    ctx.save();
    if (on) {
      ctx.shadowColor = 'rgba(150,130,255,0.6)'; ctx.shadowBlur = 16;
      rr(x, 20, w, 38, 3); ctx.fillStyle = 'rgba(60,50,120,0.45)'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = rgba('#b8a6ff', 0.9); ctx.lineWidth = 1.5; ctx.stroke();
    } else { rr(x, 20, w, 38, 3); ctx.strokeStyle = 'rgba(140,125,200,0.35)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore();
    text(name, x + 18, 31, { c: on ? P.ink : P.lav2 });
    if (badge) { const bx = x + 18 + tw(name, 2) + 10; diamond(bx + 12, 39, 12); ctx.fillStyle = rgba(P.gold, 0.9); ctx.fill(); text(badge, bx + 12, 32, { c: '#1a1420', align: 'center' }); }
    x += w + 12;
  }
  // Искры
  const sx = W - 250;
  ctx.save(); ctx.shadowColor = 'rgba(240,180,90,0.55)'; ctx.shadowBlur = 18; rr(sx, 18, 210, 42, 3); ctx.fillStyle = 'rgba(40,28,14,0.75)'; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = rgba(P.gold, 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(sx + 28, 39, 26, P.gold, 0.5); star4(sx + 28, 39, 13, '#ffe2a8', 1); ctx.restore();
  text('3', sx + 54, 29, { u: 3, b: true, c: P.gold2, g: 'rgba(240,180,90,0.7)' });
  text('Искры', sx + 86, 32, { c: P.gold });
}
function statusBar(right = 'Esc — назад · Shift — встать с кресла') {
  const y = H - 46;
  const g = ctx.createLinearGradient(0, y - 40, 0, H);
  g.addColorStop(0, 'rgba(6,5,14,0)'); g.addColorStop(0.5, 'rgba(6,5,14,0.85)'); g.addColorStop(1, 'rgba(6,5,14,0.95)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 40, W, 86);
  const lg = ctx.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, 'rgba(150,130,255,0)'); lg.addColorStop(0.5, 'rgba(150,130,255,0.6)'); lg.addColorStop(1, 'rgba(150,130,255,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, y - 2, W, 1);
  let x = 40;
  x += text('✦ Искры 3', x, y + 14, { c: P.gold }) + 30;
  const parts = ['Сила 220 / 220', 'Изучено 21', 'Осмыслено 76 из 134', 'Следов в пути 5'];
  for (const s of parts) { text('·', x - 18, y + 14, { c: P.dim2 }); x += text(s, x, y + 14, { c: P.lav }) + 36; }
  text(right, W - 40, y + 14, { c: P.dim, align: 'right' });
}
function slotsStrip(x, y) {
  text('ГНЁЗДА', x, y, { c: P.dim, u: 2 });
  const sl = [['chain', 'Alt+1'], ['leap', 'Alt+2'], ['blink', 'Alt+3'], ['vortex', 'Alt+4', true]];
  sl.forEach(([ic, key, ult], i) => {
    const cx = x + 30 + i * 74, cy = y + 56;
    ctx.save(); diamond(cx, cy, 30); ctx.fillStyle = 'rgba(14,12,26,0.9)'; ctx.fill(); ctx.strokeStyle = rgba(ult ? P.gold : P.lav, 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    ctx.save(); diamond(cx, cy, 28); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(ICON[ic], cx - 16, cy - 16, 32, 32); ctx.restore();
    text(key, cx, cy + 38, { c: P.dim, align: 'center' });
  });
}

// ---------------------------------------------------------------- (a) тело
const MAIN_VIEW = () => new View(960, 556, 17.5, -0.5, 0.1, 120);
function viewA(t) {
  backdrop(t);
  const view = MAIN_VIEW();
  const pos = drawBody(view, t, { hover: 'des' });
  labels(pos, t, 'des');
  topBar('Тело');
  slotsStrip(46, 860);
  text('«Что пережито — то и познано.»', 46, 140, { c: P.lav2, a: 0.8 });
  // курсор у Десницы
  const d = pos.des; cursor(d.x + 10, d.y + 12);
  statusBar('ЛКМ — созвездие · тяни — вращать · Esc / Shift — встать');
}
function labels(pos, t, hover) {
  const L = [], R = [];
  for (const n of NODES) { const p = pos[n.id]; (p.x < 960 ? L : R).push({ n, p, y: p.y }); }
  for (const side of [L, R]) {
    side.sort((a, b) => a.y - b.y);
    for (let it = 0; it < 30; it++) for (let i = 1; i < side.length; i++) { const gap = (side[i - 1].n.id === hover || side[i].n.id === hover) ? 200 : 100; if (side[i].y - side[i - 1].y < gap) { const m = (gap - (side[i].y - side[i - 1].y)) / 2; side[i - 1].y -= m; side[i].y += m; } }
    side.forEach(s => s.y = clamp(s.y, 150, H - 170));
  }
  const draw = (s, left) => {
    const { n, p } = s, hov = n.id === hover;
    const edge = left ? 700 : 1220, ly = s.y;
    // выноска
    ctx.save(); ctx.strokeStyle = rgba(n.col, p.behind ? 0.3 : 0.55); ctx.lineWidth = 1.2; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(p.x + (left ? -16 : 16), p.y); ctx.lineTo(edge + (left ? 36 : -36), ly + 12); ctx.lineTo(edge, ly + 12); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.fillStyle = rgba(n.col, 0.9); diamond(edge, ly + 12, 3.5); ctx.fill(); ctx.restore();
    const ax = left ? edge - 14 : edge + 14, al = left ? 'right' : 'left';
    if (hov) {
      const w = 360, h = 172, bx = left ? edge - 14 - w : edge + 14;
      ctx.save(); ctx.shadowColor = rgba(n.col, 0.55); ctx.shadowBlur = 26; rr(bx - 14, ly - 14, w + 28, h, 4); ctx.fillStyle = 'rgba(14,12,30,0.9)'; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = rgba(n.col, 0.85); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    text(n.name, ax, ly, { u: 3, b: true, c: n.col, align: al, g: rgba(n.col, 0.7), gb: 16, a: p.behind ? 0.7 : 1 });
    text(`${n.sub} · ${n.L} из ${n.T}`, ax, ly + 34, { c: P.lav, align: al, a: p.behind ? 0.75 : 1 });
    // полоска: изучено / осмыслено / неизвестно
    const bw = 170, bx = left ? ax - bw : ax, by = ly + 58;
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = rgba(n.col, 0.35); ctx.fillRect(bx, by, bw * n.K / n.T, 4);
    ctx.fillStyle = rgba(n.col, 1); ctx.fillRect(bx, by, bw * n.L / n.T, 4);
    const unk = n.T - n.K;
    text(`? ${unk}`, left ? bx - 10 : bx + bw + 10, by - 6, { c: P.dim, align: left ? 'right' : 'left' });
    if (n.isNew) { const tx = left ? ax - tw(n.name, 3, true) - 18 : ax + tw(n.name, 3, true) + 18; ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(tx + (left ? -30 : 30), ly + 11, 40, P.gold, 0.35); ctx.restore(); text('✦ новое', tx, ly + 4, { c: P.gold2, align: al, g: 'rgba(240,180,90,0.8)' }); }
    if (n.trace) text('◇ ' + n.trace, left ? bx - 60 : bx + bw + 60, by - 6, { c: P.cyan, align: left ? 'right' : 'left', a: 0.9 });
    if (hov) {
      text('Осмыслено 13 · неизвестных 7', ax, ly + 76, { c: P.ink, align: al });
      text('Новое: «Обратный серп»', ax, ly + 98, { c: P.gold, align: al });
      text('ЛКМ — открыть созвездие', ax, ly + 120, { c: P.dim, align: al });
    }
  };
  L.forEach(s => draw(s, true)); R.forEach(s => draw(s, false));
}

// ---------------------------------------------------------------- созвездие Десницы
const DS = [
  { id: 'r', n: 'Вкус добычи', k: 'p', s: 'L', x: 700, y: 830 },
  { id: 'a1', n: 'Острый край', k: 'p', s: 'L', x: 770, y: 670 },
  { id: 'a2', n: 'Быстрая рука', k: 'p', s: 'L', x: 690, y: 540 },
  { id: 'a3', n: 'Точный удар', k: 'p', s: 'K', x: 780, y: 415, can: 1 },
  { id: 'a4', n: 'Тяжёлый удар', k: 'p', s: 'K', x: 690, y: 305 },
  { id: 'A', n: 'Мясник', k: 'P', s: 'H', x: 800, y: 205 },
  { id: 'chain', n: 'Грозовая нить', k: 'a', s: 'L', x: 900, y: 730, icon: 'chain', lv: 2, mx: 4 },
  { id: 'leap', n: 'Прыжок-удар', k: 'a', s: 'L', x: 1000, y: 570, icon: 'leap', lv: 1, mx: 4 },
  { id: 'blood', n: 'Кровавый договор', k: 'a', s: 'K', x: 965, y: 380, icon: 'bloodpact', can: 1, mx: 4 },
  { id: 'rage', n: 'Раж', k: 'u', s: 'H', x: 1020, y: 200, icon: 'rage' },
  { id: 'c1', n: 'Твёрдый прицел', k: 'p', s: 'L', x: 1080, y: 800 },
  { id: 'c2', n: 'Пробой', k: 'p', s: 'K', x: 1205, y: 745, can: 1 },
  { id: 'c3', n: 'Кровопийца', k: 'p', s: 'K', x: 1330, y: 805 },
  { id: 'c4', n: 'Меткость', k: 'p', s: 'K', x: 1460, y: 740 },
  { id: 'C', n: 'Охотник за головами', k: 'P', s: 'H', x: 1590, y: 810 },
  { id: 'sickle', n: 'Обратный серп', k: 'a', s: 'K', x: 1170, y: 545, icon: 'sickle', can: 1, nw: 1, mx: 4 },
  { id: 'beam', n: 'Прожектор', k: 'a', s: 'H', x: 1390, y: 580, icon: 'beam' },
  { id: 'blades', n: 'Хоровод клинков', k: 'a', s: 'H', x: 1265, y: 385, icon: 'blades' },
  { id: 'verdict', n: 'Приговор', k: 'u', s: 'H', x: 1520, y: 430, icon: 'verdict' },
  { id: 'meteor', n: 'Небесный камень', k: 'u', s: 'H', x: 1265, y: 205, icon: 'meteor' },
];
const DSM = Object.fromEntries(DS.map(s => [s.id, s]));
const DL = [['r', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['a4', 'A'], ['r', 'chain'], ['a1', 'chain'], ['chain', 'leap'], ['a3', 'blood'], ['leap', 'blood'], ['blood', 'rage'], ['A', 'rage'], ['chain', 'c1'], ['c1', 'c2'], ['c2', 'c3'], ['c3', 'c4'], ['c4', 'C'], ['leap', 'sickle'], ['c2', 'sickle'], ['sickle', 'blades'], ['sickle', 'beam'], ['blades', 'meteor'], ['rage', 'meteor'], ['beam', 'verdict'], ['c4', 'beam'], ['blades', 'verdict']];
const DCOL = '#93c5fd';
const starR = s => s.k === 'a' ? 50 : s.k === 'u' ? 58 : s.k === 'P' ? 13 : 9;

function astrolabe(cx, cy, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [r, a, dash] of [[250, 0.07, null], [400, 0.06, [2, 10]], [520, 0.05, null], [640, 0.035, [1, 14]]]) ring(cx, cy, r, P.lav, a, 1, dash, t * 3);
  ctx.strokeStyle = rgba(P.lav, 0.06); ctx.lineWidth = 1;
  for (let i = 0; i < 72; i++) { const an = i / 72 * TAU + t * 0.01, r1 = 520, r2 = i % 6 ? 532 : 548; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2); ctx.stroke(); }
  ctx.restore();
}
function dottedLink(a, b, st, t) {
  const ra = starR(a) + 8, rb = starR(b) + 8;
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const x0 = a.x + ux * ra, y0 = a.y + uy * ra, len_ = L - ra - rb, n = Math.max(2, Math.floor(len_ / 10));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + ux * len_ * u, y = y0 + uy * len_ * u;
    let al, r, c = DCOL;
    if (st === 2) { const w = 0.5 + 0.5 * Math.sin(u * 14 - t * 4); al = 0.45 + 0.5 * w; r = 1.8; c = mix(DCOL, '#ffffff', 0.4 * w); }
    else if (st === 1) { al = 0.38; r = 1.5; }
    else { al = 0.14; r = 1.2; }
    ctx.fillStyle = rgba(c, al); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawStar(s, t, o = {}) {
  const tw_ = 0.8 + 0.2 * Math.sin(t * 2.1 + s.x * 0.37 + s.y * 0.11);
  const ult = s.k === 'u', acc = ult ? P.gold : DCOL, dimK = o.dim ? 0.35 : 1;
  ctx.save(); ctx.globalAlpha = dimK;
  if (s.k === 'p' || s.k === 'P') {
    const big = s.k === 'P', R = starR(s);
    if (s.s === 'L') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(s.x, s.y, R * 4.5, DCOL, 0.45 * tw_); star4(s.x, s.y, R * 1.9 * tw_, '#ffffff', 1); halo(s.x, s.y, R * 0.8, '#ffffff', 1); ctx.restore();
      ring(s.x, s.y, R * 1.15, DCOL, 0.65, 1.3);
    } else if (s.s === 'K') {
      ring(s.x, s.y, R, P.lav, 0.75, 1.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(s.x, s.y, R * 2.5, P.lav, 0.18); star4(s.x, s.y, R * 1.1, P.lav, 0.75); ctx.restore();
      if (s.can) { ring(s.x, s.y, R + 7 + 2 * Math.sin(t * 3), P.gold, 0.6, 1.2, [3, 4], t * 10); text('✦1', s.x + R + 6, s.y - R - 14, { c: P.gold, u: 2 }); }
    } else {
      ring(s.x, s.y, R + (big ? 2 : 0), P.dim, 0.35, 1, [2, 4]);
      text('?', s.x, s.y - 7, { u: 2, c: P.dim, align: 'center', a: 0.6 + 0.3 * tw_ });
    }
    const lab = s.s === 'H' ? '? ? ?' : s.n;
    text(lab, s.x, s.y + R + 12, { u: 2, c: s.s === 'L' ? P.ink : s.s === 'K' ? P.lav : P.dim2, align: 'center', sh: 'rgba(0,0,0,0.6)' });
  } else {
    const R = starR(s);
    if (s.s === 'L') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(s.x, s.y, R * 2.4, acc, 0.4 * tw_); ctx.restore();
    }
    if (s.nw) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + t * 0.25, l = R * (i % 2 ? 1.7 : 2.3); const g = ctx.createLinearGradient(s.x, s.y, s.x + Math.cos(an) * l, s.y + Math.sin(an) * l); g.addColorStop(0, rgba(P.gold, 0.5)); g.addColorStop(1, rgba(P.gold, 0)); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(an) * l, s.y + Math.sin(an) * l); ctx.stroke(); }
      halo(s.x, s.y, R * 2.2, P.gold, 0.25); ctx.restore();
    }
    // рамки
    ctx.save();
    diamond(s.x, s.y, R); ctx.fillStyle = s.s === 'H' ? 'rgba(10,9,20,0.85)' : 'rgba(14,12,30,0.92)'; ctx.fill();
    const fa = s.s === 'L' ? 1 : s.s === 'K' ? 0.8 : 0.32;
    ctx.strokeStyle = rgba(s.s === 'K' ? P.lav : acc, fa); ctx.lineWidth = 2; if (s.s === 'H') ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    diamond(s.x, s.y, R + 8); ctx.strokeStyle = rgba(s.s === 'K' ? P.lav : acc, fa * 0.45); ctx.lineWidth = 1; ctx.stroke();
    if (ult) { diamond(s.x, s.y, R + 14); ctx.strokeStyle = rgba(P.gold, fa * 0.3); ctx.stroke(); }
    ctx.restore();
    if (s.s !== 'H') {
      ctx.save(); diamond(s.x, s.y, R - 3); ctx.clip(); ctx.imageSmoothingEnabled = false;
      if (s.s === 'K') ctx.filter = 'grayscale(0.55) brightness(0.72)';
      const isz = 64; ctx.drawImage(ICON[s.icon], s.x - isz / 2, s.y - isz / 2, isz, isz); ctx.restore();
      if (s.s === 'L') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; diamond(s.x, s.y, R); ctx.strokeStyle = rgba(acc, 0.5); ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); }
    } else {
      text('?', s.x, s.y - (ult ? 18 : 14), { u: ult ? 5 : 4, c: ult ? '#9b8352' : P.lav2, align: 'center', a: 0.45 + 0.35 * tw_, g: rgba(ult ? P.gold : P.lav, 0.5) });
    }
    if (s.can) {
      const pr = R + 12 + 3 * Math.sin(t * 3);
      ctx.save(); diamond(s.x, s.y, pr); ctx.strokeStyle = rgba(P.gold, 0.55); ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 10; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      const cx = s.x + R * 0.72, cy = s.y - R * 0.72;
      rr(cx - 4, cy - 14, 44, 24, 3); ctx.fillStyle = 'rgba(40,28,10,0.95)'; ctx.fill(); ctx.strokeStyle = rgba(P.gold, 0.9); ctx.lineWidth = 1; ctx.stroke();
      text('✦1', cx + 4, cy - 6, { c: P.gold2 });
    }
    // уровни
    const mx = s.mx || (ult ? 3 : 4), lv = s.lv || 0, py = s.y + R + 16;
    if (s.s !== 'H') for (let i = 0; i < mx; i++) { const px = s.x + (i - (mx - 1) / 2) * 14; diamond(px, py, 4.5); if (i < lv) { ctx.fillStyle = rgba(acc, 1); ctx.fill(); } else { ctx.strokeStyle = rgba(P.lav, 0.45); ctx.lineWidth = 1; ctx.stroke(); } }
    const lab = s.s === 'H' ? '? ? ?' : s.n;
    text(lab, s.x, py + (s.s === 'H' ? -4 : 12), { u: 2, c: s.s === 'L' ? P.ink : s.s === 'K' ? P.lav : P.dim2, align: 'center', sh: 'rgba(0,0,0,0.6)' });
    if (s.nw) text('✦ новое', s.x, py + 34, { c: P.gold2, align: 'center', g: 'rgba(240,180,90,0.7)' });
  }
  ctx.restore();
}
function constellation(t, o = {}) {
  backdrop(t, { cx: 1150, cy: 500 });
  astrolabe(1140, 510, t);
  // мини-фигура с подсвеченной Десницей и луч к корню созвездия
  const mv = new View(250, 640, 7.2, -0.5, 0.1, 120);
  const pos = drawBody(mv, t, { hover: 'des', nodeSize: 7, gb: 30, flowK: 0.7 });
  const d = pos.des, r = DSM.r;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(DCOL, 0.4); ctx.lineWidth = 1.5; ctx.setLineDash([2, 6]); ctx.lineDashOffset = -t * 20;
  ctx.beginPath(); ctx.moveTo(d.x + 14, d.y + 6); ctx.bezierCurveTo(d.x + 200, d.y + 200, r.x - 260, r.y + 40, r.x - 16, r.y + 2); ctx.stroke(); ctx.restore();
  for (const [a, b] of DL) { const A = DSM[a], B = DSM[b]; const st = A.s === 'L' && B.s === 'L' ? 2 : (A.s !== 'H' && B.s !== 'H') ? 1 : 0; dottedLink(A, B, st, t); }
  for (const s of DS) drawStar(s, t, { dim: o.focus && o.focus !== s.id });
  // заголовок
  text('ДЕСНИЦА', 70, 150, { u: 6, b: true, c: '#cfe3ff', g: 'rgba(120,170,255,0.8)', gb: 24 });
  text('Удар · правая рука', 74, 212, { u: 2, c: DCOL });
  para('«Рука, что бьёт первой, первой и учится.»', 74, 250, 470, { c: P.lav2 });
  text('Изучено 6 · осмыслено 7 · неизвестно 7', 74, 300, { c: P.lav });
  // легенда
  const lx = 1640, ly = 905;
  ctx.save(); rr(lx - 20, ly - 18, 280, 104, 4); ctx.fillStyle = 'rgba(10,9,22,0.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(140,125,200,0.25)'; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(lx, ly + 7, 14, DCOL, 0.6); star4(lx, ly + 7, 9, '#fff', 1); ctx.restore();
  text('изучена — горит', lx + 22, ly, { c: P.ink });
  ring(lx, ly + 37, 7, P.lav, 0.8, 1.4); text('осмыслена — за ✦', lx + 22, ly + 30, { c: P.lav });
  ring(lx, ly + 67, 7, P.dim, 0.5, 1, [2, 3]); text('?', lx, ly + 60, { c: P.dim, align: 'center' }); text('неизвестна — загадка', lx + 22, ly + 60, { c: P.dim });
  // назад
  text('◀ Тело', 74, 100, { c: P.lav2 });
  topBar('Тело');
  statusBar('ЛКМ — звезда · колесо — ближе · Esc — к телу');
}
function viewB(t) { constellation(t); cursor(DSM.sickle.x + 30, DSM.sickle.y + 26); }

// ---------------------------------------------------------------- карточки
function card(x, y, w, h, acc) {
  ctx.save();
  ctx.shadowColor = rgba(acc, 0.5); ctx.shadowBlur = 40;
  rr(x, y, w, h, 6); ctx.fillStyle = 'rgba(13,11,25,0.96)'; ctx.fill(); ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, y, 0, y + 120); g.addColorStop(0, rgba(acc, 0.12)); g.addColorStop(1, rgba(acc, 0)); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = rgba(acc, 0.85); ctx.stroke();
  rr(x + 6, y + 6, w - 12, h - 12, 4); ctx.lineWidth = 1; ctx.strokeStyle = rgba(acc, 0.22); ctx.stroke();
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { diamond(cx, cy, 6); ctx.fillStyle = rgba(acc, 1); ctx.fill(); }
  ctx.restore();
}
function divider(x, y, w, acc) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, rgba(acc, 0)); g.addColorStop(0.5, rgba(acc, 0.6)); g.addColorStop(1, rgba(acc, 0));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, 1); ctx.save(); diamond(x + w / 2, y, 4); ctx.fillStyle = rgba(acc, 0.9); ctx.fill(); ctx.restore();
}
function button(x, y, w, h, label, kind = 'lav', o = {}) {
  ctx.save();
  const col = kind === 'gold' ? P.gold : kind === 'dis' ? P.dim2 : P.lav;
  if (kind === 'gold') { ctx.shadowColor = 'rgba(240,180,90,0.6)'; ctx.shadowBlur = o.glow ?? 24; }
  rr(x, y, w, h, 3);
  ctx.fillStyle = kind === 'gold' ? 'rgba(240,180,90,0.95)' : kind === 'dis' ? 'rgba(40,36,54,0.6)' : 'rgba(60,50,110,0.45)'; ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba(kind === 'gold' ? '#ffdca0' : col, 0.9); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  text(label, x + w / 2, y + h / 2 - 8 * (o.u || 2) / 2 + 1, { u: o.u || 2, c: kind === 'gold' ? '#2a1a08' : kind === 'dis' ? P.dim : P.ink, align: 'center', b: !!o.b });
}
function checkRow(x, y, ok, label, note, w) {
  if (ok) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(x + 9, y + 7, 16, P.green, 0.35); ctx.restore(); text('✓', x + 2, y, { c: P.green }); }
  else ring(x + 9, y + 7, 7, P.lav, 0.8, 1.5);
  text(label, x + 30, y, { c: ok ? P.ink : P.lav });
  if (note) text(note, x + w, y, { c: P.dim, align: 'right' });
}
// (c) карточка неизвестной звезды
function viewC(t) {
  constellation(t, { focus: 'meteor' });
  ctx.fillStyle = 'rgba(4,3,10,0.35)'; ctx.fillRect(0, 96, W, H - 150);
  const s = DSM.meteor; drawStar(s, t);
  const x = 1340, y = 150, w = 540, h = 640, acc = '#b7a3ff';
  ctx.save(); ctx.strokeStyle = rgba(acc, 0.6); ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(s.x + 74, s.y); ctx.lineTo(x, y + 60); ctx.stroke(); ctx.restore();
  card(x, y, w, h, acc);
  const ix = x + 52, iy = y + 62;
  ctx.save(); diamond(ix, iy, 32); ctx.fillStyle = 'rgba(10,9,20,1)'; ctx.fill(); ctx.strokeStyle = rgba(P.gold, 0.55); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  text('?', ix, iy - 14, { u: 4, c: '#c8a86a', align: 'center', g: 'rgba(240,180,90,0.6)' });
  text('НЕИЗВЕСТНАЯ ЗВЕЗДА', x + 100, y + 34, { c: P.gold, b: true });
  text('Десница · крупная звезда', x + 100, y + 60, { c: P.lav2 });
  text('×', x + w - 30, y + 22, { c: P.dim, u: 2 });
  divider(x + 24, y + 114, w - 48, acc);
  text('ЗАГАДКА', x + 30, y + 134, { c: P.dim, b: true });
  const rh = para('«Камень падает дважды: раз — с неба, раз — в память. Где земля обуглена кругом, там и слушай.»', x + 30, y + 164, w - 60, { c: '#e2dbff', lh: 26 });
  let yy = y + 164 + rh + 20;
  text('СЛЕДЫ', x + 30, yy, { c: P.dim, b: true });
  text('2 из 3', x + w - 30, yy, { c: P.cyan, align: 'right', b: true });
  yy += 26;
  for (let i = 0; i < 3; i++) { const sw = (w - 60 - 16) / 3, sx = x + 30 + i * (sw + 8); ctx.fillStyle = i < 2 ? rgba(P.cyan, 0.9) : 'rgba(255,255,255,0.1)'; ctx.fillRect(sx, yy, sw, 5); if (i < 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(P.cyan, 0.25); ctx.fillRect(sx, yy - 3, sw, 11); ctx.restore(); } }
  yy += 26;
  checkRow(x + 30, yy, true, 'Побывать в Каньонах', '19.12', w - 60); yy += 34;
  checkRow(x + 30, yy, true, 'Пережить бой с Колоссом', '20.12', w - 60); yy += 34;
  checkRow(x + 30, yy, false, 'Разгадать загадку', '', w - 60); yy += 32;
  // поле ответа
  ctx.save(); rr(x + 60, yy, w - 160, 40, 3); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill(); ctx.strokeStyle = rgba(P.lav, 0.7); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  const typed = 'звездопа'; text(typed, x + 74, yy + 12, { c: P.ink });
  if ((t * 2 | 0) % 2 === 0 || STILL) ctx.fillStyle = P.ink, ctx.fillRect(x + 76 + tw(typed, 2), yy + 10, 2, 20);
  button(x + w - 90, yy, 60, 40, '✦', 'lav', { u: 2 });
  yy += 52;
  para('Ошибся — подумай ещё. После 3 ошибок пауза 1 мин.', x + 60, yy, w - 100, { c: P.dim, lh: 22 });
  divider(x + 24, y + h - 92, w - 48, acc);
  para('Сойдутся все следы — звезда осмыслится. Изучить потом: 2 Искры. Ведущий может открыть её раньше.', x + 30, y + h - 72, w - 60, { c: P.lav2, lh: 24 });
  cursor(x + w - 66, yy - 34);
}
// (d) карточка осмысленной звезды
function viewD(t) {
  constellation(t, { focus: 'sickle' });
  ctx.fillStyle = 'rgba(4,3,10,0.35)'; ctx.fillRect(0, 96, W, H - 150);
  const s = DSM.sickle; drawStar(s, t);
  const x = 1290, y = 110, w = 590, h = 840, acc = '#9fc3ff';
  ctx.save(); ctx.strokeStyle = rgba(acc, 0.6); ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(s.x + 66, s.y); ctx.lineTo(x, s.y); ctx.stroke(); ctx.restore();
  card(x, y, w, h, acc);
  const ix = x + 70, iy = y + 78;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(ix, iy, 90, '#9fc3ff', 0.4); ctx.restore();
  ctx.save(); diamond(ix, iy, 50); ctx.fillStyle = 'rgba(14,12,30,1)'; ctx.fill(); ctx.strokeStyle = rgba(P.lav, 0.95); ctx.lineWidth = 2; ctx.stroke(); diamond(ix, iy, 57); ctx.strokeStyle = rgba(P.lav, 0.4); ctx.lineWidth = 1; ctx.stroke(); diamond(ix, iy, 47); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(ICON.sickle, ix - 32, iy - 32, 64, 64); ctx.restore();
  rr(x + 150, y + 30, 130, 26, 3); ctx.fillStyle = 'rgba(240,180,90,0.16)'; ctx.fill(); ctx.strokeStyle = rgba(P.gold, 0.8); ctx.lineWidth = 1; ctx.stroke();
  text('ОСМЫСЛЕНА', x + 215, y + 36, { c: P.gold, align: 'center' });
  text('Обратный серп', x + 150, y + 68, { u: 3, b: true, c: P.ink, g: 'rgba(150,180,255,0.6)' });
  text('Десница · умение · ур. 0 из 4', x + 150, y + 104, { c: P.lav2 });
  text('×', x + w - 30, y + 22, { c: P.dim });
  divider(x + 24, y + 150, w - 48, acc);
  text('ЧТО ДЕЛАЕТ', x + 30, y + 168, { c: P.dim, b: true });
  let yy = y + 196;
  yy += para('Серп летит вперёд на 12 блоков и возвращается: 3 урона туда и обратно, на обратном пути тянет врагов к тебе. Нажми ещё раз — вернётся сразу.', x + 30, yy, w - 60, { c: P.ink, lh: 25 });
  yy += 14;
  const chips = [['Сила', '50'], ['Перезарядка', '10 с'], ['Дальность', '12 бл.']];
  let cx = x + 30;
  for (const [k, v] of chips) { const cw = tw(k + ' ' + v, 2) + 28; rr(cx, yy, cw, 34, 3); ctx.fillStyle = 'rgba(120,140,255,0.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.35)'; ctx.lineWidth = 1; ctx.stroke(); const kw = text(k, cx + 14, yy + 9, { c: P.lav2 }); text(v, cx + 14 + kw + 8, yy + 9, { c: P.ink }); cx += cw + 10; }
  yy += 56;
  text('УРОВНИ', x + 30, yy, { c: P.dim, b: true }); yy += 28;
  const lv = [['1', '3 урона · 12 бл. · 10 с'], ['2', '4 урона · 14 бл. · 9 с'], ['3', '5 урона · 16 бл. · 8 с'], ['4', '6 урона · 18 бл. · 7 с']];
  lv.forEach(([n, d], i) => { ctx.save(); diamond(x + 40, yy + 7, 5); if (i === 0) { ctx.fillStyle = rgba(P.gold, 1); ctx.fill(); } else { ctx.strokeStyle = rgba(P.lav, 0.5); ctx.stroke(); } ctx.restore(); text('ур. ' + n, x + 56, yy, { c: i === 0 ? P.gold : P.dim }); text(d, x + 140, yy, { c: i === 0 ? P.ink : P.lav2 }); text(i === 0 ? '✦ 1' : '✦ 1', x + w - 30, yy, { c: i === 0 ? P.gold : P.dim2, align: 'right' }); yy += 26; });
  yy += 16;
  text('КАК ОСМЫСЛЕНА', x + 30, yy, { c: P.dim, b: true }); yy += 28;
  checkRow(x + 30, yy, true, 'Побывать в Каньонах', '19.12', w - 60); yy += 30;
  checkRow(x + 30, yy, true, 'Разгадка: «бумеранг»', '20.12', w - 60); yy += 40;
  para('«Брошенное возвращается — если знаешь, куда бросал.»', x + 30, yy, w - 60, { c: P.lav2, lh: 24 });
  // кнопка
  const by = y + h - 150;
  divider(x + 24, by - 20, w - 48, acc);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(x + w / 2, by + 30, 260, P.gold, 0.12 + 0.05 * Math.sin(t * 3)); ctx.restore();
  button(x + 30, by, w - 60, 60, '✦  Изучить — 1 Искра', 'gold', { u: 3, b: true, glow: 30 });
  text('✓ Связана с изученной «Прыжок-удар»', x + 30, by + 78, { c: P.green, a: 0.9 });
  text('У тебя 3 Искры · потом поставь в гнездо Alt+1…3', x + 30, by + 104, { c: P.dim });
  cursor(x + w / 2 + 60, by + 36);
}

// ---------------------------------------------------------------- (e) всплывашка в игре
function viewE(t) {
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(IMG.game, 0, 0, W, H); ctx.restore();
  // лёгкое холодное свечение по краю
  const vg = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, 700); vg.addColorStop(0, 'rgba(120,110,255,0.25)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 440, y = 80, w = 880, h = 150, acc = '#b7a3ff';
  // искры вокруг
  const r = rng(5);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) { const px = x + 60 + (r() - 0.5) * 260, py = y + 75 + (r() - 0.5) * 220, s = r(); halo(px, py, 6 + s * 10, [P.gold, P.lav, P.cyan][i % 3], 0.25 * s + 0.1); if (s > 0.7) star4(px, py, 4 + s * 7, '#fff', 0.8); }
  ctx.restore();
  card(x, y, w, h, acc);
  const ix = x + 84, iy = y + 75;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const an = i / 16 * TAU, l = i % 2 ? 80 : 120; const g = ctx.createLinearGradient(ix, iy, ix + Math.cos(an) * l, iy + Math.sin(an) * l); g.addColorStop(0, rgba(P.gold, 0.55)); g.addColorStop(1, rgba(P.gold, 0)); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(ix + Math.cos(an) * l, iy + Math.sin(an) * l); ctx.stroke(); }
  halo(ix, iy, 110, '#9fc3ff', 0.45); ctx.restore();
  ctx.save(); diamond(ix, iy, 50); ctx.fillStyle = 'rgba(14,12,30,1)'; ctx.fill(); ctx.strokeStyle = rgba(P.gold, 0.95); ctx.lineWidth = 2; ctx.stroke(); diamond(ix, iy, 47); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(ICON.sickle, ix - 32, iy - 32, 64, 64); ctx.restore();
  // осыпающийся «?»
  text('?', ix + 54, iy - 64, { u: 3, c: P.lav, a: 0.35 });
  text('✦  НОВОЕ ПОЗНАНИЕ', x + 170, y + 26, { c: P.gold, b: true, g: 'rgba(240,180,90,0.7)' });
  text('Обратный серп', x + 170, y + 54, { u: 4, b: true, c: P.ink, g: 'rgba(160,190,255,0.7)', gb: 18 });
  text('Десница · звезда осмыслена — изучить можно в Планетарии', x + 170, y + 106, { c: P.lav });
  // второй тост: след
  const x2 = W - 520, y2 = 300, w2 = 480, h2 = 92;
  card(x2, y2, w2, h2, '#7dd3fc');
  text('◇ СЛЕД НАЙДЕН', x2 + 24, y2 + 18, { c: P.cyan, b: true });
  text('Неизвестная звезда Дыхания', x2 + 24, y2 + 44, { c: P.ink });
  text('2 из 3', x2 + w2 - 24, y2 + 44, { c: P.cyan, align: 'right', b: true });
  for (let i = 0; i < 3; i++) { const sw = (w2 - 48 - 16) / 3; ctx.fillStyle = i < 2 ? rgba(P.cyan, 0.9) : 'rgba(255,255,255,0.15)'; ctx.fillRect(x2 + 24 + i * (sw + 8), y2 + 72, sw, 4); }
}
