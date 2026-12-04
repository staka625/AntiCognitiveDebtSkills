---
name: guided-review
description: Turn a PR or diff into a guided, step-by-step review that rebuilds the change's structure for the reviewer — affected code found with type information (references/callers/implementations), reordered from the entry point (UI/route/CLI/job) toward the domain and persistence, bundled into steps that each say what changed, why, and how it connects, with 1–3 active check questions per step. Use when asked to review or understand a PR, diff, branch or commit range, especially AI-written ones; also for "guided review", "ガイド付きレビュー", "このPRを理解したい".
---

# Guided Review — 理解のための並びでレビューする

レビューで時間を取られるのは、変更がどうつながっているかを自分で再構成する作業だ。diff 画面はファイル単位で並ぶので、処理の流れとは順番が合わない。
このスキルは、変更を処理の流れの順に並べ直してから見せる。各ステップに問いを付け、レビューを「眺める」から「確かめる」に変える。

パスはこの SKILL.md のディレクトリからの相対パス。

## 1. 変更を集める

- 対象を決める。PR 番号なら `gh pr view <n> --json title,body,baseRefName,headRefName,commits` と `gh pr diff <n>`。ブランチやコミット範囲なら `git diff <base>...<head>` と `git log <base>..<head>`。
- PR の説明、コミットメッセージ、関連 issue から **変更の目的** を1〜2文でまとめる。目的が読み取れなければ、その旨を最初のステップに書く。

## 2. 型情報で影響範囲を洗い出す

diff に出てこないが、振る舞いが変わる箇所を見つける。

- 変更された公開シンボル（関数、メソッド、型、フィールド、API スキーマ、DB カラム）を列挙する。
- 各シンボルの **参照・呼び出し元・実装・オーバーライド** を型情報で引く。使える手段の順：
  1. エージェントの LSP / コードインテリジェンス機能（find references、call hierarchy、go to implementation）
  2. 言語のツール。TypeScript: `tsc --noEmit` で型エラーを確認し、tsserver/ts-morph で参照を引く。Python: pyright。Go: `gopls references` / `gopls call_hierarchy`。Rust: rust-analyzer。Java/Kotlin: IDE または コンパイラ出力。
  3. 上が使えないときだけ grep。そのときは「型情報なし」と明記する。
- 型が変わった箇所は、コンパイルが通っても意味が変わる呼び出し元がないかを見る（nullable 化、単位の変化、例外の追加、順序の変化）。

## 3. 入口からドメインへ並べ替える

- 変更が通る **実行の流れ** を描く：入口（画面、ルート/ハンドラ、CLI、ジョブ/イベント）→ アプリケーション層 → ドメイン → 永続化・外部連携。
- この流れに沿ってステップに束ねる。目安は **3〜8ステップ**。1ステップは「一緒に読まないと意味が分からない変更のまとまり」。
- テスト、マイグレーション、設定、生成物は、関係する本体のステップに添える。独立した読みどころがあるときだけ単独のステップにする。
- 横断的な変更（リネーム、整形）は最後に「機械的な変更」としてまとめる。

## 4. ステップを書く

`kind: "review"` のステッパーにする。データ形式は `references/stepper-data.md` を参照。

- `intro`：目的、変更の規模（ファイル数、追加/削除行）、全体の流れの Mermaid 図（ステップ番号を入れる）、レビューのしかた。
- 各ステップ：
  - `title`：何が起きる場所か。例「注文 API が割引コードを受け取る」
  - `body`：次の3つを書く。推測で埋めず、根拠のない「なぜ」は「意図不明」と書く。
    - **何が変わったか**
    - **なぜ**：PR の説明・コードから。不明なら「意図不明」と明記
    - **前後とどうつながるか**：前のステップから何を受け取り、次に何を渡すか
  - `code`：該当 hunk（`diff: true`、`file` は `path:line`）。長い hunk は要所だけにする。diff 外の影響箇所は `diff: false` で引用する。
  - `diagrams`：順序や分岐が読みどころなら sequence / flowchart。
  - `questions`：**確認点を1〜3問**。読めば答えられる、具体的な問いにする。
    - 例：「キャッシュの無効化はコミットの前か後か」「この関数が null を返すのはどの場合か」「既存の呼び出し元 X はこの変更で挙動が変わるか」
    - コードから答えが一意に決まる問いは `single` に `correct` と `explanation` を付ける。
    - 判断を問うものは `text` にする（「このリトライ回数は妥当か、理由とともに」）。
    - 各ステップの最後に任意の `text` 問「気になった点（レビューコメント候補）」を置く（`required: false`）。

```bash
mkdir -p docs/understanding/reviews
node scripts/fill.mjs assets/md3-stepper.html review.json docs/understanding/reviews/<pr-or-range>.html
node scripts/serve.mjs docs/understanding/reviews/<pr-or-range>.html --out docs/understanding/reviews/<pr-or-range>.answers.json
```

レビューページと回答は個人の作業物なので、チームの方針がなければコミットしない（`.gitignore` を提案してよい）。

## 5. 回答を受け取る

- 誤答には、正しいコード位置を示して短く補足する。誤答が続くステップは、ステップの書き方か変更そのものが分かりにくいサインとして指摘する。
- 「気になった点」をレビューコメント案にまとめる。各案は `path:line`、指摘、提案の形にする。
- **PR へのコメント投稿はユーザーに確認してから行う。** 承認・却下の判断はユーザーがする。
