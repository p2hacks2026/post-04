/**
 * 【このファイルの役割】switch したブランチ名を、格闘ゲームの試合開始のようにやかましく出す演出の部品
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. 上下から、赤いふちの黒い帯がガシャンと閉じる（揺れる）
 *   2. 「SWITCH TO」が、ネオンのふちのまま左から飛び込み、銀色（クローム）に変わる
 *   3. ブランチ名が、ネオンのふちで画面より大きいところから叩きつけられる
 *      着地の瞬間に、色ずれ・白いフラッシュ・揺れ・紫のペンキの爆発・火花・横一直線の光が出て、
 *      後ろで放射状の光が回り始める
 *   4. 着地のあとは、文字の上を光が走り、まわりが脈打って光り、星がキラッと光る
 *   5. 「GO!!」が右下にドンと出る（ピンクのペンキ・火花・フラッシュ・揺れ）
 *   6. 帯が割れて開き、文字は色ずれしながら横につぶれて消え、onFinish を呼ぶ
 *
 * ブランチ名は、届いた結果の event.stats.branchName を使います（無いときは BRANCH_SWITCH_FALLBACK_TEXT）。
 * 動きは JavaScript（Web Animations API）で付けています。ペンキの形は毎回ランダムに作ります。
 * フォントはアプリに同梱しているので（styles/fonts.css）、どの OS でも同じ見た目になる。
 *
 * 文字・色・時間・動きは同じフォルダの branchSwitchConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  BRANCH_SWITCH_BAR_COLOR,
  BRANCH_SWITCH_BAR_EDGE_COLOR,
  BRANCH_SWITCH_BARS_IN_MS,
  BRANCH_SWITCH_DIM_COLOR,
  BRANCH_SWITCH_DURATION_MS,
  BRANCH_SWITCH_FALLBACK_TEXT,
  BRANCH_SWITCH_FLASH_OPACITY,
  BRANCH_SWITCH_GLITCH_MS,
  BRANCH_SWITCH_GLOW_MS,
  BRANCH_SWITCH_GO_AT_MS,
  BRANCH_SWITCH_GO_FONT_SIZE_VW,
  BRANCH_SWITCH_GO_TEXT,
  BRANCH_SWITCH_LABEL_AT_MS,
  BRANCH_SWITCH_LABEL_FLY_MS,
  BRANCH_SWITCH_LABEL_FONT_SIZE_VW,
  BRANCH_SWITCH_LABEL_TEXT,
  BRANCH_SWITCH_LAND_MS,
  BRANCH_SWITCH_NAME_AT_MS,
  BRANCH_SWITCH_NAME_FONT_SIZE_VW,
  BRANCH_SWITCH_NAME_FROM_SCALE,
  BRANCH_SWITCH_NAME_GLOW_STRONG,
  BRANCH_SWITCH_NAME_GLOW_WEAK,
  BRANCH_SWITCH_NAME_MAX_WIDTH_RATIO,
  BRANCH_SWITCH_OUT_AT_MS,
  BRANCH_SWITCH_RAY_COLOR,
  BRANCH_SWITCH_SHAKE_MS,
  BRANCH_SWITCH_SHAKE_PX,
  BRANCH_SWITCH_SHINE_GAP_MS,
  BRANCH_SWITCH_SHINE_SWEEP_MS,
  BRANCH_SWITCH_SPARK_COLOR,
  BRANCH_SWITCH_SPARK_COUNT,
  BRANCH_SWITCH_SPARK_FLY_MS,
  BRANCH_SWITCH_SPARK_GLOW_COLOR,
  BRANCH_SWITCH_SPARK_MAX_DISTANCE_VW,
  BRANCH_SWITCH_SPARK_MIN_DISTANCE_VW,
  BRANCH_SWITCH_SPARKLE_COUNT,
  BRANCH_SWITCH_SPARKLE_TWINKLE_MS,
  BRANCH_SWITCH_SPLASH_BLOBS,
  BRANCH_SWITCH_SPLASH_COLORS,
  BRANCH_SWITCH_SPLASH_DROPLETS,
  BRANCH_SWITCH_SPLASH_GO_BLOBS,
  BRANCH_SWITCH_SPLASH_GO_COLORS,
  BRANCH_SWITCH_SPLASH_GROW_MS,
  BRANCH_SWITCH_SQUASH_X,
  BRANCH_SWITCH_SQUASH_Y,
  BRANCH_SWITCH_STREAK_GLOW_COLOR,
} from './branchSwitchConfig';
import './BranchSwitch.css';

/** 文字で使うフォント（styles/fonts.css で読み込んでいるもの） */
const BRANCH_SWITCH_FONTS = ["'Legendary Brush'", "'Teko Bold'", "'Kanit Black Italic'"];

