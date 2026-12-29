// ==========================================
// OG_RACE - BANGLADESHI HIGHWAY TRAFFIC MODELS
// Long-distance coaches, overloaded goods trucks, battery autos, saloon cars,
// taxis, microbuses and an ambulance. All face -Z. Liveries are drawn here.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, glow, paint } from './kit.js';
import { BN, dots, flower, leaf, lettering, lotus, scallops } from './folkArt.js';

const HORN = 'Montserrat,"Arial Black",sans-serif';
const size = (x, y, z) => new THREE.Vector3(x, y, z);
const once = new Map();
const cached = (key, make) => { if (!once.has(key)) once.set(key, make()); return once.get(key); };

/** Flat side panel cut to a [z, y] outline, skinned from the atlas (region + 'L' / 'R') or painted */
function sidePanel(b, pts, x, skin) {
  [-1, 1].forEach((s) => {
    const shape = new THREE.Shape(), A = (z) => -s * z;
    pts.forEach((p, i) => { if (!i) shape.moveTo(A(p[0]), p[1]); else if (p.length === 4) shape.quadraticCurveTo(A(p[0]), p[1], A(p[2]), p[3]); else shape.lineTo(A(p[0]), p[1]); });
    const geo = new THREE.ShapeGeometry(shape, 5); geo.computeBoundingBox();
    const { min, max } = geo.boundingBox, P = geo.attributes.position, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) - min.x) / (max.x - min.x), (P.getY(i) - min.y) / (max.y - min.y));
    geo.rotateY((s * Math.PI) / 2);
    if (typeof skin === 'string') b.mesh(b.atlas.skin(geo, skin + (s > 0 ? 'R' : 'L')), b.atlas.material, s * x); else b.mesh(geo, skin, s * x);
  });
}

