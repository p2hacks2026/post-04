/**
 * 【このファイルの役割】光の筋を描くための WebGL の「準備」「1フレーム描く」「後片付け」の道具
 *
 * LightRays.tsx からは、次の3つを使います。
 *   - setupRaysGl()   … canvas から WebGL を取り出し、シェーダーを用意する（失敗したら null）
 *   - drawRaysFrame() … uniform に値を入れて、1フレーム分を描く
 *   - disposeRaysGl() … 使い終わったものを GPU から消す（後片付け）
 */
import {
  LIGHT_RAYS_ATMOSPHERE,
  LIGHT_RAYS_COLOR,
  LIGHT_RAYS_DENSITY,
  LIGHT_RAYS_FADE_DISTANCE,
  LIGHT_RAYS_GLOW,
  LIGHT_RAYS_HAZE,
  LIGHT_RAYS_INTENSITY,
  LIGHT_RAYS_LENGTH,
  LIGHT_RAYS_MAX_PIXEL_RATIO,
  LIGHT_RAYS_OPACITY,
  LIGHT_RAYS_ORIGIN,
  LIGHT_RAYS_PIXEL_BUDGET,
  LIGHT_RAYS_SATURATION,
  LIGHT_RAYS_SHARPNESS,
  LIGHT_RAYS_SPREAD,
  type LightRaysOrigin,
} from './lightRaysConfig';
import type { RaysEnvelope } from './lightRaysMotion';
import { FRAGMENT, VERTEX, VERTEX_COUNT } from './lightRaysShader';

// シェーダー（FRAGMENT）の中に書かれている uniform の名前の一覧
export const UNIFORM_NAMES = [
  'uResolution',
  'uScale',
  'uTime',
  'uSource',
  'uAim',
  'uReach',
  'uColor',
  'uSpread',
  'uLength',
  'uFade',
  'uSaturation',
  'uDensity',
  'uSharpness',
  'uGlow',
  'uHaze',
  'uAtmosphere',
  'uIntensity',
  'uIntro',
  'uOpacity',
] as const;

type UniformName = (typeof UNIFORM_NAMES)[number];
type UniformLocations = Record<UniformName, WebGLUniformLocation | null>;

// 準備が終わったものをまとめた箱
export interface RaysGl {
  canvas: HTMLCanvasElement; // 描く先の canvas
  gl: WebGL2RenderingContext; // WebGL 本体
  program: WebGLProgram; // つないだシェーダー
  vertexArray: WebGLVertexArrayObject; // 三角形を描くときに使う入れ物（中身はなし）
  uniforms: UniformLocations; // uniform の場所
  scale: number; // CSS の 1px が canvas の何ピクセルか
}

// 光が出る場所（画面の左上を 0、右下を 1 とした割合）と、光が向かう向き（React Bits と同じ）
// 画面の外（-0.2 や 1.2）に置くことで、光源そのものは見えず、光だけが差し込む
const ORIGINS: Record<LightRaysOrigin, { anchor: [number, number]; dir: [number, number] }> = {
  'top-left': { anchor: [0, -0.2], dir: [0, 1] },
  'top-center': { anchor: [0.5, -0.2], dir: [0, 1] },
  'top-right': { anchor: [1, -0.2], dir: [0, 1] },
  left: { anchor: [-0.2, 0.5], dir: [1, 0] },
  right: { anchor: [1.2, 0.5], dir: [-1, 0] },
};

// 左上・右上から出すときは、真下ではなく画面の真ん中に向ける（そのほうが差し込んで見える）
const AIM_TO_CENTER: Record<LightRaysOrigin, boolean> = {
  'top-left': true,
  'top-center': false,
  'top-right': true,
  left: false,
  right: false,
};

// 光の筋の細かさに合わせて、描くピクセルの細かさを決める（React Bits と同じ計算）
const SAMPLING_BASE = 0.35;
const SAMPLING_DETAIL_RATE = 0.3;
const SAMPLING_SHARPNESS_BASE = 0.35;
const SAMPLING_SHARPNESS_RATE = 0.65;
const SAMPLING_MIN = 0.5;
const SAMPLING_MAX = 2;

// '#rrggbb' の読み方：16進数で、2文字ずつ（rr, gg, bb）。1色は 0 〜 255
const HEX_RADIX = 16;
const COLOR_CHANNEL_STARTS = [0, 2, 4];
const COLOR_CHANNEL_LENGTH = 2;
const COLOR_CHANNEL_MAX = 255;

/**
 * '#ffe2a8' のような色を、シェーダーで使う [赤, 緑, 青]（それぞれ 0 〜 1）に変える。
 */
function hexToRgb(hex: string): [number, number, number] {
  const digits = hex.replace('#', '');
  const [red, green, blue] = COLOR_CHANNEL_STARTS.map(
    (start) =>
      Number.parseInt(digits.slice(start, start + COLOR_CHANNEL_LENGTH), HEX_RADIX) /
      COLOR_CHANNEL_MAX,
  );
  return [red, green, blue];
}

// 光の色は変わらないので、最初に1回だけ変換しておく
const LIGHT_RAYS_RGB = hexToRgb(LIGHT_RAYS_COLOR);

/**
 * シェーダー1つを GPU 用にコンパイルする。失敗したら理由をコンソールに出して null を返す。
 */
