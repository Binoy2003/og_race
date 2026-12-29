// ==========================================
// OG_RACE - ENDLESS ROUTE PLANNER
// Decides what every 60 m of highway looks like: district, landmarks, terrain
// and road condition. Seeded per run and never loops.
// ==========================================

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hill: rolling height, base: field level, bio: [paddy, mustard, town, lamps], road: [wear, concrete]
export const ZONES = {
  gram:     { hill: 0.05, base: -0.55, bio: [1, 0, 0, 0],    road: [0.55, 0],   bends: 1.0 },
  shorisha: { hill: 0.08, base: -0.50, bio: [0.2, 1, 0, 0],  road: [0.70, 0],   bends: 1.1 },
  bazar:    { hill: 0,    base: -0.05, bio: [0, 0, 1, 1],    road: [0.85, 0.1], bends: 0.6 },
  shohor:   { hill: 0,    base: -0.05, bio: [0, 0, 1, 1],    road: [0.35, 0.75], bends: 0.5 },
  haor:     { hill: 0.02, base: -2.3,  bio: [0, 0, 0, 0],    road: [0.45, 0.3], bends: 0.9 },
  chabagan: { hill: 1.0,  base: 0.2,   bio: [0, 0, 0, 0],    road: [0.60, 0],   bends: 1.5 }
};

// side: -1 left, 1 right, 0 both. z: [from, to] in chunk space that scenery must avoid, x: depth
export const LANDMARKS = {
  uiu:      { side: -1, z: [-58, 58], x: 110, gap: 40, zones: ['shohor', 'bazar'], big: 1 },
  temple:   { side: -1, z: [-30, 28], x: 66, gap: 45, zones: ['gram', 'shorisha', 'haor'], big: 1 },
  stage:    { side: 1, z: [-30, 26], x: 52, gap: 34, zones: ['bazar', 'chabagan', 'shorisha'], big: 1 },
  cafeR:    { side: 1, z: [0, 25], x: 22, gap: 16, zones: ['bazar', 'shohor', 'chabagan'] },
  cafeL:    { side: -1, z: [0, 25], x: 22, gap: 16, zones: ['bazar', 'shohor', 'shorisha'] },
  barR:     { side: 1, z: [0, 25], x: 22, gap: 22, zones: ['shohor', 'bazar'] },
  teaR:     { side: 1, z: [6, 19], x: 18, gap: 7, zones: ['gram', 'shorisha', 'haor', 'chabagan', 'bazar'] },
  chawniR:  { side: 1, z: [-27, -9], x: 16, gap: 9, zones: ['gram', 'shorisha', 'bazar', 'shohor', 'haor', 'chabagan'] },
  chawniL:  { side: -1, z: [-27, -9], x: 16, gap: 12, zones: ['gram', 'shorisha', 'bazar', 'shohor'] },
  pond:     { side: -1, z: [-9, 19], x: 30, gap: 8, zones: ['gram', 'shorisha', 'chabagan'] },
  cowsR:    { side: 1, z: [2, 24], x: 16, gap: 5, zones: ['gram', 'shorisha', 'haor', 'chabagan'] },
  cowsL:    { side: -1, z: [2, 24], x: 16, gap: 5, zones: ['gram', 'shorisha', 'haor'] },
  gate:     { side: 1, z: [-24, 6], x: 16, gap: 0, zones: [] },
  bridge:   { side: 0, z: [-30, 30], x: 90, gap: 0, zones: [] }
};
const SMALL = Object.keys(LANDMARKS).filter((k) => LANDMARKS[k].zones.length && !LANDMARKS[k].big);
const BIG = Object.keys(LANDMARKS).filter((k) => LANDMARKS[k].big);

export class RoadPlanner {
  constructor() { this.reset(1); }

  reset(seed) {
    this.seed = seed;
    this.rng = mulberry(seed);
    this.plans = new Map();
    this.last = {};
    this.zone = null;
    this.recent = [];
    this.left = 0;
    this.bridgeIn = 6 + Math.floor(this.rng() * 3);
    this.bigIn = 4;
    this.next = -2;
  }

