// ==========================================
// OG_RACE - ROADSIDE PEOPLE
// Men in checked lungis and T-shirts or a panjabi, women in bordered saris.
// Everyone shares one painted atlas and one material, so each kind is a single
// draw call. Walking, turning, breathing and gestures run in the vertex shader.
// Models face +Z. Anyone placed parallel to the road strolls along it.
// ==========================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Atlas } from '../models/kit.js';
import { flower } from '../models/folkArt.js';
import { world } from '../render/worldShader.js';

const SWATCH = { skinA: '#8f5f3e', skinB: '#6f4629', skinC: '#a87450', hair: '#17110e', grey: '#d9d6cf', gold: '#d9a02c', red: '#c01f2c', sandal: '#4a3222', white: '#f0ede4', blouseA: '#a01a2c', blouseB: '#14523d', blouseC: '#e0a02a' };

const check = (base, a, b2, line) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const n = 12, s = w / n;
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.55; g.fillStyle = i % 2 ? a : b2; g.fillRect(i * s, 0, s * 0.5, h); g.fillRect(0, i * s, w, s * 0.5); g.globalAlpha = 0.9; g.fillStyle = line; g.fillRect(i * s + s * 0.72, 0, s * 0.07, h); g.fillRect(0, i * s + s * 0.72, w, s * 0.07); }
  g.globalAlpha = 1; folds(g, w, h, 14);
};
function folds(g, w, h, n) { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w, l = g.createLinearGradient(x - w / n / 2, 0, x + w / n / 2, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, `rgba(0,0,0,${0.1 + (i % 3) * 0.05})`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - w / n / 2, 0, w / n, h); } }
const tee = (base, draw) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); folds(g, w, h, 9); draw(g, w, h); };
const sari = (base, border, gold, motif) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); folds(g, w, h, 16);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) flower(g, ((i + (r % 2) * 0.5) / 9) * w + 10, 18 + r * (h * 0.155), 7, motif, gold, 5, base);
  g.fillStyle = border; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = gold; g.fillRect(0, h * 0.82, w, 4); g.fillRect(0, h - 6, w, 4); for (let x = 6; x < w; x += 16) { g.beginPath(); g.arc(x, h * 0.91, 4, 0, 7); g.fill(); }
};
// Head texture wraps the sphere; the face sits a quarter of the way round (+Z)
const face = (skin, o = {}) => (g, w, h) => {
  g.fillStyle = skin; g.fillRect(0, 0, w, h);
  const c = w * 0.25, hair = o.hair || '#17110e';
  g.fillStyle = hair; g.fillRect(0, 0, w, h * 0.27); g.fillRect(w * 0.45, 0, w * 0.6, h * (o.woman ? 0.72 : 0.6)); g.fillRect(0, 0, w * 0.05, h * (o.woman ? 0.72 : 0.5)); g.beginPath(); g.ellipse(c, h * 0.27, w * 0.17, h * 0.06, 0, 0, 7); g.fill();
  if (o.woman) { g.fillStyle = skin; g.beginPath(); g.moveTo(c - w * 0.12, h * 0.36); g.lineTo(c, h * 0.26); g.lineTo(c + w * 0.12, h * 0.36); g.fill(); g.fillStyle = '#d0202e'; g.beginPath(); g.arc(c, h * 0.385, 3.6, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(60,25,10,.18)'; g.beginPath(); g.ellipse(c, h * 0.62, w * 0.03, h * 0.05, 0, 0, 7); g.fill();
  [-1, 1].forEach((s) => {
    const x = c + s * w * 0.056;
    g.fillStyle = hair; g.save(); g.translate(x, h * 0.415); g.rotate(s * 0.08); g.fillRect(-w * 0.03, -2, w * 0.06, 4.5); g.restore();
    g.fillStyle = '#f5f1ea'; g.beginPath(); g.ellipse(x, h * 0.475, w * 0.025, h * 0.028, 0, 0, 7); g.fill(); g.fillStyle = '#1b0f0a'; g.beginPath(); g.arc(x, h * 0.475, h * 0.026, 0, 7); g.fill(); g.strokeStyle = '#1b0f0a'; g.lineWidth = o.woman ? 3.5 : 2; g.beginPath(); g.ellipse(x, h * 0.473, w * 0.027, h * 0.03, 0, Math.PI, 0); g.stroke();
  });
  g.strokeStyle = 'rgba(60,25,10,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c - 5, h * 0.575); g.quadraticCurveTo(c, h * 0.6, c + 5, h * 0.575); g.stroke();
  g.fillStyle = o.woman ? '#b32538' : '#7d4034'; g.beginPath(); g.ellipse(c, h * 0.69, w * 0.034, h * 0.017, 0, 0, 7); g.fill();
  if (o.moustache) { g.fillStyle = hair; g.beginPath(); g.ellipse(c, h * 0.65, w * 0.042, h * 0.016, 0, 0, 7); g.fill(); }
  if (o.beard) { g.fillStyle = hair; g.beginPath(); g.moveTo(c - w * 0.13, h * 0.58); g.quadraticCurveTo(c, h * 0.76, c + w * 0.13, h * 0.58); g.lineTo(c + w * 0.12, h); g.lineTo(c - w * 0.12, h); g.fill(); g.beginPath(); g.ellipse(c, h * 0.65, w * 0.05, h * 0.018, 0, 0, 7); g.fill(); }
};

function peopleAtlas(scale) {
  const regions = {
    lungiA: [0, 0, 256, 256, check('#2c5f8f', '#17395c', '#7fa9c9', '#f1e6c8')], lungiB: [256, 0, 256, 256, check('#7c2434', '#4a1220', '#b9606c', '#f3d9a4')], lungiC: [512, 0, 256, 256, check('#2f7048', '#16432a', '#8db892', '#f4e9c0')],
    sariA: [0, 256, 256, 256, sari('#f3ede0', '#c01f2c', '#d9a02c', '#c01f2c')], sariB: [256, 256, 256, 256, sari('#16664a', '#d9a02c', '#f7dc8a', '#d9a02c')], sariC: [512, 256, 256, 256, sari('#c22a63', '#2a2f6e', '#f2c14e', '#f2c14e')],
    teeA: [768, 0, 256, 192, tee('#e8b022', (g, w, h) => { [0.25, 0.75].forEach((x) => { g.fillStyle = '#1c2430'; g.font = '900 23px Montserrat,sans-serif'; g.textAlign = 'center'; g.fillText('BD 71', w * x, h * 0.5); }); })],
    teeB: [768, 192, 256, 192, tee('#e9e6dc', (g, w, h) => { for (let y = 26; y < h; y += 36) { g.fillStyle = '#2b5f94'; g.fillRect(0, y, w, 12); } })],
    panjabi: [768, 384, 256, 192, tee('#efeadd', (g, w, h) => { g.strokeStyle = '#a98f58'; g.lineWidth = 4; g.strokeRect(w * 0.215, 0, w * 0.07, h * 0.5); for (let y = 12; y < h * 0.48; y += 18) { g.fillStyle = '#8a6c30'; g.beginPath(); g.arc(w * 0.25, y, 3, 0, 7); g.fill(); } })],
    gamcha: [512, 512, 128, 128, check('#c4232e', '#8c1420', '#e98a6a', '#f6ead0')],
    faceA: [0, 512, 256, 128, face(SWATCH.skinA, { moustache: true })], faceB: [256, 512, 256, 128, face(SWATCH.skinB)], faceC: [0, 640, 256, 128, face(SWATCH.skinC, { beard: true, hair: '#d9d6cf' })],
    faceD: [256, 640, 256, 128, face(SWATCH.skinC, { woman: true })], faceE: [512, 640, 256, 128, face(SWATCH.skinA, { woman: true })]
  };
  Object.entries(SWATCH).forEach(([n, col], i) => { regions[n] = [i * 40, 800, 40, 40, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); }]; });
  return new Atlas(1024, regions, { scale, roughness: 0.82 });
}