const wheels = (b, r, w, style, x, zs, hub) => zs.forEach((z) => [-1, 1].forEach((s) => { const g = new THREE.Group(); g.position.set(s * x, r, z); b.g.add(g); b.in(g).wheel(r, w, style, hub); }));
const plate = (g, w, h, top, num) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.36}px ${BN}`; g.fillText(top, w / 2, h * 0.3, w - 14); g.font = `700 ${h * 0.44}px ${BN}`; g.fillText(num, w / 2, h * 0.7, w - 14); };
const glassFill = (g, x, y, w, h) => { const l = g.createLinearGradient(x, y, x + w * 0.4, y + h); l.addColorStop(0, '#7f97a6'); l.addColorStop(0.35, '#2b3a45'); l.addColorStop(1, '#10181f'); g.fillStyle = l; g.fillRect(x, y, w, h); };

// ------------------------------------------------------------------ coaches
const COACHES = [
  { name: 'হানিফ এন্টারপ্রাইজ', en: 'HANIF ENTERPRISE', base: '#f4f2ea', a: '#0c7a43', b: '#d6261f', c: '#f2b01e', route: 'ঢাকা • টাঙ্গাইল • রাজশাহী', no: '১৫-৪৭২১' },
  { name: 'শ্যামলী পরিবহন', en: 'SHYAMOLI PARIBAHAN', base: '#e9eef2', a: '#b3202a', b: '#16407c', c: '#e9a820', route: 'ঢাকা • সিলেট • চট্টগ্রাম', no: '১৪-৮৩৫০' },
  { name: 'বাউল এক্সপ্রেস', en: 'BAUL EXPRESS', base: '#1a63a8', a: '#f3b51d', b: '#f4f2ea', c: '#d6261f', route: 'টাঙ্গাইল • মহাখালী', no: '১১-২০২৬', local: true }
];

function coachSide(c, front) { // front = +1: nose at the right edge of the panel
  return (g, w, h) => {
    const X = (t) => (front > 0 ? w * (1 - t) : w * t), rect = (t0, t1, y, hh) => g.fillRect(Math.min(X(t0), X(t1)), y, Math.abs(X(t1) - X(t0)), hh);
    g.fillStyle = c.base; g.fillRect(0, 0, w, h);
    // Sweeping colour bands that rise towards the tail
    [[c.a, 0.8, 0.46], [c.b, 0.9, 0.62], [c.c, 0.95, 0.72]].forEach(([col, y0, y1]) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(X(0), h * (y0 + 0.02)); g.bezierCurveTo(X(0.35), h * (y0 + 0.03), X(0.5), h * (y1 + 0.12), X(1), h * (y1 - 0.2)); g.lineTo(X(1), h); g.lineTo(X(0), h); g.fill();
    });
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, h * 0.94, w, h * 0.06);
    // Window band, pillars, curtains and passengers
    g.fillStyle = '#0f161c'; rect(0.035, 0.985, h * 0.15, h * 0.35);
    for (let i = 0; i < 9; i++) {
      const t0 = 0.045 + i * 0.104, t1 = t0 + 0.098, x = Math.min(X(t0), X(t1)), ww = Math.abs(X(t1) - X(t0));
      glassFill(g, x, h * 0.165, ww, h * 0.32);
      g.fillStyle = ['#8c2f39', '#2f5d8a', '#c79a4b'][i % 3]; if (i % 4 !== 2) g.fillRect(front > 0 ? x : x + ww - ww * 0.22, h * 0.165, ww * 0.22, h * 0.32);
      if (i % 3 !== 1) { const px = x + ww * 0.52; g.fillStyle = ['#d9cdb8', '#7a2f4a', '#35607f', '#c9a13a'][(i * 3) % 4]; g.beginPath(); g.ellipse(px, h * 0.485, ww * 0.2, h * 0.1, 0, Math.PI, 0); g.fill(); g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(px, h * 0.335, ww * 0.1, h * 0.062, 0, 0, 7); g.fill(); g.fillStyle = '#17110e'; g.beginPath(); g.ellipse(px, h * 0.31, ww * 0.108, h * 0.045, 0, Math.PI, 0); g.fill(); }
      if (c.local) { g.fillStyle = 'rgba(220,225,228,.8)'; [0.25, 0.4].forEach((k) => g.fillRect(x, h * k, ww, 3)); }
    }
    lettering(g, c.name, w * 0.5, h * 0.635, 50, { fill: c.local ? '#ffffff' : c.a, edge: c.local ? '#0b2c4e' : '#ffffff', maxW: w * 0.44 });
    g.save(); g.translate(w * 0.5, h * 0.79); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `italic 900 26px ${HORN}`; g.fillText(c.en, 0, 0, w * 0.4); g.restore();
    lettering(g, c.route, w * 0.5, h * 0.075, 25, { fill: '#fff', edge: c.b === '#f4f2ea' ? '#0b2c4e' : c.b, maxW: w * 0.5 });
    // Entry door, hatches, wheel wells
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.strokeRect(Math.min(X(0.06), X(0.13)), h * 0.17, Math.abs(X(0.07) - X(0)), h * 0.74);
    [0.3, 0.42, 0.54].forEach((t) => g.strokeRect(Math.min(X(t), X(t + 0.1)), h * 0.72, w * 0.1, h * 0.18));
    g.fillStyle = '#0b0d0f'; [0.195, 0.77].forEach((t) => { g.beginPath(); g.ellipse(X(t), h * 0.98, w * 0.062, h * 0.27, 0, 0, 7); g.fill(); });
  };
}

const coachAtlas = (v) => cached(`coach${v}`, () => {
  const c = COACHES[v];
  return new Atlas(1024, {
    sideL: [0, 0, 1024, 256, coachSide(c, -1)], sideR: [0, 256, 1024, 256, coachSide(c, 1)],
    rear: [0, 512, 400, 448, (g, w, h) => {
      g.fillStyle = c.base; g.fillRect(0, 0, w, h);
      g.fillStyle = c.a; g.beginPath(); g.moveTo(0, h * 0.5); g.quadraticCurveTo(w / 2, h * 0.66, w, h * 0.5); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = c.b; g.beginPath(); g.moveTo(0, h * 0.66); g.quadraticCurveTo(w / 2, h * 0.82, w, h * 0.66); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.beginPath(); g.roundRect(34, 52, w - 68, h * 0.29, 26); g.save(); g.clip(); glassFill(g, 34, 52, w - 68, h * 0.29); g.restore(); g.strokeStyle = '#0d1114'; g.lineWidth = 7; g.stroke();
      lettering(g, c.route, w / 2, 27, 27, { fill: '#fff', edge: '#16202a', maxW: w - 60 });
      lettering(g, c.name, w / 2, h * 0.49, 54, { fill: '#ffffff', edge: c.local ? '#0b2c4e' : c.a, maxW: w - 84 });
      g.fillStyle = '#ffffff'; g.font = `italic 900 23px ${HORN}`; g.textAlign = 'center'; g.fillText(c.en, w / 2, h * 0.635, w - 60);
      g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.27, h * (0.675 + i * 0.019), w * 0.46, 4);
      lettering(g, '১০০ হাত দূরে থাকুন', w / 2, h * 0.8, 27, { fill: '#ffe14a', edge: '#1a1a1a', maxW: w * 0.62 });
      g.fillStyle = '#1a1c1f'; g.fillRect(0, h * 0.945, w, h * 0.055);
    }],
    front: [400, 512, 400, 448, (g, w, h) => {
      g.fillStyle = c.base; g.fillRect(0, 0, w, h); g.beginPath(); g.roundRect(14, 44, w - 28, h * 0.46, 28); g.save(); g.clip(); glassFill(g, 14, 44, w - 28, h * 0.46); g.restore();
      g.fillStyle = c.a; g.fillRect(0, h * 0.62, w, h * 0.38); lettering(g, c.name, w / 2, 23, 34, { fill: '#fff', edge: c.a, maxW: w - 50 }); lettering(g, c.route, w / 2, h * 0.7, 30, { fill: '#fff', edge: '#16202a', maxW: w - 80 });
      g.fillStyle = '#15181b'; g.fillRect(w * 0.2, h * 0.78, w * 0.6, h * 0.13);
    }],
    plate: [800, 512, 200, 100, (g, w, h) => plate(g, w, h, 'ঢাকা মেট্রো-ব', c.no)]
  });
});

export function buildCoach(group, v = 0) {
  const c = COACHES[v], b = new Builder(group, { lite: true, atlas: coachAtlas(v) }), hex = (s) => parseInt(s.slice(1), 16);
  const body = paint(hex(c.base)), black = paint(0x15181b, 'matte'), chrome = paint(0xd5d9dc, 'chrome'), trim = paint(hex(c.a));
  const outline = [[-5.02, 0.48], [-5.14, 0.95, -5.12, 1.5], [-4.86, 2.75], [-4.74, 3.24, -4.3, 3.28], [4.8, 3.28], [5.1, 3.26, 5.12, 2.95], [5.14, 0.55], [5.1, 0.48]];
  b.profile(outline, 2.4, body, 0, 0.1); sidePanel(b, outline, 1.204, 'side');
  b.sheet((u, w) => [(u - 0.5) * 2.24, 0.56 + w * 2.64, 5.146 - Math.pow(Math.max(0, w - 0.88) * 8.33, 2) * 0.05], 2, 14, 'rear');
  b.sheet((u, w) => { const y = 0.56 + w * 2.6; return [(0.5 - u) * 2.24, y, y < 1.5 ? -5.13 : -5.13 + (y - 1.5) * 0.212]; }, 2, 14, 'front');
  b.box(2.36, 0.24, 0.16, black, 0, 0.5, 5.16); b.box(2.36, 0.3, 0.16, trim, 0, 0.55, -5.12); b.art('plate', 0.5, 0.25, 0, 0.78, 5.17);
  [-1, 1].forEach((s) => {
    [[1.2, 0.2], [0.98, 0.2]].forEach(([y, h], i) => b.box(0.17, h, 0.05, i ? paint(0xff8a1c) : glow(0xe0170d), s * 1.02, y, 5.15));
    b.box(0.08, 0.1, 0.04, glow(0xd0160c), s * 1.0, 3.05, 5.12);
    b.box(0.36, 0.18, 0.05, glow(0xfff2cf), s * 0.86, 0.92, -5.13);
    b.rod([s * 1.15, 2.95, -4.85], [s * 1.36, 2.72, -5.22], 0.028, black); b.box(0.1, 0.52, 0.24, black, s * 1.36, 2.42, -5.24); // drooping mirrors
    b.box(0.03, 0.05, 9.6, chrome, s * 1.215, 1.93, 0.1);
  });
  if (c.local) [0.62, 0.9].forEach((x) => b.rod([x, 1.0, 5.23], [x, 3.4, 5.23], 0.018, chrome)); if (c.local) for (let i = 0; i < 8; i++) b.rod([0.62, 1.15 + i * 0.29, 5.23], [0.9, 1.15 + i * 0.29, 5.23], 0.014, chrome); // roof ladder
  if (c.local) { // roof rack with luggage and baskets
    [-0.98, 0.98].forEach((x) => b.box(0.04, 0.04, 6.6, chrome, x, 3.52, 0.8)); [-2.5, -0.8, 0.8, 2.5, 4.1].forEach((z) => { b.box(2.0, 0.04, 0.04, chrome, 0, 3.52, z); [-0.98, 0.98].forEach((x) => b.box(0.04, 0.24, 0.04, chrome, x, 3.4, z)); });
    [[-0.5, -1.7, 0x8a5a2b], [0.4, -1.0, 0x2f5d8a], [-0.3, 0.1, 0xb08a4a], [0.5, 1.1, 0x7a2f2f], [-0.45, 1.9, 0x3c6b45], [0.3, 3.0, 0xc9a86a]].forEach(([x, z, col], i) => (i % 2 ? b.box(0.8, 0.42, 0.6, paint(col, 'cloth'), x, 3.55, z, 0, i, 0, 0.09) : b.ball(0.42, paint(col, 'cloth'), x, 3.56, z, 1.1, 0.7, 1)));
  } else { b.box(1.7, 0.24, 2.4, body, 0, 3.38, 1.2, 0, 0, 0, 0.09); b.box(1.3, 0.05, 1.9, black, 0, 3.51, 1.2); b.box(0.9, 0.16, 1.0, body, 0, 3.35, -2.6, 0, 0, 0, 0.08); }
  wheels(b, 0.5, 0.3, 'truck', 1.07, [-3.12, 2.78], hex(c.a));
  return size(2.45, 3.4, 10.4);
}

// ------------------------------------------------------------------ goods trucks
const LORRIES = [
  { cab: 0xf0b41a, trim: 0x1b62a5, frame: '#1a4f8f', panel: '#f4d35e', accent: '#c8202f', load: 'sacks', line: 'মায়ের দোয়া পরিবহন', no: '১৮-৩৩৭৪' },
  { cab: 0xe9a516, trim: 0xb3231d, frame: '#8f1d18', panel: '#2f8f5b', accent: '#ffd23f', load: 'tarp', line: 'ভাই ভাই ট্রান্সপোর্ট', no: '২০-৫৮১৬' },
  { cab: 0x2b73b5, trim: 0xf2b01e, frame: '#c8511b', panel: '#1f7f9c', accent: '#ffe14a', load: 'bamboo', line: 'সোনার বাংলা পরিবহন', no: '১৬-৯০৪২' }
];

const lorryAtlas = (v) => cached(`lorry${v}`, () => {
  const c = LORRIES[v];
  const board = (g, w, h) => { g.fillStyle = c.panel; g.fillRect(0, 0, w, h); g.fillStyle = c.frame; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); scallops(g, 0, 14, w, 32, 13, [c.accent, '#f6f1e4', c.frame]); };
  return new Atlas(1024, {
    side: [0, 0, 1024, 192, (g, w, h) => {
      board(g, w, h);
      for (let i = 0; i < 5; i++) { const x = (i + 0.5) * (w / 5); if (i === 2) continue; g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(x - 84, 40, 168, 126, 20); g.fill(); [2.7, 0.45].forEach((a, k) => leaf(g, x + (k ? 24 : -24), 116, 58, a, '#2f8f4b')); if (i % 2) lotus(g, x, 142, 62, '#c8202f', '#ffd0dc'); else flower(g, x, 102, 48, c.accent === '#ffd23f' ? '#c8202f' : c.accent, '#ffd23f', 9, '#7a1210'); }
      lettering(g, 'সমগ্র বাংলাদেশ', w / 2, 76, 46, { fill: '#fff', edge: '#7a1210', maxW: 190 }); lettering(g, '৫ টন', w / 2, 134, 46, { fill: '#ffe14a', edge: '#7a1210' });
      g.fillStyle = c.frame; for (let i = 0; i <= 5; i++) g.fillRect(i * (w / 5) - 6, 0, 12, h);
    }],
    tail: [0, 192, 512, 256, (g, w, h) => {
      board(g, w, h); lettering(g, c.line, w / 2, 74, 50, { fill: '#fff', edge: '#7a1210', shade: 'rgba(0,0,0,.4)', maxW: w - 70 });
      [90, w - 90].forEach((x) => { leaf(g, x - 16, 160, 60, 2.7, '#2f8f4b'); leaf(g, x + 16, 160, 60, 0.45, '#2f8f4b'); flower(g, x, 154, 44, '#c8202f', '#ffd23f', 9, '#fff'); });
      lettering(g, 'হর্ন দিন', w / 2, 146, 46, { fill: '#ffe14a', edge: '#11203a', maxW: 230 }); lettering(g, '১০০ হাত দূরে থাকুন', w / 2, 208, 36, { fill: '#fff', edge: '#11203a', maxW: 330 });
    }],
    door: [512, 192, 192, 256, (g, w, h) => { const hex = `#${c.cab.toString(16).padStart(6, '0')}`; g.fillStyle = hex; g.fillRect(0, 0, w, h); glassFill(g, 18, 16, w - 36, 92); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); flower(g, w / 2, 176, 42, '#c8202f', '#ffd23f', 9, '#fff'); }],
    tarp: [0, 448, 512, 512, (g, w, h) => {
      g.fillStyle = '#23558c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { const x = (i * 71) % w, y = (i * 137) % h; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,20,.16)'; g.lineWidth = 4 + (i % 5) * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 30, x + ((i * 37) % 90) - 30, y + 90); g.stroke(); }
      g.strokeStyle = '#e8d9a8'; g.lineWidth = 6; for (let k = -1; k < 5; k++) { g.beginPath(); g.moveTo(0, k * 128); g.lineTo(w, k * 128 + 128); g.moveTo(w, k * 128); g.lineTo(0, k * 128 + 128); g.stroke(); }
    }],
    plate: [704, 192, 200, 100, (g, w, h) => plate(g, w, h, 'ঢাকা মেট্রো-ট', c.no)],
    visor: [512, 448, 512, 80, (g, w, h) => { g.fillStyle = c.frame; g.fillRect(0, 0, w, h); lettering(g, c.line, w / 2, h / 2, 46, { fill: '#ffe14a', edge: '#1a0d08', maxW: w - 40 }); }]
  });
});

