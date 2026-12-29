// ==========================================
// OG_RACE - ATMOSPHERE: SKY, SUN, WEATHER & TIME OF DAY
// Presets drive sky, image-based lighting, fog, wetness, volumetrics and
// colour grading together, and blend as the player drives.
// ==========================================

import * as THREE from 'three';
import { curve, world } from '../render/worldShader.js';
import { REFLECT_LAYER } from '../render/Reflection.js';
import { setNightGlow } from '../render/bake.js';

const C = (hex) => new THREE.Color(hex);

// az: degrees right of straight ahead, el: elevation
const PRESETS = {
  golden: { az: 24, el: 15, sun: C(0xffb45e), sunI: 4.4, zenith: C(0x2f6fb5), horizon: C(0xe9cfa8), glow: C(0xffb468), ground: C(0x54513a),
    fog: C(0xd3c3a6), fogD: 0.0034, hemiI: 1.1, env: 1.0, wet: 0.42, rain: 0, night: 0.12, cloud: 0.45,
    bloom: 0.5, rays: 0.7, haze: 0.2, mist: 0.14, exposure: 1.08, tint: C(0xfff6ea), shadow: C(0xe9efff), sat: 1.14, contrast: 0.34 },
  day: { az: 38, el: 40, sun: C(0xfff1d8), sunI: 5.0, zenith: C(0x1f63bd), horizon: C(0xb5d3e6), glow: C(0xfff0cf), ground: C(0x59624a),
    fog: C(0xb4cbd6), fogD: 0.0032, hemiI: 1.25, env: 1.0, wet: 0.22, rain: 0, night: 0, cloud: 0.5,
    bloom: 0.35, rays: 0.35, haze: 0.1, mist: 0.06, exposure: 1.02, tint: C(0xfffdf6), shadow: C(0xf0f4ff), sat: 1.16, contrast: 0.36 },
  monsoon: { az: -20, el: 30, sun: C(0xc9d6df), sunI: 1.0, zenith: C(0x4a5a66), horizon: C(0x93a3aa), glow: C(0xaab6ba), ground: C(0x3c443d),
    fog: C(0x8b9a9f), fogD: 0.0060, hemiI: 1.1, env: 1.15, wet: 1.0, rain: 1, night: 0.55, cloud: 0.95,
    bloom: 0.7, rays: 0.1, haze: 0.06, mist: 0.35, exposure: 1.2, tint: C(0xf2faff), shadow: C(0xe2eef6), sat: 0.98, contrast: 0.30 },
  dusk: { az: 10, el: 7, sun: C(0xff9a60), sunI: 3.2, zenith: C(0x2c3a72), horizon: C(0xd99a80), glow: C(0xff8348), ground: C(0x3a3034),
    fog: C(0xa58690), fogD: 0.0038, hemiI: 1.1, env: 1.0, wet: 0.6, rain: 0, night: 0.75, cloud: 0.55,
    bloom: 0.75, rays: 0.8, haze: 0.22, mist: 0.16, exposure: 1.08, tint: C(0xfff0e6), shadow: C(0xe6e4ff), sat: 1.16, contrast: 0.32 },
  night: { az: -22, el: 32, sun: C(0x9db8ff), sunI: 0.75, zenith: C(0x070d22), horizon: C(0x243253), glow: C(0x3b4c78), ground: C(0x10131a),
    fog: C(0x1d2943), fogD: 0.0040, hemiI: 1.7, env: 1.3, wet: 0.72, rain: 0, night: 1, cloud: 0.35,
    bloom: 0.95, rays: 0.12, haze: 0.05, mist: 0.22, exposure: 1.7, tint: C(0xfffaf2), shadow: C(0xdbe6ff), sat: 1.10, contrast: 0.26 },
  dawn: { az: 32, el: 10, sun: C(0xffc58c), sunI: 3.0, zenith: C(0x4f82b8), horizon: C(0xf0cdb4), glow: C(0xffc18a), ground: C(0x4a4c42),
    fog: C(0xd5c6bb), fogD: 0.0048, hemiI: 1.1, env: 1.0, wet: 0.5, rain: 0, night: 0.3, cloud: 0.4,
    bloom: 0.5, rays: 0.9, haze: 0.22, mist: 0.48, exposure: 0.95, tint: C(0xfff5ee), shadow: C(0xe6efff), sat: 1.06, contrast: 0.30 }
};
const CYCLE = ['golden', 'day', 'monsoon', 'dusk', 'night', 'dawn', 'day', 'golden', 'dusk', 'night', 'monsoon', 'dawn'];
const HOLD = 620;   // metres per mood
const BLEND = 260;  // metres of cross-fade