class Figure {
  constructor(atlas) { this.atlas = atlas; this.geos = []; }
  add(geo, region) {
    if (SWATCH[region]) { const U = geo.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0.5, 0.5); }
    this.atlas.skin(geo, region); this.geos.push(geo.index ? geo.toNonIndexed() : geo); return this;
  }
  ball(r, region, x, y, z, sx = 1, sy = 1, sz = 1, a = 10, b = 7) { return this.add(new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z), region); }
  limb(a, b, r, region, r2 = r) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), geo = new THREE.CylinderGeometry(r2, r, L, 8, 1, true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...A.clone().addScaledVector(d, L / 2).toArray());
    return this.add(geo, region);
  }
  sheet(fn, nu, nv, region) {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), P = geo.attributes.position, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, ...fn(U.getX(i), U.getY(i)));
    geo.computeVertexNormals(); return this.add(geo, region);
  }
  /** Tube round the body from a table of [y, rx, rz, zOffset]; u = 0.25 faces +Z like the head texture */
  wrap(rows, region, { nu = 16, nv = 7, fold = 0, open = 0 } = {}) {
    rows = rows.map(([y, a, b, d = 0]) => [y, a, b, d]);
    const at = (v) => { const k = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(k)), f = k - i; return rows[i].map((q, j) => q + (rows[i + 1][j] - q) * f); };
    return this.sheet((u, v) => { const a = u * Math.PI * 2, [y, rx, rz, dz = 0] = at(v), w = 1 + fold * Math.sin(a * 6) * (1 - v), front = open * Math.pow(Math.max(0, Math.sin(a)), 8) * (1 - v); return [-Math.cos(a) * rx * w, y, Math.sin(a) * rz * w + dz + front]; }, nu, nv, region);
  }
  build() { return mergeGeometries(this.geos); }
}

