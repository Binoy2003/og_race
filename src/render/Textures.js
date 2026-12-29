// ==========================================
// OG_RACE - PROCEDURAL PBR TEXTURES (GPU GENERATED)
// Albedo + normal/roughness sets drawn by shaders at load time: instant,
// tileable, mip-mapped, and nothing to download.
// ==========================================

import * as THREE from 'three';

const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform int uKind;
uniform int uPass; // 0 albedo, 1 normal(xyz) + roughness(a)
uniform float uTexel;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p, float per){
  vec2 i = floor(p), f = fract(p);
  f = f*f*f*(f*(f*6.0-15.0)+10.0);
  float a = hash(mod(i, per)), b = hash(mod(i + vec2(1,0), per));
  float c = hash(mod(i + vec2(0,1), per)), d = hash(mod(i + vec2(1,1), per));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 uv, float per, float seed){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ s += a * vnoise(uv * per + seed * per, per); per *= 2.0; a *= 0.5; }
  return s / 0.97;
}
// distance to nearest cell point (stones), tileable
vec2 cells(vec2 uv, float per){
  vec2 p = uv * per, i = floor(p), f = fract(p);
  float d = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(float(x), float(y));
    vec2 c = mod(i + o, per);
    vec2 r = o + vec2(hash(c + 3.1), hash(c + 7.7)) - f;
    float dd = dot(r, r);
    if (dd < d){ d = dd; id = hash(c + 1.3); }
  }
  return vec2(sqrt(d), id);
}

float height(vec2 uv){
  if (uKind == 0){ // asphalt aggregate
    vec2 c = cells(uv, 90.0), c2 = cells(uv + 0.37, 46.0);
    return 0.55 * (1.0 - smoothstep(0.1, 0.75, c.x)) + 0.3 * (1.0 - smoothstep(0.0, 0.6, c2.x)) * step(0.55, c2.y) + 0.25 * fbm(uv, 12.0, 0.1);
  }
  if (uKind == 1) return fbm(uv, 48.0, 0.2) * 0.8 + fbm(uv, 10.0, 0.6) * 0.5; // grass
  if (uKind == 2){ // dirt + gravel
    vec2 c = cells(uv, 26.0);
    return fbm(uv, 9.0, 0.3) * 0.7 + (1.0 - smoothstep(0.0, 0.42, c.x)) * step(0.62, c.y) * 0.55;
  }
  if (uKind == 3) return fbm(uv, 20.0, 0.5) * 0.35 + smoothstep(0.62, 0.7, fbm(uv, 5.0, 0.9)) * 0.12; // plaster / generic
  if (uKind == 4) return fbm(vec2(uv.x, uv.y * 1.0), 6.0, 0.4) * 0.12 + vnoise(uv * vec2(200.0, 8.0), 200.0) * 0.05; // brushed metal
  // 5: rough concrete slabs
  vec2 s = fract(uv * 2.0);
  float joint = smoothstep(0.0, 0.018, min(min(s.x, 1.0 - s.x), min(s.y, 1.0 - s.y)));
  return joint * 0.5 + fbm(uv, 24.0, 0.7) * 0.25;
}

void main(){
  vec2 uv = vUv;
  float h = height(uv);
  float big = fbm(uv, 4.0, 0.15), fine = fbm(uv, 32.0, 0.8);
  if (uKind == 9){ // four independent noise channels
    gl_FragColor = vec4(fbm(uv, 6.0, 0.11), fbm(uv, 6.0, 0.43), fbm(uv, 12.0, 0.71), fbm(uv, 24.0, 0.29));
    return;
  }
  if (uPass == 0){
    vec3 c;
    if (uKind == 0){
      float id = cells(uv, 90.0).y;
      c = mix(vec3(0.030), vec3(0.105, 0.102, 0.098), h) * (0.72 + 0.6 * id) * (0.8 + 0.4 * big);
    } else if (uKind == 1){
      c = mix(vec3(0.030, 0.055, 0.012), vec3(0.135, 0.200, 0.045), smoothstep(0.3, 0.95, h));
      c = mix(c, vec3(0.20, 0.165, 0.07), smoothstep(0.62, 0.8, big) * 0.5);
    } else if (uKind == 2){
      c = mix(vec3(0.115, 0.072, 0.042), vec3(0.33, 0.235, 0.15), smoothstep(0.15, 0.9, h));
      c *= 0.8 + 0.4 * fine;
    } else if (uKind == 3){
      c = vec3(0.80 + 0.2 * fine) * mix(0.72, 1.0, smoothstep(0.25, 0.6, big));
    } else if (uKind == 4){
      c = vec3(0.86 + 0.14 * fine) * mix(0.8, 1.0, big);
    } else {
      c = mix(vec3(0.20, 0.19, 0.175), vec3(0.42, 0.40, 0.37), smoothstep(0.1, 0.7, h)) * (0.75 + 0.45 * big);
    }
    gl_FragColor = vec4(c, 1.0);
  } else {
    float amp = uKind == 0 ? 0.010 : uKind == 1 ? 0.030 : uKind == 2 ? 0.024 : uKind == 3 ? 0.012 : uKind == 4 ? 0.004 : 0.014;
    float e = uTexel * 1.5;
    vec3 n = normalize(vec3((height(uv - vec2(e, 0)) - height(uv + vec2(e, 0))) * amp / e * 0.5,
                            (height(uv - vec2(0, e)) - height(uv + vec2(0, e))) * amp / e * 0.5, 1.0));
    float r = uKind == 0 ? 0.80 + 0.18 * fine : uKind == 1 ? 0.92 : uKind == 2 ? 0.93
            : uKind == 3 ? 0.72 + 0.35 * fine : uKind == 4 ? 0.55 + 0.6 * big : 0.75 + 0.2 * fine;
    gl_FragColor = vec4(n * 0.5 + 0.5, clamp(r, 0.0, 1.0));
  }
}`;

const KINDS = { asphalt: 0, grass: 1, dirt: 2, surface: 3, metal: 4, concrete: 5 };

export function createTextures(renderer, size, anisotropy) {
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: FRAG,
      uniforms: { uKind: { value: 0 }, uPass: { value: 0 }, uTexel: { value: 1 / size } },
      depthTest: false, depthWrite: false
    })
  );
  quad.frustumCulled = false;
  const cam = new THREE.Camera();
  const aniso = Math.min(anisotropy, renderer.capabilities.getMaxAnisotropy());

  const draw = (kind, pass, s) => {
    const rt = new THREE.WebGLRenderTarget(s, s, {
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      generateMipmaps: true, depthBuffer: false, anisotropy: aniso,
      colorSpace: pass === 0 && kind !== 9 ? THREE.SRGBColorSpace : THREE.NoColorSpace
    });
    quad.material.uniforms.uKind.value = kind;
    quad.material.uniforms.uPass.value = pass;
    quad.material.uniforms.uTexel.value = 1 / s;
    renderer.setRenderTarget(rt);
    renderer.render(quad, cam);
    return rt.texture;
  };

  const prev = renderer.getRenderTarget();
  const out = {};
  Object.entries(KINDS).forEach(([name, kind]) => {
    const s = name === 'asphalt' ? size : Math.max(256, size / 2);
    out[name] = { map: draw(kind, 0, s), nrm: draw(kind, 1, s) };
  });
  out.noise = draw(9, 0, 256);
  renderer.setRenderTarget(prev);
  quad.geometry.dispose();
  quad.material.dispose();
  return out;
}
