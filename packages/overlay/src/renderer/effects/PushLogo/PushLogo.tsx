/**
 * 【このファイルの役割】「PUSH!!」の文字が、やかましく飛んできてドーンと着地する演出の部品
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 文字が奥から、くるくる回りながら手前へ飛んでくる（画面より大きくなる）
 *   3. そこから一気に縮んで、ドーンと着地する。つぶれて、跳ね返って、落ち着く
 *   4. もう一度ちょっと跳び上がって、空中で横にくるっと回り、またドーンと着地する
 *      着地するたびに、文字がガタガタ揺れ、足もとから土ぼこりが舞う（canvas）
 *      1回目に着地してからは、文字そのものが輝く（光が走る・まわりが光る・星がキラッと光る）
 *   5. しばらくドクドク脈打つ
 *   6. 手前に吹き飛んで消え、onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * 着地に合わせて画面全体を光らせたいときは、constants/effectRules.ts の steps で
 * waitMs に PUSH_LOGO_LAND_MS を書き、次の段で ScreenFlash などを出してください。
 *
 * 文字の見た目（金属っぽいふち・銀の厚み・つや）は PushLogo.css、
 * 動きは JavaScript（Web Animations API）、土ぼこりは canvas で描いています。
 * フォント（Kanit Black Italic）はアプリに同梱しているので（styles/fonts.css）、どの OS でも同じ見た目になる。
 *
 * 文字・色・時間・動きは同じフォルダの pushLogoConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { EffectProps } from '../effectTypes';
import { PushCutInWithSound } from '../PushCutIn/PushCutIn';
import {
  PUSH_LOGO_BASE_OFFSET_EM,
  PUSH_LOGO_BASE_WIDTH_EM,
  PUSH_LOGO_BOUNCE_MS,
  PUSH_LOGO_DURATION_MS,
  PUSH_LOGO_DUST_ALPHA,
  PUSH_LOGO_DUST_COLORS,
  PUSH_LOGO_DUST_COUNT,
  PUSH_LOGO_DUST_DRAG,
  PUSH_LOGO_DUST_END_RADIUS_PX,
  PUSH_LOGO_DUST_GROUND_RATIO,
  PUSH_LOGO_DUST_LIFE_MS,
  PUSH_LOGO_DUST_SPAWN_WIDTH_RATIO,
  PUSH_LOGO_DUST_SPEED_X,
  PUSH_LOGO_DUST_SPEED_Y,
  PUSH_LOGO_DUST_START_RADIUS_PX,
  PUSH_LOGO_EXIT_MS,
  PUSH_LOGO_FILL_BOTTOM,
  PUSH_LOGO_FILL_DEEP,
  PUSH_LOGO_FILL_LOWER,
  PUSH_LOGO_FILL_TOP,
  PUSH_LOGO_FILL_UPPER,
  PUSH_LOGO_FONT_SIZE_VW,
  PUSH_LOGO_GLOSS_STRIPE,
  PUSH_LOGO_GLOSS_TOP,
  PUSH_LOGO_GOLD_COLORS,
  PUSH_LOGO_GOLD_WIDTH_EM,
  PUSH_LOGO_HOLD_MS,
  PUSH_LOGO_HOP_HEIGHT_VH,
  PUSH_LOGO_HOP_SPIN_TURNS,
  PUSH_LOGO_HOP_UP_MS,
  PUSH_LOGO_IMPACT_SHAKE_MS,
  PUSH_LOGO_IMPACT_SHAKE_PX,
  PUSH_LOGO_INNER_LINE,
  PUSH_LOGO_INNER_LINE_WIDTH_EM,
  PUSH_LOGO_LAND_MS,
  PUSH_LOGO_OUTLINE,
  PUSH_LOGO_OUTLINE_WIDTH_EM,
  PUSH_LOGO_PERSPECTIVE_PX,
  PUSH_LOGO_PULSE_MS,
  PUSH_LOGO_PULSE_SCALE,
  PUSH_LOGO_SECOND_LAND_MS,
  PUSH_LOGO_SILVER_COLORS,
  PUSH_LOGO_SILVER_OFFSET_EM,
  PUSH_LOGO_SILVER_WIDTH_EM,
  PUSH_LOGO_SIDE_PADDING_EM,
  PUSH_LOGO_SKEW_DEG,
  PUSH_LOGO_SLAM_FROM_SCALE,
  PUSH_LOGO_SPIN_IN_MS,
  PUSH_LOGO_SPIN_TURNS,
  PUSH_LOGO_SQUASH_X,
  PUSH_LOGO_SQUASH_Y,
  PUSH_LOGO_GLOW_COLOR,
  PUSH_LOGO_GLOW_MAX_PX,
  PUSH_LOGO_GLOW_MIN_PX,
  PUSH_LOGO_GLOW_MS,
  PUSH_LOGO_SHINE_INTERVAL_MS,
  PUSH_LOGO_SHINE_SWEEP_MS,
  PUSH_LOGO_SHINE_COLOR,
  PUSH_LOGO_SPARKLE_COLOR,
  PUSH_LOGO_SPARKLE_COUNT,
  PUSH_LOGO_SPARKLE_SIZE_EM,
  PUSH_LOGO_SPARKLE_TWINKLE_MS,
  PUSH_LOGO_TEXT,
} from './pushLogoConfig';
import './PushLogo.css';

/** 文字で使うフォント（styles/fonts.css で読み込んでいるもの） */
const PUSH_LOGO_FONT_FAMILY = "'Kanit Black Italic'";

