import * as THREE from 'three';
import { patch } from '../engine/materials';

/** Океан и реки: одна плоскость на уровне нуля, которая следует за камерой */
export class Water {
  readonly mesh: THREE.Mesh;
  private mat: THREE.MeshStandardMaterial;
  constructor() {
    this.mat = patch(new THREE.MeshStandardMaterial({ color: '#0d4a63', roughness: 0.09, metalness: 0.02 }), {
      fMap: `
        vec2 wp = vWPos.xz + uOrigin; float wd = vFogDepth;
        vec4 w1 = texture2D(uNoise, wp / 32.0 + uTime * vec2(0.012, 0.008)), w2 = texture2D(uNoise, wp / 64.0 - uTime * vec2(0.006, 0.01)), w3 = texture2D(uNoise, wp / 8.0 + uTime * vec2(-0.02, 0.03));
        float swell = w2.r * 0.6 + w1.g * 0.4;
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.75, vec3(0.05, 0.36, 0.42), smoothstep(0.35, 0.8, swell) * 0.75);
        float crest = smoothstep(0.66, 0.8, w1.r * 0.6 + w3.g * 0.4) * (1.0 - smoothstep(120.0, 500.0, wd));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.94, 0.95), crest * 0.55);`,
      fSurface: `
        vec2 e = vec2(0.35, 0.0); float a0 = w1.r, bx = texture2D(uNoise, (wp + e.xy) / 32.0 + uTime * vec2(0.012, 0.008)).r, bz = texture2D(uNoise, (wp + e.yx) / 32.0 + uTime * vec2(0.012, 0.008)).r;
        float c0 = w3.g, cx = texture2D(uNoise, (wp + e.xy * 0.4) / 8.0 + uTime * vec2(-0.02, 0.03)).g, cz = texture2D(uNoise, (wp + e.yx * 0.4) / 8.0 + uTime * vec2(-0.02, 0.03)).g;
        float fade = 1.0 - smoothstep(60.0, 900.0, wd) * 0.85;
        vec3 wn = normalize(vec3((a0 - bx) * 5.0 + (c0 - cx) * 1.6, 1.0 / max(fade, 0.15), (a0 - bz) * 5.0 + (c0 - cz) * 1.6));
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(6400, 6400, 1, 1).rotateX(-Math.PI / 2), this.mat);
    this.mesh.receiveShadow = true; this.mesh.visible = false; this.mesh.frustumCulled = false;
  }
}
