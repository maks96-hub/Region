import { Container, Mesh, MeshGeometry, Shader, UniformGroup, type Buffer, type Texture } from 'pixi.js';
import { Skeleton, type RigData } from './skeleton';

const VERT = /* glsl */ `#version 300 es
in vec2 aPosition; in vec2 aUV;
out vec2 vUV; out vec2 vLocal; out vec2 vStage;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() {
  vUV = aUV; vLocal = aPosition;
  vec3 world = uTransformMatrix * vec3(aPosition, 1.0); vStage = world.xy;
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * world).xy, 0.0, 1.0);
}`;

/**
 * Свет считается по карте рельефа: вспышки подарков и линия схватки по-настоящему освещают
 * лицо, складки ткани и корону с той стороны, где они находятся.
 */
const FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;
in vec2 vUV; in vec2 vLocal; in vec2 vStage;
uniform sampler2D uTexture; uniform sampler2D uNormalMap; uniform sampler2D uBlinkMap; uniform sampler2D uMadMap;
uniform vec4 uRimA; uniform vec4 uRimB; uniform vec4 uBurst; uniform vec4 uFlash; uniform vec4 uBlinkRect; uniform vec4 uMadRect;
uniform vec2 uBurstPos; uniform float uBlink; uniform float uMad; uniform float uMirror; uniform float uFade; uniform float uFloor; uniform float uGlow; uniform vec3 uGlowColor;
void main() {
  vec4 c = texture(uTexture, vUV);
  if (c.a < 0.004) discard;
  vec3 rgb = c.rgb / c.a;
  if (uMad > 0.01) {
    vec2 b = (vUV - uMadRect.xy) / uMadRect.zw;
    if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) { vec4 e = texture(uMadMap, b); rgb = mix(rgb, e.a > 0.0 ? e.rgb / max(e.a, 0.001) : rgb, e.a * uMad); }
  }
  if (uBlink > 0.01) {
    vec2 b = (vUV - uBlinkRect.xy) / uBlinkRect.zw;
    if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) { vec4 e = texture(uBlinkMap, b); rgb = mix(rgb, e.a > 0.0 ? e.rgb / max(e.a, 0.001) : rgb, e.a * uBlink); }
  }
  vec3 n = texture(uNormalMap, vUV).xyz * 2.0 - 1.0; n.y = -n.y; n.x *= uMirror; n = normalize(n);
  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 1.35);
  // контровой свет: свой цвет команды сзади и свет соперника спереди
  rgb += uRimA.rgb * uRimA.a * edge * smoothstep(0.05, 0.9, -n.x * uRimB.w + 0.25);
  rgb += uRimB.rgb * abs(uRimA.a) * edge * smoothstep(0.05, 0.9, n.x * uRimB.w + 0.1) * 0.9;
  // вспышка подарка: точечный источник рядом с персонажем
  vec2 d = uBurstPos - vStage; float dist = length(d); vec3 L = normalize(vec3(d / max(dist, 1.0), 0.55));
  float lit = max(dot(n, L), 0.0), fall = 1.0 / (1.0 + dist * dist / 130000.0);
  rgb += uBurst.rgb * uBurst.a * (lit * lit * 1.15 + 0.12) * fall * (0.35 + rgb);
  rgb += uGlowColor * uGlow * (edge * 1.1 + 0.10);
  rgb = mix(rgb, uFlash.rgb, uFlash.a);
  float a = c.a * uFade;
  if (uFloor > 0.0) a *= 0.30 * (1.0 - smoothstep(-10.0, 300.0, vStage.y - uFloor));
  outColor = vec4(rgb * a, a);
}`;

export interface PuppetArt { data: RigData; color: Texture; normal: Texture; blink: Texture | null; mad: Texture | null }

const uniforms = () => new UniformGroup({
  uRimA: { value: new Float32Array([1, 1, 1, 0.5]), type: 'vec4<f32>' },
  uRimB: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' },
  uBurst: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' },
  uFlash: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' },
  uBlinkRect: { value: new Float32Array([0, 0, 1, 1]), type: 'vec4<f32>' },
  uMadRect: { value: new Float32Array([0, 0, 1, 1]), type: 'vec4<f32>' },
  uBurstPos: { value: new Float32Array([0, 0]), type: 'vec2<f32>' },
  uGlowColor: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
  uBlink: { value: 0, type: 'f32' }, uMad: { value: 0, type: 'f32' }, uMirror: { value: 1, type: 'f32' }, uFade: { value: 1, type: 'f32' }, uFloor: { value: 0, type: 'f32' }, uGlow: { value: 0, type: 'f32' },
});
export type PuppetUniforms = ReturnType<typeof uniforms>['uniforms'];

function makeShader(art: PuppetArt, u: UniformGroup) {
  const blink = art.blink ?? art.color, mad = art.mad ?? art.color;
  return Shader.from({
    gl: { vertex: VERT, fragment: FRAG },
    resources: {
      uTexture: art.color.source, uSampler: art.color.source.style, uNormalMap: art.normal.source, uNormalSampler: art.normal.source.style, uBlinkMap: blink.source, uBlinkSampler: blink.source.style, uMadMap: mad.source, uMadSampler: mad.source.style, puppet: u,
    },
  });
}

/** Одна поза: сетка с кожей поверх скелета и её отражение в полу */
export class Puppet extends Container {
  readonly sk: Skeleton;
  readonly u: PuppetUniforms;
  readonly mirrorU: PuppetUniforms;
  readonly body: Mesh<MeshGeometry, Shader>;
  readonly reflection: Mesh<MeshGeometry, Shader>;
  private readonly geo: MeshGeometry;
  private readonly buf: Buffer;

  constructor(readonly art: PuppetArt) {
    super();
    const { data } = art; this.sk = new Skeleton(data);
    const uvs = new Float32Array(data.v.length); for (let i = 0; i < data.v.length; i += 2) { uvs[i] = data.v[i] / data.w; uvs[i + 1] = data.v[i + 1] / data.h; }
    this.geo = new MeshGeometry({ positions: this.sk.positions, uvs, indices: Uint32Array.from(data.t) });
    this.buf = this.geo.getBuffer('aPosition');
    const a = uniforms(), b = uniforms(); this.u = a.uniforms; this.mirrorU = b.uniforms;
    const part = ([x, y, w, h]: readonly number[]) => [x / data.w, y / data.h, w / data.w, h / data.h];
    for (const u of [this.u, this.mirrorU]) { if (data.blink && art.blink) u.uBlinkRect.set(part(data.blink)); if (data.mad && art.mad) u.uMadRect.set(part(data.mad)); }
    this.body = new Mesh({ geometry: this.geo, shader: makeShader(art, a) }); this.reflection = new Mesh({ geometry: this.geo, shader: makeShader(art, b) });
    this.addChild(this.body);
  }
  get canBlink() { return !!this.art.blink; }
  get canMad() { return !!this.art.mad; }
  upload() { this.sk.skin(); this.buf.update(); }
}
