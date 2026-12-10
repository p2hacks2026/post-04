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
 *      着地の瞬間に、文字がガタガタ揺れ、紙ふぶきと火花が飛び散り、後ろで放射状の光が回り始める
 *   4. しばらくドクドク脈打つ
 *   5. 手前に吹き飛んで消え、onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * 着地に合わせて画面全体を光らせたいときは、constants/effectRules.ts の steps で
 * waitMs に PUSH_LOGO_LAND_MS を書き、次の段で ScreenFlash などを出してください。
 *
 * 文字の立体感（ふち・厚み・グラデーション）は PushLogo.css、
 * 動きは JavaScript（Web Animations API）、紙ふぶき・火花は canvas で描いています。
 * フォント（Dela Gothic One）はアプリに同梱しているので（styles/fonts.css）、どの OS でも同じ見た目になる。
 *
 * 文字・色・時間・動きは同じフォルダの pushLogoConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  PUSH_LOGO_BOUNCE_MS,
  PUSH_LOGO_DEPTH_LAYERS,
  PUSH_LOGO_DEPTH_STEP_EM,
  PUSH_LOGO_DURATION_MS,
  PUSH_LOGO_EXIT_MS,
  PUSH_LOGO_FILL_BOTTOM,
  PUSH_LOGO_FILL_MIDDLE,
  PUSH_LOGO_FILL_TOP,
  PUSH_LOGO_FONT_SIZE_VW,
  PUSH_LOGO_GOLD,
  PUSH_LOGO_HOLD_MS,
  PUSH_LOGO_IMPACT_SHAKE_MS,
  PUSH_LOGO_IMPACT_SHAKE_PX,
  PUSH_LOGO_LAND_MS,
  PUSH_LOGO_OUTLINE,
  PUSH_LOGO_PARTICLE_COLORS,
  PUSH_LOGO_PARTICLE_COUNT,
  PUSH_LOGO_PARTICLE_GRAVITY,
  PUSH_LOGO_PARTICLE_SPEED,
  PUSH_LOGO_PERSPECTIVE_PX,
  PUSH_LOGO_PULSE_MS,
  PUSH_LOGO_PULSE_SCALE,
  PUSH_LOGO_RAY_COLOR,
  PUSH_LOGO_RAY_COUNT,
  PUSH_LOGO_SLAM_FROM_SCALE,
  PUSH_LOGO_SPIN_IN_MS,
  PUSH_LOGO_SPIN_TURNS,
  PUSH_LOGO_SQUASH_X,
  PUSH_LOGO_SQUASH_Y,
  PUSH_LOGO_TEXT,
} from './pushLogoConfig';
import './PushLogo.css';

/** 文字で使うフォント（styles/fonts.css で読み込んでいるもの） */
const PUSH_LOGO_FONT_FAMILY = "'Dela Gothic One'";

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/** 紙ふぶき・火花 1つ分 */
type Particle = {
  x: number;
  y: number;
  vx: number; // 1コマで進む量
  vy: number;
  size: number;
  angle: number; // いまの回転角度（紙ふぶきだけ使う）
  spin: number; // 1コマで回る量
  color: string;
  isSpark: boolean; // true = 火花（小さな丸・速い）、false = 紙ふぶき（四角・ひらひら）
};

/**
 * 文字の形・回転・大きさを、いつも同じ並びの transform にする
 * （並びがそろっていないと、アニメーションの途中がなめらかにならないため）
 */
const logoTransform = (rotateY: number, rotate: number, scaleX: number, scaleY = scaleX) =>
  `perspective(${PUSH_LOGO_PERSPECTIVE_PX}px) rotateY(${rotateY}deg) rotate(${rotate}deg) scale(${scaleX}, ${scaleY})`;

