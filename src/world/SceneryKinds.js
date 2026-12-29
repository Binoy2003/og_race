// ==========================================
// OG_RACE - INSTANCED SCENERY PROTOTYPES
// Each prototype is modelled once and drawn hundreds of times per frame.
// ==========================================

import * as THREE from 'three';
import { collapse, registerNightMaterial } from '../render/bake.js';
import { createFoliageMaterial } from '../render/GroundMaterials.js';
import { world } from '../render/worldShader.js';

const rand = (a, b) => a + Math.random() * (b - a);

function canvasTexture(w, h, paint, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  Object.assign(t, opts);
  return t;
}

// ---------- Leaf atlas: [leaf spray | palm frond] / [grass | mustard flowers] ----------
function foliageAtlas(size) {
  return canvasTexture(size, size, (g, S) => {
    const q = S / 2;
    const leaf = (x, y, len, wid, ang, col) => {
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(len * 0.5, -wid, len, 0);
      g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill();
      g.strokeStyle = 'rgba(210,225,150,0.35)'; g.lineWidth = Math.max(1, S / 900);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.9, 0); g.stroke();
      g.restore();
    };
    const green = (l, s = 45) => `hsl(${rand(78, 108)},${s}%,${l}%)`;

    // Leaf spray
    g.save(); g.beginPath(); g.rect(0, 0, q, q); g.clip();
    for (let i = 0; i < 210; i++) {
      const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * q * 0.40;
      leaf(q / 2 + Math.cos(a) * r, q / 2 + Math.sin(a) * r, rand(0.09, 0.15) * q, 0.034 * q, a + rand(-1, 1), green(20 + (i / 210) * 24));
    }
    g.restore();

    // Palm frond: rib along +U with drooping leaflets
    g.save(); g.beginPath(); g.rect(q, 0, q, q); g.clip();
    for (let i = 0; i < 62; i++) {
      const t = i / 62, x = q + q * (0.02 + t * 0.95), L = q * 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)), 0.6);
      [-1, 1].forEach((s) => leaf(x, q / 2, L, q * 0.017, s * (1.15 - t * 0.55), green(rand(24, 42), 42)));
    }
    g.fillStyle = '#8b8a45'; g.fillRect(q, q / 2 - q * 0.008, q, q * 0.016);
    g.restore();

    // Grass and paddy blades
    g.save(); g.beginPath(); g.rect(0, q, q, q); g.clip();
    for (let i = 0; i < 95; i++) {
      const x = rand(0.05, 0.95) * q, H = rand(0.45, 0.97) * q, lean = rand(-0.16, 0.16) * q, w = rand(0.008, 0.017) * q;
      const gr = g.createLinearGradient(0, S, 0, S - H);
      gr.addColorStop(0, `hsl(${rand(80, 100)},40%,17%)`); gr.addColorStop(1, `hsl(${rand(66, 92)},48%,${rand(38, 54)}%)`);
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - w, S);
      g.quadraticCurveTo(x + lean * 0.3, S - H * 0.6, x + lean, S - H);
      g.quadraticCurveTo(x + lean * 0.3 + w, S - H * 0.6, x + w, S); g.fill();
    }
    g.restore();

    // Flowering stalks
    g.save(); g.beginPath(); g.rect(q, q, q, q); g.clip();
    for (let i = 0; i < 44; i++) {
      const x = q + rand(0.08, 0.92) * q, H = rand(0.5, 0.9) * q, lean = rand(-0.1, 0.1) * q;
      g.strokeStyle = green(28); g.lineWidth = q * 0.011;
      g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - H * 0.5, x + lean, S - H); g.stroke();
      leaf(x, S - H * rand(0.2, 0.5), q * 0.13, q * 0.02, rand(-2.6, -0.5), green(30));
      for (let k = 0; k < 11; k++) {
        g.fillStyle = `hsl(${rand(46, 55)},96%,${rand(48, 62)}%)`;
        g.beginPath(); g.arc(x + lean + rand(-0.035, 0.035) * q, S - H + rand(-0.03, 0.11) * q, q * rand(0.011, 0.02), 0, 7); g.fill();
      }
    }
    g.restore();
  });
}

const UVQ = { leaf: [0, 0.5], frond: [0.5, 0.5], grass: [0, 0], flower: [0.5, 0] };

// Foliage geometry accumulator
class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(verts, normals, quadrant, shade) {
    const b = this.p.length / 3, [u0, v0] = UVQ[quadrant];
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 4; k++) {
      this.p.push(...verts[k]); this.n.push(...normals[k]);
      this.u.push(u0 + 0.004 + uv[k][0] * 0.492, v0 + 0.004 + uv[k][1] * 0.492);
      this.c.push(shade[0], shade[1], shade[2]);
    }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Randomly tilted card on a puffy crown; normals point away from the crown centre
  puff(cx, cy, cz, size, ox, oy, oz, shade) {
    const e = new THREE.Euler(rand(-0.9, 0.9), rand(0, 6.28), rand(-0.6, 0.6));
    const verts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
      const v = new THREE.Vector3(x * size, y * size, 0).applyEuler(e);
      return [v.x + cx, v.y + cy, v.z + cz];
    });
    const normals = verts.map(([x, y, z]) => new THREE.Vector3(x - ox, (y - oy) * 1.1 + 0.3, z - oz).normalize().toArray());
    this.quad(verts, normals, 'leaf', shade);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