export function buildLorry(group, v = 0) {
  const c = LORRIES[v], b = new Builder(group, { lite: true, atlas: lorryAtlas(v) }), frameHex = parseInt(c.frame.slice(1), 16);
  const cab = paint(c.cab), trim = paint(c.trim), frame = paint(frameHex), black = paint(0x1a1c1f, 'matte'), glass = paint(0x111a21, 'chrome'), chrome = paint(0xd5d9dc, 'chrome'), wood = paint(0x7d5229, 'matte');
  const z0 = -1.45, z1 = 3.3, L = z1 - z0, zc = (z0 + z1) / 2, W = 2.34;
  [-0.45, 0.45].forEach((x) => b.box(0.14, 0.26, 6.3, black, x, 0.78, 0.05));
  // Cab: short nose over the axle, two-piece look, painted visor
  b.profile([[-1.55, 0.7], [-1.55, 2.42], [-1.7, 2.56, -2.3, 2.52], [-2.62, 2.42], [-3.0, 1.62], [-3.24, 1.5, -3.28, 1.2], [-3.3, 0.7]], 2.16, cab, 0, 0.1);
  b.sheet((u, w) => [(u - 0.5) * 1.86, 1.68 + w * 0.66, -2.99 + w * 0.315], 2, 2, glass); b.art('visor', 1.96, 0.26, 0, 2.5, -2.68, Math.PI); b.box(2.05, 0.05, 0.34, trim, 0, 2.62, -2.6);
  [-1, 1].forEach((s) => { b.art('door', 0.98, 1.5, s * 1.086, 1.68, -2.1, (s * Math.PI) / 2); b.rod([s * 1.06, 2.2, -2.75], [s * 1.32, 2.2, -2.95], 0.02, black); b.box(0.05, 0.44, 0.22, black, s * 1.34, 2.02, -2.96); b.box(0.32, 0.22, 0.06, glow(0xfff2cf), s * 0.78, 1.05, -3.31); b.cyl(0.24, 0.24, 1.0, trim, s * 0.9, 0.74, -0.7, 'z'); });
  b.box(1.0, 0.44, 0.04, black, 0, 1.12, -3.3); b.box(2.3, 0.26, 0.16, trim, 0, 0.68, -3.34);
  // Painted wooden body
  b.box(W, 0.14, L, wood, 0, 1.08, zc); b.box(W, 1.35, 0.08, frame, 0, 1.8, z0);
  [-1, 1].forEach((s) => { b.box(0.07, 0.96, L, frame, s * (W / 2 - 0.035), 1.62, zc); b.art('side', L - 0.04, 0.9, s * (W / 2 + 0.006), 1.62, zc, (s * Math.PI) / 2); for (let i = 0; i <= 5; i++) b.box(0.1, 1.36, 0.1, frame, s * (W / 2 + 0.02), 1.74, z0 + (i / 5) * L); b.box(0.12, 0.1, L + 0.1, trim, s * (W / 2), 2.14, zc); });
  b.box(W, 0.96, 0.08, frame, 0, 1.62, z1); b.art('tail', W - 0.1, 0.94, 0, 1.62, z1 + 0.046); b.box(W + 0.1, 0.1, 0.14, trim, 0, 2.14, z1);
  [-1.02, 1.02].forEach((x) => { b.box(0.05, 1.0, 0.03, chrome, x, 1.6, z1 + 0.06); b.box(0.3, 0.14, 0.05, glow(0xe0170d), x * 0.88, 0.93, z1 + 0.04); b.box(0.44, 0.46, 0.02, black, x * 0.84, 0.5, z1 - 0.3); });
  b.box(2.2, 0.14, 0.12, trim, 0, 0.72, z1 + 0.02); b.art('plate', 0.46, 0.23, 0, 0.92, z1 + 0.06);
  wheels(b, 0.52, 0.32, 'truck', 0.98, [-2.35, 1.95], 0xb5281e);

  let len = 6.8, top = 3.3;
  if (c.load === 'sacks') { // jute sacks stacked above the boards, roped down
    const jute = [paint(0xc4a067, 'cloth'), paint(0xb8925a, 'cloth'), paint(0xd2b27c, 'cloth'), paint(0xe6e2d6, 'cloth')];
    [[2.3, 4, 6, 1.1], [2.62, 4, 6, 1.02], [2.94, 3, 5, 0.86], [3.24, 2, 4, 0.7]].forEach(([y, nx, nz, w], r) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (r < 2 && i > 0 && i < nx - 1 && j < nz - 1) continue; const sx = (w * 2.1) / nx, sz = (L - 0.3 - r * 0.45) / nz; b.mesh(new THREE.SphereGeometry(0.5, 10, 7), jute[(i * 3 + j * 5 + r) % 4], (i - (nx - 1) / 2) * sx, y, zc + 0.05 + (j - (nz - 1) / 2) * sz).scale.set(sx * 1.16, 0.44, sz * 1.18); } });
    const rope = paint(0x5a3f22, 'cloth'); [-0.6, 0.9, 2.3].forEach((z) => b.tube([[-1.2, 2.15, z], [-1.08, 2.75, z], [-0.62, 3.5, z], [0.62, 3.5, z], [1.08, 2.75, z], [1.2, 2.15, z]], 0.022, rope, false));
    top = 3.5;
  } else if (c.load === 'tarp') { // bulging tarpaulin load
    const dome = (u) => { const a = (1 - u) * Math.PI; return [Math.cos(a) * 1.2 * (1 + 0.05 * Math.sin(a)), 2.12 + Math.pow(Math.sin(a), 0.55) * 1.32]; };
    b.sheet((u, w) => { const [x, y] = dome(u); return [x * (1 + 0.02 * Math.sin(w * 19)), y + 0.04 * Math.sin(w * 15) * Math.sin(u * Math.PI), z0 + 0.05 + w * (L - 0.05)]; }, 20, 16, 'tarp');
    [z0 + 0.05, z1 + 0.01].forEach((z, i) => b.sheet((u, w) => { const [x, y] = dome(u); return [x * 0.99, 2.1 + (y - 2.1) * w, z + (i ? 0.1 : -0.1) * Math.sin(w * Math.PI) * Math.sin(u * Math.PI)]; }, 20, 6, 'tarp'));
    top = 3.5;
  } else { // bamboo poles hanging over the tailboard with a red warning cloth
    const cane = [paint(0x9aa04a), paint(0xb9ab58), paint(0x7f8f3c)];
    for (let r = 0; r < 6; r++) for (let i = 0; i < 13 - r; i++) { const x = (i - (12 - r) / 2) * 0.165, y = 2.02 + r * 0.15, e = 3.95 + ((i * 7 + r * 5) % 5) * 0.09; const m = b.rod([x, y + 0.12, -1.35], [x * 1.02, y - 0.06, e], 0.072, cane[(i + r) % 3], 0.082); m.geometry.dispose(); m.geometry = new THREE.CylinderGeometry(0.066, 0.08, e + 1.35, 6, 1, false); }
    b.box(0.5, 0.4, 0.02, paint(0xe01f1a, 'cloth'), 0.3, 1.95, 4.36, 0.08); const rope = paint(0xe8d9a8, 'cloth'); [0, 2.6].forEach((z) => b.tube([[-1.18, 2.15, z], [-0.9, 2.95, z], [0.9, 2.95, z], [1.18, 2.15, z]], 0.024, rope, false));
    len = 8.2; group.children.forEach((m) => { m.position.z -= 0.45; }); // keep the box centred on the longer load
  }
  return size(2.4, top, len);
}

