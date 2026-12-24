import * as THREE from 'three';
import { clamp01, damp, lerp, mod, smoothstep } from '../core/math';
import type { WeatherId } from '../core/types';
import type { Biome } from '../config/biomes';
import { lookOf, type LocationManager } from '../location/LocationManager';
import { shiftOriginUniform, U } from '../engine/uniforms';
import type { QualityProfile } from '../engine/quality';
import { Horizon, Sky } from './Sky';
import { Water } from './Water';
import { AirParticles } from './Particles';

const C = (h: string) => new THREE.Color(h);
const LAMPS: Partial<Record<Biome['id'], number>> = { megacity: 1.2, industrial: 0.9, home: 1, village: 0.9, future: 0.6 };
const NIGHT_Z = C('#0a1430'), NIGHT_H = C('#24375f'), NIGHT_F = C('#1a2845'), GOLD_H = C('#ff8a3c'), GOLD_F = C('#f09a5c'), GOLD_Z = C('#41639f'), DUSK_H = C('#c8506a'), SUN_DAY = C('#fff1da'), SUN_GOLD = C('#ff9448'), MOON = C('#9db9ee'), GREY = C('#8d989f'), GREY_D = C('#59636b'), GREY_FOG = C('#b9c3c6'), CITY_GLOW = C('#5c4148'), DUST = C('#d9a36a');

interface WeatherState { cover: number; rain: number; snow: number; sand: number; fog: number; wet: number; wind: number }
const WX: Record<WeatherId, WeatherState> = {
  clear: { cover: 0, rain: 0, snow: 0, sand: 0, fog: 0, wet: 0, wind: 0.8 },
  cloudy: { cover: 0.55, rain: 0, snow: 0, sand: 0, fog: 0.15, wet: 0, wind: 1.1 },
  rain: { cover: 0.82, rain: 0.65, snow: 0, sand: 0, fog: 0.45, wet: 0.85, wind: 1.5 },
  storm: { cover: 1, rain: 1, snow: 0, sand: 0, fog: 0.7, wet: 1, wind: 2.6 },
  snow: { cover: 0.72, rain: 0, snow: 1, sand: 0, fog: 0.75, wet: 0.1, wind: 1.2 },
  sandstorm: { cover: 0.35, rain: 0, snow: 0, sand: 1, fog: 7, wet: 0, wind: 2.8 },
  fog: { cover: 0.6, rain: 0, snow: 0, sand: 0, fog: 15, wet: 0.25, wind: 0.4 },
};
export const WEATHER_NAMES: Record<WeatherId, string> = { clear: 'Ясно', cloudy: 'Облачно', rain: 'Дождь', storm: 'Гроза', snow: 'Снегопад', sandstorm: 'Песчаная буря', fog: 'Туман' };

/** Свет, небо, погода и время суток. Всё меняется плавно: ни один параметр не прыгает */
export class EnvironmentSystem {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  readonly fill = new THREE.HemisphereLight(0xffffff, 0x888888, 0.5);
  readonly fog = new THREE.FogExp2(0xffffff, 0.001);
  readonly sky: Sky;
  readonly horizon = new Horizon();
  readonly water = new Water();
  readonly lamps = [new THREE.PointLight(0xffc988, 0, 26, 1.6), new THREE.PointLight(0xffc988, 0, 26, 1.6)];