const std = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (g, w, h, d, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); g.add(m); return m;
};

function curvedTrunk(height, bend, r0, r1, sides) {
  const curve3 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(bend * 0.25, height * 0.4, 0), new THREE.Vector3(bend, height, 0)
  ]);
  const g = new THREE.TubeGeometry(curve3, 7, 1, sides, false);
  const P = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const t = Math.floor(i / (sides + 1)) / 7;
    curve3.getPointAt(t, c);
    const r = THREE.MathUtils.lerp(r0, r1, t) * (1 + (Math.floor(i / (sides + 1)) % 2) * 0.05);
    P.setXYZ(i, c.x + (P.getX(i) - c.x) * r, c.y + (P.getY(i) - c.y) * r, c.z + (P.getZ(i) - c.z) * r);
  }
  g.computeVertexNormals();
  return g;
}

function palm(height, bend) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(curvedTrunk(height, bend, 0.24, 0.13, 7), std(0x8d7862)));
  for (let i = 0; i < 6; i++) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), std(i % 2 ? 0x6f7d2a : 0x8a6a35));
    n.position.set(bend + Math.cos(i * 1.05) * 0.24, height - 0.22, Math.sin(i * 1.05) * 0.24);
    g.add(n);
  }
  const cards = new Cards();
  const fronds = 17;
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.399, lift = 1.0 - (f / fronds) * 1.35, L = rand(2.9, 3.7), W = 0.85;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), sideV = new THREE.Vector3(-dir.z, 0, dir.x);
    const pts = [];
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      pts.push(new THREE.Vector3(bend, height, 0).addScaledVector(dir, L * t * (1 - 0.16 * t)).add(new THREE.Vector3(0, lift * L * 0.62 * t - L * 0.95 * t * t * (0.75 + 0.2 * (1 - lift)), 0)));
    }
    const sh = rand(0.75, 1.15), shade = f > 14 ? [1.5 * sh, 1.1 * sh, 0.6 * sh] : [sh, sh, sh];
    for (let s = 0; s < 4; s++) {
      const p0 = pts[s], p1 = pts[s + 1];
      [-1, 1].forEach((sd) => { // two half-cards folded along the rib
        const e = sideV.clone().multiplyScalar(sd * W).add(new THREE.Vector3(0, -0.28, 0));
        const b = cards.p.length / 3, [u0, v0] = UVQ.frond;
        [[p0, 0, s / 4], [p1, 0, (s + 1) / 4], [p1, 1, (s + 1) / 4], [p0, 1, s / 4]].forEach(([p, k, t]) => {
          const q = p.clone().addScaledVector(e, k);
          cards.p.push(q.x, q.y, q.z);
          const n = new THREE.Vector3(0, 1, 0).addScaledVector(sideV, sd * 0.35).addScaledVector(dir, 0.3).normalize();
          cards.n.push(n.x, n.y, n.z);
          cards.u.push(u0 + t * 0.496, v0 + 0.25 + k * sd * 0.245);
          cards.c.push(...shade);
        });
        cards.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
      });
    }
  }
  return { solid: g, cards: cards.geometry() };
}

function broadleaf(height, spread, density, tint) {
  const g = new THREE.Group();
  const bark = std(0x5b4a3a);
  g.add(new THREE.Mesh(curvedTrunk(height * 0.62, rand(-0.5, 0.5), 0.34, 0.16, 7), bark));
  const cards = new Cards();
  const lobes = [[0, height * 0.80, 0, spread]];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + rand(-0.3, 0.3), r = spread * rand(0.55, 0.8);
    lobes.push([Math.cos(a) * r, height * rand(0.56, 0.78), Math.sin(a) * r, spread * rand(0.5, 0.7)]);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, r * 1.4, 5), bark);
    br.position.set(Math.cos(a) * r * 0.5, height * 0.56, Math.sin(a) * r * 0.5);
    br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    g.add(br);
  }
  lobes.forEach(([x, y, z, r]) => {
    const n = Math.round(density * r);
    for (let k = 0; k < n; k++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(r * rand(0.62, 1));
      v.y *= 0.72;
      const s = (0.55 + 0.45 * THREE.MathUtils.clamp((v.y / r + 0.7), 0, 1)) * rand(0.85, 1.15); // fake ambient occlusion
      cards.puff(x + v.x, y + v.y, z + v.z, r * rand(0.34, 0.5), x, y - r * 0.3, z, tint.map((c) => c * s));
    }
  });
  return { solid: g, cards: cards.geometry() };
}

