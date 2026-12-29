// ==========================================
// BANGLADESH TRUCK RUSH - MAIN GAME ENGINE
// ==========================================

import * as THREE from 'three';
import { CONFIG, isMobileDevice } from './config.js';
import { GameState, STATES } from './core/GameState.js';
import { InputManager } from './core/InputManager.js';
import { CameraController } from './core/CameraController.js';
import { SoundManager } from './audio/SoundManager.js';
import { DeshiTruck } from './models/DeshiTruck.js';
import { DeshiRickshaw } from './models/DeshiRickshaw.js';
import { DeshiCNG } from './models/DeshiCNG.js';
import { DeshiBike } from './models/DeshiBike.js';
import { RoadManager } from './world/RoadManager.js';
import { Environment } from './world/Environment.js';
import { TrafficManager } from './world/TrafficManager.js';
import { ParticleSystem } from './effects/ParticleSystem.js';
import { SpeedLines } from './effects/SpeedLines.js';
import { UIManager } from './ui/UIManager.js';
import { Quality } from './render/Quality.js';
import { PostFX } from './render/PostFX.js';
import { PlanarReflection } from './render/Reflection.js';
import { createTextures } from './render/Textures.js';
import { configureBake } from './render/bake.js';
import { installWorldCurve } from './render/worldShader.js';
import { upgradeVehicle } from './models/VehicleUpgrade.js';

const staticModel = (v) => { v.exhaustFires.forEach((f) => { f.visible = false; }); return v.group; };

class BangladeshTruckGame {
  constructor() {
    this.container = document.getElementById('canvas-container');

    // 1. Core Subsystems
    this.gameState = new GameState();
    this.inputManager = new InputManager();
    this.soundManager = new SoundManager();
    this.uiManager = new UIManager(this.soundManager);

    // 2. Three.js Scene Setup
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      CONFIG.CAMERA.BASE_FOV,
      window.innerWidth / window.innerHeight,
      0.1,
      900
    );

    this.isMobile = isMobileDevice();

