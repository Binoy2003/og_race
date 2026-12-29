// ==========================================
// OG_RACE - BUSY HIGHWAY TRAFFIC
// Dense three-lane flow with rickshaws, CNGs, buses and cow trucks that keep
// their distance, queue behind slower vehicles, and always leave a way through.
// ==========================================

import { TrafficVehicle } from '../models/TrafficVehicles.js';
import { CONFIG } from '../config.js';
import { REFLECT_LAYER } from '../render/Reflection.js';

const MIX = ['bus', 'truck', 'cng', 'sedan', 'cow_truck', 'auto', 'suv', 'bus', 'truck', 'rickshaw', 'auto', 'sedan', 'bus', 'truck', 'suv', 'cng', 'auto', 'rickshaw', 'sedan', 'cow_truck', 'suv', 'bus', 'truck', 'cng', 'auto', 'rickshaw'];
// Slow vehicles keep left, as on a real Bangladeshi highway. [type, weight]
const LANE_TYPES = [
  [['rickshaw', 4], ['auto', 4], ['cng', 3], ['cow_truck', 1], ['truck', 2]],
  [['cng', 1], ['auto', 1], ['truck', 4], ['cow_truck', 2], ['bus', 4], ['suv', 1]],
  [['bus', 3], ['sedan', 4], ['suv', 4], ['truck', 1]]
];
const LANE_SPEED = [[30, 38], [40, 48], [48, 58]];
const VIEW = 235;
const rand = (a, b) => a + Math.random() * (b - a);

export class TrafficManager {
  constructor(scene, poolSize, mirrorRange = 80) {
    this.mirrorRange = mirrorRange;
    this.pool = [];
    this.activeVehicles = [];
    for (let i = 0; i < poolSize; i++) {
      const v = new TrafficVehicle(MIX[i % MIX.length]);
      v.despawn();
      this.pool.push(v);
      scene.add(v.group);
    }
    this.openLane = 1;
    this.gapLeft = 0;
  }

  pick(lane) {
    const free = LANE_TYPES[lane].filter(([t]) => this.pool.some((v) => !v.active && v.type === t));
    let total = free.reduce((s, [, w]) => s + w, 0), r = Math.random() * total;
    for (const [t, w] of free) { r -= w; if (r <= 0) return this.pool.find((v) => !v.active && v.type === t); }
    return this.pool.find((v) => !v.active) || null;
  }

  // One row across the road. A lane next to the previous opening always stays clear.
  spawnRow(z, difficulty) {
    const step = Math.floor(Math.random() * 3) - 1;
    this.openLane = Math.max(0, Math.min(2, this.openLane + step));
    const lanes = [0, 1, 2].filter((l) => l !== this.openLane);
    if (Math.random() > 0.55 + difficulty * 0.3) lanes.splice(Math.floor(Math.random() * 2), 1);
    lanes.forEach((lane) => {
      const zz = z - rand(0, 7);
      if (this.activeVehicles.some((v) => v.lane === lane && Math.abs(v.group.position.z - zz) < 13)) return;
      const v = this.pick(lane);
      if (!v) return;
      let speed = rand(...LANE_SPEED[lane]) + difficulty * 16;
      if (v.type === 'rickshaw' || v.type === 'auto') speed = Math.min(speed, 30) + difficulty * 6;
      v.spawn(lane, zz, speed);
      this.activeVehicles.push(v);
    });
  }

