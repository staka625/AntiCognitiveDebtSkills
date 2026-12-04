# AntiCognitiveDebtSkills

AI にコードを書かせても、**チームが「なぜこうなっているか」を説明できる状態を保つ**ためのスキルセット。
計画・設計・判断・レビューのそれぞれに、人間が理解を作る工程を組み込みます。

[Agent Plugins v1.0](https://agent-plugins.org/) 準拠のプラグインで、Claude Code、Codex、GitHub Copilot（CLI / VS Code）などで使えます。

## スキル

| 場面 | スキル | やること | 出力 |
|---|---|---|---|
| 計画 | [`pfd-plan`](skills/pfd-plan/SKILL.md) | PFD で計画し、判断の根拠と隠れた仮定を成果物として表に出す。人間が決めることを切り分ける | MD3 ドキュメント（拡大縮小できる PFD 図） |
| 設計 | [`wizardry`](skills/wizardry/SKILL.md) | `grilling` の問いを、比較表・図つきの1画面1問ウィザードで答えてもらう | ウィザード（ローカルサーバー）＋決定ログ |
| 判断 | [`learn`](skills/learn/SKILL.md) | つまずいた箇所から、手元のコードを使った5分・3ステップのレッスンを作る | レッスン＋確認テスト |
| レビュー | [`guided-review`](skills/guided-review/SKILL.md) | 型情報で影響範囲を洗い出し、入口→ドメインの順にステップ化。各ステップに確認問題 | ステップ形式のレビュー |

```mermaid
flowchart LR
  A["pfd-plan<br/>計画の根拠"] -->|人間の判断| B["wizardry<br/>1問ずつ決める"]
  B -->|分からない| C["learn<br/>先に学ぶ"]
  C -->|決定に戻る| B
  B --> D["実装"]
  D --> E["guided-review<br/>流れの順に確かめる"]
  E -->|分からない| C
```

## 前提: grilling

`wizardry` は [mattpocock/skills](https://github.com/mattpocock/skills) の `grilling` スキルの進め方を使います。未導入なら `wizardry` が導入を案内します。先に入れておく場合:

| ツール | コマンド |
|---|---|
| Claude Code | `claude plugin install mattpocock-skills@claude-plugins-official` |
| Codex | `codex plugin marketplace add mattpocock/skills` → `codex plugin add mattpocock-skills@mattpocock` |
| Copilot CLI | `copilot plugin marketplace add mattpocock/skills` → `copilot plugin install mattpocock-skills@mattpocock` |
| その他 | `npx skills@latest add mattpocock/skills` |

## インストール

**Claude Code**
```bash
claude plugin marketplace add staka625/AntiCognitiveDebtSkills
claude plugin install anti-cognitive-debt@staka625
```

**Codex**
```bash
codex plugin marketplace add staka625/AntiCognitiveDebtSkills
codex plugin add anti-cognitive-debt@staka625
```

**GitHub Copilot CLI**
```bash
copilot plugin marketplace add staka625/AntiCognitiveDebtSkills
copilot plugin install anti-cognitive-debt@staka625
```

**VS Code（Copilot Chat）**: コマンドパレットで **Chat: Install Plugin From Source** → `https://github.com/staka625/AntiCognitiveDebtSkills`

**その他の Agent Skills 対応ツール**
```bash
npx skills@latest add staka625/AntiCognitiveDebtSkills
```

必要なもの: Node.js 18 以上（ウィザード・レッスン・レビュー画面のローカルサーバーで使用。外部パッケージは不要）。

## 出力先

既定では、成果物をリポジトリの `docs/understanding/` 以下に置きます。

```
docs/understanding/
├── plans/       pfd-plan の計画
├── wizard/      wizardry のウィザードと回答
├── decisions/   決定ログ
├── learning/    learn のレッスンと記録
└── reviews/     guided-review（個人の作業物。コミットしない運用を推奨）
```

計画・決定ログ・学習記録はコミットしておくと、あとから「なぜ」を辿れます。

## HTML テンプレート（Material Design 3）

[`templates/`](templates/) に、すべてのスキルが使う MD3 準拠のテンプレートがあります。

- **`md3-doc.html`**: ドキュメント用。上部アプリバー、自動目次、カード、リスト、表、注意書き、ライト/ダーク切替、印刷用スタイル。
- **`md3-stepper.html`**: ステップ形式の UI。ウィザード、レッスン、レビューで使う。埋め込んだ JSON から画面を作る。形式は [`stepper-data.md`](templates/src/stepper-data.md)。

どちらも MD3 のトークン（色、文字サイズ、角丸、影、ホバー時の重ね色、動き）に沿っています。

アイコンは Material Symbols（Outlined、Apache-2.0）を SVG としてテンプレートに埋め込んでいるので、アイコンフォントの読み込みは不要です。外部フォントを読み込めない環境でも表示が崩れません。`<span class="md-icon">info</span>` のように名前を書くと SVG に置き換わります。使える名前は [`icons.js`](templates/src/icons.js) にあります。追加するときは `scripts/gen-icons.mjs` で生成し直してください。

**Mermaid 図はすべて拡大縮小できます**:

- ホイールやピンチで拡大縮小
- ドラッグで移動
- ボタン操作（拡大、縮小、全体表示、全画面）
- キーボード操作（`+` `-` `0` と矢印キー）
- ダブルクリックで全体表示

図の配色は MD3 のカラートークンから作るので、テーマを切り替えると図も描き直されます。

## リポジトリ構成

```
plugin.json                      Agent Plugins v1.0 マニフェスト（正）
skills/<name>/SKILL.md           Agent Skills（各スキル）
skills/<name>/assets|scripts|references   スキルが使うテンプレートとスクリプト（生成物を含む）
templates/src/                   テンプレートの元（MD3 CSS、Mermaid ビューア、ステッパー、サーバー）
templates/*.html                 ビルド済みテンプレート
.claude-plugin/                  Claude Code / Copilot 互換のマニフェストとマーケットプレイス
.agents/plugins/marketplace.json Codex のマーケットプレイス
scripts/build.mjs                templates/src から各スキルへテンプレートを配る
scripts/validate.mjs             マニフェスト・スキル・スクリプトの検証
```

## 開発

```bash
node scripts/build.mjs      # templates/src を変更したら実行
node scripts/validate.mjs   # CI と同じ検証
```

`skills/*/assets/`、`skills/*/references/stepper-data.md`、`skills/*/scripts/{serve,fill}.mjs` は生成物です。直接編集せず、`templates/src/` を直してビルドしてください。
各スキルは単体でコピーしても動くよう、必要なファイルを自分のディレクトリに持っています。

## ライセンス

MIT
