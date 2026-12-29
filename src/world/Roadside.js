// ==========================================
// OG_RACE - TANGAIL POURO UDYAN & CORNER POLICE POSTS
// The park: vaulted open-air stage (muktomancha), terracotta backdrop,
// red memorial columns and the row of Bir Sreshtho busts.
// The corner post: officers, pickup, barriers, chevrons and guard rail.
// ==========================================

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Atlas, Builder, paint, glow } from '../models/kit.js';
import { BN, dots, flower, leaf, lettering } from '../models/folkArt.js';

const HALF = CONFIG.ROAD_WIDTH * 0.5;
const P = Math.PI;

function sign(g, w, h, bg, edge) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = edge; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18);
}

function parkAtlas() {
  return new Atlas(1024, {
    plaque: [0, 0, 640, 192, (g, w, h) => {
      sign(g, w, h, '#6b3a1c', '#e8b64a');
      lettering(g, 'টাঙ্গাইল পৌর উদ্যান', w / 2, 66, 72, { fill: '#ffe9b0', edge: '#3a1b0a', maxW: 580 });
      lettering(g, 'শহীদ স্মৃতি মুক্তমঞ্চ', w / 2, 140, 50, { fill: '#ffffff', edge: '#3a1b0a', maxW: 480 });
    }],
    gate: [0, 192, 640, 128, (g, w, h) => {
      sign(g, w, h, '#0d6b3c', '#ffd43b');
      lettering(g, 'শহীদ স্মৃতি পৌর উদ্যান, টাঙ্গাইল', w / 2, h / 2, 56, { fill: '#fff', edge: '#083d22', maxW: 590 });
    }],
    alpona: [640, 0, 256, 256, (g, w) => {
      const c = w / 2; g.fillStyle = '#c9803a'; g.fillRect(0, 0, w, w);
      [[122, '#7d3f16'], [112, '#f2cf8d'], [100, '#a4521f'], [66, '#f2cf8d'], [58, '#8a3d17']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; leaf(g, c + Math.cos(a) * 68, c + Math.sin(a) * 68, 32, a, '#f7dda6'); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(c + Math.cos(a + 0.2) * 106, c + Math.sin(a + 0.2) * 106, 4, 0, 7); g.fill(); }
      flower(g, c, c, 52, '#f7dda6', '#c8322a', 12, '#fff3d6');
    }],
    relief: [0, 320, 1024, 192, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d49a4e'); gr.addColorStop(1, '#b06a2c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      dots(g, 0, 14, w, 24, 7, ['#7d3f16', '#f2cf8d']); dots(g, 0, h - 14, w, 24, 7, ['#f2cf8d', '#7d3f16']);
      for (let i = 0; i < 8; i++) { // terracotta tiles: vases, birds and blossoms
        const x = i * 128 + 64; g.strokeStyle = '#6b3512'; g.lineWidth = 6; g.strokeRect(x - 54, 32, 108, h - 64);
        g.fillStyle = '#8f4a1c'; g.fillRect(x - 48, 38, 96, h - 76);
        if (i % 2) flower(g, x, h / 2, 42, '#f2cf8d', '#d9742b', 10, '#6b3512');
        else { g.fillStyle = '#f2cf8d'; g.beginPath(); g.ellipse(x, 112, 21, 27, 0, 0, 7); g.fill(); g.fillRect(x - 8, 74, 16, 16); g.fillRect(x - 16, 70, 32, 7); [-0.9, -1.57, -2.24].forEach((a) => leaf(g, x, 72, 28, a, '#ffe2a8')); }
      }
    }],
    fascia: [0, 512, 512, 128, (g, w, h) => {
      g.fillStyle = '#74431f'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#3f200c'); gr.addColorStop(0.5, '#a8692f'); gr.addColorStop(1, '#4a2710'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
      g.fillStyle = '#d6a04c'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    }],
    busts: [512, 512, 512, 96, (g, w, h) => { sign(g, w, h, '#17181a', '#c9a24a'); lettering(g, 'সাত বীরশ্রেষ্ঠ', w / 2, h / 2, 48, { fill: '#e9c874', edge: '#000', maxW: 420 }); }]
  });
}

function pavingAtlas() {
  const a = new Atlas(512, {
    tile: [0, 0, 512, 384, (g, w, h) => {
      g.fillStyle = '#c4a883'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) { g.fillStyle = `hsl(${30 + ((x * 7 + y * 3) % 8)},${30 + ((x + y * 5) % 9)}%,${62 + ((x * 5 + y * 11) % 9)}%)`; g.fillRect(x * 52 + 2, y * 48 + 2, 48, 44); }
      for (let i = 0; i < 70; i++) leaf(g, (i * 137) % w, (i * 89) % h, 9 + (i % 5), i, i % 3 ? '#8a6a2c' : '#6f7d33');
    }]
  }, { roughness: 0.85 });
  a.material.userData.unlit = true; // ground does not glow after dark
  return a;
}

