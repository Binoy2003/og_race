// ==========================================
// OG_RACE - PAINTED CNG AUTO-RICKSHAW
// Blue body with hand-painted flowers and elephants, yellow bands, dark
// grille mask, canvas hood with tassels and "HORN OK PLEASE" flaps.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, DeshiVehicle, paint } from './kit.js';
import { dots, elephant, flower, leaf, lettering, scallops, sprig, stripes } from './folkArt.js';

const BLUE = '#2f86c6', YELLOW = '#f5b722', GREEN = '#4f9a4a', RED = '#d8432f', CANVAS = '#cfc0a4';
const HORN = 'Montserrat,"Arial Black",sans-serif';
let shared = {};

function band(g, y, h, w) {
  g.fillStyle = YELLOW; g.fillRect(0, y, w, h);
  g.strokeStyle = GREEN; g.lineWidth = h * 0.16; g.beginPath();
  for (let x = 0; x <= w; x += 6) g.lineTo(x, y + h / 2 + Math.sin((x / h) * 1.6) * h * 0.24);
  g.stroke();
  for (let x = h; x < w; x += h * 2) flower(g, x, y + h / 2, h * 0.36, RED, '#fff', 6);
}
function hornText(g, x, y, s) {
  lettering(g, 'HORN', x, y - s * 0.95, s, { fill: RED, edge: '#fff4dc', font: HORN, weight: 900 });
  lettering(g, 'OK', x, y, s * 1.15, { fill: '#2f9e44', edge: '#fff4dc', font: HORN, weight: 900 });
  lettering(g, 'PLEASE', x, y + s * 0.95, s * 0.8, { fill: '#1c6fb0', edge: '#fff4dc', font: HORN, weight: 900 });
}
function canvasCloth(g, w, h) {
  g.fillStyle = CANVAS; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const y = (i + 0.4) * (h / 9); g.strokeStyle = i % 2 ? 'rgba(80,60,30,.16)' : 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w / 2, y + 9, w, y - 3); g.stroke(); }
  g.save(); g.strokeStyle = 'rgba(90,65,35,.7)'; g.lineWidth = 2.5; g.setLineDash([9, 6]); g.strokeRect(9, 9, w - 18, h - 18); g.restore();
}

