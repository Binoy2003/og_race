// ==========================================
// OG_RACE - MODELLING KIT
// Small builder used by the player vehicles and roadside architecture:
// bevelled panels, tubes, curved sheets, wheels, people and one painted
// texture atlas per model, so a whole vehicle stays a few draw calls.
// ==========================================

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const KINDS = {
  gloss: [0.34, 0.1], matte: [0.85, 0], cloth: [0.95, 0], chrome: [0.22, 0.95], steel: [0.6, 0.8], rubber: [0.9, 0]
};
const mats = new Map();
export function paint(hex, kind = 'gloss') {
  const key = hex + kind;
  if (!mats.has(key)) {
    const [roughness, metalness] = KINDS[kind];
    mats.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }));
  }
  return mats.get(key);
}
export const glow = (hex) => new THREE.MeshBasicMaterial({ color: hex });
const V = (p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));

/** One canvas holding every painted panel of a model. regions: name -> [x, y, w, h, painter] */
export class Atlas {
  constructor(size, regions, { alphaTest = 0, scale = 1, roughness = 0.42 } = {}) {
    const c = document.createElement('canvas');
    c.width = c.height = size * scale;
    const g = c.getContext('2d');
    g.scale(scale, scale);
    this.size = size;
    this.regions = regions;
    Object.values(regions).forEach(([x, y, w, h, draw]) => {
      g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    });
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    this.material = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0, side: THREE.DoubleSide, alphaTest });
  }

  // Rewrite 0..1 UVs into a region
  skin(geo, name) {
    const [x, y, w, h] = this.regions[name], S = this.size, uv = geo.attributes.uv, e = 1;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + e + uv.getX(i) * (w - 2 * e)) / S, 1 - (y + h - e - uv.getY(i) * (h - 2 * e)) / S);
    }
    return geo;
  }
}

export class Builder {
  constructor(group, { lite = false, plain = false, atlas = null } = {}) { this.g = group; this.lite = lite; this.plain = plain; this.atlas = atlas; }

  in(group) { const b = new Builder(group, this); return b; }

  mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    this.g.add(m);
    return m;
  }

  box(w, h, d, mat, x, y, z, rx, ry, rz, r) {
    const min = Math.min(w, h, d), rad = Math.min(r ?? min * 0.22, min * 0.49);
    if (min < 0.045 || (this.plain && !r) || (this.lite && !(r >= 0.08))) return this.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
    const geo = new RoundedBoxGeometry(w, h, d, this.lite || !(r >= 0.04) ? 1 : 3, rad);
    geo.type = 'RoundedBox';
    return this.mesh(geo, mat, x, y, z, rx, ry, rz);
  }

  cyl(r0, r1, h, mat, x, y, z, axis = 'y', seg = 20) {
    const geo = new THREE.CylinderGeometry(r0, r1, h, this.lite ? (Math.max(r0, r1) < 0.06 ? 5 : Math.min(8, seg)) : seg);
    if (axis === 'x') geo.rotateZ(Math.PI / 2); else if (axis === 'z') geo.rotateX(Math.PI / 2);
    return this.mesh(geo, mat, x, y, z);
  }

  ball(r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = this.mesh(new THREE.SphereGeometry(r, this.lite ? (r < 0.09 ? 5 : 7) : this.plain || r < 0.13 ? 10 : 16, this.lite ? (r < 0.09 ? 3 : 5) : this.plain || r < 0.13 ? 7 : 11), mat, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }

  tube(points, r, mat, curved = true) {
    const pts = points.map(V);
    const curve = curved && pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : null;
    if (!curve) { for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], r, mat); return; }
    this.mesh(new THREE.TubeGeometry(curve, (pts.length - 1) * (this.lite ? 1 : this.plain ? 3 : 5), r, this.lite ? 3 : this.plain ? 6 : 8, false), mat);
  }

  rod(a, b, r, mat, r2 = r) {
    a = V(a); b = V(b);
    const d = b.clone().sub(a), m = this.mesh(new THREE.CylinderGeometry(r2, r, d.length(), this.lite || this.plain ? 4 : r < 0.01 ? 5 : 8, 1, this.lite || this.plain || r < 0.01), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }

  limb(a, b, r, mat) {
    a = V(a); b = V(b);
    const d = b.clone().sub(a), m = this.mesh(new THREE.CapsuleGeometry(r, d.length(), this.lite ? 1 : 3, this.lite ? 5 : 10), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }

  /** Side profile [[z, y], ...] (3 numbers = curve through control point first) pushed out to `width` along X */
  profile(pts, width, mat, x = 0, bevel = 0.04) {
    const s = new THREE.Shape();
    pts.forEach((p, i) => {
      if (!i) s.moveTo(p[0], p[1]);
      else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else s.lineTo(p[0], p[1]);
    });
    let geo = new THREE.ExtrudeGeometry(s, {
      depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel,
      bevelSegments: this.lite ? 1 : 3, curveSegments: this.lite ? 4 : 12
    });
    geo.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
    geo = toCreasedNormals(geo, 0.75);
    return this.mesh(geo, mat, x);
  }

  /** Curved sheet: fn(u, v) -> [x, y, z]. `skin` is a material or an atlas region name */
  sheet(fn, nu, nv, skin) {
    if (this.lite) { nu = Math.max(1, Math.ceil(nu / 2)); nv = Math.max(1, Math.ceil(nv / 2)); }
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), P = geo.attributes.position, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, ...fn(U.getX(i), U.getY(i)));
    geo.computeVertexNormals();
    if (typeof skin === 'string') return this.mesh(this.atlas.skin(geo, skin), this.atlas.material);
    return this.mesh(geo, skin);
  }

  art(name, w, h, x, y, z, ry = 0, rx = 0) {
    const m = this.mesh(this.atlas.skin(new THREE.PlaneGeometry(w, h), name), this.atlas.material, x, y, z);
    m.rotation.set(rx, ry, 0, 'YXZ');
    return m;
  }

  /** Arched strip around an axle: mudguards, wheel arches */
  arch(radius, width, a0, a1, x, y, z, skin, thick = 0) {
    const make = (r) => this.sheet((u, v) => {
      const a = a0 + (a1 - a0) * u;
      return [x + (v - 0.5) * width, y + Math.sin(a) * r, z + Math.cos(a) * r];
    }, 16, 1, skin);
    make(radius);
    if (thick) make(radius - thick);
  }

  /** Seated or standing person facing -Z. (x, y, z) is the hip (seated) or the feet (standing) */
  person(x, y, z, o = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = o.ry || 0; g.scale.setScalar(o.scale || 1);
    this.g.add(g);
    const b = this.in(g);
    const skin = paint(o.skin ?? 0xa06a42, 'matte'), top = paint(o.top ?? 0x3b6fa0, 'cloth'), low = paint(o.low ?? 0x2b3140, 'cloth');
    const hair = paint(0x15100d, 'matte'), shoe = paint(0x2a1d16, 'matte');
    const sit = o.sit, h = sit ? 0.06 : 0.9;
    if (o.legs !== false) {
      if ((o.sari || o.lungi) && !sit) { b.cyl(0.15, o.sari ? 0.25 : 0.2, 0.84, low, 0, 0.48, 0, 'y', 16); [-1, 1].forEach((s) => b.box(0.085, 0.05, 0.22, skin, s * 0.09, 0.03, -0.05)); }
      else [-1, 1].forEach((s) => {
        const hip = [s * 0.085, h, 0], knee = sit ? [s * 0.11, h + 0.02, -0.4] : [s * 0.09, 0.47, -0.02], foot = sit ? [s * 0.11, h - 0.42, -0.42] : [s * 0.1, 0.07, 0.02];
        b.limb(hip, knee, 0.075, low); b.limb(knee, foot, 0.058, low);
        b.box(0.09, 0.07, 0.23, shoe, foot[0], foot[1] - 0.05, foot[2] - 0.05);
      });
      if (o.sari && sit) b.box(0.4, 0.16, 0.5, low, 0, h, -0.2, 0, 0, 0, 0.07);
    }
    if (o.kurta) b.cyl(0.17, 0.2, 0.42, top, 0, h - (sit ? -0.06 : 0.12), 0, 'y', 14);
    const lean = o.lean || 0;
    const torso = b.limb([0, h + 0.1, 0], [0, h + 0.4, -lean], 0.15, top); torso.scale.set(1.16, 1, 0.8);
    const sy = h + 0.46, sz = -lean * 1.1;
    const hands = o.hands || (sit ? [[-0.14, h + 0.12, -0.28], [0.14, h + 0.12, -0.28]] : [[-0.25, h - 0.08, -0.04], [0.25, h - 0.08, -0.04]]);
    [-1, 1].forEach((s, i) => {
      const S = new THREE.Vector3(s * 0.2, sy, sz), H = V(hands[i]), E = S.clone().lerp(H, 0.5);
      E.x += s * 0.06; E.y -= 0.07; E.z += 0.05;
      b.limb(S, E, 0.05, top); b.limb(E, H, 0.036, o.sleeves ? top : skin); b.ball(0.045, skin, H.x, H.y, H.z);
    });
    b.cyl(0.05, 0.055, 0.12, skin, 0, sy + 0.1, sz);
    if (o.head === false) return g;
    b.ball(0.105, skin, 0, sy + 0.25, sz - 0.01, 0.92, 1.16, 1);
    b.ball(0.112, hair, 0, sy + 0.293, sz + 0.03, 0.96, 0.98, 0.98);
    if (!this.lite) { // eyes, brows, nose and smile
      const fz = sz - 0.108, dark = paint(0x17100c, 'matte'), white = paint(0xf4f1ea, 'matte'), lip = paint(o.female ? 0xb52a3c : 0x8a4a38, 'matte');
      [-1, 1].forEach((s) => {
        b.ball(0.017, white, s * 0.038, sy + 0.258, fz + 0.012, 1.25, 0.8, 0.5); b.ball(0.0095, dark, s * 0.038, sy + 0.258, fz + 0.004, 1, 1, 0.6);
        b.box(0.036, 0.007, 0.01, dark, s * 0.038, sy + 0.283, fz + 0.01, 0, 0, -s * 0.12); b.ball(0.022, skin, s * 0.098, sy + 0.245, sz, 0.5, 1, 0.8);
      });
      b.ball(0.015, skin, 0, sy + 0.232, fz - 0.002, 0.85, 1.25, 1); b.box(0.045, 0.01, 0.012, lip, 0, sy + 0.192, fz + 0.016, 0, 0, 0, 0.004);
      if (!o.female) b.box(0.05, 0.009, 0.012, dark, 0, sy + 0.21, fz + 0.012, 0, 0, 0, 0.004);
    }
    if (o.female) { b.ball(0.075, hair, 0, sy + 0.2, sz + 0.11); }
    if (o.cap) { b.cyl(0.115, 0.12, 0.07, paint(o.cap, 'cloth'), 0, sy + 0.36, sz); }
    if (o.scarf || o.sari) {
      const sc = paint(o.scarf || o.low, 'cloth');
      b.limb([-0.17, sy + 0.04, sz + 0.04], [0.14, h + 0.05, 0.13], 0.055, sc); b.limb([-0.17, sy + 0.04, sz], [0.13, h + 0.08, -0.12 - lean * 0.4], 0.05, sc);
    }
    return g;
  }

  /** Wheel centred on its axle (X). style: truck | cng | cycle */
  wheel(r, w, style, hub = 0x1089c0) {
    const seg = this.lite ? 16 : 32, rubber = paint(0x17181a, 'rubber'), chrome = paint(0xd5d9dc, 'chrome');
    const ring = (pts, mat) => { const m = this.mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), mat); m.rotation.z = Math.PI / 2; m.geometry.type = 'Wheel'; return m; };
    if (style === 'cycle') {
      const t = new THREE.TorusGeometry(r - w / 2, w / 2, this.lite ? 3 : 8, seg); t.type = 'Wheel';
      this.mesh(t, rubber, 0, 0, 0, 0, Math.PI / 2);
      const rim = new THREE.TorusGeometry(r - w * 1.15, w * 0.28, this.lite ? 3 : 5, seg); rim.type = 'Wheel';
      this.mesh(rim, chrome, 0, 0, 0, 0, Math.PI / 2);
      this.cyl(0.035, 0.035, 0.12, paint(hub), 0, 0, 0, 'x', 12);
      const n = this.lite ? 7 : 28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, s = i % 2 ? 0.035 : -0.035;
        this.rod([s, Math.sin(a + 0.25) * 0.03, Math.cos(a + 0.25) * 0.03], [0, Math.sin(a) * (r - w), Math.cos(a) * (r - w)], 0.0035, chrome).geometry.type = 'Spoke';
      }
      return;
    }
    const h = w / 2;
    ring(this.lite ? [[r * 0.6, -h], [r, -h], [r, h], [r * 0.6, h]] : [[r * 0.6, -h], [r * 0.9, -h], [r * 0.975, -h * 0.72], [r, -h * 0.4], [r, h * 0.4], [r * 0.975, h * 0.72], [r * 0.9, h], [r * 0.6, h]], rubber);
    if (!this.lite) for (let i = 0; i < 30; i++) { // tread blocks
      const a = (i / 30) * Math.PI * 2;
      this.mesh(new THREE.BoxGeometry(w * 0.8, r * 0.03, r * 0.11), rubber, 0, Math.sin(a) * r, Math.cos(a) * r, -a + Math.PI / 2);
    }
    const rimM = style === 'truck' ? paint(0xe4e6e6) : paint(0xaeb4b8, 'chrome');
    [-1, 1].forEach((s) => {
      ring(this.lite ? [[r * 0.6, s * h * 0.96], [0.001, s * h * 0.55]] : [[r * 0.6, s * h * 0.96], [r * 0.52, s * h * 0.7], [r * 0.3, s * h * 0.55], [0.001, s * h * 0.55]], rimM);
      this.cyl(r * 0.24, r * 0.27, 0.07, paint(hub), s * h * 0.72, 0, 0, 'x', 16);
      if (!this.lite) this.cyl(r * 0.12, r * 0.16, 0.05, paint(0xf2b01e), s * h * 0.95, 0, 0, 'x', 12);
      const n = style === 'truck' ? 8 : 5;
      if (!this.lite) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.cyl(r * 0.045, r * 0.045, 0.04, paint(0x55595c, 'chrome'), s * h * 0.62, Math.sin(a) * r * 0.4, Math.cos(a) * r * 0.4, 'x', 6); }
    });
  }
}

