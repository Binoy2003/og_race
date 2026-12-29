// ==========================================
// OG_RACE - BANGLADESHI CYCLE RICKSHAW
// Painted red hood ("মায়ের দোয়া"), "বাংলাদেশ" band, sunrise back panel,
// green embroidered canopy sides, spoked wheels, a pedalling puller and a
// young couple on the seat.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, DeshiVehicle, paint } from './kit.js';
import { dots, flower, leaf, lettering, lotus, scallops, sprig, stripes, sunriseScene } from './folkArt.js';

const RED = '#ee2f3c', SILVER = '#cfd2d3';
let shared = {};

function rickshawAtlas(scale) {
  if (shared[scale]) return shared[scale];
  return (shared[scale] = new Atlas(1024, {
    hood: [0, 0, 512, 512, (g, w, h) => {
      g.fillStyle = RED; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8c1f1a'; g.lineWidth = 46; g.beginPath(); g.moveTo(4, h * 0.5); g.quadraticCurveTo(6, 6, w / 2, 6); g.quadraticCurveTo(w - 6, 6, w - 4, h * 0.5); g.stroke();
      [-1, 1].forEach((s) => {
        const X = (k) => w / 2 + s * k * w;
        g.save(); g.translate(X(0.235), 118); g.rotate(s * 0.34); lettering(g, s < 0 ? 'মায়ের' : 'দোয়া', 0, 0, 76, { fill: '#fff', edge: '#7a1210', shade: '#7a1210', maxW: 165 }); g.restore();
        [[0.12, 205, 23], [0.36, 222, 20]].forEach(([k, y, r]) => { flower(g, X(k), y, r * 1.45, '#fff', '#fff', 14, '#fff'); flower(g, X(k), y, r, '#ff9d2e', '#264a9a', 5, '#ffd98a'); });
        leaf(g, X(0.24), 226, 30, -1.1); leaf(g, X(0.24), 226, 30, -2);
        [0.14, 0.33].forEach((k) => { for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(k) + Math.cos(a) * 45, 306 + Math.sin(a) * 40); g.lineTo(X(k) + Math.cos(a) * 54, 306 + Math.sin(a) * 50); g.stroke(); } lotus(g, X(k), 316, 50, '#c2247e', '#ffc4e1'); });
        for (let i = 0; i < 5; i++) { leaf(g, X(0.06 + i * 0.018), 350 + i * 13, 30, s > 0 ? 2.7 : 0.45, '#5c8f1c'); leaf(g, X(0.42 - i * 0.012), 344 + i * 13, 30, s > 0 ? 0.4 : 2.75, '#5c8f1c'); }
        for (let i = 0; i < 17; i++) { const a = Math.PI * 1.02 + (i / 16) * Math.PI * 0.96; g.strokeStyle = '#ffd3dc'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0.24) + Math.cos(a) * 70, 440 + Math.sin(a) * 60); g.lineTo(X(0.24) + Math.cos(a) * 80, 440 + Math.sin(a) * 72); g.stroke(); }
        lotus(g, X(0.24), 456, 68, '#1f3f96', '#cfe0ff');
      });
      g.fillStyle = '#1d3f8c'; g.fillRect(w / 2 - 32, 14, 64, 128); g.save(); g.strokeStyle = '#ffd98a'; g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeRect(w / 2 - 26, 20, 52, 116); g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2 - 15, 142); g.lineTo(w / 2 + 15, 142); g.lineTo(w / 2 + 9, 470); g.lineTo(w / 2 - 9, 470); g.fill();
      g.fillStyle = '#ffd43b'; g.beginPath(); g.moveTo(w / 2, 420); g.quadraticCurveTo(w / 2 + 46, 478, w / 2, 510); g.quadraticCurveTo(w / 2 - 46, 478, w / 2, 420); g.fill();
      g.fillStyle = '#a3161c'; g.beginPath(); g.moveTo(w / 2, 434); g.quadraticCurveTo(w / 2 + 34, 478, w / 2, 502); g.quadraticCurveTo(w / 2 - 34, 478, w / 2, 434); g.fill();
      lettering(g, '১', w / 2, 480, 34, { fill: '#fff', edge: '#a3161c' });
    }],
    band: [512, 0, 512, 144, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e9e6e2'); gr.addColorStop(0.5, '#f7c9cf'); gr.addColorStop(1, '#dfe3e6');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); scallops(g, 0, 0, w, 64, 26, [SILVER]); dots(g, 0, 8, w, 14, 4, ['#8d9498', '#fff']);
      lettering(g, 'বাংলাদেশ', w / 2, 80, 88, { fill: '#e0232e', edge: '#fff', shade: '#c98a1b', maxW: 400 });
      g.save(); g.globalCompositeOperation = 'source-atop'; g.restore();
      g.fillStyle = '#157a3a'; g.fillRect(0, h - 22, w, 22); dots(g, 0, h - 11, w, 26, 7, ['#ffe14d', '#d6f05a']);
    }],
    scene: [512, 144, 512, 256, (g, w, h) => { sunriseScene(g, w, h); g.strokeStyle = SILVER; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); dots(g, 0, 6, w, 16, 3.5, ['#fff', '#8d9498']); dots(g, 0, h - 6, w, 16, 3.5, ['#fff', '#8d9498']); }],
    apron: [512, 400, 512, 64, (g, w, h) => { g.fillStyle = '#f2672a'; g.fillRect(0, 0, w, h); for (let x = 32; x < w; x += 56) lotus(g, x, 50, 32, '#ffd43b', '#fff'); dots(g, 0, 7, w, 18, 4, ['#fff', '#157a3a']); }],
    canopy: [0, 512, 512, 320, (g, w, h) => {
      g.fillStyle = '#1d8a45'; g.fillRect(0, 0, w, h);
      dots(g, 0, 14, w, 24, 8, ['#ffd43b', '#e0232e']);
      for (let i = 0; i < 90; i++) { const x = (i * 97) % w, y = 30 + ((i * 61) % (h - 90)); flower(g, x, y, 8, i % 3 ? '#ffd43b' : '#ff8fb8', '#e0232e', 5, '#fff'); }
      [100, 256, 412].forEach((x, i) => { g.fillStyle = '#c98a1b'; g.beginPath(); g.ellipse(x, 132, 62, 78, 0, 0, 7); g.fill(); g.fillStyle = '#fff3d6'; g.beginPath(); g.ellipse(x, 132, 50, 66, 0, 0, 7); g.fill(); dots(g, x - 60, 214, 120, 20, 5, ['#e0232e', '#fff']); sprig(g, x, 130, 30, i === 1 ? '#c2247e' : '#e0232e'); });
      g.fillStyle = '#ffd43b'; g.fillRect(0, h - 66, w, 14); stripes(g, 0, h - 52, w, 10, 14, ['#e0232e', '#fff', '#264a9a']); scallops(g, 0, h - 42, w, 32, 26, ['#e0232e', '#ffd43b', '#264a9a', '#ff8a3d']);
    }],
    trim: [512, 464, 512, 64, (g, w, h) => { for (let x = 0, i = 0; x < w; x += 64, i++) { g.fillStyle = i % 2 ? '#f4f1e8' : '#264a9a'; g.fillRect(x, 0, 64, h); if (i % 2) { g.strokeStyle = '#e0232e'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 8, 8); g.lineTo(x + 56, h - 8); g.moveTo(x + 56, 8); g.lineTo(x + 8, h - 8); g.stroke(); } else flower(g, x + 32, h / 2, 22, '#ffd43b', '#e0232e'); } }],
    guard: [512, 528, 512, 64, (g, w, h) => { g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, w, h); for (let x = 0, i = 0; x < w; x += 22, i++) { g.fillStyle = i < 12 ? '#e0344c' : '#f2c21a'; g.beginPath(); g.roundRect(x + 3, 5, 14, h - 10, 7); g.fill(); } }],
    ma: [512, 592, 128, 128, (g, w, h) => { g.fillStyle = SILVER; g.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.fillStyle = '#fff'; g.beginPath(); g.arc(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54, 5, 0, 7); g.fill(); } lettering(g, 'মা', 64, 66, 66, { fill: '#c81e2b', edge: '#fff' }); }],
    seat: [640, 592, 384, 128, (g, w, h) => { g.fillStyle = '#b5179e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; for (let x = -h; x < w + h; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } [64, 192, 320].forEach((x) => flower(g, x, h / 2, 30, '#ffd43b', '#e0232e')); }],
    tub: [512, 720, 512, 192, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e6e8e8'); gr.addColorStop(1, '#b9bec1'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.7)' : 'rgba(120,128,132,.5)'; g.beginPath(); g.arc((i * 71) % w, (i * 43) % h, 3, 0, 7); g.fill(); }
      [90, 256, 422].forEach((x, i) => { lotus(g, x, 128, 60, i === 1 ? '#264a9a' : '#e0232e', '#fff'); leaf(g, x - 34, 136, 40, 2.8); leaf(g, x + 34, 136, 40, 0.35); }); dots(g, 0, 10, w, 20, 5, ['#e0232e', '#ffd43b', '#1d8a45']); dots(g, 0, h - 10, w, 20, 5, ['#264a9a', '#ffd43b']);
    }]
    ,lungi: [0, 832, 384, 192, (g, w, h) => { // blue check with a deep border
      g.fillStyle = '#2b5f94'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(14,34,66,.6)'; g.fillRect(x, 0, 14, h); g.fillStyle = 'rgba(240,232,205,.85)'; g.fillRect(x + 22, 0, 3, h); }
      for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(14,34,66,.5)'; g.fillRect(0, y, w, 14); g.fillStyle = 'rgba(240,232,205,.85)'; g.fillRect(0, y + 22, w, 3); }
    }],
    gamcha: [384, 832, 128, 192, (g, w, h) => { // red check cotton towel, striped and fringed at the ends
      g.fillStyle = '#cf2531'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,240,205,.75)'; g.fillRect(x, 0, 4, h); }
      for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(255,240,205,.75)'; g.fillRect(0, y, w, 4); }
      [0, h - 30].forEach((y) => { g.fillStyle = '#f7ecd0'; g.fillRect(0, y, w, 30); g.fillStyle = '#1f7a45'; g.fillRect(0, y + 8, w, 5); g.fillStyle = '#cf2531'; g.fillRect(0, y + 17, w, 5); });
    }]
  }, { scale }));
}

