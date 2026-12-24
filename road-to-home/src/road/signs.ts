import * as THREE from 'three';
import { canvas, toTexture } from '../engine/textures';
import { patch } from '../engine/materials';

const FONT = '"Overpass Variable", "DIN Alternate", Arial, sans-serif';

/** Дорожные знаки рисуются на canvas тем же языком, что и интерфейс игры */
export function signMesh(kind: 'location' | 'distance' | 'milestone' | 'start' | 'home', title: string, sub: string, w: number, h: number) {
  const W = 1024, H = Math.round((W * h) / w);
  const [c, g] = canvas(W, H);
  const bg = { location: '#0c6b4a', distance: '#0f4f9e', milestone: '#ffc21a', start: '#f7f4ec', home: '#b3322a' }[kind];
  const fg = kind === 'milestone' || kind === 'start' ? '#15191c' : '#ffffff';
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = fg; g.lineWidth = 14; g.beginPath(); g.roundRect(20, 20, W - 40, H - 40, 34); g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = H * 0.42;
  g.font = `800 ${size}px ${FONT}`;
  while (g.measureText(title).width > W - 130 && size > 20) { size *= 0.94; g.font = `800 ${size}px ${FONT}`; }
  g.fillText(title, W / 2, H * (sub ? 0.4 : 0.53));
  if (sub) {
    let s2 = H * 0.2; g.font = `600 ${s2}px ${FONT}`;
    while (g.measureText(sub).width > W - 130 && s2 > 14) { s2 *= 0.94; g.font = `600 ${s2}px ${FONT}`; }
    g.fillText(sub, W / 2, H * 0.74);
  }
  const map = toTexture(c);
  const mat = patch(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.55 }));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.dispose = () => { map.dispose(); mat.dispose(); mesh.geometry.dispose(); };
  return mesh;
}
