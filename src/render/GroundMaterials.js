// ==========================================
// OG_RACE - ROAD, TERRAIN, WATER & FOLIAGE MATERIALS
// Everything is evaluated in world space, so asphalt wear, cracks, repairs,
// puddles and crop fields never repeat the way a tiled image does.
// ==========================================

import * as THREE from 'three';
import { world } from './worldShader.js';

function extend(mat, key, { uniforms, vertexPars, vertexMain, fragPars, map, rough, normal, light, emissive }) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = vertexPars + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertexMain);
    let f = fragPars + '\n' + sh.fragmentShader;
    const rep = (tag, code) => { if (code) f = f.replace(tag, code); };
    rep('#include <map_fragment>', map);
    rep('#include <roughnessmap_fragment>', rough);
    rep('#include <normal_fragment_maps>', normal);
    rep('#include <emissivemap_fragment>', emissive);
    rep('vec3 totalDiffuse =', light && light + '\nvec3 totalDiffuse =');
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

const COMMON = /* glsl */`
uniform sampler2D tNoise; uniform float uNight; uniform float uWet; uniform float uTime;
varying vec2 vWp;
float hash21(vec2 p){ p = fract(p * vec2(0.1231, 0.4562)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// street lamps: every 60 m on the right, offset 30 m on the left
float lampPool(vec2 w, float on){
  float dr = mod(w.y + 45.0, 60.0) - 30.0;
  float dl = mod(w.y + 15.0, 60.0) - 30.0;
  vec2 a = vec2(w.x - 5.0, dr), b = vec2(w.x + 5.0, dl);
  return (exp(-dot(a, a) * 0.022) + exp(-dot(b, b) * 0.022)) * on * smoothstep(0.35, 0.9, uNight);
}
`;

const shared = (tex) => ({
  tNoise: { value: tex.noise }, uNight: world.night, uWet: world.wet, uTime: world.time
});

