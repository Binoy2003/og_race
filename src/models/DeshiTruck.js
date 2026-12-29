// ==========================================
// OG_RACE - BANGLADESHI TRUCK
// Round-nosed yellow Bedford-style cab, painted blue bed in a red frame,
// slatted yellow uppers, scalloped crown, and a bed full of cows.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, DeshiVehicle, paint } from './kit.js';
import { dashedRect, dots, elephant, flower, leaf, lettering, lotus, scallops, sprig } from './folkArt.js';

export const TRUCK_COLOURS = [
  { cab: '#f8a91c', panel: '#1089c0', deep: '#0c3f4d', frame: '#c8322a', slat: '#f6cf1c', trim: '#1089c0' },
  { cab: '#d9372b', panel: '#1f8f4d', deep: '#0d3d24', frame: '#e8a11a', slat: '#f4e3b2', trim: '#f6cf1c' },
  { cab: '#1c8fa8', panel: '#e2661a', deep: '#5a1f0c', frame: '#264a9a', slat: '#f6cf1c', trim: '#d9372b' }
];

const atlases = new Map();
function truckAtlas(i, scale) {
  const key = i + '|' + scale;
  if (atlases.has(key)) return atlases.get(key);
  const c = TRUCK_COLOURS[i];
  const a = new Atlas(1024, {
    side: [0, 0, 1024, 256, (g, w, h) => {
      g.fillStyle = c.frame; g.fillRect(0, 0, w, h);
      const n = 7, s = w / n;
      for (let k = 0; k < n; k++) {
        const x = k * s + 7, pw = s - 14, cx = x + pw / 2, cy = h * 0.52;
        const gr = g.createLinearGradient(0, 22, 0, h); gr.addColorStop(0, c.deep); gr.addColorStop(0.2, c.panel); gr.addColorStop(1, c.panel);
        g.fillStyle = gr; g.fillRect(x, 24, pw, h - 48);
        g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.strokeRect(x, 24, pw, h - 48);
        dashedRect(g, cx - 47, cy - 66, 94, 132, 40, '#ffffff', 4);
        g.fillStyle = c.deep; g.beginPath(); g.roundRect(cx - 40, cy - 59, 80, 118, 34); g.fill();
        dashedRect(g, cx - 26, cy - 40, 52, 80, 20, '#ffffff', 3);
        g.fillStyle = c.cab; g.beginPath(); g.roundRect(cx - 14, cy - 24, 28, 48, 10); g.fill();
        [[x + 14, 40], [x + pw - 14, 40], [x + 14, h - 40], [x + pw - 14, h - 40]].forEach(([fx, fy]) => flower(g, fx, fy, 11, '#ffffff', c.cab, 6, c.cab));
      }
      dots(g, 0, 11, w, 22, 5, ['#fff', '#ffd43b']); dots(g, 0, h - 11, w, 22, 5, ['#ffd43b', '#fff']);
    }],
    slat: [0, 256, 1024, 136, (g, w, h) => {
      g.fillStyle = '#241a08'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) {
        const x = (k * w) / 7 + 8, y = r * 34 + 2; g.fillStyle = c.slat; g.fillRect(x, y, w / 7 - 16, 30);
        for (let q = 0; q < 5; q++) leaf(g, x + 14 + q * 24, y + 20, 19, -0.55, (r + k) % 2 ? '#d9372b' : '#2b9348');
      }
      for (let k = 0; k <= 7; k++) { g.fillStyle = c.cab; g.fillRect((k * w) / 7 - 8, 0, 16, h); dots(g, (k * w) / 7 - 8, 8, 16, 16, 3, ['#d9372b']); }
    }],
    tail: [0, 396, 512, 224, (g, w, h) => {
      g.fillStyle = c.frame; g.fillRect(0, 0, w, h);
      g.fillStyle = c.panel; g.fillRect(12, 12, w - 24, h - 24);
      dashedRect(g, 20, 20, w - 40, h - 40, 14, '#fff', 4);
      [84, w - 84].forEach((x, i) => { g.fillStyle = c.deep; g.beginPath(); g.ellipse(x, h * 0.38, 54, 54, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd43b'; g.lineWidth = 5; g.stroke(); elephant(g, x - (i ? -8 : 8), h * 0.39, 52, '#cfd8ea', '#d9372b', i ? -1 : 1); });
      sprig(g, w / 2, 62, 30, '#e8286b'); lotus(g, w / 2 - 58, 88, 34); lotus(g, w / 2 + 58, 88, 34);
      lettering(g, 'OG RACE', w / 2, 122, 42, { fill: '#ffe14d', edge: '#7a1210', shade: '#0b2530', font: 'Montserrat,"Arial Black",sans-serif', weight: 900, maxW: 200 });
      lettering(g, 'সমগ্র বাংলাদেশ ৫ টন', w / 2, 180, 36, { fill: '#fff', edge: '#0b2530', maxW: 340 });
      [40, w - 40].forEach((x) => flower(g, x, h - 40, 17, '#ffd43b', '#d9372b'));
    }],
    tailslat: [0, 620, 512, 120, (g, w, h) => {
      g.fillStyle = '#241a08'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 3; r++) { g.fillStyle = c.slat; g.fillRect(4, r * 40 + 2, w - 8, 35); }
      [0.12, 0.31, 0.69, 0.88].forEach((x, i) => sprig(g, w * x, h / 2, 26, i % 2 ? '#1089c0' : '#d9372b'));
      lettering(g, 'মায়ের দোয়া', w / 2, h / 2, 40, { fill: '#d9372b', edge: '#fff', maxW: 150 });
      [0, w / 3, (2 * w) / 3, w - 12].forEach((x) => { g.fillStyle = c.cab; g.fillRect(x, 0, 12, h); });
    }],
    door: [512, 396, 256, 400, (g, w, h) => {
      g.fillStyle = c.cab; g.fillRect(0, 0, w, h);
      g.strokeStyle = c.trim; g.lineWidth = 16; g.beginPath(); g.roundRect(34, 26, w - 68, h - 44, [70, 70, 8, 8]); g.stroke();
      g.fillStyle = '#10181d'; g.beginPath(); g.roundRect(48, 40, w - 96, 122, [56, 56, 6, 6]); g.fill();
      g.fillStyle = 'rgba(150,200,225,.45)'; g.beginPath(); g.moveTo(64, 160); g.lineTo(120, 44); g.lineTo(158, 44); g.lineTo(104, 160); g.fill();
      g.fillStyle = c.trim; g.fillRect(40, 160, w - 80, 13);
      dashedRect(g, 64, 192, w - 128, 160, 34, '#d9372b', 5);
      g.fillStyle = '#d9372b'; g.beginPath(); g.roundRect(82, 208, w - 164, 128, 40); g.fill();
      flower(g, w / 2, 272, 34, '#ffd43b', '#fff');
      dashedRect(g, 12, 8, w - 24, h - 12, 80, '#d9372b', 4);
      g.fillStyle = '#d5d9dc'; g.fillRect(w - 92, 182, 30, 8);
    }],
    crown: [0, 740, 512, 128, (g, w, h) => {
      g.fillStyle = '#fbe3a0'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) {
        const x = 30 + k * 50, y = 34 + r * 52;
        g.fillStyle = '#7a1210'; g.beginPath(); g.arc(x, y, 21, 0, Math.PI); g.fill(); g.fillStyle = '#e8541f'; g.beginPath(); g.arc(x, y + 1, 16, 0, Math.PI); g.fill();
        g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(x, y + 1, 9, 0, Math.PI); g.fill(); dots(g, x - 18, y - 7, 36, 12, 3.4, ['#d9372b', '#2b9348']);
      }
      g.strokeStyle = '#241a08'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4);
    }],
    front: [0, 868, 512, 128, (g, w, h) => {
      g.fillStyle = '#fbe3a0'; g.fillRect(0, 0, w, h);
      lettering(g, 'আল্লাহ ভরসা', w / 2, h / 2, 54, { fill: '#d9372b', edge: '#fff', shade: '#7a1210', maxW: 270 });
      [62, w - 62].forEach((x) => sprig(g, x, h / 2, 34, '#1089c0'));
      g.strokeStyle = '#241a08'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4);
    }],
    plate: [512, 800, 256, 72, (g, w, h) => {
      g.fillStyle = '#f2f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px "Noto Sans Bengali","Nirmala UI",sans-serif'; g.fillText('টাঙ্গাইল-ট', w / 2, 24, 200); g.fillText('১১-২০২৬', w / 2, 53, 200);
    }],
    flap: [512, 880, 128, 128, (g, w, h) => {
      g.fillStyle = '#15171a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd43b'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      lettering(g, 'ধন্যবাদ', w / 2, 40, 28, { fill: '#ffd43b', edge: '#7a1210', maxW: 100 }); flower(g, w / 2, 88, 26, '#e8286b');
    }]
  }, { scale });
  atlases.set(key, a);
  return a;
}