const SKY_FRAG = /* glsl */`
varying vec3 vDir;
uniform vec3 uZenith, uHorizon, uGlow, uGround, uFog, uSunCol, uSunDir;
uniform float uCloud, uNight, uTime, uEnv;
uniform sampler2D tNoise;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  float mu = max(dot(d, uSunDir), 0.0);
  vec3 c = mix(uHorizon, uZenith, pow(up, 0.52));
  c = mix(c, uGlow, pow(mu, 5.0) * exp(-up * 3.2) * 0.75);
  float moon = smoothstep(0.75, 1.0, uNight) * step(uSunCol.r, uSunCol.b);
  if (d.y > 0.015){
    vec2 p = d.xz / (d.y + 0.16);
    float n = texture2D(tNoise, p * 0.055 + uTime * 0.0006).r * 0.62 + texture2D(tNoise, p * 0.17 - uTime * 0.0011).g * 0.38;
    float n2 = texture2D(tNoise, (p + uSunDir.xz * 0.22) * 0.055 + uTime * 0.0006).r;
    float cover = smoothstep(0.74 - uCloud * 0.44, 0.98 - uCloud * 0.36, n);
    vec3 lit = mix(uHorizon, uSunCol, 0.45) * (0.72 + 0.75 * clamp((n - n2) * 4.0 + 0.35, 0.0, 1.0));
    lit += uSunCol * pow(mu, 18.0) * 0.8;
    lit *= mix(1.0, 0.45, uNight * step(uSunCol.r, uSunCol.b));
    if (moon > 0.0){
      vec2 g = floor(p * 80.0);
      float s = step(0.986, h21(g)) * smoothstep(0.4, 0.05, length(fract(p * 80.0) - 0.5));
      c += s * moon * 1.3 * (1.0 - cover) * (0.6 + 0.4 * sin(uTime * 2.0 + h21(g + 3.0) * 40.0));
    }
    c = mix(c, lit, cover * smoothstep(0.015, 0.16, d.y) * 0.9);
  }
  c = mix(c, uFog, exp(-up * 15.0));
  if (uEnv < 0.5){
    float disc = smoothstep(0.99978, 0.99990, dot(d, uSunDir));
    c += uSunCol * (disc * mix(16.0, 4.0, moon) + pow(mu, 420.0) * 1.6 + pow(mu, 60.0) * 0.28) * (1.0 - smoothstep(0.7, 1.0, uCloud));
  } else {
    c += uSunCol * pow(mu, 60.0) * 1.4 * (1.0 - uCloud * 0.8);
    c = mix(c, uGround, smoothstep(0.02, -0.12, d.y));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export class Environment {
  constructor(scene, renderer, textures, tier) {
    this.scene = scene;
    this.renderer = renderer;
    this.tier = tier;
    this.sunDir = new THREE.Vector3(0.3, 0.3, -1).normalize();
    this.now = this.clonePreset(PRESETS.golden);
    this.offset = 0;
    this.birds = [];
    this.flash = 0;

    scene.fog = new THREE.FogExp2(0xffffff, 0.004);
    this.initSky(textures);
    this.initLights();
    this.initBirds();
    this.initRain();
    this.apply(0);
    this.refreshIBL();
  }

  clonePreset(p) {
    const o = {};
    Object.entries(p).forEach(([k, v]) => { o[k] = v.isColor ? v.clone() : v; });
    return o;
  }

  initSky(textures) {
    const u = (value) => ({ value });
    this.skyU = {
      uZenith: u(new THREE.Color()), uHorizon: u(new THREE.Color()), uGlow: u(new THREE.Color()), uGround: u(new THREE.Color()),
      uFog: u(new THREE.Color()), uSunCol: u(new THREE.Color()), uSunDir: u(this.sunDir),
      uCloud: u(0.5), uNight: u(0), uTime: world.time, uEnv: u(0), tNoise: u(textures.noise)
    };
    const vertexShader = `varying vec3 vDir; void main(){ vDir = (modelMatrix * vec4(position, 0.0)).xyz;
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vDir, 1.0); gl_Position = p.xyww; }`;
    const make = (env) => new THREE.ShaderMaterial({
      vertexShader, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { ...this.skyU, uEnv: u(env) }
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), make(0));
    this.sky.material.depthFunc = THREE.LessEqualDepth;
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 10; // after opaque geometry: hidden sky pixels cost nothing
    this.sky.layers.enable(REFLECT_LAYER);
    this.scene.add(this.sky);

    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(this.sky.geometry, make(1)));
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
  }

  initLights() {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 0.6);
    this.sun = new THREE.DirectionalLight(0xffffff, 4);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(this.tier.shadowSize, this.tier.shadowSize);
    this.shadowHalf = this.tier.propShadows ? 34 : 20;
    Object.assign(s.camera, { left: -this.shadowHalf, right: this.shadowHalf, top: this.shadowHalf, bottom: -this.shadowHalf, near: 5, far: 190 });
    s.bias = -0.0004;
    s.normalBias = 0.05;

    // One headlight for whichever vehicle is active; always present so shaders never recompile
    this.head = new THREE.SpotLight(0xffe6bd, 0, 75, 0.46, 0.75, 1.1);
    [this.hemi, this.sun, this.sun.target, this.head, this.head.target].forEach((l) => {
      l.layers.enable(REFLECT_LAYER);
      this.scene.add(l);
    });
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
  }

  initBirds() {
    const n = 14;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.18, 0, 0, 0.18, -0.85, 0, 0.05, 0, 0, 0.18, 0, 0, -0.18, 0.85, 0, 0.05], 3));
    this.birdMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8e6e0, side: THREE.DoubleSide }), n);
    this.birdMesh.material.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = world.time;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.y += abs(position.x) * sin(uTime * 8.0 + instanceMatrix[3].x * 3.0) * 0.7;');
    };
    this.birdMesh.frustumCulled = false;
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeRotationY(-0.7);
      m.setPosition(-30 + Math.random() * 14 + Math.abs(i - 7) * 1.6, 22 + Math.random() * 3, -90 + (i - 7) * 2.6);
      this.birdMesh.setMatrixAt(i, m);
    }
    this.scene.add(this.birdMesh);
  }

  initRain() {
    const n = this.tier.rain;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    const seeds = new Float32Array(n * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
    geo.instanceCount = n;
    this.rain = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: world.time, uRain: world.rain, uZ: { value: 0 } },
      vertexShader: `attribute vec3 aSeed; uniform float uTime; uniform float uZ; varying float vA;
        void main(){
          vec3 c = vec3((aSeed.x - 0.5) * 34.0, 0.0, 0.0);
          c.y = mod(aSeed.y * 16.0 - uTime * (21.0 + aSeed.x * 6.0), 16.0);
          c.z = mod(aSeed.z * 42.0 - uZ, 42.0) - 36.0 ;
          c.x += c.y * 0.10; vA = position.y;
          vec3 p = c + vec3(position.x * 0.018 + position.y * 0.09, position.y * 0.85, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y, p.z + uZ, 1.0);
        }`,
      fragmentShader: `uniform float uRain; varying float vA; void main(){ gl_FragColor = vec4(0.78, 0.86, 0.92, uRain * 0.30 * vA); }`
    }));
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 20;
    this.scene.add(this.rain);
  }

  // Compute the blended mood for a distance travelled
  apply(distance) {
    const span = HOLD + BLEND;
    const s = Math.max(0, distance) / span + this.offset;
    const i = Math.floor(s);
    const t = THREE.MathUtils.smoothstep((s - i) * span, HOLD, span);
    const a = PRESETS[CYCLE[i % CYCLE.length]];
    const b = PRESETS[CYCLE[(i + 1) % CYCLE.length]];
    const n = this.now;
    Object.keys(a).forEach((k) => {
      if (a[k].isColor) n[k].copy(a[k]).lerp(b[k], t);
      else n[k] = a[k] + (b[k] - a[k]) * t;
    });
    // Sun <-> moon trade places while dimmed, so shadows never swing across the road
    const isMoon = (p) => p === PRESETS.night;
    if (isMoon(a) !== isMoon(b) || Math.abs(a.az - b.az) > 30) {
      const src = t < 0.5 ? a : b;
      n.az = src.az; n.el = src.el;
      const dim = Math.abs(t * 2 - 1);
      n.sunI = src.sunI * dim * dim;
      n.sun.copy(src.sun);
      n.rays *= dim; n.haze *= dim;
    }
    const az = THREE.MathUtils.degToRad(n.az), el = THREE.MathUtils.degToRad(n.el);
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));

    const u = this.skyU;
    u.uZenith.value.copy(n.zenith); u.uHorizon.value.copy(n.horizon); u.uGlow.value.copy(n.glow);
    u.uGround.value.copy(n.ground); u.uFog.value.copy(n.fog);
    u.uSunCol.value.copy(n.sun).multiplyScalar(Math.min(1.3, 0.25 + n.sunI * 0.3));
    u.uCloud.value = n.cloud; u.uNight.value = n.night;

    this.scene.fog.color.copy(n.fog);
    this.scene.fog.density = n.fogD;
    this.sun.color.copy(n.sun);
    this.sun.intensity = n.sunI;
    this.hemi.color.copy(n.horizon).lerp(n.zenith, 0.3);
    this.hemi.groundColor.copy(n.ground);
    this.hemi.intensity = n.hemiI;
    world.night.value = n.night;
    world.wet.value = n.wet;
    world.rain.value = n.rain;
    setNightGlow(n.night);
    this.step = i * 8 + Math.round(t * 5);
  }

  refreshIBL() {
    if (this.step === this.iblStep) return;
    this.iblStep = this.step;
    const old = this.envRT;
    const target = this.renderer.getRenderTarget();
    this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 200);
    this.renderer.setRenderTarget(target);
    this.scene.environment = this.envRT.texture;
    if (old) old.dispose();
  }

  // Push the current mood into the post pipeline
  grade(post) {
    const f = post.final.uniforms, n = this.now;
    f.uBloom.value = n.bloom * 0.16;
    f.uRays.value = n.rays * 0.55;
    f.uSunColor.value.copy(this.skyU.uSunCol.value);
    f.uHaze.value = n.haze;
    f.uMistColor.value.copy(n.fog).multiplyScalar(1.02);
    f.uMist.value = n.mist;
    f.uExposure.value = n.exposure;
    f.uTint.value.copy(n.tint); f.uShadowTint.value.copy(n.shadow);
    f.uSat.value = n.sat; f.uContrast.value = n.contrast;
    f.uFlash.value = this.flash;
  }

  update(vehicle, distance, time, delta) {
    world.time.value = time;
    this.apply(distance);
    this.refreshIBL();

    const p = vehicle.group.position;
    this.birdMesh.position.set(Math.sin(time * 0.1) * 12, Math.sin(time * 0.3), p.z);
    this.rain.visible = this.now.rain > 0.02;
    this.rain.material.uniforms.uZ.value = p.z;

    // Distant lightning during heavy rain
    this.flash = Math.max(0, this.flash - delta * 0.9);
    if (this.now.rain > 0.8 && Math.random() < delta * 0.09) this.flash = 0.16;

    // Shadow box follows the player, snapped to texels so edges don't crawl
    const half = this.shadowHalf;
    const texel = (half * 2) / this.tier.shadowSize;
    const t = this.sun.target.position.set(0, 0, p.z - half * 0.55);
    this._right.set(0, 1, 0).cross(this.sunDir).normalize();
    this._up.copy(this.sunDir).cross(this._right).normalize();
    const rx = t.dot(this._right), uy = t.dot(this._up);
    t.addScaledVector(this._right, Math.round(rx / texel) * texel - rx);
    t.addScaledVector(this._up, Math.round(uy / texel) * texel - uy);
    this.sun.position.copy(t).addScaledVector(this.sunDir, 95);

    this.head.intensity = Math.max(0, this.now.night - 0.25) * 150;
    this.head.position.set(p.x, 1.5, p.z - 2.6);
    this.head.target.position.set(p.x, -0.6, p.z - 30);
  }

  // Lamps etc. need the player position relative to the camera for the bend
  static setCurve(cx, cy, playerZ, cameraZ) {
    curve.x = cx; curve.y = cy; curve.z = playerZ - cameraZ;
  }
}
