/** Shared GLSL: one analytic sky used by the dome, the water and the environment map. */
export const skyChunk = /* glsl */ `
uniform vec3 uSun;
uniform float uDusk;

vec3 skyColor(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 zenith  = mix(vec3(0.085, 0.215, 0.420), vec3(0.018, 0.040, 0.105), uDusk);
  vec3 middle  = mix(vec3(0.330, 0.520, 0.660), vec3(0.150, 0.170, 0.300), uDusk);
  vec3 horizon = mix(vec3(0.900, 0.745, 0.570), vec3(0.640, 0.330, 0.230), uDusk);
  float sunSide = 0.5 + 0.5 * dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSun.x, 0.0, uSun.z)));
  horizon = mix(horizon * mix(vec3(0.80, 0.90, 1.04), vec3(0.50, 0.56, 0.86), uDusk), horizon, pow(sunSide, 1.6));
  vec3 c = mix(horizon, middle, 1.0 - exp(-h * 7.0));
  c = mix(c, zenith, 1.0 - exp(-h * 2.1));
  float s = max(dot(d, uSun), 0.0);
  vec3 glow = mix(vec3(1.0, 0.74, 0.44), vec3(1.0, 0.46, 0.22), uDusk);
  c += glow * (pow(s, 5.0) * 0.20 + pow(s, 48.0) * 0.38);
  return c;
}
`

export const domeVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
}
`

export const domeFragment = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform sampler2D uNoise;
uniform float uTime;
uniform float uClouds;
${skyChunk}
float fbm(vec2 p) {
  float a = texture2D(uNoise, p).g * 0.62;
  a += texture2D(uNoise, p * 2.3 + 0.37).g * 0.25;
  a += texture2D(uNoise, p * 5.1 + 0.11).b * 0.13;
  return a;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyColor(d);
  float s = max(dot(d, uSun), 0.0);
  if (uClouds > 0.5 && d.y > 0.004) {
    vec2 p = d.xz / (d.y + 0.16);
    vec2 q = p * vec2(0.085, 0.15) + vec2(uTime * 0.0011, 0.0);
    float n = fbm(q);
    float n2 = fbm(q + uSun.xz * 0.012);
    float m = smoothstep(0.49, 0.70, n) * smoothstep(0.004, 0.09, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y) * 0.6);
    vec3 lit = mix(vec3(1.02, 0.95, 0.87), vec3(0.98, 0.50, 0.34), uDusk);
    vec3 shade = mix(vec3(0.60, 0.67, 0.75), vec3(0.18, 0.15, 0.26), uDusk);
    float l = clamp(0.62 + (n - n2) * 7.0 + pow(s, 3.0) * 0.4, 0.0, 1.0);
    c = mix(c, mix(shade, lit, l), m * 0.72);
  }
  vec3 disc = mix(vec3(1.0, 0.88, 0.68), vec3(1.0, 0.56, 0.28), uDusk);
  c += disc * smoothstep(0.99935, 0.99985, s) * 9.0;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export const waterVertex = /* glsl */ `
uniform float uTime;
uniform float uTravel;
uniform mat4 uTexMatrix;
varying vec3 vWorld;
varying vec2 vSea;
varying vec4 vProj;
varying float vCrest;
varying vec2 vSlope;

