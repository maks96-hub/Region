/* Шейдеры сцены: Земля, атмосфера, небо, океан, маршруты */

export const earthVert = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP;
void main(){
  vUv = uv;
  mat3 m = mat3(modelMatrix);
  vN = normalize(m * normal);
  vE = normalize(m * normalize(cross(vec3(0.,1.,0.), normal) + vec3(1e-5)));
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export const earthFrag = /* glsl */ `
uniform sampler2D tDay, tNight, tClouds, tSurface;
uniform vec3 uSun; uniform float uNet, uTime, uDetail;
varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP;

/* картинки приходят строками сверху вниз, поэтому широту переворачиваем при чтении */
vec4 at(sampler2D t, vec2 p){ return texture2D(t, vec2(p.x, 1. - p.y)); }

float grid(vec2 uv, float step){
  vec2 g = vec2(uv.x * 360., uv.y * 180.) / step;
  vec2 w = fwidth(g); w.x = min(w.x, .5);
  vec2 l = 1. - smoothstep(vec2(0.), w * 1.2, abs(fract(g - .5) - .5));
  float polar = smoothstep(.03, .12, uv.y) * smoothstep(.97, .88, uv.y);
  return max(l.x * polar, l.y);
}

void main(){
  vec3 N = normalize(vN), E = normalize(vE), Nn = cross(N, E);
  vec3 V = normalize(cameraPosition - vP), S = normalize(uSun);
  vec3 surf = at(tSurface, vUv).rgb;
  float water = smoothstep(.35, .7, surf.b);
  vec2 rel = (surf.rg * 2. - 1.) * (1. - water);
  vec3 Nb = normalize(N + (E * rel.x + Nn * rel.y) * mix(.42, .7, uNet));

  float mu = dot(N, S);
  float nv = max(dot(N, V), 0.);
  vec3 alb = at(tDay, vUv).rgb;
  float lum = dot(alb, vec3(.3, .55, .15));
  /* огни городов читаем только там, где они видны: на ночной стороне и на глобусе сети */
  vec2 gx = dFdx(vUv), gy = dFdy(vUv);
  float n = 0.;
  if (mu < .13 || uNet > .001) n = textureGrad(tNight, vec2(vUv.x, 1. - vUv.y), vec2(gx.x, -gx.y), vec2(gy.x, -gy.y)).r;
  vec3 col = vec3(0.);

  /* живая планета; на глобусе сети её не видно, поэтому там эта часть не считается */
  if (uNet < .999) {
  float day = smoothstep(-.1, .3, mu);

  /* облака: лёгкий параллакс по взгляду и тень в сторону от солнца */
  vec2 drift = vec2(uTime * .00012, 0.);
  vec2 toUv = vec2(1. / (6.2832 * max(sqrt(1. - pow(vUv.y * 2. - 1., 2.)), .25)), 1. / 3.1416);
  vec2 par = vec2(dot(V, E), dot(V, Nn)) * toUv * .006;
  float cl = at(tClouds, vUv - par + drift).r;
  float sh = uDetail > .5 ? at(tClouds, vUv + vec2(dot(S, E), dot(S, Nn)) * toUv * .014 + drift).r : cl;
  cl = smoothstep(.04, .92, cl);

  vec3 land = mix(vec3(lum), alb, 1.18) * 1.35;
  vec3 sea = vec3(.0035, .017, .046) + alb * .42;
  vec3 base = mix(land, sea, water);

  float diff = max((dot(Nb, S) + .05) / 1.05, 0.);
  vec3 sunC = mix(vec3(1., .62, .40), vec3(1., .965, .91), smoothstep(.0, .36, mu));
  col = base * diff * sunC * 2.5 * (1. - sh * .55);

  if (water * day > 0.) {
    float nh = max(dot(N, normalize(S + V)), 0.);
    float sp = pow(nh, 90.) * .9 + pow(nh, 14.) * .07;
    col += sunC * sp * water * day * (1. - cl) * 1.1;
  }

  vec3 cloudLit = vec3(.93, .96, 1.) * (max(mu, 0.) * 1.75 + .02) * sunC;
  col = mix(col, cloudLit, cl * .92 * smoothstep(-.12, .12, mu));

  /* города на ночной стороне */
  float dark = 1. - smoothstep(-.16, .12, mu);
  col += vec3(1., .66, .34) * (n * n * 2.6 + n * .5) * dark * (1. - cl * .65);
  col += (alb + .02) * vec3(.32, .55, 1.) * .075 * dark;

  /* дымка атмосферы у края диска */
  float rim = pow(1. - nv, 2.6);
  col += vec3(.16, .40, 1.) * rim * smoothstep(-.18, .45, mu) * 1.15;
  col = mix(col, col * vec3(1.15, .86, .7), exp(-pow(mu * 6., 2.)) * .3);
  }

  /* режим «центр управления»: спокойная тёмная карта */
  if (uNet > .001) {
    float sha = .62 + .38 * smoothstep(-.6, .7, mu);
    float relief = 1. + dot(vec2(rel.x, rel.y), vec2(-.8, .6)) * 1.5;
    vec3 seaN = vec3(.0052, .0135, .036);
    vec3 landN = vec3(.021, .042, .088) * (.62 + lum * 2.1) * relief;
    vec3 c = mix(landN, seaN, water) * sha * 1.25;
    float shore = texture2D(tSurface, vec2(vUv.x, 1. - vUv.y), 1.).b;
    float edge = smoothstep(.42, .0, abs(shore - .5)) * clamp(fwidth(shore) * 6., 0., 1.) * smoothstep(.12, .4, nv);
    c += vec3(.07, .15, .36) * edge * .7;
    c += vec3(.05, .10, .24) * grid(vUv, 15.) * .30 * smoothstep(.1, .5, nv);
    c += vec3(.62, .74, 1.) * (n * n * .9 + n * .22) * .95;
    c += vec3(.10, .27, .80) * pow(1. - nv, 3.2) * (.35 + .65 * smoothstep(-.5, .8, mu)) * .62;
    col = mix(col, c, uNet);
  }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const atmoVert = /* glsl */ `
varying vec3 vP;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`

/* Свечение считается по расстоянию от луча зрения до поверхности, поэтому край тонкий и мягкий */
export const atmoFrag = /* glsl */ `
uniform vec3 uCenter, uSun; uniform float uR, uOuter, uNet; varying vec3 vP;
void main(){
  vec3 d = normalize(vP - cameraPosition), oc = uCenter - cameraPosition;
  float t = dot(oc, d);
  vec3 p = cameraPosition + d * t - uCenter;
  float dist = length(p) / uR;
  float h = (dist - 1.) / (uOuter - 1.);
  if (h > 1.) discard;
  float mu = dot(p / (dist * uR), normalize(uSun));
  float a = h < 0. ? exp(h * 46.) : exp(-h * 11.) * .85 + exp(-h * 3.4) * .17;
  a *= smoothstep(1., .55, h);
  float lit = mix(smoothstep(-.42, .55, mu), .28 + .5 * smoothstep(-.6, .8, mu), uNet);
  vec3 c = mix(vec3(.95, .42, .2), vec3(.20, .48, 1.), smoothstep(-.28, .22, mu + h * .35));
  c = mix(c, vec3(.13, .32, .95), uNet);
  gl_FragColor = vec4(c * a * lit * mix(1.4, .5, uNet), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const skyFrag = /* glsl */ `
uniform vec3 uTop, uHaze; varying vec3 vP;
void main(){
  float e = max(normalize(vP - cameraPosition).y, 0.);
  vec3 c = mix(uTop, uHaze, exp(-e * 9.) * .55);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`

export const hazeVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
export const hazeFrag = /* glsl */ `
uniform vec3 uHaze; uniform float uAlpha; varying vec2 vUv;
void main(){
  float y = vUv.y;
  float a = exp(-y * 7.5) * .96 * smoothstep(1., .6, y);
  gl_FragColor = vec4(uHaze, a * uAlpha);
  #include <colorspace_fragment>
}`

export const starsVert = /* glsl */ `
attribute float aSize; attribute float aGlow; varying float vA; uniform float uDpr;
void main(){ vA = aGlow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = aSize * uDpr; }`
export const starsFrag = /* glsl */ `
varying float vA; uniform float uAlpha;
void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(.8, .88, 1., smoothstep(1., .1, d) * vA * uAlpha); }`

export const oceanVert = /* glsl */ `
uniform mat4 uTexMatrix; varying vec4 vMirror; varying vec3 vP;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vMirror = uTexMatrix * w;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export const oceanFrag = /* glsl */ `
uniform sampler2D tMirror, tWaves; uniform float uTime, uShipLen, uFade;
uniform vec3 uSun, uHaze; uniform vec2 uShipPos, uShipDir;
varying vec4 vMirror; varying vec3 vP;

vec3 wave(vec2 p){ return texture2D(tWaves, vec2(p.x, -p.y)).xyz * 2. - 1.; }
vec3 waveIn(vec2 p, vec2 dx, vec2 dy){ return textureGrad(tWaves, vec2(p.x, -p.y), vec2(dx.x, -dx.y), vec2(dy.x, -dy.y)).xyz * 2. - 1.; }

void main(){
  vec3 toCam = cameraPosition - vP; float dist = length(toCam); vec3 V = toCam / dist;
  /* вода бежит навстречу корпусу, поэтому судно «идёт», оставаясь в кадре */
  vec2 p = vP.xz + uShipDir * uTime * .16;
  vec2 q = vP.xz;
  float far = clamp(dist / 120., 0., 1.);
  vec3 a = wave(p * .021 + vec2(uTime * .0011, -uTime * .0008));
  vec3 b = wave(p.yx * .083 + vec2(-uTime * .0042, uTime * .0031));
  vec3 c = wave(p * .33 + vec2(uTime * .013, uTime * .009));
  vec3 d = wave(p.yx * 1.21 + vec2(-uTime * .021, uTime * .034));
  vec2 slope = a.xy * .26 + b.xy * .34 + c.xy * .30 * (1. - far * .5) + d.xy * .22 * (1. - far);
  slope *= mix(.52, .2, far);
  vec3 N = normalize(vec3(slope.x, 1., slope.y));

  float nv = max(dot(N, V), .02);
  float F = .02 + .98 * pow(1. - nv, 5.);
  F = mix(F, min(F, .62), .75);

  vec2 uv = vMirror.xy / vMirror.w;
  uv += slope * vec2(.10, .30) * mix(1., .55, far);
  uv.y = max(uv.y, .002);
  vec3 refl = texture2D(tMirror, clamp(uv, .002, .998)).rgb;
  refl = mix(refl, texture2D(tMirror, clamp(uv + slope.yx * vec2(.02, .12), .002, .998)).rgb, .45);
  refl *= mix(.62, 1., far);

  vec3 deep = vec3(.0035, .0105, .023);
  vec3 lift = vec3(.007, .028, .052) * smoothstep(-.2, .9, b.z * .6 + a.z * .4) * 1.2;
  vec3 col = mix(deep + lift, refl, F);

  vec3 H = normalize(normalize(uSun) + V);
  float s = max(dot(N, H), 0.);
  col += vec3(1., .86, .68) * (pow(s, 420.) * 2.2 + pow(s, 60.) * .035);

  /* след судна: координаты вдоль и поперёк корпуса, в долях длины */
  vec2 r = (q - uShipPos) / uShipLen;
  float x = dot(r, uShipDir), y = abs(dot(r, vec2(-uShipDir.y, uShipDir.x)));
  float back = max(-.49 - x, 0.);
  float trail = step(x, -.485) * smoothstep(.052 + back * .07, .012, y) * exp(-back * 1.5);
  float beam = x > .27 ? .07 * (1. - pow((x - .27) / .225, 1.9)) : .07;
  float side = smoothstep(.020, .0, abs(y - beam)) * step(abs(x), .5) * (.30 + .7 * smoothstep(.2, .49, x));
  float ahead = .50 - x;
  float arm = smoothstep(.016 + ahead * .02, .0, abs(y - ahead * .27 - .004)) * step(0., ahead) * exp(-ahead * 2.6);
  /* рисунок пены читаем только там, где пена есть: это узкая полоса у корпуса */
  vec2 px = dFdx(p), py = dFdy(p);
  if (trail + side + arm > 0.) {
    float n1 = waveIn(p * .55, px * .55, py * .55).z * .5 + .5, n2 = waveIn(p.yx * 1.7 + 3.1, px.yx * 1.7, py.yx * 1.7).z * .5 + .5;
    float tex = smoothstep(.34, .82, n1 * .55 + n2 * .6);
    float foam = clamp(trail * (.35 + tex) + side * (.35 + tex * .9) + arm * tex * .9, 0., 1.);
    vec3 foamC = vec3(.30, .36, .45) * (.35 + .65 * max(uSun.y, 0.));
    col = mix(col, foamC, foam * .85);
  }

  float fog = 1. - exp(-pow(dist / 105., 1.7));
  gl_FragColor = vec4(col, uFade);
  #include <tonemapping_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, fog * .97);
  #include <colorspace_fragment>
}`

/* все маршруты лежат в одном объекте, у каждой вершины есть номер маршрута */
export const laneVert = (n: number) => /* glsl */ `
attribute float aLane; uniform vec3 uColors[${n}]; uniform vec4 uLanes[${n}];
varying float vT; varying float vFace; flat varying vec3 vColor; flat varying vec4 vLane;
void main(){
  vT = uv.x;
  int i = int(aLane + .5);
  vColor = uColors[i]; vLane = uLanes[i];
  vec4 w = modelMatrix * vec4(position, 1.);
  vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  vFace = dot(normalize(w.xyz - c), normalize(cameraPosition - w.xyz));
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const laneFrag = /* glsl */ `
uniform float uTime, uReveal, uNet;
varying float vT; varying float vFace; flat varying vec3 vColor; flat varying vec4 vLane;
void main(){
  float uSpeed = vLane.x, uOffset = vLane.y, uPulses = vLane.z, uFocus = vLane.w;
  if (vT > uReveal) discard;
  float f = fract(vT * uPulses - uTime * uSpeed + uOffset);
  float head = pow(f, 40.) + pow(f, 7.) * .3;
  float base = mix(.20, .22, uNet);
  float vis = smoothstep(-.02, .22, vFace);
  float k = (base + head * 1.25) * vis * mix(1., uFocus, uNet);
  gl_FragColor = vec4(vColor * k + vec3(1.) * head * .55 * vis * mix(1., uFocus, uNet), 1.);
  #include <colorspace_fragment>
}`

export const hubVert = /* glsl */ `
attribute float aMajor; attribute float aSeed; varying float vM; varying float vF; varying float vS; uniform float uDpr, uScale;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.); vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  vF = dot(normalize(w.xyz - c), normalize(cameraPosition - w.xyz)); vM = aMajor; vS = aSeed;
  gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = mix(7., 26., aMajor) * uDpr * uScale;
}`
export const hubFrag = /* glsl */ `
varying float vM; varying float vF; varying float vS; uniform float uTime, uIntro;
void main(){
  float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
  float core = smoothstep(mix(.55, .17, vM), mix(.2, .10, vM), d);
  float t = fract(uTime * .28 + vS);
  float ring = vM * smoothstep(.09, .0, abs(d - t * .95)) * (1. - t) * .55;
  float glow = vM * exp(-d * 5.) * .55;
  float a = (core + ring + glow) * smoothstep(.02, .25, vF) * uIntro;
  gl_FragColor = vec4(mix(vec3(.55, .72, 1.), vec3(.86, .93, 1.), core), a);
}`

/* огни судна: квадрат вокруг точки, всегда лицом к камере */
export const lampVert = /* glsl */ `
attribute vec3 aCorner, aTint; varying vec2 vUv; varying vec3 vTint;
void main(){
  vUv = aCorner.xy + .5; vTint = aTint;
  vec4 m = modelViewMatrix * vec4(position, 1.);
  m.xy += aCorner.xy * aCorner.z * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * m;
}`
export const lampFrag = /* glsl */ `
uniform sampler2D tMap; varying vec2 vUv; varying vec3 vTint;
void main(){
  vec4 t = texture2D(tMap, vUv);
  gl_FragColor = vec4(vTint * t.rgb, t.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
