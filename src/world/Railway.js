// ==========================================
// OG_RACE - RAILWAY BESIDE THE HIGHWAY
// A raised single track keeps to the right of the road; intercity trains run
// on it by themselves: overtaking, or coming the other way. Everything lives
// in straight-road space, so the curve shader carries it round the corners.
// ==========================================

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Atlas, Builder, paint, glow } from '../models/kit.js';
import { BN, lettering } from '../models/folkArt.js';
import { collapse } from '../render/bake.js';

const LEN = CONFIG.ROAD_SEGMENT_LENGTH;
const smooth = THREE.MathUtils.smoothstep;
export const BED_Y = 1.5;          // top of the embankment
const RAIL_Y = BED_Y + 0.2;
const COACH = 15.6, LOCO = 14.4;   // coupling to coupling
const ROWS = 24;

// ---------------------------------------------------------------- track
// Cross-section, left to right: [offset, height, texture u]. Doubled points keep edges crisp
const SECTION = [
  [-7.4, -2.7, 0.0], [-1.95, BED_Y, 0.25],
  [-1.95, BED_Y, 0.25], [1.95, BED_Y, 0.75],
  [1.95, BED_Y, 0.75], [7.4, -2.7, 1.0]
];
const RAILS = [-0.84, 0.84].flatMap((x) => [[x - 0.06, BED_Y, 0.4], [x - 0.05, RAIL_Y, 0.4], [x + 0.05, RAIL_Y, 0.4], [x + 0.06, BED_Y, 0.4]]);