function bamboo() {
  const g = new THREE.Group(), cards = new Cards();
  for (let i = 0; i < 11; i++) {
    const a = rand(0, 6.28), H = rand(6, 9.5), lean = rand(0.5, 2.6), r = rand(0, 0.7);
    const culm = new THREE.Mesh(curvedTrunk(H, lean, 0.06, 0.02, 4), std(i % 3 ? 0x6e8a3a : 0x9a9148, 0.45));
    culm.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); culm.rotation.y = -a;
    g.add(culm);
    for (let k = 0; k < 8; k++) {
      const t = rand(0.4, 1), off = lean * t * t;
      cards.puff(Math.cos(a) * (r + off) + rand(-0.4, 0.4), H * t, Math.sin(a) * (r + off) + rand(-0.4, 0.4), rand(0.5, 0.9), 0, H * 0.4, 0, [1.12, 1.15, 0.8].map((c) => c * rand(0.75, 1.1)));
    }
  }
  return { solid: g, cards: cards.geometry() };
}

function banana() {
  const g = new THREE.Group(), cards = new Cards();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 2.3, 7), std(0x8a8f4e, 0.7));
  trunk.position.y = 1.1; g.add(trunk);
  const leafMat = std(0x4f8a2a, 0.45); leafMat.side = THREE.DoubleSide;
  for (let i = 0; i < 9; i++) {
    const geo = new THREE.PlaneGeometry(2.5, 0.62, 6, 2);
    const P = geo.attributes.position;
    for (let k = 0; k < P.count; k++) {
      const t = (P.getX(k) + 1.25) / 2.5, w = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1));
      const y = P.getY(k) * Math.pow(w, 0.6);
      P.setXYZ(k, t * 2.35, 1.25 * t - 1.55 * t * t + Math.abs(y) * 0.5, y);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, leafMat);
    m.position.y = 2.15; m.rotation.y = i * 2.399; m.scale.setScalar(rand(0.75, 1.1));
    g.add(m);
  }
  return { solid: g, cards: null };
}

function tuft(quadrant, w, h, blades = 3) {
  const c = new Cards();
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI, x = Math.cos(a) * w, z = Math.sin(a) * w;
    const up = [0, 1, 0], base = 0.6;
    c.quad([[-x, -0.05, -z], [x, -0.05, z], [x, h, z], [-x, h, -z]], [up, up, up, up], quadrant, [base + 0.35, base + 0.35, base + 0.3]);
  }
  return c.geometry();
}

function bush(r, tint, flat = 0.7) {
  const c = new Cards();
  for (let i = 0; i < 16; i++) {
    const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y);
    const s = rand(0.7, 1.1) * (0.6 + 0.4 * v.y);
    c.puff(v.x * r * 0.6, v.y * r * flat, v.z * r * 0.6, r * 0.55, 0, 0, 0, tint.map((t) => t * s));
  }
  return c.geometry();
}

// ---------- Town ----------
const SIGNS = [
  ['মায়ের দোয়া স্টোর', '#b91c1c', '#fff7d6'], ['ভাই ভাই হোটেল', '#facc15', '#7f1d1d'], ['বিসমিল্লাহ ফার্মেসী', '#047857', '#ffffff'],
  ['রহিম টেলিকম', '#1d4ed8', '#fef08a'], ['ঢাকা বিরিয়ানি হাউজ', '#c2410c', '#fff3c4'], ['নিউ ফ্যাশন কর্নার', '#a21caf', '#ffffff'],
  ['পদ্মা মিষ্টান্ন ভান্ডার', '#fef3c7', '#b45309'], ['চা ঘর', '#14532d', '#fde68a'], ['জনতা হার্ডওয়্যার', '#0f766e', '#ffffff'],
  ['সোনালী জুয়েলার্স', '#111827', '#fbbf24'], ['কম্পিউটার কম্পোজ', '#0369a1', '#ffffff'], ['গ্রামীণ মুদি দোকান', '#15803d', '#fefce8']
];