function cngAtlas(scale) {
  if (shared[scale]) return shared[scale];
  return (shared[scale] = new Atlas(1024, {
    rear: [0, 0, 512, 256, (g, w, h) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
      band(g, 0, 46, w);
      g.fillStyle = '#1f6ba6'; g.fillRect(0, 46, w, 84);
      [70, 175, w - 175, w - 70].forEach((x, i) => elephant(g, x, 88, 50, '#7f73bd', RED, i < 2 ? 1 : -1)); flower(g, w / 2, 88, 31, '#ff8a3d', '#fff');
      stripes(g, 0, 130, w, 6, 20, ['#fff', RED]);
      scallops(g, 0, 136, w, 32, 16, [RED, YELLOW, '#ff8a3d', GREEN]);
      [58, w - 58].forEach((x) => { sprig(g, x, 205, 30, RED); });
      [130, w - 130].forEach((x) => { leaf(g, x, 205, 34, -0.6); leaf(g, x, 205, 34, 3.7); flower(g, x, 206, 20, '#ffd43b', RED); });
    }],
    side: [512, 0, 512, 256, (g, w, h) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
      band(g, 0, 42, w);
      g.fillStyle = '#1f6ba6'; g.fillRect(0, 42, w, 74); [80, 215, 350, 470].forEach((x, i) => (i % 2 ? flower(g, x, 80, 28, '#ff8a3d', '#fff') : elephant(g, x, 78, 46, '#7f73bd', RED)));
      g.fillStyle = GREEN; g.fillRect(0, 116, w, 50); scallops(g, 0, 118, w, 40, 20, [RED, '#ff8a3d']); dots(g, 0, 156, w, 20, 4, ['#fff', YELLOW]);
      [60, 180, 330, 455].forEach((x, i) => sprig(g, x, 212, 27, i % 2 ? '#ffd43b' : RED, i % 2 ? RED : '#ffd43b'));
    }],
    flap: [0, 256, 256, 256, (g, w, h) => { canvasCloth(g, w, h); hornText(g, w / 2, h * 0.5, 58); dots(g, 20, 24, w - 40, 27, 5, [RED, '#2f9e44', '#1c6fb0']); dots(g, 20, h - 22, w - 40, 27, 5, ['#1c6fb0', RED, '#2f9e44']); }],
    back: [256, 256, 512, 288, (g, w, h) => {
      canvasCloth(g, w, h);
      g.fillStyle = '#5a4a35'; g.beginPath(); g.roundRect(132, 26, w - 264, 92, 18); g.fill();
      const gl = g.createLinearGradient(0, 30, w, 120); gl.addColorStop(0, '#22303a'); gl.addColorStop(0.5, '#6f93a6'); gl.addColorStop(1, '#22303a');
      g.fillStyle = gl; g.beginPath(); g.roundRect(142, 35, w - 284, 74, 12); g.fill();
      lettering(g, 'HORN', 100, 172, 60, { fill: RED, edge: '#fff4dc', font: HORN, weight: 900, maxW: 146 });
      lettering(g, 'OK', w / 2, 172, 74, { fill: '#2f9e44', edge: '#fff4dc', font: HORN, weight: 900, maxW: 104 });
      lettering(g, 'PLEASE', w - 100, 172, 60, { fill: '#1c6fb0', edge: '#fff4dc', font: HORN, weight: 900, maxW: 152 });
      lettering(g, 'টাঙ্গাইল টু ঢাকা', w / 2, 244, 40, { fill: '#7a1210', edge: '#fff4dc', maxW: 280 });
      [66, w - 66].forEach((x) => { sprig(g, x, 74, 32, RED); flower(g, x, 244, 22, '#1c6fb0'); });
    }],
    cowl: [0, 544, 768, 256, (g, w, h) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
      band(g, 0, 40, w);
      [120, w - 120].forEach((x) => { flower(g, x, 142, 46, RED, '#ffd43b', 10); leaf(g, x - 42, 196, 46, 0.7); leaf(g, x + 42, 196, 46, 2.4); [[-70, 78], [66, 80], [-66, 220], [70, 216]].forEach(([dx, dy]) => flower(g, x + dx, dy, 19, '#ff8a3d', '#fff', 6)); });
      g.fillStyle = '#2b2d31'; g.beginPath(); g.moveTo(w * 0.29, 46); g.lineTo(w * 0.71, 46); g.lineTo(w * 0.67, 170); g.quadraticCurveTo(w / 2, 262, w * 0.33, 170); g.fill();
      g.strokeStyle = YELLOW; g.lineWidth = 6; g.stroke();
      for (let i = 0; i < 4; i++) { g.fillStyle = '#0d0e10'; g.fillRect(w * 0.42, 150 + i * 14, w * 0.16, 7); }
      [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) flower(g, w / 2 + s * (28 + i * 16), 72 + i * 13, 8, YELLOW, RED, 5, YELLOW); });
    }],
    seat: [768, 256, 256, 128, (g, w, h) => { g.fillStyle = '#d5533f'; g.fillRect(0, 0, w, h); [64, 192].forEach((x) => { g.strokeStyle = '#ffd43b'; g.lineWidth = 6; g.strokeRect(x - 44, 20, 88, 88); flower(g, x, 64, 32, '#1c6fb0', '#ffd43b'); }); }],
    plate: [768, 384, 256, 96, (g, w, h) => {
      g.fillStyle = '#1c7a3e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px "Noto Sans Bengali","Nirmala UI",sans-serif'; g.fillText('টাঙ্গাইল-থ', w / 2, 32, 210); g.fillText('১১-৭৮৬০', w / 2, 68, 210);
    }],
    fender: [768, 480, 256, 64, (g, w, h) => { g.fillStyle = BLUE; g.fillRect(0, 0, w, h); g.fillStyle = YELLOW; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); for (let x = 22; x < w; x += 42) flower(g, x, h / 2, 15, RED, '#fff', 6); }]
  }, { scale }));
}

export class DeshiCNG extends DeshiVehicle {
  constructor({ lite = false } = {}) {
    super('og_deshi_cng', { size: new THREE.Vector3(1.32, 1.74, 2.58), centerY: 0.88, scale: 0.96, wheelRadius: 0.25 });
    this.build(new Builder(this.sprung, { lite, atlas: cngAtlas(lite ? 0.5 : 1) }));
  }