/** 重ねる文字の種類（下から順に。PushLogo.css の .push-logo__layer--〜 と対応） */
const LAYERS = ['base', 'silver', 'outline', 'gold', 'line', 'fill', 'gloss', 'shine'] as const;

/** 色の一覧から、上から下へのグラデーションを作る */
const verticalGradient = (colors: string[]) => `linear-gradient(to bottom, ${colors.join(', ')})`;

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * 文字の形・回転・大きさを、いつも同じ並びの transform にする
 * （並びがそろっていないと、アニメーションの途中がなめらかにならないため）
 */
const logoTransform = (
  rotateY: number,
  rotate: number,
  scaleX: number,
  scaleY = scaleX,
  liftVh = 0, // 上へ持ち上げる高さ（画面の高さを 100 としたときの大きさ）
) =>
  `perspective(${PUSH_LOGO_PERSPECTIVE_PX}px) translateY(${-liftVh}vh) rotateY(${rotateY}deg) rotate(${rotate}deg) scale(${scaleX}, ${scaleY})`;

/** 土ぼこり 1つ分 */
type Dust = {
  x: number;
  y: number;
  vx: number; // 1コマで進む量
  vy: number;
  bornMs: number; // 出てきた時刻（演出が始まってから何ミリ秒か）
  color: string;
};

/** 地面（groundY）の上、left 〜 right の間から、外側へ広がる土ぼこりを作る */
function makeDust(left: number, right: number, groundY: number, bornMs: number): Dust[] {
  const center = (left + right) / 2;
  return Array.from({ length: PUSH_LOGO_DUST_COUNT }, (_, i) => {
    const x = random(left, right);
    const side = x < center ? -1 : 1; // まん中より左なら左へ、右なら右へ広がる
    return {
      x,
      y: groundY + random(-4, 4),
      vx: side * random(0.3, 1) * PUSH_LOGO_DUST_SPEED_X,
      vy: -random(0.2, 1) * PUSH_LOGO_DUST_SPEED_Y,
      bornMs,
      color: PUSH_LOGO_DUST_COLORS[i % PUSH_LOGO_DUST_COLORS.length],
    };
  });
}

