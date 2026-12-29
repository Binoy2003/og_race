// ==========================================
// OG_RACE - PLAYER VEHICLE PBR UPGRADE
// Bakes the hand-built truck, rickshaw and CNG onto shared PBR surfaces
// (clear-coated paint, brushed steel, rubber) and makes the lamps and
// boost flames genuinely emissive so they bloom.
// ==========================================

import { DoubleSide } from 'three';
import { collapse, setLayer } from '../render/bake.js';
import { REFLECT_LAYER } from '../render/Reflection.js';

const FLAME_GAIN = 5;

export function upgradeVehicle(v) {
  const dynamic = new Set([
    v.bodyGroup, v.frontWheel, v.coupleGroup, v.bellMesh,
    ...v.wheels, ...(v.frontWheels || []), ...v.headlights, ...v.brakeLights, ...v.exhaustFires,
    ...(v.cows || []).map((c) => c.head), ...(v.pullerLegs || []).map((l) => (l.isObject3D ? l : null))
  ].filter(Boolean));

  ['cowWhiteMat', 'cowBrownMat', 'cowBlackMat', 'cowFawnMat', 'snoutMat'].forEach((k) => { if (v[k]) v[k].userData.organic = true; });
  collapse(v.group, { dynamic, usage: 'vehicle', uvScale: 0.8, oneSide: DoubleSide, bevel: true });
  setLayer(v.group, REFLECT_LAYER);

  v.headlights.forEach((h) => { h.material = h.material.clone(); h.material.color.setRGB(7, 6.2, 4.6); });
  if (v.taillightMat) {
    v.taillightMat.emissiveIntensity = 2.6;
    v.brakeActiveMat.emissiveIntensity = 11;
  }
  v.exhaustFires.forEach((f) => { f.material.color.multiplyScalar(FLAME_GAIN); f.material.fog = false; });

  // Animation code sets plain colours each frame; lift them into HDR afterwards
  const update = v.update.bind(v);
  const recolours = v.exhaustFires.map((f) => f.material);
  const tails = v.taillightMat ? [] : v.brakeLights.map((b) => b.material).filter((m) => m && m.color);
  v.update = (speed, x, tx, braking, boosting, delta) => {
    const before = recolours.map((m) => m.color.r);
    update(speed, x, tx, braking, boosting, delta);
    recolours.forEach((m, i) => { if (m.color.r !== before[i] || m.color.r <= 1) m.color.multiplyScalar(m.color.r <= 1 ? FLAME_GAIN : 1); });
    tails.forEach((m) => m.color.setRGB(braking ? 9 : 2.6, 0.06, 0.03));
  };
  return v;
}
