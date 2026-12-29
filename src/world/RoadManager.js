// ==========================================
// OG_RACE - ENDLESS HIGHWAY & COUNTRYSIDE
// Builds each 60 m chunk from the route plan just before it comes into view:
// road surface, terrain, instanced scenery and landmark placement.
// ==========================================

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { BangladeshProps } from './BangladeshProps.js';
import { createUdyan, createTurnPost } from './Roadside.js';
import { Railway, createRailBridge } from './Railway.js';
import { RoadPlanner, ZONES, LANDMARKS, mulberry } from './RoadPlanner.js';
import { buildKinds, InstanceField } from './SceneryKinds.js';
import { createRoadMaterial, createTerrainMaterial, createWaterMaterial } from '../render/GroundMaterials.js';
import { collapse } from '../render/bake.js';
import { REFLECT_LAYER } from '../render/Reflection.js';
import { curve, turns, FAR_TURN } from '../render/worldShader.js';

const LEN = CONFIG.ROAD_SEGMENT_LENGTH;
const HALF = CONFIG.ROAD_WIDTH * 0.5;
const COLS = [6.3, 7.8, 9.4, 11, 13, 16, 20, 26, 34, 45, 60, 80, 110, 160, 240];
const ROWS = 12;
const ROAD_ROWS = 12;
const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function valueNoise(x, z) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(z);
  let f = x - i, g = z - j;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g);
}

export class RoadManager {
  constructor(scene, { textures, reflection, tier, vehicleProtos }) {
    this.scene = scene;
    this.tier = tier;
    this.slots = tier.name === 'low' ? 7 : 8;
    this.planner = new RoadPlanner();
    this.props = new BangladeshProps();
    this.waterMat = createWaterMaterial(textures);
    this.props.waterMat = this.waterMat;
    this.props.riverWaterMat = this.waterMat;

    this.roadMat = createRoadMaterial(textures, reflection);
    this.terrainMat = createTerrainMaterial(textures);

    const { kinds, onNight } = buildKinds({ props: this.props, tier, vehicleProtos });
    this.onNight = onNight;
    this.field = new InstanceField(scene, kinds, this.slots, tier, REFLECT_LAYER);
    this.buildLandmarks();
    this.buildChunks();
    this.railway = new Railway(scene, this.planner, this.slots, tier);

    this.water = new THREE.Mesh(new THREE.PlaneGeometry(520, 560, 10, 34).rotateX(-Math.PI / 2), this.waterMat);
    this.water.frustumCulled = false;
    this.water.receiveShadow = false;
    scene.add(this.water);
    this.reset(1);
  }

  // ---------------------------------------------------------------- landmarks
  // Existing hand-made props, baked into a handful of draw calls each
  bake(build) {
    const p = this.props;
    const a0 = p.animatedAnimals.length, s0 = p.smokeEmitters.length, t0 = p.policeStrobes.length;
    const root = new THREE.Group();
    build(root, p);
    const dynamic = new Set();
    p.animatedAnimals.slice(a0).forEach((a) => ['mesh', 'head', 'tail', 'heart'].forEach((k) => a[k] && dynamic.add(a[k])));
    p.smokeEmitters.slice(s0).forEach((g) => { g.userData.noCollapse = true; dynamic.add(g); });
    p.policeStrobes.slice(t0).forEach((s) => { if (s.red) dynamic.add(s.red); if (s.blue) dynamic.add(s.blue); });
    collapse(root, { dynamic, usage: 'prop', oneSide: THREE.DoubleSide });
    root.userData.fine = root.children.filter((c) => !c.isMesh); // animated bits, hidden when far away
    root.traverse((o) => {
      if (o.isMesh) { o.castShadow = o.castShadow && this.tier.propShadows; o.frustumCulled = false; }
    });
    root.userData.solid = root.children.filter((c) => c.isMesh);
    root.visible = false;
    this.scene.add(root);
    return root;
  }

