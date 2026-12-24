import * as THREE from 'three';
import { clamp, damp, smoothstep } from '../core/math';
import type { Settings, SkinId, VehicleId } from '../core/types';
import { LocationManager } from '../location/LocationManager';
import { RoadSystem } from '../road/RoadSystem';
import { EnvironmentSystem } from '../environment/EnvironmentSystem';
import { EffectsSystem } from '../fx/EffectsSystem';
import { Traffic, VehicleSystem } from '../vehicles/VehicleSystem';
import { CameraDirector } from './CameraDirector';
import { PostFX } from './PostFX';
import { qualityProfile, type QualityProfile } from './quality';
import { U } from './uniforms';
import { HomeScene } from '../events/HomeScene';
import { GOAL } from '../config/route';

export interface View {
  s: number; v: number; now: number;
  /** 0..1 — рывок вперёд / перемотка назад / закрывающий мир тоннель скорости */
  boost: number; rewind: number; warp: number; warpDir: 1 | -1;
  braking: boolean; lane: number; dayMinutes: number; snap?: boolean; idle: boolean;
}
const ROUGH = { asphalt: 0.024, dirt: 0.12, cobble: 0.07, glow: 0.004 } as const;
const REBASE = 1200;

/** Трёхмерная сцена целиком. Ничего не знает о подарках и правилах — только показывает состояние */
export class World {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(52, 1, 0.12, 9000);
  readonly loc = new LocationManager(); readonly road: RoadSystem; readonly env: EnvironmentSystem; readonly fx = new EffectsSystem(); readonly hero: VehicleSystem; readonly traffic: Traffic; readonly director: CameraDirector; readonly post: PostFX;
  /** Актёры случайных событий цепляются сюда */
  readonly stage = new THREE.Group();
  q: QualityProfile; private w = 1; private h = 1; private scale = 1; private slow = 0; private fast = 0; fps = 60; autoScale = true; private lastS = 0; private shifts: Array<(dx: number, dz: number) => void> = []; private lampA = new THREE.Vector3(); private lampB = new THREE.Vector3(); private sea = false; private seaT = 0; tunnel = false; lift = 0; weightless = 0; weightlessBoost = 0; private home: HomeScene | null = null;

