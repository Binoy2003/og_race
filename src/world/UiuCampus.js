// ==========================================
// OG_RACE - UNITED INTERNATIONAL UNIVERSITY
// The campus block: three towers of grey bays between pale fins, brick-red
// side walls, open terraces under steel trusses, red UIU on the right tower.
// Plus the two university buses: the silver-orange coach and the orange shuttle.
// ==========================================

import * as THREE from 'three';
import { Atlas, Builder, paint } from '../models/kit.js';
import { BN } from '../models/folkArt.js';

const FLOOR = 3.05, BAY = 5.5;
const LATIN = '"Montserrat","Arial",sans-serif';

// ---------------------------------------------------------------- building
function facadeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), S = 256;
  g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 1024, 1024);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const x = b * S, y = f * S, k = (b * 5 + f * 7) % 11;
    g.fillStyle = `hsl(36,4%,${53 + (k % 4) * 2.5}%)`; g.fillRect(x, y, S, S);
    g.fillStyle = 'rgba(40,36,30,.12)'; for (let i = 0; i < 6; i++) g.fillRect(x + ((i * 47 + k * 13) % 240), y + 176, 5, 60); // rain streaks
    // ribbon of glass set deep under the slab, with louvres at one end
    g.fillStyle = '#17191b'; g.fillRect(x + 16, y + 34, 224, 142);
    for (let i = 0; i < 4; i++) {
      const wx = x + 22 + i * 54, lit = (k + i * 3) % 7;
      const gr = g.createLinearGradient(0, y + 42, 0, y + 170);
      gr.addColorStop(0, lit === 0 ? '#e8dcb8' : '#5e7480'); gr.addColorStop(0.5, lit === 0 ? '#b5a478' : '#33434c'); gr.addColorStop(1, '#1b2328');
      g.fillStyle = gr; g.fillRect(wx, y + 46, 48, 124);
      g.fillStyle = '#a9aaa6'; g.fillRect(wx + 22, y + 46, 3, 124);
      if ((k + i) % 5 === 1) { g.fillStyle = '#d9d8d0'; g.fillRect(wx, y + 46, 48, 58); } // drawn blind
    }
    const ax = x + 60 + (k % 3) * 46; // window air conditioner on its bracket
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(ax + 5, y + 190, 60, 40);
    g.fillStyle = '#e9e9e4'; g.fillRect(ax, y + 184, 60, 40);
    g.strokeStyle = '#7d807e'; g.lineWidth = 3; g.beginPath(); g.arc(ax + 22, y + 204, 14, 0, 7); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createUiuBuilding() {
  const root = new THREE.Group(), b = new Builder(root, { plain: true });
  const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(), roughness: 0.7 });
  const fin = paint(0xc9c5ba, 'matte'), slab = paint(0xa39f96, 'matte'), brick = paint(0xb4584a, 'matte'), brickD = paint(0x8e4136, 'matte');
  const dark = paint(0x16181a, 'matte'), steel = paint(0x6c7378, 'matte'), green = paint(0x3f7a35, 'matte'), tank = paint(0x20242a, 'matte');
  const neon = new THREE.MeshStandardMaterial({ color: 0xd8201c, emissive: 0xff2414, emissiveIntensity: 0.85 });

  const wall = (x0, x1, h, z, back) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, h), U = geo.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, (x0 + U.getX(i) * (x1 - x0)) / BAY / 4, (U.getY(i) * h) / FLOOR / 4);
    b.mesh(geo, facade, (x0 + x1) / 2, h / 2, z, 0, back ? Math.PI : 0);
  };

  // One vertical slab of the building: bays in front, fins at every bay line, brick at the sides
  const block = (x0, x1, z0, z1, floors, bays) => {
    const w = x1 - x0, h = floors * FLOOR, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = z1 - z0;
    wall(x0, x1, h, z1); wall(x0, x1, h, z0, true);
    b.box(w, 0.4, d, slab, cx, h, cz);
    [x0, x1].forEach((x, i) => {
      const s = i ? 1 : -1;
      b.box(0.3, h + 1.3, d - 0.6, brick, x + s * 0.05, h / 2 + 0.65, cz);
      for (let f = 1; f < floors; f += 2) b.box(0.12, 0.16, d - 0.8, brickD, x + s * 0.2, f * FLOOR, cz); // expansion joints
      [z1, z0].forEach((z) => b.box(0.55, h + 1.7, 0.9, fin, x, h / 2 + 0.85, z));
    });
    for (let k = 1; k < bays; k++) b.box(0.4, h + 1.4, 0.8, fin, x0 + (w * k) / bays, h / 2 + 0.7, z1 + 0.1);
    for (let f = 1; f <= floors; f++) b.box(w, 0.3, 0.75, slab, cx, f * FLOOR, z1 + 0.18); // sun-shading slab edges
    b.box(w, 1, 0.16, slab, cx, h + 0.6, z1 - 0.1);
    for (let k = 0; k < w / 1.7; k++) b.box(1.1, 0.7 + (k % 3) * 0.35, 1.0, green, x0 + 1 + k * 1.65, h + 1.1, z1 - 1.1); // roof garden
    return h;
  };

  // Open terraces between the towers, a dark hall behind, steel truss across the top floors
  const gap = (x0, x1, floors) => {
    const w = x1 - x0, cx = (x0 + x1) / 2, h = floors * FLOOR;
    b.box(w, h, 0.3, dark, cx, h / 2, -3.5);
    for (let f = 1; f <= floors; f++) {
      const y = f * FLOOR, deep = f > floors - 3 ? 0 : (f % 3) * 1.3;
      b.box(w, 0.35, 8 - deep, slab, cx, y, 0.6 - deep / 2);
      if (f === floors) continue;
      b.box(w, 0.07, 0.07, fin, cx, y + 1.05, 4.5 - deep);
      b.box(w, 0.55, 0.05, steel, cx, y + 0.55, 4.5 - deep);
      if (f % 2) b.box(w * 0.55, 0.45, 0.5, green, cx + (f % 4 ? 1 : -1), y + 1.0, 4.2 - deep);
      b.box(1.3, 1.5, 0.1, paint(0xd8cfae, 'matte'), cx + ((f * 37) % 5) - 2, y + 1.3, -3.2); // lit doorway
    }
    const top = h, low = h - FLOOR * 3, z = 5;
    [top, low].forEach((y) => b.box(w, 0.45, 0.45, steel, cx, y, z));
    b.rod([x0, low, z], [cx, top, z], 0.2, steel); b.rod([cx, top, z], [x1, low, z], 0.2, steel);
    b.rod([cx, top, z], [cx, low, z], 0.14, steel); b.rod([x0, top, z], [cx, low, z], 0.12, steel); b.rod([cx, low, z], [x1, top, z], 0.12, steel);
    [-1, 1].forEach((s) => b.box(0.6, h, 0.6, slab, cx + s * (w / 2 - 0.6), h / 2, 3.6));
  };

  block(-30, -26, -8, 3, 12, 1);
  block(-26, -15, -8, 8, 13, 2);
  gap(-15, -6, 11);
  block(-6, 0, -8, 7, 12, 1);
  block(0, 4, -8, 3, 12, 1);
  gap(4, 11, 11);
  const h = block(11, 22, -8, 8, 13, 2);
  block(22, 27, -8, 4, 12, 1);
  block(27, 31, -8, 0, 12, 1);

  // UIU in red tube letters over the top three floors of the right tower
  const y0 = h - FLOOR * 2.05, z = 8.75;
  b.box(10.1, FLOOR * 2.75, 0.25, paint(0x3a3634, 'matte'), 16.5, y0, z - 0.18);
  const U = (x) => {
    const r = 1.05, t = 2.3, pts = [[x - r, t], [x - r, -1.2]];
    for (let i = 1; i < 8; i++) { const a = Math.PI + (i / 8) * Math.PI; pts.push([x + Math.cos(a) * r, -1.2 + Math.sin(a) * r]); }
    pts.push([x + r, -1.2], [x + r, t]);
    for (let i = 1; i < pts.length; i++) b.rod([pts[i - 1][0], y0 + pts[i - 1][1], z + 0.2], [pts[i][0], y0 + pts[i][1], z + 0.2], 0.4, neon);
    pts.slice(1, -1).forEach(([px, py]) => b.mesh(new THREE.SphereGeometry(0.4, 7, 5), neon, px, y0 + py, z + 0.2));
  };
  U(13.5); U(19.5);
  b.rod([16.5, y0 - 2.2, z + 0.2], [16.5, y0 + 2.3, z + 0.2], 0.4, neon);

  // Lift head, water tanks and mast on the roof
  b.box(5, 4.2, 6, slab, 18.5, h + 2.1, -2); b.box(2.2, 7.5, 2.2, brickD, 22.6, h + 1.5, -4);
  b.box(4.4, 3, 5, slab, -20, h + 1.5, -3); b.box(3, 2.4, 3, slab, -2, 12 * FLOOR + 1.2, -3);
  [[-23, -3], [13.5, -3], [13.5, -5.6]].forEach(([x, zz]) => b.cyl(1, 1, 1.9, tank, x, h + 1.2, zz, 'y', 12));
  b.rod([18.5, h + 4, -2], [18.5, h + 10, -2], 0.08, steel);

  // Ground floor: deep shaded entrance, canopy and steps to the field
  b.box(26, FLOOR, 0.3, dark, -2, FLOOR / 2, 6.2);
  b.box(28, 0.45, 5, slab, -2, FLOOR + 0.1, 9.4);
  for (let x = -14; x <= 10; x += 4) b.box(0.5, FLOOR, 0.5, fin, x, FLOOR / 2, 11.4);
  for (let i = 0; i < 4; i++) b.box(30 + i * 1.6, 0.18, 1, slab, -2, 0.63 - i * 0.18, 12 + i * 0.8);
  return root;
}

