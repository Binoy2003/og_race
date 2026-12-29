// ==========================================
// OG_RACE - PLANAR REFLECTIONS
// Draws the scene mirrored through the road plane. The mirror image lines up
// with the main view, so the road just samples it at its own screen position
// (mirrored in X). Mip levels provide roughness blur.
// ==========================================

import * as THREE from 'three';
import { curve } from './worldShader.js';

export const REFLECT_LAYER = 1;

export class PlanarReflection {
  constructor(renderer, tier) {
    this.renderer = renderer;
    this.tier = tier;
    this.camera = new THREE.PerspectiveCamera();
    this.camera.matrixAutoUpdate = false;
    this.camera.matrixWorldAutoUpdate = false;
    this.camera.layers.set(REFLECT_LAYER);
    this.every = tier.reflectEvery;
    this.frame = 0;
    this.uniforms = { tReflect: { value: null }, uScreen: { value: new THREE.Vector2(1, 1) } };
    this._mirror = new THREE.Matrix4().makeScale(1, -1, 1);
    this._flip = new THREE.Matrix4().makeScale(-1, 1, 1);
  }

  setSize(w, h) {
    if (this.rt) this.rt.dispose();
    const k = this.tier.reflection;
    this.rt = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), {
      type: THREE.HalfFloatType, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter
    });
    this.uniforms.tReflect.value = this.rt.texture;
    this.uniforms.uScreen.value.set(w, h);
    this.frame = 0;
  }

  render(scene, camera) {
    if (this.frame++ % this.every !== 0) return;
    const c = this.camera;
    camera.updateMatrixWorld();
    c.matrixWorld.copy(this._mirror).multiply(camera.matrixWorld).multiply(this._flip);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(camera.projectionMatrix);
    c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    c.near = camera.near; c.far = camera.far;

    const r = this.renderer;
    const auto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    curve.y = -curve.y; // hills bend the mirrored world the other way
    this.uniforms.tReflect.value = null; // never sample the target we draw into
    r.setRenderTarget(this.rt);
    r.render(scene, c);
    this.uniforms.tReflect.value = this.rt.texture;
    curve.y = -curve.y;
    r.shadowMap.autoUpdate = auto;
  }
}