function signAtlas() {
  return canvasTexture(1024, 768, (g) => {
    SIGNS.forEach(([text, bg, fg], i) => {
      const x = (i % 3) * 341, y = Math.floor(i / 3) * 192, w = 341, h = 192;
      const gr = g.createLinearGradient(x, y, x, y + h);
      gr.addColorStop(0, bg); gr.addColorStop(1, bg);
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + h * 0.72, w, h * 0.28);
      g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 60; g.font = `bold ${fs}px "Hind Siliguri","Nirmala UI","Noto Sans Bengali",sans-serif`;
      while (g.measureText(text).width > w - 40 && fs > 18) { fs -= 3; g.font = `bold ${fs}px "Hind Siliguri","Nirmala UI","Noto Sans Bengali",sans-serif`; }
      g.fillText(text, x + w / 2, y + h * 0.42);
      g.font = 'bold 21px sans-serif';
      g.fillText('প্রোঃ মোঃ আলম  •  ০১৭১২-৩৪৫', x + w / 2, y + h * 0.85, w - 40);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,30,20,${rand(0.02, 0.1)})`; g.fillRect(x + rand(0, w), y + rand(0, h), rand(2, 30), rand(1, 8)); }
    });
  });
}

// Facade tile = 4 bays x 4 floors; the matching emissive map lights random rooms
function facadePair() {
  const lit = [];
  for (let i = 0; i < 16; i++) lit.push(Math.random() < 0.55 ? (Math.random() < 0.7 ? `hsl(38,85%,${rand(50, 68)}%)` : `hsl(200,50%,${rand(60, 75)}%)`) : null);
  const S = 512, c = S / 4;
  const each = (fn) => { for (let i = 0; i < 16; i++) fn((i % 4) * c, Math.floor(i / 4) * c, i); };
  const map = canvasTexture(S, S, (g) => {
    g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '70,60,45' : '255,250,240'},${rand(0.02, 0.08)})`; g.fillRect(rand(0, S), rand(0, S), rand(2, 26), rand(4, 60)); }
    each((x, y, i) => {
      g.fillStyle = '#a89f8d'; g.fillRect(x, y + c - 9, c, 9);
      g.fillStyle = 'rgba(40,32,24,0.28)'; g.fillRect(x, y, c, 6);
      const door = i % 4 === 1, wx = x + 26, ww = c - 52, wy = y + (door ? 30 : 38), wh = door ? c - 40 : 56;
      g.fillStyle = '#6d6558'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      const gl = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      gl.addColorStop(0, '#5b7080'); gl.addColorStop(0.5, '#28343d'); gl.addColorStop(1, '#1a2228');
      g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
      g.strokeStyle = '#3f3a33'; g.lineWidth = 3;
      for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(wx + (ww * k) / 5, wy); g.lineTo(wx + (ww * k) / 5, wy + wh); g.stroke(); }
      g.fillStyle = 'rgba(60,50,38,0.30)'; g.fillRect(wx + rand(0, 20), wy + wh + 5, rand(5, 16), rand(12, 28)); // rain streak
      if (Math.random() < 0.3) { g.fillStyle = '#e8e6e0'; g.fillRect(wx + ww - 4, wy + wh - 18, 26, 18); g.fillStyle = '#8a8a86'; g.fillRect(wx + ww, wy + wh - 14, 18, 10); }
      if (Math.random() < 0.35) ['#b8413a', '#3b6ea8', '#d9a441', '#f3efe6'].forEach((col, k) => { g.fillStyle = col; g.fillRect(x + 12 + k * 14, y + c - 38, 11, 22); });
    });
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const emissive = canvasTexture(S, S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    each((x, y, i) => {
      if (!lit[i]) return;
      const door = i % 4 === 1, wx = x + 26, ww = c - 52, wy = y + (door ? 30 : 38), wh = door ? c - 40 : 56;
      g.fillStyle = lit[i]; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(0,0,0,0.55)'; for (let k = 1; k < 5; k++) g.fillRect(wx + (ww * k) / 5 - 1, wy, 3, wh);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(wx, wy, ww * rand(0.1, 0.4), wh);
    });
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  return { map, emissive };
}

function signPlane(g, mat, idx, w, h, x, y, z) {
  const geo = new THREE.PlaneGeometry(w, h), U = geo.attributes.uv;
  const cx = idx % 3, cy = Math.floor(idx / 3);
  for (let i = 0; i < U.count; i++) U.setXY(i, (cx + 0.01 + U.getX(i) * 0.98) * (341 / 1024), 1 - (cy + 1 - (0.01 + U.getY(i) * 0.98)) * 0.25);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); g.add(m);
  return m;
}

function facadeWall(g, mat, w, h, x, y, z, ry) {
  const geo = new THREE.PlaneGeometry(w, h), U = geo.attributes.uv;
  const ox = Math.floor(rand(0, 4)) / 4;
  for (let i = 0; i < U.count; i++) U.setXY(i, ox + U.getX(i) * Math.max(1, Math.round(w / 3.1)) / 4, U.getY(i) * Math.round(h / 3.1) / 4);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
}

const GOODS = [0xc0392b, 0xd4a017, 0x2e7d4f, 0x2c5f9e, 0xe6e0d0, 0x8e44ad, 0xd35400];