function PushLogoAnimation({ onFinish }: Pick<EffectProps, 'onFinish'>) {
  const textRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skewRef = useRef<HTMLDivElement>(null);
  const sparklesRef = useRef<HTMLDivElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const text = textRef.current;
    const pulse = pulseRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const skew = skewRef.current;
    const sparkles = sparklesRef.current;
    if (!text || !pulse || !stage || !canvas || !ctx || !skew || !sparkles) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    const animations: Animation[] = [];
    let cancelled = false;
    let frameId = 0;

    // フォントの読み込みを待ってから始める（待たないと、一瞬ふつうのフォントで表示されてしまう）
    document.fonts.load(`1em ${PUSH_LOGO_FONT_FAMILY}`).finally(() => {
      if (cancelled) return;

      // 区切りの時刻が、全体のどのあたりか（0 〜 1）
      const total = PUSH_LOGO_DURATION_MS;
      const at = (ms: number) => ms / total;
      const turns = PUSH_LOGO_SPIN_TURNS * 360;
      const hopTurns = PUSH_LOGO_HOP_SPIN_TURNS * 360;
      const settled1Ms = PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS; // 1回目の着地で落ち着いた
      const hopTopMs = settled1Ms + PUSH_LOGO_HOP_UP_MS; // いちばん高く跳び上がった
      const land2Ms = PUSH_LOGO_SECOND_LAND_MS; // 2回目に着地した
      const settled2Ms = land2Ms + PUSH_LOGO_BOUNCE_MS; // 2回目の着地で落ち着いた

      // 着地したときの「つぶれる → 跳ね返る → 落ち着く」（rotateY は、その時点の回転のまま）
      const landingFrames = (landMs: number, rotateY: number): Keyframe[] => [
        {
          offset: at(landMs),
          opacity: 1,
          transform: logoTransform(rotateY, 0, PUSH_LOGO_SQUASH_X, PUSH_LOGO_SQUASH_Y),
          easing: 'ease-out',
        },
        {
          offset: at(landMs + PUSH_LOGO_BOUNCE_MS / 2),
          opacity: 1,
          transform: logoTransform(rotateY, 0, 2 - PUSH_LOGO_SQUASH_X, 2 - PUSH_LOGO_SQUASH_Y),
          easing: 'ease-in-out',
        },
        {
          offset: at(landMs + PUSH_LOGO_BOUNCE_MS),
          opacity: 1,
          transform: logoTransform(rotateY, 0, 1),
          easing: 'ease-out', // 跳び上がるときは、だんだん遅く
        },
      ];

      // 1. 文字：回りながら飛んでくる → ドーン → ちょっと跳んでくるっと回る → ドーン → （脈打つ）→ 吹き飛ぶ
      //    2回目の着地のあとは rotateY を hopTurns のままにする（0 に戻すと、もう一度回ってしまうため）
      const textAnimation = text.animate(
        [
          {
            offset: 0,
            opacity: 0,
            transform: logoTransform(-360, -turns, 0.05),
            easing: 'ease-out',
          },
          {
            offset: at(PUSH_LOGO_SPIN_IN_MS),
            opacity: 1,
            transform: logoTransform(0, 0, PUSH_LOGO_SLAM_FROM_SCALE),
            easing: 'ease-in',
          },
          ...landingFrames(PUSH_LOGO_LAND_MS, 0),
          {
            offset: at(hopTopMs),
            opacity: 1,
            transform: logoTransform(hopTurns / 2, 0, 1, 1, PUSH_LOGO_HOP_HEIGHT_VH),
            easing: 'ease-in', // 落ちるときは、だんだん速く
          },
          ...landingFrames(land2Ms, hopTurns),
          {
            offset: at(total - PUSH_LOGO_EXIT_MS),
            opacity: 1,
            transform: logoTransform(hopTurns, 0, 1),
            easing: 'ease-in',
          },
          {
            offset: 1,
            opacity: 0,
            transform: logoTransform(hopTurns, 0, PUSH_LOGO_SLAM_FROM_SCALE * 2),
          },
        ],
        { duration: total, fill: 'forwards' },
      );
      // 文字が吹き飛びきったら onFinish を呼ぶ → 一覧から消える
      textAnimation.onfinish = () => onFinishRef.current();
      animations.push(textAnimation);

      // 2. 脈打つ（落ち着いてから、吹き飛ぶまでのあいだ）
      animations.push(
        pulse.animate(
          [
            { transform: 'scale(1)' },
            { transform: `scale(${PUSH_LOGO_PULSE_SCALE})` },
            { transform: 'scale(1)' },
          ],
          {
            duration: PUSH_LOGO_PULSE_MS,
            delay: settled2Ms,
            iterations: Math.max(1, Math.floor(PUSH_LOGO_HOLD_MS / PUSH_LOGO_PULSE_MS)),
            easing: 'ease-in-out',
          },
        ),
      );

      // 輝き：1回目に着地してから、吹き飛び始めるまでのあいだ
      const shineStartMs = PUSH_LOGO_LAND_MS;
      const shineEndMs = total - PUSH_LOGO_EXIT_MS;
      const shineTimes = (ms: number) => Math.max(1, Math.floor((shineEndMs - shineStartMs) / ms));

      // 2-1. 文字の上を、左から右へ光が走る（走ったあと、少し待ってからまた走る）
      const shineLayer = skew.querySelector<HTMLElement>('.push-logo__layer--shine');
      if (shineLayer) {
        animations.push(
          shineLayer.animate(
            [
              { offset: 0, backgroundPosition: '100% 0' },
              {
                offset: Math.min(1, PUSH_LOGO_SHINE_SWEEP_MS / PUSH_LOGO_SHINE_INTERVAL_MS),
                backgroundPosition: '0% 0',
              },
              { offset: 1, backgroundPosition: '0% 0' },
            ],
            {
              duration: PUSH_LOGO_SHINE_INTERVAL_MS,
              delay: shineStartMs,
              iterations: shineTimes(PUSH_LOGO_SHINE_INTERVAL_MS),
              easing: 'ease-in-out',
            },
          ),
        );
      }

      // 2-2. 文字のまわりが、強くなったり弱くなったりしながら光る
      const glow = (px: number) => `drop-shadow(0 0 ${px}px ${PUSH_LOGO_GLOW_COLOR})`;
      animations.push(
        skew.animate(
          [
            { filter: glow(PUSH_LOGO_GLOW_MIN_PX) },
            { filter: glow(PUSH_LOGO_GLOW_MAX_PX) },
            { filter: glow(PUSH_LOGO_GLOW_MIN_PX) },
          ],
          {
            duration: PUSH_LOGO_GLOW_MS,
            delay: shineStartMs,
            iterations: shineTimes(PUSH_LOGO_GLOW_MS),
            easing: 'ease-in-out',
          },
        ),
      );

      // 2-3. 文字の上のあちこちで、星がキラッと光る（場所はランダム、少しずつずらして光る）
      Array.from(sparkles.children).forEach((child, i) => {
        const sparkle = child as HTMLElement;
        sparkle.style.left = `${random(10, 90)}%`;
        sparkle.style.top = `${random(20, 75)}%`;
        animations.push(
          sparkle.animate(
            [
              { transform: 'translate(-50%, -50%) scale(0) rotate(0deg)', opacity: 0 },
              { transform: 'translate(-50%, -50%) scale(1) rotate(45deg)', opacity: 1 },
              { transform: 'translate(-50%, -50%) scale(0) rotate(90deg)', opacity: 0 },
            ],
            {
              duration: PUSH_LOGO_SPARKLE_TWINKLE_MS,
              // 星ごとに、光り始めをずらす
              delay: shineStartMs + (i * PUSH_LOGO_SPARKLE_TWINKLE_MS) / PUSH_LOGO_SPARKLE_COUNT,
              iterations: shineTimes(PUSH_LOGO_SPARKLE_TWINKLE_MS) - 1,
              easing: 'ease-in-out',
            },
          ),
        );
      });

      // 3. 着地するたびに、文字ごとガタガタ揺らす（だんだん小さく）
      const landingTimes = [PUSH_LOGO_LAND_MS, land2Ms];
      const shakeSteps = 10;
      landingTimes.forEach((landMs) => {
        const shakeFrames = Array.from({ length: shakeSteps + 1 }, (_, i) => {
          const strength = (1 - i / shakeSteps) * PUSH_LOGO_IMPACT_SHAKE_PX;
          return {
            transform: `translate(${random(-1, 1) * strength}px, ${random(-1, 1) * strength}px)`,
          };
        });
        animations.push(
          stage.animate(shakeFrames, { duration: PUSH_LOGO_IMPACT_SHAKE_MS, delay: landMs }),
        );
      });

      // 4. 土ぼこり（canvas）。着地するたびに、文字の足もとから左右へ舞い上がる
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      ctx.scale(pixelRatio, pixelRatio);

      // 文字の箱の位置から、地面の高さと、土ぼこりが出る左右のはしを決める
      const box = stage.getBoundingClientRect();
      const groundY = box.top + box.height * PUSH_LOGO_DUST_GROUND_RATIO;
      const dustHalfWidth = (box.width * PUSH_LOGO_DUST_SPAWN_WIDTH_RATIO) / 2;
      const dustLeft = box.left + box.width / 2 - dustHalfWidth;
      const dustRight = box.left + box.width / 2 + dustHalfWidth;

      const startTime = performance.now();
      let lastTime = startTime;
      let dusts: Dust[] = [];
      let nextLanding = 0; // 次に土ぼこりを出す着地は、landingTimes の何番目か

      const drawFrame = (now: number) => {
        const elapsed = now - startTime;
        // 画面の書きかえ速度が違っても同じ速さで動くように、「60fps の何コマぶん進んだか」を計算する
        const step = Math.min(3, (now - lastTime) / (1000 / 60));
        lastTime = now;
        if (elapsed >= total) return;

        // 着地した時刻をすぎたら、土ぼこりを足す
        if (nextLanding < landingTimes.length && elapsed >= landingTimes[nextLanding]) {
          dusts = dusts.concat(makeDust(dustLeft, dustRight, groundY, elapsed));
          nextLanding += 1;
        }

        ctx.clearRect(0, 0, width, height);
        dusts = dusts.filter((d) => elapsed - d.bornMs < PUSH_LOGO_DUST_LIFE_MS);
        dusts.forEach((d) => {
          const life = (elapsed - d.bornMs) / PUSH_LOGO_DUST_LIFE_MS; // 0（出たばかり）〜 1（消える）
          d.vx *= PUSH_LOGO_DUST_DRAG ** step;
          d.vy *= PUSH_LOGO_DUST_DRAG ** step;
          d.x += d.vx * step;
          d.y += d.vy * step;
          const radius =
            PUSH_LOGO_DUST_START_RADIUS_PX +
            (PUSH_LOGO_DUST_END_RADIUS_PX - PUSH_LOGO_DUST_START_RADIUS_PX) * life;
          // ふちがぼやけた丸にして、もくもくした煙に見せる
          const gradient = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, radius);
          gradient.addColorStop(0, d.color);
          gradient.addColorStop(1, 'transparent');
          ctx.globalAlpha = PUSH_LOGO_DUST_ALPHA * (1 - life);
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        frameId = requestAnimationFrame(drawFrame);
      };
      frameId = requestAnimationFrame(drawFrame);
    });

    // この部品が画面から消えるとき（途中で止められたときも）、アニメーションと土ぼこりを描くのをやめる
    return () => {
      cancelled = true;
      animations.forEach((animation) => animation.cancel());
      cancelAnimationFrame(frameId);
    };
  }, []);

  // 色や太さを、CSS の変数として PushLogo.css に渡す
  const style = {
    '--push-font-size': `${PUSH_LOGO_FONT_SIZE_VW}vw`,
    '--push-skew': `${PUSH_LOGO_SKEW_DEG}deg`,
    '--push-fill-top': PUSH_LOGO_FILL_TOP,
    '--push-fill-upper': PUSH_LOGO_FILL_UPPER,
    '--push-fill-lower': PUSH_LOGO_FILL_LOWER,
    '--push-fill-deep': PUSH_LOGO_FILL_DEEP,
    '--push-fill-bottom': PUSH_LOGO_FILL_BOTTOM,
    '--push-gold': verticalGradient(PUSH_LOGO_GOLD_COLORS),
    '--push-silver': verticalGradient(PUSH_LOGO_SILVER_COLORS),
    '--push-outline': PUSH_LOGO_OUTLINE,
    '--push-inner-line': PUSH_LOGO_INNER_LINE,
    '--push-gloss-stripe': PUSH_LOGO_GLOSS_STRIPE,
    '--push-gloss-top': PUSH_LOGO_GLOSS_TOP,
    '--push-outline-width': `${PUSH_LOGO_OUTLINE_WIDTH_EM}em`,
    '--push-gold-width': `${PUSH_LOGO_GOLD_WIDTH_EM}em`,
    '--push-inner-line-width': `${PUSH_LOGO_INNER_LINE_WIDTH_EM}em`,
    '--push-silver-width': `${PUSH_LOGO_SILVER_WIDTH_EM}em`,
    '--push-base-width': `${PUSH_LOGO_BASE_WIDTH_EM}em`,
    '--push-silver-offset': `${PUSH_LOGO_SILVER_OFFSET_EM}em`,
    '--push-base-offset': `${PUSH_LOGO_BASE_OFFSET_EM}em`,
    '--push-side-padding': `${PUSH_LOGO_SIDE_PADDING_EM}em`,
    '--push-shine-color': PUSH_LOGO_SHINE_COLOR,
    '--push-sparkle-size': `${PUSH_LOGO_SPARKLE_SIZE_EM}em`,
    '--push-sparkle-color': PUSH_LOGO_SPARKLE_COLOR,
  } as CSSProperties;

  return (
    <div className="push-logo" style={style}>
      {/* 土ぼこりは文字の後ろに描く（文字が土ぼこりの中に着地して見える） */}
      <canvas ref={canvasRef} className="push-logo__dust" />
      <div ref={stageRef} className="push-logo__stage">
        <div ref={pulseRef}>
          <div ref={textRef} className="push-logo__text">
            <div ref={skewRef} className="push-logo__skew">
              {/* 同じ文字を何枚も重ねて、ふち・厚み・色・つやを付ける（PushLogo.css） */}
              {LAYERS.map((layer) => (
                <span key={layer} className={`push-logo__layer push-logo__layer--${layer}`}>
                  {PUSH_LOGO_TEXT}
                </span>
              ))}
              {/* キラッと光る星（場所は useEffect の中でランダムに決める） */}
              <div ref={sparklesRef} className="push-logo__sparkles">
                {Array.from({ length: PUSH_LOGO_SPARKLE_COUNT }, (_, i) => (
                  <span key={i} className="push-logo__sparkle" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PushLogo({ event, onFinish }: EffectProps) {
  const [showCutIn, setShowCutIn] = useState(false);
  if (showCutIn) return <PushCutInWithSound event={event} onFinish={onFinish} />;

  return (
    <PushLogoAnimation
      onFinish={event.subcommand === 'push' && event.success ? () => setShowCutIn(true) : onFinish}
    />
  );
}
