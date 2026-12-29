// ==========================================
// OG_RACE - STATIC MESH BAKING
// Collapses props and vehicles built from hundreds of small meshes into a few
// merged meshes that share PBR materials. Animated parts stay separate.
// ==========================================

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = new Map();
let ctx = { tex: null, clearcoat: false };
const nightMaterials = new Set(); // lit signs / windows: brighter after dark

export function configureBake(tex, clearcoat) { ctx = { tex, clearcoat }; }
export function setNightGlow(n) {
  nightMaterials.forEach((m) => { m.emissiveIntensity = m.userData.day + (m.userData.nightI - m.userData.day) * n; });
}
export function registerNightMaterial(mat, day, night) {
  mat.userData.day = day;
  mat.userData.nightI = night;
  nightMaterials.add(mat);
  return mat;
}

// Surface response travels with the vertices (roughness, metalness, glow), so
// paint, steel, rubber and lamps of one object share a single draw call.
const SURF = {
  gloss: [0.42, 0.12, 0], rough: [1.0, 0, 0], steel: [0.42, 0.9, 0], iron: [0.95, 0.6, 0], glow: [1, 0, 1]
};

export function surfaceMaterial(side = THREE.FrontSide, usage = '') {
  const key = `surf|${side}|${usage}`;
  if (cache.has(key)) return cache.get(key);
  const t = ctx.tex.surface;
  const paint = usage === 'vehicle' && ctx.clearcoat;
  const Mat = paint ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const mat = new Mat({ vertexColors: true, side, map: t.map, normalMap: t.nrm, normalScale: new THREE.Vector2(1, 1).multiplyScalar(/vehicle/.test(usage) ? 0.12 : 0.6) });
  if (paint) { mat.clearcoat = 1; mat.clearcoatRoughness = 0.12; }
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 aSurf; varying vec3 vSurf;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = aSurf;');
    sh.fragmentShader = 'varying vec3 vSurf;\n' + sh.fragmentShader
      // normal map alpha holds roughness detail: one fetch instead of two
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( vSurf.x * texture2D( normalMap, vNormalMapUv ).a * 1.15, 0.04, 1.0 );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vSurf.z; diffuseColor.rgb *= 1.0 - vSurf.z;');
    if (paint) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= 1.0 - smoothstep( 0.45, 0.7, vSurf.x );');
  };
  mat.customProgramCacheKey = () => 'surf' + paint;
  cache.set(key, mat);
  return mat;
}

function classify(m) {
  if (m.userData.shared) return null;
  const lit = m.isMeshStandardMaterial;
  const c = m.color || new THREE.Color(1, 1, 1);
  if (m.map || m.alphaMap || m.emissiveMap || m.transparent || !(lit || m.isMeshBasicMaterial)) return null;
  if (!lit) {
    const bright = Math.max(c.r, c.g, c.b) > 0.45 ? 2.6 : 1;
    return { kind: bright > 1 ? 'glow' : 'rough', color: c.clone().multiplyScalar(bright) };
  }
  const e = m.emissive;
  const ei = Math.max(e.r, e.g, e.b) * m.emissiveIntensity;
  if (ei > 0.25) return { kind: 'glow', color: c.clone().multiplyScalar(0.25).add(e.clone().multiplyScalar(m.emissiveIntensity * 1.6)) };
  const metal = m.metalness > 0.65;
  const kind = metal ? (m.roughness < 0.5 ? 'steel' : 'iron') : (m.roughness < 0.5 ? 'gloss' : 'rough');
  return { kind, color: c };
}

function texturedMaterial(m, usage) {
  if (m.userData.shared) return m;
  const h = (c) => (c ? c.getHexString() : '');
  const key = ['tex', usage, m.type, m.map && m.map.uuid, m.emissiveMap && m.emissiveMap.uuid, m.alphaMap && m.alphaMap.uuid,
    h(m.color), h(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, m.side, m.transparent, m.opacity,
    m.alphaTest, m.blending, m.depthWrite].join('|');
  if (cache.has(key)) return cache.get(key);
  const mat = m.clone();
  if (mat.map && mat.map.isCanvasTexture) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.anisotropy = 4;
    mat.map.needsUpdate = true;
  }
  if (mat.isMeshPhysicalMaterial) { mat.transmission = 0; }
  if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
  // Painted boards and signs stay readable against the light, and after dark
  if (usage && mat.isMeshStandardMaterial && mat.map && !mat.emissiveMap && !mat.userData.unlit && mat.metalness < 0.5) {
    mat.emissiveMap = mat.map; mat.emissive.setRGB(1, 1, 1);
    registerNightMaterial(mat, usage === 'prop' ? 0.14 : 0.05, 0.4);
  }
  mat.vertexColors = false;
  mat.flatShading = false;
  cache.set(key, mat);
  return mat;
}

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