  buildLandmarks() {
    const at = (g, o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; g.add(o); return o; };
    const turn = (side, extra) => side * (Math.PI * 0.5 + extra);
    const eatery = (make, side) => (g, p) => {
      at(g, p[make](side), (HALF + 5.6) * side, 12, turn(side, 0.28));
      at(g, p.createSmokingGuysGroup(side), (HALF + 2.5) * side, 6, side > 0 ? -0.4 : 0.4);
    };
    const cows = (side) => (g, p) => {
      at(g, p.createCow(side > 0 ? 'white' : 'black'), (HALF + 3.6) * side, 11, -side * (Math.PI / 2) + 0.2);
      const calf = at(g, p.createCow('brown'), (HALF + 6.6) * side, 15, -side * (Math.PI / 2) + 0.7);
      calf.scale.setScalar(0.75);
    };
    const defs = {
      uiu: (g, p) => g.add(p.createUIUCampus(-1)),
      temple: (g, p) => at(g, p.createPuthiaTemple(-1), -21, -4),
      stage: (g, p) => createUdyan(g, p),
      turnR: (g, p) => createTurnPost(g, p, 1),
      turnL: (g, p) => createTurnPost(g, p, -1),
      cafeR: eatery('createHighwayCafe', 1),
      cafeL: eatery('createHighwayCafe', -1),
      barR: eatery('createHighwayBar', 1),
      teaR: (g, p) => at(g, p.createTeaStall(), HALF + 5.8, 12, -Math.PI / 2),
      chawniR: (g, p) => at(g, p.createJatriChawni(1), HALF + 3.4, -18, turn(1, 0.32)),
      chawniL: (g, p) => at(g, p.createJatriChawni(-1), -HALF - 3.4, -18, turn(-1, 0.32)),
      pond: (g, p) => at(g, p.createPond(14, 22), -HALF - 13, 5),
      cowsR: cows(1),
      cowsL: cows(-1),
      gate: (g, p) => {
        at(g, p.createHighwaySignGantry(CONFIG.ROAD_WIDTH), 0, -20);
        at(g, p.createPoliceCheckpost(1, CONFIG.ROAD_WIDTH), 0, -6);
      },
      bridge: (g, p) => { g.add(p.createBangladeshiRiverBridge(CONFIG.ROAD_WIDTH, LEN)); at(g, createRailBridge(), 30, 0); }
    };
    this.landmarks = {};
    Object.entries(defs).forEach(([name, make]) => {
      this.landmarks[name] = { group: this.bake(make), chunk: null };
    });
  }

  // ---------------------------------------------------------------- geometry
  buildChunks() {
    this.chunks = [];
    for (let s = 0; s < this.slots; s++) {
      const road = new THREE.PlaneGeometry(CONFIG.ROAD_WIDTH, LEN, 4, ROAD_ROWS).rotateX(-Math.PI / 2);
      const n = road.attributes.position.count, local = new Float32Array(n);
      for (let i = 0; i < n; i++) local[i] = road.attributes.position.getZ(i);
      road.setAttribute('aLocal', new THREE.BufferAttribute(local, 1));
      road.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
      const roadMesh = new THREE.Mesh(road, this.roadMat);
      roadMesh.position.y = 0.004;
      roadMesh.receiveShadow = true;

      const group = new THREE.Group();
      group.add(roadMesh);
      const sides = [-1, 1].map((side) => {
        const g = new THREE.BufferGeometry(), count = COLS.length * (ROWS + 1);
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
        g.setAttribute('aBio', new THREE.BufferAttribute(new Float32Array(count * 4), 4));
        const idx = [];
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS.length - 1; c++) {
          const a = r * COLS.length + c, b = a + 1, d = a + COLS.length, e = d + 1;
          if (side > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
        }
        g.setIndex(idx);
        const m = new THREE.Mesh(g, this.terrainMat);
        m.receiveShadow = true;
        group.add(m);
        return { side, geo: g };
      });
      // Drawn after everything standing on it: these costly shaders then skip every hidden pixel
      group.traverse((o) => { o.frustumCulled = false; o.renderOrder = 5; });
      this.scene.add(group);
      this.chunks.push({ group, road, sides, n: null });
    }
  }

  // Blend a per-chunk value across the nearest chunk border
  blend(n, zl, fn, join) {
    const here = fn(this.planner.get(n));
    const t = Math.abs(zl) / (LEN / 2);
    if (t < 0.3) return here;
    const other = fn(this.planner.get(n + (zl < 0 ? 1 : -1)) || this.planner.get(n));
    const border = join ? join(here, other) : (here + other) * 0.5;
    return lerp(here, border, smooth(t, 0.3, 1));
  }