  hour = 9.2;
  weather: WeatherId = 'clear';
  private wx: WeatherState = { ...WX.clear };
  private forced: { id: WeatherId; until: number } | null = null;
  private nextRoll = 0;
  private rain: AirParticles; private snow: AirParticles; private sand: AirParticles; private air: AirParticles; private glow: AirParticles;
  private airBiome = '';
  private pmrem: THREE.PMREMGenerator; private envScene = new THREE.Scene(); private envRT: THREE.WebGLRenderTarget | null = null; private envAge = 99; private envKey = new THREE.Vector3();
  private bolt: THREE.LineSegments; private boltLife = 0; private flash = 0; private nextBolt = 3;
  private tunnel = 0;
  aurora = 0; rainbow = 0; private auroraV = 0; private rainbowV = 0;
  night = 0; cover = 0; light = 1; exposure = 1; hasSea = false;
  onThunder: ((delay: number, near: number) => void) | null = null;

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer, private loc: LocationManager, private q: QualityProfile) {
    this.sky = new Sky(q.clouds);
    scene.fog = this.fog;
    this.sun.castShadow = true; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.14;
    this.applyShadow();
    this.group.add(this.sun, this.sun.target, this.fill, this.sky.mesh, this.horizon.group, this.water.mesh, ...this.lamps);
    this.rain = new AirParticles(q.weather, new THREE.Vector3(56, 34, 56)); this.rain.setup('rain', 0.028, '#cfe0f0');
    this.snow = new AirParticles(q.weather, new THREE.Vector3(60, 34, 60)); this.snow.setup('snow', 0.13, '#ffffff');
    this.sand = new AirParticles(Math.round(q.weather * 0.6), new THREE.Vector3(60, 26, 60)); this.sand.setup('sand', 0.05, '#f0c58c');
    this.air = new AirParticles(900, new THREE.Vector3(64, 26, 64)); this.glow = new AirParticles(420, new THREE.Vector3(70, 20, 70), true); this.glow.setup('glow', 0.16, '#ffe28a');
    for (const p of this.parts) this.group.add(p.mesh);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    const probe = this.sky.mesh.clone(); this.envScene.add(probe);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180 * 3), 3));
    this.bolt = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: new THREE.Color(6, 7.5, 10), fog: false, transparent: true })); this.bolt.visible = false; this.bolt.frustumCulled = false; this.group.add(this.bolt);
  }
  private get parts() { return [this.rain, this.snow, this.sand, this.air, this.glow]; }

  setQuality(q: QualityProfile) { this.q = q; this.sky.setOctaves(q.clouds); this.applyShadow(); }
  private applyShadow() {
    const s = this.sun.shadow; if (s.mapSize.x !== this.q.shadow) { s.map?.dispose(); s.map = null; s.mapSize.set(this.q.shadow, this.q.shadow); }
    const r = this.q.shadowRange, c = s.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 520; c.updateProjectionMatrix();
  }

  /** Погода по желанию зрителей или стримера, на seconds секунд */
  force(id: WeatherId, seconds: number, now: number) { this.forced = { id, until: now + seconds }; this.weather = id; }
  release() { this.forced = null; }

  private rollWeather(b: Biome) {
    const e = Object.entries(b.weather) as Array<[WeatherId, number]>, sum = e.reduce((a, x) => a + x[1], 0); let r = Math.random() * sum;
    for (const [id, w] of e) { r -= w; if (r <= 0) return id; } return 'clear';
  }

  strike(car: THREE.Vector3, close = false) {
    const a = (Math.random() - 0.5) * 1.5, d = close ? 90 + Math.random() * 60 : 260 + Math.random() * 700, x0 = car.x + Math.sin(a) * d, z0 = car.z - Math.cos(a) * d;
    const p = this.bolt.geometry.attributes.position.array as Float32Array; let x = x0 + (Math.random() - 0.5) * 60, y = 330, z = z0, o = 0;
    const seg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => { if (o < p.length - 6) { p[o++] = ax; p[o++] = ay; p[o++] = az; p[o++] = bx; p[o++] = by; p[o++] = bz; } };
    while (y > 5) { const nx = x + (x0 - x) * 0.12 + (Math.random() - 0.5) * 26, ny = y - 12 - Math.random() * 16, nz = z + (Math.random() - 0.5) * 12; for (let k = 0; k < 2; k++) seg(x + k * 0.7, y, z, nx + k * 0.7, ny, nz); if (Math.random() < 0.3) { let bx = nx, by = ny, bz = nz; const dir = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 4; i++) { const cx = bx + dir * (8 + Math.random() * 14), cy = by - 8 - Math.random() * 12; seg(bx, by, bz, cx, cy, bz); bx = cx; by = cy; } } x = nx; y = ny; z = nz; }
    p.fill(0, o); this.bolt.geometry.attributes.position.needsUpdate = true; this.boltLife = 0.32; this.flash = close ? 1.5 : 0.9;
    this.onThunder?.(d / 340, close ? 1 : 0.5);
  }

  shift(dx: number, dz: number) { shiftOriginUniform(-dx, -dz); for (const p of this.parts) p.originShift(dx, dz); }

  update(o: { dt: number; now: number; s: number; car: THREE.Vector3; cam: THREE.Camera; camVel: THREE.Vector3; dayMinutes: number; inTunnel: boolean; sea: boolean; lampPos: THREE.Vector3[] | null; lampPower: number; heading: number; speed: number; snap?: boolean }) {
    const { dt, now, s } = o, m = this.loc.mix(s), A = m.a, B = m.b, t = m.t, la = lookOf(A.id), lb = lookOf(B.id), main = t < 0.5 ? A : B, k = o.snap ? 1 : 1 - Math.exp(-dt * 0.5);
    const mix = (f: (b: Biome) => number) => lerp(f(A), f(B), t);

    // ——— время суток
    if (o.dayMinutes > 0) this.hour = mod(this.hour + (dt * 24) / (o.dayMinutes * 60), 24);
    if (main.hour !== undefined) { const diff = mod(main.hour - this.hour + 12, 24) - 12; this.hour = o.snap ? main.hour : mod(this.hour + diff * (1 - Math.exp(-dt * 0.12)), 24); }
    const elev = Math.sin(((this.hour - 6) / 12) * Math.PI), day = smoothstep(-0.06, 0.28, elev), night = 1 - smoothstep(-0.16, 0.08, elev), gold = Math.exp(-Math.pow((elev - 0.08) / 0.17, 2));

    // ——— погода
    if (this.forced && now > this.forced.until) { this.forced = null; this.nextRoll = 0; }
    if (!this.forced && now > this.nextRoll) { this.weather = this.rollWeather(main); this.nextRoll = now + 110 + Math.random() * 170; }
    const deep = mix((b) => (b.id === 'underwater' ? 1 : 0)), space = mix((b) => b.space ?? 0), quiet = main.secret || main.id === 'home';
    const w = WX[quiet ? 'clear' : this.weather], kw = o.snap ? 1 : 1 - Math.exp(-dt * 0.32);
    for (const key of Object.keys(w) as Array<keyof WeatherState>) this.wx[key] += (w[key] - this.wx[key]) * kw;
    const wx = this.wx, baseCover = mix((b) => b.sky.clouds) * 0.62, cover = Math.max(baseCover, wx.cover) * (1 - space) * (1 - deep);
    this.cover = cover; this.night = night * (1 - deep) + 0; const stormy = smoothstep(0.55, 1, cover);

    // ——— палитра неба
    const sky = this.sky.u, zen = sky.uZenith.value, hor = sky.uHorizon.value, fog = sky.uFogC.value;
    const nz = C1.copy(NIGHT_Z), cityN = mix((b) => b.horizon.city);
    zen.copy(la.zenith).lerp(lb.zenith, t); hor.copy(la.horizon).lerp(lb.horizon, t); fog.copy(la.fog).lerp(lb.fog, t);
    const keep = Math.max(space, deep);
    zen.lerp(GOLD_Z, gold * 0.42 * (1 - keep)).lerp(nz, (1 - day) * (1 - keep));
    const dusk = Math.exp(-Math.pow((elev + 0.1) / 0.13, 2)); hor.lerp(GOLD_H, gold * 0.78 * (1 - keep)).lerp(DUSK_H, dusk * 0.6 * (1 - keep)).lerp(C2.copy(NIGHT_H).lerp(CITY_GLOW, cityN * 0.55), (1 - smoothstep(-0.34, -0.04, elev)) * (1 - keep));
    fog.lerp(GOLD_F, gold * 0.55 * (1 - keep)).lerp(C2.copy(NIGHT_F).lerp(CITY_GLOW, cityN * 0.3), (1 - smoothstep(-0.26, 0.12, elev)) * (1 - keep));
    const grey = C2.copy(GREY).lerp(GREY_D, stormy).multiplyScalar(lerp(0.16, 1, day));
    zen.lerp(grey, cover * 0.55 * (1 - keep)); hor.lerp(grey, stormy * 0.6 * (1 - keep)); fog.lerp(grey, stormy * 0.6 * (1 - keep));
    fog.lerp(C2.copy(DUST).multiplyScalar(lerp(0.2, 1, day)), wx.sand * 0.75); hor.lerp(fog, wx.sand * 0.7);
    const thick = smoothstep(1.2, 9, wx.fog) * (1 - keep); if (thick > 0) { if (wx.sand < 0.1) fog.lerp(C2.copy(GREY_FOG).multiplyScalar(lerp(0.09, 1, day)), thick * 0.7); hor.lerp(fog, thick); zen.lerp(fog, thick * 0.82); }

    // ——— солнце и луна
    const useMoon = elev < -0.02, az = lerp(-1.32, 0.95, smoothstep(6.6, 10.2, this.hour) * (1 - smoothstep(14.6, 17.6, this.hour)));
    const el = useMoon ? 0.62 : Math.max(0.055, elev * 1.02), dir = U.uSunDir.value;
    if (useMoon) dir.set(0.3, el, -0.62).normalize(); else { const c = Math.sqrt(Math.max(0, 1 - Math.min(0.97, el) ** 2)); dir.set(Math.sin(az) * c, Math.min(0.97, el), -Math.cos(az) * c).normalize(); }
    sky.uMoonDir.value.copy(space > 0.5 ? E1.set(-0.88, 0.3, -0.36) : E1.set(-0.9, 0.34, -0.3)).normalize();
    const edge = smoothstep(0, 0.07, Math.abs(elev + 0.02)), sunC = this.sun.color;
    if (useMoon) sunC.copy(MOON); else sunC.copy(SUN_DAY).lerp(SUN_GOLD, gold * 0.95);
    let power = (useMoon ? 1.9 : lerp(2.2, 3.9, smoothstep(0.02, 0.4, elev))) * edge * (1 - 0.86 * Math.max(stormy, wx.sand * 0.6)); power = lerp(power, 3.6, space); if (space > 0.5) { sunC.set('#ffffff'); dir.set(0.5, 0.5, -0.42).normalize(); } // на Луне солнце со стороны зрителя: иначе машина — чёрный силуэт
    if (deep > 0.5) { sunC.set('#bff4ff'); dir.set(0.15, 0.95, -0.2).normalize(); power = lerp(power, 1.5, deep); }
    this.sun.intensity = power;
    U.uSunColor.value.copy(sunC).multiplyScalar(clamp01(power / 3.2));
    sky.uDisc.value.copy(sunC).multiplyScalar(useMoon ? 0 : 1 - deep); this.sun.castShadow = power > 0.12;
    U.uFogSun.value.copy(fog).lerp(C1.copy(sunC), useMoon ? 0.05 : (0.2 + gold * 0.45) * (1 - stormy) * (1 - keep));
    U.uNight.value = Math.max(night, stormy * 0.35, this.tunnel * 0.4, deep * 0.6, space * 0.8);

    // ——— туман и дальний план
    const haze = mix((b) => b.sky.haze) * 0.86 + wx.fog * (1 - keep), dens = 0.00098 * haze * (1 + night * 0.1);
    this.fog.color.copy(fog); this.fog.density = o.snap ? dens : damp(this.fog.density, dens, 1.4, dt);
    const h = this.horizon.u; h.uFogC.value.copy(fog); h.uFar.value.copy(la.far).lerp(lb.far, t).lerp(fog, thick); h.uHeight.value = mix((b) => b.horizon.height); h.uShape.value = mix((b) => b.horizon.shape); h.uCity.value = smoothstep(0.35, 0.65, cityN); h.uSnowCap.value = mix((b) => b.horizon.snow); h.uSea.value = mix((b) => (b.id === 'coast' ? 1 : 0)); h.uLight.value = lerp(0.16, 1, day) * (1 - stormy * 0.35); h.uScroll.value = s / 9000 + 3;
    this.horizon.group.visible = wx.fog < 5 || keep > 0.5;

    // ——— молнии
    if (wx.rain > 0.85 && this.weather === 'storm' && !quiet) { this.nextBolt -= dt; if (this.nextBolt <= 0) { this.nextBolt = 2.2 + Math.random() * 6; this.strike(o.car, Math.random() < 0.18); } }
    this.boltLife -= dt; this.bolt.visible = this.boltLife > 0 && Math.sin(this.boltLife * 70) > -0.4; this.flash = Math.max(0, this.flash - dt * 4.2);
    sky.uFlash.value = this.flash;

    // ——— окружающий свет
    this.tunnel = damp(this.tunnel, o.inTunnel ? 1 : 0, 5, dt);
    const amb = lerp(0.72, 1, day) * (1 - stormy * 0.2) * lerp(1, 0.16, this.tunnel);
    this.fill.color.copy(zen).lerp(hor, 0.5); this.fill.groundColor.copy(la.a).lerp(lb.a, t).multiplyScalar(0.55 * lerp(0.2, 1, day)); this.fill.intensity = (0.45 + night * 1.5 + this.flash * 5) * amb + space * 0.3 + deep * 0.9;
    this.scene.environmentIntensity = lerp(lerp(2.4, 0.85, day), 0.6, space) * amb * (1 + deep * 0.5);
    this.light = (0.22 + 0.78 * day) * (1 - stormy * 0.3); this.exposure = 0.96 + night * 0.44 * (1 - space) + this.tunnel * 0.25;

    // лампы тоннеля проплывают над машиной
    this.lamps.forEach((l, i) => { const p = o.lampPos?.[i]; if (p) l.position.copy(p); l.intensity = p ? 90 * o.lampPower : 0; });

    // ——— глобальные параметры материалов
    U.uTime.value = (U.uTime.value + dt) % 10000; U.uWind.value = lerp(mix(() => 1), wx.wind, 0.8) * (space > 0.5 ? 0 : 1) * (deep > 0.5 ? 1.4 : 1);
    U.uWet.value = damp(U.uWet.value, wx.wet * (1 - keep), wx.wet > U.uWet.value ? 0.25 : 0.06, dt); U.uSnow.value = damp(U.uSnow.value, wx.snow * 0.75, 0.05, dt); U.uCaustics.value = deep;
    U.uLamps.value = mix((b) => LAMPS[b.id] ?? 0); U.uLampC.value.set(main.id === 'future' ? '#8fe8ff' : '#ffb566');
    sky.uNight.value = this.night; sky.uCover.value = cover; sky.uSpace.value = space; sky.uDeep.value = deep; sky.uGlow.value = cityN * night;
    this.auroraV = damp(this.auroraV, this.aurora, 0.7, dt); this.rainbowV = damp(this.rainbowV, this.rainbow, 0.6, dt); sky.uAurora.value = this.auroraV * Math.max(0.35, night); sky.uRainbow.value = this.rainbowV;
    void k;

    // ——— вода
    this.hasSea = mix((b) => (b.id === 'coast' ? 1 : 0)) > 0.02; this.water.mesh.visible = (this.hasSea || o.sea) && deep < 0.5 && space < 0.5; this.water.mesh.position.set(o.car.x, 0, o.car.z);

    // ——— частицы
    const cover3 = 1 - this.tunnel, gust = wx.wind * 2.2;
    this.rain.target = wx.rain * cover3; this.snow.target = wx.snow * cover3; this.sand.target = wx.sand * cover3;
    const lit = this.light + 0.12;
    this.rain.update(dt, V1.set(-gust * 1.2, -30, 3), o.camVel, lit * 0.9 + this.flash * 2); this.snow.update(dt, V1.set(-gust * 0.7, -3.4, 1), o.camVel, lit); this.sand.update(dt, V1.set(-20, -0.6, 7), o.camVel, lit);
    if (this.airBiome !== main.id) {
      this.airBiome = main.id; const col = lookOf(main.id).ambient;
      const cfg = { none: null, leaves: ['leaf', 0.3], pollen: ['mote', 0.07], dust: ['mote', 0.1], flakes: ['snow', 0.1], embers: ['mote', 0.07], fireflies: null, petals: ['leaf', 0.17], bubbles: ['bubble', 0.24], spores: ['mote', 0.1] } as const;
      const c = cfg[main.ambient]; this.air.target = 0; this.air.amount = 0; if (c) { this.air.setup(c[0], c[1], col); this.air.target = main.ambient === 'pollen' || main.ambient === 'dust' ? 0.5 : 0.8; }
      this.glow.setup('glow', main.ambient === 'embers' ? 0.12 : 0.17, main.ambient === 'embers' ? '#ff9040' : col);
    }
    const fall = main.ambient === 'bubbles' ? 2.2 : main.ambient === 'leaves' ? -1.6 : main.ambient === 'petals' ? -0.9 : main.ambient === 'flakes' ? -1.6 : 0.12;
    this.air.update(dt, V1.set(-gust * 0.5, fall, 0.6), o.camVel, lit);
    this.glow.target = (main.ambient === 'fireflies' ? smoothstep(0.25, 0.9, U.uNight.value) : main.ambient === 'embers' ? 0.5 : ['pollen', 'spores'].includes(main.ambient) ? night * 0.6 : 0) * cover3 * (1 - wx.rain);
    this.glow.update(dt, V1.set(-0.4, main.ambient === 'embers' ? 1.6 : 0.15, 0.2), o.camVel, 1.5);

    // ——— тень следует за машиной с шагом в один тексель, чтобы края не «кипели»
    const R = this.q.shadowRange, texel = (R * 2) / this.q.shadow, cx = o.car.x - Math.cos(o.heading) * R * 0.5, cz = o.car.z - Math.sin(o.heading) * R * 0.5;
    MX.lookAt(ZERO, E1.copy(dir).negate(), UP); INV.copy(MX).invert(); V1.set(cx, o.car.y, cz).applyMatrix4(INV); V1.x = Math.round(V1.x / texel) * texel; V1.y = Math.round(V1.y / texel) * texel; V1.applyMatrix4(MX);
    this.sun.target.position.copy(V1); this.sun.position.copy(V1).addScaledVector(dir, 260);

    this.refreshEnv(dt, !!o.snap, zen, fog);
  }

  /** Отражения на кузове и воде берутся из настоящего неба. Обновляем редко — это дорого */
  private refreshEnv(dt: number, snap: boolean, zen: THREE.Color, fog: THREE.Color) {
    this.envAge += dt; const diff = Math.abs(this.envKey.x - zen.g) + Math.abs(this.envKey.y - fog.r) + Math.abs(this.envKey.z - this.sky.u.uDisc.value.g * U.uSunDir.value.y);
    if (!snap && !(this.envAge > 4 && diff > 0.03) && this.envAge < 60) return;
    this.envAge = 0; this.envKey.set(zen.g, fog.r, this.sky.u.uDisc.value.g * U.uSunDir.value.y);
    const f = this.sky.u.uFlash.value; this.sky.u.uFlash.value = 0;
    const next = this.pmrem.fromScene(this.envScene, 0, 0.1, 5000, { size: this.q.reflect });
    this.sky.u.uFlash.value = f; this.scene.environment = next.texture; this.envRT?.dispose(); this.envRT = next;
  }
}
const C1 = new THREE.Color(), C2 = new THREE.Color(), V1 = new THREE.Vector3(), E1 = new THREE.Vector3(), MX = new THREE.Matrix4(), INV = new THREE.Matrix4(), ZERO = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