// Row of three open-front shops; front faces +Z
function shopRow(signMat, glowMat, facadeMat, seed, upper) {
  const g = new THREE.Group();
  const wall = std([0xb9a68a, 0x9fb0a3, 0xb58d74, 0xa9a79c][seed % 4]), dark = std(0x4a4038), wood = std(0x6a4a30);
  const W = 12, D = 5.2, H = 3.3;
  box(g, W, H, 0.2, wall, 0, H / 2, -D);
  box(g, W + 0.3, 0.22, D + 0.6, wall, 0, H + 0.1, -D / 2);
  box(g, W + 0.2, 0.24, D + 1.6, std(0x8b857a), 0, 0.1, -D / 2 + 0.5);
  for (let i = 0; i <= 3; i++) box(g, 0.26, H, D, wall, -W / 2 + i * 4, H / 2, -D / 2);
  for (let s = 0; s < 3; s++) {
    const x = -4 + s * 4, closed = (seed + s) % 5 === 4;
    if (closed) {
      for (let k = 0; k < 9; k++) box(g, 3.7, 0.27, 0.08 + (k % 2) * 0.04, std(0x7f8a8c, 0.45, 0.8), x, 0.36 + k * 0.29, -0.3);
    } else {
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), glowMat);
      lamp.position.set(x, 1.65, -D + 0.6); g.add(lamp);
      for (let r = 0; r < 3; r++) {
        box(g, 3.5, 0.06, 0.6, wood, x, 0.85 + r * 0.72, -D + 1.0);
        for (let k = 0; k < 7; k++) box(g, rand(0.24, 0.42), rand(0.25, 0.5), 0.34, std(GOODS[(k + r * 3 + s + seed) % 7]), x - 1.5 + k * 0.5, 1.08 + r * 0.72, -D + 1.0);
      }
      box(g, 3.1, 0.85, 0.6, wood, x, 0.6, -0.75);
      for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), std(GOODS[(k + seed) % 7])); b.position.set(x - 1.1 + k * 0.55, 1.12, -0.75); g.add(b); }
    }
    const aw = box(g, 3.9, 0.06, 1.7, (seed + s) % 2 ? std(0x7d8b8f, 0.5, 0.75) : std([0x9d2f2a, 0x2a5d8f, 0x2f7a4a][s]), x, H - 0.35, 0.75);
    aw.rotation.x = 0.24;
    signPlane(g, signMat, (seed * 3 + s) % 12, 3.8, 1.05, x, H + 0.55, 0.36);
    box(g, 3.9, 1.15, 0.1, dark, x, H + 0.55, 0.29);
  }
  for (let f = 0; f < upper; f++) {
    const y = H + 0.2 + f * 3.1;
    facadeWall(g, facadeMat, W, 3.1, 0, y + 1.55, -0.6, 0);
    facadeWall(g, facadeMat, D - 0.6, 3.1, W / 2, y + 1.55, -D / 2 - 0.3, Math.PI / 2);
    facadeWall(g, facadeMat, D - 0.6, 3.1, -W / 2, y + 1.55, -D / 2 - 0.3, -Math.PI / 2);
    box(g, W + 0.4, 0.16, D + 0.2, dark, 0, y + 3.1, -D / 2);
  }
  if (!upper) box(g, 1.2, 1.1, 1.2, std(0x1b1b1b, 0.6), 3.6, H + 0.75, -3.4); // Gazi water tank
  return g;
}

function tower(facadeMat, w, d, floors, signMat, seed) {
  const g = new THREE.Group(), h = floors * 3.1;
  facadeWall(g, facadeMat, w, h, 0, h / 2, 0, 0);
  facadeWall(g, facadeMat, d, h, w / 2, h / 2, -d / 2, Math.PI / 2);
  facadeWall(g, facadeMat, d, h, -w / 2, h / 2, -d / 2, -Math.PI / 2);
  const con = std(0xaaa397);
  box(g, w + 0.3, 0.3, d + 0.3, con, 0, h, -d / 2);
  [[0, 0.1, w, 0.15], [0, -d, w, 0.15]].forEach(([x, z, ww, dd]) => box(g, ww, 0.9, dd, con, x, h + 0.5, z));
  [-1, 1].forEach((s) => box(g, 0.15, 0.9, d, con, (s * w) / 2, h + 0.5, -d / 2));
  box(g, 3, 2.5, 3, con, w * 0.22, h + 1.3, -d * 0.6);
  box(g, 1.4, 1.3, 1.4, std(0x151515, 0.6), -w * 0.25, h + 0.9, -d * 0.5);
  for (let f = 1; f < floors; f++) {
    if ((f + seed) % 4 === 3) continue;
    [-w * 0.27, w * 0.27].forEach((x) => {
      box(g, w * 0.27, 0.14, 1.15, con, x, f * 3.1, 0.55);
      for (let k = 0; k <= 6; k++) box(g, 0.05, 0.85, 0.05, std(0x4d4a45), x - w * 0.13 + (k / 6) * w * 0.26, f * 3.1 + 0.5, 1.08);
      box(g, w * 0.27, 0.06, 0.07, std(0x4d4a45), x, f * 3.1 + 0.95, 1.08);
    });
  }
  // Rebar left standing on the roof for the next floor, as everywhere in Bangladesh
  for (let k = 0; k < 6; k++) box(g, 0.05, 1.3, 0.05, std(0x7a4a2c, 0.7, 0.5), -w / 2 + 0.4 + (k % 3) * 0.2, h + 1.2, -0.4 - Math.floor(k / 3) * 0.2);
  signPlane(g, signMat, seed % 12, Math.min(w * 0.7, 7), 1.7, 0, 4.0, 1.25);
  box(g, Math.min(w * 0.7, 7) + 0.1, 1.8, 0.1, std(0x33302c), 0, 4.0, 1.18);
  return g;
}

function tinHouse(v) {
  const g = new THREE.Group();
  const wall = std([0xa8834f, 0x5d8a86, 0x9c6b4a][v]), tin = std([0x9aa3a6, 0x8a5a3c, 0xa3a9a6][v], 0.42, 0.85), post = std(0x5a4330);
  box(g, 7.4, 0.5, 5.6, std(0x7a6048), 0, 0.2, 0);
  box(g, 6.4, 2.5, 3.6, wall, 0, 1.65, -0.5);
  for (let i = 0; i < 14; i++) box(g, 0.05, 2.5, 0.05, post, -3.1 + i * 0.48, 1.65, 1.32);
  box(g, 1.0, 1.9, 0.08, std(0x3d2a1c), 0, 1.4, 1.36);
  [-2, 2].forEach((x) => box(g, 0.9, 0.8, 0.08, std(0x2f4a40), x, 1.8, 1.36));
  [-1, 1].forEach((s) => {
    for (let k = 0; k < 18; k++) { // corrugation
      const r = box(g, 0.44, 0.05 + (k % 2) * 0.05, 3.3, tin, -3.74 + k * 0.44, 3.55, s * 1.35 - 0.1);
      r.rotation.x = s * 0.5;
    }
  });
  [-3, -1, 1, 3].forEach((x) => box(g, 0.12, 2.4, 0.12, post, x, 1.5, 2.4));
  return g;
}

