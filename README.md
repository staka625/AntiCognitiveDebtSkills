# AntiCognitiveDebtSkills

AI にコードを書かせても、**「なぜこうなっているか」をチームが説明できる状態を保つ**ためのスキルセットです。

計画・設計・判断・レビューの4つの場面に、人間が理解を作る工程を組み込みます。

- [Agent Plugins v1.0](https://agent-plugins.org/) 準拠のプラグイン
- Claude Code / Codex / GitHub Copilot（CLI・VS Code）で使える
- 画面は Material Design 3 準拠の HTML（図は拡大縮小できる）

---

## スキル

| 場面 | スキル | ひとことで | できるもの |
|---|---|---|---|
| 計画 | [`pfd-plan`](skills/pfd-plan/SKILL.md) | 判断の根拠と仮定が見える計画を作る | PFD 図つきの計画書 |
| 設計 | [`wizardry`](skills/wizardry/SKILL.md) | 設計の問いに1画面1問で答える | ウィザード ＋ 決定ログ |
| 判断 | [`learn`](skills/learn/SKILL.md) | 分からない所を5分で学ぶ | レッスン ＋ 確認テスト |
| レビュー | [`guided-review`](skills/guided-review/SKILL.md) | PR を処理の流れの順に確かめる | ステップ形式のレビュー |

### つながり

```mermaid
flowchart LR
  A["pfd-plan<br/>計画"] -->|人間が決めること| B["wizardry<br/>設計を決める"]
  B -->|分からない| C["learn<br/>先に学ぶ"]
  C -->|決定に戻る| B
  B --> D["実装"]
  D --> E["guided-review<br/>レビュー"]
  E -->|分からない| C
```

### 使い方の例

| こう頼むと | 動くスキル |
|---|---|
| 「画像サムネイル生成の実装計画を PFD で作って」 | `pfd-plan` |
| 「この計画の人間の判断を、ウィザードで1問ずつ決めたい」 | `wizardry` |
| 「楽観ロックと悲観ロックの違いが分からない」 / `/learn 楽観ロック` | `learn` |
| 「PR #128 をガイド付きでレビューしたい」 | `guided-review` |

---

## インストール

必要なもの: **Node.js 18 以上**（ウィザードなどの画面をローカルで開くのに使います。外部パッケージは不要）

| ツール | コマンド |
|---|---|
| Claude Code | `claude plugin marketplace add staka625/AntiCognitiveDebtSkills`<br>`claude plugin install anti-cognitive-debt@staka625` |
| Codex | `codex plugin marketplace add staka625/AntiCognitiveDebtSkills`<br>`codex plugin add anti-cognitive-debt@staka625` |
| Copilot CLI | `copilot plugin marketplace add staka625/AntiCognitiveDebtSkills`<br>`copilot plugin install anti-cognitive-debt@staka625` |
| VS Code | コマンドパレット → **Chat: Install Plugin From Source** → `https://github.com/staka625/AntiCognitiveDebtSkills` |
| その他 | `npx skills@latest add staka625/AntiCognitiveDebtSkills` |

### 前提: grilling

`wizardry` は [mattpocock/skills](https://github.com/mattpocock/skills) の `grilling` スキルを使います。
入っていなければ `wizardry` が導入を案内しますが、先に入れておくこともできます。

| ツール | コマンド |
|---|---|
| Claude Code | `claude plugin install mattpocock-skills@claude-plugins-official` |
| Codex | `codex plugin marketplace add mattpocock/skills`<br>`codex plugin add mattpocock-skills@mattpocock` |
| Copilot CLI | `copilot plugin marketplace add mattpocock/skills`<br>`copilot plugin install mattpocock-skills@mattpocock` |
| その他 | `npx skills@latest add mattpocock/skills` |

---

## できるファイルと置き場所

置き場所は**リポジトリの流儀に合わせて決めます**（`docs/` に決め打ちしません）。

| 優先 | 決め方 | 例 |
|---|---|---|
| 1 | 設定ファイル `.anti-cognitive-debt.json` | `{ "outputDir": "Documents/Understanding" }` |
| 2 | `AGENTS.md` / `CLAUDE.md` / `CONTRIBUTING.md` などに書かれた規約 | |
| 3 | 既存のドキュメント用フォルダ（`Documents/`、`docs/`、`doc/` など） | `Documents/` があれば `Documents/Understanding/` |
| 4 | 見つからなければ、リポジトリの種類から候補を出して1回だけ聞く | .NET なら `Documents` を提案 |

聞いた答えは `.anti-cognitive-debt.json` に保存されます。コミットしてチームで共有するのがおすすめです。
フォルダ名の大文字・小文字は既存フォルダに合わせます（`Documents/Understanding/Plans`、`docs/understanding/plans`）。

| 種類 | 中身 | コミット |
|---|---|---|
| `plans` | 計画書（pfd-plan） | おすすめ |
| `decisions` | 決定ログ（wizardry） | おすすめ |
| `learning` | レッスンと学習記録（learn） | おすすめ |
| `wizard` | ウィザード画面と回答 | 任意 |
| `reviews` | レビュー画面と回答 | しない（個人の作業物） |

詳しくは [`templates/src/output-location.md`](templates/src/output-location.md)。

---|---|---|
| `plans/` | 計画書（pfd-plan） | おすすめ |
| `decisions/` | 決定ログ（wizardry） | おすすめ |
| `learning/` | レッスンと学習記録（learn） | おすすめ |
| `wizard/` | ウィザード画面と回答 | 任意 |
| `reviews/` | レビュー画面と回答 | しない（個人の作業物） |

計画・決定・学習をコミットしておくと、あとから「なぜ」を辿れます。

---

## 画面（Material Design 3）

| テンプレート | 用途 |
|---|---|
| `md3-doc.html` | 計画書などのドキュメント。目次、表、注意書き、ライト/ダーク、印刷 |
| `md3-stepper.html` | ウィザード・レッスン・レビュー。1ステップずつ進み、答えを送信する |

**図（Mermaid）の操作**

| 操作 | 方法 |
|---|---|
| 拡大・縮小 | ホイール / ピンチ / ＋−ボタン / `+` `-` キー |
| 移動 | ドラッグ / 矢印キー |
| 全体表示 | ダブルクリック / ボタン / `0` キー |
| 全画面 | 右上のボタン |

<details>
<summary>テンプレートの詳細</summary>

- 色、文字サイズ、角丸、影、ホバー時の重ね色、動きは MD3 のトークンに沿っています。
- 図の配色も MD3 の色から作ります。テーマを切り替えると図も描き直されます。
- アイコンは Material Symbols（Outlined、Apache-2.0）を SVG で埋め込んでいます。アイコンフォントは読み込まないので、外部フォントがない環境でも表示されます。
  - 書き方: `<span class="md-icon">info</span>`
  - 使える名前: [`templates/src/icons.js`](templates/src/icons.js)
  - 追加: `scripts/gen-icons.mjs` で生成し直す
- ステッパーの JSON の形式: [`templates/src/stepper-data.md`](templates/src/stepper-data.md)

</details>

---

<details>
<summary>開発者向け</summary>

### コマンド

```bash
node scripts/build.mjs      # templates/src を変えたら実行（各スキルへ配る）
node scripts/validate.mjs   # CI と同じ検証
```

### 構成

| パス | 中身 |
|---|---|
| `plugin.json` | Agent Plugins v1.0 マニフェスト（これが正） |
| `skills/<name>/SKILL.md` | 各スキル |
| `skills/<name>/assets・scripts・references` | スキルが使うテンプレートとスクリプト |
| `templates/src/` | テンプレートの元（CSS、図のビューア、ステッパー、サーバー、アイコン） |
| `templates/*.html` | ビルド済みテンプレート |
| `.claude-plugin/` | Claude Code / Copilot 用のマニフェスト |
| `.agents/plugins/marketplace.json` | Codex 用のマーケットプレイス |
| `scripts/` | ビルド・検証・アイコン生成 |

### 生成物

次のファイルは `scripts/build.mjs` が作ります。直接編集せず、`templates/src/` を直してください。

- `skills/*/assets/*.html`
- `skills/*/references/stepper-data.md`
- `skills/*/references/output-location.md`
- `skills/*/scripts/serve.mjs`, `fill.mjs`, `resolve-output.mjs`

各スキルは、単体でコピーしても動くように必要なファイルを自分のフォルダに持っています。

</details>

## ライセンス

MIT