function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('[LightRays] シェーダーのコンパイルに失敗しました', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * canvas の中身の細かさを、画面の大きさに合わせる。
 * 光の筋はぼんやりしているので、細かすぎない大きさで描いて軽くしている（React Bits と同じ）。
 */
function resizeCanvas(raysGl: RaysGl): void {
  const { canvas } = raysGl;
  const cssWidth = Math.max(1, canvas.clientWidth);
  const cssHeight = Math.max(1, canvas.clientHeight);
  const detail =
    LIGHT_RAYS_DENSITY * (SAMPLING_SHARPNESS_BASE + SAMPLING_SHARPNESS_RATE * LIGHT_RAYS_SHARPNESS);
  const sampling = Math.min(
    SAMPLING_MAX,
    Math.max(SAMPLING_MIN, SAMPLING_BASE + SAMPLING_DETAIL_RATE * detail),
  );
  const ratio = Math.min(
    window.devicePixelRatio || 1,
    LIGHT_RAYS_MAX_PIXEL_RATIO,
    sampling,
    Math.sqrt(LIGHT_RAYS_PIXEL_BUDGET / (cssWidth * cssHeight)),
  );
  const width = Math.max(1, Math.round(cssWidth * ratio));
  const height = Math.max(1, Math.round(cssHeight * ratio));

  // 大きさが変わったときだけ合わせ直す
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  raysGl.scale = width / cssWidth;
}

/**
 * 光の筋を描くための WebGL の準備をまとめてする。
 * WebGL2 が使えない・シェーダーが壊れている、などのときは null を返す。
 */
export function setupRaysGl(canvas: HTMLCanvasElement): RaysGl | null {
  // alpha: true … 背景を透明にする（overlay なので必須）
  // premultipliedAlpha: true … シェーダーの色の出し方に合わせる（React Bits と同じ）
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    console.error('[LightRays] WebGL2 が使えません');
    return null;
  }

  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('[LightRays] シェーダーのリンクに失敗しました', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const vertexArray = gl.createVertexArray();
  const uniforms = Object.fromEntries(
    UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as UniformLocations;

  return { canvas, gl, program, vertexArray, uniforms, scale: 1 };
}

/**
 * uniform に値を入れて、光の筋を1フレーム分描く。
 * timeSec … 揺れの時間（秒）、envelope … その瞬間の伸び具合と濃さ（lightRaysMotion.ts で計算）
 */
export function drawRaysFrame(raysGl: RaysGl, timeSec: number, envelope: RaysEnvelope): void {
  resizeCanvas(raysGl);
  const { canvas, gl, uniforms, scale } = raysGl;
  const width = canvas.width / scale;
  const height = canvas.height / scale;

  // 光源の場所と、光が向かう向き
  const origin = ORIGINS[LIGHT_RAYS_ORIGIN];
  const sourceX = origin.anchor[0] * width;
  const sourceY = origin.anchor[1] * height;
  let [aimX, aimY] = origin.dir;
  if (AIM_TO_CENTER[LIGHT_RAYS_ORIGIN]) {
    const toCenterX = width / 2 - sourceX;
    const toCenterY = height / 2 - sourceY;
    const length = Math.hypot(toCenterX, toCenterY) || 1;
    aimX = toCenterX / length;
    aimY = toCenterY / length;
  }

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(raysGl.program);
  gl.bindVertexArray(raysGl.vertexArray);

  // ── 毎回変わる値 ──
  gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
  gl.uniform1f(uniforms.uScale, scale);
  gl.uniform1f(uniforms.uTime, timeSec);
  gl.uniform2f(uniforms.uSource, sourceX, sourceY);
  gl.uniform2f(uniforms.uAim, aimX, aimY);
  gl.uniform1f(uniforms.uReach, Math.max(width, height));
  gl.uniform2f(uniforms.uIntro, envelope.revealDepth, envelope.revealStrength);
  gl.uniform1f(uniforms.uOpacity, LIGHT_RAYS_OPACITY * envelope.opacity);

  // ── 見た目（effects/LightRays/lightRaysConfig.ts の値） ──
  gl.uniform3f(uniforms.uColor, ...LIGHT_RAYS_RGB);
  gl.uniform1f(uniforms.uSpread, LIGHT_RAYS_SPREAD);
  gl.uniform1f(uniforms.uLength, LIGHT_RAYS_LENGTH);
  gl.uniform1f(uniforms.uFade, LIGHT_RAYS_FADE_DISTANCE);
  gl.uniform1f(uniforms.uSaturation, LIGHT_RAYS_SATURATION);
  gl.uniform1f(uniforms.uDensity, LIGHT_RAYS_DENSITY);
  gl.uniform1f(uniforms.uSharpness, LIGHT_RAYS_SHARPNESS);
  gl.uniform1f(uniforms.uGlow, LIGHT_RAYS_GLOW);
  gl.uniform1f(uniforms.uHaze, LIGHT_RAYS_HAZE);
  gl.uniform1f(uniforms.uAtmosphere, LIGHT_RAYS_ATMOSPHERE);
  gl.uniform1f(uniforms.uIntensity, LIGHT_RAYS_INTENSITY);

  gl.drawArrays(gl.TRIANGLES, 0, VERTEX_COUNT);
}

/**
 * 使い終わった WebGL のものを GPU から消す（後片付け）。
 */
export function disposeRaysGl({ gl, program, vertexArray }: RaysGl): void {
  gl.deleteVertexArray(vertexArray);
  gl.deleteProgram(program);
}