// ------------------------------------------------------------------ battery auto (easy bike)
const AUTOS = [{ col: '#157a4b', no: 'টাঙ্গাইল পৌর ৩২১' }, { col: '#c4261d', no: 'টাঙ্গাইল পৌর ১৭৮' }, { col: '#1769aa', no: 'টাঙ্গাইল পৌর ৫০৪' }];
const autoAtlas = (v) => cached(`auto${v}`, () => new Atlas(512, {
  back: [0, 0, 512, 224, (g, w, h) => { g.fillStyle = AUTOS[v].col; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); lettering(g, 'মায়ের দোয়া', w / 2, 70, 58, { fill: '#fff', edge: '#7a1210', maxW: 330 }); [70, w - 70].forEach((x) => flower(g, x, 76, 38, '#ff8fb0', '#ffd23f', 8, '#fff')); g.fillStyle = '#fff'; g.fillRect(w * 0.2, 128, w * 0.6, 58); lettering(g, AUTOS[v].no, w / 2, 158, 38, { fill: '#111', edge: '#fff', maxW: w * 0.56 }); }],
  side: [0, 224, 512, 128, (g, w, h) => { g.fillStyle = AUTOS[v].col; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.fillRect(0, 14, w, 12); g.fillRect(0, h - 26, w, 12); lettering(g, 'ইজি বাইক', w / 2, h / 2, 48, { fill: '#fff', edge: '#7a1210' }); [80, w - 80].forEach((x) => flower(g, x, h / 2, 28, '#ffd23f', '#c8202f', 8, '#fff')); dots(g, 0, h - 6, w, 24, 4, ['#fff']); }]
}));