void wave(vec2 dir, float len, float amp, float speed, vec2 p, inout vec3 o, inout vec2 slope) {
  float k = 6.28318 / len;
  float f = k * dot(dir, p) + uTime * speed;
  o.xz += dir * cos(f) * amp * 0.7;
  o.y += sin(f) * amp;
  slope += dir * k * amp * cos(f);
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec2 p = w.xz + vec2(uTravel, 0.0);
  float dist = length(w.xz - cameraPosition.xz);
  float fade = 1.0 / (1.0 + dist * dist * 0.00045);
  vec3 o = vec3(0.0);
  vec2 s = vec2(0.0);
  wave(normalize(vec2(1.0, 0.35)), 9.0, 0.050, 1.10, p, o, s);
  wave(normalize(vec2(0.6, 1.0)), 5.6, 0.034, 1.45, p, o, s);
  wave(normalize(vec2(-0.4, 1.0)), 3.7, 0.020, 1.90, p, o, s);
  wave(normalize(vec2(1.0, -0.7)), 2.3, 0.012, 2.40, p, o, s);
  w.xyz += o * fade;
  vCrest = o.y * fade;
  vSlope = s * fade;
  vWorld = w.xyz;
  vSea = p;
  vProj = uTexMatrix * vec4(w.xyz, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const waterFragment = /* glsl */ `
precision highp float;
uniform sampler2D uNormalMap;
uniform sampler2D uNoise;
uniform sampler2D uWake;
uniform sampler2D uMirror;
uniform float uHasMirror;
uniform float uTime;
uniform float uTravel;
uniform vec4 uWakeRect; // x0, x1, halfWidth, strength
varying vec3 vWorld;
varying vec2 vSea;
varying vec4 vProj;
varying float vCrest;
varying vec2 vSlope;
${skyChunk}

vec2 nrm(vec2 uv) { return texture2D(uNormalMap, uv).xy * 2.0 - 1.0; }

void main() {
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float far = smoothstep(18.0, 150.0, dist);

  vec2 n = nrm(vSea * 0.150 + uTime * vec2(0.012, 0.007)) * 0.55;
  n += nrm(vSea.yx * 0.062 - uTime * vec2(0.006, 0.009)) * 0.60;
  n += nrm(vSea * 0.021 + uTime * vec2(0.003, -0.002)) * 0.50;
  n += nrm(vSea * 0.47 + uTime * vec2(-0.03, 0.021)) * 0.34 * (1.0 - far);
  float calm = mix(0.155, 0.10, far);
  vec3 N = normalize(vec3(-vSlope.x * 0.9 + n.x * calm, 1.0, -vSlope.y * 0.9 + n.y * calm));

  // wake: r = foam, g = aerated water
  vec2 wuv = vec2((vWorld.x - uWakeRect.x) / (uWakeRect.y - uWakeRect.x), 0.5 - vWorld.z / (2.0 * uWakeRect.z));
  vec2 inside = step(vec2(0.0), wuv) * step(wuv, vec2(1.0));
  vec3 wake = texture2D(uWake, wuv + n * 0.0016).rgb * inside.x * inside.y;
  float lace = texture2D(uNoise, vSea * vec2(0.115, 0.21)).r;
  float fine = texture2D(uNoise, vSea * 0.43 + 0.3).r;
  float foam = clamp((wake.r * 1.35 - 0.12) * (0.25 + lace * 0.95 + fine * 0.40), 0.0, 1.0) * uWakeRect.w;

  // Fresnel on a flattened normal keeps the surface smooth instead of patchy.
  vec3 Nf = normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.62));
  float ndv = max(dot(Nf, V), 0.0);
  float F = 0.022 + 0.978 * pow(1.0 - ndv, 5.0);
  F *= mix(0.82, 0.60, far);

  vec3 R = reflect(-V, N);
  R.y = abs(R.y) + 0.015;
  R = normalize(R);
  vec3 Rs = reflect(-V, normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.35)));
  Rs.y = abs(Rs.y) + 0.10;
  vec3 refl = mix(skyColor(R), skyColor(normalize(Rs)), 0.55);
  if (uHasMirror > 0.5) {
    vec2 m = vProj.xy / vProj.w + N.xz * vec2(0.55, 1.10) * 0.22;
    vec4 mir = texture2D(uMirror, m);
    refl = mix(refl, mir.rgb, mir.a);
  }

  float day = 1.0 - uDusk;
  vec3 deep = mix(vec3(0.0035, 0.0095, 0.021), vec3(0.0045, 0.036, 0.062), day);
  vec3 lift = mix(vec3(0.008, 0.026, 0.045), vec3(0.012, 0.118, 0.150), day);
  float scatter = clamp(vCrest * 5.0 + 0.32, 0.0, 1.0) * pow(max(dot(-V.xz, uSun.xz) * 0.5 + 0.5, 0.0), 2.0);
  vec3 body = mix(deep, lift, 0.24 + scatter * 0.60);
  body = mix(body, mix(vec3(0.05, 0.10, 0.13), vec3(0.055, 0.265, 0.290), day), wake.g * 0.62);

  vec3 c = mix(body, refl, F);

  // sun glitter
  vec3 H = normalize(uSun + V);
  float spec = pow(max(dot(N, H), 0.0), mix(520.0, 160.0, far));
  vec3 sunC = mix(vec3(1.0, 0.86, 0.64), vec3(1.0, 0.50, 0.25), uDusk);
  c += sunC * spec * mix(5.0, 2.3, far) * (1.0 - foam);

  vec3 foamC = mix(vec3(0.24, 0.23, 0.30), vec3(0.90, 0.92, 0.92), day);
  c = mix(c, foamC * (0.72 + 0.28 * max(dot(N, uSun), 0.0)), foam * 0.93);

  // haze into the horizon
  vec3 hz = skyColor(normalize(vec3(-V.x, 0.012, -V.z)));
  c = mix(c, hz, 1.0 - exp(-dist * dist * 0.0000105));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
