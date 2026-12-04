---
name: learn
description: Teach the human, not the agent — build a ~5-minute, 3-step interactive lesson starting exactly where the user got stuck in this conversation, grounded in this repository's real code, with a check question per step and a final quiz (4 multiple-choice + 1 explain-in-your-own-words), then suggest a re-lesson from a different angle or advanced topics. Use when the user can't explain the difference between options in a decision, says they don't understand something, asks "/learn <topic>", or after a post-sprint review finds gaps.
---

# Learn — 判断の前に学ぶ

よく分からないまま選んだ案は、あとで「なぜそれにしたのか」と聞かれても答えられない。
このスキルは、判断の手前で人間が学ぶための短いレッスンを作る。**学んでから決定に戻る**のが前提。

パスはこの SKILL.md のディレクトリからの相対パス。

## 1. つまずきを特定する

- 引数でトピックが渡されたらそれを使う。なければ直前の会話を読み、次の3つを1〜2文ずつ書き出す。
  - **どこで詰まったか**：どの判断・どの説明で止まったか
  - **何が分かっていないか**：概念名で。例「楽観ロックと悲観ロックの違い」
  - **すでに分かっていること**：会話から読み取れる前提知識
- 推測に自信がなければ、ここで1問だけ確認する。

## 2. 教材の素材を集める

- **このリポジトリの実際のコードを読む。** 同じ概念を使っている既存実装、関連する設定、テストを探し、ファイルパスと行番号を控える。
- 汎用の説明より、手元のコードを引用した説明を優先する。該当コードがなければそう明記して一般的な例を使う。

## 3. レッスンを組み立てる（約5分）

`kind: "lesson"` のステッパーにする。データ形式は `references/stepper-data.md` を参照。

- `intro`：このレッスンのゴールを1文で。「〜を自分の言葉で説明できるようになる」の形にする。
- **3ステップ**。つまずきを起点に、易しい順に並べる。例：①何のためのものか → ②どう動くか（手元のコードで追う）→ ③いつどちらを選ぶか（今の判断に戻る）
  - `body` は短く。1ステップ300字程度、コード引用は10〜20行まで。`code` には `file` に `path:line` を書く。
  - 流れや構造は `diagrams` で示す。
  - 各ステップの最後に `correct` 付きの確認問題を1問。誤答の選択肢は、よくある誤解に対応させる。`explanation` で、なぜ正解か・なぜ他が違うかを書く。
- **確認テスト**（最後に1ステップ）：
  - 選択式4問（`single`、`correct` と `explanation` 付き）。うち1問以上は、今止まっている判断に直接つながる問いにする。
  - 記述1問（`text`、`required: true`）：「〜を自分の言葉で説明してください」

```bash
mkdir -p docs/understanding/learning
node scripts/fill.mjs assets/md3-stepper.html lesson.json docs/understanding/learning/<YYYYMMDD>-<slug>.html
node scripts/serve.mjs docs/understanding/learning/<YYYYMMDD>-<slug>.html --out docs/understanding/learning/<YYYYMMDD>-<slug>.answers.json
```

URL を伝えて回答を待つ。ブラウザを開けない環境では HTML を直接開いてもらい、ダウンロードされた JSON を受け取る。

## 4. 採点と次の提案

- 選択式は `correct` の値で判定済み。記述は自分で評価する。観点は次の3つ。
  - 要点が入っているか
  - 誤解がないか
  - 自分の言葉か（教材の丸写しでないか）
- 結果を短く返す。正答数、記述へのフィードバック（良い点1つ、足りない点1つ）。
- 次を提案する。
  - **確認テストが 3/4 未満、または記述に誤解がある**：別の切り口での再レッスン。例：たとえ話、実際のリクエストを1件追う、図を中心にする、など。前回と同じ説明を繰り返さない。
  - **それ以外**：発展トピックを2〜3個。今のコードベースで次に知っておくと効くもの。
- 判断の途中で呼ばれたなら、最後に **止まっていた判断に戻る** ことを促す。`wizardry` から来たなら、その問いを再提示する。

## 5. 記録する

`docs/understanding/learning/<YYYYMMDD>-<slug>.md` に次を残す。

- つまずいた点
- 要点（3行）
- 引用したコードの場所
- 確認テストの結果
- 次の一歩

あとでスプリント後の振り返りに使う。