  height(n, x, zl) {
    const ax = Math.abs(x), side = x < 0 ? -1 : 1, plan = this.planner.get(n);
    const wz = -n * LEN + zl;
    const ext = this.blend(n, zl, (p) => p.flat[side], Math.max);
    const flat = 1 - smooth(ax, ext, ext + 8);
    const base = this.blend(n, zl, (p) => ZONES[p.zone].base);
    const hill = this.blend(n, zl, (p) => ZONES[p.zone].hill);
    const rise = smooth(ax, 10.8, 16);
    let h = base + hill * smooth(ax, 15, 75) * (2 + 15 * Math.pow(valueNoise(x * 0.021 + 40, wz * 0.019), 1.5) + 2.5 * valueNoise(x * 0.07, wz * 0.07));
    h += (valueNoise(x * 0.13, wz * 0.13) - 0.5) * 0.25;
    h = lerp(h, -0.06, flat) * rise - 0.02 - smooth(ax, 6.5, 11) * 0.05 * (1 - flat);
    if (side > 0 && ax > 14) { // level ground under the railway embankment
      const off = Math.abs(ax - this.railway.x(-wz));
      h = lerp(Math.min(h, -0.1), h, smooth(off, 13, 26));
    }
    if (plan.bridge) h = lerp(-3.6, h, smooth(Math.abs(zl), 20, 27.5));
    return h;
  }

  fillTerrain(chunk, n) {
    const w = [0, 0, 0, 0];
    chunk.sides.forEach(({ side, geo }) => {
      const P = geo.attributes.position, N = geo.attributes.normal, B = geo.attributes.aBio;
      let i = 0;
      for (let r = 0; r <= ROWS; r++) {
        const zl = (r / ROWS - 0.5) * LEN;
        for (let k = 0; k < 4; k++) w[k] = this.blend(n, zl, (p) => (p.bridge ? 0 : ZONES[p.zone].bio[k]));
        const ext = this.blend(n, zl, (p) => p.flat[side], Math.max);
        for (let c = 0; c < COLS.length; c++, i++) {
          const x = COLS[c] * side, h = this.height(n, x, zl);
          P.setXYZ(i, x, h, zl);
          const e = 0.8;
          const nx = this.height(n, x - e, zl) - this.height(n, x + e, zl);
          const zc = Math.max(-29.9, Math.min(29.9, zl));
          const nz = this.height(n, x, zc - (zc > -29 ? e : 0)) - this.height(n, x, zc + (zc < 29 ? e : 0));
          const inv = 1 / Math.hypot(nx, 2 * e, nz);
          N.setXYZ(i, nx * inv, 2 * e * inv, nz * inv);
          const crop = smooth(COLS[c], ext, ext + 8);
          B.setXYZW(i, w[0] * crop, w[1] * crop, w[2], w[3]);
        }
      }
      P.needsUpdate = N.needsUpdate = B.needsUpdate = true;
    });
  }

  fillRoad(chunk, n) {
    const A = chunk.road.attributes.aRoad, L = chunk.road.attributes.aLocal, plan = this.planner.get(n);
    for (let i = 0; i < A.count; i++) {
      const zl = L.getX(i);
      A.setXYZW(i, this.blend(n, zl, (p) => p.wear), this.blend(n, zl, (p) => (p.bridge ? 0.7 : p.concrete)),
        this.blend(n, zl, (p) => (p.bridge ? 0 : ZONES[p.zone].bio[3])), plan.zebra);
    }
    A.needsUpdate = true;
  }

