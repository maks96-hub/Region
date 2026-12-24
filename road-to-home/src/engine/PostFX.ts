import * as THREE from 'three';
import { BlendFunction, BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, HueSaturationEffect, RenderPass, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import type { QualityProfile } from './quality';

/** Размытие скорости, «перемотка назад» и вспышка портала */
class MotionEffect extends Effect {
  constructor() {
    super('Motion', /* glsl */ `
      uniform float uBoost, uRewind, uFlash, uT, uSteps; uniform vec3 uFlashColor; uniform vec2 uCenter;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        // смаз идёт вдоль дороги, а сама машина в центре кадра остаётся резкой
        vec2 c0 = uv - uCenter; float r = length(c0 * vec2(aspect < 1.0 ? 1.7 : 2.6, aspect < 1.0 ? 5.0 : 3.4)); vec2 d = vec2(1.0, 0.0), q = uv;
        float k = (uBoost * 0.075 + uRewind * 0.02) * smoothstep(0.55, 1.3, r), j = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.7; // ровный узор вместо белого шума: смаз без цветной крупы
        if (uRewind > 0.01) { float ln = floor(uv.y * 90.0 - uT * 14.0); q.x += (hh(vec2(ln, floor(uT * 12.0))) - 0.5) * 0.012 * uRewind * step(0.86, hh(vec2(ln * 1.7, floor(uT * 9.0)))); }
        vec3 c = vec3(0.0); float ab = (uBoost + uRewind * 0.8) * 0.004 * smoothstep(0.5, 1.4, r);
        for (float i = 0.0; i < 14.0; i++) { float s = (i + 0.5 + j) / 14.0 - 0.5; vec2 p = clamp(q - d * k * s, 0.002, 0.998); c.r += texture2D(inputBuffer, p + d * ab).r; c.g += texture2D(inputBuffer, p).g; c.b += texture2D(inputBuffer, p - d * ab).b; }
        c /= 14.0;
        if (uRewind > 0.01) { float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(l) * vec3(1.06, 0.95, 0.9), uRewind * 0.5); c *= 1.0 - 0.1 * uRewind * step(0.5, fract(uv.y * 240.0)); }
        c = mix(c, uFlashColor * 3.0, uFlash);
        outputColor = vec4(c, inputColor.a);
      }`, {
      attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([['uBoost', new THREE.Uniform(0)], ['uRewind', new THREE.Uniform(0)], ['uFlash', new THREE.Uniform(0)], ['uT', new THREE.Uniform(0)], ['uSteps', new THREE.Uniform(8)], ['uFlashColor', new THREE.Uniform(new THREE.Color(1, 1, 1))], ['uCenter', new THREE.Uniform(new THREE.Vector2(0.5, 0.52))]]),
    });
  }
}

/** Постобработка: затенение щелей, свечение, тон, сглаживание */
export class PostFX {
  readonly composer: EffectComposer;
  private ao: N8AOPostPass; private motion = new MotionEffect(); private motionPass: EffectPass; private bloom: BloomEffect; private final: EffectPass;
  boost = 0; rewind = 0; flash = 0; private t = 0;

  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, private camera: THREE.PerspectiveCamera, q: QualityProfile) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: q.msaa });
    this.composer.addPass(new RenderPass(scene, camera));
    this.ao = new N8AOPostPass(scene, camera, 256, 256);
    const c = this.ao.configuration; c.aoRadius = 1.6; c.distanceFalloff = 1; c.intensity = 2.6; c.color = new THREE.Color('#10131c'); c.gammaCorrection = false; c.halfRes = q.aoHalf; c.depthAwareUpsampling = true; this.ao.setQualityMode(q.aoHalf ? 'Performance' : 'Medium'); c.halfRes = q.aoHalf; c.screenSpaceRadius = false;
    this.ao.enabled = q.ao; this.composer.addPass(this.ao);
    this.motionPass = new EffectPass(camera, this.motion); this.motionPass.enabled = false; this.composer.addPass(this.motionPass);
    this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1, luminanceSmoothing: 0.25, intensity: 0.85, radius: 0.72 });
    this.final = this.makeFinal(q); this.composer.addPass(this.final);
  }
  private makeFinal(q: QualityProfile) {
    const fx: Effect[] = []; if (q.bloom) fx.push(this.bloom); fx.push(new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), new HueSaturationEffect({ saturation: 0.16 }), new VignetteEffect({ offset: 0.3, darkness: 0.38 })); if (q.smaa) fx.push(new SMAAEffect({ preset: SMAAPreset.MEDIUM }));
    return new EffectPass(this.camera, ...fx);
  }
  setQuality(q: QualityProfile) {
    this.composer.multisampling = q.msaa; this.ao.enabled = q.ao; this.ao.configuration.halfRes = q.aoHalf; this.ao.setQualityMode(q.aoHalf ? 'Performance' : 'Medium'); this.ao.configuration.halfRes = q.aoHalf;
    this.composer.removePass(this.final); this.final = this.makeFinal(q); this.composer.addPass(this.final);
  }
  setSize(w: number, h: number) { this.composer.setSize(w, h, false); }
  flashColor(c: THREE.ColorRepresentation) { (this.motion.uniforms.get('uFlashColor')!.value as THREE.Color).set(c); }
  render(dt: number, exposure: number) {
    this.t = (this.t + dt) % 100; this.renderer.toneMappingExposure = exposure; const u = this.motion.uniforms; u.get('uBoost')!.value = this.boost; u.get('uRewind')!.value = this.rewind; u.get('uFlash')!.value = this.flash; u.get('uT')!.value = this.t;
    this.motionPass.enabled = this.boost > 0.02 || this.rewind > 0.02 || this.flash > 0.005;
    this.composer.render(dt);
  }
  dispose() { this.composer.dispose(); }
}
