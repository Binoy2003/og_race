// ==========================================
// OG_RACE - QUALITY TIERS & ADAPTIVE RESOLUTION
// Picks a starting tier from the device, then keeps the frame rate smooth
// by trimming internal resolution first and visual extras second.
// Override for testing with ?q=low | medium | high
// ==========================================

import { isMobileDevice } from '../config.js';

export const TIERS = {
  low: {
    name: 'low', maxPixels: 0.95e6, samples: 0, shadowSize: 1024, propShadows: false,
    reflection: 0.25, reflectScenery: false, reflectEvery: 2,
    bloomLevels: 4, rayScale: 0.25, raySamples: 12,
    grass: 40, scatter: 0.6, clearcoat: false, texSize: 512, anisotropy: 8, traffic: 20
  },
  medium: {
    name: 'medium', maxPixels: 2.1e6, samples: 4, shadowSize: 1024, propShadows: false,
    reflection: 0.3, reflectScenery: true, reflectEvery: 2,
    bloomLevels: 5, rayScale: 0.25, raySamples: 18,
    grass: 130, scatter: 0.85, clearcoat: false, texSize: 512, anisotropy: 16, traffic: 26
  },
  high: {
    name: 'high', maxPixels: 3.7e6, samples: 4, shadowSize: 2048, propShadows: true,
    reflection: 0.5, reflectScenery: true, reflectEvery: 1,
    bloomLevels: 6, rayScale: 0.5, raySamples: 30,
    grass: 320, scatter: 1, clearcoat: true, texSize: 1024, anisotropy: 16, traffic: 32
  }
};

const SCALE_KEY = 'og_race_scale';
let startScale = 1;

function detectTier(renderer) {
  const forced = new URLSearchParams(window.location.search).get('q');
  if (TIERS[forced]) return forced;

  let gpu = '';
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch (e) { /* privacy settings can hide this */ }

  const software = /SwiftShader|llvmpipe|Basic Render/i.test(gpu);
  const weakMobile = /Mali-(4|T|G3|G5[12])|Adreno \(TM\) [1-5]\d\d|PowerVR|Apple A([7-9]|10|11) /i.test(gpu);
  const integrated = /Intel|Iris|UHD|Radeon\(TM\) Graphics|Vega \d /i.test(gpu);
  const memory = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 4;

  if (software || weakMobile || memory <= 3 || cores <= 2) return 'low';
  if (integrated) startScale = 0.9; // begin smooth, sharpen if there is headroom
  if (isMobileDevice() || integrated || memory <= 4) return 'medium';
  return 'high';
}

export class Quality {
  constructor(renderer) {
    this.forced = !!TIERS[new URLSearchParams(window.location.search).get('q')];
    this.tier = { ...TIERS[detectTier(renderer)] };
    // Internal resolution multiplier (0.55 .. 1), starting from what ran smoothly on this device last time
    let last = 0;
    try { last = parseFloat(localStorage.getItem(SCALE_KEY)); } catch (e) { /* storage can be blocked */ }
    this.scale = !this.forced && last >= 0.7 && last <= 1 ? last : startScale;
    this.trimLevel = 0;      // how many visual extras were switched off
    this.onChange = null;
    this._acc = 0;
    this._frames = 0;
    this._good = 0;
    this._raises = 0;
    this._grace = 2.5;       // ignore shader-compile hitches at start
  }

  // Internal render size for a CSS size, respecting the tier's pixel budget
  renderSize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wanted = width * height * dpr * dpr;
    const k = Math.min(1, Math.sqrt(this.tier.maxPixels / wanted) * this.scale) * dpr;
    return [Math.max(2, Math.round(width * k)), Math.max(2, Math.round(height * k))];
  }

  // The canvas itself stays at the screen's resolution (capped), so text-sharp edges survive a lower scene scale
  outputSize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cap = this.tier.maxPixels * 1.9;
    const k = Math.min(1, Math.sqrt(cap / (width * height * dpr * dpr))) * dpr;
    return [Math.max(2, Math.round(width * k)), Math.max(2, Math.round(height * k))];
  }

  changed() {
    try { localStorage.setItem(SCALE_KEY, Math.max(0.7, this.scale).toFixed(2)); } catch (e) { /* storage can be blocked */ }
    if (this.onChange) this.onChange(this);
  }

  sample(delta) {
    if (this.forced || document.hidden || delta > 0.4) return;
    if (this._grace > 0) { this._grace -= delta; return; }
    this._acc += delta;
    this._frames++;
    if (this._acc < 1.2) return;

    const fps = this._frames / this._acc;
    this._acc = 0;
    this._frames = 0;

    if (fps < 50) {
      this._good = 0;
      if (this.scale > 0.7) {
        this.scale = Math.max(0.7, this.scale - (fps < 32 ? 0.2 : 0.1));
      } else if (this.trimLevel < 3) {
        this.trimLevel++;
      } else if (fps < 40 && this.scale > 0.56) { // last resort: a softer picture
        this.scale = Math.max(0.55, this.scale - 0.1);
      } else return;
      this._grace = 0.6;
      this.changed();
    } else if (fps > 57 && this.scale < 1 && this._raises < 3) {
      // Go back up slowly, and only a few times, so it never see-saws
      if (++this._good >= 6) {
        this._good = 0;
        this._raises++;
        this.scale = Math.min(1, this.scale + 0.1);
        this.changed();
      }
    }
  }
}
