import * as THREE from 'three';
import { U } from '../engine/uniforms';

const HEAD = /* glsl */ `
  uniform sampler2D uNoise; uniform float uTime; uniform vec3 uZenith, uHorizon, uFogC, uSunDir, uSunColor, uFogSun, uDisc, uMoonDir;
  uniform float uNight, uCover, uSpace, uAurora, uRainbow, uFlash, uGlow, uDeep; varying vec3 vDir;`;

/** Купол неба: градиент, солнце, луна, звёзды, облака, сияние и радуга — всё в одном шейдере */
export class Sky {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.ShaderMaterial;
  readonly u = {
    ...U,
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uDisc: { value: new THREE.Color() },
    uMoonDir: { value: new THREE.Vector3(-0.3, 0.5, -0.8).normalize() }, uCover: { value: 0.4 }, uSpace: { value: 0 }, uAurora: { value: 0 }, uRainbow: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: 0 }, uDeep: { value: 0 },
  };

  constructor(octaves: number) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, defines: { OCT: octaves },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 3000.0, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * 0.99999; }',
      fragmentShader: HEAD + /* glsl */ `
        float cl(vec2 p){ float v = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < OCT; i++){ v += texture2D(uNoise, p).r * a; n += a; p = p * 2.13 + vec2(0.37, 0.11) + uTime * 0.0004; a *= 0.52; } return v / n; }
        float h3(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
        void main(){
          vec3 d = normalize(vDir); float h = max(d.y, 0.0);
          vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.62, h), 0.7));
          float sd = max(dot(d, uSunDir), 0.0), dayV = 1.0 - uNight;
          col += uDisc * (pow(sd, 5.0) * 0.16 + pow(sd, 40.0) * 0.3) * (1.0 - uCover * 0.75) * dayV;
          // звёзды и млечный путь
          float st = max(uNight * (1.0 - uCover), uSpace);
          if (st > 0.01 && d.y > -0.02) {
            vec3 q = d * 210.0, id = floor(q); float r = h3(id); vec3 f = fract(q) - 0.5;
            float s = step(0.9935, r) * smoothstep(0.42, 0.0, length(f)) * (0.5 + 0.5 * sin(uTime * (1.0 + r * 3.0) + r * 90.0));
            float mw = pow(texture2D(uNoise, d.xz * 0.35 + d.y * 0.2).r, 2.0) * smoothstep(0.55, 0.0, abs(d.z * 0.7 + d.y * 0.5 - 0.35));
            col += (vec3(0.85, 0.92, 1.0) * s * 1.7 + vec3(0.16, 0.19, 0.3) * mw * 0.5) * st * smoothstep(0.0, 0.2, d.y + uSpace);
          }
          // луна (или Земля, если мы сами на Луне)
          float md = dot(d, uMoonDir), msz = mix(0.9993, 0.9935, uSpace);
          if (md > msz - 0.02) {
            float edge = smoothstep(msz, msz + 0.00025, md); vec3 up = vec3(0.0, 1.0, 0.0), rx = normalize(cross(up, uMoonDir)), ry = cross(uMoonDir, rx);
            vec2 mp = vec2(dot(d, rx), dot(d, ry)) / sqrt(1.0 - msz * msz); float n = texture2D(uNoise, mp * 0.16 + 0.3).r;
            vec3 moon = vec3(0.92, 0.94, 1.0) * (0.55 + 0.6 * n) * 1.7;
            vec3 earth = mix(vec3(0.05, 0.22, 0.62), vec3(0.2, 0.42, 0.16), smoothstep(0.5, 0.56, n)); earth = mix(earth, vec3(0.95), smoothstep(0.5, 0.75, texture2D(uNoise, mp * 0.3 + uTime * 0.001).g)) * (0.25 + 1.4 * smoothstep(-0.7, 0.8, mp.x + mp.y * 0.4));
            col = mix(col, mix(moon, earth, uSpace), edge * max(uNight * (1.0 - uCover * 0.8), uSpace));
            col += vec3(0.35, 0.45, 0.7) * smoothstep(msz - 0.02, msz, md) * 0.12 * max(uNight, uSpace);
          }
          // облака
          if (d.y > 0.0 && uSpace < 0.5) {
            vec2 p = d.xz / (d.y + 0.16) * 0.085 + uTime * vec2(0.00055, 0.0003) + uTravel_();
            float c = cl(p), th = mix(0.655, 0.34, sqrt(uCover)); float a = smoothstep(th, th + 0.13, c);
            float lit = clamp(0.62 + (c - cl(p + uSunDir.xz * 0.016)) * 5.0, 0.0, 1.35);
            vec3 cc = mix(mix(uFogC, uHorizon, 0.5) * 0.72, mix(vec3(1.0), uSunColor, 0.5) * (0.35 + 0.75 * dayV) + uHorizon * 0.18, lit) ;
            cc = mix(cc, uHorizon * 0.22 + vec3(0.012, 0.016, 0.028), uNight * 0.9); cc = mix(cc, uFogC * (0.62 + 0.3 * lit), smoothstep(0.6, 1.0, uCover) * 0.85);
            cc += uDisc * pow(sd, 12.0) * 0.5 * dayV * (1.0 - a * 0.6) + uFlash * vec3(0.7, 0.8, 1.0) * a;
            col = mix(col, cc, a * smoothstep(0.015, 0.2, d.y) * 0.94);
            sd *= 1.0 - a * 0.9;
          }
          col += uDisc * smoothstep(0.99925, 0.9997, sd) * 10.0 * dayV * (1.0 - uCover * 0.95);
          if (uAurora > 0.01) {
            vec2 ap = vec2(d.z / (d.y + 0.35), 0.0); float w = texture2D(uNoise, vec2(ap.x * 0.16 + uTime * 0.004, uTime * 0.003)).r - 0.5;
            for (int i = 0; i < 3; i++) { float b = abs(d.y - 0.3 - float(i) * 0.13 - w * 0.42 - 0.06 * sin(ap.x * 3.0 + uTime * 0.3 + float(i) * 2.0)); float ray = 0.55 + 0.45 * texture2D(uNoise, vec2(ap.x * 1.7 + float(i) * 0.3, uTime * 0.01)).g;
              col += mix(vec3(0.1, 1.0, 0.55), vec3(0.75, 0.25, 0.85), float(i) * 0.4) * exp(-b * 11.0) * ray * uAurora * 0.55 * step(-0.2, -d.x + 0.4); }
          }
          if (uRainbow > 0.01) { float a = acos(clamp(dot(d, normalize(vec3(-1.0, -0.2, -0.16))), -1.0, 1.0)), t = (a - 0.4) / 0.058;
            if (t > 0.0 && t < 1.0) { vec3 rb = clamp(abs(fract(vec3(0.0, 0.667, 0.333) + (1.0 - t) * 0.8) * 6.0 - 3.0) - 1.0, 0.0, 1.0); col = mix(col, rb * 1.1, sin(t * 3.1416) * 0.6 * uRainbow * smoothstep(0.0, 0.08, d.y)); } }
          col += uFlash * vec3(0.32, 0.38, 0.55) + uGlow * vec3(0.42, 0.22, 0.1) * exp(-h * 7.0);
          col = mix(uFogC, col, smoothstep(-0.03, mix(0.1, 0.34, uCover), d.y));
          if (uDeep > 0.01) { float ray = texture2D(uNoise, d.xz / (d.y + 0.3) * 0.12 + uTime * 0.004).g; vec3 dp = mix(uFogC, uZenith * 1.25, smoothstep(0.0, 0.9, d.y)) + vec3(0.5, 0.9, 1.0) * smoothstep(0.5, 0.75, ray) * smoothstep(0.25, 1.0, d.y) * 0.5; col = mix(col, dp, uDeep); }
          gl_FragColor = vec4(col, 1.0);
        }`.replace('uTravel_()', 'vec2(0.0)'),
    });
    this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  setOctaves(n: number) { if (this.mat.defines.OCT !== n) { this.mat.defines.OCT = n; this.mat.needsUpdate = true; } }
}