const TORSO = [[0.9, 0.168, 0.122], [1.02, 0.158, 0.112], [1.16, 0.172, 0.118], [1.3, 0.192, 0.118], [1.39, 0.186, 0.1], [1.435, 0.12, 0.078], [1.465, 0.055, 0.055]];
const WOMAN = [[0.98, 0.138, 0.105], [1.06, 0.134, 0.1], [1.2, 0.155, 0.125, 0.012], [1.32, 0.166, 0.105], [1.39, 0.155, 0.088], [1.425, 0.1, 0.07], [1.455, 0.046, 0.046]];

function head(f, region, skin, y = 1.6) { f.limb([0, 1.42, 0], [0, 1.53, 0.004], 0.052, skin, 0.047).ball(0.108, region, 0, y, 0.006, 0.88, 1.16, 1.0, 18, 13).ball(0.016, skin, 0, y - 0.016, 0.112, 0.8, 1.2, 1, 6, 5); [-1, 1].forEach((s) => f.ball(0.022, skin, s * 0.094, y - 0.005, 0.0, 0.45, 1, 0.75, 6, 5)); }
function arms(f, sleeve, skin, { long = false, shoulder = 0.185, top = 1.375, bangles = false } = {}) {
  [-1, 1].forEach((s) => {
    const S = [s * shoulder, top, 0], E = [s * 0.245, 1.1, -0.02], H = [s * 0.258, 0.86, 0.06], M = S.map((q, i) => q + (E[i] - q) * 0.62);
    f.ball(0.058, sleeve, S[0], S[1], S[2]);
    if (long) f.limb(S, E, 0.056, sleeve, 0.05).ball(0.05, sleeve, ...E).limb(E, H, 0.05, sleeve, 0.044);
    else f.limb(S, M, 0.056, sleeve, 0.06).limb(M, E, 0.041, skin, 0.036).ball(0.037, skin, ...E).limb(E, H, 0.036, skin, 0.028);
    f.ball(0.036, skin, H[0], H[1] - 0.035, H[2] + 0.008, 0.75, 1.35, 1);
    if (bangles) [0.72, 0.8].forEach((k, i) => f.ball(0.04, i ? 'gold' : 'red', E[0] + (H[0] - E[0]) * k, E[1] + (H[1] - E[1]) * k, E[2] + (H[2] - E[2]) * k, 1, 0.3, 1, 8, 4));
  });
}
function feet(f, skin, from = 0.34) { [-1, 1].forEach((s) => { f.limb([s * 0.085, from, 0], [s * 0.088, 0.07, -0.01], 0.044, skin, 0.034); f.ball(0.05, skin, s * 0.09, 0.055, 0.045, 0.85, 0.55, 2.0).ball(0.054, 'sandal', s * 0.09, 0.022, 0.045, 0.9, 0.36, 2.1); f.ball(0.05, 'sandal', s * 0.09, 0.072, 0.075, 0.95, 0.4, 0.5); }); }
const lungi = (f, region) => f.wrap([[0.2, 0.196, 0.165], [0.55, 0.185, 0.148], [0.85, 0.17, 0.128], [1.0, 0.158, 0.114]], region, { nu: 24, nv: 6, fold: 0.05, open: 0.05 }).ball(0.04, region, 0, 0.985, 0.13, 1.2, 0.8, 0.7);

