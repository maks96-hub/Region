import * as THREE from 'three';
import { clamp, damp, easeInOut, lerp, noise2 } from '../core/math';

export type Shot = 'side' | 'low' | 'wide' | 'front' | 'rear' | 'wheel' | 'warp' | 'event' | 'sky' | 'finish' | 'act' | 'stage';
/** yaw — облёт вокруг машины (0 — сзади, π/2 — ровно сбоку), dist, высота, сдвиг взгляда вперёд, высота взгляда, угол обзора */
interface Rig { yaw: number; dist: number; h: number; ahead: number; look: number; fov: number }
// Зритель всегда смотрит на машину сбоку: она едет слева направо. Меняются только высота, дальность и лёгкий доворот
const RIGS: Record<Shot, Rig> = {
  side: { yaw: 1.5, dist: 11.6, h: 2.5, ahead: 1.5, look: 1.75, fov: 38 },
  low: { yaw: 1.44, dist: 8.6, h: 1.05, ahead: 0.9, look: 1.45, fov: 42 },
  wide: { yaw: 1.5, dist: 20, h: 6, ahead: 2.6, look: 3.1, fov: 42 },
  front: { yaw: 1.98, dist: 10, h: 1.9, ahead: 0.2, look: 1.4, fov: 40 },
  rear: { yaw: 1.05, dist: 10.6, h: 2.5, ahead: 2.8, look: 1.5, fov: 42 },
  wheel: { yaw: 1.3, dist: 5.6, h: 0.95, ahead: 0.9, look: 0.95, fov: 46 },
  warp: { yaw: 1.22, dist: 9.2, h: 1.9, ahead: 1.8, look: 1.3, fov: 50 },
  event: { yaw: 1.46, dist: 16, h: 3.6, ahead: 5.2, look: 1.9, fov: 42 },
  sky: { yaw: 1.5, dist: 19, h: 2.2, ahead: 1, look: 6.4, fov: 50 },
  act: { yaw: 1.5, dist: 14.8, h: 2.5, ahead: 0, look: 2.6, fov: 42 },
  stage: { yaw: 1.5, dist: 19.5, h: 3.6, ahead: 0, look: 4.3, fov: 44 },
  finish: { yaw: 1.36, dist: 15, h: 3.4, ahead: 1.5, look: 2.9, fov: 46 },
};
const EXTRA: Shot[] = ['wide', 'low', 'front', 'rear', 'wide', 'wheel', 'low'];

/** Оператор: сам меняет ракурсы, плавно перелетая между ними, и реагирует на скорость и удары */
export class CameraDirector {
  shot: Shot = 'side'; private prev: Rig = { ...RIGS.side }; private t = 1; private hold = 30; private cur: Rig = { ...RIGS.side };
  private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private ready = false; private yawLag = 0; private trauma = 0; private time = 0; private locked: { shot: Shot; until: number } | null = null; private boostV = 0; private span = 2.6; private acting = false;
  readonly velocity = new THREE.Vector3(); auto = true; shake = true; portraitBias = 0;
  /** Вертикальный кадр: ниже этой доли экрана колёса опускаться не должны — там панели */
  portraitBase = 1; private lift = 0;

  constructor(readonly cam: THREE.PerspectiveCamera) {}
  cut(shot: Shot, hold = 8, span = 2.6) { if (this.shot === shot && (this.t >= 1 || this.acting)) { this.hold = Math.max(this.hold, hold); return; } this.prev = { ...this.cur }; this.shot = shot; this.t = 0; this.hold = hold; this.span = span; }
  /** Удержать ракурс на время события */
  lock(shot: Shot, seconds: number) { this.acting = false; this.cut(shot, seconds); this.locked = { shot, until: this.time + seconds }; }
  /** Отъехать, чтобы сцена подарка поместилась в кадр. Прыжок, финиш и события важнее — их ракурс не трогаем */
  act(shot: 'act' | 'stage', seconds: number) { if (this.locked && !this.acting) return; if (this.acting && this.shot === 'stage') shot = 'stage'; this.cut(shot, seconds, 0.8); this.acting = true; this.locked = { shot, until: Math.max(this.locked?.until ?? 0, this.time + seconds) }; }
  unlock() { this.locked = null; this.acting = false; }
  hit(v: number) { this.trauma = clamp(this.trauma + v, 0, 1); }
  reset() { this.ready = false; }
  shift(dx: number, dz: number) { for (const v of [this.pos, this.look, this.cam.position]) { v.x += dx; v.z += dz; } this.cam.updateMatrixWorld(); }

