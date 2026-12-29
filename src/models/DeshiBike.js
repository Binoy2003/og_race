// ==========================================
// OG_RACE - "OG 50" VINTAGE STEP-THROUGH
// Classic 50cc town bike: red pressed-steel body and valanced mudguards, pale
// leg shield, long black dual seat, low chrome exhaust. Ridden by a teenager
// in a T-shirt, half pants and glasses. The machine leans into lanes and bends.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, DeshiVehicle, paint } from './kit.js';
import { BN } from './folkArt.js';

const RED = 0xd3261a, PALE = 0xe4e4da;
let atlas = null;

function roundel(g, x, y, r) {
  g.fillStyle = '#15171a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#e9eaea'; g.lineWidth = r * 0.1; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 ${r * 0.95}px Montserrat,"Arial Black",sans-serif`; g.fillText('OG', x - r * 0.04, y + r * 0.06);
}

function bikeAtlas() {
  if (atlas) return atlas;
  atlas = new Atlas(1024, {
    shield: [0, 0, 512, 512, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#cfcfc4'); l.addColorStop(0.3, '#ecece3'); l.addColorStop(0.7, '#ecece3'); l.addColorStop(1, '#cfcfc4');
      g.fillStyle = l; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(60,62,60,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.36, 0); g.quadraticCurveTo(w * 0.42, h * 0.6, w * 0.3, h); g.moveTo(w * 0.64, 0); g.quadraticCurveTo(w * 0.58, h * 0.6, w * 0.7, h); g.stroke();
      roundel(g, w / 2, h * 0.34, 58);
    }],
    side: [512, 0, 512, 256, (g, w, h) => {
      g.fillStyle = '#d3261a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,6,2,.55)'; g.lineWidth = 7; g.beginPath(); g.roundRect(20, 20, w - 40, h - 40, 60); g.stroke();
      g.strokeStyle = 'rgba(255,190,170,.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(26, 28, w - 52, h - 54, 56); g.stroke();
      g.fillStyle = '#f2f2ec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 118px Montserrat,"Arial Black",sans-serif'; g.fillText('OG 50', w / 2, h * 0.52);
    }],
    seat: [512, 256, 256, 256, (g, w, h) => {
      g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 14) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y + 9, w, 3); }
      g.fillStyle = 'rgba(235,235,225,.8)'; g.fillRect(0, 0, 7, h); g.fillRect(w - 7, 0, 7, h);
    }],
    plate: [768, 256, 256, 192, (g, w, h) => {
      g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 50px ${BN}`; g.fillText('টাঙ্গাইল-হ', w / 2, 62, w - 34); g.font = `700 64px ${BN}`; g.fillText('১১-২০২৬', w / 2, 132, w - 34);
    }],
    tee: [0, 512, 512, 384, (g, w, h) => {
      g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,112,95,${0.05 + (i % 4) * 0.025})`; g.lineWidth = 5 + (i % 3) * 5; g.beginPath(); const x = (i * 97) % w; g.moveTo(x, 0); g.quadraticCurveTo(x + ((i * 53) % 80) - 40, h / 2, x + ((i * 31) % 60) - 30, h); g.stroke(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#d3261a'; g.beginPath(); g.arc(w / 2, h * 0.42, 92, 0, 7); g.fill();
      g.fillStyle = '#f3f0e6'; g.font = 'italic 900 88px Montserrat,"Arial Black",sans-serif'; g.fillText('OG', w / 2 - 4, h * 0.44);
      g.fillStyle = '#1d3557'; g.font = `700 62px ${BN}`; g.fillText('টাঙ্গাইল', w / 2, h * 0.82);
    }]
  });
  return atlas;
}

const AXF = -0.66, AXR = 0.62, R = 0.3;

export class DeshiBike extends DeshiVehicle {
  constructor() {
    super('og_deshi_bike', { size: new THREE.Vector3(0.95, 2.0, 2.3), centerY: 1.05, scale: 1.18, wheelRadius: R, lean: -4.4 });
    this.build(new Builder(this.sprung, { atlas: bikeAtlas() }));
  }

  build(b) {
    const red = paint(RED), pale = paint(PALE), chrome = paint(0xdfe3e5, 'chrome'), alloy = paint(0x9da3a6, 'steel');
    const black = paint(0x17181a, 'matte'), dark = paint(0x2c2f31, 'steel'), amber = paint(0xff7a14);

    // Pressed-steel body: neck, low step, seat base and swept tail
    b.profile([[-0.36, 0.98], [-0.2, 0.62, -0.06, 0.52], [0.06, 0.5, 0.1, 0.66], [0.12, 0.76, 0.2, 0.78], [0.62, 0.79], [0.86, 0.74, 0.92, 0.6], [0.78, 0.6], [0.6, 0.62, 0.42, 0.5],
      [0.34, 0.36, 0.2, 0.34], [-0.08, 0.36], [-0.24, 0.42, -0.34, 0.68], [-0.43, 0.92]], 0.15, red, 0, 0.035);
    b.box(0.2, 0.2, 0.5, red, 0, 0.71, 0.46, 0.02, 0, 0, 0.07);
    // Pale cover from the steering head down over the step, as on the classic step-throughs
    b.profile([[-0.375, 0.95], [-0.2, 0.635, -0.06, 0.535], [0.045, 0.52], [0.06, 0.36], [-0.08, 0.345], [-0.25, 0.41, -0.35, 0.68], [-0.435, 0.9]], 0.172, pale, 0, 0.035);
    [-1, 1].forEach((s) => { b.cyl(0.036, 0.036, 0.008, black, s * 0.088, 0.63, -0.235, 'x', 22); b.cyl(0.027, 0.027, 0.01, chrome, s * 0.088, 0.63, -0.235, 'x', 22); b.cyl(0.034, 0.034, 0.008, paint(0xb9bab0), s * 0.088, 0.465, -0.2, 'x', 22); });
    [-1, 1].forEach((s) => { // tool boxes with the badge
      b.box(0.075, 0.25, 0.36, red, s * 0.115, 0.55, 0.23, 0, 0, 0, 0.036);
      b.art('side', 0.3, 0.17, s * 0.1545, 0.555, 0.23, s * Math.PI / 2);
      b.cyl(0.012, 0.012, 0.012, chrome, s * 0.156, 0.45, 0.23, 'x', 10);
    });

    // Rear mudguard, lamp, number plate
    b.arch(0.355, 0.15, -0.5, Math.PI * 0.86, 0, R, AXR, red, 0.012);
    const valance = (q, r0, deep, a0, a1, half, y, z) => [-1, 1].forEach((s) => q.sheet((u, v) => {
      const a = a0 + (a1 - a0) * u, r = r0 - v * deep * Math.pow(Math.max(0, Math.sin((0.06 + u * 0.9) * Math.PI)), 0.5);
      return [s * (half + 0.004 * (1 - v)), y + Math.sin(a) * r, z + Math.cos(a) * r];
    }, 22, 2, red));
    valance(b, 0.355, 0.085, -0.5, Math.PI * 0.86, 0.075, R, AXR);
    b.tube([[-0.075, 0.13, 0.96], [-0.076, 0.3, 0.978], [-0.076, 0.48, 0.93]], 0.006, chrome); b.tube([[0.075, 0.13, 0.96], [0.076, 0.3, 0.978], [0.076, 0.48, 0.93]], 0.006, chrome);
    b.box(0.19, 0.145, 0.012, paint(0xf6f6f2), 0, 0.42, 1.0, -0.12); b.art('plate', 0.185, 0.14, 0, 0.42, 1.008, 0, -0.12);
    b.box(0.13, 0.075, 0.12, black, 0, 0.6, 0.9, 0, 0, 0, 0.02); b.box(0.125, 0.09, 0.05, chrome, 0, 0.585, 0.955, 0, 0, 0, 0.02);
    [-1, 1].forEach((s) => { b.rod([s * 0.05, 0.6, 0.93], [s * 0.17, 0.6, 0.94], 0.009, chrome); b.ball(0.036, amber, s * 0.18, 0.6, 0.945, 1, 1, 1.15); });

    // Saddle, chrome rail, rack and tiffin carrier
    const cushion = (z0, z1, wide, high, y) => b.sheet((u, v) => {
      const a = u * Math.PI, end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 7)), 0.5);
      return [Math.cos(a) * wide * (0.82 + 0.18 * v) * (0.86 + 0.14 * end), y + Math.pow(Math.sin(a), 0.42) * high * (0.35 + 0.65 * end), z0 + (z1 - z0) * v];
    }, 20, 18, 'seat');
    b.box(0.245, 0.075, 0.74, pale, 0, 0.822, 0.34, 0, 0, 0, 0.03); cushion(-0.04, 0.73, 0.142, 0.105, 0.845);
    b.sheet((u, v) => { const a = u * Math.PI; return [Math.cos(a) * 0.1435 * 0.975, 0.848 + Math.pow(Math.sin(a), 0.42) * 0.1065, 0.375 + (v - 0.5) * 0.045]; }, 20, 1, black); // strap
    b.tube([[-0.13, 0.82, 0.55], [-0.142, 0.84, 0.7], [-0.1, 0.855, 0.8], [0.1, 0.855, 0.8], [0.142, 0.84, 0.7], [0.13, 0.82, 0.55]], 0.0095, chrome);

    // Leg shield: one curved cream sheet, art on the front, plain behind the knees
    const shield = (off) => (u, v) => {
      const k = u * 2 - 1, y = 0.98 - v * 0.64, wide = 0.1 + 0.155 * Math.sin(Math.min(1, v * 1.5) * Math.PI / 2) - 0.05 * Math.max(0, v - 0.75) * 4;
      return [k * wide, y - k * k * 0.035 * (1 - v), -0.435 + v * 0.17 + k * k * (0.09 + 0.05 * v) + Math.max(0, v - 0.8) * 0.5 + off];
    };
    b.sheet((u, v) => shield(0)(1 - u, 1 - v), 16, 18, 'shield'); b.sheet(shield(0.012), 16, 18, pale);
    [0, 1].forEach((u) => b.tube(Array.from({ length: 9 }, (_, i) => shield(0.006)(u, i / 8)), 0.008, chrome));

    // Horizontal single, cases and exhaust
    b.cyl(0.115, 0.115, 0.2, alloy, 0, 0.3, 0.14, 'x', 28); b.cyl(0.092, 0.092, 0.235, chrome, 0, 0.3, 0.14, 'x', 28); b.cyl(0.03, 0.03, 0.25, dark, 0, 0.3, 0.14, 'x', 12);
    b.box(0.17, 0.15, 0.24, alloy, 0, 0.31, 0.04, 0, 0, 0, 0.04);
    for (let i = 0; i < 7; i++) b.box(0.16, 0.13, 0.011, dark, 0, 0.32, -0.08 - i * 0.024);
    b.box(0.13, 0.11, 0.06, alloy, 0, 0.32, -0.265, 0, 0, 0, 0.02); b.rod([0.065, 0.34, -0.27], [0.12, 0.43, -0.2], 0.007, black);
    b.box(0.06, 0.07, 0.07, dark, 0, 0.43, -0.1, 0, 0, 0, 0.015);
    b.tube([[0.03, 0.27, -0.26], [0.1, 0.2, -0.2], [0.145, 0.175, 0], [0.155, 0.19, 0.24]], 0.02, chrome);
    b.rod([0.155, 0.19, 0.22], [0.165, 0.265, 0.9], 0.038, chrome, 0.047); b.cyl(0.047, 0.026, 0.05, chrome, 0.167, 0.27, 0.925, 'z', 14); b.cyl(0.021, 0.021, 0.03, black, 0.168, 0.272, 0.95, 'z', 12);
    b.box(0.012, 0.055, 0.34, chrome, 0.208, 0.235, 0.56, 0.11); for (let i = 0; i < 5; i++) b.box(0.014, 0.022, 0.035, dark, 0.209, 0.215 - 0.0 + i * 0.0065, 0.45 + i * 0.055, 0.11);

    // Swing arm, chain case, coil shocks, pegs, stand
    b.profile([[0.16, 0.34], [0.64, 0.375], [0.7, 0.36, 0.7, 0.3], [0.7, 0.245, 0.64, 0.235], [0.16, 0.255], [0.1, 0.27, 0.1, 0.3], [0.1, 0.33, 0.16, 0.34]], 0.045, red, -0.1, 0.014);
    b.rod([0.095, 0.31, 0.2], [0.095, 0.3, AXR + 0.04], 0.018, red); b.cyl(0.02, 0.02, 0.27, chrome, 0, R, AXR, 'x', 10);
    [-1, 1].forEach((s) => {
      const lo = new THREE.Vector3(s * 0.125, 0.33, 0.6), hi = new THREE.Vector3(s * 0.125, 0.7, 0.5), p = new THREE.Vector3();
      b.rod(lo, hi, 0.013, chrome); b.rod(p.copy(lo).lerp(hi, 0.55), hi, 0.032, red);
      for (let i = 0; i < 8; i++) { const t = b.mesh(new THREE.TorusGeometry(0.027, 0.0055, 5, 14), chrome); t.position.copy(lo).lerp(hi, 0.1 + i * 0.056); t.rotation.x = Math.PI / 2 - 0.26; }
      b.rod([s * 0.06, 0.24, 0.0], [s * 0.25, 0.235, 0.0], 0.012, dark); b.limb([s * 0.17, 0.24, 0], [s * 0.25, 0.24, 0], 0.02, black);
    });
    b.tube([[-0.13, 0.24, 0.06], [-0.17, 0.26, -0.04], [-0.17, 0.25, -0.13]], 0.009, chrome); b.tube([[-0.06, 0.22, 0.22], [-0.13, 0.13, 0.3], [-0.14, 0.12, 0.5]], 0.013, black);

    // Wheels
    this.addWheel(b, R, 0.078, 'cycle', 0, R, AXR, { hub: 0x9da3a6 });
    const front = this.addWheel(b, R, 0.07, 'cycle', 0, R, AXF, { steer: true, hub: 0x9da3a6 }), f = b.in(front);
    this.wheels.forEach((w, i) => { const h = b.in(w); h.cyl(0.068, 0.068, 0.085, alloy, 0, 0, 0, 'x', 24); h.cyl(0.05, 0.05, 0.1, chrome, 0, 0, 0, 'x', 18); if (!i) for (let k = 0; k < 12; k++) { const a = k * 0.5236; h.box(0.018, 0.012, 0.012, dark, -0.055, Math.sin(a) * 0.082, Math.cos(a) * 0.082, -a); } });

    // Leading-link fork, front mudguard
    [-1, 1].forEach((s) => {
      f.profile([[-0.01, -0.07], [0.05, -0.08], [0.115, 0.06], [0.265, 0.56], [0.2, 0.58], [0.05, 0.1], [-0.02, -0.01]], 0.04, red, s * 0.083, 0.014);
      f.rod([s * 0.095, -0.045, 0.045], [s * 0.095, 0.0, -0.005], 0.02, chrome); f.cyl(0.024, 0.024, 0.02, chrome, s * 0.112, 0, 0, 'x', 6);
    });
    f.arch(0.35, 0.14, -0.2, Math.PI * 0.84, 0, 0, 0, red, 0.012); valance(f, 0.35, 0.095, -0.2, Math.PI * 0.84, 0.07, 0, 0);
    f.box(0.012, 0.05, 0.11, chrome, 0, 0.36, -0.1, 0.32, 0, 0, 0.005);

    // Neck, headlamp shell, bars. Drawn on the body: the bike steers by leaning
    b.rod([0, 0.84, -0.42], [0, 1.06, -0.36], 0.05, red, 0.045);
    b.ball(0.105, red, 0, 1.12, -0.38, 1.08, 0.95, 1.15); b.cyl(0.09, 0.098, 0.035, chrome, 0, 1.12, -0.488, 'z', 28);
    b.cyl(0.04, 0.045, 0.012, chrome, 0, 1.217, -0.35, 'y', 20); b.cyl(0.034, 0.034, 0.014, paint(0xf7f3e6), 0, 1.219, -0.35, 'y', 20); b.box(0.004, 0.004, 0.028, red, 0.006, 1.229, -0.352, 0, 0.5);
    [-1, 1].forEach((s) => {
      b.tube([[s * 0.07, 1.14, -0.36], [s * 0.16, 1.165, -0.34], [s * 0.25, 1.15, -0.28], [s * 0.36, 1.13, -0.2]], 0.014, chrome);
      b.limb([s * 0.29, 1.143, -0.25], [s * 0.37, 1.128, -0.193], 0.021, black); b.rod([s * 0.23, 1.15, -0.315], [s * 0.37, 1.125, -0.262], 0.006, chrome);
      b.tube([[s * 0.2, 1.165, -0.315], [s * 0.25, 1.27, -0.33], [s * 0.3, 1.33, -0.32]], 0.006, chrome);
      b.cyl(0.058, 0.05, 0.022, chrome, s * 0.32, 1.355, -0.318, 'z', 24); b.cyl(0.05, 0.05, 0.004, paint(0x8fb7d6, 'chrome'), s * 0.32, 1.355, -0.304, 'z', 24);
      b.rod([s * 0.09, 1.1, -0.4], [s * 0.18, 1.09, -0.41], 0.008, chrome); b.ball(0.034, amber, s * 0.19, 1.09, -0.415);
      b.tube([[s * 0.2, 1.15, -0.32], [s * 0.13, 1.05, -0.42], [s * 0.05, 0.92, -0.4]], 0.005, black);
    });
    b.box(0.17, 0.05, 0.1, red, 0, 1.165, -0.345, 0, 0, 0, 0.022); // handlebar cover

    this.rider(b);

    this.addLamps([new THREE.SphereGeometry(0.084, 20, 12).scale(1, 1, 0.35).translate(0, 1.12, -0.5)], [new THREE.BoxGeometry(0.1, 0.062, 0.03).translate(0, 0.588, 0.978)]);
    this.addFlames([[0.168, 0.272, 0.965]], 0.055, 0.62);
  }

  rider(b) {
    const skin = paint(0xa87048, 'matte'), shorts = paint(0x2f4a63, 'cloth'), tee = paint(0xf3f0e6, 'cloth'), trim = paint(0x1d3557, 'cloth');
    const shoe = paint(0xf4f4f0, 'matte'), sole = paint(0xd9d9d2, 'matte'), black = paint(0x141416, 'gloss'), hair = paint(0x17110e, 'matte');
    const g = new THREE.Group(); this.riderGroup = g; b.g.add(g); this.dynamic.push(g);
    const p = b.in(g), Y = 0.93, Z = 0.24, LEAN = 0.12, sy = Y + 0.5, sz = Z - LEAN * 1.05;

    // T-shirt: one loose tube from hem to shoulders, print on the back
    const lathe = [[0.0, 0.166, 0.128], [0.1, 0.163, 0.122], [0.24, 0.172, 0.122], [0.38, 0.19, 0.12], [0.46, 0.186, 0.102], [0.5, 0.13, 0.082], [0.535, 0.066, 0.064]];
    const ring = (v) => { const k = v * (lathe.length - 1), i = Math.min(lathe.length - 2, Math.floor(k)), f = k - i, s = f * f * (3 - 2 * f); return lathe[i].map((q, j) => q + (lathe[i + 1][j] - q) * s); };
    const cloth = (a, v, off) => { const [y, rx, rz] = ring(v), fold = 1 + Math.sin(a * 7 + v * 5) * 0.012 * (1 - v); return [Math.sin(a) * (rx * fold + off), Y + 0.03 + y, Z - LEAN * (y / 0.5) + Math.cos(a) * (rz * fold + off)]; };
    p.sheet((u, v) => cloth(u * Math.PI * 2, v, 0), 32, 22, tee);
    p.sheet((u, v) => cloth((u - 0.5) * 2.05, 0.12 + v * 0.52, 0.0035), 18, 14, 'tee');
    p.mesh(new THREE.TorusGeometry(0.063, 0.009, 6, 20), trim, 0, sy + 0.066, sz, Math.PI / 2 - 0.12);

    // Arms to the grips: short sleeves, bare forearms
    [-1, 1].forEach((s) => {
      const S = [s * 0.172, sy - 0.02, sz + 0.004], E = [s * 0.298, Y + 0.31, Z - 0.2], H = [s * 0.335, Y + 0.232, -0.222], M = S.map((q, i) => q + (E[i] - q) * 0.62);
      p.limb(S, M, 0.056, tee); p.rod(S.map((q, i) => q + (E[i] - q) * 0.72), S.map((q, i) => q + (E[i] - q) * 0.82), 0.061, trim, 0.06);
      p.limb(M, E, 0.038, skin); p.limb(E, H, 0.033, skin); p.ball(0.043, skin, H[0], H[1], H[2], 1.1, 0.85, 1.05);
      if (s < 0) p.cyl(0.036, 0.036, 0.02, black, E[0] + (H[0] - E[0]) * 0.8, E[1] + (H[1] - E[1]) * 0.8, E[2] + (H[2] - E[2]) * 0.8, 'z', 14); // watch
    });

    // Half pants, bare shins, ankle socks and sneakers on the pegs
    p.limb([-0.075, Y + 0.045, Z], [0.075, Y + 0.045, Z], 0.118, shorts);
    [-1, 1].forEach((s) => {
      const hip = [s * 0.085, Y + 0.035, Z - 0.02], knee = [s * 0.18, 0.86, -0.1], hem = hip.map((q, i) => q + (knee[i] - q) * 0.78), ankle = [s * 0.19, 0.36, 0.03];
      p.limb(hip, hem, 0.08, shorts); p.rod(hip.map((q, i) => q + (knee[i] - q) * 0.62), hip.map((q, i) => q + (knee[i] - q) * 0.92), 0.083, shorts, 0.09);
      p.limb(hem, knee, 0.053, skin); p.limb(knee, ankle, 0.043, skin); p.ball(0.047, skin, s * 0.188, 0.64, 0.0, 1, 2.0, 1);
      p.limb([s * 0.19, 0.4, 0.02], [s * 0.19, 0.345, 0.032], 0.0475, paint(0xf4f4f0, 'cloth'));
      p.box(0.086, 0.07, 0.225, shoe, s * 0.19, 0.298, -0.02, 0, 0, 0, 0.034); p.box(0.092, 0.022, 0.238, sole, s * 0.19, 0.262, -0.02, 0, 0, 0, 0.01);
      p.box(0.09, 0.024, 0.08, paint(RED, 'cloth'), s * 0.19, 0.318, 0.0, 0, 0, 0, 0.01);
    });
    p.cyl(0.046, 0.052, 0.12, skin, 0, sy + 0.095, sz, 'y', 16);

    // Head: face, wind-swept hair, black-framed glasses
    this.head = new THREE.Group(); this.head.position.set(0, sy + 0.235, sz - 0.012); g.add(this.head); this.dynamic.push(this.head);
    const h = p.in(this.head), white = paint(0xf4f1ea, 'matte'), iris = paint(0x24140c, 'gloss');
    h.mesh(new THREE.SphereGeometry(0.105, 28, 20), skin).scale.set(0.9, 1.1, 1.0); h.ball(0.074, skin, 0, -0.058, -0.03, 0.92, 0.95, 0.92);
    [-1, 1].forEach((s) => {
      h.ball(0.0175, white, s * 0.036, 0.002, -0.09, 1.2, 0.72, 0.5); h.ball(0.0095, iris, s * 0.036, 0.002, -0.0975, 1, 1, 0.5);
      h.box(0.038, 0.008, 0.01, hair, s * 0.037, 0.034, -0.097, 0, 0, -s * 0.1); h.ball(0.024, skin, s * 0.094, -0.004, 0.004, 0.42, 1.05, 0.75);
      const frame = h.mesh(new THREE.TorusGeometry(0.0285, 0.0046, 8, 26), black, s * 0.037, 0.001, -0.1115); frame.scale.set(1.12, 0.9, 1);
      h.rod([s * 0.068, 0.008, -0.108], [s * 0.096, 0.012, 0.004], 0.0038, black);
    });
    h.rod([-0.008, 0.006, -0.1135], [0.008, 0.006, -0.1135], 0.0042, black);
    h.ball(0.0135, skin, 0, -0.018, -0.108, 0.85, 1.25, 1); h.box(0.042, 0.009, 0.01, paint(0x8c4a3a, 'matte'), 0, -0.056, -0.0965, 0, 0, 0, 0.004);
    h.mesh(new THREE.SphereGeometry(0.114, 28, 16, 0, 6.2832, 0, 1.62), hair, 0, 0.012, 0.01, 0.5).scale.set(0.92, 1.1, 1.0);
    h.ball(0.088, hair, 0, -0.03, 0.035, 1.02, 0.85, 0.85);
    this.hair = new THREE.Group(); this.hair.position.set(0, 0.06, 0); this.head.add(this.hair); this.dynamic.push(this.hair);
    const q = h.in(this.hair);
    for (let i = 0; i < 46; i++) { // overlapping locks swept back from the fringe
      const a = i * 2.399, r = Math.sqrt((i + 0.5) / 46), x = Math.cos(a) * r * 0.088, z = Math.sin(a) * r * 0.092, y = 0.062 * Math.sqrt(Math.max(0, 1.05 - r * r));
      const lock = q.mesh(new THREE.ConeGeometry(0.021, 0.082, 7), hair, x, y, z + 0.012, 1.18 + r * 0.25 * Math.sign(z), 0, -x * 5.5); lock.scale.set(1.25, 1, 0.6);
    }
  }

  animate(speed, boosting) {
    const t = this.clock, f = Math.min(1, speed / 90);
    // Two wheels: the whole bike banks, wheels included
    this.sprung.rotation.z = 0;
    this.bodyGroup.rotation.z = this.roll + Math.sin(t * 2.1) * 0.006 * f;
    this.steered.forEach((s) => { s.rotation.y = Math.max(-0.1, Math.min(0.1, s.rotation.y)); });
    this.head.rotation.set(-0.06 - (boosting ? 0.1 : 0), -this.roll * 0.5, -this.roll * 0.55);
    this.riderGroup.position.y = Math.sin(t * 9.4) * 0.004 * f;
    this.hair.rotation.x = 0.05 * f + Math.sin(t * 13) * 0.035 * f; this.hair.rotation.z = Math.sin(t * 9.3) * 0.03 * f;
  }
}