    // Anti-aliasing happens in the HDR target; the canvas itself only shows the final image
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      precision: 'highp',
      stencil: false,
      depth: false
    });
    this.renderer.toneMapping = THREE.NoToneMapping; // done in PostFX, after bloom
    this.renderer.info.autoReset = false;
    this.renderer.domElement.addEventListener('webglcontextrestored', () => window.location.reload());
    this.container.appendChild(this.renderer.domElement);

    this.quality = new Quality(this.renderer);
    const tier = this.quality.tier;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = tier.name === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    installWorldCurve();
    const textures = createTextures(this.renderer, tier.texSize, tier.anisotropy);
    configureBake(textures, tier.clearcoat);
    this.postFX = new PostFX(this.renderer, tier);
    this.reflection = new PlanarReflection(this.renderer, tier);
    this.quality.onChange = () => this.applyQuality();

    // 3. World: sky & weather, then the endless highway
    this.environment = new Environment(this.scene, this.renderer, textures, tier);
    this.roadManager = new RoadManager(this.scene, {
      textures, reflection: this.reflection, tier,
      vehicleProtos: { rickshaw: staticModel(new DeshiRickshaw({ lite: true })), cng: staticModel(new DeshiCNG({ lite: true })) }
    });

    // 4. Authentic Bangladeshi Player Vehicles (Truck, Rickshaw, CNG, Bike)
    this.vehicles = {
      truck: new DeshiTruck(),
      rickshaw: new DeshiRickshaw(),
      cng: new DeshiCNG(),
      bike: new DeshiBike()
    };

    Object.values(this.vehicles).forEach((v) => {
      upgradeVehicle(v);
      this.scene.add(v.group);
      v.group.visible = false;
    });

    this.currentVehicleType = localStorage.getItem('og_race_vehicle') || 'truck';
    if (!this.vehicles[this.currentVehicleType]) {
      this.currentVehicleType = 'truck';
    }

    this.playerVehicle = this.vehicles[this.currentVehicleType];
    this.playerVehicle.group.visible = true;
    this.playerTruck = this.playerVehicle;

    this.soundManager.setVehicleType(this.currentVehicleType);
    this.uiManager.setSelectedVehicle(this.currentVehicleType);

    this.trafficManager = new TrafficManager(this.scene, tier.traffic, tier.name === 'high' ? 200 : 70);
    this.particleSystem = new ParticleSystem(this.scene);
    this.speedLines = new SpeedLines(this.scene);
    this.cameraController = new CameraController(this.camera);
    this.cameraController.setVehicleType(this.currentVehicleType);

    // Timing & State
    this.clock = new THREE.Clock();
    this.menuTime = 0;
    this.framing = 0;
    this.wasBoosting = false;
    this.wasBraking = false;

    // Pre-allocated vectors for 60 FPS zero-GC tire smoke
    this._leftRearPos = new THREE.Vector3();
    this._rightRearPos = new THREE.Vector3();

    this.boostFx = 0;
    this.turn = 0;
    this.bindEvents();
    this.resize();
    this.initGame();
  }

  // Internal resolution follows the quality budget; the canvas always fills the screen
  resize() {
    const width = window.innerWidth, height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const [w, h] = this.quality.renderSize(width, height);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(...this.quality.outputSize(width, height), false);
    this.postFX.setSize(w, h);
    this.reflection.setSize(w, h);
  }

  // Called when the frame rate stays low: drop extras the player notices least
  applyQuality() {
    const t = this.quality.trimLevel;
    if (t >= 1) this.reflection.every = 2;
    if (t >= 2) {
      this.postFX.raysOn = false;
      ['grass', 'paddy', 'mustard'].forEach((k) => this.roadManager.field.kinds[k].meshes.forEach((m) => { m.visible = false; }));
    }
    if (t >= 3) this.reflection.camera.layers.set(2); // sky-only fallback: nothing extra is drawn
    this.resize();
  }

  setVehicle(type) {
    if (!this.vehicles[type]) return;
    this.currentVehicleType = type;
    localStorage.setItem('og_race_vehicle', type);

    Object.entries(this.vehicles).forEach(([k, v]) => {
      v.group.visible = (k === type);
    });

    this.playerVehicle = this.vehicles[type];
    this.playerTruck = this.playerVehicle;
    this.soundManager.setVehicleType(type);
    this.cameraController.setVehicleType(type);
    this.cameraController.init(this.playerVehicle);
  }

  initGame() {
    this.cameraController.init(this.playerVehicle);
    this.uiManager.setScreen(STATES.MENU, this.gameState);

    // Start Master Render Loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  bindEvents() {
    // Dynamic Window Resize & Mobile Orientation Handling
    const handleResize = () => this.resize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      setTimeout(handleResize, 120);
    });

    // UI Callbacks
    this.uiManager.onStart = () => this.startGame();
    this.uiManager.onResume = () => this.resumeGame();
    this.uiManager.onRestart = () => this.restartGame();
    this.uiManager.onMainMenu = () => this.returnToMenu();
    this.uiManager.onSelectVehicle = (type) => this.setVehicle(type);

    // Pause toggle via UI or keyboard
    const togglePause = () => {
      if (this.gameState.state === STATES.PLAYING) {
        this.gameState.state = STATES.PAUSED;
        this.soundManager.stopAll();
        this.uiManager.setScreen(STATES.PAUSED, this.gameState);
      } else if (this.gameState.state === STATES.PAUSED) {
        this.resumeGame();
      }
    };
    this.uiManager.onPauseToggle = togglePause;
    this.inputManager.onPauseToggle = togglePause;
    this.inputManager.onRestart = () => {
      if (this.gameState.state === STATES.GAMEOVER || this.gameState.state === STATES.PAUSED) {
        this.restartGame();
      }
    };

    // Car Horn (Keyboard H, E, F, B or HUD/Touch buttons)
    this.inputManager.onHorn = () => this.triggerHorn();
    this.uiManager.onHorn = () => this.triggerHorn();

    // Mobile Virtual Touch Controls (Full multi-touch & simultaneous boost support)
    this.uiManager.onSteerLeft = (active) => this.inputManager.setSteerLeft(active);
    this.uiManager.onSteerRight = (active) => this.inputManager.setSteerRight(active);
    this.uiManager.onAccelerate = (active) => this.inputManager.setAccelerate(active);
    this.uiManager.onBrake = (active) => this.inputManager.setBrake(active);
    this.uiManager.onNitro = (active) => this.inputManager.setNitro(active);
  }

  startGame() {
    this.gameState.startNewGame();
    this.playerVehicle.reset();
    this.roadManager.reset();
    this.trafficManager.reset();
    this.particleSystem.reset();
    this.cameraController.init(this.playerVehicle);
    this.wasBoosting = false;
    this.wasBraking = false;

    this.uiManager.setScreen(STATES.PLAYING, this.gameState);
  }

  resumeGame() {
    if (this.gameState.state === STATES.PAUSED) {
      this.gameState.state = STATES.PLAYING;
      this.uiManager.setScreen(STATES.PLAYING, this.gameState);
    }
  }

  restartGame() {
    this.startGame();
  }

  returnToMenu() {
    this.gameState.state = STATES.MENU;
    this.soundManager.stopAll();
    this.playerVehicle.reset();
    this.roadManager.reset();
    this.trafficManager.clear();
    this.particleSystem.reset();
    this.uiManager.setScreen(STATES.MENU, this.gameState);
  }

  triggerHorn() {
    this.soundManager.playTruckHorn();
    this.playerVehicle.flashHorn();
    this.trafficManager.onPlayerHorn(this.playerVehicle);
    this.uiManager.showHornEffect();
  }

  onCrash(collidedVehicle) {
    this.gameState.triggerGameOver();
    this.soundManager.playCrash();
    this.soundManager.playCrashVoice(); // Realistic Bangladeshi male voice: "এটা কি করলি মামা!"
    this.soundManager.stopAll();

    // Camera violent shake
    this.cameraController.shake(1.3, 0.95);

    // Particle explosion at collision point
    const crashPos = this.playerVehicle.group.position.clone();
    crashPos.z -= 1.5;
    this.particleSystem.emitCrashEffect(crashPos);

    // Visually knock the vehicle
    this.playerVehicle.triggerCrash();

    // Show Game Over UI after brief impact shock
    setTimeout(() => {
      this.uiManager.setScreen(STATES.GAMEOVER, this.gameState);
    }, 750);
  }

  // sky/weather -> planar reflection -> HDR scene -> post
  renderFrame(time, delta) {
    const player = this.playerVehicle, z = player.group.position.z;
    const playing = this.gameState.state !== STATES.MENU;
    this.framing += ((playing ? 0 : 1) - this.framing) * Math.min(1, delta * 6);
    const W = window.innerWidth, H = window.innerHeight, sheet = W < 701 && H > W;
    if (this.framing > 0.004) this.camera.setViewOffset(W, H, sheet ? 0 : -W * 0.17 * this.framing, sheet ? H * 0.25 * this.framing : 0, W, H);
    else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    const turn = this.roadManager.bend(z, this.camera.position.x, this.camera.position.z, playing);
    this.turn += (turn - this.turn) * Math.min(1, delta * 5); // eased: vehicle and camera lean into it
    this.environment.heading = this.roadManager.heading;
    this.environment.update(player, playing ? -z : 0, time, delta);
    this.environment.grade(this.postFX);


    const boosting = this.gameState.state === STATES.PLAYING && this.gameState.isBoosting;
    this.boostFx += ((boosting ? 1 : 0) - this.boostFx) * Math.min(1, delta * 5);
    this.postFX.final.uniforms.uBoost.value = this.boostFx;

    this.renderer.info.reset();
    this.reflection.render(this.scene, this.camera);
    this.postFX.jitter(this.camera);
    this.renderer.setRenderTarget(this.postFX.scene);
    this.renderer.render(this.scene, this.camera);
    const heading = this.roadManager.heading || 0;
    this.postFX.resolve(this.camera, player.group.position, (this._heading ?? heading) - heading);
    this._heading = heading;
    this.postFX.render(this.camera, this.environment.sunDir, time);
  }

  // Master Game Loop
  animate() {
    requestAnimationFrame(this.animate);

    const rawDelta = this.clock.getDelta();
    this.quality.sample(rawDelta);
    this.step(Math.min(rawDelta, 0.08), this.clock.elapsedTime);
  }

  step(delta, elapsedTime) {
    if (this.gameState.state === STATES.MENU) {
      // Menu showcase orbit around selected Deshi vehicle
      this.menuTime += delta;
      this.cameraController.orbitMenu(this.menuTime);
      this.playerVehicle.update(0, 0, 0, false, false, delta);

      // Animate roadside cows, ducks, and environment in menu background
      this.roadManager.update(this.playerVehicle.group.position.z, elapsedTime);
    } else if (this.gameState.state === STATES.PLAYING) {
      // 1. Process Boost interaction (Triggered on Spacebar or Mobile Boost button)
      const isBoostingNow = this.gameState.isBoosting;
      if (isBoostingNow && !this.wasBoosting) {
        this.uiManager.showTanDeMama();
        this.soundManager.shoutTanDeMama();
      }
      this.wasBoosting = isBoostingNow;

      // Air brake sound when braking
      const isBraking = this.inputManager.keys.brake;
      if (isBraking && !this.wasBraking) {
        this.soundManager.playAirBrake();
      }
      this.wasBraking = isBraking;

      // 2. Update Game Physics & State
      this.gameState.update(delta, this.inputManager);

      // 3. Move Vehicle forward along -Z and handle smooth lane shifting
      const speedMs = (this.gameState.speedKmh * 1000) / 3600;
      this.playerVehicle.group.position.z -= speedMs * delta;
      this.playerVehicle.group.position.x = this.gameState.currentLaneX;

      this.playerVehicle.turn = this.turn;
      // Update vehicle animations (wheels, banking, lights, boost flames)
      this.playerVehicle.update(
        this.gameState.speedKmh,
        this.gameState.currentLaneX,
        this.gameState.targetLaneX,
        isBraking,
        this.gameState.isBoosting,
        delta
      );

      // Emit tire smoke on heavy braking (zero GC allocations)
      if (isBraking && this.gameState.speedKmh > 50) {
        this._leftRearPos.copy(this.playerVehicle.group.position);
        this._leftRearPos.x -= 0.85;
        this._leftRearPos.z += 1.6;
        this._rightRearPos.copy(this.playerVehicle.group.position);
        this._rightRearPos.x += 0.85;
        this._rightRearPos.z += 1.6;

        this.particleSystem.emitTireSmoke(this._leftRearPos);
        this.particleSystem.emitTireSmoke(this._rightRearPos);
      }

      // 4. Update Rural Bangladesh Road, Props, Animals & Infinite Chunks
      this.roadManager.update(this.playerVehicle.group.position.z, elapsedTime);

      // 6. Update Traffic Vehicles (including cow-loaded trucks) & Near-Miss Detection
      this.trafficManager.update(
        this.playerVehicle,
        this.gameState.speedKmh,
        this.gameState.distanceMeters,
        delta,
        (vehicle) => {
          // Near Miss / Close Call Callback!
          const result = this.gameState.addNearMiss();
          this.soundManager.playNearMiss(result.combo, Math.sign(vehicle.group.position.x - this.playerVehicle.group.position.x) * 0.7);
          this.uiManager.showNearMiss(result.bonus, result.combo);
        }
      );

      // 7. Check Vehicle Collision
      const hitCar = this.trafficManager.checkCollision(this.playerVehicle);
      if (hitCar) {
        this.onCrash(hitCar);
      }

      this.uiManager.showCorner(this.roadManager.nextCorner(this.playerVehicle.group.position.z));
      this.cameraController.turn = this.turn;

      // 8. Update Speed Lines & Camera
      this.speedLines.update(
        this.playerVehicle,
        this.gameState.speedKmh,
        this.gameState.isBoosting,
        delta
      );

      this.cameraController.update(
        this.playerVehicle,
        this.gameState.speedKmh,
        this.gameState.isBoosting,
        delta
      );

      // 9. Update Heavy Diesel Sound & Rural Ambience
      this.soundManager.night = this.environment.now.night;
      this.soundManager.update(
        this.gameState.speedKmh,
        isBraking,
        this.gameState.isBoosting,
        delta
      );

      // 10. Update UI HUD
      this.uiManager.updateHUD(this.gameState);
    } else if (this.gameState.state === STATES.GAMEOVER) {
      // Continue updating particles and slow camera settle
      this.cameraController.update(
        this.playerVehicle,
        0,
        false,
        delta
      );
      this.roadManager.update(this.playerVehicle.group.position.z, elapsedTime);
    }

    // Always update active particles
    this.particleSystem.update(delta);

    this.renderFrame(elapsedTime, delta);
  }
}

// Bootstrap game when DOM is loaded
window.addEventListener('DOMContentLoaded', async () => {
  // Bangla sign lettering is painted into textures, so the font has to be there first
  if (document.fonts?.load) await Promise.race([Promise.all(['700 40px "Hind Siliguri"', '900 40px Montserrat'].map((f) => document.fonts.load(f, 'বাংলা OG'))).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  const game = new BangladeshTruckGame();
  if (import.meta.env.DEV) window.__game = game;
});
