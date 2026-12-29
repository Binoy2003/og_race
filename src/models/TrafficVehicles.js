// ==========================================
// OG_RACE - TRAFFIC VEHICLE POOL
// Wraps the Bangladeshi highway models with speed, lane and collision logic.
// ==========================================

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { collapse, setLayer } from '../render/bake.js';
import { REFLECT_LAYER } from '../render/Reflection.js';
import { contactShadow } from './contactShadow.js';
import { DeshiCNG } from './DeshiCNG.js';
import { DeshiRickshaw } from './DeshiRickshaw.js';
import { DeshiTruck } from './DeshiTruck.js';
import { buildAuto, buildCar, buildCoach, buildLorry, buildMicro } from './DeshiTraffic.js';

// Baked models are shared: three colour variants per type, cloned into the pool
const baked = new Map();
const VARIANTS = 3;
const made = {};

export class TrafficVehicle {
  constructor(type = 'sedan') {
    this.type = type;
    this.group = new THREE.Group();
    this.group.name = `traffic_${type}`;

    this.speed = 75; // km/h
    this.lane = 0;
    this.active = false;
    this.hasBeenOvertaken = false;

    // Collision Bounding Box (pre-allocated vector to prevent per-frame GC allocations)
    this.box = new THREE.Box3();
    this.collisionSize = new THREE.Vector3(1.8, 1.4, 4.5);
    this._boxCenter = new THREE.Vector3();

    const single = type === 'cng' || type === 'rickshaw';
    made[type] = (made[type] ?? -1) + 1;
    const key = type + (single ? 0 : made[type] % VARIANTS);
    if (!baked.has(key)) {
      this.buildModel();
      collapse(this.group, { usage: 'vehicleTraffic', oneSide: THREE.DoubleSide });
      setLayer(this.group, REFLECT_LAYER);
      this.group.add(contactShadow(this.collisionSize)); // after setLayer: not mirrored
      baked.set(key, { parts: [...this.group.children], size: this.collisionSize.clone() });
    } else {
      const b = baked.get(key);
      this.collisionSize.copy(b.size);
      b.parts.forEach((m) => this.group.add(m.clone()));
    }
  }

  buildModel() {
    const v = made[this.type] % VARIANTS, build = { bus: buildCoach, truck: buildLorry, auto: buildAuto, sedan: buildCar, suv: buildMicro }[this.type];
    if (build) { this.collisionSize.copy(build(this.group, v)); return; }
    const model = this.type === 'cng' ? new DeshiCNG({ lite: true }) : this.type === 'rickshaw' ? new DeshiRickshaw({ lite: true })
      : new DeshiTruck({ lite: true, colour: v });
    model.exhaustFires.forEach((f) => { f.visible = false; });
    this.collisionSize.copy(model.collisionSize);
    this.group.add(model.group);
  }

  spawn(laneIndex, zPos, speedKmh) {
    this.lane = laneIndex;
    this.speed = speedKmh;
    this.currentSpeed = speedKmh; // eased towards speed * pace
    this.pace = 1; // car-following adjusts this
    this.active = true;
    this.hasBeenOvertaken = false;
    this.isYielding = false;

    const laneX = CONFIG.LANES[laneIndex];
    this.targetX = laneX;
    this.group.position.set(laneX, 0, zPos);
    this.group.visible = true;

    this.updateBoundingBox();
  }

  // When player honks horn, traffic car yields to an adjacent free lane!
  yieldLane(activeVehicles) {
    if (this.isYielding) return;

    const candidates = [];
    if (this.lane > 0) candidates.push(this.lane - 1);
    if (this.lane < CONFIG.LANES.length - 1) candidates.push(this.lane + 1);

    for (const candLane of candidates) {
      const candX = CONFIG.LANES[candLane];
      const isBlocked = activeVehicles.some((other) => {
        if (other === this || !other.active) return false;
        const dz = Math.abs(other.group.position.z - this.group.position.z);
        const dx = Math.abs(other.group.position.x - candX);
        return dz < 20 && dx < 2.0;
      });

      if (!isBlocked) {
        this.lane = candLane;
        this.targetX = candX;
        this.isYielding = true;
        this.speed = Math.min(130, this.speed + 8);
        break;
      }
    }
  }

  despawn() {
    this.active = false;
    this.isYielding = false;
    this.group.visible = false;
    this.group.position.set(0, -100, 0);
  }

  update(playerSpeedKmh, delta) {
    if (!this.active) return;

    this.currentSpeed += (this.speed * this.pace - this.currentSpeed) * Math.min(1, delta * 1.6);
    const forwardMs = (this.currentSpeed * 1000) / 3600;
    this.group.position.z -= forwardMs * delta;

    // Smooth lane shift when yielding
    if (this.targetX !== undefined) {
      const diffX = this.targetX - this.group.position.x;
      if (Math.abs(diffX) > 0.04) {
        this.group.position.x += Math.sign(diffX) * Math.min(Math.abs(diffX), delta * 4.4);
      } else {
        this.group.position.x = this.targetX;
        this.isYielding = false;
      }
    }


    this.updateBoundingBox();
  }

  updateBoundingBox() {
    this._boxCenter.copy(this.group.position);
    this._boxCenter.y += this.collisionSize.y * 0.5;
    this.box.setFromCenterAndSize(this._boxCenter, this.collisionSize);
  }
}
