---
name: wizardry
description: Run a design interview (the "grilling" skill's design-tree rounds) as a browser wizard instead of a wall of text — one question per screen, with comparison tables, diagrams, one-line option descriptions, a recommended mark, "Other" and a notes field. Use when designing a feature, resolving the human-owned decisions from a plan, or whenever grilling would dump many questions at once; also for "wizardry", "ウィザードで聞いて", "設計を詰めたい", "1問ずつ".
---

# Wizardry — 問いを1画面1問で

grilling は決定の木をたどり、いま答えられる問いをまとめて出してくれる。論点の漏れは防げるが、長いテキストで一度に届くと、人は推奨案を流し読みで受け入れがちになる。
Wizardry は同じ問いを **ブラウザのウィザード** に移し、1画面に1問ずつ、比較表や図と一緒に見せる。

パスはこの SKILL.md のディレクトリからの相対パス。

## 0. 前提チェック（毎回）

このスキルは `grilling` スキル（mattpocock/skills）の進め方を使う。

1. 使えるスキル一覧に `grilling` があるか確認する。見えなければ `bash scripts/check-grilling.sh` を実行する（見つかれば `SKILL.md` のパスを表示し、終了コード 0）。
2. **見つからなければ、先へ進まずに導入を促す。** 次をそのまま伝える。

   > `grilling` スキルが見つかりませんでした。Wizardry は grilling の問いの立て方を使います。使っているツールに合わせて導入してください。
   >
   > - Claude Code: `claude plugin install mattpocock-skills@claude-plugins-official`
   > - Codex: `codex plugin marketplace add mattpocock/skills` → `codex plugin add mattpocock-skills@mattpocock`
   > - GitHub Copilot CLI: `copilot plugin marketplace add mattpocock/skills` → `copilot plugin install mattpocock-skills@mattpocock`
   > - VS Code: **Chat: Install Plugin From Source** → `https://github.com/mattpocock/skills`
   > - その他: `npx skills@latest add mattpocock/skills`
   >
   > 導入後にもう一度呼んでください。導入せずに続ける場合は「このまま」と言ってください。

3. 「このまま」と言われたときだけ、grilling の原則（下の「問いの立て方」）だけで続ける。そのとき、grilling 本体ほど厳密でないことを一言添える。

## 1. 問いの立て方（grilling に従う）

- grilling スキルを読み込み、その進め方に従う。設計を決定の木にし、**前提がすべて決まった問いだけ**をそのラウンドで聞く。
- 事実（コード、設定、データ）は自分で調べる。人に聞くのは判断だけ。
- 1ラウンドの問いをテキストで並べる代わりに、次の手順でウィザードにする。

## 2. ウィザードを作る

各問いを1ステップにする。データ形式は `references/stepper-data.md` を参照。`kind` は `"wizard"`。

各ステップに入れるもの：

- `title`：問いそのもの（「〜をどうしますか？」）
- `body`：なぜこの判断が必要か、何に影響するか。2〜4文
- `tables`：選択肢の比較表。観点は2〜4個（安全性、実装コスト、運用、可逆性など）
- `diagrams`：流れや構造が判断材料になるとき（シーケンス図、データフロー）。無理に入れない
- `questions`：
  - 通常は1つ。`type: "single"`（複数選べる問いなら `multi`）、`required: true`
  - 各選択肢は `label` と **一行の** `description`
  - 推奨案に `recommended: true`。推奨は1つまで
  - `allowOther: true` と `notes: true` を必ず付ける
- 推奨の理由は `body` か比較表で示す。選択肢の説明を推奨に誘導する書き方にしない

設計の理解を確かめたいとき（重要な判断の直後など）は、`correct` 付きの確認問題を1問足してよい。

```bash
mkdir -p docs/understanding/wizard
# data.json を書いてから:
node scripts/fill.mjs assets/md3-stepper.html data.json docs/understanding/wizard/<slug>-r<N>.html
node scripts/serve.mjs docs/understanding/wizard/<slug>-r<N>.html --out docs/understanding/wizard/<slug>-r<N>.answers.json
```

- `serve.mjs` はバックグラウンドで起動し、`SERVING <url>` の URL をユーザーに伝える。ブラウザも自動で開こうとする。
- 回答が届くと `ANSWERS_WRITTEN <path>` を出して終了する。回答ファイルができるまで待つ。
- ブラウザを開けない環境（リモート、コンテナ）では、ユーザーに HTML ファイルを直接開いてもらう。送信すると JSON がダウンロードされクリップボードにも入るので、貼ってもらう。

## 3. 回答を受け取る

- `value` が `__other` なら `other` の文を回答として扱う。`note` は判断の理由・条件として必ず読む。
- メモに「わからない」「違いが説明できない」などがあれば、決める前に `learn` スキルで学ぶことを勧める。判断に足る理解がなければ、先に学んでから決定に戻る。
- 決まったことを決定ログ `docs/understanding/decisions/<slug>.md` に追記する。各問いに次を書く。
  - 問い
  - 選んだ案
  - 理由（ユーザーのメモがあればその言葉で）
  - 却下した案
- 回答で木が変わる。フロンティアを計算し直して次のラウンドのウィザードを作る。

## 4. 終わり方

フロンティアが空になったら、決定ログの要約を見せ、共有理解に達したかをユーザーに確認する。確認が取れるまで実装に移らない。
