/** 目視レビュー専用ウィンドウと再生間隔の設定。 */
export const VISUAL_REVIEW_WIDTH = 960;
export const VISUAL_REVIEW_HEIGHT = 540;
export const VISUAL_REVIEW_BACKGROUND_COLOR = '#172033';
export const VISUAL_REVIEW_START_DELAY_MS = 1_000;
export const VISUAL_REVIEW_INTERVAL_MS = 3_000;
export const VISUAL_REVIEW_END_DELAY_MS = 3_000;
export const VISUAL_REVIEW_EFFECT_TIMEOUT_MS = 10_000;
export const VISUAL_REVIEW_COMMAND_TIMEOUT_MS = 60_000;

export const isVisualReview = process.env.DGIT_VISUAL_REVIEW === '1';
export const isVisualReviewGui = isVisualReview && process.env.DGIT_VISUAL_REVIEW_GUI === '1';
export const isVisualReviewFullscreen =
  isVisualReview && (isVisualReviewGui || process.env.DGIT_VISUAL_REVIEW_FULLSCREEN === '1');
