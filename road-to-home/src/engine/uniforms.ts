import * as THREE from 'three';
import { mod } from '../core/math';

/** Периодический value-noise: текстура бесшовная, поэтому дорога и земля не имеют стыков между чанками */
function periodicNoise(size: number, cells: number, seed: number, oct: number) {
  const out = new Float32Array(size * size);
  let amp = 0.5, total = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o;
    const g = new Float32Array(n * n);
    let a = seed * 7919 + o * 104729;
    for (let i = 0; i < g.length; i++) {
      a = (Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x297a2d39) | 0;
      g[i] = ((a ^ (a >>> 12)) >>> 0) / 4294967296;
    }
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n, iy = Math.floor(fy), ty = fy - iy, uy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n, ix = Math.floor(fx), tx = fx - ix, ux = tx * tx * (3 - 2 * tx);
        const x1 = (ix + 1) % n, y1 = (iy + 1) % n;
        const p = g[iy * n + ix], q = g[iy * n + x1], r = g[y1 * n + ix], s = g[y1 * n + x1];
        out[y * size + x] += amp * (p + (q - p) * ux + (r - p) * uy + (p - q - r + s) * ux * uy);
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function makeNoiseTexture() {
  const S = 256;
  const r = periodicNoise(S, 4, 11, 5), g = periodicNoise(S, 16, 23, 4), b = periodicNoise(S, 8, 37, 2), a = periodicNoise(S, 128, 51, 1);
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    data[i * 4] = Math.max(0, Math.min(255, (r[i] - 0.5) * 1.7 * 255 + 128));
    data[i * 4 + 1] = Math.max(0, Math.min(255, (g[i] - 0.5) * 1.7 * 255 + 128));
    data[i * 4 + 2] = Math.max(0, Math.min(255, (b[i] - 0.5) * 1.5 * 255 + 128));
    data[i * 4 + 3] = a[i] * 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** Общие для всех материалов параметры мира. Меняются в одном месте — видны везде. */
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uNight: { value: 0 },
  uWet: { value: 0 },
  uSnow: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.3, 0.8, -0.5) },
  uSunColor: { value: new THREE.Color(1, 1, 1) },
  uFogSun: { value: new THREE.Color(1, 1, 1) },
  uNoise: { value: makeNoiseTexture() as THREE.Texture },
  /** Накопленный сдвиг мира (мы держим машину возле нуля координат, чтобы не терять точность) */
  uOrigin: { value: new THREE.Vector2(0, 0) },
  uCaustics: { value: 0 },
  /** Уличное освещение: сила и цвет световых пятен под фонарями */
  uLamps: { value: 0 }, uLampC: { value: new THREE.Color('#ffb566') },
  uTravel: { value: 0 },
};

export function shiftOriginUniform(dx: number, dz: number) {
  // 1024 кратно всем периодам шума, поэтому узор не прыгает
  U.uOrigin.value.x = mod(U.uOrigin.value.x + dx, 1024);
  U.uOrigin.value.y = mod(U.uOrigin.value.y + dz, 1024);
}