  // ---------------------------------------------------------------- scenery
  fillScenery(slot, n) {
    const plan = this.planner.get(n), rng = mulberry(plan.seed), f = this.field;
    const z0 = -n * LEN, r = (a, b) => a + rng() * (b - a);
    const blocked = (x, zl, pad = 1.5) => {
      const s = x < 0 ? -1 : 1, ax = Math.abs(x);
      if (s > 0 && x > 18 && Math.abs(x - this.railway.x(-z0 - zl)) < 4.6 + pad) return true;
      return plan.blocks.some((b) => b.side === s && zl > b.z0 - pad && zl < b.z1 + pad && ax < b.x + pad);
    };
    const put = (name, x, zl, rot = r(0, 6.28), scale = 1, tint = 1, pad = 1.5, sy) => {
      if (blocked(x, zl, pad)) return false;
      const y = this.height(n, x, zl);
      if (y < -1.15) return false;
      return f.put(name, x, y, z0 + zl, rot, scale, tint, sy);
    };
    const facing = (side) => -side * Math.PI / 2; // models face +Z; turn them to the road
    const scatter = (count, name, x0, x1, s0 = 0.8, s1 = 1.2, both = true) => {
      for (let i = 0; i < count; i++) {
        const side = both ? (rng() < 0.5 ? -1 : 1) : (i % 2 ? 1 : -1), t = r(0.8, 1.12);
        put(name, side * r(x0, x1), r(-29, 29), undefined, r(s0, s1), [t * r(0.92, 1.1), t, t * r(0.88, 1.05)]);
      }
    };
    const people = (count, x0, x1) => {
      const names = ['manA', 'womanA', 'manB', 'womanB', 'manC', 'womanC', 'manA', 'manB'];
      const who = () => names[Math.floor(rng() * names.length)], size = () => r(0.96, 1.08), shade = () => r(0.86, 1.14);
      for (let i = 0; i < count; i++) {
        const side = rng() < 0.5 ? -1 : 1, x = side * r(x0, x1), z = r(-24, 24);
        if (rng() < 0.5) put(who(), x, z, rng() < 0.5 ? 0 : Math.PI, size(), shade(), 0.2); // strolls along the road
        else { // stands and chats, or watches the traffic
          const rot = facing(side) + r(-0.7, 0.7);
          if (rng() < 0.6) { const d = r(0.36, 0.46); put(who(), x, z - d, r(-0.3, -0.12), size(), shade(), 0.2); put(who(), x + r(-0.12, 0.12), z + d, Math.PI + r(0.12, 0.3), size(), shade(), 0.2); } else put(who(), x, z, rot, size(), shade(), 0.2);
        }
      }
    };
    const parked = (count) => {
      for (let i = 0; i < count; i++) {
        const side = rng() < 0.6 ? 1 : -1;
        put(rng() < 0.6 ? 'rickshaw' : 'cng', side * r(8.0, 8.7), r(-26, 26), r(-0.25, 0.25) + (rng() < 0.2 ? Math.PI : 0), 1, r(0.85, 1.1), 1.2);
      }
    };
    const grass = (name, frac, x0, x1) => {
      const k = f.kinds[name], total = Math.round(k.per * frac);
      for (let i = 0; i < total; i++) {
        const side = rng() < 0.5 ? -1 : 1, q = rng(), t = r(0.42, 0.72);
        put(name, side * lerp(x0, x1, q * q), r(-30, 30), undefined, r(0.7, 1.25), [t, t, t * 0.9], 0);
      }
    };

    f.begin(slot, n);
    const lamps = ZONES[plan.zone].bio[3] > 0 && !plan.bridge;
    if (!plan.bridge) {
      f.put('pole', HALF + 2.4, 0, z0, 0);
      if (lamps) {
        f.put('lamp', 7.3, 0, z0 - 15, 0);
        f.put('lamp', -7.3, 0, z0 + 15, Math.PI);
      }
    }
    if (!plan.bridge) {
      const left = plan.landmarks.some((l) => /uiu|temple|turnL|cafeL|chawniL|gate/.test(l));
      if (!left) f.put('verge', -HALF - 0.14, 0, z0, 0);
      if (!/shohor|bazar/.test(plan.zone)) { // avenue of lime-washed trees along the left verge
        for (let i = 0; i < 4; i++) {
          const zl = -22.5 + i * 15 + r(-1, 1), x = -r(10.3, 10.8), s = r(0.66, 0.82);
          if (put('treeA', x, zl, undefined, s, [r(0.95, 1.12), r(1, 1.12), 0.92], 2.5)) f.put('limeBand', x, this.height(n, x, zl), z0 + zl, 0, s);
        }
      }
    }
    // Distant tree belt hides the edge of the fields
    if (plan.zone !== 'shohor') scatter(4, 'treeB', 95, 170, 1.3, 2.1);

    switch (plan.bridge ? 'river' : plan.zone) {
      case 'gram': {
        scatter(3, 'palmA', 11.5, 40); scatter(3, 'palmB', 11, 34); scatter(5, 'treeA', 13, 60, 0.8, 1.3); scatter(2, 'treeB', 26, 70);
        scatter(2, 'bamboo', 14, 34); scatter(5, 'banana', 11, 24); scatter(9, 'bush', 10.2, 26, 0.6, 1.4);
        ['houseA', 'houseB', 'houseC'].forEach((h) => { if (rng() < 0.75) { const s = rng() < 0.5 ? -1 : 1; put(h, s * r(17, 32), r(-22, 22), facing(s) + r(-0.4, 0.4), 1, r(0.85, 1.1), 5); } });
        scatter(2, 'hay', 14, 28); people(3, 8.6, 12); if (rng() < 0.4) parked(1);
        grass('paddy', 1, 13.5, 46); grass('grass', 0.8, 8.6, 14);
        break;
      }
      case 'shorisha': {
        scatter(3, 'palmB', 12, 46); scatter(4, 'treeA', 16, 66, 0.8, 1.4); scatter(2, 'treeB', 34, 80); scatter(8, 'bush', 10.2, 22, 0.6, 1.3);
        if (rng() < 0.4) { const s = rng() < 0.5 ? -1 : 1; put('houseB', s * r(20, 34), r(-20, 20), facing(s), 1, 1, 5); }
        scatter(2, 'hay', 14, 30); people(2, 8.6, 12);
        grass('mustard', 1, 12.8, 44); grass('grass', 0.7, 8.6, 13);
        break;
      }
      case 'bazar': {
        [-1, 1].forEach((side) => {
          for (let i = 0; i < 4; i++) {
            const zl = -22.5 + i * 15 + r(-1, 1);
            if (rng() < 0.88) put(['shopA', 'shopB', 'shopC', 'shopD'][Math.floor(rng() * 4)], side * r(12.3, 13.4), zl, facing(side), 1, [r(0.82, 1.1), r(0.82, 1.08), r(0.8, 1.06)], 6);
          }
          if (rng() < 0.7) put('towerA', side * (side > 0 ? r(44, 52) : r(27, 34)), r(-20, 20), facing(side), 1, [r(0.75, 1.1), r(0.75, 1.05), r(0.7, 1.02)], 8);
        });
        scatter(3, 'treeA', 22, 48, 0.9, 1.3); scatter(2, 'treeB', 30, 60); scatter(2, 'palmA', 20, 40); scatter(3, 'bush', 20, 34);
        people(15, 7.6, 11.4); parked(5); grass('grass', 0.15, 16, 30);
        break;
      }
      case 'shohor': {
        [-1, 1].forEach((side) => {
          for (let i = 0; i < 3; i++) {
            const t = ['towerA', 'towerB', 'towerC'][Math.floor(rng() * 3)];
            put(t, side * r(14, 16), -20 + i * 20, facing(side), 1, [r(0.7, 1.1), r(0.72, 1.05), r(0.68, 1.05)], 8, r(0.85, 1.25));
          }
          for (let i = 0; i < 2; i++) put(['towerB', 'towerC'][i], side * (side > 0 ? r(44, 60) : r(36, 58)), -14 + i * 28 + r(-4, 4), facing(side), 1.1, r(0.6, 0.95), 8, r(1.1, 1.9));
        });
        for (let i = 0; i < 4; i++) put('treeA', (i % 2 ? 1 : -1) * 10.6, -24 + i * 15, undefined, r(0.55, 0.75), r(0.9, 1.1), 2);
        people(12, 7.6, 11); parked(3);
        break;
      }
      case 'haor': {
        scatter(3, 'palmA', 10.4, 12, 0.8, 1.1); scatter(2, 'palmB', 10.4, 12); scatter(3, 'banana', 10.3, 11.6); scatter(12, 'bush', 9.8, 12.2, 0.4, 0.9);
        people(2, 8.6, 10); grass('grass', 1, 8.6, 13); grass('paddy', 0.5, 11, 14);
        break;
      }
      case 'chabagan': {
        for (let i = 0; i < 200; i++) { // terraced tea rows
          const side = i % 2 ? 1 : -1, row = Math.floor(rng() * 14);
          put('tea', side * (14.5 + row * 2.3 + r(-0.15, 0.15)), Math.round(r(-29, 29) / 1.5) * 1.5, undefined, r(0.85, 1.05), r(0.85, 1.12), 0.5);
        }
        scatter(6, 'treeA', 17, 70, 0.7, 1.1); scatter(5, 'treeB', 24, 90, 0.8, 1.3); scatter(3, 'bush', 10.5, 14);
        people(4, 8.6, 18); grass('grass', 1, 8.6, 20);
        break;
      }
      default: // river banks
        [-1, 1].forEach((d) => { scatter(1, 'palmA', 11, 26); f.put('palmB', d * 12.5, -0.2, z0 + d * 28.6, d); f.put('bush', d * 9.5, 0, z0 - d * 28.6, d, 0.8); });
    }
    if (plan.landmarks.includes('stage')) { // the park's big shade trees
      [[21, 25, 1.05], [22, -25, 1.15], [47, 24, 1.3], [50, -6, 1.35], [46, -26, 1.2]].forEach(([x, z, s], i) => f.put(i % 2 ? 'treeB' : 'treeA', x, 0, z0 + z, i * 1.9, s, [0.95, 1, 0.9]));
      [[15.5, 21], [15.2, -19], [31, 27], [36, -28], [16, 9]].forEach(([x, z], i) => f.put('bush', x, 0, z0 + z, i, 0.8));
    }
    f.end();
  }

