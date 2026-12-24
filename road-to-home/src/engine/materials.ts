import * as THREE from 'three';
import { U } from './uniforms';
import { leafAtlas } from './textures';

/**
 * Все материалы мира собраны здесь: один шейдерный «костяк» с общим туманом, ветром,
 * мокротой, снегом и ночными огнями. За счёт этого картинка цельная, а материалов — единицы.
 */

type Opts = {
  wind?: boolean; spin?: boolean; fx?: boolean;
  /** Дополнительный код в вершинном/фрагментном шейдере */
  vHead?: string; vBegin?: string; fHead?: string; fMap?: string; fSurface?: string;
  /** Собственные параметры материала (не общие для мира) */
  uniforms?: Record<string, THREE.IUniform>;
};

const FOG_FRAG = /* glsl */ `
#ifdef USE_FOG
  float fogD = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  vec3 fogV = normalize(vWPos - cameraPosition);
  float fogS = pow(max(dot(fogV, uSunDir), 0.0), 5.0);
  vec3 fogC = mix(fogColor, uFogSun, fogS * 0.75);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, clamp(fogD, 0.0, 1.0));
#endif
`;

export function patch<T extends THREE.MeshStandardMaterial>(mat: T, o: Opts = {}): T {
  const key = JSON.stringify([o.wind, o.spin, o.fx, o.vHead, o.vBegin, o.fHead, o.fMap, o.fSurface]);
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, o.uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uWind; varying vec3 vWPos;
        ${o.fx || o.wind ? 'attribute vec2 aFx; varying vec2 vFx;' : ''}
        ${o.spin ? `attribute vec4 aSpin;
        mat2 spinM(){ float a = aSpin.w >= 0.0 ? uTime * aSpin.w : sin(uTime * -aSpin.w) * 0.22; float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }` : ''}
        ${o.vHead ?? ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${o.spin ? 'if (aSpin.w != 0.0) objectNormal.xy = spinM() * objectNormal.xy;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.fx || o.wind ? 'vFx = aFx;' : ''}
        ${o.spin ? 'if (aSpin.w != 0.0) transformed.xy = spinM() * (transformed.xy - aSpin.xy) + aSpin.xy;' : ''}
        ${o.wind ? `
          vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xyz;
          #endif
          float ph = dot(ip.xz, vec2(0.071, 0.053)) + uTime * 1.35;
          float gust = 0.55 + 0.45 * sin(ph * 0.31);
          transformed.x += aFx.y * uWind * gust * (sin(ph + position.y * 0.35) * 0.55 + 0.25 * sin(ph * 2.9 + position.x * 1.7));
          transformed.z += aFx.y * uWind * gust * (cos(ph * 0.83 + position.y * 0.3) * 0.4 + 0.22 * sin(ph * 3.3 + position.z * 1.9));
          transformed.y += aFx.y * uWind * gust * 0.12 * sin(ph * 3.7 + position.x * 2.1 + position.z);` : ''}
        ${o.vBegin ?? ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        { vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vWPos = (modelMatrix * wp).xyz; }`);

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uNight, uWet, uSnow, uCaustics, uLamps; uniform vec3 uSunDir, uSunColor, uFogSun, uLampC;
        // пятно света от фонаря: фонари стоят парами через 32 м
        float lampPool(float u, float s, float at){ float d = abs(mod(s + 16.0, 32.0) - 16.0); return (exp(-d * d / 60.0) * exp(-pow(abs(u) - at, 2.0) / 26.0) + 0.06) * uLamps * uNight; } uniform sampler2D uNoise; uniform vec2 uOrigin;
        varying vec3 vWPos;
        ${o.fx || o.wind ? 'varying vec2 vFx;' : ''}
        ${o.fHead ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${o.fMap ?? ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 wN = inverseTransformDirection(normal, viewMatrix);
        ${o.fx ? `{ float e = vFx.x; float on = e > 1.0 ? (e - 1.0) : max(e, 0.0) * uNight; totalEmissiveRadiance += diffuseColor.rgb * on * 2.6;
          if (e < 0.0) { roughnessFactor = 0.15; totalEmissiveRadiance += vec3(1.0, 0.6, 0.26) * -e * uNight * 1.7; } }` : ''}
        ${o.fSurface ?? ''}
        { // снег ложится на верхние грани, дождь темнит и делает глянцевым
          float up = smoothstep(0.35, 0.8, wN.y);
          float sn = uSnow * up * smoothstep(0.15, 0.6, texture2D(uNoise, (vWPos.xz + uOrigin) / 16.0).g + uSnow * 0.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), sn * 0.85);
          diffuseColor.rgb *= 1.0 - 0.28 * uWet;
          roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, uWet);
          if (uCaustics > 0.0) {
            vec2 cp = (vWPos.xz + uOrigin) / 16.0;
            float ca = texture2D(uNoise, cp + uTime * 0.02).g + texture2D(uNoise, cp * 1.5 - uTime * 0.025).g;
            totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - abs(ca - 1.0), 14.0) * uCaustics * max(wN.y, 0.0) * 1.6;
          }
        }`)
      .replace('#include <fog_fragment>', FOG_FRAG);
  };
  return mat;
}

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

/** Дома, камни, заборы — вся твёрдая геометрия с цветом в вершинах */
export const solidMat = patch(std({ vertexColors: true, roughness: 0.86, metalness: 0 }), { fx: true });
/** То же, но со вращающимися частями: мельницы, ветряки, качалки */
export const spinMat = patch(std({ vertexColors: true, roughness: 0.8 }), { fx: true, spin: true });
/** Металл и глянец: цистерны, яхты, техника */
export const glossMat = patch(std({ vertexColors: true, roughness: 0.32, metalness: 0.25 }), { fx: true });

/** Игрушечный пластик для огромных рук, пончиков и мишек: мягкий блик без металла */
export const toyMat = patch(std({ vertexColors: true, roughness: 0.48, metalness: 0 }), { fx: true });

/** Листва: карточки с листьями, мягкие нормали, просвет солнца сквозь крону */
export const foliageMat = patch(std({ vertexColors: true, map: leafAtlas(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 }), {
  wind: true,
  fMap: `{ vec2 tx = vMapUv * vec2(textureSize(map, 0)); float mip = max(0.0, 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))))); diffuseColor.a *= 1.0 + mip * 0.28; }`,
  fSurface: `
    vec3 fv = normalize(vWPos - cameraPosition);
    float back = pow(max(dot(fv, uSunDir), 0.0), 3.0);
    totalEmissiveRadiance += diffuseColor.rgb * uSunColor * (back * 0.5 + 0.05) * vFx.x;`,
});

/** Небоскрёбы: сетка окон считается в шейдере, поэтому город почти ничего не стоит видеокарте */
export const towerMat = patch(std({ vertexColors: true, roughness: 0.7, metalness: 0 }), {
  fx: true,
  vHead: 'varying vec3 vBP; varying vec3 vBN; flat varying float vSeed;',
  vBegin: `
    vec3 bs = vec3(1.0); vSeed = 0.0;
    #ifdef USE_INSTANCING
      bs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vSeed = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 43758.5453);
    #endif
    vBP = position * bs; vBN = normal;`,
  fHead: 'varying vec3 vBP; varying vec3 vBN; flat varying float vSeed; float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
  fSurface: `
    if (vFx.y > 0.0 && abs(vBN.y) < 0.5) {
      float hor = abs(vBN.x) > abs(vBN.z) ? vBP.z : vBP.x;
      float style = floor(vSeed * 3.0);
      vec2 cell = style < 1.0 ? vec2(3.2, 3.6) : style < 2.0 ? vec2(1.9, 3.6) : vec2(5.4, 3.6);
      vec2 g = vec2(hor, vBP.y) / cell; vec2 id = floor(g); vec2 f = fract(g);
      float px = max(fwidth(g.x), fwidth(g.y));
      vec2 m = style > 1.5 ? vec2(0.02, 0.24) : vec2(0.15, 0.17);
      float win = smoothstep(m.x, m.x + px + 0.01, f.x) * smoothstep(m.x, m.x + px + 0.01, 1.0 - f.x) * smoothstep(m.y, m.y + px + 0.01, f.y) * smoothstep(m.y * 0.5, m.y * 0.5 + px + 0.01, 1.0 - f.y);
      win = mix(win, 0.55, smoothstep(0.35, 0.9, px));
      float r = h21(id + floor(vSeed * 97.0) + floor(vBN.xz * 3.0 + 0.5));
      float lit = step(0.56, r) * (0.35 + 0.65 * fract(r * 17.3));
      lit = mix(lit, 0.24, smoothstep(0.35, 0.9, px));
      vec3 warm = mix(vec3(1.0, 0.62, 0.27), vec3(0.72, 0.86, 1.0), step(0.72, fract(r * 7.7 + vSeed)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.075, 0.1), win * 0.9);
      roughnessFactor = mix(roughnessFactor, 0.12, win);
      metalnessFactor = mix(metalnessFactor, 0.35, win);
      // вблизи в окне видны рама, шторы и свет люстры, издалека остаётся просто огонёк
      vec2 q = clamp((f - m) / (1.0 - 2.0 * m), 0.0, 1.0); float near = 1.0 - smoothstep(0.02, 0.09, px), hc = fract(r * 41.0);
      float frame = max(1.0 - smoothstep(0.012, 0.012 + px, abs(q.x - 0.5)), 1.0 - smoothstep(0.012, 0.012 + px, abs(q.y - 0.68)));
      float curtain = hc > 0.35 ? smoothstep(0.17 + hc * 0.16, 0.14 + hc * 0.16, min(q.x, 1.0 - q.x)) * (0.75 + 0.25 * sin(q.x * 90.0)) : 0.0;
      float room = mix(0.42, 1.0, smoothstep(1.1, 0.15, length((q - vec2(0.5, 0.92)) * vec2(0.8, 1.0))));
      room *= hc < 0.2 ? 1.0 - 0.7 * step(q.y, 0.3 + 0.18 * step(0.5, fract(q.x * 2.3 + hc * 9.0))) : 1.0;
      lit *= mix(1.0, room * (1.0 - 0.55 * curtain) * (1.0 - 0.85 * frame), near);
      totalEmissiveRadiance += warm * win * lit * uNight * mix(2.1, 1.7, near) * vFx.y;
    }`,
});

/** Земля: крупные пятна, мелкая фактура, мокрый песок и пена у кромки воды */
export const terrainMat = patch(std({ vertexColors: true, roughness: 0.95 }), {
  vHead: 'attribute vec3 aGround; varying vec3 vG;',
  vBegin: 'vG = aGround;',
  fHead: 'varying vec3 vG;',
  fMap: `
    vec4 tn1 = texture2D(uNoise, vG.xy / 40.0);
    vec4 tn2 = texture2D(uNoise, vG.xy / 8.0);
    vec4 tn3 = texture2D(uNoise, vG.xy / 160.0);
    float near = 1.0 - smoothstep(30.0, 160.0, vFogDepth);
    diffuseColor.rgb *= 0.72 + 0.34 * tn3.r + 0.24 * tn1.g + (tn2.a - 0.5) * 0.3 * near;`,
  fSurface: `
    { float h1 = texture2D(uNoise, vG.xy / 8.0).g, hx = texture2D(uNoise, (vG.xy + vec2(0.12, 0.0)) / 8.0).g, hz = texture2D(uNoise, (vG.xy + vec2(0.0, 0.12)) / 8.0).g;
      vec3 bn = normalize(wN + vec3(h1 - hx, 0.0, h1 - hz) * 3.4 * vG.z * near);
      normal = normalize((viewMatrix * vec4(bn, 0.0)).xyz);
      // мокрый берег и прибой
      float wave = sin(uTime * 0.7 + tn1.r * 7.0) * 0.16 + 0.12;
      float wetS = 1.0 - smoothstep(0.35, 1.0, vWPos.y);
      diffuseColor.rgb *= 1.0 - 0.38 * wetS;
      roughnessFactor = mix(roughnessFactor, 0.3, wetS);
      totalEmissiveRadiance += diffuseColor.rgb * uLampC * lampPool(vG.x, vG.y, 7.5) * 1.2;
      float foam = smoothstep(0.30, 0.0, abs(vWPos.y - wave - 0.1)) * smoothstep(0.35, 0.6, tn2.g + 0.18);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), foam * step(-2.0, vWPos.y));
    }`,
});

/** Полотно дороги: асфальт, грунт, брусчатка и светящееся покрытие в одном шейдере, с плавными переходами */
export const roadMat = patch(std({ roughness: 0.92, metalness: 0 }), {
  vHead: 'attribute vec4 aSurf; attribute vec4 aMeta; attribute vec3 aTone; attribute vec3 aEdge; varying vec4 vSurf; varying vec4 vMeta; varying vec3 vTone; varying vec3 vEdge;',
  vBegin: 'vSurf = aSurf; vMeta = aMeta; vTone = aTone; vEdge = aEdge;',
  fHead: `varying vec4 vSurf; varying vec4 vMeta; varying vec3 vTone; varying vec3 vEdge; float rdRough; float rdPud; vec3 rdGlow; vec3 rdBump;
    float band(float d, float w, float px){ return clamp((w - abs(d)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / px); }`,
  fMap: `
    float ru = vMeta.x, rs = vMeta.y, hw = vMeta.z;
    vec2 rp = vec2(ru, rs);
    vec4 n1 = texture2D(uNoise, rp / 8.0), n2 = texture2D(uNoise, rp / 40.0), n3 = texture2D(uNoise, rp / 2.0);
    float pu = fwidth(ru) + 1e-4, ps = fwidth(rs) + 1e-4;
    float wide = step(6.0, hw);
    float laneC = wide > 0.5 && abs(ru) > 3.9 ? 5.75 : 1.95;
    float track = exp(-pow((abs(abs(ru) - laneC) - 0.78) / 0.36, 2.0));
    // асфальт
    vec3 asp = vTone * (0.78 + 0.3 * n2.r + 0.24 * (n3.a - 0.5) + 0.1 * n1.g) * (1.0 - 0.16 * track);
    float crack = smoothstep(0.018, 0.0, abs(n2.g - 0.5)) * smoothstep(0.55, 0.75, n2.b);
    asp *= 1.0 - 0.45 * crack;
    asp = mix(asp, vTone * 0.72, smoothstep(0.7, 0.72, n2.b) * 0.5);
    // разметка
    float worn = smoothstep(0.12, 0.5, n1.g * 0.7 + n3.a * 0.45) * 0.88;
    float mark = band(abs(ru) - (hw - 0.42), 0.075, pu);
    float dash = smoothstep(0.0, ps, mod(rs, 10.0)) * smoothstep(4.0 + ps, 4.0, mod(rs, 10.0));
    dash = mix(dash, 0.4, smoothstep(3.0, 9.0, ps));
    mark = max(mark, wide > 0.5 ? max(band(abs(ru) - 0.16, 0.06, pu), band(abs(ru) - 3.9, 0.07, pu) * dash) : band(ru, 0.07, pu) * dash);
    asp = mix(asp, vec3(0.82, 0.81, 0.77), mark * worn * vSurf.w);
    // грунт
    float rut = exp(-pow((abs(ru - 1.95) - 0.8) / 0.4, 2.0)) + exp(-pow((abs(ru + 1.95) - 0.8) / 0.4, 2.0));
    vec3 dirt = vTone * (0.7 + 0.5 * n2.r + 0.3 * n1.g + 0.25 * (n3.a - 0.5)) * (1.0 - 0.2 * rut);
    // брусчатка
    vec2 cg = vec2(ru * 3.4, rs * 5.0); cg.x += 0.5 * mod(floor(cg.y), 2.0);
    vec2 cf = abs(fract(cg) - 0.5); float cid = fract(sin(dot(mod(floor(cg), 800.0), vec2(12.98, 78.23))) * 43758.5);
    float far = smoothstep(0.25, 0.9, max(pu * 3.4, ps * 5.0));
    float stone = mix(smoothstep(0.5, 0.36, max(cf.x, cf.y)), 0.8, far);
    vec3 cob = vTone * mix(0.42, 0.85 + 0.35 * mix(cid, 0.5, far), stone) * (0.85 + 0.3 * n2.r);
    // светящаяся трасса будущего
    vec2 hg = vec2(ru / 1.6, rs / 5.0); vec2 hf = abs(fract(hg) - 0.5);
    float seam = max(smoothstep(0.5 - 0.02 - pu * 0.6, 0.5, hf.x), smoothstep(0.5 - 0.008 - ps * 0.2, 0.5, hf.y));
    vec3 glw = vTone * (0.8 + 0.4 * n2.r) * (1.0 - 0.45 * seam);
    float chev = fract((rs - abs(abs(ru) - 1.95) * 1.2) / 20.0 - uTime * 0.9);
    float arrow = smoothstep(0.022, 0.012, abs(chev - 0.5)) * step(abs(abs(ru) - 1.95), 0.75) * smoothstep(1.2, 0.2, ps * 0.4);
    float strip = band(abs(ru) - (hw - 0.3), 0.1, pu) + band(ru, 0.05, pu) * 0.8;
    rdGlow = (vec3(0.18, 0.95, 0.88) * strip * 1.9 + vec3(0.2, 0.9, 0.85) * arrow * 0.7) * vSurf.z;

    float wA = max(0.0, 1.0 - vSurf.x - vSurf.y - vSurf.z);
    diffuseColor.rgb = asp * wA + dirt * vSurf.x + cob * vSurf.y + glw * vSurf.z;
    float ed = smoothstep(hw - 1.0, hw + 0.25, abs(ru) + (n1.g - 0.5) * 1.7 + (n2.r - 0.5) * 1.2) * vMeta.w;
    diffuseColor.rgb = mix(diffuseColor.rgb, vEdge * (0.75 + 0.5 * n1.g), ed);
    rdPud = smoothstep(0.5, 0.66, n2.r + 0.12 * track) * uWet * (1.0 - ed * 0.7);
    diffuseColor.rgb *= 1.0 - 0.3 * uWet - 0.25 * rdPud;
    rdRough = mix(0.9 * wA + vSurf.x + 0.62 * vSurf.y + 0.3 * vSurf.z, 1.0, ed);
    rdRough = mix(rdRough, 0.42, uWet * 0.7); rdRough = mix(rdRough, 0.03, rdPud);
    float bk = (0.26 * wA + 1.0 * vSurf.x) * (1.0 - rdPud) * (1.0 - smoothstep(12.0, 60.0, vFogDepth));
    rdBump = vec3(n3.a - texture2D(uNoise, (rp + vec2(0.03, 0.0)) / 2.0).a, stone * vSurf.y * (1.0 - far), n3.a - texture2D(uNoise, (rp + vec2(0.0, 0.03)) / 2.0).a) * vec3(bk, 1.0, bk);`,
  fSurface: `
    roughnessFactor = rdRough;
    totalEmissiveRadiance += rdGlow + diffuseColor.rgb * uLampC * lampPool(ru, rs, hw - 0.6) * 2.6 * (1.0 - vSurf.z * 0.6);
    vec3 bn = normalize(wN + vec3(rdBump.x, 0.0, rdBump.z) * 0.9);
    normal = normalize((viewMatrix * vec4(bn, 0.0)).xyz);`,
});

/** Бетон и сталь мостов, тоннелей, отбойников — с собственными UV-полосами ламп */
export const structMat = patch(std({ vertexColors: true, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide }), { fx: true });

export const grassMat = patch(std({ roughness: 0.95, side: THREE.DoubleSide }), {
  vHead: 'attribute float aTip; attribute vec3 aTint; varying float vTip; varying vec3 vTint;',
  vBegin: `
    vTip = aTip; vTint = aTint;
    { vec3 gp = instanceMatrix[3].xyz; vec4 gw = modelMatrix * vec4(gp, 1.0);
      float gd = distance(gw.xyz, cameraPosition);
      transformed *= 1.0 - smoothstep(75.0, 125.0, gd + fract(gp.x * 7.31) * 30.0);
      float gph = dot(gp.xz, vec2(0.13, 0.09)) + uTime * 1.9;
      float gb = (sin(gph) * 0.6 + sin(gph * 2.3 + gp.x) * 0.3 + 0.35) * uWind * aTip * aTip * 0.22;
      transformed.x += gb; transformed.z += gb * 0.6; }`,
  fHead: 'varying float vTip; varying vec3 vTint;',
  fMap: 'diffuseColor.rgb = vTint * mix(0.55, 1.25, vTip);',
  fSurface: `
    normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    { vec3 fv = normalize(vWPos - cameraPosition); totalEmissiveRadiance += diffuseColor.rgb * uSunColor * pow(max(dot(fv, uSunDir), 0.0), 3.0) * 0.45 * vTip; }`,
});