/** 重ねる文字の種類（下から順に。BranchSwitch.css の .branch-switch__layer--〜 と対応） */
const LAYERS = ['shadow', 'neon', 'chrome', 'red', 'blue', 'shine'] as const;

/** ペンキを描く SVG の箱の大きさ（branchSwitchConfig.ts の SPLASH_BLOBS の位置は、この箱の中で書いている） */
const SPLASH_VIEW_WIDTH = 1000;
const SPLASH_VIEW_HEIGHT = 600;

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/** ペンキのしぶき1つ分の形（ギザギザの丸 ＋ とがった飛び出し ＋ まわりのしずく）を、SVG の path にする */
function splashPath(cx: number, cy: number, r: number): string {
  const pointCount = 40;
  const flatten = 0.7; // 少し横長にする
  const points = Array.from({ length: pointCount }, (_, i) => {
    const angle = (i / pointCount) * Math.PI * 2;
    const reach = Math.random() < 0.25 ? random(1.3, 2.1) : random(0.75, 1.05); // ときどき大きくとがる
    return [cx + Math.cos(angle) * r * reach, cy + Math.sin(angle) * r * reach * flatten];
  });
  // 点と点のまん中を通る曲線でつなぐ（ぷにっとした形になる）
  const mid = (a: number[], b: number[]) => `${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2}`;
  let d = `M${mid(points[0], points[1])}`;
  for (let i = 1; i <= pointCount; i += 1) {
    const p = points[i % pointCount];
    const q = points[(i + 1) % pointCount];
    d += `Q${p[0]},${p[1]} ${mid(p, q)}`;
  }
  d += 'Z';
  // まわりに飛び散った小さなしずく（円を2つの弧で描く）
  for (let i = 0; i < BRANCH_SWITCH_SPLASH_DROPLETS; i += 1) {
    const angle = random(0, Math.PI * 2);
    const distance = r * random(1.3, 2.6);
    const dr = r * random(0.03, 0.1);
    const x = cx + Math.cos(angle) * distance;
    const y = cy + Math.sin(angle) * distance * flatten;
    d += `M${x - dr},${y}a${dr},${dr} 0 1,0 ${dr * 2},0a${dr},${dr} 0 1,0 ${-dr * 2},0Z`;
  }
  return d;
}

/** 同じ文字を LAYERS の枚数だけ重ねる */
function layeredText(text: string) {
  return LAYERS.map((layer) => (
    <span key={layer} className={`branch-switch__layer branch-switch__layer--${layer}`}>
      {text}
    </span>
  ));
}

