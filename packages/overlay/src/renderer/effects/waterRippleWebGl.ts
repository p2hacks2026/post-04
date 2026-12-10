/**
 * 【このファイルの役割】水の波紋を計算して描くための WebGL の道具
 *
 * 雷（lightningWebGl.ts）とちがい、波紋は「水面の状態」を GPU の中に持ち続けて、少しずつ計算を進めます。
 * そのため、絵を描くだけでなく、水面の状態を入れておくテクスチャ（GPU の中の画像）を2枚使います。
 *   - 1枚から読んで、もう1枚に計算結果を書く → 次は役目を入れかえる（くり返す）
 *
 * WaterRipple.tsx からは、次の5つを使います。
 *   - setupRippleGl()     … 準備をまとめてやる（失敗したら null）
 *   - addDrop()           … 水滴を1つ落とす
 *   - stepSurface()       … 水面を1回分すすめる
 *   - drawRippleFrame()   … いまの水面を画面に描く
 *   - disposeRippleGl()   … 使い終わったものを GPU から消す（後片付け）
 */
import {
  WATER_RIPPLE_CELL_PX,
  WATER_RIPPLE_COLOR_RGB,
  WATER_RIPPLE_DAMPING,
  WATER_RIPPLE_EDGE_FADE_PX,
  WATER_RIPPLE_HIGHLIGHT,
  WATER_RIPPLE_LIGHT_ANGLE_DEG,
  WATER_RIPPLE_LIGHT_HEIGHT,
  WATER_RIPPLE_MAX_PIXEL_RATIO,
  WATER_RIPPLE_SHADOW,
  WATER_RIPPLE_SHININESS,
  WATER_RIPPLE_SLOPE,
  WATER_RIPPLE_SMOOTHING,
  WATER_RIPPLE_SPECULAR,
} from '../constants/waterRippleConfig';
import type { WaterDrop } from './waterRippleMotion';
import { DROP_FRAGMENT, RENDER_FRAGMENT, STEP_FRAGMENT, VERTEX } from './waterRippleShader';

// 画面全体を覆う四角形の4つの角（左下・右下・左上・右上）。WebGL では画面の左下が (-1, -1)、右上が (1, 1)
const FULL_SCREEN_QUAD = [-1, -1, 1, -1, -1, 1, 1, 1];
const POSITION_COMPONENTS = 2; // 1つの角が持つ数（x と y）
const VERTEX_COUNT = FULL_SCREEN_QUAD.length / POSITION_COMPONENTS;
// シェーダーの aPosition につなぐ番号
const POSITION_LOCATION = 0;

const DEG_TO_RAD = Math.PI / 180;

// それぞれのシェーダーの uniform の名前（書きまちがいを赤線で教えてもらうため）
const DROP_UNIFORMS = ['uState', 'uCenter', 'uRadius', 'uStrength'] as const;
const STEP_UNIFORMS = ['uState', 'uDamping', 'uSmoothing', 'uEdgeCells'] as const;
const RENDER_UNIFORMS = [
  'uState',
  'uCanvasSize',
  'uSlope',
  'uLight',
  'uHighlight',
  'uSpecular',
  'uShininess',
  'uShadow',
  'uColor',
  'uOpacity',
] as const;

// つないだシェーダーと、その uniform の場所
interface ShaderProgram<Name extends string> {
  program: WebGLProgram;
  uniforms: Record<Name, WebGLUniformLocation | null>;
}

// 水面の状態を入れるテクスチャと、そこに書き込むための枠（フレームバッファ）
interface SurfaceTarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
}

// 準備が終わったものをまとめた箱
export interface RippleGl {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  buffer: WebGLBuffer; // 画面全体の四角形
  dropProgram: ShaderProgram<(typeof DROP_UNIFORMS)[number]>;
  stepProgram: ShaderProgram<(typeof STEP_UNIFORMS)[number]>;
  renderProgram: ShaderProgram<(typeof RENDER_UNIFORMS)[number]>;
  surfaces: [SurfaceTarget, SurfaceTarget]; // 水面テクスチャ2枚
  readIndex: number; // いま「読む」ほうの水面テクスチャの番号（0 か 1）
  gridWidth: number; // マス目の数（横・縦）
  gridHeight: number;
  viewHeight: number; // 画面の高さ（CSS の px）
}

