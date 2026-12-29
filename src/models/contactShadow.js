// ==========================================
// OG_RACE - CONTACT SHADOW
// Soft dark patch under a vehicle, so its tyres sit on the road even where
// the sun shadow falls to one side. One material and one draw per vehicle.
// ==========================================

import * as THREE from 'three';

let geometry, material;

function shared() {
  if (material) return;
  // Segments along the length let the patch follow bends and hills
  geometry = new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2);
  const n = 64, data = new Uint8Array(n * n * 4);
  const edge = (t) => { const k = Math.min(1, Math.max(0, (1 - Math.abs(t)) / 0.42)); return k * k * (3 - 2 * k); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    data[(y * n + x) * 4 + 3] = 255 * edge(((x + 0.5) / n) * 2 - 1) * edge(((y + 0.5) / n) * 2 - 1);
  }
  const map = new THREE.DataTexture(data, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  material = new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

// size = collision size (x width, z length)
export function contactShadow(size) {
  shared();
  const m = new THREE.Mesh(geometry, material);
  m.name = 'contactShadow';
  m.position.y = 0.015;
  m.scale.set(size.x * 1.3 + 0.12, 1, size.z * 1.1 + 0.15);
  m.renderOrder = 1;
  return m;
}