const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** Tangail Pouro Udyan: 60 m of road frontage on the right */
export function createUdyan(root) {
  const site = new THREE.Group();
  site.position.set(27, 0, 0); site.rotation.y = -P / 2; // local +Z looks at the road, +X towards arriving drivers
  root.add(site);
  const atlas = parkAtlas(), s = new Builder(site, { plain: true, atlas });
  const iron = paint(0x6f4a2a, 'steel'), brown = paint(0x5d3416, 'steel'), green = paint(0x1f8a4c), blue = paint(0x2a7fd0), pink = paint(0xf06a9b);
  const cream = paint(0xf2d978, 'matte'), terra = paint(0xc98a42, 'matte'), terraD = paint(0x9c5a26, 'matte'), tin = paint(0x8fa6b4, 'gloss');
  const concrete = paint(0x9b968c, 'matte'), black = paint(0x1a1b1d, 'gloss'), white = paint(0xf3f1ea, 'matte'), gold = paint(0xf0b83a, 'gloss');

  // Grounds: paved court between road and stage, sandy yard behind
  new Builder(site, { atlas: pavingAtlas() }).sheet((u, v) => [(u - 0.5) * 56, 0.035, 19 - v * 19], 14, 5, 'tile');
  s.sheet((u, v) => [(u - 0.5) * 58, 0.02, 1 - v * 32], 14, 8, paint(0xb59c74, 'matte'));

  // The stage turns towards the traffic
  const stage = new THREE.Group(); stage.position.set(-1, 0, -7.5); stage.rotation.y = 0.5; site.add(stage);
  const b = new Builder(stage, { plain: true, atlas });
  b.box(17, 1.3, 9.5, cream, 0, 0.65, 0, 0, 0, 0, 0.05);
  b.box(17.2, 0.16, 9.7, paint(0xb8784a, 'matte'), 0, 1.33, 0); b.box(17.3, 0.12, 0.12, blue, 0, 1.36, 4.86); b.box(17.3, 0.12, 0.12, blue, 0, 0.16, 4.86);
  for (let i = 0; i < 5; i++) b.box(4.6 - i * 0.1, 0.26, 0.5, i % 2 ? white : concrete, 0, 0.13 + i * 0.26, 6.9 - i * 0.45);
  [-1, 1].forEach((d) => { // sweeping ramps
    const path = (v) => { const a = v * P * 0.5; return [d * (8.4 + Math.sin(a) * 5.2), 1.38 * (1 - v) ** 1.25 + 0.03, 1.6 + (1 - Math.cos(a)) * 6.4]; };
    const at = (u, v) => { const [x, y, z] = path(v), a = v * P * 0.5; return [x + d * Math.sin(a) * (u - 0.5) * 2.4, y, z + (0.5 - u) * -2.4 * Math.cos(a)]; };
    b.sheet((u, v) => at(u, v), 2, 18, cream);
    [[0, blue], [1, pink]].forEach(([u, mat]) => {
      b.sheet((k, v) => { const [x, y, z] = at(u, v); return [x, y * k, z]; }, 1, 18, cream);
      b.tube(Array.from({ length: 10 }, (_, i) => { const [x, y, z] = at(u, i / 9); return [x, y + 0.09, z]; }), 0.1, mat);
    });
  });

  // Corrugated vault on lattice arches, springing almost from the ground
  const span = 13.6, rise = 9.2, arch = (t, r = 0) => { const a = P * t; return [-Math.cos(a) * (span + r), 0.35 + Math.sin(a) ** 0.82 * (rise + r)]; };
  b.sheet((u, v) => { const [x, y] = arch(u, 0.36 + Math.sin(v * P * 44) * 0.05); return [x, y, 6.6 - v * 13.6]; }, 28, 88, tin);
  [6.3, 0, -6.6].forEach((z) => {
    const top = [], low = [];
    for (let i = 0; i <= 26; i++) { const [x, y] = arch(i / 26, 0.22), [x2, y2] = arch(i / 26, -0.42); top.push([x, y, z]); low.push([x2, y2, z]); }
    b.tube(top.filter((_, i) => i % 2 === 0), 0.085, iron); b.tube(low.filter((_, i) => i % 2 === 0), 0.085, iron);
    for (let i = 0; i < 26; i++) b.rod(i % 2 ? top[i] : low[i], i % 2 ? low[i + 1] : top[i + 1], 0.04, iron);
    [-1, 1].forEach((d) => b.box(1.1, 0.7, 1.1, concrete, d * span, 0.3, z));
  });
  for (let i = 3; i <= 23; i += 4) { const [x, y] = arch(i / 26, 0.1); b.rod([x, y, 6.3], [x, y, -6.6], 0.05, iron); }

  for (let i = 0; i <= 40; i++) { const [x, y] = arch(i / 40, 0.42); b.mesh(new THREE.OctahedronGeometry(0.1), glow(i % 2 ? 0xffd27a : 0xfff3d0), x, y, 6.75); } // festoon lights
  for (let i = 0; i < 9; i++) b.box(1.2, 0.05, 0.14, glow(0xffe2a8), -7.2 + i * 1.8, 6.15, 6.5);

  // Bronze fascia with the name plaque and gold wreath
  b.box(19, 1.5, 0.3, brown, 0, 7.0, 6.75);
  [-1, 1].forEach((d) => { for (let i = 0; i < 2; i++) b.art('fascia', 3.2, 1.5, d * (4.75 + i * 3.2), 7.0, 6.915); });
  b.box(6.4, 1.96, 0.36, gold, 0, 7.05, 6.8); b.art('plaque', 6.1, 1.76, 0, 7.05, 6.99);
  b.mesh(new THREE.TorusGeometry(0.62, 0.13, 10, 32), gold, 0, 8.72, 6.85); b.cyl(0.52, 0.52, 0.14, paint(0xc62828), 0, 8.72, 6.85, 'z', 28); b.ball(0.26, gold, 0, 8.72, 6.95, 1, 1, 0.4);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * P * 2; b.ball(0.13, gold, Math.cos(a) * 0.8, 8.72 + Math.sin(a) * 0.8, 6.87, 1, 1, 0.5); }

  // Lighting scaffolds with green ladders
  [-1, 1].forEach((d) => {
    const x = d * 9.9, z = 6.7;
    [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([a, c]) => b.box(0.1, 7.9, 0.1, brown, x + a, 3.95, z + c));
    for (let i = 0; i <= 6; i++) { const y = 0.7 + i * 1.15; [-0.6, 0.6].forEach((c) => { b.box(1.3, 0.07, 0.07, brown, x, y, z + c); b.box(0.07, 0.07, 1.3, brown, x + c, y, z); }); if (i < 6) b.rod([x - 0.6, y, z + 0.6], [x + 0.6, y + 1.15, z + 0.6], 0.03, brown); }
    [-0.2, 0.2].forEach((c) => b.rod([x + c, 0.05, z + 1.35], [x + c, 7.4, z + 0.72], 0.035, green));
    for (let i = 1; i < 18; i++) b.box(0.4, 0.04, 0.04, green, x, i * 0.41, z + 1.35 - (i * 0.41 / 7.4) * 0.63);
    [-0.35, 0.35].forEach((c) => { b.cyl(0.2, 0.15, 0.3, black, x + c, 8.0, z + 0.35, 'z', 14); b.mesh(new THREE.CircleGeometry(0.16, 16), glow(0xffe2a8), x + c, 8.0, z + 0.51); });
  });

  // Terracotta backdrop: cloud crest, medallion, conical towers, battlements
  const Z = -3.6, crest = new THREE.Shape();
  crest.moveTo(-3.1, 0); crest.lineTo(-3.1, 2.7);
  crest.bezierCurveTo(-4.2, 3.3, -3.4, 4.5, -2.4, 4.2); crest.bezierCurveTo(-2.6, 5.4, -1.1, 5.9, -0.6, 5.2); crest.quadraticCurveTo(0, 6.4, 0.6, 5.2);
  crest.bezierCurveTo(1.1, 5.9, 2.6, 5.4, 2.4, 4.2); crest.bezierCurveTo(3.4, 4.5, 4.2, 3.3, 3.1, 2.7); crest.lineTo(3.1, 0);
  const slab = (shape, depth, mat, x, y, z, sc = 1) => b.mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2, curveSegments: 10 }), mat, x, y, z).scale.set(sc, sc, 1);
  slab(crest, 0.3, terraD, 0, 1.4, Z - 0.12, 1.05); slab(crest, 0.4, terra, 0, 1.4, Z);
  b.cyl(1.36, 1.36, 0.2, terraD, 0, 4.55, Z + 0.5, 'z', 36); b.mesh(atlas.skin(new THREE.CircleGeometry(1.27, 36), 'alpona'), atlas.material, 0, 4.55, Z + 0.61);
  const lf = new THREE.Shape(); lf.moveTo(0, 0); lf.bezierCurveTo(-0.7, 0.5, -0.4, 1.0, 0, 1.6); lf.bezierCurveTo(0.4, 1.0, 0.7, 0.5, 0, 0); slab(lf, 0.16, gold, 0, 7.15, Z + 0.1);
  b.art('relief', 6.0, 1.12, 0, 2.15, Z + 0.49);
  [-1, 1].forEach((d) => {
    b.box(4.4, 2.5, 0.5, terra, d * 5.6, 2.6, Z); b.art('relief', 3.7, 0.72, d * 5.6, 2.3, Z + 0.27);
    b.box(4.5, 0.14, 0.62, terraD, d * 5.6, 3.72, Z); for (let i = 0; i < 6; i++) b.box(0.42, 0.42, 0.54, terra, d * (3.9 + i * 0.7), 4.0, Z);
    [3.55, 7.85].forEach((x, i) => {
      const h = i ? 3.5 : 4.1;
      b.mesh(lathe([[0.8, 0], [0.8, 0.25], [0.66, 0.35], [0.62, h - 0.4], [0.8, h - 0.2], [0.8, h]], 22), terra, d * x, 1.4, Z + 0.1);
      b.mesh(lathe([[0.95, 0], [0.86, 0.1], [0.42, 0.75], [0.08, 1.5], [0, 1.55]], 22), terraD, d * x, 1.4 + h, Z + 0.1); b.ball(0.13, gold, d * x, 3.02 + h, Z + 0.1);
      [0.9, 1.9, 2.8].forEach((y) => b.cyl(0.68, 0.68, 0.1, terraD, d * x, 1.4 + y, Z + 0.1, 'y', 22)); b.box(0.3, 0.62, 0.1, paint(0x4a230e, 'matte'), d * x, 2.95, Z + 0.72);
    });
  });
  b.rod([1.3, 1.4, 2.6], [1.3, 2.75, 2.6], 0.02, black); b.ball(0.055, black, 1.3, 2.8, 2.6); // microphone
  [-1, 1].forEach((d) => { b.box(0.8, 1.5, 0.7, black, d * 7.4, 2.15, 3.4); [1.85, 2.45].forEach((y) => b.cyl(0.26, 0.26, 0.06, paint(0x3a3c40, 'steel'), d * 7.4, y, 3.76, 'z', 18)); });

  // Planters, pots and the green lotus bowl
  const orange = paint(0xe8762a, 'matte'), shrub = [paint(0x3f7d2c, 'matte'), paint(0x5c9a35, 'matte')];
  [-6.4, -3.6, 3.6, 6.4].forEach((x, k) => { b.box(2.1, 0.55, 0.75, orange, x, 0.28, 6.0); for (let i = 0; i < 6; i++) { b.ball(0.3, shrub[(i + k) % 2], x - 0.85 + i * 0.34, 0.72 + (i % 2) * 0.1, 6.0 + (i % 3 - 1) * 0.1, 1, 0.9, 1); b.ball(0.06, i % 2 ? pink : gold, x - 0.8 + i * 0.32, 1.02, 6.14); } });
  const pot = lathe([[0.22, 0], [0.4, 0.35], [0.36, 0.6], [0.46, 0.7], [0.4, 0.72], [0, 0.6]], 18);
  [-1, 1].forEach((d) => { s.mesh(pot, terraD, d * 5.4 - 1, 0.03, 11); s.ball(0.42, shrub[0], d * 5.4 - 1, 1.0, 11); });
  s.cyl(0.35, 0.55, 0.7, green, -1, 0.35, 11.2); for (let i = 0; i < 10; i++) { const a = (i / 10) * P * 2, m = s.ball(0.42, green, -1 + Math.cos(a) * 0.62, 0.95, 11.2 + Math.sin(a) * 0.62, 0.42, 1.1, 0.2); m.rotation.set(0, -a + P / 2, 0); } s.ball(0.42, pink, -1, 1.0, 11.2, 1, 0.8, 1);

  // Seven Bir Sreshtho on a black plinth
  s.box(1.5, 1.15, 9.2, black, -21, 0.58, 3.6); s.art('busts', 5.4, 0.9, -20.23, 0.6, 3.6, P / 2); s.art('busts', 1.4, 0.26, -21, 0.7, 8.22);
  const bronze = paint(0x7a4a26, 'gloss');
  for (let i = 0; i < 7; i++) { const z = 0 + i * 1.2; s.ball(0.36, bronze, -21, 1.36, z, 0.75, 0.75, 1.1); s.cyl(0.1, 0.13, 0.24, bronze, -21, 1.66, z); s.ball(0.19, bronze, -21, 1.93, z, 0.95, 1.2, 0.9); s.ball(0.2, bronze, -21.04, 2.02, z, 0.95, 0.85, 0.95); }
  // Green shelter
  [[-1.7, -1.3], [1.7, -1.3], [-1.7, 1.3], [1.7, 1.3]].forEach(([x, z]) => s.cyl(0.07, 0.07, 2.7, green, -21 + x, 1.35, -5 + z)); s.mesh(new THREE.ConeGeometry(3.0, 1.1, 4).rotateY(P / 4), green, -21, 3.2, -5); s.box(2.6, 0.1, 0.5, terraD, -21, 0.5, -5);

  // Red memorial columns on their round plinth
  s.cyl(3.6, 3.9, 0.5, paint(0xb22a24, 'matte'), 20, 0.25, -11, 'y', 36); s.cyl(2.7, 2.9, 0.45, paint(0xc93a30, 'matte'), 20, 0.7, -11, 'y', 36);
  const red = paint(0xc42b26);
  [[-1.5, 13.5, 0.05], [-0.5, 16, 0.02], [0.55, 14.6, -0.02], [1.55, 12.2, -0.05]].forEach(([x, h, t]) => { const m = s.box(0.62, h, 1.15, red, 20 + x, 0.9 + h / 2, -11, 0.05, 0, t, 0.05); m.rotation.z = t; s.box(0.66, 0.35, 1.2, white, 20 + x - Math.sin(t) * h * 0.5, 0.9 + h, -11 + h * 0.025, 0.4, 0, t); });
  // White mother-and-child sculpture on steps
  [2.2, 1.6, 1.0].forEach((w, i) => s.box(w, 0.28, w, white, 19, 0.14 + i * 0.28, 5)); s.mesh(lathe([[0.45, 0], [0.32, 0.7], [0.24, 1.3], [0.3, 1.6], [0.1, 1.85], [0, 1.88]], 18), white, 19, 0.84, 5); s.ball(0.2, white, 19, 2.88, 5, 0.9, 1.15, 1); s.ball(0.17, white, 19.2, 2.2, 5.24); s.limb([18.75, 2.4, 5.05], [19.2, 2.05, 5.35], 0.08, white);

  // Half-finished building behind the trees
  for (let f = 1; f <= 4; f++) s.box(17, 0.3, 7, concrete, -6, f * 3.2, -26); for (let x = 0; x < 5; x++) [-28.8, -23.2].forEach((z) => s.box(0.42, 13.6, 0.42, concrete, -14 + x * 4, 6.8, z)); [[-10, 1], [-2, 2], [-6, 3]].forEach(([x, f]) => s.box(3.6, 2.9, 0.2, paint(0xa65a3a, 'matte'), x, f * 3.2 + 1.6, -23.1));

  // Park wall, railings and gate
  for (let i = 0; i < 14; i++) { const x = -26 + i * 4; if (Math.abs(x) < 5) continue; s.box(3.9, 0.55, 0.24, paint(0xa24b32, 'matte'), x, 0.28, 18.6); s.box(3.9, 0.07, 0.07, green, x, 1.2, 18.6); for (let k = 0; k < 9; k++) s.box(0.04, 0.7, 0.04, green, x - 1.8 + k * 0.45, 0.88, 18.6); s.box(0.36, 1.45, 0.36, cream, x + 2, 0.72, 18.6); }
  [-1, 1].forEach((d) => { s.box(0.9, 4.4, 0.9, cream, d * 4.2, 2.2, 18.4, 0, 0, 0, 0.06); s.box(1.15, 0.25, 1.15, terraD, d * 4.2, 4.5, 18.4); s.ball(0.32, gold, d * 4.2, 4.9, 18.4); });
  s.box(8.6, 1.5, 0.3, green, 0, 4.0, 18.4); s.art('gate', 8.0, 1.36, 0, 4.0, 18.57);

  // Visitors
  const q = new Builder(site, { lite: true }), on = new Builder(stage, { lite: true });
  [[-5.6, 0x2f6f9f], [-4.8, 0xb5472f], [-3.3, 0x3c7d4d], [3.2, 0xe8e2d2], [4.0, 0x7a3f8c], [5.7, 0xd89b2b]].forEach(([x, top], i) => on.person(x, 1.46, 4.72, { sit: true, ry: P, top, low: [0x2b3140, 0x4a4238][i % 2], female: i === 4, sari: i === 4 }));
  on.person(1.3, 1.41, 2.0, { ry: P, top: 0xf08a24, low: 0xf4f1ea, kurta: true, sleeves: true, scarf: 0xc8322a, hands: [[-0.16, 1.32, -0.3], [0.36, 1.5, -0.3]] }); // baul singer
  on.person(-0.6, 1.41, 1.2, { sit: true, ry: P - 0.2, top: 0xf4f1ea, low: 0xc8322a, kurta: true }); on.person(2.9, 1.41, 1.2, { sit: true, ry: P + 0.2, top: 0x2f9a4c, low: 0xf4f1ea });
  [[-9, 10, 0], [6, 9.4, 1], [12.4, 13.4, 2], [-14, 6, 3], [15, 7.6, 4]].forEach(([x, z, i]) => {
    const ry = i * 1.4; q.person(x, 0.03, z, { ry, top: [0xf4efe2, 0x8c2f39, 0x2f5d8a, 0xe0b040, 0xf4efe2][i], low: 0xeae4d4, kurta: true, sleeves: true });
    q.person(x + 0.62, 0.03, z + 0.25, { ry: ry + 0.5, top: [0xc62828, 0xf2c230, 0xf4efe2, 0x7a1f5c, 0x1f6b4f][i], low: [0xf4efe2, 0xc62828, 0xc62828, 0xe89b2b, 0xd63a6a][i], sari: true, female: true, scale: 0.94 });
  });
  [[-3, 13.6, 0x2f6f9f], [2.4, 14.6, 0xe0503a], [9, 16, 0x3c7d4d], [-11, 14.8, 0xd89b2b]].forEach(([x, z, top], i) => q.person(x, 0.03, z, { ry: P * (i % 2) + i * 0.3, top, low: [0x2c5f8f, 0x7c2434, 0x2f7048, 0x394a63][i], lungi: true, scale: i % 3 ? 1 : 0.76 }));
}

