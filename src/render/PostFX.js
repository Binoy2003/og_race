// ==========================================
// OG_RACE - HDR POST PIPELINE
// scene (HDR + depth) -> temporal anti-aliasing -> emissive bloom -> volumetric sun shafts
//   -> aerial haze + ground mist + tone mapping + colour grading
// ==========================================

import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const DOWN = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst; uniform float uThreshold;
vec3 s(vec2 o){ return min(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(24.0)); }
vec3 pre(vec3 c){
  if (uFirst < 0.5) return c;
  float l = max(c.r, max(c.g, c.b));
  float k = max(l - uThreshold, 0.0);
  return c * (k / max(l, 1e-4)) / (1.0 + l * 0.12); // soft knee, tames single-pixel sparkles
}
void main(){
  vec3 c = pre(s(vec2(0.0))) * 0.25;
  c += (pre(s(vec2(-1.0,-1.0))) + pre(s(vec2(1.0,-1.0))) + pre(s(vec2(-1.0,1.0))) + pre(s(vec2(1.0,1.0)))) * 0.1875;
  gl_FragColor = vec4(c, 1.0);
}`;

const UP = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uGain;
void main(){
  vec2 d = uTexel;
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += (texture2D(tSrc, vUv + vec2(d.x,0.0)).rgb + texture2D(tSrc, vUv - vec2(d.x,0.0)).rgb
     +  texture2D(tSrc, vUv + vec2(0.0,d.y)).rgb + texture2D(tSrc, vUv - vec2(0.0,d.y)).rgb) * 2.0;
  c += texture2D(tSrc, vUv + d).rgb + texture2D(tSrc, vUv - d).rgb
     + texture2D(tSrc, vUv + vec2(d.x,-d.y)).rgb + texture2D(tSrc, vUv + vec2(-d.x,d.y)).rgb;
  gl_FragColor = vec4(c / 16.0 * uGain, 1.0);
}`;

const RAYS = /* glsl */`
varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uSun; uniform float uAspect; uniform float uFrame;
float open(vec2 p){
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.55;
  return step(0.99995, texture2D(tDepth, p).r);
}
void main(){
  vec2 delta = (uSun - vUv) * (0.9 / float(SAMPLES));
  float len = length(delta * float(SAMPLES));
  if (len > 0.75) delta *= 0.75 / len;
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame, vec2(0.06711056, 0.00583715))));
  vec2 p = vUv + delta * dither;
  float sum = 0.0, w = 1.0, tot = 0.0;
  for (int i = 0; i < SAMPLES; i++){
    vec2 q = (p - uSun) * vec2(uAspect, 1.0);
    sum += open(p) * exp(-dot(q, q) * 5.0) * w;
    tot += w; w *= 0.965; p += delta;
  }
  gl_FragColor = vec4(vec3(sum / tot), 1.0);
}`;

