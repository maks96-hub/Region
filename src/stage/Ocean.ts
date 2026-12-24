import * as THREE from 'three'
import { oceanFrag, oceanVert } from './shaders'

/** Насколько рябь может сдвинуть точку отражения, в долях его высоты: предел из шейдера воды */
const RIPPLE = 0.25

/** Плоскость воды с настоящим отражением: сцена рисуется второй раз зеркальной камерой в небольшую текстуру */
export class Ocean extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  private target: THREE.WebGLRenderTarget
  private mirror = new THREE.PerspectiveCamera()
  private texMatrix = new THREE.Matrix4()
  private pos = new THREE.Vector3()
  private look = new THREE.Vector3()

  constructor(size: number, waves: THREE.Texture, haze: THREE.Color, sun: THREE.Vector3) {
    const texMatrix = new THREE.Matrix4()
    const target = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 0 })
    super(
      new THREE.PlaneGeometry(1400, 580).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        vertexShader: oceanVert, fragmentShader: oceanFrag, transparent: false,
        uniforms: {
          tMirror: { value: target.texture }, tWaves: { value: waves }, uTexMatrix: { value: texMatrix }, uTime: { value: 0 },
          uSun: { value: sun }, uHaze: { value: haze }, uShipPos: { value: new THREE.Vector2() }, uShipDir: { value: new THREE.Vector2(1, 0) },
          uShipLen: { value: 13 }, uFade: { value: 1 },
        },
      }),
    )
    this.texMatrix = texMatrix
    this.target = target
    this.frustumCulled = false
  }

  /**
   * Вызывается перед основным кадром. `horizon`: высота горизонта в отражении, от −1 (низ) до 1 (верх).
   * Вода читает отражение только выше горизонта, с запасом на рябь, поэтому ниже него ничего не рисуем.
   */
  reflect(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, horizon: number) {
    const s = this.target.width, from = Math.floor(s * THREE.MathUtils.clamp((horizon + 1) / 2 - RIPPLE, 0, 1))
    this.target.scissorTest = true
    this.target.scissor.set(0, from, s, s - from)
    const m = this.mirror
    // отражаем камеру относительно плоскости y = 0
    const pos = this.pos.setFromMatrixPosition(camera.matrixWorld)
    const look = this.look.set(0, 0, -1).applyQuaternion(camera.quaternion).add(pos)
    m.position.set(pos.x, -pos.y, pos.z)
    m.up.set(0, -1, 0)
    m.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    m.up.y *= -1
    m.up.negate()
    m.lookAt(look.x, -look.y, look.z)
    m.near = camera.near
    m.far = camera.far
    m.updateMatrixWorld()
    m.projectionMatrix.copy(camera.projectionMatrix)
    this.texMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    this.texMatrix.multiply(m.projectionMatrix).multiply(m.matrixWorldInverse)

    const prev = gl.getRenderTarget()
    const shadow = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    this.visible = false
    gl.setRenderTarget(this.target)
    gl.clear()
    gl.render(scene, m)
    gl.setRenderTarget(prev)
    gl.shadowMap.autoUpdate = shadow
    this.visible = true
  }

  /** Заранее готовит программы видеокарты: для отражения и для экрана они разные */
  async warm(gl: THREE.WebGLRenderer, root: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene) {
    const background = gl.extensions.has('KHR_parallel_shader_compile')
    const make = () => (background ? gl.compileAsync(root, camera, scene) : gl.compile(root, camera, scene))
    gl.setRenderTarget(this.target)
    const a = make()
    gl.setRenderTarget(null)
    await Promise.all([a, make()])
  }

  dispose() {
    this.target.dispose()
    this.geometry.dispose()
    this.material.dispose()
  }
}
