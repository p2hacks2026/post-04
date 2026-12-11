/**
 * 【このファイルの役割】雲と階段を描くための WebGL の「準備」「1フレーム描く」「後片付け」の道具
 *
 * 演出は2枚の canvas に分かれていて、あいだに LightRays（光の筋）がはさまります。
 *   - 'back'  … うしろの雲
 *   - 'front' … 階段と、階段の手前にかかる雲
 *
 * LightRaysStairs.tsx からは、次の3つを使います。
 *   - setupStairsGl()   … canvas から WebGL を取り出し、シェーダーを用意する（失敗したら null）
 *   - drawStairsFrame() … uniform に値を入れて、1フレーム分を描く
 *   - disposeStairsGl() … 使い終わったものを GPU から消す（後片付け）
 */
import { VERTEX, VERTEX_COUNT } from '../LightRays/lightRaysShader';
import {
  STAIRS_BOTTOM_HALF_WIDTH,
  STAIRS_BOTTOM_Y,
  STAIRS_CLOUDS_COLOR_COOL,
  STAIRS_CLOUDS_COLOR_LIT,
  STAIRS_CLOUDS_COLOR_PINK,
  STAIRS_CLOUDS_COLOR_WARM,
  STAIRS_CLOUDS_CORRIDOR,
  STAIRS_CLOUDS_COVERAGE,
  STAIRS_CLOUDS_DRIFT_SPEED,
  STAIRS_CLOUDS_EDGE_DARKNESS,
  STAIRS_CLOUDS_FRONT_OPACITY,
  STAIRS_CLOUDS_LIGHT_CLEAR,
  STAIRS_CLOUDS_LIGHT_X,
  STAIRS_CLOUDS_LIGHT_Y,
  STAIRS_CLOUDS_OPACITY,
  STAIRS_CLOUDS_SCALE,
  STAIRS_COLOR_EDGE,
  STAIRS_COLOR_FACE,
  STAIRS_COLOR_SHADOW,
  STAIRS_COLOR_TREAD,
  STAIRS_MAX_PIXEL_RATIO,
  STAIRS_OPACITY,
  STAIRS_PIXEL_BUDGET,
  STAIRS_RISER_RATIO,
  STAIRS_STEP_DENSITY,
  STAIRS_TAPER,
  STAIRS_VANISH_X,
  STAIRS_VANISH_Y,
} from './lightRaysStairsConfig';
import type { StairsEnvelope } from './lightRaysStairsMotion';
import { CLOUDS_FRAGMENT, STAIRS_FRAGMENT } from './lightRaysStairsShader';

// どちらの canvas か（うしろの雲 / 階段と手前の雲）
export type StairsLayer = 'back' | 'front';

// シェーダーの中に書かれている uniform の名前の一覧
const STAIRS_UNIFORM_NAMES = [
  'uResolution',
  'uScale',
  'uVanish',
  'uBottomY',
  'uHalfWidth',
  'uTaper',
  'uDensity',
  'uRiser',
  'uReveal',
  'uGone',
  'uOpacity',
  'uFace',
  'uTread',
  'uShadow',
  'uEdge',
] as const;

const CLOUDS_UNIFORM_NAMES = [
  'uResolution',
  'uScale',
  'uTime',
  'uVanish',
  'uLightPos',
  'uBottomY',
  'uHalfWidth',
  'uTaper',
  'uCorridor',
  'uLightClear',
  'uCoverage',
  'uCloudScale',
  'uDrift',
  'uReveal',
  'uFront',
  'uEdgeDark',
  'uOpacity',
  'uLit',
  'uPink',
  'uCool',
  'uWarm',
] as const;

type Uniforms<Name extends string> = Record<Name, WebGLUniformLocation | null>;

// つないだシェーダーと、その uniform の場所
interface ShaderProgram<Name extends string> {
  program: WebGLProgram;
  uniforms: Uniforms<Name>;
}

// 準備が終わったものをまとめた箱
export interface StairsGl {
  canvas: HTMLCanvasElement; // 描く先の canvas
  gl: WebGL2RenderingContext; // WebGL 本体
  layer: StairsLayer; // どちらの canvas か
  vertexArray: WebGLVertexArrayObject; // 三角形を描くときに使う入れ物（中身はなし）
  clouds: ShaderProgram<(typeof CLOUDS_UNIFORM_NAMES)[number]>; // 雲のシェーダー
  stairs: ShaderProgram<(typeof STAIRS_UNIFORM_NAMES)[number]> | null; // 階段のシェーダー（'front' のときだけ）
  scale: number; // CSS の 1px が canvas の何ピクセルか
}

// uFront に入れる値（1 のとき「階段の手前にかかる雲」として描く）
const CLOUDS_LAYER_VALUE: Record<StairsLayer, number> = { back: 0, front: 1 };