  constructor(readonly canvas: HTMLCanvasElement, private settings: Settings, vehicle: VehicleId, skin: SkinId, s: number) {
    this.q = qualityProfile(settings.video);
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x000000);
    this.road = new RoadSystem(this.loc, this.q); this.road.ahead = this.q.ahead;
    this.env = new EnvironmentSystem(this.scene, r, this.loc, this.q); this.hero = new VehicleSystem(this.road, this.fx, vehicle, skin); this.traffic = new Traffic(this.road, this.q.traffic); this.director = new CameraDirector(this.camera);
    this.scene.add(this.road.root, this.env.group, this.hero.group, this.traffic.group, this.fx.group, this.stage);
    this.post = new PostFX(r, this.scene, this.camera, this.q);
    this.apply(settings); this.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight); this.jump(s, true);
  }

  apply(st: Settings) {
    const old = this.q, q = qualityProfile(st.video); this.settings = st; this.q = q; this.autoScale = st.video.autoScale; this.director.shake = st.video.shake; this.director.auto = st.video.cinematicCamera; this.fx.scale = clamp(st.video.particles, 0.15, 1.5); this.traffic.enabled = st.trafficEnabled;
    if (JSON.stringify(old) === JSON.stringify(q)) return;
    this.road.q = q; this.road.ahead = q.ahead; this.env.setQuality(q); this.post.setQuality(q); this.traffic.setCount(q.traffic); this.scale = 1; this.resize(this.w, this.h); this.road.rebuildAll(this.lastS);
  }
  resize(w: number, h: number) {
    this.w = Math.max(2, w); this.h = Math.max(2, h); const dpr = clamp(Math.min(devicePixelRatio || 1, this.q.dpr) * this.scale, 0.4, 2);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.w, this.h, false); this.post.setSize(this.w, this.h); this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix();
    { const h = this.settings.hud, k = h.scale; this.director.portraitBase = 0.985 - h.safeBottom / 100 - (h.showLegend ? 0.055 * k : 0) - (h.showFeed || h.showLeaders ? 0.175 * k : 0) - 0.085 * k; /* полоса для уведомлений */ }
    this.director.portraitBias = this.camera.aspect < 0.8 ? (0.2 - clamp(this.settings.hud.safeBottom / 100, 0, 0.4)) * 0.8 : 0;
  }
  onShift(f: (dx: number, dz: number) => void) { this.shifts.push(f); }

  /** Мгновенно оказаться на метре s. Вызывается под вспышкой портала, чтобы шва не было видно */
  jump(s: number, sync = false) { this.lastS = s; this.road.teleport(s, sync); this.traffic.clear(); this.hero.teleported(); this.director.reset(); }

  private rebase() {
    const p = this.hero.pos; if (Math.abs(p.x) + Math.abs(p.z) < REBASE) return; const dx = -Math.round(p.x), dz = -Math.round(p.z);
    this.road.shift(dx, dz); this.env.shift(dx, dz); this.fx.shift(dx, dz); this.director.shift(dx, dz); this.hero.shift(dx, dz); for (const f of this.shifts) f(dx, dz);
  }

  step(dt: number, o: View) {
    const { s, v } = o; this.lastS = s; const inWarp = o.warp > 0.5;
    this.road.update(s, v, inWarp ? 2 : 1);
    const m = this.loc.at(s).biome, space = this.loc.value(s, (b) => b.space ?? 0), f = this.road.path.featureAt(s); this.tunnel = !!f && f.type === 'tunnel' && !inWarp;
    this.seaT -= dt; if (this.seaT <= 0) { this.seaT = 0.4; this.sea = this.road.path.featuresBetween(s - 500, s + 1900).some((x) => x.type === 'bridge'); }
    this.hero.rough = f?.type === 'bridge' ? 0.02 : ROUGH[m.road.surface]; this.weightless = space; this.hero.lift = damp(this.hero.lift, inWarp ? 0.5 : this.lift, inWarp ? 4 : 2.4, dt);
    const dusty = inWarp ? 0 : m.road.surface === 'dirt' ? 1 : m.id === 'desert' || m.id === 'canyon' ? 0.35 : space > 0.5 ? 0.8 : 0; this.hero.dustColor = m.ground.shoulder;
    this.hero.update({ dt, s, v, night: this.lampLevel(), braking: o.braking || o.idle, boost: o.boost, lane: o.lane, weightless: Math.max(space, this.weightlessBoost), wet: this.tunnel || inWarp ? 0 : U.uWet.value * 0.8, dusty });
    this.rebase();
    this.traffic.update(dt, s, v, this.lampLevel(), inWarp || space > 0.5 || m.id === 'underwater' || s > 996_000);
    if (s > GOAL - 1600) (this.home ??= new HomeScene(this)).update(dt, s, U.uNight.value); else if (this.home) { this.home.dispose(); this.home = null; }
    const p = this.hero.pos, fr = this.hero.frame;
    this.director.update(dt, { car: p, heading: fr.heading, slope: fr.slope, speed: v, boost: Math.max(o.boost, o.warp), tight: this.tunnel, ground: (_, back, side) => (inWarp ? -99 : this.road.groundAt(Math.max(0, s - back), this.hero.laneOffset + side)) });
    let lamps: THREE.Vector3[] | null = null; const street = U.uLamps.value * U.uNight.value; if (!this.tunnel && !inWarp && street > 0.1) { const k = Math.round(s / 32) * 32, u = fr.half + 1.2; this.road.point(Math.max(0, k), u, this.lampA).y += 5.5; this.road.point(k + (s > k ? 32 : -32), u, this.lampB).y += 5.5; lamps = [this.lampA, this.lampB]; } if (this.tunnel) { const near = Math.floor(s / 5) * 5 + 2.5; this.road.point(near + 2.5, 0, this.lampA).y += 6; this.road.point(near + 12.5, 0, this.lampB).y += 6; lamps = [this.lampA, this.lampB]; }
    this.env.update({ dt, now: o.now, s, car: p, cam: this.camera, camVel: this.director.velocity, dayMinutes: o.idle ? 0 : o.dayMinutes, inTunnel: false, sea: this.sea, lampPos: lamps, lampPower: this.tunnel ? 1 : Math.min(1, street) * 0.8, heading: fr.heading, speed: v, snap: o.snap });
    this.road.root.visible = this.traffic.group.visible = this.stage.visible = o.warp < 0.98; this.fx.setWarp(o.warp, undefined, undefined, o.warpDir);
    this.fx.warp.position.set(p.x, p.y + 3.4, p.z); this.fx.warp.rotation.set(0, -fr.heading, 0);
    this.fx.speedLines = inWarp ? 0 : clamp(o.boost * 0.9 + o.rewind * 0.4, 0, 1); this.fx.update(dt, this.director.velocity);
    this.post.boost = o.boost * 0.9 + o.warp * 0.5; this.post.rewind = o.rewind;
  }
  /** Фары включаются в темноте, тоннеле, грозе и тумане */
  private lampLevel() { return this.tunnel ? 1 : Math.max(smoothstep(0.15, 0.6, U.uNight.value), smoothstep(0.0021, 0.0032, this.env.fog.density)); }

  render(dt: number) { this.renderer.info.reset(); this.post.render(dt, this.env.exposure); }

  /** Если компьютер не тянет, незаметно снижаем разрешение картинки, а не частоту кадров */
  measure(rawDt: number) {
    if (rawDt <= 0 || rawDt > 0.5) return; this.fps += (1 / rawDt - this.fps) * Math.min(1, rawDt * 1.2); if (!this.autoScale) return;
    if (this.fps < 48) { this.slow += rawDt; this.fast = 0; } else if (this.fps > 57) { this.fast += rawDt; this.slow = 0; } else this.slow = this.fast = 0;
    if (this.slow > 3 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.1); this.slow = 0; this.resize(this.w, this.h); } else if (this.fast > 40 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.05); this.fast = 0; this.resize(this.w, this.h); }
  }
  get renderScale() { return this.scale; }
  dispose() { this.post.dispose(); this.renderer.dispose(); }
}
