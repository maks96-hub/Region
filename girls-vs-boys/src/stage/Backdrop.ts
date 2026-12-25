import { Mesh, MeshGeometry, Shader, UniformGroup } from 'pixi.js';
import { W, H } from './size';

const VERT = /* glsl */ `#version 300 es
in vec2 aPosition; in vec2 aUV; out vec2 vP;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() { vP = aPosition; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 o; in vec2 vP;
uniform float uTime; uniform float uFront; uniform float uFloor; uniform float uWin; uniform float uShock; uniform float uDim; uniform float uDetail; uniform float uReach;
uniform vec2 uHeat; uniform vec2 uPulse; uniform vec2 uClash;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

vec3 side(vec2 p, vec3 hi, vec3 mid, vec3 low, vec2 c, float heat, float pulse, float dir) {
  vec2 d = (p - c) / vec2(620.0, 980.0); float r = length(d);
  vec3 col = mix(hi, mid, smoothstep(0.0, 0.62, r)); col = mix(col, low, smoothstep(0.55, 1.45, r));
  // широкие лучи из-за спины персонажа
  float a = atan(p.y - c.y, p.x - c.x), rays = smoothstep(0.15, 0.95, sin(a * 9.0 + uTime * 0.10 * dir) * 0.5 + 0.5);
  col += (hi - mid) * rays * (0.10 + 0.16 * pulse) * smoothstep(0.05, 0.55, r) * (1.0 - smoothstep(0.7, 1.5, r));
  // потоки энергии к линии схватки: чем активнее команда, тем заметнее
  float lane = floor(p.y / 15.0), sp = 0.35 + hash(vec2(lane, 3.0)) * 0.9, x = p.x / 1080.0 * dir;
  float st = fract(x * 0.9 - uTime * sp * 0.42 + hash(vec2(lane, 7.0)) * 7.0);
  float streak = smoothstep(0.72, 0.985, st) * smoothstep(1.0, 0.985, st) * step(0.80 - heat * 0.22, hash(vec2(lane, 1.0)));
  float row = 1.0 - pow(abs(fract(p.y / 15.0) * 2.0 - 1.0), 2.0);
  col += hi * streak * row * (0.05 + 0.30 * heat) * uDetail;
  // растровая точка по нижнему краю стены: печатный, а не пластиковый градиент
  vec2 g = mat2(0.866, -0.5, 0.5, 0.866) * p / 21.0; float dotr = length(fract(g) - 0.5), t = smoothstep(uFloor - 720.0, uFloor + 60.0, p.y) * 0.40;
  col = mix(col, col * 0.90 + low * 0.10, smoothstep(t + 0.05, t - 0.05, dotr) * 0.55 * uDetail);
  return col * (1.0 + pulse * 0.22);
}

void main() {
  vec2 p = vP; float dy = p.y - uClash.y;
  float jag = (noise(vec2(p.y * 0.018, uTime * 2.3)) - 0.5) * 26.0 + (noise(vec2(p.y * 0.075, uTime * 5.1)) - 0.5) * 11.0;
  float hot = exp(-dy * dy / 60000.0);
  float bulge = uClash.x * exp(-dy * dy / 90000.0);
  float fx = uFront + bulge + jag * (0.35 + hot * 0.9 + (uHeat.x + uHeat.y) * 0.35) * (1.0 - abs(uWin)) + sign(uWin) * uWin * uWin * uReach;
  float d = p.x - fx;
  vec3 gHi = vec3(1.0, 0.70, 0.86), gMid = vec3(0.985, 0.36, 0.63), gLow = vec3(0.70, 0.07, 0.40);
  vec3 bHi = vec3(0.66, 0.88, 1.0), bMid = vec3(0.24, 0.60, 1.0), bLow = vec3(0.05, 0.22, 0.74);
  float win = abs(uWin); vec2 mid = vec2(540.0, uFloor - 380.0);
  vec3 g = side(p, gHi, gMid, gLow, mix(vec2(uFront - 285.0, uFloor - 430.0), mid, uWin > 0.0 ? win : 0.0), uHeat.x, uPulse.x, 1.0);
  vec3 b = side(p, bHi, bMid, bLow, mix(vec2(uFront + 285.0, uFloor - 430.0), mid, uWin < 0.0 ? win : 0.0), uHeat.y, uPulse.y, -1.0);
  vec3 col = mix(g, b, smoothstep(-1.2, 1.2, d));

  // глянцевый пол
  float hz = uFloor - 96.0, f = smoothstep(hz - 1.5, hz + 1.5, p.y), depth = clamp((p.y - hz) / (1920.0 - hz), 0.0, 1.0);
  vec3 low = d < 0.0 ? gLow : bLow, hi = d < 0.0 ? gHi : bHi, md = d < 0.0 ? gMid : bMid;
  vec3 fl = mix(mix(md, low, 0.34), low * 0.62, pow(depth, 0.75));
  float persp = (p.x - uFront) / (0.42 + depth * 1.5);
  float grid = smoothstep(0.965, 1.0, abs(fract(persp / 190.0) * 2.0 - 1.0)); fl += hi * grid * 0.055 * (1.0 - depth) * uDetail;
  fl += hi * exp(-abs(d) / (90.0 + depth * 220.0)) * 0.26 * (1.0 - win); fl += hi * exp(-(p.y - hz) / 26.0) * 0.20;
  col = mix(col, fl, f);

  // победа: лучи во весь экран
  if (win > 0.0) {
    float a = atan(p.y - mid.y, p.x - mid.x), rr = length(p - mid) / 1100.0;
    float ray = smoothstep(-0.12, 0.12, sin(a * 14.0 + uTime * 0.55)); vec3 h2 = uWin > 0.0 ? gHi : bHi, l2 = uWin > 0.0 ? gLow : bLow, m2 = uWin > 0.0 ? gMid : bMid;
    vec3 w = mix(mix(m2, h2, 0.38), mix(m2, l2, 0.30), ray); w = mix(mix(vec3(1.0), h2, 0.45), w, smoothstep(0.02, 0.50, rr)); w = mix(w, l2 * 0.8, smoothstep(0.55, 1.25, rr) * 0.75);
    float own = uWin > 0.0 ? step(d, 0.0) : step(0.0, d); col = mix(col, w, win * own * (1.0 - f * 0.55));
  }

  // раскалённая линия схватки
  float seam = 1.0 - smoothstep(0.86, 1.0, win); float ad = abs(d), core = 2.6 + hot * 4.6 + uShock * 9.0;
  col += (vec3(1.0) - col * 0.35) * exp(-ad / (13.0 + hot * 34.0 + uShock * 60.0)) * (0.42 + hot * 0.40 + uShock * 0.5) * seam;
  col = mix(col, vec3(1.0), smoothstep(core + 1.6, core - 1.0, ad) * seam);
  // затемнение краёв и крупные показы подарков
  vec2 q = (p - vec2(540.0, 960.0)) / vec2(1080.0, 1920.0); col *= 1.0 - min(dot(q, q), 0.75) * 0.34;
  col = mix(col, col * vec3(0.22, 0.17, 0.34), uDim);
  col += (hash(p + fract(uTime) * 61.0) - 0.5) * 0.013;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/** Фон: два цветных поля, глянцевый пол и живая линия фронта между командами */
export class Backdrop {
  readonly view: Mesh<MeshGeometry, Shader>;
  private group = new UniformGroup({
    uTime: { value: 0, type: 'f32' }, uFront: { value: W / 2, type: 'f32' }, uFloor: { value: 1530, type: 'f32' }, uWin: { value: 0, type: 'f32' }, uShock: { value: 0, type: 'f32' }, uDim: { value: 0, type: 'f32' }, uDetail: { value: 1, type: 'f32' }, uReach: { value: 1500, type: 'f32' },
    uHeat: { value: new Float32Array(2), type: 'vec2<f32>' }, uPulse: { value: new Float32Array(2), type: 'vec2<f32>' }, uClash: { value: new Float32Array(2), type: 'vec2<f32>' },
  });
  readonly u = this.group.uniforms;
  constructor() {
    // фон больше кадра: в полном экране сцена видна и за его краями
    const x = 3 * W, y = H, geometry = new MeshGeometry({ positions: new Float32Array([-x, -y, W + x, -y, W + x, H + y, -x, H + y]), uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
    this.view = new Mesh({ geometry, shader: Shader.from({ gl: { vertex: VERT, fragment: FRAG }, resources: { backdrop: this.group } }) });
  }
}