// ---------------------------------------------------------------- police
let postArt;
function postAtlas() {
  const chevron = (dir) => (g, w, h) => {
    g.fillStyle = '#ffc61a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.lineWidth = 36; g.lineJoin = 'miter'; g.beginPath(); const c = w / 2 - dir * 4; g.moveTo(c - dir * 26, 26); g.lineTo(c + dir * 30, h / 2); g.lineTo(c - dir * 26, h - 26); g.stroke();
  };
  return (postArt = postArt || new Atlas(512, {
    left: [0, 0, 128, 160, chevron(-1)],
    right: [128, 0, 128, 160, chevron(1)],
    slow: [256, 0, 256, 160, (g, w, h) => { sign(g, w, h, '#ffc61a', '#111'); lettering(g, 'সামনে মোড়', w / 2, 52, 48, { fill: '#111', edge: '#ffc61a', maxW: 216 }); lettering(g, 'গতি কমান', w / 2, 112, 44, { fill: '#c62828', edge: '#ffc61a', maxW: 200 }); }],
    police: [0, 160, 512, 128, (g, w, h) => { sign(g, w, h, '#12306b', '#ffffff'); lettering(g, 'বাংলাদেশ পুলিশ', w / 2, 46, 52, { fill: '#fff', edge: '#0a1c40', maxW: 440 }); lettering(g, 'হাইওয়ে চেকপোস্ট • টাঙ্গাইল', w / 2, 96, 34, { fill: '#ffd43b', edge: '#0a1c40', maxW: 420 }); }],
    van: [0, 288, 512, 72, (g, w, h) => { g.fillStyle = '#1b3f86'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, h - 12, w, 6); lettering(g, 'পুলিশ  POLICE', w / 2, 32, 40, { fill: '#fff', edge: '#0a1c40', maxW: 420, font: `Montserrat,${BN}` }); }],
    stop: [0, 360, 128, 128, (g, w) => { g.fillStyle = '#c62828'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); lettering(g, 'থামুন', 64, 66, 40, { fill: '#fff', edge: '#8a1010', maxW: 96 }); }],
    back: [128, 360, 128, 64, (g, w, h) => { g.fillStyle = '#c6e82a'; g.fillRect(0, 0, w, h); lettering(g, 'পুলিশ', w / 2, h / 2, 36, { fill: '#12306b', edge: '#c6e82a', maxW: 110 }); }],
    bar: [256, 360, 256, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62828'; for (let x = -32; x < w; x += 42) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 21, h); g.lineTo(x + 42, 0); g.lineTo(x + 21, 0); g.fill(); } }]
  }));
}