  // ---------------------------------------------------------------- streaming
  build(n) {
    const slot = ((n % this.slots) + this.slots) % this.slots, chunk = this.chunks[slot];
    this.planner.get(n + 1); // neighbours shape our borders, wide landmarks reserve us
    chunk.n = n;
    chunk.group.position.z = -n * LEN;
    this.fillTerrain(chunk, n);
    this.fillRoad(chunk, n);
    this.railway.fill(slot, n);
    this.fillScenery(slot, n);
    this.planner.get(n).landmarks.forEach((name) => {
      const l = this.landmarks[name];
      l.group.position.z = -n * LEN;
      l.group.visible = true;
      l.chunk = n;
    });
    this.planner.forget(n - 12);
  }

  update(playerZ, time) {
    this.props.update(time);
    this.onNight();
    this.water.position.set(0, -1.25, Math.round((playerZ - 180) / 10) * 10);

    const here = Math.floor(-playerZ / LEN + 0.5);
    // At most one chunk per frame keeps streaming invisible
    if (this.head < here + this.slots - 2) this.build(++this.head);
    this.field.focus(-playerZ > (here - 0.5) * LEN + 16 ? here : here - 1, here);
    this.railway.update(playerZ, time, here - 1, this.head, this.nextCorner(playerZ));
    Object.values(this.landmarks).forEach((l) => {
      if (l.chunk === null) return;
      const ahead = playerZ + l.chunk * LEN;
      if (ahead < -62) { l.group.visible = false; l.chunk = null; return; }
      this.detail(l, ahead);
    });
  }