function BranchSwitch({ onFinish, event }: EffectProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const raysRef = useRef<HTMLDivElement>(null);
  const barTopRef = useRef<HTMLDivElement>(null);
  const barBottomRef = useRef<HTMLDivElement>(null);
  const glintRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<SVGSVGElement>(null);
  const sparksRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);

  const branchName = event.stats.branchName || BRANCH_SWITCH_FALLBACK_TEXT;

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、PushLogo.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const root = rootRef.current;
    const dim = dimRef.current;
    const rays = raysRef.current;
    const barTop = barTopRef.current;
    const barBottom = barBottomRef.current;
    const glint = glintRef.current;
    const streak = streakRef.current;
    const splash = splashRef.current;
    const sparks = sparksRef.current;
    const label = labelRef.current;
    const name = nameRef.current;
    const go = goRef.current;
    const flash = flashRef.current;
    if (
      !root ||
      !dim ||
      !rays ||
      !barTop ||
      !barBottom ||
      !glint ||
      !streak ||
      !splash ||
      !sparks ||
      !label ||
      !name ||
      !go ||
      !flash
    ) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    const animations: Animation[] = [];
    let cancelled = false;

    // フォントの読み込みを待ってから始める（待たないと、一瞬ふつうのフォントで表示されてしまう）
    Promise.all(BRANCH_SWITCH_FONTS.map((font) => document.fonts.load(`1em ${font}`))).finally(
      () => {
        if (cancelled) return;

        const total = BRANCH_SWITCH_DURATION_MS;
        const land = BRANCH_SWITCH_LAND_MS; // ブランチ名が着地する時刻
        const goHit = BRANCH_SWITCH_GO_AT_MS + BRANCH_SWITCH_GLITCH_MS; // GO!! が着地する時刻
        const out = BRANCH_SWITCH_OUT_AT_MS;
        // 時刻（ミリ秒）を、全体のどのあたりか（0 〜 1）に直す
        const at = (ms: number) => Math.min(1, Math.max(0, ms / total));
        // 全体の長さで動くアニメーションを足す（最後の形のまま止めておく）
        const add = (el: Element, frames: Keyframe[]) =>
          animations.push(el.animate(frames, { duration: total, fill: 'forwards' }));
        // その時刻までは見えないまま待つ（キーフレームの間は、なめらかに変わってしまうため）
        const hidden = (ms: number): Keyframe[] => [
          { offset: 0, opacity: 0 },
          { offset: at(ms - 1), opacity: 0 },
        ];
        const layer = (word: HTMLElement, kind: (typeof LAYERS)[number]) =>
          word.querySelector(`.branch-switch__layer--${kind}`) as HTMLElement;

        // ---- 準備：長いブランチ名は、画面に収まるまで小さくする ----
        const maxWidth = window.innerWidth * BRANCH_SWITCH_NAME_MAX_WIDTH_RATIO;
        const nameWidth = name.getBoundingClientRect().width;
        if (nameWidth > maxWidth) {
          name.style.fontSize = `${(BRANCH_SWITCH_NAME_FONT_SIZE_VW * maxWidth) / nameWidth}vw`;
        }

        // ---- 準備：ペンキのしぶきの形を作る（1回目は紫系、2回目は GO!! のピンク） ----
        splash.setAttribute('viewBox', `0 0 ${SPLASH_VIEW_WIDTH} ${SPLASH_VIEW_HEIGHT}`);
        const blobs = [
          ...BRANCH_SWITCH_SPLASH_BLOBS.map(([x, y, r], i) => ({
            x,
            y,
            r,
            color: BRANCH_SWITCH_SPLASH_COLORS[i % BRANCH_SWITCH_SPLASH_COLORS.length],
            startMs: land + i * 35,
          })),
          ...BRANCH_SWITCH_SPLASH_GO_BLOBS.map(([x, y, r], i) => ({
            x,
            y,
            r,
            color: BRANCH_SWITCH_SPLASH_GO_COLORS[i % BRANCH_SWITCH_SPLASH_GO_COLORS.length],
            startMs: goHit + i * 35,
          })),
        ];
        splash.innerHTML = blobs
          .map((b) => `<g><path fill="${b.color}" d="${splashPath(b.x, b.y, b.r)}"/></g>`)
          .join('');

        // ---- 準備：星を、ブランチ名の上のあちこちに置く ----
        const sparkles = Array.from(name.querySelectorAll<HTMLElement>('.branch-switch__sparkle'));
        sparkles.forEach((sparkle) => {
          sparkle.style.left = `${random(5, 95)}%`;
          sparkle.style.top = `${random(10, 70)}%`;
        });

        // 0. 画面を暗くする
        add(dim, [
          { offset: 0, opacity: 0 },
          { offset: at(BRANCH_SWITCH_BARS_IN_MS), opacity: 1 },
          { offset: at(out), opacity: 1 },
          { offset: 1, opacity: 0 },
        ]);

        // 1. 上下の黒い帯：ガシャンと閉じる（少し跳ね返る）→ 最後に割れて開く
        const barsIn = BRANCH_SWITCH_BARS_IN_MS;
        (
          [
            [barTop, -1],
            [barBottom, 1],
          ] as const
        ).forEach(([bar, dir]) => {
          add(bar, [
            { offset: 0, transform: `translateY(${dir * 100}%)`, easing: 'cubic-bezier(.6,0,1,1)' },
            { offset: at(barsIn), transform: 'translateY(0)' },
            { offset: at(barsIn + 60), transform: `translateY(${dir * 6}%)` },
            { offset: at(barsIn + 120), transform: 'translateY(0)' },
            { offset: at(out), transform: 'translateY(0)', easing: 'ease-in' },
            { offset: 1, transform: `translateY(${dir * 100}%)` },
          ]);
        });

        // 2. 「SWITCH TO」：左から高速で飛び込む → 最後は右へ飛んでいく
        const labelStart = BRANCH_SWITCH_LABEL_AT_MS;
        const labelLand = labelStart + BRANCH_SWITCH_LABEL_FLY_MS;
        add(label, [
          ...hidden(labelStart).map((k) => ({
            ...k,
            transform: 'translateX(-120vw) skewX(-20deg)',
          })),
          {
            offset: at(labelStart),
            opacity: 1,
            transform: 'translateX(-120vw) skewX(-20deg)',
            easing: 'cubic-bezier(.1,.9,.2,1)',
          },
          { offset: at(labelLand), opacity: 1, transform: 'translateX(0) skewX(0deg)' },
          { offset: at(out), opacity: 1, transform: 'translateX(2vw)', easing: 'ease-in' },
          { offset: 1, opacity: 0, transform: 'translateX(120vw) skewX(-20deg)' },
        ]);

        // 3. ブランチ名：大きいところから叩きつける → つぶれて跳ねる → GO!! でドクン → 横につぶれて消える
        const nameStart = BRANCH_SWITCH_NAME_AT_MS;
        const fromScale = `scale(${BRANCH_SWITCH_NAME_FROM_SCALE}) rotate(-6deg)`;
        add(name, [
          ...hidden(nameStart).map((k) => ({ ...k, transform: fromScale })),
          {
            offset: at(nameStart),
            opacity: 1,
            transform: fromScale,
            easing: 'cubic-bezier(.7,0,1,.6)',
          },
          {
            offset: at(land),
            opacity: 1,
            transform: `scale(${BRANCH_SWITCH_SQUASH_X}, ${BRANCH_SWITCH_SQUASH_Y}) rotate(0deg)`,
            easing: 'ease-out',
          },
          {
            offset: at(land + 110),
            opacity: 1,
            transform: `scale(${2 - BRANCH_SWITCH_SQUASH_X}, ${2 - BRANCH_SWITCH_SQUASH_Y + 0.3})`,
          },
          { offset: at(land + 220), opacity: 1, transform: 'scale(1)' },
          { offset: at(goHit), opacity: 1, transform: 'scale(1)' },
          { offset: at(goHit + 70), opacity: 1, transform: 'scale(1.06)' },
          { offset: at(goHit + 170), opacity: 1, transform: 'scale(1)' },
          { offset: at(out), opacity: 1, transform: 'scale(1.02)', easing: 'ease-in' },
          { offset: 1, opacity: 0, transform: 'scaleX(1.7) scaleY(.12)' },
        ]);
        // ブランチ名が吹き飛びきったら onFinish を呼ぶ → 一覧から消える
        animations[animations.length - 1].onfinish = () => onFinishRef.current();

        // 文字の見え方：飛んでいる間はネオンのふちだけ → 着地で色ずれ → クローム
        (
          [
            [label, labelStart, labelLand],
            [name, nameStart, land],
          ] as const
        ).forEach(([word, start, wordLand]) => {
          add(layer(word, 'neon'), [
            ...hidden(start),
            { offset: at(start), opacity: 1 },
            { offset: at(wordLand), opacity: 1 },
            { offset: at(wordLand + 80), opacity: 0 },
            { offset: 1, opacity: 0 },
          ]);
          (['chrome', 'shadow'] as const).forEach((kind) => {
            add(layer(word, kind), [
              ...hidden(wordLand),
              { offset: at(wordLand + 60), opacity: 1 },
              { offset: 1, opacity: 1 },
            ]);
          });
          (
            [
              ['red', -1],
              ['blue', 1],
            ] as const
          ).forEach(([kind, dir]) => {
            const shift = (em: number) => `translateX(${dir * em}em)`;
            add(layer(word, kind), [
              ...hidden(wordLand).map((k) => ({ ...k, transform: shift(0) })),
              { offset: at(wordLand), opacity: 1, transform: shift(0.1) },
              {
                offset: at(wordLand + BRANCH_SWITCH_GLITCH_MS / 2),
                opacity: 1,
                transform: shift(-0.05),
              },
              { offset: at(wordLand + BRANCH_SWITCH_GLITCH_MS), opacity: 0, transform: shift(0) },
              { offset: at(goHit), opacity: 0, transform: shift(0) },
              { offset: at(goHit + 20), opacity: 1, transform: shift(0.06) },
              { offset: at(goHit + 110), opacity: 0, transform: shift(0) },
              { offset: at(out), opacity: 0, transform: shift(0) },
              { offset: at(out + 60), opacity: 1, transform: shift(0.12) },
              { offset: 1, opacity: 0, transform: shift(0.3) },
            ]);
          });
          // 光が文字の上をくり返し走る
          const shineStart = wordLand + BRANCH_SWITCH_SHINE_GAP_MS;
          const shineCycle = BRANCH_SWITCH_SHINE_SWEEP_MS + BRANCH_SWITCH_SHINE_GAP_MS;
          animations.push(
            layer(word, 'shine').animate(
              [{ backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0' }],
              {
                duration: BRANCH_SWITCH_SHINE_SWEEP_MS,
                delay: shineStart,
                endDelay: BRANCH_SWITCH_SHINE_GAP_MS,
                iterations: Math.max(1, Math.floor((out - shineStart) / shineCycle)),
                easing: 'ease-in-out',
              },
            ),
          );
        });

        // 4. ブランチ名のまわりが、強くなったり弱くなったりしながら光る
        const glow = (color: string, vw: number) => `drop-shadow(0 0 ${vw}vw ${color})`;
        animations.push(
          name.animate(
            [
              { filter: glow(BRANCH_SWITCH_NAME_GLOW_WEAK, 0.3) },
              { filter: glow(BRANCH_SWITCH_NAME_GLOW_STRONG, 1.6) },
              { filter: glow(BRANCH_SWITCH_NAME_GLOW_WEAK, 0.3) },
            ],
            {
              duration: BRANCH_SWITCH_GLOW_MS,
              delay: land,
              iterations: Math.max(1, Math.floor((out - land) / BRANCH_SWITCH_GLOW_MS)),
            },
          ),
        );

        // 5. 星がキラッ、キラッと光る（少しずつずらす）
        sparkles.forEach((sparkle, i) => {
          const delay = land + 150 + i * 100;
          animations.push(
            sparkle.animate(
              [
                { opacity: 0, transform: 'translate(-50%,-50%) scale(0) rotate(0deg)' },
                { opacity: 1, transform: 'translate(-50%,-50%) scale(1.3) rotate(45deg)' },
                { opacity: 0, transform: 'translate(-50%,-50%) scale(0) rotate(90deg)' },
              ],
              {
                duration: BRANCH_SWITCH_SPARKLE_TWINKLE_MS,
                delay,
                iterations: Math.max(
                  1,
                  Math.floor((out - delay) / BRANCH_SWITCH_SPARKLE_TWINKLE_MS),
                ),
              },
            ),
          );
        });

        // 6. ペンキ：着地で紫が、GO!! でピンクが、ボンッとはじけて広がる → 最後は縮んで消える
        Array.from(splash.children).forEach((g, i) => {
          const start = blobs[i].startMs;
          add(g, [
            { offset: 0, transform: 'scale(0)' },
            { offset: at(start), transform: 'scale(0)', easing: 'cubic-bezier(.2,1.5,.4,1)' },
            { offset: at(start + BRANCH_SWITCH_SPLASH_GROW_MS), transform: 'scale(1)' },
            { offset: at(out), transform: 'scale(1.05)', opacity: 1, easing: 'ease-in' },
            { offset: 1, transform: 'scale(.5)', opacity: 0 },
          ]);
        });

        // 7. 放射状の光（着地から回る）と、帯の中の光の流れ
        add(rays, [
          ...hidden(land).map((k) => ({ ...k, transform: 'rotate(0deg) scale(.6)' })),
          { offset: at(land), opacity: 0, transform: 'rotate(0deg) scale(.6)', easing: 'ease-out' },
          { offset: at(land + 250), opacity: 1, transform: 'rotate(25deg) scale(1)' },
          { offset: at(out), opacity: 1, transform: 'rotate(70deg) scale(1)' },
          { offset: 1, opacity: 0, transform: 'rotate(80deg) scale(1.3)' },
        ]);
        add(glint, [
          ...hidden(land),
          { offset: at(land), opacity: 1 },
          { offset: at(out), opacity: 1 },
          { offset: 1, opacity: 0 },
        ]);

        // 8. 横一直線の光：着地と GO!! で、ビッと伸びて消える
        const streakFrames = (start: number): Keyframe[] => [
          { offset: at(start - 1), opacity: 0, transform: 'scaleX(0)' },
          { offset: at(start), opacity: 1, transform: 'scaleX(0)', easing: 'ease-out' },
          { offset: at(start + 150), opacity: 1, transform: 'scaleX(1)' },
          { offset: at(start + 410), opacity: 0, transform: 'scaleX(1) scaleY(.2)' },
        ];
        add(streak, [
          { offset: 0, opacity: 0, transform: 'scaleX(0)' },
          ...streakFrames(land),
          ...streakFrames(goHit),
          { offset: 1, opacity: 0, transform: 'scaleX(0)' },
        ]);

        // 9. GO!!：右下にはずみながらドン → 最後は大きくなって消える
        const goFrom = 'scale(.1) rotate(-30deg)';
        add(go, [
          ...hidden(BRANCH_SWITCH_GO_AT_MS).map((k) => ({ ...k, transform: goFrom })),
          {
            offset: at(BRANCH_SWITCH_GO_AT_MS),
            opacity: 1,
            transform: goFrom,
            easing: 'cubic-bezier(.2,1.8,.4,1)',
          },
          {
            offset: at(BRANCH_SWITCH_GO_AT_MS + 220),
            opacity: 1,
            transform: 'scale(1) rotate(-8deg)',
          },
          { offset: at(out), opacity: 1, transform: 'scale(1.1) rotate(-8deg)', easing: 'ease-in' },
          { offset: 1, opacity: 0, transform: 'scale(2.6) rotate(-8deg)' },
        ]);

        // 10. 火花：半分は着地、半分は GO!! で、まん中から四方へ飛び散る
        Array.from(sparks.children).forEach((spark, i) => {
          const angle = random(0, Math.PI * 2);
          const distance = random(
            BRANCH_SWITCH_SPARK_MIN_DISTANCE_VW,
            BRANCH_SWITCH_SPARK_MAX_DISTANCE_VW,
          );
          const dx = Math.cos(angle) * distance; // vw
          const dy = Math.sin(angle) * distance * 0.5 + 8; // vh。横に広く、少し下に落ちる
          animations.push(
            spark.animate(
              [
                { opacity: 1, transform: 'translate(0, 0) scale(1)' },
                {
                  opacity: 1,
                  transform: `translate(${dx * 0.7}vw, ${dy * 0.5}vh) scale(.8)`,
                  offset: 0.6,
                },
                { opacity: 0, transform: `translate(${dx}vw, ${dy}vh) scale(.3)` },
              ],
              {
                duration: BRANCH_SWITCH_SPARK_FLY_MS,
                delay: i % 2 === 0 ? land : goHit,
                easing: 'cubic-bezier(.1,.8,.3,1)',
              },
            ),
          );
        });

        // 11. 白いフラッシュ：着地と GO!!
        const flashFrames = (start: number): Keyframe[] => [
          { offset: at(start), opacity: 0 },
          { offset: at(start + 20), opacity: BRANCH_SWITCH_FLASH_OPACITY },
          { offset: at(start + 220), opacity: 0 },
        ];
        add(flash, [
          { offset: 0, opacity: 0 },
          ...flashFrames(land),
          ...flashFrames(goHit),
          { offset: 1, opacity: 0 },
        ]);

        // 12. 揺れ：帯が閉じたとき（弱め）・着地・GO!!
        const shake = (start: number, px: number) => {
          const steps = 10;
          const frames = Array.from({ length: steps + 1 }, (_, i) => {
            const strength = (1 - i / steps) * px;
            return {
              transform: `translate(${random(-1, 1) * strength}px, ${random(-1, 1) * strength}px)`,
            };
          });
          animations.push(root.animate(frames, { duration: BRANCH_SWITCH_SHAKE_MS, delay: start }));
        };
        shake(barsIn, BRANCH_SWITCH_SHAKE_PX / 2);
        shake(land, BRANCH_SWITCH_SHAKE_PX);
        shake(goHit, BRANCH_SWITCH_SHAKE_PX);
      },
    );

    // この部品が画面から消えるとき（途中で止められたときも）、アニメーションをやめる
    return () => {
      cancelled = true;
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  // 色や大きさを、CSS の変数として BranchSwitch.css に渡す
  const style = {
    '--bs-bar-color': BRANCH_SWITCH_BAR_COLOR,
    '--bs-bar-edge-color': BRANCH_SWITCH_BAR_EDGE_COLOR,
    '--bs-dim-color': BRANCH_SWITCH_DIM_COLOR,
    '--bs-ray-color': BRANCH_SWITCH_RAY_COLOR,
    '--bs-streak-glow-color': BRANCH_SWITCH_STREAK_GLOW_COLOR,
    '--bs-spark-color': BRANCH_SWITCH_SPARK_COLOR,
    '--bs-spark-glow-color': BRANCH_SWITCH_SPARK_GLOW_COLOR,
    '--bs-label-font-size': `${BRANCH_SWITCH_LABEL_FONT_SIZE_VW}vw`,
    '--bs-name-font-size': `${BRANCH_SWITCH_NAME_FONT_SIZE_VW}vw`,
    '--bs-go-font-size': `${BRANCH_SWITCH_GO_FONT_SIZE_VW}vw`,
  } as CSSProperties;

  return (
    <div ref={rootRef} className="branch-switch" style={style}>
      <div ref={dimRef} className="branch-switch__dim" />
      <div ref={raysRef} className="branch-switch__rays" />
      <div ref={barTopRef} className="branch-switch__bar branch-switch__bar--top" />
      <div ref={barBottomRef} className="branch-switch__bar branch-switch__bar--bottom" />
      <div className="branch-switch__band">
        <div ref={glintRef} className="branch-switch__glint" />
        <div ref={streakRef} className="branch-switch__streak" />
        <div className="branch-switch__stage">
          {/* ペンキの形は useEffect の中で毎回ランダムに作る */}
          <svg ref={splashRef} className="branch-switch__splash" />
          <div ref={sparksRef}>
            {Array.from({ length: BRANCH_SWITCH_SPARK_COUNT }, (_, i) => (
              <span key={i} className="branch-switch__spark" />
            ))}
          </div>
          <div ref={labelRef} className="branch-switch__word branch-switch__word--label">
            {layeredText(BRANCH_SWITCH_LABEL_TEXT)}
          </div>
          <div ref={nameRef} className="branch-switch__word branch-switch__word--name">
            {layeredText(branchName)}
            {/* 星の場所は useEffect の中でランダムに決める */}
            {Array.from({ length: BRANCH_SWITCH_SPARKLE_COUNT }, (_, i) => (
              <span key={i} className="branch-switch__sparkle" />
            ))}
          </div>
          <div ref={goRef} className="branch-switch__go">
            {BRANCH_SWITCH_GO_TEXT}
          </div>
        </div>
      </div>
      <div ref={flashRef} className="branch-switch__flash" />
    </div>
  );
}

export default BranchSwitch;
