/**
 * 【このファイルの役割】雷を描くための WebGL の「準備」「1フレーム描く」「後片付け」の道具
 *
 * WebGL は GPU（グラフィックボード）に絵を描かせる仕組みです。
 * 描き始める前に、次の準備が必要です。
 *   1. canvas から WebGL を取り出す
 *   2. シェーダー（GPU への手順書）を GPU 用にコンパイルする
 *   3. 2つのシェーダー（VERTEX と FRAGMENT）を1つのプログラムにつなぐ（リンク）
 *   4. 「画面全体に描く」ための四角形を GPU に渡す
 *   5. シェーダーに値を渡すための「差し込み口（uniform）」の場所を調べておく
 *
 * LightningStrike.tsx からは、次の3つを使います。
 *   - setupLightningGl()   … 上の準備をまとめてやる（失敗したら null）
 *   - drawLightningFrame() … uniform に値を入れて、1フレーム分を描く
 *   - disposeLightningGl() … 使い終わったものを GPU から消す（後片付け）
 */
import {
  LIGHTNING_BRANCHES,
  LIGHTNING_COLOR,
  LIGHTNING_FLICKER,
  LIGHTNING_GLOW,
  LIGHTNING_INTENSITY,
  LIGHTNING_MAX_PIXEL_RATIO,
  LIGHTNING_SIZE,
  LIGHTNING_THICKNESS,
} from './lightningConfig';
import type { StrikeEnvelope } from './lightningMotion';
import { FRAGMENT, MAX_STRIKES, VERTEX } from './lightningShader';

// シェーダー（FRAGMENT）の中に書かれている uniform の名前の一覧（21個）
// ここに書いた名前で、JS からシェーダーに値を渡す
export const UNIFORM_NAMES = [
  'uResolution',
  'uPhase',
  'uColor',
  'uIntensity',
  'uSize',
  'uThickness',
  'uGlow',
  'uFlicker',
  'uBranches',
  'uXOffset',
  'uAngle',
  'uSpread',
  'uBolts',
  'uPointer',
  'uStrikes',
  'uStrikeInfo',
  'uFlash',
  'uIntro',
  'uLight',
  'uFade',
  'uOpacity',
] as const;

// 'uResolution' | 'uPhase' | ... という型（名前の書きまちがいを赤線で教えてくれる）
export type UniformName = (typeof UNIFORM_NAMES)[number];

// 「uniform の名前 → GPU の中の場所」の対応表
export type UniformLocations = Record<UniformName, WebGLUniformLocation | null>;

// 準備が終わったものをまとめた箱
export interface LightningGl {
  canvas: HTMLCanvasElement; // 描く先の canvas
  gl: WebGL2RenderingContext; // WebGL 本体
  program: WebGLProgram; // つないだシェーダー
  buffer: WebGLBuffer; // 画面全体の四角形
  uniforms: UniformLocations; // uniform の場所
}

// 1フレームを描くのに必要な値
export interface LightningFrame {
  phase: number; // 揺れの時間（0 〜 1）
  strikeXRatio: number; // 落ちる場所の横の位置（画面の左から何割か）
  strikeYRatio: number; // 稲妻の先が届く高さ（画面の上から何割か）
  seed: number; // 稲妻の形のもと
  envelope: StrikeEnvelope; // その瞬間の雷の状態（lightningMotion.ts で計算）
}

// 画面全体を覆う四角形の4つの角（左下・右下・左上・右上）
// WebGL では、画面の左下が (-1, -1)、右上が (1, 1) と決まっている
const FULL_SCREEN_QUAD = [-1, -1, 1, -1, -1, 1, 1, 1];

// 1つの角が持つ数の個数（x と y の2つ）
const POSITION_COMPONENTS = 2;

// 四角形の角の数（8個の数 ÷ 2 = 4つの角）
const VERTEX_COUNT = FULL_SCREEN_QUAD.length / POSITION_COMPONENTS;

