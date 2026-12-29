// ==========================================
// OG_RACE - PLAYER VEHICLE BAKING
// Collapses a hand-built vehicle onto shared PBR surfaces while keeping its
// moving parts (wheels, springs, heads, legs, lamps, flames) separate.
// ==========================================

import { DoubleSide } from 'three';
import { collapse, setLayer } from '../render/bake.js';
import { contactShadow } from './contactShadow.js';
import { REFLECT_LAYER } from '../render/Reflection.js';

export function upgradeVehicle(v) {
  collapse(v.group, { dynamic: new Set(v.dynamic), usage: 'vehicle', uvScale: 0.8, oneSide: DoubleSide });
  setLayer(v.group, REFLECT_LAYER);
  v.group.add(contactShadow(v.collisionSize)); // after setLayer: not mirrored
  v.exhaustFires.forEach((f) => { f.castShadow = false; });
  return v;
}
