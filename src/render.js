import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

// Конвейер рендера: на ПК — MSAA + ambient occlusion (GTAO) + bloom вечером,
// на телефоне — прямой рендер с антиалиасингом (чтобы не грелся и не тормозил).

export function createPipeline(canvas, high, camera) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !high, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, high ? 1.5 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  RectAreaLightUniformsLib.init();

  let composer = null;
  let renderPass = null;
  let gtao = null;
  let bloom = null;
  if (high) {
    const pr = renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    renderPass = new RenderPass(new THREE.Scene(), camera);
    composer.addPass(renderPass);
    gtao = new GTAOPass(new THREE.Scene(), camera, innerWidth, innerHeight);
    gtao.output = GTAOPass.OUTPUT.Default;
    gtao.blendIntensity = 1.0;
    gtao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.4, thickness: 1.5, scale: 1.2, samples: 10 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    // AO считается в половинном разрешении — заметно быстрее, после шумоподавления разницы не видно
    composer.addPass(gtao);
    bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.5, 1.1);
    bloom.enabled = false;
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  return {
    renderer,
    high,
    gtao,
    bloom,
    setAO({ radius, intensity = 1 }) {
      if (!gtao) return;
      gtao.updateGtaoMaterial({ radius });
      gtao.blendIntensity = intensity;
    },
    render(scene, camera) {
      if (!composer) {
        renderer.render(scene, camera);
        return;
      }
      renderPass.scene = scene;
      renderPass.camera = camera;
      gtao.scene = scene;
      gtao.camera = camera;
      composer.render();
    },
    // упрощение графики, если устройство не тянет
    degrade(level) {
      if (level >= 1 && gtao) gtao.enabled = false;
      if (level >= 2) {
        renderer.setPixelRatio(1);
        this.resize();
      }
    },
    // кадр заданного размера в JPEG (для «фотографий» на сайте)
    snapshot(scene, camera, w, h, quality = 0.86) {
      const pr = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setPixelRatio(1);
        composer.setSize(w, h);
      }
      this.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/jpeg', quality);
      renderer.setPixelRatio(pr);
      this.resize();
      return url;
    },
    resize() {
      renderer.setSize(innerWidth, innerHeight, false);
      if (composer) {
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(innerWidth, innerHeight);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Небо и солнце (физическая модель атмосферы) + карта окружения из неба
// ---------------------------------------------------------------------------
export const TIMES = {
  // lightElev — высота источника света (вечером это «луна/сумерки», а солнце уже под горизонтом)
  day: { elevation: 36, lightElev: 36, azimuth: 55, turbidity: 3, rayleigh: 1.2, mie: 0.003, sun: '#fff0dc', sunI: 2.5, hemiI: 0.6, exposure: 0.85, fog: '#cfdde8' },
  evening: { elevation: 0.4, lightElev: 40, azimuth: 250, turbidity: 8, rayleigh: 3.5, mie: 0.006, sun: '#9fb4ff', sunI: 0.35, hemiI: 0.22, exposure: 1.0, fog: '#2c3347' },
};

export function createSkySystem(renderer) {
  const sky = new Sky();
  sky.scale.setScalar(4500);
  sky.material.fog = false;
  const u = sky.material.uniforms;
  u.mieDirectionalG.value = 0.8;
  const sun = new THREE.Vector3();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  envScene.add(envSky);
  // светлая «земля» для отражений снизу
  const groundEnv = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({ color: '#6c7563' }));
  groundEnv.rotation.x = -Math.PI / 2;
  groundEnv.position.y = -20;
  envScene.add(groundEnv);
  let envRT = null;
  const skies = [sky, envSky];
  const makeSky = () => {
    const s2 = new Sky();
    s2.scale.setScalar(4500);
    s2.material.fog = false;
    skies.push(s2);
    return s2;
  };

  function apply(t) {
    const phi = THREE.MathUtils.degToRad(90 - t.elevation);
    const theta = THREE.MathUtils.degToRad(t.azimuth);
    sun.setFromSphericalCoords(1, phi, theta);
    for (const s of skies) {
      const uu = s.material.uniforms;
      uu.sunPosition.value.copy(sun);
      uu.turbidity.value = t.turbidity;
      uu.rayleigh.value = t.rayleigh;
      uu.mieCoefficient.value = t.mie;
      uu.mieDirectionalG.value = 0.8;
    }
    groundEnv.material.color.set(t.elevation > 10 ? '#6c7563' : '#2a2a33');
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 2000);
    const light = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - t.lightElev), theta);
    return { sun: light, env: envRT.texture };
  }

  return { sky, apply, makeSky };
}