/** Merge several copies of simple shapes into one mesh (lamps, flames) */
export function cluster(geos, material) {
  return new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g))), material);
}

// ------------------------------------------------------------------ vehicles
/** Shared chassis dynamics: suspension, steering, lamps, boost flames, crash pose */
export class DeshiVehicle {
  constructor(name, { size, centerY, scale, wheelRadius, lean = 1 }) {
    this.group = new THREE.Group();
    this.group.name = name;
    this.bodyGroup = new THREE.Group(); // whole vehicle: yaw and crash pose
    this.sprung = new THREE.Group();    // everything riding on the springs
    this.group.add(this.bodyGroup);
    this.bodyGroup.add(this.sprung);
    this.group.scale.setScalar(scale);
    this.dynamic = [this.bodyGroup, this.sprung];
    this.wheels = []; this.steered = []; this.exhaustFires = [];
    this.wheelRadius = wheelRadius * scale;
    this.lean = lean;
    this.wheelRotation = 0; this.hornTimer = 0; this.turn = 0;
    this.roll = 0; this.pitch = 0; this.yaw = 0; this.lastSpeed = 0; this.accel = 0; this.clock = 0;
    this.box = new THREE.Box3();
    this.collisionSize = size;
    this.centerY = centerY;
    this._boxCenter = new THREE.Vector3();
  }