  update(dt: number, o: { car: THREE.Vector3; heading: number; slope: number; speed: number; boost: number; tight: boolean; ground: (x: number, back: number, side: number) => number }) {
    this.time += dt; if (this.locked && this.time > this.locked.until) { this.locked = null; this.acting = false; this.hold = 0; }
    if (!this.locked) { this.hold -= dt; if (this.hold <= 0) { if (this.shot !== 'side') this.cut('side', 26 + Math.random() * 20); else if (this.auto) { const list = o.tight ? (['low', 'side'] as Shot[]) : EXTRA; this.cut(list[Math.floor(Math.random() * list.length)], 7 + Math.random() * 5); } else this.hold = 5; } }
    if (o.tight && this.shot === 'wide' && !this.locked) this.cut('side', 14);
    this.t = Math.min(1, this.t + dt / this.span); const k = easeInOut(this.t), R = RIGS[this.shot], c = this.cur; for (const key of ['yaw', 'dist', 'h', 'ahead', 'look', 'fov'] as const) c[key] = lerp(this.prev[key], R[key], k);
    const asp = this.cam.aspect, tall = asp < 0.8, dist = c.dist * (tall ? 1.42 : 1) * (1 - 0.08 * o.boost), h = c.h * (tall ? 1.12 : 1);
    this.yawLag = damp(this.yawLag, -o.heading, 3.2, dt); if (!this.ready) this.yawLag = -o.heading;
    const sway = Math.sin(this.time * 0.17) * 0.05, a = this.yawLag + c.yaw + sway, back = Math.cos(c.yaw + sway) * dist, side = Math.sin(c.yaw + sway) * dist;
    const want = V1.set(o.car.x + Math.sin(a) * dist, o.car.y + h + Math.sin(this.time * 0.31) * 0.1, o.car.z + Math.cos(a) * dist);
    want.y = Math.max(want.y, o.ground(0, back, side) + 0.7); if (o.tight) want.y = Math.min(want.y, o.car.y + 3.4);
    const fx = Math.sin(o.heading), fz = -Math.cos(o.heading), lead = c.ahead * (o.speed < -4 ? -0.6 : 1) * (tall ? 0.45 : 1), target = V2.set(o.car.x + fx * lead, o.car.y + c.look + o.slope * lead * 0.8, o.car.z + fz * lead);
    if (!this.ready) { this.pos.copy(want); this.look.copy(target); this.ready = true; }
    // камера едет вместе с машиной, а отстаёт только относительная часть — поэтому на любой скорости нет дрожи
    const px = this.cam.position.x, py = this.cam.position.y, pz = this.cam.position.z;
    this.pos.x = want.x; this.pos.z = want.z; this.pos.y = damp(this.pos.y, want.y, 7, dt); this.look.x = target.x; this.look.z = target.z; this.look.y = damp(this.look.y, target.y, 6, dt);
    this.trauma = Math.max(0, this.trauma - dt * 0.9); const s = this.shake ? this.trauma * this.trauma + Math.min(0.1, Math.abs(o.speed) / 1400) + o.boost * 0.035 : 0, tt = this.time * 16;
    this.cam.position.set(this.pos.x + (noise2(tt, 1) - 0.5) * s * 0.9, this.pos.y + (noise2(tt, 7) - 0.5) * s * 0.7, this.pos.z + (noise2(tt, 13) - 0.5) * s * 0.9);
    this.boostV = damp(this.boostV, o.boost, 3.5, dt); const fov = c.fov + this.boostV * 9 + clamp(Math.abs(o.speed) / 60, 0, 1) * 3;
    this.cam.fov = tall ? clamp(fov * 1.22, 34, 90) : fov; const lk = V3.copy(this.look); if (tall) lk.y += dist * (this.portraitBias - 0.1); this.cam.lookAt(lk); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    if (tall) { const half = Math.tan((this.cam.fov * Math.PI) / 360), y = V3.set(o.car.x, o.car.y - 0.1, o.car.z).project(this.cam).y, need = Math.atan((1 - 2 * this.portraitBase) * half) - Math.atan(y * half); this.lift = damp(this.lift, clamp(need, 0, 0.4), 4, dt); this.cam.rotateX(-this.lift); }
    this.cam.rotateZ((noise2(tt * 0.7, 21) - 0.5) * s * 0.06); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    if (dt > 0) this.velocity.set((this.cam.position.x - px) / dt, (this.cam.position.y - py) / dt, (this.cam.position.z - pz) / dt); if (this.velocity.lengthSq() > 160000) this.velocity.setLength(400);
  }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