// vec4（数4つ）の大きさ
const VEC4_SIZE = 4;

// 稲妻を、画面の上の端よりさらに上から始めるための余白（React Bits と同じ）
const STRIKE_REACH_MARGIN = 0.2;

// '#rrggbb' の読み方：16進数で、2文字ずつ（rr, gg, bb）。1色は 0 〜 255
const HEX_RADIX = 16;
const COLOR_CHANNEL_STARTS = [0, 2, 4];
const COLOR_CHANNEL_LENGTH = 2;
const COLOR_CHANNEL_MAX = 255;

/**
 * '#4d6bff' のような色を、シェーダーで使う [赤, 緑, 青]（それぞれ 0 〜 1）に変える。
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

// 雷の色は変わらないので、最初に1回だけ変換しておく
const LIGHTNING_RGB = hexToRgb(LIGHTNING_COLOR);

/**
 * シェーダー1つを GPU 用にコンパイルする。
 * 失敗したら、理由をコンソールに出して null を返す。
 */
function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source); // 手順書（文字列）を渡す
  gl.compileShader(shader); // GPU 用に変換する

  // うまく変換できたか確かめる（失敗したら、どこがまちがいかを表示する）
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(
      '[LightningStrike] シェーダーのコンパイルに失敗しました',
      gl.getShaderInfoLog(shader),
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * canvas の「中身の細かさ（ピクセル数）」を、画面に表示されている大きさに合わせる。
 * CSS で広げただけだと中身は 300×150 のままで、ぼやけてしまうため。
 */
function resizeCanvas(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  const pixelRatio = Math.min(window.devicePixelRatio, LIGHTNING_MAX_PIXEL_RATIO);
  const width = Math.round(canvas.clientWidth * pixelRatio);
  const height = Math.round(canvas.clientHeight * pixelRatio);

  // 大きさが変わったときだけ合わせ直す（毎フレーム変えると重いため）
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height); // WebGL に「この大きさで描いて」と伝える
  }
}

/**
 * 雷を描くための WebGL の準備をまとめてする。
 * WebGL が使えない・シェーダーが壊れている、などのときは null を返す。
 */
export function setupLightningGl(canvas: HTMLCanvasElement): LightningGl | null {
  // 1. canvas から WebGL2 を取り出す
  //    alpha: true … 背景を透明にできるようにする（overlay なので必須）
  //    premultipliedAlpha: true … シェーダーの色の出し方に合わせる（React Bits と同じ）
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) {
    console.error('[LightningStrike] WebGL2 が使えません');
    return null;
  }

  // 2. 2つのシェーダーをコンパイルする
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  // 3. 2つのシェーダーを1つのプログラムにつなぐ（リンク）
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  // つないだあとは、シェーダー単体はもういらないので消す
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(
      '[LightningStrike] シェーダーのリンクに失敗しました',
      gl.getProgramInfoLog(program),
    );
    gl.deleteProgram(program);
    return null;
  }

  // これから使うプログラムとして選ぶ
  gl.useProgram(program);

  // 4. 画面全体の四角形を GPU に渡し、シェーダーの aPosition につなぐ
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(FULL_SCREEN_QUAD), gl.STATIC_DRAW);

  const positionLocation = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, POSITION_COMPONENTS, gl.FLOAT, false, 0, 0);

  // 5. uniform の場所を、名前ごとに調べておく（毎フレーム調べると遅いので、最初に1回だけ）
  const uniforms = Object.fromEntries(
    UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as UniformLocations;

  return { canvas, gl, program, buffer, uniforms };
}

/**
 * uniform に値を入れて、雷を1フレーム分描く。
 * LightningStrike.tsx から、毎フレーム（1秒に約60回）呼ばれる。
 */