  addWheel(b, r, w, style, x, y, z, { steer = false, hub, dual = 0 } = {}) {
    const mount = new THREE.Group(), spin = new THREE.Group();
    mount.position.set(x, y, z);
    mount.add(spin);
    this.bodyGroup.add(mount);
    (dual ? [-dual / 2, dual / 2] : [0]).forEach((o) => { const g = new THREE.Group(); g.position.x = o; spin.add(g); b.in(g).wheel(r, w, style, hub); });
    this.wheels.push(spin);
    this.dynamic.push(spin, mount);
    if (steer) this.steered.push(mount);
    return mount;
  }

  addLamps(heads, tails) {
    this.headMat = glow(0xfff2cf); this.tailMat = glow(0xff2a1c);
    if (heads.length) { this.headMesh = cluster(heads, this.headMat); this.sprung.add(this.headMesh); this.dynamic.push(this.headMesh); }
    this.tailMesh = cluster(tails, this.tailMat); this.sprung.add(this.tailMesh); this.dynamic.push(this.tailMesh);
  }

  addFlames(points, r, len) {
    [[1, 1, 0xff5a12], [0.55, 0.7, 0xffd64a]].forEach(([w, l, hex]) => {
      const geos = points.map(([x, y]) => new THREE.ConeGeometry(r * w, len * l, 12, 1, true).rotateX(Math.PI / 2).translate(x, y, (len * l) / 2));
      const m = cluster(geos, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      m.material.color.multiplyScalar(4);
      m.position.z = points[0][2];
      m.visible = false;
      this.sprung.add(m);
      this.exhaustFires.push(m);
      this.dynamic.push(m);
    });
  }

  update(speedKmh, x, targetX, braking, boosting, delta) {
    const v = speedKmh / 3.6, k = (r) => 1 - Math.exp(-delta * r);
    this.clock += delta;
    this.wheelRotation -= (v / this.wheelRadius) * delta;
    this.wheels.forEach((w) => { w.rotation.x = this.wheelRotation; });

    // Lane changes and road bends both steer, yaw and roll the body
    const lane = Math.max(-1.6, Math.min(1.6, targetX - x));
    const side = Math.max(-1, Math.min(1, lane * 0.55 + this.turn * v * v * 0.055));
    const steer = -lane * 0.2 - this.turn * 9;
    this.steered.forEach((s) => { s.rotation.y += (Math.max(-0.42, Math.min(0.42, steer)) - s.rotation.y) * k(12); });
    this.roll += (side * 0.062 * this.lean - this.roll) * k(7);
    this.yaw += (-lane * 0.075 - this.turn * 3.2 - this.yaw) * k(9);
    this.accel += (Math.max(-1, Math.min(1, (speedKmh - this.lastSpeed) / Math.max(delta, 0.001) / 90)) - this.accel) * k(5);
    this.lastSpeed = speedKmh;
    this.pitch += ((braking ? -0.03 : 0) + this.accel * 0.032 + (boosting ? 0.012 : 0) - this.pitch) * k(8);
    const rough = Math.min(1, speedKmh / 110), t = this.clock;
    this.sprung.position.y = (Math.sin(t * 11.3) + Math.sin(t * 17.9 + 1.3)) * 0.0055 * rough;
    this.sprung.rotation.set(this.pitch + Math.sin(t * 9.1) * 0.0022 * rough, 0, this.roll + Math.sin(t * 7.7) * 0.003 * rough);
    this.bodyGroup.rotation.y = this.yaw;

    this.hornTimer = Math.max(0, this.hornTimer - delta);
    const flash = this.hornTimer > 0 ? 2.2 : 1;
    this.headMat.color.setRGB(5 * flash, 4.5 * flash, 3.4 * flash);
    this.tailMat.color.setRGB(braking ? 9 : 2.2, braking ? 0.12 : 0.05, 0.03);
    this.exhaustFires.forEach((f, i) => {
      f.visible = boosting;
      if (!boosting) return;
      const w = 0.85 + Math.random() * 0.3;
      f.scale.set(1, 1, w + Math.random() * 0.5);
      f.material.opacity = 0.55 + i * 0.25 + Math.random() * 0.2;
    });
    this.animate(speedKmh, boosting, delta);
    this.updateBoundingBox();
  }

  animate() {}

  updateBoundingBox() {
    this._boxCenter.copy(this.group.position);
    this._boxCenter.y += this.centerY;
    this.box.setFromCenterAndSize(this._boxCenter, this.collisionSize);
  }

  triggerCrash() {
    this.bodyGroup.rotation.set(-0.15, 0.42, 0.32);
    this.bodyGroup.position.y = 0.32;
  }

  flashHorn() { this.hornTimer = 0.35; }

  reset() {
    this.group.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.bodyGroup.position.set(0, 0, 0);
    this.sprung.rotation.set(0, 0, 0);
    this.roll = this.pitch = this.yaw = this.accel = this.lastSpeed = this.turn = 0;
    this.exhaustFires.forEach((f) => { f.visible = false; });
    this.updateBoundingBox();
  }
}
