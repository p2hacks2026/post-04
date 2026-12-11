---
name: review-overlay
description: Electron オーバーレイの画面演出、アニメーション、効果音を変更またはレビューするときに、既存のテストと再生機能で変更を確認する。
---

# オーバーレイの演出レビュー

リポジトリのルートから作業する。実行方法とオプションは [テスト手順](../../../docs/testing.md#4-electron-で演出を目視確認する) を参照する。

1. 変更対象を特定し、演出の登録名を `packages/overlay/src/renderer/effects/effectRegistry.ts` で確認する。Git コマンドへの割り当てを変更した場合は `packages/overlay/src/renderer/constants/effectRules.ts` も確認する。
2. 対象コンポーネントや演出選択ルールに対応する自動テストを実行する。画面を確認できる環境では、単体演出に `npm run review:overlay -- --effect <登録名>`、コマンド別の分岐に `npm run review:overlay`、コマンド別と登録済み演出を一通り確認する場合に `npm run review:overlay -- --all` を使う。
3. 変更箇所に応じて、演出の出る条件、見た目、消えるタイミング、終了後に表示が残らないこと、効果音の再生を確認する。実行したコマンドと結果を示し、画面や音を直接確認できなかった項目は未確認として報告する。