  build(b) {
    const blue = paint(0x2f86c6), yellow = paint(0xf5b722), black = paint(0x1d1f22, 'matte'), mask = paint(0x33363b), red = paint(0xd5533f, 'matte');
    const cloth = paint(0xcfc0a4, 'cloth'), chrome = paint(0xd5d9dc, 'chrome'), glass = paint(0x9cc3d4, 'chrome'), visor = paint(0xd8432f);

    // Floor and rear tub
    b.box(1.18, 0.09, 1.95, black, 0, 0.33, 0.12);
    b.box(1.24, 0.62, 0.86, blue, 0, 0.68, 0.79, 0, 0, 0, 0.1);
    b.art('rear', 1.08, 0.54, 0, 0.69, 1.225);
    [-1, 1].forEach((s) => {
      b.art('side', 0.72, 0.54, s * 0.625, 0.69, 0.79, s * Math.PI / 2);
      b.arch(0.34, 0.2, 0.1, Math.PI - 0.1, s * 0.58, 0.27, 0.72, 'fender'); b.arch(0.345, 0.03, 0.1, Math.PI - 0.1, s * 0.685, 0.27, 0.72, yellow);
      b.box(0.06, 0.1, 1.05, yellow, s * 0.6, 0.37, -0.15); // sill
      b.box(0.05, 0.36, 0.42, blue, s * 0.6, 0.56, 0.2); b.box(0.055, 0.04, 0.42, yellow, s * 0.6, 0.75, 0.2);
    });
    b.box(1.26, 0.06, 0.88, yellow, 0, 1.0, 0.79);
    // Engine lid louvres, bumper, exhausts
    b.box(1.28, 0.11, 0.1, black, 0, 0.36, 1.25, 0, 0, 0, 0.04); b.tube([[-0.58, 0.44, 1.2], [-0.5, 0.45, 1.33], [0.5, 0.45, 1.33], [0.58, 0.44, 1.2]], 0.022, chrome);
    b.art('plate', 0.34, 0.128, 0, 0.5, 1.238);
    [-0.34, 0.34].forEach((x) => { b.cyl(0.035, 0.035, 0.26, chrome, x, 0.27, 1.22, 'z'); });

    // Front cowl: one wrapped sheet
    const nose = (u, bulge) => { const a = (u - 0.5) * 2.75; return [Math.sin(a) * 0.585 / Math.sin(1.375), -0.62 - Math.cos(a) * bulge]; };
    b.sheet((u, v) => { const [x, z] = nose(1 - u, 0.42 + 0.1 * Math.sin(v * Math.PI * 0.9)); return [x, 0.36 + v * 0.62, z + v * 0.05]; }, 22, 8, 'cowl');
    b.sheet((u, v) => { const [x, z] = nose(1 - u, 0.42); return [x * (1 - v * 0.05), 0.98 + v * 0.52, z + 0.05 + v * 0.17]; }, 18, 2, glass);
    b.tube(Array.from({ length: 9 }, (_, i) => { const [x, z] = nose(i / 8, 0.425); return [x, 0.985, z + 0.05]; }), 0.032, yellow);
    b.tube(Array.from({ length: 9 }, (_, i) => { const [x, z] = nose(i / 8, 0.425); return [x * 0.96, 1.5, z + 0.22]; }), 0.035, yellow);
    [-1, 1].forEach((s) => {
      b.tube([[s * 0.585, 0.4, -0.72], [s * 0.59, 0.98, -0.68], [s * 0.565, 1.52, -0.5]], 0.034, yellow);
      b.rod([s * 0.2, 1.0, -0.99], [s * 0.19, 1.49, -0.83], 0.016, black);
      b.rod([s * 0.59, 1.2, -0.62], [s * 0.74, 1.3, -0.72], 0.014, black); b.ball(0.085, black, s * 0.76, 1.34, -0.72, 0.8, 1.1, 0.4); b.ball(0.07, chrome, s * 0.76, 1.34, -0.7, 0.8, 1.1, 0.4);
      b.cyl(0.115, 0.125, 0.09, mask, s * 0.3, 0.74, -1.09, 'z'); b.cyl(0.105, 0.105, 0.1, chrome, s * 0.3, 0.74, -1.1, 'z');
      b.box(0.17, 0.05, 0.04, paint(0xff8a1c), s * 0.4, 0.93, -1.0, 0, -s * 0.5);
      b.rod([s * 0.6, 0.98, 0.42], [s * 0.585, 1.56, 0.42], 0.02, black);
      b.rod([s * 0.6, 1.0, 1.18], [s * 0.57, 1.55, 1.16], 0.022, black);
    });
    b.rod([0.02, 1.02, -1.0], [0.2, 1.3, -0.9], 0.009, black); // wiper
    // Peaked visor over the screen
    b.sheet((u, v) => { const [x, z] = nose(u, 0.43 + v * 0.15); return [x * (1 + v * 0.06), 1.58 - v * 0.075, z + 0.2]; }, 18, 2, visor);
    b.art('plate', 0.26, 0.09, 0, 0.93, -1.095, Math.PI);

    // Canvas hood: crowned roof, back curtain, side flaps
    const roofY = (x) => 1.615 + 0.13 * (1 - (x / 0.64) ** 2);
    b.sheet((u, v) => { const x = (u - 0.5) * 1.28, z = -0.78 + v * 2.06, e = Math.abs(u - 0.5) * 2; return [x, roofY(x) - (v > 0.93 ? (v - 0.93) * 1.1 : 0) - (v < 0.08 ? (0.08 - v) * 0.9 : 0) - e ** 8 * 0.05 + Math.sin(v * 19) * 0.006 * (1 - e), z]; }, 16, 22, cloth);
    b.sheet((u, v) => { const x = (u - 0.5) * 1.24; return [x, 0.99 + v * (roofY(x) - 1.06), 1.22 + Math.sin(v * Math.PI) * 0.035 + 0.02]; }, 12, 6, 'back');
    [-1, 1].forEach((s) => {
      b.sheet((u, v) => [s * (0.625 + Math.sin(v * Math.PI) * 0.012), 1.0 + v * 0.6, 0.82 + (u - 0.5) * 0.76 * s * -1], 6, 4, 'flap');
      b.tube([[s * 0.64, 1.6, -0.74], [s * 0.645, 1.605, 0.3], [s * 0.64, 1.59, 1.24]], 0.02, cloth);
      const cols = [0xd8432f, 0x1c6fb0, 0xf5b722, 0x2f9e44];
      for (let i = 0; i < 7; i++) { const z = -0.62 + i * 0.155, m = paint(cols[i % 4], 'cloth'); b.ball(0.02, m, s * 0.63, 1.565, z); b.cyl(0.01, 0.026, 0.085, m, s * 0.63, 1.515, z, 'y', 8); }
    });
    [0.42, 0.0, -0.42].forEach((z) => b.tube(Array.from({ length: 7 }, (_, i) => { const x = (i / 6 - 0.5) * 1.1; return [x, roofY(x) - 0.03, z]; }), 0.012, black));

    // Cabin
    b.box(1.04, 0.14, 0.42, red, 0, 0.8, 0.55, 0, 0, 0, 0.05); b.box(1.04, 0.42, 0.12, red, 0, 1.08, 0.86, 0.12, 0, 0, 0.05); b.art('seat', 1.0, 0.36, 0, 1.1, 0.79, Math.PI, -0.12);
    b.box(0.6, 0.12, 0.32, red, 0, 0.74, -0.22, 0, 0, 0, 0.05); b.box(0.52, 0.34, 0.3, black, 0, 0.53, -0.22);
    b.box(0.56, 0.24, 0.07, red, 0, 0.98, -0.04, 0.1, 0, 0, 0.03);
    b.box(1.0, 0.16, 0.14, mask, 0, 0.92, -0.86); b.rod([0, 0.6, -0.86], [0, 0.98, -0.68], 0.025, black); b.tube([[-0.27, 1.05, -0.56], [-0.1, 1.0, -0.66], [0.1, 1.0, -0.66], [0.27, 1.05, -0.56]], 0.017, black);
    b.person(0, 0.8, -0.24, { sit: true, top: 0x3f7f6a, low: 0x4a4238, lean: 0.03, scale: 0.86, hands: [[-0.3, 0.29, -0.36], [0.3, 0.29, -0.36]], cap: 0xf1ede2 });

    // Wheels, front fork and mudguard with the third lamp
    const front = this.addWheel(b, 0.25, 0.12, 'cng', 0, 0.25, -1.06, { steer: true, hub: 0xaeb4b8 }), f = b.in(front);
    f.arch(0.3, 0.2, 0.3, Math.PI - 0.25, 0, 0, 0, 'fender'); f.arch(0.305, 0.05, 0.3, Math.PI - 0.25, 0, 0, 0, yellow);
    [-0.09, 0.09].forEach((x) => f.rod([x, 0, 0], [x, 0.42, 0.13], 0.02, chrome));
    f.cyl(0.075, 0.085, 0.11, black, 0, 0.36, -0.1, 'z');
    [-0.56, 0.56].forEach((x) => this.addWheel(b, 0.25, 0.13, 'cng', x, 0.25, 0.72, { hub: 0xaeb4b8 }));

    const lens = (x, y, z, r) => new THREE.SphereGeometry(r, 12, 8).scale(1, 1, 0.4).translate(x, y, z);
    const lamp = (x, y, w, h) => new THREE.BoxGeometry(w, h, 0.03).translate(x, y, 1.245);
    this.addLamps([lens(-0.3, 0.74, -1.15, 0.09), lens(0.3, 0.74, -1.15, 0.09), lens(0, 0.61, -1.225, 0.062)], [-1, 1].flatMap((s) => [lamp(s * 0.545, 0.72, 0.075, 0.17), lamp(s * 0.545, 0.55, 0.075, 0.08)]));
    this.addFlames([[-0.34, 0.27, 1.36], [0.34, 0.27, 1.36]], 0.075, 0.85);
  }
}