// Jittered frames are reprojected and averaged, so thin lines, leaves and lane marks stop crawling
const TAA = /* glsl */`
varying vec2 vUv; uniform sampler2D tCur, tHist, tDepth; uniform vec2 uTexel, uJit; uniform float uBlend;
uniform mat4 uInv, uPrev; uniform vec3 uCar, uCarMove;
float mx(vec3 v){ return max(v.r, max(v.g, v.b)); }
vec3 cur(vec2 o){ vec3 t = max(texture2D(tCur, vUv + o * uTexel).rgb, 0.0); return t / (1.0 + mx(t)); }
vec3 hist(vec2 uv){ // sharp Catmull-Rom in five fetches
  vec2 p = uv / uTexel, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f;
  vec2 w0 = -0.5 * f3 + f2 - 0.5 * f, w1 = 1.5 * f3 - 2.5 * f2 + 1.0, w3 = 0.5 * f3 - 0.5 * f2, w2 = 1.0 - w0 - w1 - w3, w12 = w1 + w2;
  vec2 t0 = (c - 1.0) * uTexel, t3 = (c + 2.0) * uTexel, tm = (c + w2 / w12) * uTexel;
  float a = w12.x * w0.y, b = w0.x * w12.y, d = w12.x * w12.y, e = w3.x * w12.y, g = w12.x * w3.y;
  vec3 s = texture2D(tHist, vec2(tm.x, t0.y)).rgb * a + texture2D(tHist, vec2(t0.x, tm.y)).rgb * b + texture2D(tHist, tm).rgb * d + texture2D(tHist, vec2(t3.x, tm.y)).rgb * e + texture2D(tHist, vec2(tm.x, t3.y)).rgb * g;
  return max(s / (a + b + d + e + g), 0.0);
}
void main(){
  vec3 c = cur(vec2(0.0)), n = cur(vec2(0.0, 1.0)), s = cur(vec2(0.0, -1.0)), e = cur(vec2(1.0, 0.0)), w = cur(vec2(-1.0, 0.0));
  vec3 a = cur(vec2(1.0, 1.0)), b = cur(vec2(-1.0, 1.0)), g = cur(vec2(1.0, -1.0)), h = cur(vec2(-1.0, -1.0));
  vec3 m = (c + n + s + e + w + a + b + g + h) / 9.0, q = (c*c + n*n + s*s + e*e + w*w + a*a + b*b + g*g + h*h) / 9.0;
  vec3 dev = sqrt(max(q - m * m, 0.0)) * 1.25;
  float d = texture2D(tDepth, vUv).r;
  vec2 o = uTexel * 1.5; // nearest surface nearby, so silhouettes keep their own motion
  d = min(d, min(min(texture2D(tDepth, vUv + o).r, texture2D(tDepth, vUv - o).r), min(texture2D(tDepth, vUv + vec2(o.x, -o.y)).r, texture2D(tDepth, vUv + vec2(-o.x, o.y)).r)));
  vec4 wp = uInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); wp.xyz /= wp.w;
  vec3 k = abs(wp.xyz - uCar); // the player's vehicle travels with the camera
  if (k.x < 1.45 && k.z < 3.6 && wp.y > 0.07 && wp.y < 3.6) wp.xyz -= uCarMove;
  vec4 pc = uPrev * vec4(wp.xyz, 1.0); vec2 pu = pc.xy / pc.w * 0.5 + 0.5;
  float off = step(0.0, pu.x) * step(pu.x, 1.0) * step(0.0, pu.y) * step(pu.y, 1.0) * step(0.0, pc.w);
  vec3 old = hist(pu); old /= 1.0 + mx(old);
  vec3 lo = min(m - dev, c), hi = max(m + dev, c), kept = clamp(old, lo, hi);
  float speed = length((pu - vUv) / uTexel);
  float mix1 = mix(uBlend, uBlend * 2.2, clamp(speed / 24.0, 0.0, 1.0));
  vec3 r = mix(c, kept, off * (1.0 - mix1));
  gl_FragColor = vec4(min(r / max(1.0 - mx(r), 0.015), vec3(60.0)), 1.0);
}`;

const FINAL = /* glsl */`
varying vec2 vUv;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform sampler2D tRays;
uniform float uBloom; uniform float uRays; uniform vec3 uSunColor; uniform vec3 uSunDir;
uniform vec3 uCamRight; uniform vec3 uCamUp; uniform vec3 uCamFwd; uniform float uCamY; uniform vec2 uNF;
uniform float uHaze; uniform vec3 uMistColor; uniform float uMist;
uniform float uExposure; uniform vec3 uTint; uniform vec3 uShadowTint; uniform float uSat; uniform float uContrast;
uniform float uBoost; uniform float uTime; uniform vec2 uSrc; uniform float uSharp;
float mx3(vec3 v){ return max(v.r, max(v.g, v.b)); }
vec3 tap(vec2 o){ vec3 t = texture2D(tScene, vUv + o * uSrc).rgb; return t / (1.0 + mx3(t)); }

vec3 aces(vec3 v){
  v = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777) * v;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602) * (a / b), 0.0, 1.0);
}
void main(){
  vec2 toC = vUv - vec2(0.5, 0.46);
  float r2 = dot(toC, toC);
  vec3 c = tap(vec2(0.0));
  { // contrast-adaptive sharpening in a bounded range, so highlights never ring
    vec3 n = tap(vec2(0.0, 1.0)), s = tap(vec2(0.0, -1.0)), e = tap(vec2(1.0, 0.0)), w = tap(vec2(-1.0, 0.0));
    vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
    vec3 k = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, 1e-4), 0.0, 1.0)) * uSharp;
    c = clamp((c - (n + s + e + w) * k) / (1.0 - 4.0 * k), 0.0, 0.985);
    c /= 1.0 - mx3(c);
  }
  if (uBoost > 0.01){ // radial speed blur + lens fringing while boosting
    vec2 st = toC * r2 * uBoost * 0.10;
    for (int i = 1; i < 6; i++) c += texture2D(tScene, vUv - st * float(i)).rgb;
    c /= 6.0;
    c.r = mix(c.r, texture2D(tScene, vUv - st * 1.5).r, 0.5);
    c.b = mix(c.b, texture2D(tScene, vUv + st * 1.5).b, 0.5);
  }

  // Volumetric medium: distance haze lit by the sun, plus mist hugging the ground
  float d = texture2D(tDepth, vUv).r;
  float z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x));
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 ray = uCamFwd + uCamRight * ndc.x + uCamUp * ndc.y;
  float dist = d > 0.99995 ? 420.0 : z * length(ray);
  vec3 dir = normalize(ray);
  float mu = max(dot(dir, uSunDir), 0.0);
  float phase = pow(mu, 6.0) * 0.55 + pow(mu, 48.0) * 0.8;
  c += uSunColor * phase * uHaze * (1.0 - exp(-dist * 0.0065));
  float y = max(uCamY + dir.y * dist, 0.0);
  float mist = uMist * (1.0 - exp(-dist * 0.010)) * exp(-y * 0.16);
  c = mix(c, uMistColor * (1.0 + phase * 1.5), clamp(mist, 0.0, 0.85));

  c += texture2D(tRays, vUv).r * uSunColor * uRays;
  c += texture2D(tBloom, vUv).rgb * uBloom;

  // Tone mapping, then grading in display space
  c = aces(c * uExposure);
  c = pow(c, vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= mix(uShadowTint, uTint, smoothstep(0.0, 0.75, l));
  c = mix(c, c * c * (3.0 - 2.0 * c), uContrast);
  c *= 1.0 - smoothstep(0.2, 0.8, r2) * 0.1;
  float g = fract(sin(dot(vUv + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(c + g * 0.004, 1.0);
}`;