// 雲の濃さ（うしろ / 手前）
const CLOUDS_LAYER_OPACITY: Record<StairsLayer, number> = {
  back: STAIRS_CLOUDS_OPACITY,
  front: STAIRS_CLOUDS_FRONT_OPACITY,
};

// '#rrggbb' の読み方：16進数で、2文字ずつ（rr, gg, bb）。1色は 0 〜 255
const HEX_RADIX = 16;
const COLOR_CHANNEL_STARTS = [0, 2, 4];
const COLOR_CHANNEL_LENGTH = 2;
const COLOR_CHANNEL_MAX = 255;

/**
 * '#f8ebd3' のような色を、シェーダーで使う [赤, 緑, 青]（それぞれ 0 〜 1）に変える。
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

// 色は変わらないので、最初に1回だけ変換しておく
const COLORS = {
  face: hexToRgb(STAIRS_COLOR_FACE),
  tread: hexToRgb(STAIRS_COLOR_TREAD),
  shadow: hexToRgb(STAIRS_COLOR_SHADOW),
  edge: hexToRgb(STAIRS_COLOR_EDGE),
  cloudsLit: hexToRgb(STAIRS_CLOUDS_COLOR_LIT),
  cloudsPink: hexToRgb(STAIRS_CLOUDS_COLOR_PINK),
  cloudsCool: hexToRgb(STAIRS_CLOUDS_COLOR_COOL),
  cloudsWarm: hexToRgb(STAIRS_CLOUDS_COLOR_WARM),
};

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
    console.error(
      '[LightRaysStairs] シェーダーのコンパイルに失敗しました',
      gl.getShaderInfoLog(shader),
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * 頂点シェーダー（LightRays と同じもの）と、色を決めるシェーダーをつなぐ。失敗したら null。
 */
function createProgram<Name extends string>(
  gl: WebGL2RenderingContext,
  fragmentSource: string,
  uniformNames: readonly Name[],
): ShaderProgram<Name> | null {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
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
    console.error(
      '[LightRaysStairs] シェーダーのリンクに失敗しました',
      gl.getProgramInfoLog(program),
    );
    gl.deleteProgram(program);
    return null;
  }

  const uniforms = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Uniforms<Name>;
  return { program, uniforms };
}

/**
 * canvas の中身の細かさを、画面の大きさに合わせる。
 * 雲はぼんやりしているので、細かすぎない大きさで描いて軽くしている。
 */
function resizeCanvas(stairsGl: StairsGl): void {
  const { canvas } = stairsGl;
  const cssWidth = Math.max(1, canvas.clientWidth);
  const cssHeight = Math.max(1, canvas.clientHeight);
  const ratio = Math.min(
    window.devicePixelRatio || 1,
    STAIRS_MAX_PIXEL_RATIO,
    Math.sqrt(STAIRS_PIXEL_BUDGET / (cssWidth * cssHeight)),
  );
  const width = Math.max(1, Math.round(cssWidth * ratio));
  const height = Math.max(1, Math.round(cssHeight * ratio));

  // 大きさが変わったときだけ合わせ直す
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  stairsGl.scale = width / cssWidth;
}

/**
 * 雲と階段を描くための WebGL の準備をまとめてする。
 * WebGL2 が使えない・シェーダーが壊れている、などのときは null を返す。
 */
export function setupStairsGl(canvas: HTMLCanvasElement, layer: StairsLayer): StairsGl | null {
  // alpha: true … 背景を透明にする（overlay なので必須）
  // premultipliedAlpha: true … シェーダーの色の出し方に合わせる（LightRays と同じ）
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    console.error('[LightRaysStairs] WebGL2 が使えません');
    return null;
  }

  const clouds = createProgram(gl, CLOUDS_FRAGMENT, CLOUDS_UNIFORM_NAMES);
  const stairs =
    layer === 'front' ? createProgram(gl, STAIRS_FRAGMENT, STAIRS_UNIFORM_NAMES) : null;
  if (!clouds || (layer === 'front' && !stairs)) {
    if (clouds) gl.deleteProgram(clouds.program);
    if (stairs) gl.deleteProgram(stairs.program);
    return null;
  }

  const vertexArray = gl.createVertexArray();
  return { canvas, gl, layer, vertexArray, clouds, stairs, scale: 1 };
}

/**
 * 階段を1フレーム分描く（'front' の canvas だけ）。
 */