function man(atlas, kind) {
  const f = new Figure(atlas), skin = ['skinA', 'skinB', 'skinC'][kind];
  feet(f, skin);
  if (kind === 2) { // elder in a long panjabi and cap, still in his lungi
    lungi(f, 'lungiC'); f.wrap([[0.62, 0.19, 0.158], [0.8, 0.183, 0.145], ...TORSO.slice(1).map(([y, a, b]) => [y, a + 0.004, b + 0.008])], 'panjabi', { nu: 20, nv: 9, fold: 0.025 });
    arms(f, 'white', skin, { long: true }); head(f, 'faceC', skin); f.add(new THREE.SphereGeometry(0.108, 16, 6, 0, 6.2832, 0, 1.1).scale(0.92, 1.05, 1.02).translate(0, 1.622, 0), 'white'); f.ball(0.05, 'grey', 0, 1.475, 0.075, 1.1, 1.25, 0.7);
  } else {
    lungi(f, kind ? 'lungiB' : 'lungiA'); f.wrap(TORSO, kind ? 'teeB' : 'teeA', { nu: 20, nv: 8, fold: 0.012 }); arms(f, kind ? 'white' : 'gold', skin); head(f, kind ? 'faceB' : 'faceA', skin);
    f.add(new THREE.SphereGeometry(0.114, 16, 7, 0, 6.2832, 0, 1.35).rotateX(-0.42).scale(0.9, 1.14, 1.0).translate(0, 1.612, -0.004), 'hair');
    if (kind) { // gamcha over the shoulder
      [[0.13, 0.95], [-0.115, 1.0]].forEach(([z, low]) => f.sheet((u, v) => [0.07 + u * 0.1, low + v * (1.44 - low), z * (1 - 0.42 * Math.pow(v, 4)) + Math.sin(u * 6) * 0.006], 3, 5, 'gamcha')); f.sheet((u, v) => [0.07 + u * 0.1, 1.44 + Math.sin(v * Math.PI) * 0.022, -0.067 + v * 0.142], 3, 3, 'gamcha');
    }
  }
  return f.build();
}

function woman(atlas, kind) {
  const f = new Figure(atlas), skin = ['skinC', 'skinA', 'skinC'][kind], cloth = ['sariA', 'sariB', 'sariC'][kind], blouse = ['blouseA', 'blouseC', 'blouseB'][kind];
  [-1, 1].forEach((s) => f.ball(0.05, skin, s * 0.075, 0.035, 0.12, 0.8, 0.5, 1.6));
  f.wrap([[0.045, 0.196, 0.2], [0.35, 0.19, 0.17], [0.75, 0.188, 0.152], [0.92, 0.168, 0.135], [1.03, 0.142, 0.11]], cloth, { nu: 28, nv: 8, fold: 0.035, open: 0.045 });
  f.wrap(WOMAN, blouse, { nu: 18, nv: 8 }); arms(f, blouse, skin, { shoulder: 0.155, top: 1.355, bangles: true });
  // Anchal: from the right hip across the chest, over the left shoulder, hanging behind
  const path = [[-0.12, 1.0, 0.115, 0.07], [-0.03, 1.15, 0.145, 0.1], [0.06, 1.3, 0.135, 0.085], [0.115, 1.42, 0.05, 0.06], [0.12, 1.41, -0.06, 0.06], [0.11, 1.2, -0.13, 0.085], [0.1, 0.9, -0.165, 0.1], [0.1, 0.55, -0.19, 0.11]];
  f.sheet((u, v) => { const k = v * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), t = k - i, [x, y, z, w] = path[i].map((q, j) => q + (path[i + 1][j] - q) * t), s = (0.5 - u) * 2; return [x + s * w * 0.85, y - s * w * (v < 0.4 ? 0.75 : 0.05), z + Math.sin(u * 9) * 0.006 * (v > 0.6 ? 2 : 1)]; }, 6, 16, cloth);
  head(f, kind === 1 ? 'faceE' : 'faceD', skin, 1.575);
  f.add(new THREE.SphereGeometry(0.113, 16, 8, 0, 6.2832, 0, 1.45).rotateX(-0.5).scale(0.9, 1.14, 1.0).translate(0, 1.582, -0.006), 'hair');
  if (kind === 1) f.add(new THREE.SphereGeometry(0.13, 16, 10, 0, 6.2832, 0, 1.9).rotateX(-0.75).scale(0.94, 1.12, 1.02).translate(0, 1.575, -0.012), cloth); // anchal over the head
  else { f.ball(0.062, 'hair', 0, 1.545, -0.125); [0, 1, 2, 3, 4].forEach((i) => f.ball(0.017, 'white', Math.cos(i * 0.75 + 0.1) * 0.055, 1.565 + Math.sin(i * 0.75 + 0.1) * 0.03, -0.16, 1, 1, 0.8, 5, 4)); }
  [-1, 1].forEach((s) => f.ball(0.012, 'gold', s * 0.098, 1.535, 0.008, 1, 1.5, 1, 5, 4)); f.wrap([[1.435, 0.056, 0.056], [1.455, 0.05, 0.05]], 'gold', { nu: 12, nv: 1 });
  return f.build();
}