/** Bangladesh highway police: deep blue shirt, khaki trousers, black belt and boots, peaked cap. Faces -Z */
const P_BLUE = 0x1b2d58, P_KHAKI = 0xb59a66;
function officer(host, x, z, ry, hands, o = {}) {
  const b = new Builder(host.g, { plain: true, atlas: host.atlas });
  const g = b.person(x, 0.03, z, { ry, top: P_BLUE, low: P_KHAKI, sleeves: true, hands, scale: 1.04, ...o }), q = b.in(g);
  const sit = o.sit, y0 = sit ? -0.84 : 0, shirt = paint(P_BLUE, 'cloth'), navy = paint(0x15234a, 'cloth'), silver = paint(0xe6eaec), blackM = paint(0x111318, 'matte'), gold = paint(0xf0b83a), khaki = paint(P_KHAKI, 'cloth');
  if (o.vest) {
    const vest = paint(0xc6e82a, 'cloth'); q.limb([0, 1.02 + y0, 0], [0, 1.27 + y0, 0], 0.166, vest).scale.set(1.16, 1, 0.84); q.art('back', 0.27, 0.13, 0, 1.2 + y0, 0.146);
    [1.0, 1.1].forEach((y) => q.cyl(0.171, 0.171, 0.028, silver, 0, y + y0, 0, 'y', 16).scale.set(1.16, 1, 0.86));
  } else { // pockets, badge, name tape, lanyard; POLICE panel on the back
    [-1, 1].forEach((s) => { q.box(0.085, 0.09, 0.02, navy, s * 0.085, 1.2 + y0, -0.118); q.box(0.09, 0.022, 0.024, shirt, s * 0.085, 1.245 + y0, -0.12); });
    q.box(0.07, 0.018, 0.02, gold, 0.085, 1.275 + y0, -0.116); q.ball(0.02, silver, -0.085, 1.28 + y0, -0.12, 1, 1.2, 0.5); q.art('back', 0.25, 0.1, 0, 1.24 + y0, 0.128);
    q.tube([[0.16, 1.36 + y0, -0.03], [0.13, 1.2 + y0, -0.13], [0.09, 1.2 + y0, -0.135]], 0.007, gold);
  }
  if (!sit) { q.cyl(0.13, 0.15, 0.12, khaki, 0, 0.86, 0, 'y', 14).scale.set(1.15, 1, 0.85); [-1, 1].forEach((s) => q.cyl(0.062, 0.066, 0.2, blackM, s * 0.1, 0.14, 0.01, 'y', 10)); } // seat of the trousers, boots
  [-1, 1].forEach((s) => { q.ball(0.066, shirt, s * 0.188, 1.365 + y0, 0); q.box(0.085, 0.018, 0.1, navy, s * 0.165, 1.418 + y0, 0, 0, 0, -s * 0.25); q.ball(0.013, gold, s * 0.18, 1.428 + y0, 0); });
  q.cyl(0.158, 0.158, 0.055, blackM, 0, 0.935 + y0, 0, 'y', 14).scale.set(1.15, 1, 0.85); q.box(0.06, 0.045, 0.02, gold, 0, 0.935 + y0, -0.138); q.box(0.06, 0.16, 0.09, blackM, 0.2, 0.86 + y0, 0);
  q.cyl(0.158, 0.118, 0.062, navy, 0, 1.752 + y0, 0.0, 'y', 20); q.cyl(0.119, 0.119, 0.05, paint(0x0c1020, 'gloss'), 0, 1.7 + y0, 0, 'y', 20); q.box(0.17, 0.014, 0.09, paint(0x0c1020, 'gloss'), 0, 1.682 + y0, -0.13, 0.3); q.ball(0.026, silver, 0, 1.742 + y0, -0.14, 1, 1.2, 0.5);
  return g;
}