// ---------------------------------------------------------------- ROAD
// aRoad: x wear, y concrete, z lamps, w zebra crossing | aLocal: metres from chunk centre
export function createRoadMaterial(tex, reflection) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  return extend(mat, 'road', {
    uniforms: {
      ...shared(tex), ...reflection.uniforms,
      tAsphalt: { value: tex.asphalt.map }, tAsphaltN: { value: tex.asphalt.nrm },
      tConcrete: { value: tex.concrete.map }, tDirt: { value: tex.dirt.map }
    },
    vertexPars: 'attribute vec4 aRoad; attribute float aLocal; varying vec2 vWp; varying vec4 vRoad; varying float vLocal;\n',
    vertexMain: 'vWp = (modelMatrix * vec4(position, 1.0)).xz; vRoad = aRoad; vLocal = aLocal;',
    fragPars: COMMON + /* glsl */`
      varying vec4 vRoad; varying float vLocal;
      uniform sampler2D tAsphalt, tAsphaltN, tConcrete, tDirt, tReflect; uniform vec2 uScreen;
      float rdPuddle, rdRough, rdWet, rdPaint; vec3 rdN;
      float line(float x, float w){ float aa = fwidth(x) + 0.004; return 1.0 - smoothstep(w - aa, w + aa, abs(x)); }
    `,
    map: /* glsl */`
      vec2 wp = vWp; float ax = abs(wp.x);
      vec4 n0 = texture2D(tNoise, wp * 0.0173), n1 = texture2D(tNoise, wp * 0.071 + 0.31), n2 = texture2D(tNoise, wp * 0.33);
      float wear = vRoad.x;
      vec3 alb = mix(texture2D(tAsphalt, wp * 0.62).rgb, texture2D(tAsphalt, wp.yx * 0.173 + 0.4).rgb, 0.45);
      alb = mix(alb, texture2D(tConcrete, wp * 0.16).rgb * 0.62, vRoad.y);
      alb *= mix(0.86, 1.2, n0.r) * mix(0.93, 1.07, n1.g);
      vec4 tn = texture2D(tAsphaltN, wp * 0.62);
      rdN = vec3((tn.xy * 2.0 - 1.0) * 0.24, 1.0);
      rdRough = tn.a;

      // Tyre-polished wheel tracks and a dark oil line in every lane
      float lane = abs(mod(wp.x + 1.85, 3.7) - 1.85);
      float track = exp(-pow((lane - 0.82) * 3.4, 2.0)) * smoothstep(5.75, 5.3, ax);
      float oil = exp(-lane * lane * 9.0) * smoothstep(0.35, 0.7, n1.r) * smoothstep(5.6, 5.2, ax);
      alb *= 1.0 - track * 0.26 - oil * 0.34;
      rdRough -= track * 0.16 + oil * 0.10;

      // Rectangular repair patches
      vec2 cell = floor(vec2((wp.x + 6.5) / 4.33, wp.y / 9.0));
      vec2 cf = fract(vec2((wp.x + 6.5) / 4.33, wp.y / 9.0)) - 0.5;
      float rnd = hash21(cell);
      vec2 half2 = vec2(0.18 + 0.20 * hash21(cell + 7.0), 0.12 + 0.28 * hash21(cell + 13.0));
      vec2 pd = (abs(cf + (n2.rg - 0.5) * 0.05) - half2) * vec2(4.33, 9.0);
      float pe = max(pd.x, pd.y);
      float has = step(1.0 - wear * 0.24, rnd);
      float patchM = has * (1.0 - smoothstep(-0.03, 0.05, pe));
      float seam = has * (1.0 - smoothstep(0.02, 0.07, abs(pe)));
      alb = mix(alb, alb * mix(0.55, 1.35, hash21(cell + 3.0)), patchM);
      alb *= 1.0 - seam * 0.55;

      // Alligator cracks where the surface is worn
      float cr = min(abs(n2.r - 0.5), abs(n2.b - 0.5));
      float crack = (1.0 - smoothstep(0.004, 0.022, cr)) * smoothstep(0.76 - wear * 0.16, 0.92 - wear * 0.14, n1.b);
      alb *= 1.0 - crack * 0.45;

      // Thermoplastic markings with chipped paint
      float chip = smoothstep(0.30 + wear * 0.17, 0.44 + wear * 0.15, n2.g * 0.6 + n1.a * 0.4);
      float dash = smoothstep(0.0, 0.06, abs(fract(wp.y / 9.0) - 0.5) - 0.25);
      float paint = line(ax - 5.55, 0.075) + line(ax - 1.85, 0.065) * dash;
      float zebra = step(0.5, vRoad.w) * step(abs(vLocal), 2.0) * step(ax, 5.2) * smoothstep(0.02, 0.06, abs(fract(wp.x / 1.3) - 0.5) - 0.2);
      paint = clamp(paint * (1.0 - step(0.5, vRoad.w) * step(abs(vLocal), 2.6)) + zebra, 0.0, 1.0) * chip;
      alb = mix(alb, vec3(0.66, 0.65, 0.60) * (0.78 + 0.3 * n1.g), paint);
      rdPaint = paint;

      // Dust and soil creeping in from the shoulder
      float dust = smoothstep(5.1, 6.6, ax + (n1.r - 0.5) * 2.2) * (1.0 - vRoad.y * 0.6) * (wp.x < 0.0 ? 0.35 : 1.0);
      alb = mix(alb, texture2D(tDirt, wp * 0.3).rgb * 0.75, dust * 0.85);
      rdRough = mix(rdRough, 0.95, dust);

      // Freshly rolled bitumen: dark, smooth, with a polish that mirrors the sky at a glance
      alb *= mix(0.80, 1.0, max(dust, paint));
      rdRough = mix(clamp(rdRough * 0.54, 0.32, 0.54), rdRough, max(dust, crack * 0.8));

      // Only the odd small puddle
      float low = n0.g * 0.62 + n1.b * 0.38 - track * 0.03 + smoothstep(4.0, 6.0, ax) * 0.05;
      float level = mix(0.74, 0.60, uWet);
      rdPuddle = smoothstep(level, level + 0.055, low) * (1.0 - vRoad.y * 0.35);
      rdWet = clamp(max(rdPuddle, smoothstep(level - 0.05, level + 0.02, low) * 0.7), 0.0, 1.0);
      alb *= mix(1.0, 0.55, rdWet * (1.0 - paint * 0.5));
      diffuseColor.rgb = alb;`,
    rough: /* glsl */`
      rdRough = mix(rdRough, 0.33, rdWet * 0.8);
      rdRough = mix(rdRough, 0.05, rdPuddle);
      float roughnessFactor = clamp(rdRough, 0.04, 1.0);`,
    normal: /* glsl */`
      float farF = 1.0 - smoothstep(9.0, 45.0, length(vViewPosition));
      vec3 wn = vec3(rdN.xy * mix(1.0, 0.2, rdWet) * mix(1.0, 0.1, rdPuddle) * (1.0 - rdPaint * 0.5) * farF, 1.0);
      vec2 r1 = texture2D(tNoise, vWp * 0.9 + vec2(uTime * 0.31, uTime * 0.23)).ba - texture2D(tNoise, vWp * 0.9 - vec2(uTime * 0.27, -uTime * 0.29)).ba;
      wn.xy += r1 * rdPuddle * 0.02 * farF;
      wn = normalize(wn);
      normal = normalize((viewMatrix * vec4(wn.x, wn.z, wn.y, 0.0)).xyz);`,
    emissive: /* glsl */`
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.40) * lampPool(vWp, vRoad.z) * 3.6;`,
    light: /* glsl */`
      { // Planar reflection replaces the sky-only reflection on damp and wet asphalt
        vec3 V = normalize(vViewPosition);
        float ndv = clamp(dot(normal, V), 0.0, 1.0);
        float F = 0.03 + 0.97 * pow(1.0 - ndv, 5.0);
        vec2 suv = gl_FragCoord.xy / uScreen; suv.x = 1.0 - suv.x;
        suv += wn.xy * vec2(-0.10, 0.16);
        float blur = roughnessFactor * 6.5;
        vec3 refl = textureLod(tReflect, clamp(suv, 0.002, 0.998), blur).rgb * 0.5
                  + textureLod(tReflect, clamp(suv + vec2(0.0, 0.012 * blur), 0.002, 0.998), blur + 0.7).rgb * 0.25
                  + textureLod(tReflect, clamp(suv - vec2(0.0, 0.012 * blur), 0.002, 0.998), blur + 0.7).rgb * 0.25;
        float w = 1.0 - smoothstep(0.34, 0.78, roughnessFactor);
        float gloss = mix(0.55, 1.0, rdPuddle);
        reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * 0.6, refl * F * gloss * 1.15, w);
      }`
  });
}