export function buildAuto(group, v = 0) {
  const b = new Builder(group, { lite: true, atlas: autoAtlas(v) }), hexCol = parseInt(AUTOS[v].col.slice(1), 16);
  const body = paint(hexCol), black = paint(0x17191b, 'matte'), chrome = paint(0xd5d9dc, 'chrome'), glass = paint(0x1a262e, 'chrome'), roof = paint(0xe8e2d0, 'cloth'), seat = paint(0x7a1f1f, 'cloth');
  b.box(1.2, 0.12, 2.3, black, 0, 0.42, 0.15); b.box(1.24, 0.5, 0.06, body, 0, 0.75, 1.34); b.art('back', 1.22, 0.53, 0, 0.75, 1.375);
  [-1, 1].forEach((s) => { b.box(0.05, 0.42, 1.0, body, s * 0.62, 0.7, 0.85); b.art('side', 1.0, 0.4, s * 0.648, 0.7, 0.85, (s * Math.PI) / 2); b.arch(0.3, 0.2, 0.1, Math.PI - 0.1, s * 0.58, 0.25, 0.85, body); [[-0.75, -0.62], [0.3, 0.3], [1.3, 1.3]].forEach(([za, zb]) => b.rod([s * 0.6, 0.55, za], [s * 0.6, 1.72, zb], 0.022, chrome)); b.ball(0.055, glow(0xe0170d), s * 0.52, 0.56, 1.37); b.rod([s * 0.5, 1.35, -0.85], [s * 0.72, 1.45, -0.95], 0.012, black); b.box(0.12, 0.09, 0.02, black, s * 0.75, 1.46, -0.95); });
  b.profile([[-0.8, 0.42], [-0.72, 1.12], [-0.86, 1.14, -0.98, 1.0], [-1.18, 0.5], [-1.1, 0.4]], 1.0, body, 0, 0.09); // rounded nose
  b.sheet((u, w) => [(u - 0.5) * 1.12, 1.12 + w * 0.56, -0.84 + w * 0.2], 2, 1, glass); b.ball(0.1, glow(0xfff2cf), 0, 0.9, -1.12);
  b.sheet((u, w) => { const a = u * Math.PI; return [-Math.cos(a) * 0.68, 1.7 + Math.pow(Math.sin(a), 0.5) * 0.13, -0.95 + w * 2.4]; }, 14, 6, roof); b.box(1.36, 0.05, 2.4, roof, 0, 1.7, 0.25); [-1, 1].forEach((s) => b.box(0.03, 0.12, 2.36, body, s * 0.68, 1.66, 0.25));
  b.box(1.1, 0.22, 0.42, seat, 0, 0.72, 1.05); b.box(1.1, 0.4, 0.08, seat, 0, 1.0, 1.26); b.box(1.1, 0.22, 0.4, seat, 0, 0.72, 0.1); b.box(0.5, 0.2, 0.32, seat, 0, 0.7, -0.35);
  b.person(0, 0.82, -0.33, { sit: true, top: [0xe8e2d2, 0x2f6f9f, 0xd89b2b][v], low: 0x3f6f4a, hands: [[-0.2, 0.24, -0.38], [0.2, 0.24, -0.38]] });
  b.person(-0.28, 0.84, 1.04, { sit: true, top: 0xc2334d, low: 0xd89b2b, sari: true, female: true }); b.person(0.28, 0.84, 1.04, { sit: true, top: [0x3c7d4d, 0xf1eee4, 0x7a3f8c][v], low: 0x394a63 });
  b.rod([0, 0.5, -0.95], [0, 0.26, -1.02], 0.05, chrome); b.arch(0.29, 0.16, 0.2, Math.PI - 0.1, 0, 0.25, -1.02, body);
  const f = new THREE.Group(); f.position.set(0, 0.25, -1.02); group.add(f); b.in(f).wheel(0.25, 0.12, 'cng', hexCol); wheels(b, 0.25, 0.12, 'cng', 0.58, [0.85], hexCol);
  return size(1.38, 1.85, 2.65);
}