// Extract one (sub)geometry as plain non-indexed position/normal/uv/color
const ROUND = /Sphere|Cylinder|Torus|Tube|Capsule|Cone|Circle|Ring|Lathe/;
function extract(geo, matrix, color, surf, boxUV, uvScale, start = 0, count = Infinity, cluster = 0) {
  const idx = geo.index;
  const total = idx ? idx.count : geo.attributes.position.count;
  const n = Math.min(count, total - start);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const nm = new THREE.Matrix3().getNormalMatrix(matrix);
  const flip = matrix.determinant() < 0;
  for (let i = 0; i < n; i++) {
    const tri = i - (i % 3);
    const k = flip ? tri + (2 - (i % 3)) : i;
    const s = idx ? idx.getX(start + k) : start + k;
    _v.fromBufferAttribute(P, s).applyMatrix4(matrix);
    _n.fromBufferAttribute(N, s).applyMatrix3(nm).normalize();
    pos.set([_v.x, _v.y, _v.z], i * 3);
    nor.set([_n.x, _n.y, _n.z], i * 3);
    if (!boxUV && U) uv.set([U.getX(s), U.getY(s)], i * 2);
  }
  const snap = cluster && ROUND.test(geo.type);
  if (snap) for (let i = 0; i < pos.length; i++) pos[i] = Math.round(pos[i] / cluster) * cluster;
  if (boxUV) { // world-scale box projection per triangle, so detail never stretches
    for (let t = 0; t + 2 < n; t += 3) {
      const ax = Math.abs(nor[t * 3] + nor[t * 3 + 3] + nor[t * 3 + 6]);
      const ay = Math.abs(nor[t * 3 + 1] + nor[t * 3 + 4] + nor[t * 3 + 7]);
      const az = Math.abs(nor[t * 3 + 2] + nor[t * 3 + 5] + nor[t * 3 + 8]);
      for (let j = t; j < t + 3; j++) {
        const x = pos[j * 3], y = pos[j * 3 + 1], z = pos[j * 3 + 2];
        uv[j * 2] = (ax > ay && ax > az ? z : x) * uvScale;
        uv[j * 2 + 1] = (ay >= ax && ay >= az ? z : y) * uvScale;
      }
    }
  }
  // Clustered round parts lose the triangles that collapsed to nothing
  let m = n;
  if (snap) {
    m = 0;
    const same = (a, b) => pos[a * 3] === pos[b * 3] && pos[a * 3 + 1] === pos[b * 3 + 1] && pos[a * 3 + 2] === pos[b * 3 + 2];
    for (let t = 0; t + 2 < n; t += 3) {
      if (same(t, t + 1) || same(t + 1, t + 2) || same(t, t + 2)) continue;
      pos.copyWithin(m * 3, t * 3, t * 3 + 9);
      nor.copyWithin(m * 3, t * 3, t * 3 + 9);
      uv.copyWithin(m * 2, t * 2, t * 2 + 6);
      m += 3;
    }
    if (!m) return null;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, m * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, m * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv.slice(0, m * 2), 2));
  if (color) {
    const col = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) col.set([color.r, color.g, color.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sf = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) sf.set(surf, i * 3);
    g.setAttribute('aSurf', new THREE.BufferAttribute(sf, 3));
  }
  return g;
}

// Real bodywork has no razor edges: swap plain boxes for softly bevelled ones
function bevelled(geo, organic) {
  if (geo.type !== 'BoxGeometry') return geo;
  const { width: w, height: h, depth: d } = geo.parameters;
  const min = Math.min(w, h, d);
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()), c = geo.boundingBox.getCenter(new THREE.Vector3());
  if (min < 0.05 || Math.abs(size.x - w) + Math.abs(size.y - h) + Math.abs(size.z - d) > 0.01) return geo;
  const r = organic ? min * 0.46 : Math.min(0.06, min * 0.3);
  return new RoundedBoxGeometry(w, h, d, organic ? 4 : 2, r).translate(c.x, c.y, c.z);
}

/**
 * Collapse `node` in place.
 * dynamic: Set of descendants that animation code keeps moving. They stay as
 *          the same objects, under a wrapper that preserves their local frame.
 */
export function collapse(node, { dynamic = new Set(), usage = '', uvScale = 0.5, cluster = 0, oneSide, bevel = false } = {}) {
  const buckets = new Map();
  const keep = [];

  const visit = (obj, matrix) => {
    obj.children.forEach((child) => {
      if (dynamic.has(child) || child.isLine || child.isPoints || child.isSprite || child.isInstancedMesh) {
        keep.push([child, matrix.clone()]);
        return;
      }
      if (!child.visible || child.isLight) return;
      if (child.matrixAutoUpdate) child.updateMatrix();
      const m = matrix.clone().multiply(child.matrix);
      if (child.isMesh) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const groups = Array.isArray(child.material) && child.geometry.groups.length
          ? child.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
        groups.forEach((g) => {
          const src = mats[g.materialIndex] || mats[0];
          if (!src || src.visible === false) return;
          const c = classify(src);
          const mat = c ? surfaceMaterial(oneSide ?? src.side, usage) : texturedMaterial(src, usage);
          const geo = extract(bevel && c && groups.length === 1 ? bevelled(child.geometry, src.userData.organic) : child.geometry, m, c && c.color, c && SURF[c.kind], !!c, uvScale, g.start, g.count, cluster);
          if (!geo) return;
          if (!buckets.has(mat)) buckets.set(mat, []);
          buckets.get(mat).push(geo);
        });
      }
      visit(child, m);
    });
  };
  visit(node, new THREE.Matrix4());

  while (node.children.length) node.remove(node.children[0]);
  buckets.forEach((geos, mat) => {
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.receiveShadow = !mat.transparent && !mat.isMeshBasicMaterial;
    mesh.castShadow = mesh.receiveShadow;
    geos.forEach((g) => g.dispose());
    node.add(mesh);
  });
  keep.forEach(([obj, m]) => {
    if (!obj.isMesh && !obj.userData.noCollapse && dynamic.has(obj)) collapse(obj, { dynamic, usage, uvScale, cluster, oneSide, bevel });
    const wrap = new THREE.Group();
    wrap.matrixAutoUpdate = false;
    wrap.matrix.copy(m);
    wrap.add(obj);
    node.add(wrap);
  });
  return node;
}

export function setLayer(root, layer) { root.traverse((o) => o.layers.enable(layer)); }