/** Дальний план: два слоя силуэтов — хребты, холмы или линия небоскрёбов. Форма плавно перетекает между биомами */
export class Horizon {
  readonly group = new THREE.Group();
  readonly u = {
    ...U, uFogC: { value: new THREE.Color() }, uFar: { value: new THREE.Color() }, uHeight: { value: 100 }, uShape: { value: 0 }, uCity: { value: 0 }, uSnowCap: { value: 0 }, uSea: { value: 0 }, uLight: { value: 1 }, uScroll: { value: 0 },
  };
  constructor() {
    for (const layer of [1, 0]) {
      const N = 900, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.sin(a), 0, Math.cos(a), Math.sin(a), 1, Math.cos(a)); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...this.u, uLayer: { value: layer } }, side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          uniform sampler2D uNoise; uniform float uHeight, uShape, uCity, uSea, uLayer, uScroll; varying float vH, vTop, vA, vSl, vCell; varying vec3 vDir;
          float hs(float x){ return fract(sin(x * 127.1 + uLayer * 31.7) * 43758.5453); }
          float prof(float a){ float x = a * (uLayer > 0.5 ? 1.35 : 2.1) + uScroll * (uLayer > 0.5 ? 0.4 : 1.0) + uLayer * 3.7;
            float soft = texture2D(uNoise, vec2(x * 0.16, 0.21 + uLayer * 0.3)).r, rg = 1.0 - abs(texture2D(uNoise, vec2(x * 0.3, 0.63 + uLayer * 0.1)).r * 2.0 - 1.0), fine = texture2D(uNoise, vec2(x * 1.4, 0.4)).g;
            return mix(soft, rg * rg * 0.75 + soft * 0.4, uShape) + (fine - 0.5) * 0.055 * (0.5 + uShape); }
          void main(){
            float a = atan(position.x, position.z), R = uLayer > 0.5 ? 2500.0 : 1750.0;
            float m = prof(a), cx = a * (uLayer > 0.5 ? 26.0 : 34.0) + uScroll * 6.0, ci = floor(cx); vCell = ci;
            float cty = step(0.12, hs(ci)) * pow(hs(ci + 9.0), 1.7) * (0.6 + 0.8 * smoothstep(0.25, 0.75, m));
            float hgt = mix(m, cty, uCity) * uHeight * (uLayer > 0.5 ? 1.5 : 0.85);
            hgt *= 1.0 - uSea * smoothstep(-0.05, 0.25, -position.x);
            float eps = 0.004; vSl = (prof(a + eps) - prof(a - eps)) / (2.0 * eps);
            vTop = position.y * hgt; vH = position.y; vA = cx; vDir = vec3(position.x, 0.0, position.z);
            vec4 p = vec4(cameraPosition.x + position.x * R, position.y > 0.5 ? 14.0 + hgt : -160.0, cameraPosition.z + position.z * R, 1.0);
            gl_Position = projectionMatrix * viewMatrix * p;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uNoise; uniform vec3 uFogC, uFar, uFogSun, uSunDir; uniform float uHeight, uCity, uSnowCap, uLayer, uNight, uLight; varying float vH, vTop, vA, vSl, vCell; varying vec3 vDir;
          void main(){
            // складки склонов: два масштаба псевдорельефа, освещённые солнцем сбоку
            vec2 rp = vec2(vA * 0.045 + vTop * 0.0006, vTop * 0.0017 - vA * 0.004); float n = texture2D(uNoise, rp).g, n2 = texture2D(uNoise, rp * 2.7 + 0.3).r;
            float rel = (n - texture2D(uNoise, rp + vec2(0.011, 0.006)).g) * 1.7 + (n2 - texture2D(uNoise, rp * 2.7 + 0.3 + vec2(0.013, 0.008)).r) * 0.9;
            float sh = clamp(0.74 + rel * (1.0 - uCity), 0.3, 1.2);
            vec3 c = uFar * sh * (0.75 + 0.5 * n) * uLight;
            float cap = smoothstep(0.42, 0.6, vH * 0.85 + n * 0.35 - 0.15) * uSnowCap; c = mix(c, vec3(0.93, 0.96, 1.0) * sh * uLight, cap);
            vec2 w = vec2(fract(vA) * 9.0, vTop / 9.0); float r = fract(sin(dot(floor(w) + vCell, vec2(12.98, 78.23))) * 43758.5);
            c += vec3(1.0, 0.68, 0.36) * step(0.6, r) * step(0.2, fract(w.x)) * step(0.3, fract(w.y)) * uCity * uNight * 0.75;
            float fs = pow(max(dot(vDir, uSunDir), 0.0), 5.0); vec3 fg = mix(uFogC, uFogSun, fs * 0.75);
            float haze = (uLayer > 0.5 ? 0.72 : 0.56) + 0.44 * (1.0 - smoothstep(0.0, 90.0, vTop));
            gl_FragColor = vec4(mix(c, fg, clamp(haze, 0.0, 1.0)), 1.0);
          }`,
      });
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -9 + (1 - layer); this.group.add(m);
    }
  }
}