const ring = (a, n = 2.4) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / n), Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]; };
const HIP = [1.03, -0.66], CRANK = [0.44, -0.72], THIGH = 0.43, SHIN = 0.43;

export class DeshiRickshaw extends DeshiVehicle {
  constructor({ lite = false } = {}) {
    super('og_deshi_rickshaw', { size: new THREE.Vector3(1.5, 2.1, 3.2), centerY: 1.15, scale: 0.85, wheelRadius: 0.46, lean: -0.9 });
    this.legs = [];
    this.build(new Builder(this.sprung, { lite, atlas: rickshawAtlas(lite ? 0.5 : 1) }));
  }

  build(b) {
    const chrome = paint(0xd5d9dc, 'chrome'), blue = paint(0x1f7fae), orange = paint(0xe0542a), green = paint(0x2f9a4c), black = paint(0x1b1d20, 'matte');
    const silver = paint(0xcfd3d5, 'chrome'), red = paint(0xc3222e), yellow = paint(0xf4c21c), inner = paint(0x7d1a1c, 'cloth');

    // Passenger tub: seat box, swept side panels, footboard
    b.box(0.98, 0.34, 0.62, silver, 0, 0.78, 0.62, 0, 0, 0, 0.05);
    b.box(0.94, 0.12, 0.56, paint(0xb5179e, 'cloth'), 0, 1.0, 0.56, 0, 0, 0, 0.05); b.art('seat', 0.86, 0.3, 0, 1.066, 0.52, Math.PI, -Math.PI / 2);
    b.box(0.92, 0.42, 0.1, paint(0xb5179e, 'cloth'), 0, 1.26, 0.86, 0.12, 0, 0, 0.04);
    b.box(0.86, 0.05, 0.62, silver, 0, 0.5, -0.02); b.box(0.86, 0.22, 0.05, silver, 0, 0.6, -0.32, -0.35);
    [-1, 1].forEach((s) => {
      b.sheet((u, v) => { const z = 0.95 - u * 1.22, top = 1.18 - 0.62 * THREE.MathUtils.smoothstep(u, 0.22, 0.95), bot = 0.6 - 0.14 * u; return [s * (0.5 + Math.sin(v * Math.PI) * 0.02), bot + (top - bot) * v, z]; }, 18, 4, 'tub');
      b.tube([[s * 0.51, 1.2, 0.95], [s * 0.51, 1.17, 0.62], [s * 0.51, 0.93, 0.28], [s * 0.51, 0.66, -0.02], [s * 0.51, 0.56, -0.28]], 0.022, chrome);
    });

    // Back: sunrise painting, name band, green rail
    b.box(1.0, 0.44, 0.05, silver, 0, 0.8, 0.965); b.art('scene', 0.94, 0.42, 0, 0.79, 0.995);
    b.sheet((u, v) => [(u - 0.5) * (1.0 + v * 0.08), 1.0 + v * 0.29, 0.995 + Math.sin(v * 1.5) * 0.03], 6, 3, 'band');
    b.art('apron', 0.96, 0.12, 0, 0.54, 0.985);
    b.tube([[-0.5, 1.3, 1.02], [0, 1.31, 1.04], [0.5, 1.3, 1.02]], 0.018, chrome);

    // Hood: bulging painted back and an arched canopy
    const outline = (t, grow = 0) => { // t 0..1 from left foot over the crown to the right foot
      const W = 0.54 + grow, side = 0.34, arc = Math.PI * 0.62, total = side * 2 + arc, q = t * total;
      if (q < side) return [-W, 1.3 + q];
      if (q > total - side) return [W, 1.3 + total - q];
      const a = Math.PI - ((q - side) / arc) * Math.PI; return [Math.cos(a) * W, 1.3 + side + Math.sin(a) * (0.5 + grow)];
    };
    { // back panel: rows shrink towards the centre and swell outwards, art mapped flat across it
      const rings = b.lite ? 3 : 8, n = b.lite ? 14 : 36, pos = [], uv = [], idx = [], cx = 0, cy = 1.7;
      for (let r = 0; r <= rings; r++) for (let i = 0; i <= n; i++) {
        const [ox, oy] = i === n ? outline(1) : outline(i / n), k = r / rings, x = cx + (ox - cx) * k, y = cy + (oy - cy) * k;
        pos.push(x, y, 1.03 + (1 - k * k) * 0.075); uv.push((x + 0.54) / 1.08, (y - 1.3) / 0.84);
      }
      for (let r = 0; r < rings; r++) for (let i = 0; i <= n; i++) { const a = r * (n + 1) + i, c = r * (n + 1) + ((i + 1) % (n + 1)); idx.push(a, a + n + 1, c, c, a + n + 1, c + n + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      b.mesh(b.atlas.skin(geo, 'hood'), b.atlas.material);
    }
    const reach = (t) => 0.62 - 0.08 * Math.sin(t * Math.PI); // short hood: shades the seat, leaves the puller in the open
    const canopy = (grow, v0, v1) => (u, v) => { const [x, y] = outline(u, grow), k = v0 + (v1 - v0) * v; return [x, y + Math.sin(u * Math.PI) * k * 0.1, 1.03 - k * reach(1 - u) - Math.sin(u * Math.PI) * k * 0.06]; };
    b.sheet(canopy(0.006, 0, 1), 34, 6, inner); // lining
    [[0, 0.36], [0.64, 1]].forEach(([a, z]) => b.sheet((u, v) => canopy(0.018, 0, 0.92)(a + (z - a) * (a ? 1 - v : v), a ? 1 - u : u), 10, 8, 'canopy'));
    b.sheet((u, v) => canopy(0.018, 0, 0.92)(0.36 + 0.28 * u, v), 12, 6, red);
    b.sheet(canopy(0.026, 0.88, 1), 34, 1, 'trim');
    [0.02, 0.5, 1].forEach((k) => b.tube(Array.from({ length: 13 }, (_, i) => canopy(0.028, k, k)(i / 12, 0)), 0.014, k === 0.5 ? yellow : chrome));

    // Wheels, guards, painted axle and swinging hearts
    [-1, 1].forEach((s) => {
      const x = s * 0.66;
      b.arch(0.53, 0.15, 0.1, Math.PI * 0.97, x, 0.46, 0.62, 'guard'); b.arch(0.522, 0.15, 0.1, Math.PI * 0.97, x, 0.46, 0.62, silver);
      [0.35, 1.57, 2.8].forEach((a) => b.rod([x + s * 0.08, 0.46, 0.62], [x + s * 0.075, 0.46 + Math.sin(a) * 0.52, 0.62 + Math.cos(a) * 0.52], 0.008, chrome));
      b.cyl(0.1, 0.1, 0.02, silver, s * 0.62, 1.02, 0.985, 'z', 20); b.art('ma', 0.17, 0.17, s * 0.62, 1.02, 0.998);
      this.addWheel(b, 0.46, 0.05, 'cycle', x, 0.46, 0.62, { hub: 0xe0542a });
      b.box(0.07, 0.07, 0.02, red, s * 0.42, 0.45, 0.95);
    });
    b.cyl(0.026, 0.026, 1.36, chrome, 0, 0.46, 0.62, 'x');
    for (let i = 0; i < 21; i++) b.cyl(0.036, 0.036, 0.04, i % 3 ? (i % 3 === 1 ? green : paint(0xf4f1e8)) : red, -0.5 + i * 0.05, 0.47, 0.93, 'x', 12);
    const heart = new THREE.Shape(); heart.moveTo(0, -0.075); heart.bezierCurveTo(-0.09, -0.01, -0.065, 0.065, 0, 0.03); heart.bezierCurveTo(0.065, 0.065, 0.09, -0.01, 0, -0.075);
    const hg = new THREE.ExtrudeGeometry(heart, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 1, curveSegments: b.lite ? 3 : 8 });
    this.hearts = [-0.36, 0, 0.36].map((x) => { const g = new THREE.Group(); g.position.set(x, 0.43, 0.95); b.g.add(g); b.in(g).mesh(hg, silver, 0, -0.07, 0); this.dynamic.push(g); return g; });

    // Cycle frame
    b.rod([0, 0.5, -0.2], [0, CRANK[0], CRANK[1]], 0.024, blue); b.rod([-0.3, 0.47, 0.6], [-0.05, CRANK[0], CRANK[1]], 0.02, orange); b.rod([0.3, 0.47, 0.6], [0.05, CRANK[0], CRANK[1]], 0.02, orange);
    b.rod([0, CRANK[0], CRANK[1]], [0, 0.98, -0.6], 0.023, blue); b.rod([0, CRANK[0], CRANK[1]], [0, 0.86, -1.24], 0.026, green);
    [0.9, 0.8].forEach((y) => b.rod([0, y, -0.62], [0, y + 0.05, -1.26], 0.02, y > 0.85 ? orange : yellow));
    for (let i = 0; i < 6; i++) b.cyl(0.024, 0.024, 0.04, i % 2 ? green : red, 0, 0.905 + i * 0.0085, -0.7 - i * 0.09, 'z', 8);
    b.sheet((u, v) => [Math.sin(v * 3.14) * 0.03, 0.79 - v * (0.2 + 0.1 * Math.sin(u * 3.14)), -0.72 - u * 0.44], 6, 3, green); // tool pouch
    b.ball(0.12, blue, 0, 1.0, -0.58, 0.85, 0.35, 1.25);
    b.cyl(0.03, 0.03, 0.2, chrome, 0, CRANK[0], CRANK[1], 'x'); b.cyl(0.1, 0.1, 0.012, chrome, 0.06, CRANK[0], CRANK[1], 'x', 24);
    b.rod([0.06, CRANK[0] + 0.1, CRANK[1]], [0.06, 0.52, 0.6], 0.007, black); b.rod([0.06, CRANK[0] - 0.1, CRANK[1]], [0.06, 0.41, 0.6], 0.007, black);

    // Front wheel, fork and handlebar steer together
    const front = this.addWheel(b, 0.44, 0.045, 'cycle', 0, 0.44, -1.42, { steer: true, hub: 0x1f7fae }), f = b.in(front);
    [-0.055, 0.055].forEach((x) => f.tube([[x, 0, 0], [x, 0.3, 0.09], [x * 0.6, 0.5, 0.16]], 0.014, red));
    f.arch(0.49, 0.09, 0.35, Math.PI * 0.72, 0, 0, 0, 'guard');
    f.rod([0, 0.48, 0.15], [0, 0.78, 0.25], 0.022, chrome);
    f.tube([[-0.3, 0.76, 0.38], [-0.24, 0.78, 0.24], [0, 0.78, 0.24], [0.24, 0.78, 0.24], [0.3, 0.76, 0.38]], 0.015, chrome);
    [-0.3, 0.3].forEach((x) => { f.limb([x, 0.757, 0.36], [x, 0.752, 0.44], 0.02, black); [0xe0232e, 0xffd43b, 0x2f9a4c].forEach((c, i) => f.rod([x, 0.74, 0.44], [x + (i - 1) * 0.03, 0.56, 0.47], 0.007, paint(c, 'cloth'))); });
    f.ball(0.045, chrome, 0.12, 0.82, 0.23); f.cyl(0.05, 0.06, 0.08, chrome, 0, 0.7, 0.12, 'z');
    [[-0.1, 0xe0232e], [0, 0xffd43b], [0.1, 0xff8fb8]].forEach(([x, c]) => { f.ball(0.04, paint(c, 'cloth'), x, 0.9, 0.16); f.rod([x, 0.78, 0.2], [x, 0.88, 0.16], 0.006, green); });

    // The couple, hand in hand, with a rose
    this.couple = new THREE.Group(); b.g.add(this.couple); this.dynamic.push(this.couple);
    const c = b.in(this.couple);
    c.person(-0.21, 1.06, 0.6, { sit: true, ry: -0.18, top: 0xf2f0ea, low: 0x27364f, skin: 0xb5794c, kurta: true, sleeves: true, scale: 0.84, hands: [[-0.16, 0.18, -0.28], [0.2, 0.17, -0.25]] });
    c.person(0.21, 1.06, 0.6, { sit: true, ry: 0.18, top: 0xd6246e, low: 0xf6c42a, sari: true, female: true, skin: 0xc08a5c, scale: 0.8, hands: [[-0.2, 0.18, -0.26], [0.14, 0.36, -0.28]] });
    c.rod([0.3, 1.36, 0.33], [0.3, 1.56, 0.3], 0.006, green); c.ball(0.035, red, 0.3, 1.58, 0.3);

    // Puller: torso baked, legs driven by the pedals
    const skin = paint(0x7d4c2c, 'matte');
    const man = b.person(0, HIP[0] - 0.06, HIP[1], { legs: false, sit: true, top: 0xf6f6f2, skin: 0x7d4c2c, lean: 0, hands: [[-0.29, 0.22, -0.4], [0.29, 0.22, -0.4]] });
    { // gamcha: round the neck, one end down the chest, the other down his back
      const p = b.in(man), over = (y) => (y < 0.46 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.46) / 0.165, 2)))), wave = (u, v) => Math.sin(u * 7 + v * 5) * 0.006;
      p.sheet((u, v) => { const a = u * Math.PI * 2, y = 0.545 + v * 0.085 - 0.03 * Math.sin(a) * (1 - v); return [Math.cos(a) * (0.125 - v * 0.045), y, Math.sin(a) * (0.11 - v * 0.03) + wave(u * 3, v)]; }, 20, 4, 'gamcha');
      [[-1, 1], [1, -1]].forEach(([s, f]) => p.sheet((u, v) => { const y = (f > 0 ? 0.06 : 0.14) + v * (0.59 - (f > 0 ? 0.06 : 0.14)); return [s * (0.035 + u * (0.13 - 0.03 * v)), y, f * (0.092 * over(y) + 0.034) + wave(u, v)]; }, 6, 10, 'gamcha'));
    }
    const limb = (r, len, mat) => { const g = new THREE.Group(); b.g.add(g); b.in(g).limb([0, 0, 0], [0, len, 0], r, mat); this.dynamic.push(g); return g; };
    this.crank = new THREE.Group(); this.crank.position.set(0, ...CRANK); b.g.add(this.crank); this.dynamic.push(this.crank);
    const k = b.in(this.crank);
    [-1, 1].forEach((s) => { k.rod([s * 0.09, 0, 0], [s * 0.09, 0, s * 0.15], 0.012, chrome); k.box(0.1, 0.025, 0.09, black, s * 0.14, 0, s * 0.15); this.legs.push({ s, thigh: limb(0.066, THIGH, skin), shin: limb(0.047, SHIN, skin) }); });
    this.skirt = b.sheet((u, v) => [u, v, 0], 28, 12, 'lungi'); // lungi, draped over both legs in poseLegs
    this.dynamic.push(this.skirt);
    this.poseLegs(0.6);

    this.addLamps([new THREE.SphereGeometry(0.045, 10, 8).translate(0, 1.13, -1.42)], [-0.42, 0.42].map((x) => new THREE.BoxGeometry(0.075, 0.06, 0.02).translate(x, 0.645, 1.0)));
    this.addFlames([[-0.42, 0.4, 0.98], [0.42, 0.4, 0.98]], 0.075, 0.8);
  }

  // Two-bone IK from hip to pedal
  poseLegs(angle) {
    this.crank.rotation.x = angle;
    const up = DeshiRickshaw._up, d = DeshiRickshaw._dir;
    const knees = [];
    this.legs.forEach(({ s, thigh, shin }) => {
      const py = CRANK[0] - Math.sin(angle) * 0.15 * s + 0.05, pz = CRANK[1] + Math.cos(angle) * 0.15 * s + 0.02;
      const dy = py - HIP[0], dz = pz - HIP[1], len = Math.min(THIGH + SHIN - 0.002, Math.hypot(dy, dz));
      const base = Math.atan2(dz, dy), bend = Math.acos((THIGH * THIGH + len * len - SHIN * SHIN) / (2 * THIGH * len));
      const a = base + bend, ky = HIP[0] + Math.cos(a) * THIGH, kz = HIP[1] + Math.sin(a) * THIGH;
      const [y, z, y2, z2] = kz < HIP[1] ? [ky, kz, py, pz] : [HIP[0] + Math.cos(base - bend) * THIGH, HIP[1] + Math.sin(base - bend) * THIGH, py, pz];
      knees.push([y, z, y2, z2]); // left, right
      thigh.position.set(s * 0.09, HIP[0], HIP[1]); thigh.quaternion.setFromUnitVectors(up, d.set(0.03 * s, y - HIP[0], z - HIP[1]).normalize());
      shin.position.set(s * 0.105, y, z); shin.quaternion.setFromUnitVectors(up, d.set(0.03 * s, y2 - y, z2 - z).normalize());
    });
    this.drape(knees);
  }

  // Loft the cloth from the waist along both thighs to a loose hem just below the knees
  drape([L, R]) {
    const geo = this.skirt.geometry, P = geo.attributes.position, nu = geo.parameters.widthSegments, nv = geo.parameters.heightSegments;
    let i = 0;
    const along = ([ky, kz, fy, fz], v) => { // path point and direction
      if (v < 0.74) { const t = v / 0.74; return [HIP[0] + 0.05 + (ky - HIP[0] - 0.05) * t, HIP[1] + (kz - HIP[1]) * t, ky - HIP[0], kz - HIP[1]]; }
      const t = (v - 0.74) / 0.26 * 0.42; return [ky + (fy - ky) * t, kz + (fz - kz) * t, fy - ky, fz - kz];
    };
    for (let r = 0; r <= nv; r++) {
      const v = r / nv, a = along(L, v), b = along(R, v), w = 0.17 + 0.05 * v, t = 0.125 - 0.02 * v + 0.05 * Math.max(0, v - 0.74);
      for (let c = 0; c <= nu; c++) {
        const [x, q] = ring((c / nu) * Math.PI * 2), k = 0.5 + 0.5 * Math.sin(Math.max(-1, Math.min(1, x * 1.25)) * Math.PI / 2), m = a.map((n, j) => n + (b[j] - n) * k), len = Math.hypot(m[2], m[3]) || 1;
        const fold = 1 + 0.05 * v * Math.sin((c / nu) * Math.PI * 18);
        // Early on the ring is level (waist), then it turns square to the leg
        const h = Math.min(1, v * 3), ny = (-m[3] / len) * h, nz = (m[2] / len) * h - (1 - h);
        P.setXYZ(i++, x * w * fold, m[0] + ny * q * t, m[1] + nz * q * t);
      }
    }
    P.needsUpdate = true; geo.computeVertexNormals();
  }

  animate(speed) {
    const t = this.clock, f = Math.min(1, speed / 80);
    this.pedal = (this.pedal || 0) - (this.lastTurn === undefined ? 0 : (this.wheelRotation - this.lastTurn) * -0.22);
    this.lastTurn = this.wheelRotation;
    this.poseLegs(this.pedal);
    this.couple.position.y = Math.sin(t * 8.5) * 0.012 * f;
    this.couple.rotation.z = Math.sin(t * 4.2) * 0.012 * f;
    this.hearts.forEach((h, i) => { h.rotation.x = Math.sin(t * 7 + i) * 0.3 * f; h.rotation.z = Math.sin(t * 5 + i * 2) * 0.18 * f; });
  }
}
DeshiRickshaw._up = new THREE.Vector3(0, 1, 0);
DeshiRickshaw._dir = new THREE.Vector3();