/**
 * シェーダー1つを GPU 用にコンパイルする。失敗したら、理由をコンソールに出して null を返す。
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
      '[WaterRipple] シェーダーのコンパイルに失敗しました',
      gl.getShaderInfoLog(shader),
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * VERTEX と fragment をつないで1つのプログラムにし、uniform の場所を調べておく。
 */
function createProgram<Name extends string>(
  gl: WebGL2RenderingContext,
  fragment: string,
  uniformNames: readonly Name[],
): ShaderProgram<Name> | null {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragment);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  // どのプログラムでも、四角形を同じ番号（POSITION_LOCATION）で受け取るようにする
  gl.bindAttribLocation(program, POSITION_LOCATION, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('[WaterRipple] シェーダーのリンクに失敗しました', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const uniforms = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<Name, WebGLUniformLocation | null>;
  return { program, uniforms };
}

/**
 * 水面の状態を入れるテクスチャを1枚作る（最初は全部 0 = 平らな水面）。
 */
function createSurfaceTarget(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
): SurfaceTarget {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // 小数を入れられるテクスチャにする（高さや速さはマイナスにも小数にもなるため）
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  // 画面に描くときに、マス目の間をなめらかにつなぐ
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer };
}

/**
 * 水の波紋を描くための WebGL の準備をまとめてする。
 * WebGL2 が使えない・小数のテクスチャに書き込めない・シェーダーが壊れている、などのときは null を返す。
 */
export function setupRippleGl(canvas: HTMLCanvasElement): RippleGl | null {
  // alpha: true … 背景を透明にできるようにする（overlay なので必須）
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) {
    console.error('[WaterRipple] WebGL2 が使えません');
    return null;
  }
  // 小数のテクスチャに計算結果を書き込むために必要な機能
  if (!gl.getExtension('EXT_color_buffer_float')) {
    console.error('[WaterRipple] 小数のテクスチャに書き込めません（EXT_color_buffer_float）');
    return null;
  }

  const dropProgram = createProgram(gl, DROP_FRAGMENT, DROP_UNIFORMS);
  const stepProgram = createProgram(gl, STEP_FRAGMENT, STEP_UNIFORMS);
  const renderProgram = createProgram(gl, RENDER_FRAGMENT, RENDER_UNIFORMS);
  if (!dropProgram || !stepProgram || !renderProgram) {
    for (const p of [dropProgram, stepProgram, renderProgram]) if (p) gl.deleteProgram(p.program);
    return null;
  }

  // canvas の中身の細かさを、画面の大きさに合わせる
  const pixelRatio = Math.min(window.devicePixelRatio || 1, WATER_RIPPLE_MAX_PIXEL_RATIO);
  const viewWidth = canvas.clientWidth;
  const viewHeight = canvas.clientHeight;
  canvas.width = Math.round(viewWidth * pixelRatio);
  canvas.height = Math.round(viewHeight * pixelRatio);

  // 画面全体の四角形を GPU に渡す
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(FULL_SCREEN_QUAD), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(POSITION_LOCATION);
  gl.vertexAttribPointer(POSITION_LOCATION, POSITION_COMPONENTS, gl.FLOAT, false, 0, 0);

  // 水面のマス目の数と、水面テクスチャ2枚
  const gridWidth = Math.max(1, Math.ceil(viewWidth / WATER_RIPPLE_CELL_PX));
  const gridHeight = Math.max(1, Math.ceil(viewHeight / WATER_RIPPLE_CELL_PX));
  const surfaces: [SurfaceTarget, SurfaceTarget] = [
    createSurfaceTarget(gl, gridWidth, gridHeight),
    createSurfaceTarget(gl, gridWidth, gridHeight),
  ];

  return {
    canvas,
    gl,
    buffer,
    dropProgram,
    stepProgram,
    renderProgram,
    surfaces,
    readIndex: 0,
    gridWidth,
    gridHeight,
    viewHeight,
  };
}

/**
 * 水面テクスチャの片方から読んで、もう片方に書く（1回分の計算）。終わったら読む・書くを入れかえる。
 * setUniforms で、そのシェーダー専用の値を渡す。
 */