function person(kind, colors) {
  const g = new THREE.Group();
  const skin = std([0x8a5a3a, 0x75482d, 0x9c6a45][kind % 3], 0.7), top = std(colors[0]), low = std(colors[1]), hair = std(0x15110f, 0.6);
  const cap = (r, l, mat, x, y, z, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 2, 7), mat);
    m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m;
  };
  const sari = kind === 3 || kind === 4, lungi = kind === 1, stride = [0.28, 0.1, 0, 0.1, 0.05][kind];
  if (sari || lungi) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, sari ? 0.27 : 0.23, 0.86, 10), low);
    skirt.position.y = 0.5; g.add(skirt);
  } else {
    cap(0.075, 0.66, low, -0.09, 0.44, 0, stride); cap(0.075, 0.66, low, 0.09, 0.44, 0, -stride);
  }
  const torso = cap(0.165, 0.34, top, 0, 1.13, 0); torso.scale.set(1.15, 1, 0.78);
  cap(0.05, 0.46, top, -0.235, 1.12, 0, -stride * 1.4, -0.1); cap(0.05, 0.46, top, 0.235, 1.12, 0, stride * 1.4, 0.1);
  [-1, 1].forEach((s) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), skin); h.position.set(s * 0.26, 0.83, s * stride * 0.4); g.add(h); });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 7), skin); neck.position.y = 1.46; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skin); head.scale.set(0.92, 1.15, 1); head.position.y = 1.62; g.add(head);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.124, 10, 7, 0, 6.3, 0, 1.6), sari ? low : hair); hr.position.set(0, 1.645, -0.012); hr.rotation.x = -0.3; hr.scale.set(0.95, 1.12, 1.04); g.add(hr);
  if (sari) { const a = box(g, 0.12, 0.95, 0.05, low, -0.1, 1.05, -0.17); a.rotation.z = 0.25; }
  shoes(g);
  return g;
}
function shoes(g) { [-0.09, 0.09].forEach((x) => box(g, 0.09, 0.06, 0.24, std(0x2a211b), x, 0.03, 0.04)); }

function lampPost() { // arm reaches towards -X
  const g = new THREE.Group(), steel = std(0x7f878a, 0.45, 0.8);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 8, 8), steel); pole.position.y = 4; g.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.4, 6), steel); arm.position.set(-1.1, 8.1, 0); arm.rotation.z = 1.42; g.add(arm);
  box(g, 0.9, 0.12, 0.3, std(0x3c4143, 0.5, 0.6), -2.4, 8.3, 0);
  box(g, 0.4, 0.8, 0.4, std(0x9a958a), 0, 0.3, 0);
  return g;
}

/** Left roadside, one chunk long: painted kerb stones and red-banded guide posts */
function verge() {
  const g = new THREE.Group(), white = std(0xe9e6dc, 0.7), black = std(0x1c1d1f, 0.75), red = std(0xc22a2a, 0.6);
  for (let i = 0; i < 40; i++) box(g, 0.24, 0.24, 1.46, i % 2 ? white : black, 0, 0.05, -29.25 + i * 1.5);
  for (let i = 0; i < 5; i++) {
    const z = -24 + i * 12;
    box(g, 0.17, 0.95, 0.17, white, -2.3, 0.42, z); box(g, 0.185, 0.2, 0.185, red, -2.3, 0.72, z); box(g, 0.22, 0.05, 0.22, white, -2.3, 0.92, z);
  }
  return g;
}
/** Lime-washed trunk base, as on highway trees */
function limeBand() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.42, 1.25, 9, 1, true), std(0xf1eee4, 0.9));
  m.position.y = 0.5; g.add(m);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.372, 0.378, 0.16, 9, 1, true), std(0xb5342c, 0.9)); r.position.y = 1.18; g.add(r);
  return g;
}