// ---------------------------------------------------------------- TERRAIN
// aBio: x paddy, y mustard, z town paving, w lamps
export function createTerrainMaterial(tex) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  return extend(mat, 'terrain', {
    uniforms: {
      ...shared(tex), tGrass: { value: tex.grass.map }, tGrassN: { value: tex.grass.nrm },
      tDirt: { value: tex.dirt.map }, tDirtN: { value: tex.dirt.nrm }, tConcrete: { value: tex.concrete.map }
    },
    vertexPars: 'attribute vec4 aBio; varying vec2 vWp; varying vec4 vBio; varying float vH;\n',
    vertexMain: 'vWp = (modelMatrix * vec4(position, 1.0)).xz; vBio = aBio; vH = position.y;',
    fragPars: COMMON + /* glsl */`
      varying vec4 vBio; varying float vH;
      uniform sampler2D tGrass, tGrassN, tDirt, tDirtN, tConcrete;
      float gRough, gWater; vec3 gN;`,
    map: /* glsl */`
      vec2 wp = vWp; float ax = abs(wp.x);
      vec4 n0 = texture2D(tNoise, wp * 0.0131), n1 = texture2D(tNoise, wp * 0.09);
      vec3 grass = mix(texture2D(tGrass, wp * 0.21).rgb, texture2D(tGrass, wp.yx * 0.067).rgb, 0.5);
      grass *= mix(vec3(0.72, 0.82, 0.62), vec3(1.45, 1.22, 0.95), n0.r) * mix(0.8, 1.2, n1.g);
      vec3 dirt = texture2D(tDirt, wp * 0.27).rgb * mix(0.75, 1.2, n1.r);
      vec4 gn = texture2D(tGrassN, wp * 0.21), dn = texture2D(tDirtN, wp * 0.27);

      // Crop plots separated by earthen bunds (ail)
      vec2 warp = wp + (n0.gb - 0.5) * 9.0;
      vec2 cs = vec2(19.0, 27.0), id = floor(warp / cs), cf = fract(warp / cs);
      vec2 e2 = min(cf, 1.0 - cf) * cs; float edge = min(e2.x, e2.y);
      float h1 = hash21(id), h2 = hash21(id + 5.0);
      float px = fwidth(wp.x) + fwidth(wp.y);
      float rows = (sin(wp.x * 14.0 + n1.r * 2.0) * 0.5 + 0.5) * (1.0 - smoothstep(0.10, 0.40, px));
      vec3 paddy = mix(vec3(0.075, 0.150, 0.022), vec3(0.165, 0.225, 0.040), h1);
      paddy = mix(paddy, vec3(0.330, 0.250, 0.060), smoothstep(0.76, 0.84, h2)); // ripe golden plots
      paddy *= mix(0.80, 1.25, n1.b) * mix(1.0, 0.72 + 0.5 * rows, 0.7);
      vec3 mustard = mix(vec3(0.52, 0.38, 0.018), vec3(0.10, 0.17, 0.03), smoothstep(0.50, 0.74, n1.b * 0.8 + (1.0 - rows) * 0.12));
      vec3 crop = mix(paddy, mustard, clamp(vBio.y * 1.3 - h2 * 0.4, 0.0, 1.0));
      float isCrop = clamp(vBio.x + vBio.y, 0.0, 1.0) * smoothstep(12.5, 15.0, ax);
      float bund = 1.0 - smoothstep(0.45, 0.8, edge + (n1.r - 0.5) * 0.4);
      vec3 col = mix(grass, mix(crop, dirt * 0.8 + grass * 0.25, bund), isCrop);
      gWater = isCrop * (1.0 - vBio.y) * step(0.66, h1) * smoothstep(0.7, 1.0, edge) * (1.0 - rows * 0.45) * smoothstep(0.42, 0.55, n1.g + 0.12);
      col = mix(col, vec3(0.030, 0.036, 0.026), gWater);

      float mud = smoothstep(-0.55, -1.15, vH);
      col = mix(col, dirt * 0.5, mud);
      float shoulder = 1.0 - smoothstep(8.6, 10.9, ax + (n1.r - 0.5) * 3.2);
      col = mix(col, mix(dirt, grass, smoothstep(0.55, 0.72, n1.a) * 0.6), shoulder);
      vec3 pave = texture2D(tConcrete, wp * 0.25).rgb * mix(0.55, 0.95, n0.a) * vec3(1.0, 0.95, 0.88);
      float town = vBio.z * smoothstep(0.18, 0.36, vBio.z * 0.6 + n1.b * 0.4) * (1.0 - smoothstep(26.0, 40.0, ax));
      col = mix(col, pave, town);
      // Left side: brick-on-edge footpath (ইটের সলিং) with a border course, then a mown verge
      float brick = step(wp.x, 0.0) * smoothstep(-0.45, -0.25, vH) * (1.0 - smoothstep(8.72, 8.80, ax));
      if (brick > 0.0) {
        float border = step(8.50, ax);
        vec2 q = mix(wp.yx / vec2(0.50, 0.25), wp.xy / vec2(0.30, 0.17), border);
        q.x += 0.5 * mod(floor(q.y), 2.0) * (1.0 - border);
        vec2 qf = abs(fract(q) - 0.5), qw = fwidth(q) * 0.8 + 0.001;
        float fade = 1.0 - smoothstep(0.25, 0.9, max(qw.x, qw.y));
        float joint = max(smoothstep(0.455 - qw.x, 0.47 + qw.x, qf.x), smoothstep(0.42 - qw.y, 0.45 + qw.y, qf.y)) * fade;
        vec3 bc = mix(vec3(0.27, 0.085, 0.050), vec3(0.42, 0.165, 0.090), mix(0.5, hash21(floor(q)), fade)) * mix(0.82, 1.15, n1.g);
        bc = mix(bc, vec3(0.20, 0.165, 0.12), joint * 0.85);
        bc = mix(bc, dirt * 0.9, smoothstep(0.60, 0.80, n1.r) * 0.55);                                  // dust
        bc = mix(bc, vec3(0.085, 0.13, 0.045), smoothstep(0.62, 0.78, n0.b * 0.5 + n1.b * 0.5) * 0.45); // moss
        col = mix(col, bc, brick);
        shoulder = mix(shoulder, 0.0, brick); town = max(town, brick);
      }
      float verge = step(wp.x, 0.0) * smoothstep(8.76, 8.84, ax) * (1.0 - smoothstep(10.2, 11.6, ax)) * (1.0 - vBio.z);
      col = mix(col, grass * vec3(0.95, 1.12, 0.85), verge * 0.85);
      float damp = uWet * smoothstep(0.40, 0.62, n1.g);
      col *= 1.0 - damp * 0.35 * (1.0 - gWater);
      diffuseColor.rgb = col;
      gN = vec3((mix(gn.xy, dn.xy, max(shoulder, mud)) * 2.0 - 1.0) * (1.0 - town * 0.8), 1.0);
      gRough = mix(mix(0.96, 0.55, damp * max(town, shoulder)), 0.05, gWater);`,
    rough: 'float roughnessFactor = gRough;',
    normal: /* glsl */`
      float farF = 1.0 - smoothstep(18.0, 80.0, length(vViewPosition));
      vec3 bump = vec3(gN.x, 0.0, gN.y) * farF * (1.0 - gWater);
      normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz);`,
    emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.40) * lampPool(vWp, vBio.w) * 3.0;'
  });
}