function runSurfacePass<Name extends string>(
  rippleGl: RippleGl,
  shader: ShaderProgram<Name | 'uState'>,
  setUniforms: (uniforms: Record<Name | 'uState', WebGLUniformLocation | null>) => void,
): void {
  const { gl, surfaces, readIndex, gridWidth, gridHeight } = rippleGl;
  const source = surfaces[readIndex];
  const destination = surfaces[1 - readIndex];

  gl.bindFramebuffer(gl.FRAMEBUFFER, destination.framebuffer);
  gl.viewport(0, 0, gridWidth, gridHeight);
  gl.useProgram(shader.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, source.texture);
  gl.uniform1i(shader.uniforms.uState, 0);
  setUniforms(shader.uniforms);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, VERTEX_COUNT);

  rippleGl.readIndex = 1 - readIndex;
}

/**
 * 水滴を1つ落とす（落ちた所の水面をへこませる）。
 */
export function addDrop(rippleGl: RippleGl, drop: WaterDrop): void {
  const { gl, viewHeight } = rippleGl;
  runSurfacePass(rippleGl, rippleGl.dropProgram, (uniforms) => {
    // 画面の座標（左上が 0、下向きが +y）を、マス目の座標（左下が 0、上向きが +y）に直す
    gl.uniform2f(
      uniforms.uCenter,
      drop.x / WATER_RIPPLE_CELL_PX,
      (viewHeight - drop.y) / WATER_RIPPLE_CELL_PX,
    );
    gl.uniform1f(uniforms.uRadius, drop.radiusPx / WATER_RIPPLE_CELL_PX);
    gl.uniform1f(uniforms.uStrength, drop.strength);
  });
}

/**
 * 水面を1回分すすめる。
 */
export function stepSurface(rippleGl: RippleGl): void {
  const { gl } = rippleGl;
  runSurfacePass(rippleGl, rippleGl.stepProgram, (uniforms) => {
    gl.uniform1f(uniforms.uDamping, WATER_RIPPLE_DAMPING);
    gl.uniform1f(uniforms.uSmoothing, WATER_RIPPLE_SMOOTHING);
    gl.uniform1f(uniforms.uEdgeCells, WATER_RIPPLE_EDGE_FADE_PX / WATER_RIPPLE_CELL_PX);
  });
}

/**
 * いまの水面を、画面（canvas）に描く。opacity は全体の濃さ（最後に消すとき用）。
 */
export function drawRippleFrame(rippleGl: RippleGl, opacity: number): void {
  const { canvas, gl, renderProgram, surfaces, readIndex } = rippleGl;
  const { uniforms } = renderProgram;

  gl.bindFramebuffer(gl.FRAMEBUFFER, null); // 水面テクスチャではなく、画面に描く
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  gl.useProgram(renderProgram.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, surfaces[readIndex].texture);
  gl.uniform1i(uniforms.uState, 0);
  gl.uniform2f(uniforms.uCanvasSize, canvas.width, canvas.height);

  // 光の向き。画面の角度（下向きが +y）を、シェーダーの座標（上向きが +y）に直す
  const lightRad = WATER_RIPPLE_LIGHT_ANGLE_DEG * DEG_TO_RAD;
  gl.uniform3f(uniforms.uLight, Math.cos(lightRad), -Math.sin(lightRad), WATER_RIPPLE_LIGHT_HEIGHT);
  gl.uniform1f(uniforms.uSlope, WATER_RIPPLE_SLOPE);
  gl.uniform1f(uniforms.uHighlight, WATER_RIPPLE_HIGHLIGHT);
  gl.uniform1f(uniforms.uSpecular, WATER_RIPPLE_SPECULAR);
  gl.uniform1f(uniforms.uShininess, WATER_RIPPLE_SHININESS);
  gl.uniform1f(uniforms.uShadow, WATER_RIPPLE_SHADOW);
  gl.uniform3f(uniforms.uColor, ...WATER_RIPPLE_COLOR_RGB);
  gl.uniform1f(uniforms.uOpacity, opacity);

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, VERTEX_COUNT);
}

/**
 * 使い終わった WebGL のものを GPU から消す（後片付け）。
 * 消さないと、波紋を出すたびに GPU のメモリがたまっていってしまう。
 */
export function disposeRippleGl(rippleGl: RippleGl): void {
  const { gl, buffer, dropProgram, stepProgram, renderProgram, surfaces } = rippleGl;
  for (const surface of surfaces) {
    gl.deleteFramebuffer(surface.framebuffer);
    gl.deleteTexture(surface.texture);
  }
  for (const shader of [dropProgram, stepProgram, renderProgram]) gl.deleteProgram(shader.program);
  gl.deleteBuffer(buffer);
}
