/**
 * 【このファイルの役割】水の波紋を計算して描く、GPU 用の手順書（シェーダー）
 *
 * 水面の動きは、Evan Wallace さんの WebGL Water と同じ考え方です。
 *   https://madebyevan.com/webgl-water/ （MIT License, Copyright 2011 Evan Wallace）
 *
 * 画面を細かいマス目に分けて、マスごとに次の2つを「水面テクスチャ」に入れておきます。
 *   r … 水面の高さ（0 が平ら。へこむとマイナス）
 *   g … 水面が上下に動く速さ
 *
 * 使うシェーダーは3つです（どれも VERTEX と組にして使う）。
 *   - DROP_FRAGMENT   … 水滴を落とす：落ちた所を丸くへこませる
 *   - STEP_FRAGMENT   … 水面を1回分すすめる：となりのマスの平均の高さに近づこうとする（波の方程式）
 *   - RENDER_FRAGMENT … 画面に描く：水面の傾きから光の当たり方を出し、明るい所と暗い所だけを描く
 *
 * 1つのマスが「となりの平均」に近づこうとするだけで、本物の水のように
 * 先頭の輪は大きく・後ろの輪ほど細かくなりながら、波紋が広がっていきます。
 */

// 画面全体の四角形を描くだけの、共通のシェーダー
export const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

// 水滴を落とす：中心ほど深く、なめらかにへこませる
export const DROP_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uState;  // いまの水面
uniform vec2 uCenter;      // 落ちる場所（マス目の座標）
uniform float uRadius;     // 水滴の大きさ（マス目の数）
uniform float uStrength;   // へこませる深さ
out vec4 outColor;

const float PI = 3.141592653589793;

void main() {
  vec4 info = texelFetch(uState, ivec2(gl_FragCoord.xy), 0);
  float drop = max(0.0, 1.0 - length(gl_FragCoord.xy - uCenter) / uRadius);
  drop = 0.5 - cos(drop * PI) * 0.5;
  info.r -= drop * uStrength;
  outColor = info;
}`;

// 水面を1回分すすめる
export const STEP_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uState;   // いまの水面
uniform float uDamping;     // 揺れを弱める割合
uniform float uSmoothing;   // 細かいざらつきを消す強さ
uniform float uEdgeCells;   // 画面の端で揺れを吸い取る幅（マス目の数）
out vec4 outColor;

// 点 p の高さ（画面の外は、いちばん端のマスと同じとみなす）
float heightAt(ivec2 p, ivec2 size) {
  return texelFetch(uState, clamp(p, ivec2(0), size - 1), 0).r;
}

void main() {
  ivec2 size = textureSize(uState, 0);
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 info = texelFetch(uState, p, 0);

  // となり4マスの平均の高さ
  float average = (
    heightAt(p + ivec2(-1, 0), size) +
    heightAt(p + ivec2(1, 0), size) +
    heightAt(p + ivec2(0, -1), size) +
    heightAt(p + ivec2(0, 1), size)
  ) * 0.25;

  // 平均に近づく向きに速さを変え、少しずつ弱めて、高さを動かす（WebGL Water と同じ）
  info.g += (average - info.r) * 2.0;
  info.g *= uDamping;
  info.r += info.g;

  // マス目1つ分の細かいざらつきを、となりの平均に少し寄せて消す
  info.r += (average - info.r) * uSmoothing;

  // 画面の端に近いほど揺れを吸い取る（はね返った波が戻ってこないように）
  vec2 fromEdge = min(vec2(p), vec2(size - 1 - p));
  float edge = smoothstep(0.0, uEdgeCells, min(fromEdge.x, fromEdge.y));
  info.rg *= mix(0.9, 1.0, edge);

  outColor = info;
}`;

// 画面に描く：水面の傾き → 光の当たり方 → 明るい所と暗い所だけ（それ以外は透明）
export const RENDER_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uState;    // いまの水面
uniform vec2 uCanvasSize;    // canvas の大きさ（ピクセル）
uniform float uSlope;        // 傾きを、どれだけ強く明暗に出すか
uniform vec3 uLight;         // 光が来る向き
uniform float uHighlight;    // 明るい所の濃さ
uniform float uSpecular;     // キラッと光る所の濃さ
uniform float uShininess;    // キラッの鋭さ
uniform float uShadow;       // 暗い所の濃さ
uniform vec3 uColor;         // 明るい所の色
uniform float uOpacity;      // 全体の濃さ（最後に消すとき用）
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uCanvasSize;
  vec2 texel = 1.0 / vec2(textureSize(uState, 0));

  // まわりの高さの差から、水面の傾き（法線）を出す
  float left = texture(uState, uv - vec2(texel.x, 0.0)).r;
  float right = texture(uState, uv + vec2(texel.x, 0.0)).r;
  float down = texture(uState, uv - vec2(0.0, texel.y)).r;
  float up = texture(uState, uv + vec2(0.0, texel.y)).r;
  vec3 normal = normalize(vec3(-(right - left) * 0.5 * uSlope, -(up - down) * 0.5 * uSlope, 1.0));

  // 平らな水面と比べて、どれだけ明るい／暗いか
  vec3 light = normalize(uLight);
  vec3 flatNormal = vec3(0.0, 0.0, 1.0);
  float diffuse = dot(normal, light) - dot(flatNormal, light);
  float flatSpecular = pow(max(reflect(-light, flatNormal).z, 0.0), uShininess);
  float specular = pow(max(reflect(-light, normal).z, 0.0), uShininess) - flatSpecular;

  float bright = clamp(max(diffuse, 0.0) * uHighlight + max(specular, 0.0) * uSpecular, 0.0, 1.0);
  float dark = clamp(max(-diffuse, 0.0) * uShadow, 0.0, 1.0);
  bright *= uOpacity;
  dark *= uOpacity;

  // 明るい所は色を足し、暗い所は黒を重ねる（色は「濃さを掛けた形」で出す）
  outColor = vec4(uColor * bright, bright + dark * (1.0 - bright));
}`;
