/**
 * 【このファイルの役割】魔法陣を「画面のどこに・どの大きさで・どう傾けて」置くかを決める
 *
 * 魔法陣は平らな canvas に描き、CSS の 3D（perspective + rotateY + rotateX）で斜めに倒します。
 * 光の柱を「魔法陣の真上の向き」に合わせるため、CSS と同じ計算で、真上の点が画面のどこに見えるかも出します。
 */
import {
  MAGIC_CIRCLE_CENTER_Y_RATIO,
  MAGIC_CIRCLE_EYE_ABOVE_RATIO,
  MAGIC_CIRCLE_MAX_PIXEL_RATIO,
  MAGIC_CIRCLE_PERSPECTIVE_PX,
  MAGIC_CIRCLE_PLATE_SIZE_RATIO,
  MAGIC_CIRCLE_RADIUS_HEIGHT_RATIO,
  MAGIC_CIRCLE_RADIUS_WIDTH_RATIO,
  MAGIC_CIRCLE_TILT_X_DEG,
  MAGIC_CIRCLE_TILT_Y_DEG,
} from './magicCircleConfig';

// 画面の上の点（px）
export interface Point {
  x: number;
  y: number;
}

// 置き方をまとめたもの
export interface CircleLayout {
  width: number; // 画面の横幅（CSS の px）
  height: number; // 画面の高さ（CSS の px）
  pixelRatio: number; // CSS の 1px が canvas の何ピクセルか
  radius: number; // 魔法陣の半径（px）
  centerX: number; // 魔法陣の中心（px）
  centerY: number;
  plateSize: number; // 魔法陣を描く canvas の1辺（px）
  normal: { x: number; y: number; z: number }; // 魔法陣の「真上」の向き（画面の座標。下が +y）
  eye: Point; // 目線の場所（CSS の perspective-origin）
}

const DEG_TO_RAD = Math.PI / 180;

/**
 * 画面の大きさから、魔法陣の置き方を決める。
 */
export function calcCircleLayout(width: number, height: number): CircleLayout {
  const radius = Math.min(
    width * MAGIC_CIRCLE_RADIUS_WIDTH_RATIO,
    height * MAGIC_CIRCLE_RADIUS_HEIGHT_RATIO,
  );
  const centerX = width / 2;
  const centerY = height * MAGIC_CIRCLE_CENTER_Y_RATIO;

  // 平らな面の真上 (0, 0, 1) に、rotateY(ty) rotateX(tx) をかけた向き（CSS と同じ回し方）
  const tiltX = MAGIC_CIRCLE_TILT_X_DEG * DEG_TO_RAD;
  const tiltY = MAGIC_CIRCLE_TILT_Y_DEG * DEG_TO_RAD;
  const depthAfterTiltX = Math.cos(tiltX);
  const normal = {
    x: depthAfterTiltX * Math.sin(tiltY),
    y: -Math.sin(tiltX),
    z: depthAfterTiltX * Math.cos(tiltY),
  };

  return {
    width,
    height,
    pixelRatio: Math.min(window.devicePixelRatio || 1, MAGIC_CIRCLE_MAX_PIXEL_RATIO),
    radius,
    centerX,
    centerY,
    plateSize: radius * MAGIC_CIRCLE_PLATE_SIZE_RATIO,
    normal,
    eye: { x: centerX, y: centerY - height * MAGIC_CIRCLE_EYE_ABOVE_RATIO },
  };
}

/**
 * 決めた置き方を、HTML の要素（3D の舞台と、魔法陣の板）に当てはめる。
 */
export function applyCircleLayout(
  layout: CircleLayout,
  scene: HTMLDivElement,
  plate: HTMLDivElement,
): void {
  scene.style.perspective = `${MAGIC_CIRCLE_PERSPECTIVE_PX}px`;
  scene.style.perspectiveOrigin = `${layout.eye.x}px ${layout.eye.y}px`;
  plate.style.left = `${layout.centerX - layout.plateSize / 2}px`;
  plate.style.top = `${layout.centerY - layout.plateSize / 2}px`;
  plate.style.width = `${layout.plateSize}px`;
  plate.style.height = `${layout.plateSize}px`;
  plate.style.transform = `rotateY(${MAGIC_CIRCLE_TILT_Y_DEG}deg) rotateX(${MAGIC_CIRCLE_TILT_X_DEG}deg)`;
}

/**
 * 魔法陣の中心から「真上」へ heightPx だけ上がった点が、画面のどこに見えるか。
 * CSS の perspective と同じ計算（奥行き z の点は、目線に向かって P / (P - z) 倍に引き寄せられる）。
 */
export function projectAbove(layout: CircleLayout, heightPx: number): Point {
  const { normal, eye } = layout;
  const x = layout.centerX + normal.x * heightPx;
  const y = layout.centerY + normal.y * heightPx;
  const z = normal.z * heightPx;
  const scale = MAGIC_CIRCLE_PERSPECTIVE_PX / (MAGIC_CIRCLE_PERSPECTIVE_PX - z);
  return { x: eye.x + (x - eye.x) * scale, y: eye.y + (y - eye.y) * scale };
}