  get(n) {
    while (this.next <= n) this.plan(this.next++);
    return this.plans.get(n);
  }

  forget(n) { this.plans.delete(n); }

  pickZone() {
    const names = Object.keys(ZONES).filter((z) => !this.recent.includes(z));
    this.zone = names[Math.floor(this.rng() * names.length)];
    this.recent.push(this.zone);
    if (this.recent.length > 3) this.recent.shift();
    this.left = 6 + Math.floor(this.rng() * 5); // 360 - 600 m per district
  }

  plan(n) {
    const r = this.rng;
    if (n < 3) { // Opening scene: campus town around the start line
      this.zone = 'bazar'; this.left = 3; this.recent = ['bazar'];
    } else if (this.left-- <= 0) this.pickZone();

    const z = ZONES[this.zone];
    const p = {
      n, zone: this.zone, landmarks: [], bridge: false, blocks: [],
      flat: { '-1': 0, 1: 0 }, seed: (this.seed * 7919 + n * 104729) >>> 0,
      zebra: 0, wear: Math.min(1, z.road[0] * (0.6 + r() * 0.8)), concrete: z.road[1] * (r() < 0.75 ? 1 : 0.2)
    };
    this.plans.set(n, p);

    const add = (name) => {
      p.landmarks.push(name);
      this.last[name] = n;
      this.block(p, name, 0);
      // Wide landmarks also reserve the neighbouring chunks
      const L = LANDMARKS[name];
      if (L.z[0] < -30 || L.z[1] > 30) { p.spill = name; }
    };
    const prev = this.plans.get(n - 1);
    if (prev && prev.spill) this.block(p, prev.spill, 60);

    if (n === 1) { add('uiu'); this.reserveBack(n, 'uiu'); add('cafeR'); return; }
    if (n < 1) { if (n === 0) add('chawniR'); return; }

    this.bridgeIn--; this.bigIn--;
    if (this.bridgeIn === 1 && !p.blocks.length) { add('gate'); return; }
    if (this.bridgeIn <= 0) {
      const ready = prev && prev.landmarks.includes('gate') && !p.blocks.length;
      if (ready) {
        p.bridge = true; add('bridge');
        this.bridgeIn = 9 + Math.floor(r() * 8) - (this.zone === 'haor' ? 3 : 0);
        return;
      }
      this.bridgeIn = 2;
    }

    const free = (name, gapScale = 1) => {
      const L = LANDMARKS[name];
      return L.zones.includes(this.zone) && n - (this.last[name] ?? -999) >= L.gap * gapScale && !p.blocks.some((b) => b.side === L.side && b.z0 < L.z[1] && b.z1 > L.z[0]);
    };
    if (this.bigIn <= 0 && this.bridgeIn > 3) {
      const opts = BIG.filter((b) => free(b) && !(prev && prev.landmarks.length && LANDMARKS[b].z[0] < -30));
      if (opts.length) {
        const b = opts[Math.floor(r() * opts.length)];
        add(b);
        if (LANDMARKS[b].z[0] < -30) this.reserveBack(n, b);
        this.bigIn = 9 + Math.floor(r() * 6);
      }
    }
    const count = r() < 0.55 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const opts = SMALL.filter((s) => free(s));
      if (!opts.length) break;
      // Prefer whatever has not been seen for longest
      opts.sort((a, b) => (this.last[a] ?? -99) - (this.last[b] ?? -99));
      add(opts[Math.floor(r() * r() * opts.length)]);
    }
    if (z.bio[2] && r() < 0.3) p.zebra = 1;
  }

  block(p, name, shift) {
    const L = LANDMARKS[name];
    (L.side ? [L.side] : [-1, 1]).forEach((side) => {
      p.blocks.push({ side, z0: L.z[0] + shift, z1: L.z[1] + shift, x: L.x });
      if (name !== 'bridge') p.flat[side] = Math.max(p.flat[side], L.x); // level ground this far out
    });
  }

  // The chunk before was planned already but is not drawn yet
  reserveBack(n, name) {
    const p = this.plans.get(n - 1);
    if (p) this.block(p, name, -60);
  }
}
