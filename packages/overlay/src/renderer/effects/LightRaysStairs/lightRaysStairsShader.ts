/**
 * 【このファイルの役割】階段と雲を描くシェーダー（GPU への手順書）
 *
 * 光の筋は LightRays のシェーダーをそのまま使うので、ここには階段と雲だけを書きます。
 * どちらも、画面全体を覆う三角形を1つ描き（頂点は LightRays と同じ VERTEX を使う）、
 * ピクセルごとに色と濃さを決めます。背景は透明のままで、階段と雲の部分だけに色がつきます。
 *
 * 座標はどちらも CSS のピクセル（画面の左上が 0）で計算します。
 */

// 階段：光の中の1点（消失点）に向かって、下の段ほど大きく、上ほど小さく詰まって見える（遠近法）
export const STAIRS_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uScale;
uniform vec2 uVanish;
uniform float uBottomY;
uniform float uHalfWidth;
uniform float uTaper;
uniform float uDensity;
uniform float uRiser;
uniform float uReveal;
uniform float uGone;
uniform float uOpacity;
uniform vec3 uFace;
uniform vec3 uTread;
uniform vec3 uShadow;
uniform vec3 uEdge;
out vec4 fragColor;

void main() {
  vec2 coord = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  // t：いちばん下の段で 1、行き先で 0
  float t = (coord.y - uVanish.y) / (uBottomY - uVanish.y);
  if (t <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }
  // side：0 = 真ん中、1 = はし（上に行くほど段が短くなる）
  float side = abs(coord.x - uVanish.x) / (uHalfWidth * pow(t, uTaper));
  // k：下から何段目か。f：1段の中のどこか（0 = 段の下の端）
  float k = (1.0 / t - 1.0) * uDensity;
  float f = fract(k);
  // 少しぼかしてイラストっぽくする
  float soft = max(fwidth(k) * 2.5, 0.04);

  float riser = smoothstep(0.0, soft, f) * (1.0 - smoothstep(uRiser - soft, uRiser, f));
  float tread = smoothstep(uRiser, uRiser + soft, f);
  float edge = exp(-pow((f - uRiser) / max(soft * 0.7, 0.02), 2.0));

  vec3 col = uShadow;
  col = mix(col, uFace * mix(0.88, 1.0, f / uRiser), riser);
  col = mix(col, uTread, tread);
  col += uEdge * edge * 0.45;
  // はしは少し暗く、上のほうは光で白くなる
  col *= 1.0 - 0.12 * side * side;
  col = mix(col, vec3(1.0), smoothstep(0.45, 0.04, t) * 0.85);

  // 左右のはしをぼかす・下から1段ずつ現れて、連なったら下から1段ずつ消える・行き先は光に溶ける
  float sides = 1.0 - smoothstep(0.72, 1.1, side);
  float appear = clamp(uReveal - floor(k), 0.0, 1.0) * (1.0 - clamp(uGone - floor(k), 0.0, 1.0));
  float melt = smoothstep(0.02, 0.32, t);
  float alpha = clamp(sides * appear * melt * uOpacity, 0.0, 1.0);
  fragColor = vec4(min(col, 1.0) * alpha, alpha);
}`;

// 雲：ノイズを重ねてもこもこを作り、光の方向から明るい面と影をつける
// uFront が 1 のときは「階段の手前にかかる雲」（画面の下のほうだけ）として描く
export const CLOUDS_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uScale;
uniform float uTime;
uniform vec2 uVanish;
uniform vec2 uLightPos;
uniform float uBottomY;
uniform float uHalfWidth;
uniform float uTaper;
uniform float uCorridor;
uniform float uLightClear;
uniform float uCoverage;
uniform float uCloudScale;
uniform float uDrift;
uniform float uReveal;
uniform float uFront;
uniform float uEdgeDark;
uniform float uOpacity;
uniform vec3 uLit;
uniform vec3 uPink;
uniform vec3 uCool;
uniform vec3 uWarm;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    v += amp * noise(p);
    p = rot * p * 2.03 + 1.7;
    amp *= 0.5;
  }
  return v;
}

float clouds(vec2 p) {
  vec2 warp = vec2(fbm(p + vec2(0.0, uTime * uDrift)), fbm(p + vec2(5.2, 1.3) - uTime * uDrift));
  return fbm(p + 0.55 * warp);
}

void main() {
  vec2 css = uResolution / uScale;
  vec2 coord = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  vec2 uv = coord / css;
  vec2 p = coord / css.y * uCloudScale + vec2(uTime * uDrift, 0.0) + uFront * 7.3;

  // 雲をあける場所：階段のまわりの道と、光のまわり
  float t = (coord.y - uVanish.y) / (uBottomY - uVanish.y);
  float dx = abs(coord.x - uVanish.x);
  float corridor = uHalfWidth * pow(max(t, 0.0), uTaper) * mix(uCorridor, 0.45, uFront);
  float sideMask = smoothstep(corridor * 0.85, corridor * 1.5 + 0.06 * css.y, dx);
  float lightMask = smoothstep(0.6, 1.6, length(coord - uVanish) / (uLightClear * css.y));
  float mask = sideMask * lightMask;
  // 手前の雲は画面の下のほうだけ
  mask *= mix(1.0, smoothstep(0.55, 1.0, t), uFront);

  // 画面のはしと下は雲を多めに。手前の雲は画面の下にたまる
  float n = clouds(p);
  float bias = 0.07 * smoothstep(0.1, 0.5, dx / css.x) + 0.1 * smoothstep(0.55, 1.0, uv.y)
    + uFront * 0.12 * smoothstep(0.7, 1.0, uv.y);
  // わき出る動き：はじめは濃いところだけ、だんだん広がる
  float threshold = mix(0.95, 0.6 - uCoverage * 0.3, uReveal);
  float density = smoothstep(threshold, threshold + 0.1, n + bias) * mask;
  if (density < 0.002) {
    fragColor = vec4(0.0);
    return;
  }

  // 光のほうを向いた面は明るく、反対側は影。細かいふくらみの明暗も足す
  vec2 toLight = normalize(uLightPos - coord) / css.y * uCloudScale;
  float detail = fbm(p * 3.1 + 11.0 + uTime * uDrift);
  float lit = clamp((n - clouds(p + toLight * 0.04)) * 11.0 + 0.5 + (detail - 0.5) * 0.9, 0.0, 1.0);
  float near = exp(-length(coord - uVanish) / css.y * 1.8);
  float thick = smoothstep(threshold, threshold + 0.35, n + bias);

  // 影は左が青っぽく、右が赤っぽく
  vec3 shadow = mix(uCool, uWarm, smoothstep(0.2, 0.8, uv.x));
  vec3 col = mix(shadow, uPink, smoothstep(0.25, 0.7, lit));
  col = mix(col, uLit, clamp(lit * lit * 0.75 + near * 0.55, 0.0, 1.0));
  col *= mix(1.0, 0.82, thick * (1.0 - lit));

  // まわりは暗く：光から遠い雲ほど暗く・うすく
  float vign = smoothstep(0.25, 0.95, length((coord - vec2(css.x * 0.5, css.y * 0.3)) / css.y));
  col *= mix(1.0, 1.0 - uEdgeDark, vign);

  float alpha = density * uOpacity * mix(1.0, 0.8, vign * uEdgeDark);
  fragColor = vec4(col * alpha, alpha);
}`;
