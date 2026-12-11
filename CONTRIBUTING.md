# 開発ガイド

## セットアップと整形

- ルートで `npm ci` を実行し、npm workspaces の依存関係をインストールする。
- VS Code では推奨の Prettier と ESLint 拡張機能を入れ、保存時の自動整形を必ず有効にする。共有設定で Prettier による保存時整形と、明示的な保存時の ESLint 自動修正を設定している。別のエディタでも保存時に Prettier を実行するよう設定する。 [推奨拡張機能](.vscode/extensions.json)・[共有設定](.vscode/settings.json)
- ルートから `npm run format` で一括整形、`npm run format:check` で整形確認、`npm run lint` で静的解析を実行できる。ビルド生成物と `.ino` は Prettier の対象外。`.ino` は ESLint の対象外でもある。 [整形対象外](.prettierignore)・[ESLint 設定](eslint.config.mjs)

## 命名規則

| 対象                       | 規則                                 | 良い例                               | 悪い例                          |
| -------------------------- | ------------------------------------ | ------------------------------------ | ------------------------------- |
| 変数・関数                 | `camelCase`                          | `dopamineScore`、`calcEffectRank()`  | `dopamine_score`、`CalcRank()`  |
| 真偽値                     | `is`、`has`、`can` で始める          | `isFeverMode`、`hasPushed`           | `fever`、`pushFlag`             |
| 定数・設定値               | `UPPER_SNAKE_CASE`                   | `FEVER_LIMIT_HOURS`、`MAX_PARTICLES` | `feverLimitHours`               |
| React コンポーネント       | `PascalCase`                         | `FeverGauge.tsx`、`RainbowGrass.tsx` | `feverGauge.tsx`                |
| 型・インターフェース       | `PascalCase`、`I` プレフィックスなし | `CommitPayload`、`EffectRank`        | `ICommitPayload`、`commit_type` |
| 一般の TypeScript ファイル | `camelCase` または `kebab-case`      | `gitRunner.ts`、`serial-bridge.ts`   | `GitRunner.ts`                  |

## Git 運用

### ブランチ名

| 接頭辞   | 用途           | 例                     |
| -------- | -------------- | ---------------------- |
| `feat-`  | 機能追加       | `feat-overlay-preview` |
| `fix-`   | 不具合修正     | `fix-serial-reconnect` |
| `docs-`  | 資料のみの修正 | `docs-review-guide`    |
| `chore-` | 整理・設定など | `chore-update-eslint`  |

### コミットメッセージ

| 接頭辞    | 用途                               |
| --------- | ---------------------------------- |
| `feat:`   | 新機能の追加                       |
| `fix:`    | バグ修正                           |
| `effect:` | 演出・効果音・アニメーションの調整 |
| `chore:`  | 設定ファイルやパッケージの更新     |
| `docs:`   | 資料のみの修正                     |

## テストと生成AIの利用

- コードの確認方法は [テストと目視レビューの手順](docs/testing.md) を参照する。
- Codex と Claude Code の実装ルールは [AGENTS.md](AGENTS.md) にまとめている。画面演出や効果音のレビューには、Codex では `$review-overlay`、Claude Code では `/review-overlay` を使う。
