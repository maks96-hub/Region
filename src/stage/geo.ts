import * as THREE from 'three'
import type { Lane } from '../data/lanes'

const RAD = Math.PI / 180

/** Долгота и широта в точку на сфере. Совпадает с развёрткой текстуры в SphereGeometry. */
export function toVec(lon: number, lat: number, r = 1, out = new THREE.Vector3()) {
  const phi = (lon + 180) * RAD
  const theta = (90 - lat) * RAD
  return out.set(-r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi))
}

function slerp(a: THREE.Vector3, b: THREE.Vector3, t: number) {
  const w = a.angleTo(b)
  if (w < 1e-5) return a.clone()
  const s = Math.sin(w)
  return a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s)
}

/** Плавная кривая маршрута. Самолёт летит по дуге над Землёй, судно и поезд держатся поверхности. */
export function laneCurve(lane: Lane) {
  const pts = lane.points.map(([lon, lat]) => toVec(lon, lat))
  const out: THREE.Vector3[] = []
  if (lane.mode === 'air') {
    const [a, b] = [pts[0]!, pts[pts.length - 1]!]
    const height = 0.02 + a.angleTo(b) * 0.075
    for (let i = 0; i <= 64; i++) {
      const t = i / 64
      out.push(slerp(a, b, t).multiplyScalar(1.004 + Math.sin(Math.PI * t) ** 0.8 * height))
    }
  } else {
    // сначала уплотняем опорные точки, затем сглаживаем и возвращаем на поверхность
    const dense: THREE.Vector3[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const n = Math.max(1, Math.round(pts[i]!.angleTo(pts[i + 1]!) / 0.12))
      for (let j = 0; j < n; j++) dense.push(slerp(pts[i]!, pts[i + 1]!, j / n))
    }
    dense.push(pts[pts.length - 1]!)
    const smooth = new THREE.CatmullRomCurve3(dense, false, 'centripetal')
    const n = dense.length * 8
    for (let i = 0; i <= n; i++) out.push(smooth.getPoint(i / n).normalize().multiplyScalar(1.0035))
  }
  return new THREE.CatmullRomCurve3(out, false, 'catmullrom', 0.5)
}