export class DeshiTruck extends DeshiVehicle {
  constructor({ lite = false, colour = 0 } = {}) {
    super('og_deshi_truck', { size: new THREE.Vector3(2.1, 2.8, 5.5), centerY: 1.45, scale: 0.88, wheelRadius: 0.52 });
    this.cows = [];
    this.build(new Builder(this.sprung, { lite, atlas: truckAtlas(colour, lite ? 0.5 : 1) }), TRUCK_COLOURS[colour]);
  }

  build(b, c) {
    const hex = (s) => parseInt(s.slice(1), 16);
    const cab = paint(hex(c.cab)), trim = paint(hex(c.trim)), frame = paint(hex(c.frame)), slat = paint(hex(c.slat));
    const black = paint(0x1b1d20, 'matte'), iron = paint(0x3a3d41, 'steel'), glass = paint(0x0d141a, 'chrome'), chrome = paint(0xd9dcde, 'chrome'), wood = paint(0x8a5a2b, 'matte');

    // Chassis, tank, exhaust
    [-0.42, 0.42].forEach((x) => b.box(0.14, 0.24, 5.9, iron, x, 0.72, 0.05));
    [-2.4, -0.6, 0.9, 2.7].forEach((z) => b.box(0.9, 0.14, 0.12, iron, 0, 0.72, z));
    b.cyl(0.09, 0.09, 2.1, iron, 0, 0.52, 1.65, 'x'); b.ball(0.24, iron, 0, 0.52, 1.65);
    [-1, 1].forEach((s) => {
      b.cyl(0.24, 0.24, 1.0, trim, s * 0.85, 0.68, 0.1, 'z'); // painted fuel tanks
      [-0.28, 0.28].forEach((z) => b.cyl(0.25, 0.25, 0.06, chrome, s * 0.85, 0.68, 0.1 + z, 'z'));
      b.tube([[s * 0.55, 0.55, 0.6], [s * 0.62, 0.5, 2.0], [s * 0.7, 0.52, 3.12]], 0.055, chrome);
    });

    // Load bed
    const z0 = -0.72, z1 = 3.06, L = z1 - z0, zc = (z0 + z1) / 2, W = 2.3;
    b.box(W, 0.12, L, wood, 0, 1.04, zc);
    [-1, 1].forEach((s) => {
      const x = s * (W / 2);
      b.box(0.07, 0.92, L, frame, x - s * 0.035, 1.5, zc);
      b.art('side', L - 0.02, 0.92, x + s * 0.004, 1.5, zc, s * Math.PI / 2);
      b.box(0.05, 0.5, L, slat, x - s * 0.035, 2.24, zc);
      b.art('slat', L - 0.02, 0.5, x - s * 0.006, 2.24, zc, s * Math.PI / 2);
      b.box(0.13, 0.09, L + 0.08, frame, x, 1.995, zc); b.box(0.13, 0.1, L + 0.08, frame, x, 1.04, zc);
      b.box(0.1, 0.07, L + 0.06, cab, x - s * 0.02, 2.52, zc);
      for (let i = 0; i <= 7; i++) b.box(0.07, 1.42, 0.07, frame, x + s * 0.01, 1.76, z0 + (i / 7) * L);
      [z0, z1].forEach((z) => { b.box(0.13, 1.62, 0.13, frame, x - s * 0.02, 1.82, z); b.ball(0.085, trim, x - s * 0.02, 2.68, z); });
    });
    b.box(W, 1.62, 0.07, frame, 0, 1.82, z0);
    b.box(W - 0.1, 0.92, 0.07, frame, 0, 1.5, z1); b.art('tail', W - 0.12, 0.94, 0, 1.5, z1 + 0.042);
    b.box(W - 0.1, 0.46, 0.05, slat, 0, 2.24, z1); b.art('tailslat', W - 0.12, 0.46, 0, 2.24, z1 + 0.032);
    [1.04, 1.995, 2.52].forEach((y) => b.box(W + 0.06, 0.09, 0.12, y > 2.4 ? cab : frame, 0, y, z1));
    [-1.03, 1.03].forEach((x) => { b.box(0.05, 0.95, 0.03, chrome, x, 1.52, z1 + 0.06); b.box(0.12, 0.06, 0.05, chrome, x, 1.98, z1 + 0.07); });

    // Rear: bumper, plate, mud flaps
    b.box(2.2, 0.16, 0.14, trim, 0, 0.76, z1 + 0.06);
    for (let i = 0; i < 11; i++) b.box(0.1, 0.165, 0.02, i % 2 ? paint(0xf6f4ea) : frame, -1 + i * 0.2, 0.76, z1 + 0.135);
    b.art('plate', 0.52, 0.146, 0, 0.93, z1 + 0.05);
    [-0.86, 0.86].forEach((x) => { b.box(0.42, 0.5, 0.02, black, x, 0.45, 2.36); b.art('flap', 0.42, 0.42, x, 0.45, 2.375); b.box(0.44, 0.17, 0.06, black, x * 0.92, 0.94, z1 + 0.03); });
    [-1, 1].forEach((s) => b.arch(0.62, 0.52, 0.15, Math.PI - 0.15, s * 0.88, 0.52, 1.65, black, 0.02));

    // Cab: pressed-steel body with a raked screen, then the round nose
    b.profile([[-0.84, 0.72], [-0.84, 2.36], [-1.72, 2.4], [-1.86, 2.36, -1.9, 2.2], [-2.14, 1.6], [-2.14, 0.72]], 2.0, cab, 0, 0.09);
    b.sheet((u, v) => { const x = (u - 0.5) * 1.66; return [x, 1.63 + v * 0.62, -2.155 + v * 0.262 - 0.03 * Math.cos(x * 1.7)]; }, 10, 2, glass);
    b.box(0.05, 0.66, 0.03, cab, 0, 1.94, -2.07, 0.4); // split screen
    b.box(1.74, 0.05, 0.05, trim, 0, 1.6, -2.2); b.box(1.74, 0.05, 0.05, trim, 0, 2.27, -1.93);
    b.box(1.5, 0.42, 0.02, glass, 0, 2.02, -0.828);
    [-1, 1].forEach((s) => {
      b.art('door', 0.94, 1.5, s * 1.006, 1.5, -1.36, s * Math.PI / 2);
      b.box(0.3, 0.08, 0.9, trim, s * 1.02, 0.72, -1.3); b.box(0.24, 0.06, 0.8, black, s * 1.02, 0.5, -1.3);
      b.rod([s * 1.0, 1.75, -2.0], [s * 1.28, 1.95, -2.12], 0.018, black); b.box(0.05, 0.36, 0.2, black, s * 1.3, 1.95, -2.13, 0, 0.3 * s);
      b.box(0.02, 0.3, 0.15, chrome, s * 1.3, 1.95, -2.1, 0, 0.3 * s);
    });
    b.profile([[-2.05, 0.78], [-2.05, 1.64], [-2.5, 1.66, -2.86, 1.42], [-3.12, 1.24, -3.14, 0.98], [-3.14, 0.78]], 1.16, cab, 0, 0.17);
    b.box(0.04, 0.03, 0.8, chrome, 0, 1.6, -2.5, 0.2);
    for (let i = 0; i < 6; i++) b.box(0.78 - i * 0.03, 0.035, 0.04, chrome, 0, 0.88 + i * 0.075, -3.14 + i * 0.012);
    [-1, 1].forEach((s) => {
      // Swept front wing with a black lip
      b.arch(0.68, 0.56, 0.35, Math.PI - 0.1, s * 0.86, 0.52, -1.98, cab, 0.03);
      b.arch(0.695, 0.1, 0.35, Math.PI - 0.1, s * 1.12, 0.52, -1.98, black);
      b.profile([[-1.98, 1.16], [-2.4, 1.15, -2.62, 0.82], [-2.68, 0.62], [-2.98, 0.62], [-3.0, 1.0, -2.8, 1.18], [-2.4, 1.32, -1.98, 1.3]], 0.6, cab, s * 0.84, 0.08);
      b.ball(0.19, chrome, s * 0.84, 1.02, -2.93, 1, 1, 0.75);
      b.cyl(0.05, 0.05, 0.14, paint(0xff8a1c), s * 1.05, 1.32, -2.3);
      b.box(0.03, 0.03, 0.55, paint(0xd9372b), s * 0.6, 1.36, -2.55, 0.45);
    });

    // Blue tube bumper and guards
    [0.62, 0.8].forEach((y) => b.tube([[-1.12, y, -3.0], [-0.95, y, -3.3], [0, y, -3.36], [0.95, y, -3.3], [1.12, y, -3.0]], 0.055, trim));
    [-0.62, 0.62].forEach((x) => b.box(0.09, 0.62, 0.09, trim, x, 0.8, -3.36, 0, 0, 0, 0.04));

    // Crown with scallops, and a leaf garland under it
    b.box(2.06, 0.5, 1.12, paint(0xfbe3a0), 0, 2.68, -1.52);
    b.art('front', 2.0, 0.48, 0, 2.68, -2.086, Math.PI); b.art('crown', 2.0, 0.48, 0, 2.68, -0.952);
    [-1, 1].forEach((s) => b.art('crown', 1.08, 0.48, s * 1.036, 2.68, -1.52, s * Math.PI / 2));
    for (let i = 0; i < 9; i += b.lite ? 2 : 1) { b.ball(0.115, trim, -0.92 + i * 0.23, 2.94, -2.04, 1, 0.85, 0.45); b.ball(0.115, trim, -0.92 + i * 0.23, 2.94, -1.0, 1, 0.85, 0.45); }
    [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) b.ball(0.115, trim, s * 1.0, 2.94, -1.95 + i * 0.22, 0.45, 0.85, 1); b.rod([s * 1.0, 2.9, -2.04], [s * 1.0, 3.12, -2.04], 0.018, frame); });
    if (!b.lite) for (let i = 0; i < 15; i++) b.ball(0.05, paint(i % 3 ? 0x2b9348 : 0xffa31a, 'matte'), -0.9 + i * 0.1286, 2.36 - Math.sin((i / 14) * Math.PI * 3) ** 2 * 0.07, -2.0);

    // Cows: rounded bodies, humps, lyre horns; heads sway as the truck moves
    const coats = [0xf1ece0, 0xb06a32, 0x26211f, 0xd9b48a, 0xf4f1ea];
    [[-0.55, 0.0, 0, 0.1], [0.5, -0.1, 1, -0.15], [-0.5, 1.15, 2, -0.12], [0.52, 1.1, 4, 0.12], [0.0, 2.2, 3, 0.05]].forEach(([x, z, k, ry], i) => {
      if (b.lite && i % 2) return;
      const coat = paint(coats[k], 'matte'), dark = paint(k === 2 ? 0x3b3431 : 0x5b463a, 'matte'), g = new THREE.Group();
      g.position.set(x, 1.1, z); g.rotation.y = ry; b.g.add(g);
      const q = b.in(g);
      q.limb([0, 0.92, -0.3], [0, 0.9, 0.42], 0.33, coat);
      q.ball(0.34, coat, 0, 0.93, 0.45, 0.95, 1, 0.9); q.ball(0.2, coat, 0, 1.24, -0.22, 0.8, 1.05, 1.1);
      [[-0.17, -0.35], [0.17, -0.35], [-0.17, 0.5], [0.17, 0.5]].forEach(([lx, lz]) => q.limb([lx, 0.72, lz], [lx, 0.1, lz], 0.065, coat));
      q.tube([[0, 1.08, 0.74], [0.03, 0.9, 0.84], [0, 0.55, 0.82]], 0.022, coat); q.ball(0.05, dark, 0, 0.52, 0.82);
      const head = new THREE.Group(); head.position.set(0, 1.12, -0.52); g.add(head);
      const f = b.in(head);
      f.limb([0, -0.05, 0.14], [0, 0.2, -0.14], 0.17, coat);
      f.limb([0, 0.26, -0.16], [0, 0.06, -0.46], 0.125, coat); f.ball(0.115, dark, 0, 0.02, -0.52, 1.05, 0.85, 0.8);
      [-1, 1].forEach((s) => {
        f.tube([[s * 0.09, 0.36, -0.13], [s * 0.21, 0.46, -0.14], [s * 0.2, 0.62, -0.18]], 0.028, paint(0xd8cdb4, 'matte'));
        f.ball(0.09, coat, s * 0.21, 0.27, -0.08, 1.25, 0.5, 0.6); f.ball(0.024, black, s * 0.112, 0.22, -0.26);
      });
      if (i % 2 === 0) f.tube([[-0.15, 0.02, 0.05], [0, -0.17, 0.0], [0.15, 0.02, 0.05]], 0.03, paint(0xff9d1c, 'matte'));
      this.cows.push({ head, seed: i * 1.7 }); this.dynamic.push(head);
    });

    // Driver
    if (!b.lite) b.person(0.45, 1.2, -1.25, { sit: true, top: 0xe8e2d2, legs: false, hands: [[-0.12, 0.3, -0.45], [0.12, 0.3, -0.45]] });

    this.addWheel(b, 0.52, 0.3, 'truck', -0.9, 0.52, -1.98, { steer: true, hub: hex(c.trim) });
    this.addWheel(b, 0.52, 0.3, 'truck', 0.9, 0.52, -1.98, { steer: true, hub: hex(c.trim) });
    this.addWheel(b, 0.52, 0.23, 'truck', -0.86, 0.52, 1.65, { dual: 0.27, hub: hex(c.trim) });
    this.addWheel(b, 0.52, 0.23, 'truck', 0.86, 0.52, 1.65, { dual: 0.27, hub: hex(c.trim) });

    const lens = (x, y, z, r) => new THREE.SphereGeometry(r, 14, 10).scale(1, 1, 0.45).translate(x, y, z);
    const lamp = (x, y, z, w, h) => new THREE.BoxGeometry(w, h, 0.03).translate(x, y, z);
    this.addLamps([lens(-0.84, 1.02, -3.05, 0.15), lens(0.84, 1.02, -3.05, 0.15)], [-1, 1].flatMap((s) => [lamp(s * 0.86, 0.94, z1 + 0.07, 0.17, 0.11), lamp(s * 0.68, 0.94, z1 + 0.07, 0.12, 0.11)]));
    this.addFlames([[-0.7, 0.52, 3.16], [0.7, 0.52, 3.16]], 0.13, 1.15);
  }

  animate(speed, boosting) {
    const t = this.clock;
    this.cows.forEach((c) => {
      c.head.rotation.x = Math.sin(t * 3.1 + c.seed) * 0.07 + (boosting ? Math.sin(t * 13 + c.seed) * 0.05 : 0);
      c.head.rotation.y = Math.sin(t * 1.3 + c.seed * 2) * 0.22;
    });
  }
}