  detail(l, ahead) {
    const near = ahead < 110, mirror = this.tier.reflectScenery && ahead < (this.tier.name === 'high' ? 190 : 70);
    if (l.near === near && l.mirror === mirror) return;
    l.near = near; l.mirror = mirror;
    l.group.userData.fine.forEach((o) => { o.visible = near; });
    l.group.userData.solid.forEach((o) => { if (mirror) o.layers.enable(REFLECT_LAYER); else o.layers.disable(REFLECT_LAYER); });
  }

  // Feed the corners ahead to the shader; returns how hard the road turns right here
  bend(playerZ, cameraX, cameraZ, moving) {
    const d = -playerZ, list = this.planner.turns, s = this.phase;
    while (list.length && list[0].d1 < d) this.turned += list[0].k * (list[0].d1 - list.shift().d0);
    for (let i = 0; i < 2; i++) {
      const t = moving && list[i];
      Object.assign(turns[i], t ? { x: Math.max(0, t.d0 - d), y: Math.max(0, t.d1 - d), z: t.k } : FAR_TURN);
    }
    curve.x = cameraX;
    curve.y = moving ? smooth(d, 60, 320) * (0.00009 * Math.sin(d / 210 + s * 1.7) + 0.00005 * Math.sin(d / 97 + s)) : 0;
    curve.z = playerZ - cameraZ;
    const now = moving && list[0] && d > list[0].d0 ? list[0] : null;
    this.heading = this.turned + (now ? now.k * (d - now.d0) : 0);
    return now ? now.k : 0;
  }

  // Next police corner ahead, for the HUD warning
  nextCorner(playerZ) {
    const t = this.planner.turns.find((q) => q.sharp && q.d1 > -playerZ);
    return t ? { right: t.k > 0, metres: t.d0 + playerZ } : null;
  }

  reset(seed = Math.floor(Math.random() * 1e9)) {
    this.planner.reset(seed);
    this.phase = (seed % 628) / 100;
    this.turned = 0; this.heading = 0;
    Object.values(this.landmarks).forEach((l) => { l.group.visible = false; l.chunk = null; });
    this.head = -2;
    this.field.focus(-1, 0);
    while (this.head < this.slots - 2) this.build(++this.head);
    this.railway.reset();
  }
}

export { LANDMARKS };
