---
name: guided-review
description: Turn a PR or diff into a guided, step-by-step review that rebuilds the change's structure for the reviewer — affected code found with type information (references/callers/implementations), reordered from the entry point (UI/route/CLI/job) toward the domain and persistence, bundled into steps that each say what changed, why, and how it connects, with 1–3 active check questions per step. Use when asked to review or understand a PR, diff, branch or commit range, especially AI-written ones; also for "guided review", "ガイド付きレビュー", "このPRを理解したい".
---

# Guided Review

> 変更を**処理の流れの順**に並べ直し、各ステップに問いを付けてレビューしてもらう。

diff 画面はファイル単位で並ぶので、処理の流れとは順番が合いません。レビューする人は、つながりを頭の中で組み立て直すことになります。
このスキルはその組み立てを先に済ませ、レビューを「眺める」から「確かめる」に変えます。

## 流れ

0. 作業フォルダを用意する
1. 変更と目的を集める
2. 型情報で影響範囲を洗い出す
3. 入口からドメインの順に並べる
4. ステップと問いを書いて開く
5. 回答を受け取り、コメント案にまとめる

コマンドは**作業対象のリポジトリのルート**で実行します。`$SKILL` はこの SKILL.md があるフォルダです（`scripts/`・`assets/`・`references/` はその中）。

---

## 0. 作業フォルダを用意する

```bash
D=$(node $SKILL/scripts/workspace.mjs temp reviews --base <作業フォルダ>)
```

`<作業フォルダ>` は、使っているツールが一時ファイル用に指定しているフォルダです（Claude Code の scratchpad など）。指定がなければ `--base` ごと省きます（OS の一時フォルダを使います）。

レビューページと回答は個人の作業物なので、リポジトリの外に作ります。ユーザーが「保存して」と言ったときだけ、`references/saving.md` の手順3で置き場所を決めます。

## 1. 変更と目的を集める

| 対象 | コマンド |
|---|---|
| PR | `gh pr view <n> --json title,body,baseRefName,headRefName,commits` と `gh pr diff <n>` |
| ブランチ・範囲 | `git diff <base>...<head>` と `git log <base>..<head>` |

PR の説明、コミットメッセージ、関連 issue から、**変更の目的**を1〜2文にまとめます。目的が読み取れなければ、そう書きます。

## 2. 影響範囲を洗い出す

diff に出てこないけれど振る舞いが変わる箇所を見つけます。

1. 変更された公開シンボル（関数、型、フィールド、API、DB カラム）を並べる。
2. それぞれの**参照・呼び出し元・実装**を型情報で引く。

| 使える順 | 手段 |
|---|---|
| 1 | エージェントの LSP 機能（参照検索、呼び出し階層、実装へ移動） |
| 2 | 言語のツール：TypeScript は `tsc --noEmit` と tsserver、Python は pyright、Go は `gopls references` / `gopls call_hierarchy`、Rust は rust-analyzer |
| 3 | grep（このときは「型情報なし」と明記する） |

型が変わった箇所は、コンパイルが通っても意味が変わる呼び出し元がないか見ます（null になりうる、単位が変わる、例外が増える、順序が変わる）。

## 3. 並べる

処理の流れに沿って並べます。

```
入口（画面・ルート・CLI・ジョブ） → アプリケーション層 → ドメイン → 永続化・外部連携
```

- ステップは **3〜8個** が目安です。1ステップは「一緒に読まないと意味が分からない変更のまとまり」です。
- テスト、マイグレーション、設定は、関係する本体のステップに添えます。
- リネームや整形などの機械的な変更は、最後にまとめます。

## 4. ステップを書く

`kind: "review"` のステッパーにします。データ形式は `references/stepper-data.md` にあります。

**最初のステップ（`intro`）**：目的、規模（ファイル数、追加/削除行）、ステップ番号入りの全体図（Mermaid）。

**各ステップ**

| 項目 | 書くこと |
|---|---|
| `title` | 何が起きる場所か（例「注文 API が割引コードを受け取る」） |
| `body` | **何が**変わったか / **なぜ**（根拠がなければ「意図不明」） / 前後と**どうつながるか** |
| `code` | 該当する hunk（`diff: true`、`file` に `path:line`）。diff 外の影響箇所は `diff: false` |
| `diagrams` | 順序や分岐が読みどころのとき |
| `questions` | 確認の問いを1〜3個（下の表）＋任意の「気になった点」 |

| 問いの種類 | 書き方 | 例 |
|---|---|---|
| コードから答えが決まる | `single` ＋ `correct` ＋ `explanation` | 「キャッシュの無効化はコミットの前か後か」 |
| 判断を問う | `text` | 「このリトライ回数は妥当か、理由とともに」 |
| 気になった点 | `text`、`required: false` | 「気になった点（レビューコメント候補）」 |

作って開きます。

```bash
node $SKILL/scripts/fill.mjs  $SKILL/assets/md3-stepper.html review.json $D/<pr>.html
node $SKILL/scripts/serve.mjs $D/<pr>.html --out $D/<pr>.answers.json
```

## 5. 回答を受け取る

| 回答 | すること |
|---|---|
| 誤答 | 正しいコード位置を示して短く補足する |
| 同じステップで誤答が続く | 書き方か変更そのものが分かりにくいサインとして伝える |
| 気になった点 | `path:line` / 指摘 / 提案 の形でコメント案にする |

---

## やらないこと

- ユーザーの確認なしに PR へコメントを投稿すること
- 承認・却下を決めること（決めるのはユーザー）
- 根拠のない「なぜ」を推測で書くこと