function drawStairs(stairsGl: StairsGl, width: number, height: number, env: StairsEnvelope): void {
  const { gl, stairs, scale } = stairsGl;
  if (!stairs) return;
  const { uniforms } = stairs;

  gl.useProgram(stairs.program);
  gl.uniform2f(uniforms.uResolution, gl.canvas.width, gl.canvas.height);
  gl.uniform1f(uniforms.uScale, scale);
  gl.uniform2f(uniforms.uVanish, width * STAIRS_VANISH_X, height * STAIRS_VANISH_Y);
  gl.uniform1f(uniforms.uBottomY, height * STAIRS_BOTTOM_Y);
  gl.uniform1f(uniforms.uHalfWidth, width * STAIRS_BOTTOM_HALF_WIDTH);
  gl.uniform1f(uniforms.uTaper, STAIRS_TAPER);
  gl.uniform1f(uniforms.uDensity, STAIRS_STEP_DENSITY);
  gl.uniform1f(uniforms.uRiser, STAIRS_RISER_RATIO);
  gl.uniform1f(uniforms.uReveal, env.stairsReveal);
  gl.uniform1f(uniforms.uGone, env.stairsGone);
  gl.uniform1f(uniforms.uOpacity, STAIRS_OPACITY * env.opacity);
  gl.uniform3f(uniforms.uFace, ...COLORS.face);
  gl.uniform3f(uniforms.uTread, ...COLORS.tread);
  gl.uniform3f(uniforms.uShadow, ...COLORS.shadow);
  gl.uniform3f(uniforms.uEdge, ...COLORS.edge);
  gl.drawArrays(gl.TRIANGLES, 0, VERTEX_COUNT);
}

/**
 * 雲を1フレーム分描く（うしろ / 手前は stairsGl.layer で決まる）。
 */
function drawClouds(
  stairsGl: StairsGl,
  width: number,
  height: number,
  timeSec: number,
  env: StairsEnvelope,
): void {
  const { gl, clouds, layer, scale } = stairsGl;
  const { uniforms } = clouds;

  gl.useProgram(clouds.program);
  gl.uniform2f(uniforms.uResolution, gl.canvas.width, gl.canvas.height);
  gl.uniform1f(uniforms.uScale, scale);
  gl.uniform1f(uniforms.uTime, timeSec);
  gl.uniform2f(uniforms.uVanish, width * STAIRS_VANISH_X, height * STAIRS_VANISH_Y);
  gl.uniform2f(uniforms.uLightPos, width * STAIRS_CLOUDS_LIGHT_X, height * STAIRS_CLOUDS_LIGHT_Y);
  gl.uniform1f(uniforms.uBottomY, height * STAIRS_BOTTOM_Y);
  gl.uniform1f(uniforms.uHalfWidth, width * STAIRS_BOTTOM_HALF_WIDTH);
  gl.uniform1f(uniforms.uTaper, STAIRS_TAPER);
  gl.uniform1f(uniforms.uCorridor, STAIRS_CLOUDS_CORRIDOR);
  gl.uniform1f(uniforms.uLightClear, STAIRS_CLOUDS_LIGHT_CLEAR);
  gl.uniform1f(uniforms.uCoverage, STAIRS_CLOUDS_COVERAGE);
  gl.uniform1f(uniforms.uCloudScale, STAIRS_CLOUDS_SCALE);
  gl.uniform1f(uniforms.uDrift, STAIRS_CLOUDS_DRIFT_SPEED);
  gl.uniform1f(uniforms.uReveal, env.cloudsReveal);
  gl.uniform1f(uniforms.uFront, CLOUDS_LAYER_VALUE[layer]);
  gl.uniform1f(uniforms.uEdgeDark, STAIRS_CLOUDS_EDGE_DARKNESS);
  gl.uniform1f(uniforms.uOpacity, CLOUDS_LAYER_OPACITY[layer] * env.opacity);
  gl.uniform3f(uniforms.uLit, ...COLORS.cloudsLit);
  gl.uniform3f(uniforms.uPink, ...COLORS.cloudsPink);
  gl.uniform3f(uniforms.uCool, ...COLORS.cloudsCool);
  gl.uniform3f(uniforms.uWarm, ...COLORS.cloudsWarm);
  gl.drawArrays(gl.TRIANGLES, 0, VERTEX_COUNT);
}

/**
 * 1フレーム分を描く。
 * timeSec … 雲が流れる時間（秒）、env … その瞬間の階段と雲の状態（lightRaysStairsMotion.ts で計算）
 */
export function drawStairsFrame(stairsGl: StairsGl, timeSec: number, env: StairsEnvelope): void {
  resizeCanvas(stairsGl);
  const { canvas, gl, scale } = stairsGl;
  const width = canvas.width / scale;
  const height = canvas.height / scale;

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindVertexArray(stairsGl.vertexArray);
  // 階段の上に手前の雲を重ねるので、色の重ね方（premultiplied alpha）を設定しておく
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  if (stairsGl.layer === 'front') drawStairs(stairsGl, width, height, env);
  if (STAIRS_CLOUDS_COVERAGE > 0) drawClouds(stairsGl, width, height, timeSec, env);
}

/**
 * 使い終わった WebGL のものを GPU から消す（後片付け）。
 */
export function disposeStairsGl({ gl, vertexArray, clouds, stairs }: StairsGl): void {
  gl.deleteVertexArray(vertexArray);
  gl.deleteProgram(clouds.program);
  if (stairs) gl.deleteProgram(stairs.program);
}
