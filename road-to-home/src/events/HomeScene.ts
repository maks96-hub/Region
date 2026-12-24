import * as THREE from 'three';
import { GOAL } from '../config/route';
import type { World } from '../engine/World';
import { solidMat } from '../engine/materials';
import { canvas, toTexture } from '../engine/textures';
import { GeoBuilder } from '../environment/props/GeoBuilder';
import { place } from './actors';

/** Цель всего пути: дом с зажжёнными окнами и семья, которая вышла встречать */
export class HomeScene {
  readonly group = new THREE.Group(); private folks: Array<{ root: THREE.Group; arm: THREE.Mesh; ph: number }> = []; private dog: THREE.Mesh; private tex: THREE.Texture; private t = 0; private light = new THREE.PointLight(0xffc27a, 0, 34, 1.5); private smoke = 0; private tmp = new THREE.Vector3();
  constructor(private w: World) {
    const g = new GeoBuilder(), wall = '#f6ead2', trim = '#ffffff', roof = '#8c3b2c', wood = '#7a4e2e';
    // дом смотрит фасадом (+Z) на дорогу
    g.box(13, 0.5, 9.4, 0, -0.1, 0, '#8d857a'); g.box(12.4, 5.6, 8.6, 0, 0.4, 0, wall); g.gable(13.6, 3.7, 10.2, 0, 6, 0, roof); g.box(12.6, 0.2, 0.12, 0, 3.15, 4.34, trim); g.box(4.6, 2.2, 2.6, -3.2, 6.2, 2.9, wall); g.geo(roofPrism(5.4, 1.7, 3.2), -3.2, 8.4, 2.8, roof); g.box(1.1, 3.2, 1.1, 4, 7, -1.2, '#9b5a45'); g.box(1.35, 0.25, 1.35, 4, 10.1, -1.2, '#7d4535');
    for (const x of [-4.4, 2.3, 4.7]) { g.box(1.7, 1.75, 0.1, x, 1.35, 4.33, trim); g.window(x, 2.2, 4.4, 1.4, 1.45, 0, 1.25); g.box(1.9, 0.3, 0.45, x, 1.02, 4.5, wood); for (let i = 0; i < 5; i++) g.ball(0.17, x - 0.7 + i * 0.35, 1.42, 4.55, ['#ff6a7a', '#ffd24a', '#ffffff'][i % 3], { d: 1 }); }
    for (const x of [-4.2, -2.2, 2.3, 4.7]) { g.box(1.4, 1.6, 0.1, x, x < 0 ? 6.5 : 3.75, x < 0 ? 4.22 : 4.33, trim); g.window(x, x < 0 ? 7.3 : 4.55, x < 0 ? 4.3 : 4.4, 1.12, 1.3, 0, 1.25); }
    g.box(1.75, 2.9, 0.12, -1.2, 0.5, 4.33, trim); g.box(1.4, 2.6, 0.16, -1.2, 0.5, 4.36, '#2f6f7a'); g.ball(0.07, -0.7, 1.75, 4.48, '#ffcf4a', { d: 1 }); g.box(5.6, 0.25, 2.6, -1.4, 0.15, 5.6, wood); g.box(2, 0.16, 0.9, -1.2, 0, 7.2, wood); g.box(6, 0.18, 3, -1.4, 3.05, 5.7, roof); for (const x of [-4.1, 1.3]) g.box(0.18, 2.8, 0.18, x, 0.35, 6.8, trim); g.ball(0.16, -1.2, 2.85, 5.6, '#ffd9a0', { e: 3.2, d: 1 });
    // гирлянда под крышей
    const bulbs = ['#ffd24a', '#ff6a5a', '#7ae08a', '#7ac8ff']; for (let i = 0; i <= 26; i++) g.ball(0.1, -6.4 + i * 0.492, 5.75 - Math.sin((i % 6.5) / 6.5 * 3.14) * 0.32, 4.72, bulbs[i % 4], { e: 3.4, d: 0 });
    g.box(3.4, 0.05, 11, 6.2, -0.05, 10, '#b7ab95'); g.box(1.5, 0.05, 6.5, -1.2, -0.04, 10.4, '#cbbf9f'); for (let i = 0; i < 26; i++) { const x = -9 + i * 0.72; if ((x > -2.2 && x < 0) || (x > 4.3 && x < 8.2)) continue; g.box(0.12, 0.95, 0.06, x, 0, 13.4, trim); } g.box(6.6, 0.09, 0.05, -5.6, 0.55, 13.37, trim); g.box(4, 0.09, 0.05, 2.2, 0.55, 13.37, trim); g.box(0.12, 1.1, 0.12, -2.6, 0, 13.9, wood); g.box(0.34, 0.3, 0.6, -2.6, 1.05, 13.9, '#d8392b');
    for (const [x, z, r] of [[-7.4, 5, 0.9], [-6.2, 5.4, 0.7], [7.6, 5, 0.8], [0.6, 7.6, 0.5], [2.7, 7.4, 0.5]]) g.ball(r, x, r * 0.6, z, '#5d8a3a', { jitter: 0.4, d: 2 });
    const m = new THREE.Mesh(g.build(), solidMat); m.castShadow = m.receiveShadow = true; this.group.add(m);
    // растяжка над калиткой
    const [c, q] = canvas(1024, 160); q.fillStyle = '#fff6df'; q.fillRect(0, 0, 1024, 160); q.strokeStyle = '#d8392b'; q.lineWidth = 12; q.strokeRect(12, 12, 1000, 136); q.fillStyle = '#1b2a33'; q.font = '900 92px "Overpass Variable", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('ДОБРО ПОЖАЛОВАТЬ', 512, 88, 960); this.tex = toTexture(c);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.16), new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: 0.28 })); sign.position.set(-1.3, 4.55, 7.3); this.group.add(sign);
    const people: Array<[number, number, string, string, number, number]> = [[-3.1, 11.6, '#d8574a', '#3a2a22', 1.0, 0], [-1.9, 11.9, '#3f6f9d', '#c79a5c', 1.08, 1.1], [-0.7, 12.3, '#ffcf4a', '#5a3a26', 0.66, 2.3], [0.4, 11.8, '#7a5aa8', '#d9d5cd', 0.95, 3.1]];
    for (const [x, z, shirt, hair, k, ph] of people) { const b = new GeoBuilder(); b.box(0.16, 0.8, 0.2, -0.11, 0, 0, '#34404c'); b.box(0.16, 0.8, 0.2, 0.11, 0, 0, '#34404c'); b.box(0.48, 0.66, 0.28, 0, 0.78, 0, shirt); b.box(0.12, 0.6, 0.14, -0.31, 0.82, 0, shirt); b.ball(0.2, 0, 1.64, 0, '#f1c6a2', { d: 2 }); b.ball(0.215, 0, 1.71, -0.04, hair, { d: 2, s: [1, 0.82, 1] }); const root = new THREE.Group(), body = new THREE.Mesh(b.build(), solidMat), a = new GeoBuilder(); a.box(0.12, 0.62, 0.14, 0, 0, 0, shirt); a.ball(0.085, 0, 0.68, 0, '#f1c6a2', { d: 1 }); const arm = new THREE.Mesh(a.build(), solidMat); arm.position.set(0.3, 1.36, 0); body.castShadow = arm.castShadow = true; root.add(body, arm); root.position.set(x, 0, z); root.scale.setScalar(k); this.folks.push({ root, arm, ph }); this.group.add(root); }
    const d = new GeoBuilder(); d.box(0.26, 0.3, 0.7, 0, 0.3, 0, '#d9a35a'); d.box(0.24, 0.24, 0.28, 0, 0.56, 0.42, '#d9a35a'); d.box(0.12, 0.1, 0.16, 0, 0.56, 0.62, '#8a5a32'); for (const x of [-0.09, 0.09]) for (const z of [-0.26, 0.26]) d.box(0.08, 0.32, 0.08, x, 0, z, '#b8823e'); d.box(0.06, 0.3, 0.06, 0, 0.55, -0.4, '#d9a35a', { r: [-0.6, 0, 0] }); this.dog = new THREE.Mesh(d.build(), solidMat); this.dog.castShadow = true; this.dog.position.set(1.7, 0, 12.2); this.group.add(this.dog); this.light.position.set(-1.2, 3, 8); this.group.add(this.light); w.stage.add(this.group);
  }
  update(dt: number, s: number, night: number) {
    this.t += dt; place(this.w, this.group, GOAL + 1, -23.5, Math.PI / 2); const near = s > GOAL - 260, k = near ? 1 : 0.35; this.light.intensity = 6 + night * 20;
    for (const f of this.folks) { f.root.position.y = Math.abs(Math.sin(this.t * 5 + f.ph)) * 0.13 * k; f.arm.rotation.z = -0.35 + Math.sin(this.t * 7 + f.ph) * 0.5 * k; } this.dog.position.y = Math.abs(Math.sin(this.t * 6.5)) * 0.35 * k; this.dog.rotation.y = Math.sin(this.t * 2) * 0.5;
    this.smoke += dt * 5; while (this.smoke > 1) { this.smoke--; if (GOAL - s < 400) { this.tmp.set(4, 10.4, -1.2); this.group.localToWorld(this.tmp); this.w.fx.emit({ x: this.tmp.x, y: this.tmp.y, z: this.tmp.z, vx: 0.5, vy: 1.6, life: 4.5, size: 0.6, grow: 2.6, color: '#e9e4dc', alpha: 0.3, drag: 0.2, kind: 1, spin: 0.4 }); } }
  }
  dispose() { this.tex.dispose(); this.group.removeFromParent(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
}
function roofPrism(w: number, h: number, d: number) { const a = w / 2, b = d / 2, v = [-a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b, a, 0, b, a, 0, -b, 0, h, -b, a, 0, b, 0, h, -b, 0, h, b, -a, 0, -b, -a, 0, b, 0, h, b, -a, 0, -b, 0, h, b, 0, h, -b, -a, 0, b, -a, 0, -b, a, 0, -b, -a, 0, b, a, 0, -b, a, 0, b], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