/** 画面のまん中から、紙ふぶきと火花をいっせいに飛び散らせる */
function makeParticles(cx: number, cy: number): Particle[] {
  return Array.from({ length: PUSH_LOGO_PARTICLE_COUNT }, (_, i) => {
    const isSpark = i % 2 === 0; // 半分ずつ
    const angle = random(0, Math.PI * 2);
    const speed = random(0.3, 1) * PUSH_LOGO_PARTICLE_SPEED * (isSpark ? 1 : 0.6);
    return {
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - PUSH_LOGO_PARTICLE_SPEED * 0.3, // 少し上向きに飛ばす
      size: isSpark ? random(2, 5) : random(8, 16),
      angle: random(0, Math.PI),
      spin: random(-0.3, 0.3),
      color: PUSH_LOGO_PARTICLE_COLORS[i % PUSH_LOGO_PARTICLE_COLORS.length],
      isSpark,
    };
  });
}

function PushLogo({ onFinish }: EffectProps) {
  const textRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const raysRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    const rays = raysRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!text || !pulse || !stage || !rays || !canvas || !ctx) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    const animations: Animation[] = [];
    let frameId = 0;
    let cancelled = false;

    // フォントの読み込みを待ってから始める（待たないと、一瞬ふつうのフォントで表示されてしまう）
    document.fonts.load(`1em ${PUSH_LOGO_FONT_FAMILY}`).finally(() => {
      if (cancelled) return;

      // 区切りの時刻が、全体のどのあたりか（0 〜 1）
      const total = PUSH_LOGO_DURATION_MS;
      const spinEnd = PUSH_LOGO_SPIN_IN_MS / total; // 飛んできて、いちばん大きくなった
      const land = PUSH_LOGO_LAND_MS / total; // ドーンと着地した
      const bounceMid = (PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS / 2) / total; // 跳ね返った
      const settled = (PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS) / total; // 落ち着いた
      const exitStart = (total - PUSH_LOGO_EXIT_MS) / total; // 吹き飛び始める
      const turns = PUSH_LOGO_SPIN_TURNS * 360;

      // 1. 文字：回りながら飛んでくる → ドーン → つぶれて跳ね返る → （脈打つ）→ 吹き飛ぶ
      const textAnimation = text.animate(
        [
          {
            offset: 0,
            opacity: 0,
            transform: logoTransform(-360, -turns, 0.05),
            easing: 'ease-out',
          },
          {
            offset: spinEnd,
            opacity: 1,
            transform: logoTransform(0, 0, PUSH_LOGO_SLAM_FROM_SCALE),
            easing: 'ease-in',
          },
          {
            offset: land,
            opacity: 1,
            transform: logoTransform(0, 0, PUSH_LOGO_SQUASH_X, PUSH_LOGO_SQUASH_Y),
            easing: 'ease-out',
          },
          {
            offset: bounceMid,
            opacity: 1,
            transform: logoTransform(0, 0, 2 - PUSH_LOGO_SQUASH_X, 2 - PUSH_LOGO_SQUASH_Y),
            easing: 'ease-in-out',
          },
          { offset: settled, opacity: 1, transform: logoTransform(0, 0, 1) },
          { offset: exitStart, opacity: 1, transform: logoTransform(0, 0, 1), easing: 'ease-in' },
          { offset: 1, opacity: 0, transform: logoTransform(0, 0, PUSH_LOGO_SLAM_FROM_SCALE * 2) },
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
            delay: PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS,
            iterations: Math.max(1, Math.floor(PUSH_LOGO_HOLD_MS / PUSH_LOGO_PULSE_MS)),
            easing: 'ease-in-out',
          },
        ),
      );

      // 3. 着地した瞬間に、文字ごとガタガタ揺らす（だんだん小さく）
      const shakeSteps = 10;
      const shakeFrames = Array.from({ length: shakeSteps + 1 }, (_, i) => {
        const strength = (1 - i / shakeSteps) * PUSH_LOGO_IMPACT_SHAKE_PX;
        return {
          transform: `translate(${random(-1, 1) * strength}px, ${random(-1, 1) * strength}px)`,
        };
      });
      animations.push(
        stage.animate(shakeFrames, {
          duration: PUSH_LOGO_IMPACT_SHAKE_MS,
          delay: PUSH_LOGO_LAND_MS,
        }),
      );

      // 4. 放射状の光：着地したら現れて、ずっと回り、吹き飛ぶときに消える
      animations.push(
        rays.animate(
          [
            { offset: 0, opacity: 0 },
            { offset: land, opacity: 0 },
            { offset: settled, opacity: 1 },
            { offset: exitStart, opacity: 1 },
            { offset: 1, opacity: 0 },
          ],
          { duration: total, fill: 'forwards' },
        ),
        rays.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], {
          duration: total,
        }),
      );

      // 5. 紙ふぶき・火花（canvas）。着地した瞬間に、まん中からいっせいに飛び散る
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      ctx.scale(pixelRatio, pixelRatio);

      const startTime = performance.now();
      let lastTime = startTime;
      let particles: Particle[] | null = null;

      const drawFrame = (now: number) => {
        const elapsed = now - startTime;
        // 画面の書きかえ速度が違っても同じ速さで動くように、「60fps の何コマぶん進んだか」を計算する
        const step = Math.min(3, (now - lastTime) / (1000 / 60));
        lastTime = now;
        if (elapsed >= total) return;

        if (!particles && elapsed >= PUSH_LOGO_LAND_MS) {
          particles = makeParticles(width / 2, height / 2);
        }

        ctx.clearRect(0, 0, width, height);
        ctx.globalAlpha = Math.min(1, (total - elapsed) / PUSH_LOGO_EXIT_MS); // 最後にだんだん消す
        particles?.forEach((p) => {
          p.vy += PUSH_LOGO_PARTICLE_GRAVITY * step * (p.isSpark ? 1 : 0.4); // 紙ふぶきはゆっくり落ちる
          p.vx *= p.isSpark ? 1 : 0.98; // 紙ふぶきは空気にじゃまされて、だんだん遅くなる
          p.x += p.vx * step;
          p.y += p.vy * step;
          p.angle += p.spin * step;
          ctx.fillStyle = p.color;
          if (p.isSpark) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // 紙ふぶき：回りながら、裏返るように見せる（縦の大きさを cos で変える）
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.fillRect(
              -p.size / 2,
              (-p.size / 4) * Math.cos(p.angle * 3),
              p.size,
              (p.size / 2) * Math.cos(p.angle * 3),
            );
            ctx.restore();
          }
        });
        ctx.globalAlpha = 1;

        frameId = requestAnimationFrame(drawFrame);
      };
      frameId = requestAnimationFrame(drawFrame);
    });

    // この部品が画面から消えるとき（途中で止められたときも）、アニメーションと描くのをやめる
    return () => {
      cancelled = true;
      animations.forEach((animation) => animation.cancel());
      cancelAnimationFrame(frameId);
    };
  }, []);

  // 色や厚みを、CSS の変数として PushLogo.css に渡す
  const depth = Array.from(
    { length: PUSH_LOGO_DEPTH_LAYERS },
    (_, i) => `0 ${(i + 1) * PUSH_LOGO_DEPTH_STEP_EM}em 0 ${PUSH_LOGO_OUTLINE}`,
  ).join(', ');
  const style = {
    '--push-font-size': `${PUSH_LOGO_FONT_SIZE_VW}vw`,
    '--push-fill-top': PUSH_LOGO_FILL_TOP,
    '--push-fill-middle': PUSH_LOGO_FILL_MIDDLE,
    '--push-fill-bottom': PUSH_LOGO_FILL_BOTTOM,
    '--push-gold': PUSH_LOGO_GOLD,
    '--push-outline': PUSH_LOGO_OUTLINE,
    '--push-depth': depth,
    '--push-ray-color': PUSH_LOGO_RAY_COLOR,
    '--push-ray-angle': `${360 / PUSH_LOGO_RAY_COUNT}deg`,
  } as CSSProperties;

  return (
    <div className="push-logo" style={style}>
      <div ref={stageRef} className="push-logo__stage">
        <div ref={raysRef} className="push-logo__rays" />
        <div ref={pulseRef}>
          <div ref={textRef} className="push-logo__text">
            {/* 同じ文字を3枚重ねて、ふち・厚み・色を付ける（PushLogo.css） */}
            <span className="push-logo__layer push-logo__layer--depth">{PUSH_LOGO_TEXT}</span>
            <span className="push-logo__layer push-logo__layer--gold">{PUSH_LOGO_TEXT}</span>
            <span className="push-logo__layer push-logo__layer--fill">{PUSH_LOGO_TEXT}</span>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="push-logo__particles" />
    </div>
  );
}

export default PushLogo;