// ---------------------------------------------------------------- WATER
export function createWaterMaterial(tex) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x2b3b30, roughness: 0.06, metalness: 0 });
  mat.userData.shared = true;
  return extend(mat, 'water', {
    uniforms: shared(tex),
    vertexPars: 'varying vec2 vWp;\n',
    vertexMain: 'vWp = (modelMatrix * vec4(position, 1.0)).xz;',
    fragPars: COMMON,
    normal: /* glsl */`
      vec2 a = texture2D(tNoise, vWp * 0.10 + vec2(uTime * 0.016, uTime * 0.026)).ba;
      vec2 b = texture2D(tNoise, vWp * 0.23 - vec2(uTime * 0.035, uTime * 0.017)).ab;
      float farF = 1.0 - smoothstep(30.0, 160.0, length(vViewPosition)) * 0.8;
      vec3 wn = normalize(vec3((a.x + b.x - 1.0) * 0.12 * farF, 1.0, (a.y + b.y - 1.0) * 0.12 * farF));
      normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`,
    // Cheap Fresnel boost: grazing water should mirror the sky strongly
    light: /* glsl */`
      { float f = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
        reflectedLight.indirectSpecular *= 1.0 + f * 1.2; }`
  });
}

// ---------------------------------------------------------------- FOLIAGE
// Alpha-tested leaf cards with wind sway and light glowing through the leaves
export function createFoliageMaterial(map, { sway = 0.012, grass = false } = {}) {
  const mat = new THREE.MeshStandardMaterial({
    map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, roughness: 0.72, metalness: 0
  });
  mat.userData.shared = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = world.time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', /* glsl */`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.21;
        float sw = ${grass ? 'position.y * 0.16' : `position.y * position.y * ${sway.toFixed(4)}`};
        transformed.x += (sin(uTime * 1.7 + ph) + 0.4 * sin(uTime * 4.3 + ph * 2.0 + position.z)) * sw;
        transformed.z += cos(uTime * 1.3 + ph) * sw * 0.6;
      #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', 'normal = normalize( vNormal );')
      .replace('vec3 totalDiffuse =', /* glsl */`
        #if NUM_DIR_LIGHTS > 0
        { float back = pow(clamp(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.0, 1.0), 3.0);
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 1.05, 0.45) * directionalLights[0].color * (0.05 + back * 0.30); }
        #endif
        vec3 totalDiffuse =`);
  };
  mat.customProgramCacheKey = () => `foliage${sway}${grass}`;
  return mat;
}