// ------------------------------------------------------------------ cars and microbuses
const carAtlas = () => cached('car', () => new Atlas(512, {
  p0: [0, 0, 200, 100, (g, w, h) => plate(g, w, h, 'ঢাকা মেট্রো-গ', '৩৪-১২৭৮')], p1: [200, 0, 200, 100, (g, w, h) => plate(g, w, h, 'ঢাকা মেট্রো-চ', '১৯-৫০৬৩')],
  taxi: [0, 100, 256, 72, (g, w, h) => { g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h); lettering(g, 'TAXI  ট্যাক্সি', w / 2, h / 2, 40, { fill: '#ffd23f', edge: '#16181b', maxW: w - 24, font: `Montserrat,${BN}` }); }],
  amb: [0, 172, 512, 128, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6261f'; g.fillRect(0, h - 22, w, 14); g.fillRect(28, 44, 14, 50); g.fillRect(10, 62, 50, 14); lettering(g, 'অ্যাম্বুলেন্স', w / 2 + 20, 54, 66, { fill: '#d6261f', edge: '#f6f6f2', maxW: 380 }); }]
}));

export function buildCar(group, v = 0) {
  const taxi = v === 2, b = new Builder(group, { lite: true, atlas: carAtlas() });
  const body = paint([0xf1f2f0, 0x8f1f27, 0xf2b417][v]), black = paint(0x141619, 'matte'), glass = paint(0x141d24, 'chrome'), chrome = paint(0xd5d9dc, 'chrome');
  b.profile([[-2.12, 0.28], [-2.24, 0.42, -2.2, 0.62], [-2.02, 0.76, -1.75, 0.8], [-0.9, 0.93], [1.5, 0.98], [2.05, 0.97, 2.18, 0.9], [2.24, 0.62], [2.2, 0.32], [2.1, 0.28]], 1.72, body, 0, 0.1);
  b.profile([[-1.0, 0.88], [-0.32, 1.38, 0.0, 1.41], [0.75, 1.41], [1.05, 1.38, 1.72, 0.94], [1.7, 0.88]], 1.48, body, 0, 0.09);
  sidePanel(b, [[-0.78, 0.96], [-0.26, 1.32, 0.02, 1.34], [0.72, 1.34], [0.95, 1.31, 1.42, 0.98]], 0.744, glass);
  b.sheet((u, w) => [(u - 0.5) * (1.4 - w * 0.12), 0.95 + w * 0.41, -0.95 + w * 0.7 - 0.02 - 0.05 * Math.sin(w * 3.1)], 2, 6, glass); b.sheet((u, w) => [(u - 0.5) * (1.38 - w * 0.12), 0.98 + w * 0.38, 1.68 - w * 0.68 + 0.02 + 0.05 * Math.sin(w * 3.1)], 2, 6, glass);
  [-1, 1].forEach((s) => { b.box(0.4, 0.16, 0.06, glow(0xe0170d), s * 0.62, 0.79, 2.2); b.box(0.42, 0.13, 0.06, glow(0xfff2cf), s * 0.6, 0.66, -2.19); b.box(0.16, 0.12, 0.1, body, s * 0.88, 0.98, -0.62); b.box(0.02, 0.03, 0.16, chrome, s * 0.865, 0.82, 0.1); b.box(0.02, 0.03, 0.16, chrome, s * 0.865, 0.82, 0.95); [0.45, -0.42].forEach((z) => b.box(0.012, 0.52, 0.012, black, s * 0.862, 0.66, z)); b.box(0.02, 0.05, 2.0, black, s * 0.86, 0.4, 0); [-1.35, 1.32].forEach((z) => b.arch(0.36, 0.05, 0, Math.PI, s * 0.845, 0.31, z, black)); });
  b.box(1.5, 0.1, 0.06, black, 0, 0.4, 2.22); b.box(1.3, 0.16, 0.06, black, 0, 0.44, -2.21); b.box(0.9, 0.03, 0.04, chrome, 0, 0.87, 2.215); b.art('p0', 0.46, 0.2, 0, 0.68, 2.245);
  if (taxi) { b.box(0.5, 0.15, 0.2, black, 0, 1.48, 0.2); b.art('taxi', 0.49, 0.14, 0, 1.48, 0.302); }
  wheels(b, 0.31, 0.2, 'cng', 0.77, [-1.35, 1.32], 0x9ea4a8);
  return size(1.8, 1.45, 4.5);
}

