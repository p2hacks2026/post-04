/**
 * 【このファイルの役割】電車の電光掲示板のように、文字が右から左へ流れる演出の部品
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 流す文字は、dgit から届いた結果のコミットメッセージ（event.stats.commitMessage）です。
 * 取れなかったときは、ledTickerConfig.ts の LED_FALLBACK_TEXT を流します。
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 画面の中央に、黒い掲示板が上下に開く
 *   3. 文字を「LED の点の並び」に直して、右はしから左へ1ドットずつ流す
 *   4. 文字が左はしから出きったら、掲示板が閉じて onFinish を呼ぶ
 *
 * ▼ 文字を LED の点に直すしくみ
 *   見えない小さな canvas に、ドット文字のフォント（DotGothic16）で文字を書き、
 *   1ドットずつ「インクが乗っているか」を調べて、乗っていれば LED を光らせる。
 *   フォントはアプリに同梱しているので（styles/fonts.css）、どの OS でも同じ見た目になる。
 *
 * 色・大きさ・速さは同じフォルダの ledTickerConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  LED_BOARD_COLOR,
  LED_BOARD_HEIGHT_RATIO,
  LED_DOT_SIZE_RATIO,
  LED_FALLBACK_TEXT,
  LED_FRAME_COLOR,
  LED_GLOW_BLUR_PX,
  LED_GLOW_COLOR,
  LED_OFF_COLOR,
  LED_ON_COLOR,
  LED_OPEN_MS,
  LED_PADDING_DOTS,
  LED_ROWS,
  LED_SCROLL_DOTS_PER_SEC,
  LED_START_DELAY_MS,
  LED_TEXT_DECORATION,
} from './ledTickerConfig';
import './LedTicker.css';

/** 掲示板で使うフォント（styles/fonts.css で読み込んでいるもの） */
const LED_FONT_FAMILY = "'DotGothic16'";

/** 流す文字を決める（コミットメッセージの1行目。無ければ代わりの文字） */
function makeText(commitMessage: string | undefined): string {
  const firstLine = commitMessage?.split('\n')[0].trim();
  const body = firstLine || LED_FALLBACK_TEXT;
  return LED_TEXT_DECORATION ? `${LED_TEXT_DECORATION} ${body} ${LED_TEXT_DECORATION}` : body;
}

/**
 * 文字を LED の点の並びに直す
 * @returns columns[x][y] … 左から x 列目・上から y 行目の LED が光るなら true
 */
function textToDots(text: string): boolean[][] {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  // フォントの大きさ ＝ LED の縦の数 にすると、フォントの1ドットが LED 1つにぴったり重なる
  const font = `${LED_ROWS}px ${LED_FONT_FAMILY}`;
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width);
  canvas.width = Math.max(1, width);
  canvas.height = LED_ROWS;

  // canvas の大きさを変えると設定がリセットされるので、もう一度フォントを決めてから書く
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, 0, LED_ROWS / 2);

  // 1ドットずつ、インクが半分以上乗っていれば「光る」にする
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const columns: boolean[][] = [];
  for (let x = 0; x < canvas.width; x++) {
    const column: boolean[] = [];
    for (let y = 0; y < LED_ROWS; y++) {
      const alpha = data[(y * canvas.width + x) * 4 + 3];
      column.push(alpha >= 128);
    }
    columns.push(column);
  }
  return columns;
}