export class PostFX {
  constructor(renderer, tier) {
    this.renderer = renderer;
    this.tier = tier;
    this.frame = 0;
    this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;

    const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra
    });
    const u = (value) => ({ value });
    this.down = mat(DOWN, { tSrc: u(null), uTexel: u(new THREE.Vector2()), uFirst: u(0), uThreshold: u(1.1) });
    this.up = mat(UP, { tSrc: u(null), uTexel: u(new THREE.Vector2()), uGain: u(1) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.rays = mat(RAYS, { tDepth: u(null), uSun: u(new THREE.Vector2()), uAspect: u(1), uFrame: u(0) },
      { defines: { SAMPLES: tier.raySamples } });
    this.final = mat(FINAL, {
      tScene: u(null), tDepth: u(null), tBloom: u(null), tRays: u(null),
      uBloom: u(0.5), uRays: u(0.5), uSunColor: u(new THREE.Color()), uSunDir: u(new THREE.Vector3()),
      uCamRight: u(new THREE.Vector3()), uCamUp: u(new THREE.Vector3()), uCamFwd: u(new THREE.Vector3()),
      uCamY: u(4), uNF: u(new THREE.Vector2(0.1, 900)), uHaze: u(0.3), uMistColor: u(new THREE.Color()), uMist: u(0.2),
      uExposure: u(1), uTint: u(new THREE.Color(1, 1, 1)), uShadowTint: u(new THREE.Color(1, 1, 1)),
      uSat: u(1.1), uContrast: u(0.3), uBoost: u(0), uTime: u(0), uSrc: u(new THREE.Vector2()), uSharp: u(0.19)
    });
    this.taa = mat(TAA, { tCur: u(null), tHist: u(null), tDepth: u(null), uTexel: u(new THREE.Vector2()), uJit: u(new THREE.Vector2()), uBlend: u(0.09),
      uInv: u(new THREE.Matrix4()), uPrev: u(new THREE.Matrix4()), uCar: u(new THREE.Vector3()), uCarMove: u(new THREE.Vector3()) });
    this._vp = new THREE.Matrix4(); this._m = new THREE.Matrix4(); this._base = new THREE.Matrix4(); this._baseInv = new THREE.Matrix4();
    this._cam = new THREE.Vector3(); this._car = new THREE.Vector3(); this.fresh = true;
    this.raysOn = true;
    this._p = new THREE.Vector3();
  }

  setSize(w, h) {
    this.dispose();
    const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.scene = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: this.tier.samples, depthTexture });
    this.hist = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, opt));
    this.fresh = true;
    this.mips = [];
    let mw = w, mh = h;
    for (let i = 0; i < this.tier.bloomLevels; i++) {
      mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1);
      this.mips.push(new THREE.WebGLRenderTarget(mw, mh, opt));
    }
    const rs = this.tier.rayScale;
    this.rayRT = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * rs)), Math.max(2, Math.round(h * rs)),
      { ...opt, type: THREE.UnsignedByteType });
    this.final.uniforms.uSrc.value.set(1 / w, 1 / h);
    this.w = w; this.h = h;
  }

  dispose() {
    if (!this.scene) return;
    this.scene.depthTexture.dispose();
    [this.scene, this.rayRT, ...this.hist, ...this.mips].forEach((t) => t.dispose());
  }

  pass(material, target, clear = true) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.autoClear = clear;
    this.renderer.render(this.quad, this.cam);
    this.renderer.autoClear = true;
  }

  // Sub-pixel camera offset for this frame; call resolve() after the scene is drawn
  jitter(camera) {
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    camera.updateMatrixWorld();
    this._base.copy(camera.projectionMatrix); this._baseInv.copy(camera.projectionMatrixInverse);
    const i = (this.frame % 8) + 1, p = camera.projectionMatrix.elements;
    p[8] += (halton(i, 2) * 2) / this.w; p[9] += (halton(i, 3) * 2) / this.h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  // car = player position, dHeading = how far the road turned since the last frame
  resolve(camera, car, dHeading) {
    const t = this.taa.uniforms;
    camera.projectionMatrix.copy(this._base); camera.projectionMatrixInverse.copy(this._baseInv);
    this._vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (this._cam.distanceToSquared(camera.position) > 25) this.fresh = true;
    t.uInv.value.copy(this._vp).invert();
    if (this.fresh) t.uPrev.value.copy(this._vp);
    else if (dHeading) { // corners turn the world about the player
      this._m.makeTranslation(0, 0, car.z).multiply(new THREE.Matrix4().makeRotationY(dHeading)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -car.z));
      t.uPrev.value.multiply(this._m);
    }
    t.uCar.value.set(car.x, 0, car.z); t.uCarMove.value.copy(car).sub(this._car);
    t.uBlend.value = this.fresh ? 1 : 0.09;
    t.tCur.value = this.scene.texture; t.tDepth.value = this.scene.depthTexture; t.tHist.value = this.hist[1].texture;
    t.uTexel.value.set(1 / this.w, 1 / this.h);
    this.pass(this.taa, this.hist[0]);
    this.hist.reverse(); // hist[1] now holds this frame
    t.uPrev.value.copy(this._vp); this._cam.copy(camera.position); this._car.copy(car); this.fresh = false;
  }

  // Run after resolve()
  render(camera, sunDir, time) {
    this.frame++;
    const f = this.final.uniforms;

    // Bloom: progressive downsample, then additive tent upsample
    const d = this.down.uniforms;
    let src = this.hist[1];
    this.mips.forEach((m, i) => {
      d.tSrc.value = src.texture;
      d.uTexel.value.set(1 / src.width, 1 / src.height);
      d.uFirst.value = i === 0 ? 1 : 0;
      this.pass(this.down, m);
      src = m;
    });
    const up = this.up.uniforms;
    for (let i = this.mips.length - 1; i > 0; i--) {
      up.tSrc.value = this.mips[i].texture;
      up.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      up.uGain.value = 0.85;
      this.pass(this.up, this.mips[i - 1], false);
    }

    // Sun shafts, only when the sun is in front of the camera
    camera.getWorldDirection(this._p);
    const facing = this._p.dot(sunDir);
    const rayOn = this.raysOn && f.uRays.value > 0.01 && facing > 0.15;
    const strength = f.uRays.value;
    if (rayOn) {
      this._p.copy(camera.position).addScaledVector(sunDir, 100).project(camera);
      const r = this.rays.uniforms;
      r.uSun.value.set(this._p.x * 0.5 + 0.5, this._p.y * 0.5 + 0.5);
      r.uAspect.value = camera.aspect;
      r.tDepth.value = this.scene.depthTexture;
      r.uFrame.value = (this.frame % 8) * 5.588;
      this.pass(this.rays, this.rayRT);
      f.uRays.value = strength * THREE.MathUtils.smoothstep(facing, 0.15, 0.55);
    } else f.uRays.value = 0;

    const e = camera.matrixWorld.elements;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    f.uCamRight.value.set(e[0], e[1], e[2]).multiplyScalar(tan * camera.aspect);
    f.uCamUp.value.set(e[4], e[5], e[6]).multiplyScalar(tan);
    f.uCamFwd.value.set(-e[8], -e[9], -e[10]);
    f.uCamY.value = camera.position.y;
    f.uNF.value.set(camera.near, camera.far);
    f.uSunDir.value.copy(sunDir);
    f.tScene.value = this.hist[1].texture;
    f.tDepth.value = this.scene.depthTexture;
    f.tBloom.value = this.mips[0].texture;
    f.tRays.value = this.rayRT.texture;
    f.uTime.value = time % 10;
    this.pass(this.final, null);
    f.uRays.value = strength;
  }
}