  update(player, playerSpeedKmh, distanceMeters, delta, onNearMiss) {
    const playerZ = player.group.position.z, playerX = player.group.position.x;
    const difficulty = Math.min(1, distanceMeters / 5000);

    // Spacing is measured in reaction time, so boosting never becomes unfair
    const closing = Math.max(6, (playerSpeedKmh - 45) / 3.6);
    this.gapLeft -= closing * delta;
    if (this.gapLeft <= 0) {
      this.gapLeft = Math.max(25, closing * (1.35 - difficulty * 0.3)) * rand(0.9, 1.35);
      this.spawnRow(playerZ - VIEW, difficulty);
    }

    this.follow();
    this.openWalls(playerZ);

    for (let i = this.activeVehicles.length - 1; i >= 0; i--) {
      const v = this.activeVehicles[i];
      v.update(playerSpeedKmh, delta);
      const z = v.group.position.z, mirror = playerZ - z < this.mirrorRange;
      if (v.mirror !== mirror) { v.mirror = mirror; v.group.traverse((o) => { if (mirror) o.layers.enable(REFLECT_LAYER); else o.layers.disable(REFLECT_LAYER); }); }
      if (z > playerZ + CONFIG.TRAFFIC.DESPAWN_DISTANCE || z < playerZ - VIEW - 90) {
        v.despawn();
        this.activeVehicles.splice(i, 1);
        continue;
      }
      if (!v.hasBeenOvertaken) {
        const dz = Math.abs(z - playerZ), dx = Math.abs(v.group.position.x - playerX);
        if (dz < CONFIG.SCORING.NEAR_MISS_DIST_Z && dx < CONFIG.SCORING.NEAR_MISS_DIST_X && dx > 0.5 && playerSpeedKmh > v.speed + 12) {
          v.hasBeenOvertaken = true;
          if (onNearMiss) onNearMiss(v);
        } else if (playerZ < z - 4) v.hasBeenOvertaken = true;
      }
    }
  }

  // Slow down behind whoever is ahead in the same lane
  follow() {
    const list = this.activeVehicles;
    for (const v of list) {
      v.pace = 1;
      let gap = Infinity, lead = null;
      for (const o of list) {
        if (o === v || (o.lane !== v.lane && Math.abs(o.group.position.x - v.group.position.x) > 2.2)) continue;
        const d = v.group.position.z - o.group.position.z;
        if (d > 0 && d < gap) { gap = d; lead = o; }
      }
      if (!lead) continue;
      const clear = gap - (v.collisionSize.z + lead.collisionSize.z) * 0.5;
      if (clear < 12) v.pace = Math.min(1, (lead.currentSpeed / v.speed) * Math.min(1, Math.max(0, clear / 5)));
    }
  }

  // If drift ever lines up all three lanes, stretch the group apart before the player arrives
  openWalls(playerZ) {
    const ahead = this.activeVehicles.filter((v) => v.group.position.z < playerZ - 4 && v.group.position.z > playerZ - 210);
    for (const a of ahead) {
      const near = [0, 1, 2].map((lane) => ahead.find((v) => v.lane === lane && Math.abs(v.group.position.z - a.group.position.z) < 27));
      if (near.some((v) => !v)) continue;
      near.sort((p, q) => p.group.position.z - q.group.position.z);
      // The leader only pulls away if its own lane is clear in front
      const lead = near[0], lz = lead.group.position.z;
      const boxed = this.activeVehicles.some((o) => o !== lead && o.lane === lead.lane && lz - o.group.position.z > 0 && lz - o.group.position.z < 18);
      if (!boxed) lead.pace = Math.max(lead.pace, 1.7);
      near[2].pace = Math.min(near[2].pace, 0.35);
    }
  }

  onPlayerHorn(player) {
    const playerZ = player.group.position.z, playerX = player.group.position.x;
    let best = null, bestD = 65;
    this.activeVehicles.forEach((v) => {
      const dz = playerZ - v.group.position.z;
      if (dz > 4 && dz < bestD && Math.abs(v.group.position.x - playerX) < 2.4 && !v.isYielding) { best = v; bestD = dz; }
    });
    if (best) best.yieldLane(this.activeVehicles);
  }

  checkCollision(player) {
    return this.activeVehicles.find((v) => player.box.intersectsBox(v.box)) || null;
  }

  clear() {
    this.activeVehicles.forEach((v) => v.despawn());
    this.activeVehicles.length = 0;
  }

  reset() {
    this.clear();
    this.openLane = 1;
    this.gapLeft = 0;
    for (let z = 62; z < VIEW; z += rand(27, 37)) this.spawnRow(-z, 0);
  }
}