export function drawLightningFrame(lightningGl: LightningGl, frame: LightningFrame): void {
  const { canvas, gl, uniforms } = lightningGl;
  const { envelope } = frame;

  resizeCanvas(gl, canvas);

  // 画面の割合（0 〜 1）を、シェーダーの座標に変える
  // シェーダーでは、画面の縦が -1（下）〜 1（上）、横は縦に合わせて -横長比 〜 横長比
  const aspect = canvas.width / canvas.height;
  const strikeX = (2 * frame.strikeXRatio - 1) * aspect;
  const strikeY = 1 - 2 * frame.strikeYRatio;
  // 落ちる場所から、画面の上の端（+ 余白）までの長さ
  const reach = 1 - strikeY + STRIKE_REACH_MARGIN;

  // 雷（strike）の情報。シェーダーは MAX_STRIKES 個ぶん受け取るが、使うのは1つ目だけ
  // （残りは 0 のまま = 強さ 0 なので描かれない）
  const strikes = new Float32Array(MAX_STRIKES * VEC4_SIZE);
  strikes.set([strikeX, strikeY, reach * envelope.frontScale, envelope.strength]);
  const strikeInfo = new Float32Array(MAX_STRIKES * VEC4_SIZE);
  strikeInfo.set([frame.seed, reach, envelope.isLaunched ? 1 : 0, 0]);

  // ── 毎回変わる値 ──
  gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
  gl.uniform1f(uniforms.uPhase, frame.phase);
  gl.uniform4fv(uniforms.uStrikes, strikes);
  gl.uniform4fv(uniforms.uStrikeInfo, strikeInfo);
  gl.uniform1f(uniforms.uFlash, envelope.flash);

  // ── 見た目（effects/LightningStrike/lightningConfig.ts の値） ──
  gl.uniform3f(uniforms.uColor, ...LIGHTNING_RGB);
  gl.uniform1f(uniforms.uIntensity, LIGHTNING_INTENSITY);
  gl.uniform1f(uniforms.uSize, LIGHTNING_SIZE);
  gl.uniform1f(uniforms.uThickness, LIGHTNING_THICKNESS);
  gl.uniform1f(uniforms.uGlow, LIGHTNING_GLOW);
  gl.uniform1f(uniforms.uFlicker, LIGHTNING_FLICKER);
  gl.uniform1f(uniforms.uBranches, LIGHTNING_BRANCHES);

  // ── 今回は使わない機能なので、止めておく値 ──
  gl.uniform1i(uniforms.uBolts, 0); // ずっと出ている稲妻：0本（落ちる雷だけ描く）
  gl.uniform1f(uniforms.uXOffset, 0); // ずっと出ている稲妻の位置（使わない）
  gl.uniform1f(uniforms.uSpread, 0); // ずっと出ている稲妻の間隔（使わない）
  gl.uniform1f(uniforms.uAngle, 0); // 傾き：なし（まっすぐ上から落ちる）
  gl.uniform4f(uniforms.uPointer, 0, 0, 0, 0); // マウスへの反応：なし
  gl.uniform1f(uniforms.uIntro, 1); // 登場演出：最初から終わっている状態
  gl.uniform1f(uniforms.uLight, 0); // 明るい背景用の描き方：使わない
  gl.uniform1f(uniforms.uFade, 0); // 画面の端をぼかす：しない
  gl.uniform1f(uniforms.uOpacity, 1); // 全体の濃さ：そのまま

  // 前のフレームの絵を消して（透明にして）から、画面全体の四角形を描く
  // → GPU が全ピクセルで FRAGMENT シェーダーを実行して、雷が描かれる
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, VERTEX_COUNT);
}

/**
 * 使い終わった WebGL のものを GPU から消す（後片付け）。
 * 消さないと、雷が落ちるたびに GPU のメモリがたまっていってしまう。
 */
export function disposeLightningGl({ gl, program, buffer }: LightningGl): void {
  gl.deleteBuffer(buffer);
  gl.deleteProgram(program);
}