// ---------------------------------------------------------------- buses
const ORANGE = '#f0601a', SILVER = '#b9b6b0', L = 10.6, W = 2.5;
let busAtlas = null;

function atlas() {
  if (busAtlas) return busAtlas;
  const text = (g, s, x, y, size, fill, weight = 800, font = LATIN, align = 'center', maxW) => {
    g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, x, y, maxW);
  };
  // Side panels run front to rear; `f` maps 0 = nose, 1 = tail for either side of the bus
  const side = (draw) => [1, -1].map((dir) => (g, w, h) => draw(g, w, h, (t) => (dir > 0 ? t : 1 - t) * w));
  const [coachL, coachR] = side((g, w, h, f) => {
    g.fillStyle = SILVER; g.fillRect(0, 0, w, h);
    const sweep = (col, a, c, d, e) => { // colour rising from the skirt at the nose to the full height at the tail
      g.fillStyle = col; g.beginPath(); g.moveTo(f(a), h); g.bezierCurveTo(f(a + 0.12), h * 0.92, f(c), h * 0.5, f(d), 0); g.lineTo(f(e), 0); g.lineTo(f(1), h * 0.45); g.lineTo(f(1), h); g.fill();
    };
    sweep('#ffb37a', 0.1, 0.17, 0.2, 1); sweep(ORANGE, 0.13, 0.19, 0.225, 1);
    g.fillStyle = ORANGE; g.fillRect(Math.min(f(0.5), f(1)), 0, w * 0.5, h * 0.6);
    g.strokeStyle = '#d9d6cf'; g.lineWidth = 9; g.beginPath(); g.moveTo(f(0.42), h * 0.98); g.bezierCurveTo(f(0.62), h * 0.95, f(0.85), h * 0.7, f(1), h * 0.42); g.stroke();
    text(g, 'UNITED INTERNATIONAL UNIVERSITY', f(0.69), h * 0.24, 40, '#2b2320', 800, LATIN, 'center', w * 0.56);
  });
  const [shuttleL, shuttleR] = side((g, w, h, f) => {
    g.fillStyle = ORANGE; g.fillRect(0, 0, w, h);
    [['#6f7a78', 0.5], ['#f4f1ea', 0.64], ['#aab3b0', 0.8]].forEach(([col, y]) => { // three ribbons curling up at the tail
      g.strokeStyle = col; g.lineWidth = h * 0.13; g.beginPath(); g.moveTo(f(0), h * y); g.bezierCurveTo(f(0.4), h * (y + 0.32), f(0.78), h * (y + 0.18), f(0.985), -h * 0.1); g.stroke();
    });
    const cx = f(0.56);
    text(g, 'UNITED INTERNATIONAL UNIVERSITY', cx, h * 0.17, 33, '#ffffff', 800, LATIN, 'center', w * 0.56);
    text(g, 'QUEST FOR EXCELLENCE', cx, h * 0.37, 21, '#ffe3cf', 700);
  });
  busAtlas = new Atlas(1024, {
    coachL: [0, 0, 1024, 128, coachL], coachR: [0, 128, 1024, 128, coachR],
    shuttleL: [0, 256, 1024, 128, shuttleL], shuttleR: [0, 384, 1024, 128, shuttleR],
    uiuDark: [0, 512, 256, 96, (g, w, h) => { g.fillStyle = SILVER; g.fillRect(0, 0, w, h); text(g, 'UIU', w / 2, h / 2 + 4, 84, '#1d1f22', 900); }],
    uiuWhite: [256, 512, 256, 96, (g, w, h) => { g.fillStyle = '#10151a'; g.fillRect(0, 0, w, h); text(g, 'UIU', w / 2, h / 2 + 4, 88, '#ffffff', 900); }],
    plateG: [512, 512, 192, 64, (g, w, h) => { g.fillStyle = '#12804a'; g.fillRect(0, 0, w, h); text(g, 'ঢাকা মেট্রো', w / 2, 20, 24, '#fff', 700, BN); text(g, 'ইউআইইউ ০১', w / 2, 46, 26, '#fff', 700, BN); }],
    plateW: [704, 512, 192, 64, (g, w, h) => { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); text(g, 'ঢাকা মেট্রো', w / 2, 20, 24, '#14181c', 700, BN); text(g, 'ইউআইইউ ০২', w / 2, 46, 26, '#14181c', 700, BN); }],
    card: [896, 512, 128, 64, (g, w, h) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); text(g, 'UIU শাটল', w / 2, h / 2, 26, '#23282d', 700, BN); }]
  });
  return busAtlas;
}

