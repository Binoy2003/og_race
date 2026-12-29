// ==========================================
// OG_RACE - "BAUL 80" VINTAGE STEP-THROUGH
// An original Bangladeshi town bike: bottle-green pressed-steel body, cream
// leg shield with lotus art, saddle, tiffin carrier on the rack, and a young
// rider in an open-face helmet with a red gamcha flying behind him.
// The whole machine leans into lanes and corners.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, DeshiVehicle, paint } from './kit.js';
import { BN, dots, flower, leaf, lettering, lotus, scallops } from './folkArt.js';

const GREEN = 0x0b5a40, CREAM = 0xf3e8cd, RED = 0xc8202f;
let atlas = null;

function bikeAtlas() {
  if (atlas) return atlas;
  atlas = new Atlas(1024, {
    shield: [0, 0, 512, 512, (g, w, h) => {
      g.fillStyle = '#f3e8cd'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#0b5a40'; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32);
      g.strokeStyle = '#c8202f'; g.lineWidth = 5; g.strokeRect(32, 32, w - 64, h - 64);
      lotus(g, w / 2, h * 0.62, 104, '#c8202f', '#ffd9a8');
      [[-1, 2.7], [1, 0.44]].forEach(([s, a]) => { leaf(g, w / 2 + s * 66, h * 0.62, 84, a, '#0b5a40'); leaf(g, w / 2 + s * 50, h * 0.68, 70, a + s * 0.5, '#2f8f5b'); });
      [[90, 100], [422, 100], [90, 420], [422, 420]].forEach(([x, y]) => flower(g, x, y, 34, '#e08a1e', '#c8202f', 8, '#fff'));
      dots(g, 60, h - 62, w - 120, 28, 6, ['#0b5a40', '#e08a1e']);
    }],
    side: [512, 0, 512, 256, (g, w, h) => {
      g.fillStyle = '#0b5a40'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e9c46a'; g.lineWidth = 7; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 34); g.stroke();
      lettering(g, 'বাউল', w * 0.47, h * 0.44, 128, { fill: '#f3e8cd', edge: '#c8202f', shade: '#063324', maxW: 300 });
      lettering(g, '৮০', w * 0.8, h * 0.74, 56, { fill: '#e9c46a', edge: '#063324' });
      flower(g, 74, h * 0.74, 38, '#c8202f', '#e9c46a'); leaf(g, 104, h * 0.76, 70, -0.1, '#6bbf59');
    }],
    seat: [512, 256, 256, 256, (g, w, h) => {
      g.fillStyle = '#6b3d22'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { const l = g.createLinearGradient(x, 0, x + 32, 0); l.addColorStop(0, 'rgba(0,0,0,.42)'); l.addColorStop(0.5, 'rgba(255,220,170,.16)'); l.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = l; g.fillRect(x, 0, 32, h); }
    }],
    plate: [768, 256, 256, 192, (g, w, h) => {
      g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 50px ${BN}`; g.fillText('টাঙ্গাইল-হ', w / 2, 62, w - 34); g.font = `700 64px ${BN}`; g.fillText('১১-২০২৬', w / 2, 132, w - 34);
    }],
    gamcha: [0, 512, 256, 256, (g, w, h) => {
      g.fillStyle = '#c8202f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,240,215,.42)'; g.fillRect(i * 32, 0, 9, h); g.fillRect(0, i * 32, w, 9); g.fillStyle = 'rgba(20,60,45,.6)'; g.fillRect(i * 32 + 18, 0, 5, h); g.fillRect(0, i * 32 + 18, w, 5); }
      g.fillStyle = '#f3e8cd'; g.fillRect(0, h - 18, w, 6);
    }],
    band: [256, 512, 512, 64, (g, w, h) => { g.fillStyle = '#f3e8cd'; g.fillRect(0, 0, w, h); scallops(g, 0, 0, w, 32, 24, ['#c8202f', '#0b5a40', '#e08a1e']); dots(g, 0, h - 14, w, 32, 8, ['#0b5a40', '#c8202f']); }]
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
    const green = paint(GREEN), cream = paint(CREAM), red = paint(RED), chrome = paint(0xdfe3e5, 'chrome'), alloy = paint(0x9da3a6, 'steel');
    const black = paint(0x17181a, 'matte'), dark = paint(0x2c2f31, 'steel'), amber = paint(0xff8a1c), brass = paint(0xd9a441, 'chrome');

    // Pressed-steel body: neck, low step, seat base and swept tail
    b.profile([[-0.36, 0.98], [-0.2, 0.62, -0.06, 0.52], [0.06, 0.5, 0.1, 0.66], [0.12, 0.76, 0.2, 0.78], [0.62, 0.79], [0.86, 0.74, 0.92, 0.6], [0.78, 0.6], [0.6, 0.62, 0.42, 0.5],
      [0.34, 0.36, 0.2, 0.34], [-0.08, 0.36], [-0.24, 0.42, -0.34, 0.68], [-0.43, 0.92]], 0.15, green, 0, 0.035);
    b.box(0.2, 0.2, 0.5, green, 0, 0.71, 0.46, 0.02, 0, 0, 0.07);
    [-1, 1].forEach((s) => { // tool boxes with the badge
      b.box(0.075, 0.25, 0.36, green, s * 0.115, 0.55, 0.23, 0, 0, 0, 0.036);
      b.art('side', 0.3, 0.17, s * 0.1545, 0.555, 0.23, s * Math.PI / 2);
      b.cyl(0.012, 0.012, 0.012, chrome, s * 0.156, 0.45, 0.23, 'x', 10);
    });

    // Rear mudguard, lamp, number plate
    b.arch(0.355, 0.15, -0.5, Math.PI * 0.86, 0, R, AXR, green, 0.012);
    b.tube([[-0.075, 0.13, 0.96], [-0.076, 0.3, 0.978], [-0.076, 0.48, 0.93]], 0.006, chrome); b.tube([[0.075, 0.13, 0.96], [0.076, 0.3, 0.978], [0.076, 0.48, 0.93]], 0.006, chrome);
    b.box(0.19, 0.145, 0.012, paint(0xf6f6f2), 0, 0.42, 1.0, -0.12); b.art('plate', 0.185, 0.14, 0, 0.42, 1.008, 0, -0.12);
    b.box(0.12, 0.085, 0.06, chrome, 0, 0.585, 0.95, 0, 0, 0, 0.02);
    [-1, 1].forEach((s) => { b.rod([s * 0.05, 0.6, 0.93], [s * 0.17, 0.6, 0.94], 0.009, chrome); b.ball(0.036, amber, s * 0.18, 0.6, 0.945, 1, 1, 1.15); });

    // Saddle, chrome rail, rack and tiffin carrier
    const cushion = (z0, z1, wide, high, y) => b.sheet((u, v) => {
      const a = u * Math.PI, end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 7)), 0.5);
      return [Math.cos(a) * wide * (0.82 + 0.18 * v) * (0.86 + 0.14 * end), y + Math.pow(Math.sin(a), 0.42) * high * (0.35 + 0.65 * end), z0 + (z1 - z0) * v];
    }, 20, 18, 'seat');
    b.box(0.25, 0.05, 0.5, cream, 0, 0.815, 0.27, 0, 0, 0, 0.022); cushion(0.01, 0.55, 0.142, 0.1, 0.835);
    [0.57, 0.68, 0.79, 0.9].forEach((z) => b.rod([-0.13, 0.86, z], [0.13, 0.86, z], 0.008, chrome));
    b.tube([[-0.13, 0.84, 0.5], [-0.135, 0.86, 0.62], [-0.135, 0.86, 0.88], [-0.09, 0.86, 0.95], [0.09, 0.86, 0.95], [0.135, 0.86, 0.88], [0.135, 0.86, 0.62], [0.13, 0.84, 0.5]], 0.011, chrome);
    [-0.12, 0.12].forEach((x) => b.rod([x, 0.86, 0.84], [x * 0.7, 0.72, 0.72], 0.009, chrome));
    [0, 1, 2].forEach((i) => { b.cyl(0.092, 0.092, 0.068, paint(0xcfd4d6, 'chrome'), 0, 0.902 + i * 0.073, 0.76, 'y', 26); b.cyl(0.096, 0.096, 0.007, brass, 0, 0.938 + i * 0.073, 0.76, 'y', 26); });
    b.ball(0.09, paint(0xcfd4d6, 'chrome'), 0, 1.085, 0.76, 1, 0.34, 1); b.ball(0.016, brass, 0, 1.12, 0.76);
    [-0.102, 0.102].forEach((x) => b.box(0.008, 0.25, 0.028, brass, x, 0.985, 0.76));
    b.tube([[-0.102, 1.1, 0.76], [-0.05, 1.165, 0.76], [0.05, 1.165, 0.76], [0.102, 1.1, 0.76]], 0.008, brass);
    b.rod([-0.13, 0.875, 0.68], [0.13, 0.875, 0.84], 0.007, red); b.rod([0.13, 0.875, 0.68], [-0.13, 0.875, 0.84], 0.007, red);

    // Leg shield: one curved cream sheet, art on the front, plain behind the knees
    const shield = (off) => (u, v) => {
      const k = u * 2 - 1, y = 0.98 - v * 0.64, wide = 0.1 + 0.155 * Math.sin(Math.min(1, v * 1.5) * Math.PI / 2) - 0.05 * Math.max(0, v - 0.75) * 4;
      return [k * wide, y - k * k * 0.035 * (1 - v), -0.435 + v * 0.17 + k * k * (0.09 + 0.05 * v) + Math.max(0, v - 0.8) * 0.5 + off];
    };
    b.sheet((u, v) => shield(0)(1 - u, 1 - v), 16, 18, 'shield'); b.sheet(shield(0.012), 16, 18, cream);
    [0, 1].forEach((u) => b.tube(Array.from({ length: 9 }, (_, i) => shield(0.006)(u, i / 8)), 0.008, chrome));
    b.sheet((u, v) => { const [x, y, z] = shield(-0.004)(0.12 + 0.76 * (1 - u), 0.1 + 0.075 * (1 - v)); return [x, y, z]; }, 10, 1, 'band');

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
    b.profile([[0.16, 0.34], [0.64, 0.375], [0.7, 0.36, 0.7, 0.3], [0.7, 0.245, 0.64, 0.235], [0.16, 0.255], [0.1, 0.27, 0.1, 0.3], [0.1, 0.33, 0.16, 0.34]], 0.045, green, -0.1, 0.014);
    b.rod([0.095, 0.31, 0.2], [0.095, 0.3, AXR + 0.04], 0.018, green); b.cyl(0.02, 0.02, 0.27, chrome, 0, R, AXR, 'x', 10);
    [-1, 1].forEach((s) => {
      const lo = new THREE.Vector3(s * 0.125, 0.33, 0.6), hi = new THREE.Vector3(s * 0.125, 0.7, 0.5), p = new THREE.Vector3();
      b.rod(lo, hi, 0.013, chrome); b.rod(p.copy(lo).lerp(hi, 0.55), hi, 0.032, green);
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
      f.profile([[-0.01, -0.07], [0.05, -0.08], [0.115, 0.06], [0.265, 0.56], [0.2, 0.58], [0.05, 0.1], [-0.02, -0.01]], 0.04, green, s * 0.083, 0.014);
      f.rod([s * 0.095, -0.045, 0.045], [s * 0.095, 0.0, -0.005], 0.02, chrome); f.cyl(0.024, 0.024, 0.02, chrome, s * 0.112, 0, 0, 'x', 6);
    });
    f.arch(0.35, 0.14, -0.25, Math.PI * 0.8, 0, 0, 0, green, 0.012); f.arch(0.354, 0.022, -0.2, Math.PI * 0.78, 0, 0, 0, cream);
    f.box(0.012, 0.05, 0.11, chrome, 0, 0.36, -0.1, 0.32, 0, 0, 0.005);

    // Neck, headlamp shell, bars. Drawn on the body: the bike steers by leaning
    b.rod([0, 0.84, -0.42], [0, 1.06, -0.36], 0.05, green, 0.045);
    b.ball(0.105, green, 0, 1.12, -0.38, 1.08, 0.95, 1.15); b.cyl(0.09, 0.098, 0.035, chrome, 0, 1.12, -0.488, 'z', 28);
    b.cyl(0.04, 0.045, 0.012, chrome, 0, 1.217, -0.35, 'y', 20); b.cyl(0.034, 0.034, 0.014, paint(0xf7f3e6), 0, 1.219, -0.35, 'y', 20); b.box(0.004, 0.004, 0.028, red, 0.006, 1.229, -0.352, 0, 0.5);
    [-1, 1].forEach((s) => {
      b.tube([[s * 0.07, 1.14, -0.36], [s * 0.16, 1.165, -0.34], [s * 0.25, 1.15, -0.28], [s * 0.36, 1.13, -0.2]], 0.014, chrome);
      b.limb([s * 0.29, 1.143, -0.25], [s * 0.37, 1.128, -0.193], 0.021, black); b.rod([s * 0.23, 1.15, -0.315], [s * 0.37, 1.125, -0.262], 0.006, chrome);
      b.tube([[s * 0.2, 1.165, -0.315], [s * 0.25, 1.27, -0.33], [s * 0.3, 1.33, -0.32]], 0.006, chrome);
      b.cyl(0.058, 0.05, 0.022, chrome, s * 0.32, 1.355, -0.318, 'z', 24); b.cyl(0.05, 0.05, 0.004, paint(0x8fb7d6, 'chrome'), s * 0.32, 1.355, -0.304, 'z', 24);
      b.rod([s * 0.09, 1.1, -0.4], [s * 0.18, 1.09, -0.41], 0.008, chrome); b.ball(0.034, amber, s * 0.19, 1.09, -0.415);
      b.tube([[s * 0.2, 1.15, -0.32], [s * 0.13, 1.05, -0.42], [s * 0.05, 0.92, -0.4]], 0.005, black);
    });
    b.mesh(new THREE.TorusGeometry(0.03, 0.012, 6, 14), brass, 0.07, 0.99, -0.47); // horn

    this.rider(b);

    this.addLamps([new THREE.SphereGeometry(0.084, 20, 12).scale(1, 1, 0.35).translate(0, 1.12, -0.5)], [new THREE.BoxGeometry(0.1, 0.062, 0.03).translate(0, 0.588, 0.978)]);
    this.addFlames([[0.168, 0.272, 0.965]], 0.055, 0.62);
  }

  rider(b) {
    const skin = paint(0xa56d45, 'matte'), denim = paint(0xd9cfb8, 'cloth'), shoe = paint(0xf2f0ea, 'matte'), sole = paint(0x8a3a22, 'matte');
    const g = new THREE.Group(); this.riderGroup = g; b.g.add(g); this.dynamic.push(g);
    const p = b.in(g), Y = 0.9, Z = 0.26, LEAN = 0.13;
    p.person(0, Y, Z, { legs: false, sit: true, top: 0x24508f, skin: 0xa56d45, lean: LEAN, hands: [[-0.335, 0.262, -0.482], [0.335, 0.262, -0.482]] });
    p.limb([-0.07, Y + 0.05, Z], [0.07, Y + 0.05, Z], 0.128, denim);
    [-1, 1].forEach((s) => {
      const hip = [s * 0.09, Y + 0.03, Z - 0.02], knee = [s * 0.185, 0.83, -0.12], hem = [s * 0.19, 0.44, 0.0], ankle = [s * 0.19, 0.33, 0.035];
      p.limb(hip, knee, 0.083, denim); p.limb(knee, hem, 0.064, denim); p.rod([s * 0.19, 0.42, 0.004], [s * 0.189, 0.465, -0.01], 0.068, paint(0xc7bb9f, 'cloth'));
      p.limb(hem, ankle, 0.04, skin);
      p.box(0.088, 0.075, 0.23, shoe, s * 0.19, 0.3, -0.015, 0, 0, 0, 0.034); p.box(0.092, 0.022, 0.24, sole, s * 0.19, 0.262, -0.015, 0, 0, 0, 0.01);
      p.ball(0.05, shoe, s * 0.19, 0.335, 0.045, 0.85, 0.9, 1);
    });
    // Shirt details: collar, belt
    const sy = Y + 0.52, sz = Z - LEAN * 1.1;
    p.cyl(0.07, 0.085, 0.045, paint(0x1c4076, 'cloth'), 0, sy + 0.055, sz + 0.005, 'y', 16);
    p.ball(0.15, paint(0x24508f, 'cloth'), 0, sy - 0.035, sz + 0.012, 1.42, 0.62, 0.86); // shoulders
    p.cyl(0.176, 0.182, 0.09, paint(0x24508f, 'cloth'), 0, Y + 0.14, Z - 0.005, 'y', 24).scale.set(1, 1, 0.84); // shirt hem

    // Open-face helmet with stripe and goggles pushed up
    this.head = new THREE.Group(); this.head.position.set(0, sy + 0.24, sz); g.add(this.head); this.dynamic.push(this.head);
    const h = p.in(this.head), shell = paint(0xf0e3c4);
    const dome = h.mesh(new THREE.SphereGeometry(0.142, 28, 18, 0, 6.2832, 0, 1.78), shell, 0, 0.032, 0.012, 0.42); dome.scale.set(0.96, 1.08, 1.06);
    const rim = h.mesh(new THREE.TorusGeometry(0.139, 0.008, 6, 32), black(), 0, 0.005, 0.0, Math.PI / 2 + 0.42); rim.scale.set(0.96, 1.06, 1);
    [-0.024, 0.024].forEach((x) => { const s = h.mesh(new THREE.TorusGeometry(0.151, 0.0065, 5, 26, 2.7), paint(RED), x, 0.034, 0.013, 0, Math.PI / 2, 0); s.rotation.set(0, -Math.PI / 2, 0.02); });
    h.tube([[-0.138, 0.085, 0.02], [-0.1, 0.1, -0.1], [0, 0.105, -0.142], [0.1, 0.1, -0.1], [0.138, 0.085, 0.02]], 0.011, paint(0x5a3018, 'matte'));
    [-1, 1].forEach((s) => { h.cyl(0.036, 0.036, 0.022, brassy(), s * 0.043, 0.105, -0.146, 'z', 18); h.cyl(0.028, 0.028, 0.026, paint(0x27404a, 'chrome'), s * 0.043, 0.105, -0.147, 'z', 18); h.rod([s * 0.12, -0.04, -0.01], [s * 0.05, -0.125, -0.045], 0.007, paint(0x5a3018, 'matte')); });

    // Gamcha: knot at the neck, two tails that ripple in the wind
    p.mesh(new THREE.TorusGeometry(0.082, 0.03, 8, 20), paint(RED, 'cloth'), 0, sy + 0.075, sz + 0.008, Math.PI / 2 - 0.15); p.ball(0.036, paint(RED, 'cloth'), 0.02, sy + 0.06, sz + 0.095);
    this.tails = [];
    [[-0.035, 0.44], [0.055, 0.34]].forEach(([x, len], i) => {
      let parent = g; const at = new THREE.Vector3(x, sy + 0.06, sz + 0.1), n = 4;
      for (let k = 0; k < n; k++) {
        const j = new THREE.Group(); j.position.copy(at); parent.add(j); this.dynamic.push(j);
        p.in(j).sheet((u, v) => [(u - 0.5) * (0.085 + k * 0.012 + v * 0.012), 0, v * (len / n) * 1.02], 2, 2, 'gamcha');
        this.tails.push({ j, k, i }); parent = j; at.set(0, 0, len / n);
      }
    });
    function black() { return paint(0x17181a, 'matte'); }
    function brassy() { return paint(0xd9a441, 'chrome'); }
  }

  animate(speed, boosting) {
    const t = this.clock, f = Math.min(1, speed / 90);
    // Two wheels: the whole bike banks, wheels included
    this.sprung.rotation.z = 0;
    this.bodyGroup.rotation.z = this.roll + Math.sin(t * 2.1) * 0.006 * f;
    this.steered.forEach((s) => { s.rotation.y = Math.max(-0.1, Math.min(0.1, s.rotation.y)); });
    this.head.rotation.set(-0.06 - (boosting ? 0.1 : 0), -this.roll * 0.5, -this.roll * 0.55);
    this.riderGroup.position.y = Math.sin(t * 9.4) * 0.004 * f;
    this.tails.forEach(({ j, k, i }) => {
      const wave = Math.sin(t * (7 + f * 9) - k * 1.15 + i * 1.7);
      j.rotation.x = (k ? 0 : 1.25 - f * 1.3) + wave * (0.05 + 0.13 * f) * (0.6 + k * 0.3);
      j.rotation.y = Math.sin(t * (5 + f * 5) - k + i) * 0.12 * f;
    });
  }
}