/** Police post on the outside of a sharp corner; out = +1 right, -1 left */
export function createTurnPost(root, props, out) {
  const atlas = postAtlas(), b = new Builder(root, { lite: true, atlas }), X = (d) => out * (HALF + d);
  const steel = paint(0xa9b1b5, 'steel'), post = paint(0x6d7478, 'steel'), white = paint(0xf2f3f0), black = paint(0x17181b, 'matte'), red = paint(0xc62828), navy = paint(0x1b3f86), glass = paint(0x10181f, 'chrome'), blue = paint(0x2456b8);
  const back = Math.PI; // people look -Z by default; oncoming drivers arrive from +Z

  // Chevrons and guard rail right round the bend, with a gap for the post
  for (let z = 14; z >= -88; z -= 8.5) { b.box(0.08, 1.7, 0.08, post, X(2.1), 0.85, z); b.box(0.86, 1.06, 0.05, black, X(2.1), 1.6, z, 0, -out * 0.35); const m = b.art(out > 0 ? 'left' : 'right', 0.82, 1.02, X(2.1), 1.6, z + 0.035, -out * 0.35); m.position.x -= out * 0.012; }
  for (let z = 26; z > -90; z -= 4) {
    if (z < -14 && z > -46) continue;
    b.box(0.1, 0.8, 0.12, post, X(2.75), 0.4, z);
    [0.52, 0.72].forEach((y) => b.box(0.07, 0.13, 4.05, steel, X(2.62), y, z - 2)); b.box(0.04, 0.12, 4.05, post, X(2.67), 0.62, z - 2);
    if (z % 8 === 2) b.box(0.03, 0.1, 0.1, red, X(2.57), 0.62, z);
  }
  b.box(0.1, 3.0, 0.1, post, X(2.0), 1.5, 25); b.box(2.3, 1.5, 0.06, black, X(2.0), 2.7, 25); b.art('slow', 2.2, 1.38, X(2.0), 2.7, 25.04);

  // Hard standing and the hand-made police box
  b.box(8.4, 0.1, 30, paint(0x8f8b82, 'matte'), X(5.6), 0.0, -30, 0, 0, 0, 0.02);
  const box = props.createPoliceBox(); box.position.set(X(7.4), 0.05, -34); root.add(box);

  // Overhead name board
  [3.4, 8.2].forEach((d) => b.cyl(0.08, 0.1, 4.6, post, X(d), 2.3, -24)); b.box(5.6, 1.5, 0.12, navy, X(5.8), 4.3, -24); b.art('police', 5.4, 1.35, X(5.8), 4.3, -23.93);
  const lamps = [0xff2a1c, 0x2f6bff].map((hex, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: hex, emissive: hex })); m.position.set(X(5.8) + (i - 0.5) * 1.3, 5.2, -24); root.add(m); return m; });
  props.policeStrobes.push({ red: lamps[0], blue: lamps[1], seed: out });

  // Pickup, nose to the road edge
  const van = new THREE.Group(); van.position.set(X(4.9), 0.05, -41); van.rotation.y = out * 0.25; root.add(van);
  const v = b.in(van);
  v.profile([[-2.45, 0.45], [-2.45, 0.95], [-2.35, 1.12, -1.35, 1.2], [-0.75, 1.82], [0.75, 1.84], [0.9, 1.2], [2.45, 1.2], [2.45, 0.45]], 1.76, navy, 0, 0.09);
  v.box(1.5, 0.5, 0.03, glass, 0, 1.5, -1.09, 0.77); v.box(1.44, 0.4, 0.03, glass, 0, 1.52, 0.86, -0.22);
  [-1, 1].forEach((s) => { v.box(0.03, 0.4, 0.75, glass, s * 0.885, 1.5, -0.35); v.box(0.03, 0.4, 0.62, glass, s * 0.885, 1.5, 0.42); v.art('van', 3.3, 0.44, s * 0.892, 0.88, 0.55, (s * P) / 2); v.box(0.28, 0.14, 0.04, glow(0xfff2cf), s * 0.62, 0.86, -2.46); v.box(0.12, 0.26, 0.04, glow(0xff2a1c), s * 0.76, 0.95, 2.46); [-1.55, 1.5].forEach((z) => { const w = new THREE.Group(); w.position.set(s * 0.82, 0.36, z); van.add(w); v.in(w).wheel(0.36, 0.24, 'cng'); }); });
  v.box(1.6, 0.18, 0.12, white, 0, 0.5, 2.5); v.box(1.6, 0.2, 0.12, black, 0, 0.55, -2.48); v.art('van', 1.5, 0.3, 0, 0.92, 2.465); v.box(1.1, 0.12, 0.26, black, 0, 1.9, 0);
  const bar = [0xff2a1c, 0x2f6bff].map((hex, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.24), new THREE.MeshStandardMaterial({ color: hex, emissive: hex })); const p = new THREE.Vector3((i - 0.5) * 0.56, 2.03, 0).applyEuler(van.rotation).add(van.position); m.position.copy(p); m.rotation.copy(van.rotation); root.add(m); return m; });
  props.policeStrobes.push({ red: bar[0], blue: bar[1], seed: out + 1.6 });
  // Bench seats with two constables in the back
  [-1, 1].forEach((s) => officer(v, s * 0.45, 1.75, (s * P) / 2, null, { sit: true }).position.set(s * 0.5, 1.2, 1.7));

  // Barricades on the shoulder, boom barrier, cones, sandbags
  [-17, -45].forEach((z) => { [-0.95, 0.95].forEach((d) => { b.rod([X(1.5) + d, 0, z - 0.3], [X(1.5) + d, 1.15, z], 0.035, blue); b.rod([X(1.5) + d, 0, z + 0.3], [X(1.5) + d, 1.15, z], 0.035, blue); }); [0.98, 0.6].forEach((y) => { b.box(2.2, 0.27, 0.05, white, X(1.5), y, z); b.art('bar', 2.18, 0.26, X(1.5), y, z + 0.032); }); });
  b.box(0.4, 1.0, 0.4, red, X(1.7), 0.5, -36); { const m = b.box(0.09, 3.6, 0.09, white, X(1.7) + out * 0.5, 2.6, -36, 0, 0, -out * 0.28); [-1.2, -0.4, 0.4, 1.2].forEach((k) => { const r = b.box(0.1, 0.4, 0.1, red, 0, 0, 0); r.rotation.copy(m.rotation); r.position.copy(new THREE.Vector3(0, k, 0).applyEuler(m.rotation).add(m.position)); }); }
  const orange = paint(0xff6a1a, 'matte'); for (let i = 0; i < 7; i++) { const z = -12 - i * 4.8; b.box(0.36, 0.04, 0.36, orange, X(0.45), 0.03, z); b.cyl(0.03, 0.15, 0.62, orange, X(0.45), 0.35, z); b.cyl(0.075, 0.105, 0.14, white, X(0.45), 0.4, z); }
  const sand = paint(0xb39a6a, 'cloth'); for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - (r > 2 ? 2 : 0); i++) b.ball(0.33, sand, X(3.4) + (i - 2 + (r % 2) * 0.5) * 0.56, 0.16 + r * 0.24, -29, 1, 0.45, 0.62);

  // Flag, umbrella
  b.cyl(0.04, 0.06, 7, white, X(8.8), 3.5, -20); b.box(1.7, 1.0, 0.03, paint(0x0b6b45, 'cloth'), X(8.8) + 0.9, 6.4, -20); b.cyl(0.33, 0.33, 0.045, paint(0xe0232e, 'cloth'), X(8.8) + 0.82, 6.4, -20, 'z', 20);
  b.cyl(0.025, 0.025, 2.4, post, X(3.0), 1.2, -21); for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2; b.sheet((u, k) => { const q = a + u * (P / 4), r = k * 1.35; return [X(3.0) + Math.cos(q) * r, 2.5 - k * k * 0.42, -21 + Math.sin(q) * r]; }, 2, 4, i % 2 ? white : blue); }

  // The team: one waving traffic round, one with a stop paddle, others on watch
  const down = [0.27 * out, 0.86, -0.04], up = [-0.2 * out, 1.33, 0]; // the waving arm is separate
  officer(b, X(0.95), -14.5, back, out > 0 ? [up, down] : [down, up], { vest: true });
  const wave = new THREE.Group(); wave.position.set(X(0.95) + out * 0.24, 1.42, -14.5); root.add(wave);
  const w = b.in(wave); w.limb([0, 0, 0], [out * 0.05, 0.3, 0.1], 0.05, paint(P_BLUE, 'cloth')); w.limb([out * 0.05, 0.3, 0.1], [0, 0.58, 0.16], 0.036, paint(0xf4f4f0, 'cloth')); w.ball(0.055, paint(0xf4f4f0, 'cloth'), 0, 0.62, 0.17); w.rod([0, 0.6, 0.17], [-out * 0.1, 0.98, 0.2], 0.022, glow(0xff5a1c));
  props.animatedAnimals.push({ type: 'wave', mesh: wave, seed: out });
  officer(b, X(1.1), -26, back, [[-0.24, 0.86, 0], [0.24, 1.4, -0.34]]); b.rod([X(1.1) - 0.25, 1.35, -25.63], [X(1.1) - 0.25, 1.62, -25.6], 0.018, white); b.cyl(0.21, 0.21, 0.03, red, X(1.1) - 0.25, 1.82, -25.6, 'z', 20); b.art('stop', 0.36, 0.36, X(1.1) - 0.25, 1.82, -25.58);
  const rifle = (g) => { const r = new THREE.Group(); r.position.set(0, 1.12, -0.25); r.rotation.z = 0.5; g.add(r); const q = b.in(r); q.box(0.34, 0.07, 0.05, black, 0, 0, 0); q.box(0.24, 0.09, 0.04, paint(0x6b4020, 'matte'), -0.28, -0.03, 0); q.rod([0.16, 0.01, 0], [0.56, 0.01, 0], 0.012, black); q.box(0.05, 0.16, 0.035, black, 0.05, -0.1, 0); };
  rifle(officer(b, X(3.1), -30.6, back - out * 0.3, [[-0.17, 1.05, -0.24], [0.16, 1.2, -0.27]]));
  officer(b, X(5.2), -27.5, back + out * 0.6, [[-0.24, 0.86, 0], [0.12, 1.28, -0.28]]); officer(b, X(5.9), -28.2, back - out * 1.1, [[-0.2, 0.95, -0.12], [0.2, 0.95, -0.12]], { female: true });
  rifle(officer(b, X(1.4), -48.5, back, [[-0.17, 1.05, -0.24], [0.16, 1.2, -0.27]]));
}