/** Nose towards -Z, on the ground. type: 'coach' (silver and orange) or 'shuttle' (all orange) */
export function createUiuBus(type) {
  const g = new THREE.Group(), b = new Builder(g, { plain: true, atlas: atlas() });
  const coach = type === 'coach', F = -L / 2;
  const skin = paint(coach ? 0xd2cfc8 : 0xf2641a), glass = paint(0x0d1216), black = paint(0x15181b, 'matte'), chrome = paint(0xd5d9dc, 'chrome');
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.6 }), amber = paint(0xf29a1f), red = paint(0xc2201c);

  // Shell: rounded body, slightly narrower roof
  b.box(W, 1.5, L, skin, 0, 1.2, 0, 0, 0, 0, 0.12);
  b.box(W - 0.04, 1.35, L - 0.06, skin, 0, 2.35, 0.02, 0, 0, 0, 0.16);
  b.box(W - 0.3, 0.2, L - 0.5, skin, 0, 3.06, 0.05, 0, 0, 0, 0.09);
  b.box(W - 0.2, 0.3, L - 0.7, black, 0, 0.42, 0);

  [-1, 1].forEach((s) => {
    const x = s * (W / 2 + 0.012), ry = (s * Math.PI) / 2, name = type + (s < 0 ? 'L' : 'R');
    b.art(name, L - 0.3, 1.18, x, 1.16, 0, ry);
    // Glass runs in one dark band, split by thin pillars
    const from = coach ? F + 0.55 : F + 0.95, to = -F - 0.4, n = 7, step = (to - from) / n;
    b.box(0.05, 0.98, to - from, black, s * (W / 2 - 0.005), 2.27, (from + to) / 2);
    for (let i = 0; i < n; i++) {
      b.box(0.03, 0.86, step - 0.09, glass, s * (W / 2 + 0.02), 2.27, from + step * (i + 0.5));
      if (!coach || i > 1) b.box(0.02, 0.03, step - 0.09, chrome, s * (W / 2 + 0.04), 2.48, from + step * (i + 0.5));
    }
    // Wheels under dark arches
    [F + 2.15, -F - 2.6].forEach((z) => {
      b.cyl(0.66, 0.66, 0.06, black, s * (W / 2 - 0.005), 0.62, z, 'x', 20);
      b.cyl(0.5, 0.5, 0.3, paint(0x191a1c, 'rubber'), s * (W / 2 - 0.09), 0.5, z, 'x', 20);
      b.cyl(0.3, 0.33, 0.05, paint(coach ? 0x2a2c2e : 0xb9bdc0, 'steel'), s * (W / 2 + 0.07), 0.5, z, 'x', 14);
      b.cyl(0.11, 0.11, 0.08, chrome, s * (W / 2 + 0.09), 0.5, z, 'x', 8);
    });
    // Drooping mirrors
    const mx = s * (W / 2 + 0.24), arm = coach ? paint(0x9a9893) : black;
    b.tube([[s * (W / 2 - 0.15), 2.86, F + 0.12], [mx, 2.9, F - 0.18], [mx, 2.6, F - 0.24]], 0.035, arm);
    b.box(0.2, 0.52, 0.13, arm, mx, 2.3, F - 0.24, 0, 0, 0, 0.05);
    b.box(0.16, 0.44, 0.02, chrome, mx, 2.3, F - 0.165);
    // Lamp cluster
    const hy = coach ? 0.9 : 0.86;
    b.box(0.62, 0.24, 0.08, black, s * 0.86, hy, F - 0.03);
    [0.7, 0.9].forEach((q) => b.box(0.17, 0.17, 0.05, lamp, s * q, hy, F - 0.07, 0, 0, 0, 0.04));
    b.box(0.13, 0.17, 0.05, amber, s * 1.09, hy, F - 0.07);
    b.cyl(0.075, 0.075, 0.05, lamp, s * 0.92, 0.56, F - 0.14, 'z', 12);
    // Tail lamps
    b.box(0.18, 0.6, 0.06, red, s * 1.08, 1.15, -F + 0.02); b.box(0.18, 0.18, 0.06, amber, s * 1.08, 1.58, -F + 0.02);
  });

  // Folding door behind the front axle line on the left
  const dz = coach ? F + 3.4 : F + 0.62, dw = coach ? 0.95 : 0.7;
  b.box(0.05, 2.15, dw, coach ? paint(0x9d9a94) : skin, -W / 2 - 0.02, 1.65, dz);
  [-1, 1].forEach((s) => b.box(0.05, 1.8, dw * 0.38, glass, -W / 2 - 0.035, 1.72, dz + s * dw * 0.23));

  // Windscreen: one curved sheet, wipers, name and destination card
  const y0 = coach ? 1.42 : 1.4, y1 = 2.9, bow = (u) => 0.13 * (1 - (2 * u - 1) ** 2);
  b.sheet((u, v) => [(0.5 - u) * (W - 0.16), y0 + (y1 - y0) * v, F - 0.03 - bow(u) + v * v * 0.05], 10, 4, glass);
  [-0.7, 0.25].forEach((x) => b.rod([x, y0 + 0.05, F - 0.17], [x + 0.6, y0 + 0.42, F - 0.19], 0.014, black));
  const face = (name, w, h, x, y, z) => b.art(name, w, h, x, y, z, Math.PI);
  if (coach) {
    face('uiuDark', 0.66, 0.24, 0, 1.24, F - 0.03);
    b.box(W - 0.2, 0.1, 0.06, paint(0xf0601a), 0, 1.06, F - 0.02);
    b.box(W + 0.03, 0.42, 0.26, skin, 0, 0.54, F - 0.02, 0, 0, 0, 0.09);
    b.box(1.1, 0.16, 0.04, black, 0, 0.86, F - 0.03); b.box(1.0, 0.14, 0.04, black, 0, 0.42, F - 0.16);
    face('plateG', 0.5, 0.17, 0, 0.62, F - 0.16);
    b.box(1.7, 0.2, 4.6, skin, 0, 3.22, 0.4, 0, 0, 0, 0.09);
  } else {
    face('uiuWhite', 0.72, 0.27, 0, 2.66, F - 0.165);
    face('card', 0.42, 0.21, 0.35, 1.62, F - 0.19);
    b.cyl(0.15, 0.15, 0.04, chrome, 0, 1.14, F - 0.02, 'z', 20); b.cyl(0.11, 0.11, 0.05, black, 0, 1.14, F - 0.025, 'z', 20); b.box(0.2, 0.05, 0.05, chrome, 0, 1.14, F - 0.03);
    b.box(W + 0.03, 0.44, 0.28, skin, 0, 0.54, F - 0.02, 0, 0, 0, 0.1);
    b.box(1.15, 0.14, 0.04, black, 0, 0.83, F - 0.03); b.box(1.1, 0.16, 0.04, black, 0, 0.44, F - 0.17);
    face('plateW', 0.5, 0.17, 0, 0.97, F - 0.05);
    for (let i = 0; i < 5; i++) b.box(0.24, 0.035, 0.03, black, -0.7 + i * 0.35, 3.0, F + 0.1);
    b.box(1.75, 0.26, 3.4, skin, 0, 3.24, -1.4, 0, 0, 0, 0.12); for (let i = 0; i < 6; i++) b.box(1.3, 0.03, 0.12, black, 0, 3.375, -2.5 + i * 0.44);
  }
  // Rear window and bumper
  b.box(W - 0.5, 0.8, 0.05, glass, 0, 2.3, -F + 0.02);
  b.box(W + 0.02, 0.36, 0.2, coach ? skin : black, 0, 0.5, -F, 0, 0, 0, 0.08);
  return g;
}

/** Both buses in the roadside bay, noses angled to oncoming traffic, with students waiting */
export function parkUiuBuses(root, x) {
  const put = (type, z) => { const o = createUiuBus(type); o.position.set(x, 0, z); o.rotation.y = Math.PI + 0.16; root.add(o); };
  put('coach', 29.5); put('shuttle', 14);
  const b = new Builder(root, { lite: true });
  b.person(x + 2.7, 0, 36.4, { top: 0x2f8f86, low: 0x1b1d22, ry: 1.9 });
  b.person(x + 2.0, 0, 37.2, { top: 0x27324f, low: 0x15171c, ry: -0.9 });
  b.person(x + 3.2, 0, 8.4, { top: 0xd9d4c4, low: 0x2b3f66, ry: -1.2 });
}