export function buildMicro(group, v = 0) {
  const amb = v === 2, b = new Builder(group, { lite: true, atlas: carAtlas() });
  const body = paint([0xeef0ef, 0x9aa3a8, 0xf6f6f2][v]), black = paint(0x141619, 'matte'), glass = paint(0x141d24, 'chrome'), chrome = paint(0xd5d9dc, 'chrome');
  b.profile([[-2.25, 0.32], [-2.36, 0.5, -2.34, 0.8], [-2.22, 1.04, -1.98, 1.1], [-1.32, 1.86], [-1.2, 1.97, -0.95, 1.98], [2.05, 1.98], [2.28, 1.96, 2.32, 1.76], [2.36, 0.6], [2.32, 0.32]], 1.76, body, 0, 0.1);
  if (amb) sidePanel(b, [[-1.72, 1.2], [-1.2, 1.8], [-0.5, 1.8], [-0.5, 1.2]], 0.885, glass); else sidePanel(b, [[-1.72, 1.2], [-1.2, 1.8], [2.1, 1.8], [2.16, 1.2]], 0.885, glass);
  b.sheet((u, w) => [(u - 0.5) * 1.6, 1.12 + w * 0.7, -1.99 + w * 0.63], 2, 4, glass); b.sheet((u, w) => [(u - 0.5) * 1.5, 1.22 + w * 0.56, 2.352 - w * 0.02], 2, 1, glass);
  [-1, 1].forEach((s) => { [-0.45, 0.62, 1.62].forEach((z) => { if (!amb) b.box(0.012, 0.62, 0.05, black, s * 0.888, 1.5, z); }); b.box(0.16, 0.5, 0.05, glow(0xe0170d), s * 0.76, 0.94, 2.35); b.box(0.4, 0.16, 0.06, glow(0xfff2cf), s * 0.62, 0.82, -2.33); b.box(0.14, 0.2, 0.1, black, s * 0.95, 1.24, -1.62); b.box(0.02, 0.03, 2.2, chrome, s * 0.888, 0.98, 0.8); [-1.5, 1.45].forEach((z) => b.arch(0.38, 0.05, 0, Math.PI, s * 0.866, 0.34, z, black)); if (amb) b.art('amb', 2.3, 0.6, s * 0.89, 1.46, 0.9, (s * Math.PI) / 2); });
  b.box(1.7, 0.2, 0.1, black, 0, 0.44, 2.34); b.box(1.7, 0.2, 0.1, black, 0, 0.44, -2.33); b.art('p1', 0.46, 0.2, 0, 0.72, 2.385); if (amb) { b.art('amb', 1.2, 0.3, 0, 1.03, 2.372); b.box(1.1, 0.12, 0.26, paint(0xe6e8ea), 0, 2.03, -0.8); [-1, 1].forEach((s) => b.box(0.4, 0.13, 0.2, glow(0x2f6bff), s * 0.32, 2.1, -0.8)); }
  wheels(b, 0.34, 0.22, 'cng', 0.79, [-1.5, 1.45], 0x9ea4a8);
  return size(1.85, 2.0, 4.8);
}