function trackTexture(aniso) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // Grassy slopes either side of the ballast
  g.fillStyle = '#5d7434'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { g.fillStyle = ['#6f8a3c', '#4d6a2c', '#7d8c4a', '#8a7a50'][i & 3]; g.fillRect(rnd() * 512, rnd() * 512, 2, 3 + rnd() * 5); }
  g.fillStyle = '#8d8478'; g.fillRect(118, 0, 276, 512);
  for (let i = 0; i < 9000; i++) { const v = 95 + rnd() * 95; g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.88})`; g.fillRect(112 + rnd() * 288, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3); }
  for (let y = 0; y < 4; y++) { // concrete sleepers
    g.fillStyle = 'rgba(30,26,22,.55)'; g.fillRect(162, y * 128 + 36, 188, 58);
    g.fillStyle = '#c9c4b8'; g.fillRect(166, y * 128 + 40, 180, 48); g.fillStyle = '#dedacf'; g.fillRect(166, y * 128 + 40, 180, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
  return t;
}

export class Railway {
  constructor(scene, planner, slots, tier) {
    this.planner = planner;
    const bed = new THREE.MeshStandardMaterial({ map: trackTexture(tier.anisotropy), roughness: 0.95 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x9a8f86, roughness: 0.38, metalness: 0.75 });
    const strip = (pts, faces, mat) => {
      const n = pts.length * (ROWS + 1), geo = new THREE.BufferGeometry(), idx = [];
      ['position', 'normal'].forEach((k) => geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3)));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      for (let r = 0; r < ROWS; r++) faces.forEach((c) => { const a = r * pts.length + c, b = a + 1, d = a + pts.length; idx.push(a, d, b, b, d, d + 1); });
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
      return m;
    };
    this.slots = Array.from({ length: slots }, () => ({ bed: strip(SECTION, [0, 2, 4], bed), rails: strip(RAILS, [0, 1, 2, 4, 5, 6], steel) }));
    this.buildTrain(scene);
  }

  // How far right of the centre line the track runs, `d` metres along the road
  x(d) {
    const n = d / LEN;
    this.planner.get(Math.max(0, Math.ceil(n) + 5)); // parks further on push the line outwards early
    let bump = 0;
    for (const s of this.planner.stages) bump = Math.max(bump, 1 - smooth(Math.abs(n - s), 0.6, 4));
    return 30 + 35 * bump;
  }

  fill(slot, n) {
    const { bed, rails } = this.slots[slot], z0 = -n * LEN, bridge = this.planner.get(n).bridge;
    [[bed, SECTION], [rails, RAILS]].forEach(([mesh, pts]) => {
      const P = mesh.geometry.attributes.position, U = mesh.geometry.attributes.uv;
      let i = 0;
      for (let r = 0; r <= ROWS; r++) {
        const zl = (r / ROWS - 0.5) * LEN, cx = this.x(-(z0 + zl)), open = bridge ? 1 - smooth(Math.abs(zl), 19, 23) : 0;
        pts.forEach(([x, y, u]) => {
          if (open && y < BED_Y) { x += (Math.sign(x) * 1.95 - x) * open; y += (BED_Y - 0.5 - y) * open; }
          P.setXYZ(i, cx + x, y, zl); U.setXY(i++, u, zl / 2.5);
        });
      }
      P.needsUpdate = U.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.position.z = z0;
    });
  }

  // ---------------------------------------------------------------- train
  buildTrain(scene) {
    const atlas = trainAtlas();
    const bake = (make, count) => {
      const g = new THREE.Group();
      make(new Builder(g, { plain: true, atlas }));
      collapse(g, { usage: 'prop', oneSide: THREE.DoubleSide });
      return g.children.map((m) => {
        const im = new THREE.InstancedMesh(m.geometry, m.material, count);
        im.frustumCulled = false; im.name = 'train'; scene.add(im);
        return im;
      });
    };
    this.coaches = 8;
    this.locoParts = bake(buildLoco, 1);
    this.coachParts = bake(buildCoach, this.coaches);
    this._m = new THREE.Matrix4(); this._p = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(1, 1, 1); this._y = new THREE.Vector3(0, 1, 0);
    this.length = LOCO + COACH * this.coaches;
  }

  // front = metres along the road of the engine's nose; dir 1 = our way, -1 = oncoming
  spawn(dir, front, speed) { this.train = { dir, front, speed }; }

  reset() {
    this.last = null; this.wait = 0; this.pace = 23; this.count = 0;
    this.spawn(1, 34, 27); // already pulling alongside when the race starts
  }

  update(playerZ, time, first, head, corner) {
    const d = -playerZ, dt = this.last ? Math.min(0.1, Math.max(0, time - this.last.time)) : 0;
    if (dt) this.pace += (Math.min(45, Math.max(0, d - this.last.d) / dt) - this.pace) * Math.min(1, dt * 2);
    this.last = { time, d };
    const far = (head + 0.5) * LEN;
    const bend = corner && corner.metres > 0 ? corner.metres : 999;
    let t = this.train;
    if (t && bend < 230 && Math.max(t.front, t.front - t.dir * this.length) < d - 12) this.train = t = null; // gone by: free the line for the corner
    if (t) {
      t.front += t.dir * t.speed * dt;
      const tail = t.front - t.dir * this.length;
      if (Math.min(t.front, tail) > far + 60 || Math.max(t.front, tail) < d - 190) { this.train = t = null; this.wait = 3 + (this.count % 3) * 2; }
    } else if (bend < 230 || (bend > 480 && (this.wait -= dt) <= 0)) {
      // One comes towards us in time for every corner; on the straights they take turns
      if (bend < 230 || ++this.count % 2) this.spawn(-1, far + 20, 19);
      else this.spawn(1, d - 60, Math.max(26, this.pace + 7));
      t = this.train;
    }
    this.place(t, (first - 0.5) * LEN, far);
  }

  place(t, from, to) {
    const put = (parts, i, mid) => {
      const on = t && mid > from + 8 && mid < to - 8;
      if (on) {
        const a = this.x(mid - 6), b = this.x(mid + 6);
        this._q.setFromAxisAngle(this._y, -Math.atan2(b - a, 12) + (t.dir > 0 ? 0 : Math.PI));
        this._m.compose(this._p.set((a + b) / 2, RAIL_Y, -mid), this._q, this._s);
      } else this._m.makeScale(0, 0, 0);
      parts.forEach((p) => { p.setMatrixAt(i, this._m); });
      return on;
    };
    let seen = put(this.locoParts, 0, t ? t.front - t.dir * LOCO / 2 : 0);
    this.locoParts.forEach((p) => { p.visible = !!seen; p.instanceMatrix.needsUpdate = true; });
    seen = false;
    for (let i = 0; i < this.coaches; i++) seen = put(this.coachParts, i, t ? t.front - t.dir * (LOCO + COACH * (i + 0.5)) : 0) || seen;
    this.coachParts.forEach((p) => { p.visible = !!seen; p.instanceMatrix.needsUpdate = true; });
  }
}

const GREEN = '#0b6b43', DEEP = '#07482e', RED = '#c9202b', CREAM = '#f5f0de', GOLD = '#f4b91f';

function trainAtlas() {
  return new Atlas(2048, {
    coach: [0, 0, 2048, 384, (g, w, h) => {
      g.fillStyle = GREEN; g.fillRect(0, 0, w, h);
      g.fillStyle = CREAM; g.fillRect(0, h * 0.2, w, h * 0.42);
      g.fillStyle = RED; g.fillRect(0, h * 0.64, w, h * 0.09); g.fillStyle = GOLD; g.fillRect(0, h * 0.73, w, 6); g.fillRect(0, h * 0.185, w, 6);
      g.fillStyle = DEEP; g.fillRect(0, h * 0.95, w, h * 0.05);
      for (let i = 0; i < 13; i++) { // windows: glass, frame, bars, passengers
        const x = 208 + i * 127, y = h * 0.25, ww = 98, hh = h * 0.31;
        g.fillStyle = '#54606a'; g.fillRect(x - 5, y - 5, ww + 10, hh + 10);
        const l = g.createLinearGradient(x, y, x + 40, y + hh); l.addColorStop(0, '#6f8d9c'); l.addColorStop(0.4, '#263540'); l.addColorStop(1, '#141d25'); g.fillStyle = l; g.fillRect(x, y, ww, hh);
        if (i % 3 !== 2) { const px = x + 30 + (i % 4) * 11; g.fillStyle = ['#d9cdb8', '#b0325a', '#35607f', '#d2a02f'][i % 4]; g.beginPath(); g.ellipse(px, y + hh, 25, 42, 0, Math.PI, 0); g.fill(); g.fillStyle = '#8a5a3a'; g.beginPath(); g.arc(px, y + hh - 54, 14, 0, 7); g.fill(); g.fillStyle = '#17110e'; g.beginPath(); g.arc(px, y + hh - 59, 15, Math.PI, 0); g.fill(); }
        g.fillStyle = 'rgba(214,220,222,.85)'; [0.36, 0.68].forEach((k) => g.fillRect(x, y + hh * k, ww, 4));
      }
      [70, w - 150].forEach((x) => { g.fillStyle = DEEP; g.fillRect(x - 6, h * 0.2, 92, h * 0.74); g.fillStyle = GREEN; g.fillRect(x, h * 0.215, 80, h * 0.72); g.fillStyle = '#1b2830'; g.fillRect(x + 16, h * 0.27, 48, h * 0.24); g.fillStyle = GOLD; g.fillRect(x + 66, h * 0.55, 7, 46); });
      lettering(g, 'বাংলাদেশ রেলওয়ে', w * 0.5, h * 0.845, 66, { fill: '#fff', edge: DEEP, maxW: 640 });
      g.fillStyle = '#fff'; g.font = `700 40px ${BN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('শোভন চেয়ার', w * 0.2, h * 0.845); g.fillText('ঢাকা - টাঙ্গাইল - রাজশাহী', w * 0.79, h * 0.845);
    }],
    loco: [0, 384, 2048, 384, (g, w, h) => { // nose at u = 0
      g.fillStyle = GREEN; g.fillRect(0, 0, w, h);
      g.fillStyle = GOLD; g.fillRect(0, h * 0.56, w, h * 0.16); g.fillStyle = RED; g.fillRect(0, h * 0.72, w, h * 0.06); g.fillStyle = DEEP; g.fillRect(0, h * 0.94, w, h * 0.06);
      for (let i = 0; i < 9; i++) { const x = 760 + i * 132; g.fillStyle = DEEP; g.fillRect(x, h * 0.12, 108, h * 0.38); g.fillStyle = '#2b8f63'; for (let k = 0; k < 11; k++) g.fillRect(x + 6, h * 0.14 + k * 12.5, 96, 4); }
      g.fillStyle = '#141d25'; g.fillRect(330, h * 0.12, 130, h * 0.34); g.fillRect(500, h * 0.12, 90, h * 0.34); g.strokeStyle = CREAM; g.lineWidth = 6; g.strokeRect(330, h * 0.12, 130, h * 0.34); g.strokeRect(500, h * 0.12, 90, h * 0.34);
      lettering(g, 'বাংলাদেশ রেলওয়ে', w * 0.62, h * 0.645, 62, { fill: RED, edge: '#fff', maxW: 620 });
      g.fillStyle = '#fff'; g.font = `800 62px ${BN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('৩০২৬', 460, h * 0.86);
    }],
    nose: [0, 768, 384, 384, (g, w, h) => {
      g.fillStyle = GREEN; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w / 2, h * 0.72); g.lineTo(w, h * 0.5); g.lineTo(w, h * 0.72); g.lineTo(w / 2, h * 0.94); g.lineTo(0, h * 0.72); g.fill();
      [0.08, 0.54].forEach((x) => { g.fillStyle = CREAM; g.fillRect(w * x - 6, h * 0.12, w * 0.38 + 12, h * 0.3); g.fillStyle = '#17222b'; g.fillRect(w * x, h * 0.14, w * 0.38, h * 0.26); });
      g.fillStyle = '#e0232e'; g.beginPath(); g.arc(w / 2, h * 0.58, 34, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
    }],
    end: [384, 768, 384, 384, (g, w, h) => { g.fillStyle = DEEP; g.fillRect(0, 0, w, h); g.fillStyle = '#20262a'; g.fillRect(w * 0.32, h * 0.18, w * 0.36, h * 0.76); g.fillStyle = GOLD; g.fillRect(0, h * 0.72, w * 0.28, 12); g.fillRect(w * 0.72, h * 0.72, w * 0.28, 12); }],
    roof: [768, 768, 512, 256, (g, w, h) => { g.fillStyle = '#aeb3b2'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = '#8d9392'; g.fillRect(x, 0, 5, h); } }]
  }, { roughness: 0.5 });
}

/** Body shell along Z (nose at -Z) with enough segments to bend smoothly round corners */
function shell(b, half, zs, y0, y1, skin) {
  const n = 14, [z0, z1] = zs, z = (u) => z0 + (z1 - z0) * u, up = (v) => y0 + (y1 - y0) * v;
  // Text reads left to right from outside: from the left that is towards +Z
  b.sheet((u, v) => [-half + 0.06 * Math.pow(v, 6), up(v), z(u)], n, 4, skin);
  b.sheet((u, v) => [half - 0.06 * Math.pow(v, 6), up(v), z(skin === 'loco' ? u : 1 - u)], n, 4, skin);
  b.sheet((u, v) => { const a = v * Math.PI; return [-Math.cos(a) * (half - 0.06), y1 + Math.sin(a) * 0.5, z(u)]; }, n, 8, 'roof');
}
const cap = (b, half, y0, y1, z, skin, ry) => { b.art(skin, half * 2, y1 - y0, 0, (y0 + y1) / 2, z, ry); b.mesh(new THREE.CircleGeometry(1, 16, 0, Math.PI), paint(0x0b6b43), 0, y1, z, 0, ry).scale.set(half - 0.06, 0.5, 1); };

function running(b, len) { // underframe, bogies and wheels
  const dark = paint(0x24282b, 'matte'), wheel = paint(0x5c5650, 'steel');
  for (let i = 0; i < 6; i++) b.box(2.3, 0.22, len / 6 + 0.02, dark, 0, 0.98, -len / 2 + (i + 0.5) * (len / 6));
  [-1, 1].forEach((e) => {
    const z = e * (len / 2 - 2.7);
    [-1, 1].forEach((s) => { b.box(0.14, 0.26, 3.1, dark, s * 1.0, 0.56, z); [-1, 1].forEach((k) => { b.cyl(0.44, 0.44, 0.12, wheel, s * 0.84, 0.44, z + k * 1.05, 'x', 14); b.cyl(0.13, 0.13, 0.1, paint(0xc9a03a, 'matte'), s * 1.09, 0.5, z + k * 1.05, 'x', 8); }); });
    b.box(0.34, 0.3, 0.7, dark, 0, 0.95, e * (len / 2 + 0.15));
  });
  b.box(1.9, 0.5, 2.6, dark, 0, 0.66, 0);
}

function buildCoach(b) {
  const L = COACH - 0.7, h = L / 2;
  shell(b, 1.5, [-h, h], 1.0, 3.35, 'coach');
  cap(b, 1.5, 1.0, 3.35, -h, 'end', Math.PI); cap(b, 1.5, 1.0, 3.35, h, 'end', 0);
  b.box(1.3, 2.1, 0.36, paint(0x1d2124, 'matte'), 0, 2.15, h + 0.16);
  running(b, L);
  const vent = paint(0x868c8b, 'matte'); for (let i = 0; i < 6; i++) b.box(0.5, 0.16, 0.7, vent, 0, 3.9, -h + 1.6 + i * 2.35);
}

function buildLoco(b) {
  const L = LOCO - 0.6, h = L / 2;
  shell(b, 1.45, [-h, h], 1.0, 3.3, 'loco');
  cap(b, 1.45, 1.0, 3.3, -h, 'nose', Math.PI); cap(b, 1.45, 1.0, 3.3, h, 'end', 0);
  running(b, L);
  const dark = paint(0x24282b, 'matte'), red = paint(0xc9202b);
  b.box(2.8, 0.5, 0.2, red, 0, 0.72, -h - 0.12); [-0.85, 0.85].forEach((x) => { b.cyl(0.2, 0.2, 0.3, dark, x, 1.0, -h - 0.25, 'z', 12); b.cyl(0.13, 0.13, 0.08, glow(0xfff2cf), x, 1.42, -h - 0.04, 'z', 12); });
  [-0.17, 0.17].forEach((x) => b.cyl(0.15, 0.15, 0.1, glow(0xfff2cf), x, 3.42, -h - 0.05, 'z', 12));
  b.box(1.2, 0.3, 1.7, dark, 0, 3.86, 1.2); b.cyl(0.6, 0.6, 0.16, dark, 0, 3.86, 4.4, 'y', 14); b.box(0.5, 0.34, 0.8, dark, 0, 3.92, -1.2);
  [-1, 1].forEach((s) => { for (let i = 0; i < 7; i++) b.rod([s * 1.52, 1.15, -h + 5 + i * 1.25], [s * 1.52, 1.95, -h + 5 + i * 1.25], 0.02, paint(0xf4b91f)); });
}

/** Steel through-truss for the river crossing, centred on x = 0 */
export function createRailBridge() {
  const root = new THREE.Group(), b = new Builder(root, { plain: true }), red = paint(0x9c3a26), dark = paint(0x5b2a20), pier = paint(0xa9a498, 'matte');
  const W = 2.45, top = BED_Y + 5.6, base = BED_Y - 0.25, N = 8, step = 44 / N;
  [-W, W].forEach((x) => {
    b.box(0.3, 0.5, 44, red, x, base, 0); b.box(0.26, 0.32, 44 - step * 2, red, x, top, 0);
    for (let i = 0; i <= N; i++) {
      const z = -22 + i * step;
      if (i > 0 && i < N) b.box(0.18, top - base, 0.2, red, x, (top + base) / 2, z);
      if (i < N) { const up = i < N / 2 ? i % 2 === 0 : i % 2 === 1, a = i === 0 ? [base, top] : i === N - 1 ? [top, base] : up ? [base, top] : [top, base]; b.rod([x, a[0], z], [x, a[1], z + step], 0.1, dark); }
    }
  });
  for (let i = 1; i < N; i++) { b.box(W * 2, 0.16, 0.16, dark, 0, top, -22 + i * step); }
  [-20, 0, 20].forEach((z) => { b.box(5.6, 0.6, 1.5, pier, 0, BED_Y - 0.85, z); b.box(3.6, 6, 1.1, pier, 0, BED_Y - 4, z); });
  return root;
}