export function buildKinds({ props, tier, vehicleProtos }) {
  const atlas = foliageAtlas(tier.texSize >= 1024 ? 2048 : 1024);
  const leaves = createFoliageMaterial(atlas, { sway: 0.0022 });
  const grassMat = createFoliageMaterial(atlas, { grass: true });
  const signTex = signAtlas();
  const signMat = registerNightMaterial(new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, roughness: 0.55 }), 0.05, 1.5);
  signMat.userData.shared = true;
  const shopGlow = registerNightMaterial(new THREE.MeshStandardMaterial({ color: 0x8a6a48, emissive: 0xffa852, roughness: 0.9 }), 0.12, 2.1);
  shopGlow.userData.shared = true;
  const f = facadePair();
  const facadeMat = registerNightMaterial(new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, roughness: 0.82 }), 0, 1.7);
  facadeMat.userData.shared = true;

  const parts = (group, extra = [], cluster = 0) => {
    collapse(group, { usage: 'inst', cluster, oneSide: cluster ? THREE.DoubleSide : undefined });
    return group.children.map((m) => ({ geometry: m.geometry, material: m.material })).concat(extra);
  };
  const plant = ({ solid, cards }) => parts(solid, cards ? [{ geometry: cards, material: leaves }] : []);
  const onlyCards = (geometry, material) => [{ geometry, material }];

  // Glowing lamp head + soft volumetric cone, faded in at night
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const coneGeo = new THREE.PlaneGeometry(9, 8.4);
  coneGeo.translate(-2.4, 4.1, 0);
  const shaft = canvasTexture(128, 128, (g) => {
    const img = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const t = y / 127, half = 0.04 + t * 0.92, d = Math.abs(x / 63.5 - 1) / half;
      const v = 255 * Math.pow(Math.max(0, 1 - d * d), 1.6) * Math.pow(1 - t, 0.9) * Math.min(1, t * 14);
      img.data.set([v, v * 0.8, v * 0.52, 255], (y * 128 + x) * 4);
    }
    g.putImageData(img, 0, 0);
  });
  const coneMat = new THREE.MeshBasicMaterial({ map: shaft, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const headGeo = new THREE.BoxGeometry(0.75, 0.05, 0.24); headGeo.translate(-2.4, 8.22, 0);

  const wire = new THREE.Group();
  [-0.9, 0, 0.9].forEach((x) => {
    const c = new THREE.CatmullRomCurve3([-30, -15, 0, 15, 30].map((z) => new THREE.Vector3(x, 7.95 - (z === 0 ? 0 : Math.abs(z) === 30 ? 1.0 : 0.72), z)));
    wire.add(new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.018, 3, false), std(0x15181a)));
  });
  const pole = props.createElectricPole(); pole.add(wire);

  const mango = [0.82, 0.95, 0.75], krishna = [1.0, 1.05, 0.72];
  const kinds = {
    palmA: { parts: plant(palm(9.5, 1.5)), max: 6, reflect: true, shadow: true },
    palmB: { parts: plant(palm(7.4, -0.9)), max: 6, reflect: true, shadow: true },
    treeA: { parts: plant(broadleaf(8.5, 2.9, 17, mango)), max: 12, reflect: true, shadow: true },
    treeB: { parts: plant(broadleaf(11, 3.5, 15, krishna)), max: 7, reflect: true, shadow: true },
    bamboo: { parts: plant(bamboo()), max: 5, reflect: true },
    banana: { parts: plant(banana()), max: 9, reflect: true, shadow: true },
    bush: { parts: onlyCards(bush(1.0, [0.85, 0.98, 0.7]), leaves), max: 26, reflect: true },
    tea: { parts: onlyCards(bush(0.95, [0.72, 1.0, 0.55], 0.55), leaves), max: 200 },
    grass: { parts: onlyCards(tuft('grass', 0.55, 0.62), grassMat), max: Math.max(1, tier.grass), noScatter: true },
    paddy: { parts: onlyCards(tuft('grass', 0.8, 0.78), grassMat), max: Math.max(1, Math.round(tier.grass * 1.2)), noScatter: true },
    mustard: { parts: onlyCards(tuft('flower', 0.8, 0.95), grassMat), max: Math.max(1, Math.round(tier.grass * 1.2)), noScatter: true },
    houseA: { parts: parts(tinHouse(0)), max: 3, reflect: true, shadow: true },
    houseB: { parts: parts(tinHouse(1)), max: 3, reflect: true, shadow: true },
    houseC: { parts: parts(tinHouse(2)), max: 3, reflect: true, shadow: true },
    hay: { parts: parts(props.createHaystack()), max: 3, reflect: true },
    shopA: { parts: parts(shopRow(signMat, shopGlow, facadeMat, 0, 0)), max: 5, reflect: true, shadow: true },
    shopB: { parts: parts(shopRow(signMat, shopGlow, facadeMat, 1, 1)), max: 5, reflect: true, shadow: true },
    shopC: { parts: parts(shopRow(signMat, shopGlow, facadeMat, 2, 0)), max: 5, reflect: true, shadow: true },
    shopD: { parts: parts(shopRow(signMat, shopGlow, facadeMat, 3, 2)), max: 5, reflect: true, shadow: true },
    towerA: { parts: parts(tower(facadeMat, 12.4, 10, 5, signMat, 4)), max: 5, reflect: true, shadow: true },
    towerB: { parts: parts(tower(facadeMat, 15.5, 12, 8, signMat, 9)), max: 5, reflect: true, shadow: true },
    towerC: { parts: parts(tower(facadeMat, 9.3, 9, 11, signMat, 5)), max: 5, reflect: true, shadow: true },
    manA: { parts: parts(person(0, [0x2f6f9f, 0x2b2f3a])), max: 12, reflect: true, shadow: true },
    manB: { parts: parts(person(1, [0xe4dfd2, 0x3f6f4a])), max: 12, reflect: true, shadow: true },
    manC: { parts: parts(person(2, [0xb5472f, 0x4a4238])), max: 12, reflect: true, shadow: true },
    womanA: { parts: parts(person(3, [0x7a1f3d, 0xc2334d])), max: 9, reflect: true, shadow: true },
    womanB: { parts: parts(person(4, [0x1f5c4d, 0xd89b2b])), max: 9, reflect: true, shadow: true },
    verge: { parts: parts(verge()), max: 1, reflect: true, noScatter: true },
    limeBand: { parts: parts(limeBand()), max: 5, reflect: true, noScatter: true },
    lamp: { parts: parts(lampPost(), [{ geometry: headGeo, material: lampGlow }, { geometry: coneGeo, material: coneMat, noShadow: true }]), max: 2, reflect: true, noScatter: true },
    pole: { parts: parts(pole), max: 1, reflect: true, noScatter: true }
  };
  Object.entries(vehicleProtos).forEach(([name, group]) => {
    kinds[name] = { parts: parts(group), max: 5, reflect: true, shadow: true };
  });

  const onNight = () => {
    const n = THREE.MathUtils.smoothstep(world.night.value, 0.35, 0.9);
    lampGlow.color.setRGB(0.5 + n * 9, 0.5 + n * 6.4, 0.45 + n * 3.4);
    coneMat.opacity = n * 0.3;
  };
  return { kinds, onNight };
}