// ------------------------------------------------------------------ motion
const PARS = /* glsl */`
uniform float uTime; float pWalk, pAng, pOff, pPh, pRnd;
void personSetup( mat4 m ) {
  float s = length( m[2].xyz );
  pWalk = step( 0.9995, abs( m[2].z ) / s );
  pRnd = fract( abs( m[3].x ) * 3.17 + s * 41.0 );
  pPh = uTime * 5.4 + pRnd * 40.0;
  float cyc = fract( uTime * ( 0.05 + 0.02 * pRnd ) + pRnd * 7.0 );
  pOff = ( ( cyc < 0.5 ? cyc * 2.0 : 2.0 - cyc * 2.0 ) - 0.5 ) * 6.5 * pWalk;
  pAng = 3.14159 * ( smoothstep( 0.475, 0.525, cyc ) + smoothstep( 0.975, 1.025, cyc ) + smoothstep( 0.975, 1.025, cyc + 1.0 ) - 1.0 ) * pWalk;
}
vec3 personTurn( vec3 v ) { float c = cos( pAng ), s = sin( pAng ); return vec3( v.x * c + v.z * s, v.y, v.z * c - v.x * s ); }
vec3 personPose( vec3 p ) {
  float side = clamp( p.x / 0.12, -1.0, 1.0 ), arm = smoothstep( 0.205, 0.235, abs( p.x ) ) * step( 0.7, p.y ), leg = max( 0.95 - p.y, 0.0 ) * ( 1.0 - arm );
  float sw = sin( pPh ), reach = max( 1.36 - p.y, 0.0 ) * arm;
  p.z += pWalk * ( sw * side * leg * 0.3 - sw * sign( p.x ) * reach * 0.55 );
  p.y += pWalk * ( abs( cos( pPh ) ) * 0.018 + max( 0.0, cos( pPh ) * side ) * 0.07 * smoothstep( 0.35, 0.05, p.y ) );
  float t = uTime + pRnd * 30.0, talk = ( 1.0 - pWalk ) * step( 0.0, p.x ) * smoothstep( -0.2, 0.6, sin( t * 0.7 ) );
  p.z += reach * talk * ( 0.75 + 0.2 * sin( t * 3.1 ) ); p.y += reach * talk * 0.35;
  p.x += ( 1.0 - pWalk ) * sin( t * 0.9 ) * 0.012 * p.y; p.z += ( 1.0 - pWalk ) * sin( t * 0.63 ) * 0.01 * p.y;
  p = personTurn( p ); p.z += pOff; return p;
}
`;
function animate(mat, key) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = world.time;
    sh.vertexShader = PARS + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'personSetup( instanceMatrix );\n#include <beginnormal_vertex>\n objectNormal = personTurn( objectNormal );')
      .replace('#include <begin_vertex>', `personSetup( instanceMatrix );\n#include <begin_vertex>\n transformed = personPose( transformed );`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function peopleKinds(tier) {
  const atlas = peopleAtlas(tier.texSize >= 512 ? 2 : 1), material = animate(atlas.material, 'person');
  atlas.material.map.anisotropy = 4;
  const depth = animate(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'personDepth');
  const kind = (geometry, max) => ({ parts: [{ geometry, material, depth }], max, reflect: true, shadow: true });
  return { manA: kind(man(atlas, 0), 10), manB: kind(man(atlas, 1), 10), manC: kind(man(atlas, 2), 7), womanA: kind(woman(atlas, 0), 8), womanB: kind(woman(atlas, 1), 8), womanC: kind(woman(atlas, 2), 8) };
}
