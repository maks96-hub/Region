import * as THREE from 'three';
import { rng } from '../core/math';

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

export function toTexture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Ячейки атласа листвы (4×2) */
export const LEAF = { broad: 0, needle: 1, palm: 2, fern: 3, petals: 4, kelp: 5, snowNeedle: 6, solid: 7 } as const;

let atlas: THREE.Texture | null = null;
export function leafAtlas() {
  if (atlas) return atlas;
  const S = 256;
  const [c, g] = canvas(S * 4, S * 2);
  const r = rng(77);
  const cell = (i: number, draw: () => void) => {
    g.save(); g.beginPath(); g.rect((i % 4) * S, Math.floor(i / 4) * S, S, S); g.clip();
    g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); draw(); g.restore();
  };
  const shade = (v: number) => `rgb(${v},${v},${v})`;
  // Лиственная крона: гроздь листьев, темнее в глубине
  cell(LEAF.broad, () => {
    for (let i = 0; i < 190; i++) {
      const a = r() * 6.28, d = Math.pow(r(), 0.62) * 104, x = Math.cos(a) * d, y = Math.sin(a) * d;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28);
      g.fillStyle = shade(140 + (i / 190) * 85 + r() * 30);
      g.beginPath(); g.ellipse(0, 0, 9 + r() * 7, 5 + r() * 4, 0, 0, 7); g.fill(); g.restore();
    }
  });
  const branch = (snow: boolean) => () => {
    g.lineCap = 'round';
    for (let k = 0; k < 2; k++) for (let i = 0; i < 52; i++) {
      const y = -116 + (i / 52) * 222, w = 22 + (i / 52) * 78;
      for (const s of [-1, 1]) {
        g.strokeStyle = snow && r() > 0.35 ? shade(225 + r() * 30) : shade(110 + r() * 110);
        g.lineWidth = snow ? 5.5 : 4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(s * w * (0.65 + r() * 0.4), y + 18 + r() * 20); g.stroke();
      }
    }
  };
  cell(LEAF.needle, branch(false));
  cell(LEAF.snowNeedle, branch(true));
  const frond = (n: number, wMax: number, lw: number) => () => {
    g.lineCap = 'round'; g.strokeStyle = shade(150); g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 124); g.lineTo(0, -118); g.stroke();
    for (let i = 0; i < n; i++) {
      const t = i / n, y = 112 - t * 226, w = wMax * Math.sin(Math.min(1, t * 1.5 + 0.12) * 1.75) * (1 - t * 0.35);
      for (const s of [-1, 1]) {
        g.strokeStyle = shade(140 + r() * 100); g.lineWidth = lw * (1 - t * 0.4);
        g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * w * 0.6, y - 16, s * w, y + 6 - r() * 10); g.stroke();
      }
    }
  };
  cell(LEAF.palm, frond(30, 112, 9));
  cell(LEAF.fern, frond(20, 96, 13));
  cell(LEAF.petals, () => {
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * 200, y = (r() - 0.7) * 150, s = 9 + r() * 9;
      g.strokeStyle = 'rgb(92,128,60)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x * 0.75, 126); g.stroke();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28; g.fillStyle = shade(225 + r() * 30); g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.6, s * 0.45, a, 0, 7); g.fill(); }
      g.fillStyle = 'rgb(214,160,50)'; g.beginPath(); g.arc(x, y, s * 0.38, 0, 7); g.fill();
    }
  });
  cell(LEAF.kelp, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 24; g.strokeStyle = shade(130 + r() * 110); g.lineWidth = 12 + r() * 6;
      g.beginPath(); g.moveTo(x * 0.5, 126);
      for (let k = 1; k <= 6; k++) g.lineTo(x + Math.sin(k * 1.7 + i) * 16, 126 - k * (30 + (i % 3) * 5));
      g.stroke();
    }
  });
  cell(LEAF.solid, () => { g.fillStyle = '#fff'; g.fillRect(-128, -128, 256, 256); });
  // Прозрачным пикселям даём цвет листвы, иначе на мип-уровнях появится тёмная кайма
  const W = c.width, H = c.height, src = g.getImageData(0, 0, W, H).data, px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, a = src[i + 3];
    px[o] = a < 8 ? 185 : src[i]; px[o + 1] = a < 8 ? 185 : src[i + 1]; px[o + 2] = a < 8 ? 185 : src[i + 2]; px[o + 3] = a;
  }
  atlas = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.magFilter = THREE.LinearFilter; atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true; atlas.anisotropy = 4; atlas.needsUpdate = true;
  return atlas;
}