/** Fixed slots per chunk inside one InstancedMesh per prototype part */
export class InstanceField {
  constructor(scene, kinds, chunkSlots, tier, reflectLayer) {
    this.kinds = kinds;
    this.meshes = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3();
    this._p = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0); this._c = new THREE.Color();
    Object.entries(kinds).forEach(([name, k]) => {
      k.used = 0;
      // Chunks ahead worth drawing: small things are a pixel or two beyond this
      k.range = /man[A-C]|rickshaw|cng|bush|grass|hay|limeBand/.test(name) ? 3 : /paddy|mustard|tea|banana|verge/.test(name) ? 4 : 99;
      k.per = k.noScatter ? k.max : Math.max(1, Math.ceil(k.max * tier.scatter));
      const cap = k.per * chunkSlots;
      const matrices = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
      const colors = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      matrices.setUsage(THREE.DynamicDrawUsage); colors.setUsage(THREE.DynamicDrawUsage);
      k.meshes = k.parts.map((p) => {
        const m = new THREE.InstancedMesh(p.geometry, p.material, 1);
        m.count = cap;
        m.instanceMatrix = matrices; m.instanceColor = colors; // shared by all parts
        m.frustumCulled = false;
        m.name = name;
        m.castShadow = !!k.shadow && tier.propShadows && !p.noShadow && !p.material.isMeshBasicMaterial;
        m.receiveShadow = !p.material.isMeshBasicMaterial;
        if (k.reflect && (tier.name === 'high' || /shop|lamp|tower/.test(name))) m.layers.enable(reflectLayer);
        scene.add(m);
        this.meshes.push(m);
        return m;
      });
      k.matrices = matrices; k.colors = colors;
      // Per-chunk staging; only instances that exist are packed and drawn
      k.slots = Array.from({ length: chunkSlots }, () => ({ n: 0, at: 0, m: new Float32Array(k.per * 16), c: new Float32Array(k.per * 3) }));
    });
  }

  begin(slot, chunk) { this.slot = slot; this.chunk = chunk; Object.values(this.kinds).forEach((k) => { k.used = 0; }); }

  put(name, x, y, z, rot = 0, scale = 1, tint = 1, scaleY = scale) {
    const k = this.kinds[name];
    if (!k || k.used >= k.per) return false;
    const i = k.used++, st = k.slots[this.slot];
    this._q.setFromAxisAngle(this._y, rot);
    this._m.compose(this._p.set(x, y, z), this._q, this._s.set(scale, scaleY, scale)).toArray(st.m, i * 16);
    if (typeof tint === 'number') this._c.setRGB(tint, tint, tint); else this._c.setRGB(tint[0], tint[1], tint[2]);
    this._c.toArray(st.c, i * 3);
    return true;
  }

  end() {
    Object.values(this.kinds).forEach((k) => {
      const st = k.slots[this.slot], before = st.n;
      st.n = k.used; st.at = this.chunk;
      if (before || k.used) this.pack(k);
    });
  }

  // Called when the player enters a new chunk (or clears the one behind)
  focus(first, here) {
    if (first === this.first && here === this.here) return;
    this.first = first; this.here = here;
    Object.values(this.kinds).forEach((k) => this.pack(k));
  }

  pack(k) {
      let n = 0;
      k.slots.forEach((st) => {
        if (!st.n || st.at < this.first || st.at > this.here + k.range) return;
        k.matrices.array.set(st.m.subarray(0, st.n * 16), n * 16);
        k.colors.array.set(st.c.subarray(0, st.n * 3), n * 3);
        n += st.n;
      });
      k.matrices.clearUpdateRanges(); k.colors.clearUpdateRanges();
      if (n) {
        k.matrices.addUpdateRange(0, n * 16); k.matrices.needsUpdate = true;
        k.colors.addUpdateRange(0, n * 3); k.colors.needsUpdate = true;
      }
      k.meshes.forEach((m) => { m.count = n; });
  }
}