function LedTicker({ onFinish, event }: EffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const commitMessage = event.stats.commitMessage;

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    // 画面の大きさに合わせる（高解像度の画面でもくっきり見えるように、画素数を増やす）
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.scale(pixelRatio, pixelRatio);

    // 掲示板の大きさと、LED の間隔
    const boardHeight = height * LED_BOARD_HEIGHT_RATIO;
    const pitch = boardHeight / (LED_ROWS + LED_PADDING_DOTS * 2); // LED どうしの間隔（px）
    const dotRadius = (pitch * LED_DOT_SIZE_RATIO) / 2;
    const visibleColumns = Math.ceil(width / pitch); // 横に並ぶ LED の数
    const boardTop = (height - boardHeight) / 2;
    const dotsTop = boardTop + pitch * LED_PADDING_DOTS; // いちばん上の LED の行の位置

    let frameId = 0;
    let cancelled = false;

    // フォントの読み込みを待ってから始める（待たないと、別のフォントで LED に直してしまう）
    document.fonts.load(`${LED_ROWS}px ${LED_FONT_FAMILY}`).finally(() => {
      if (cancelled) return;
      const columns = textToDots(makeText(commitMessage));

      // 文字が右はしの外から始まり、左はしの外へ出きるまでに進むドット数と、かかる時間
      const totalSteps = visibleColumns + columns.length;
      const scrollMs = (totalSteps / LED_SCROLL_DOTS_PER_SEC) * 1000;
      const closeStart = LED_OPEN_MS + LED_START_DELAY_MS + scrollMs; // 掲示板を閉じ始める時刻
      const startTime = performance.now();

      // 1コマぶん描く（requestAnimationFrame から毎コマ呼ばれる）
      const drawFrame = (now: number) => {
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, width, height);

        // 終わり：閉じきったら onFinish
        if (elapsed >= closeStart + LED_OPEN_MS) {
          onFinishRef.current();
          return;
        }

        // 掲示板の開き具合（0 = 閉じている 〜 1 = 開いている）。上下に開いて、上下から閉じる
        const open =
          elapsed < LED_OPEN_MS
            ? elapsed / LED_OPEN_MS
            : elapsed > closeStart
              ? 1 - (elapsed - closeStart) / LED_OPEN_MS
              : 1;

        // 掲示板の板とふち（開き具合に合わせて、まん中から上下に広げる）
        const visibleHeight = boardHeight * open;
        const visibleTop = boardTop + (boardHeight - visibleHeight) / 2;
        ctx.fillStyle = LED_BOARD_COLOR;
        ctx.fillRect(0, visibleTop, width, visibleHeight);
        ctx.strokeStyle = LED_FRAME_COLOR;
        ctx.lineWidth = pitch / 2;
        ctx.strokeRect(-pitch, visibleTop, width + pitch * 2, visibleHeight);

        // 開ききるまでは LED を出さない
        if (open < 1) {
          frameId = requestAnimationFrame(drawFrame);
          return;
        }

        // いま文字が何ドット進んだか（本物の掲示板のように、1ドットずつカクカク進む）
        const scrollElapsed = Math.max(0, elapsed - LED_OPEN_MS - LED_START_DELAY_MS);
        const step = Math.floor((scrollElapsed / 1000) * LED_SCROLL_DOTS_PER_SEC);
        // 掲示板の左から col 列目に表示する、文字の列の番号（文字は右はしの外から入ってくる）
        const textOffset = step - visibleColumns;

        // 消えている LED と光っている LED を、それぞれ1つの形にまとめて、1回で塗る（速くするため）
        const offPath = new Path2D();
        const onPath = new Path2D();
        for (let col = 0; col < visibleColumns; col++) {
          const column = columns[col + textOffset];
          const x = col * pitch + pitch / 2;
          for (let row = 0; row < LED_ROWS; row++) {
            const y = dotsTop + row * pitch + pitch / 2;
            const path = column?.[row] ? onPath : offPath;
            path.moveTo(x + dotRadius, y);
            path.arc(x, y, dotRadius, 0, Math.PI * 2);
          }
        }
        ctx.fillStyle = LED_OFF_COLOR;
        ctx.fill(offPath);
        ctx.fillStyle = LED_ON_COLOR;
        ctx.shadowColor = LED_GLOW_COLOR;
        ctx.shadowBlur = LED_GLOW_BLUR_PX;
        ctx.fill(onPath);
        ctx.shadowBlur = 0;

        frameId = requestAnimationFrame(drawFrame);
      };

      frameId = requestAnimationFrame(drawFrame);
    });

    // この部品が画面から消えるとき（途中で止められたときも）、描くのをやめる
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [commitMessage]);

  return <canvas ref={canvasRef} className="led-ticker" />;
}

export default LedTicker;
