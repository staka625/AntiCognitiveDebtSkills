---
name: learn
description: Teach the human, not the agent — build a ~5-minute, 3-step interactive lesson starting exactly where the user got stuck in this conversation, grounded in this repository's real code, with a check question per step and a final quiz (4 multiple-choice + 1 explain-in-your-own-words), then suggest a re-lesson from a different angle or advanced topics. Use when the user can't explain the difference between options in a decision, says they don't understand something, or asks "/learn <topic>".
---

# Learn

> つまずいた箇所から、**手元のコードを使った5分のレッスン**を作る。

よく分からないまま選んだ案は、あとで「なぜそれにしたのか」と聞かれても答えられません。
判断の手前で学び、それから決定に戻ります。

## 流れ

0. 作業フォルダを用意する
1. つまずきを特定する
2. 手元のコードから素材を集める
3. レッスンを作って開く
4. 採点して次を提案する
5. 記録する

コマンドは**作業対象のリポジトリのルート**で実行します。`$SKILL` はこの SKILL.md があるフォルダです（`scripts/`・`assets/`・`references/` はその中）。

---

## 0. 作業フォルダを用意する

```bash
D=$(node $SKILL/scripts/workspace.mjs temp learning --base <作業フォルダ>)
```

`<作業フォルダ>` は、使っているツールが一時ファイル用に指定しているフォルダです（Claude Code の scratchpad など）。指定がなければ `--base` ごと省きます（OS の一時フォルダを使います）。

レッスンと学習メモは個人の作業物なので、リポジトリの外に作ります。ユーザーが「保存して」と言ったときだけ、`references/saving.md` の手順3で置き場所を決めます。

## 1. つまずきを特定する

トピックが渡されたらそれを使います。なければ直前の会話を読み、次の3つを1〜2文ずつ書き出します。

| 項目 | 例 |
|---|---|
| どこで詰まったか | 在庫の同時更新をどう防ぐか、の問いで止まった |
| 何が分かっていないか（概念名で） | 楽観ロックと悲観ロックの違い |
| すでに分かっていること | トランザクションの基本は知っている |

推測に自信がなければ、ここで1問だけ確認します。

## 2. 素材を集める

- 同じ概念を使っている**既存の実装**、設定、テストを探します。
- ファイルパスと行番号を控えます。
- 一般的な説明より、手元のコードを引用した説明を優先します。該当するコードがなければ、そう書いて一般的な例を使います。

## 3. レッスンを作る

`kind: "lesson"` のステッパーにします。データ形式は `references/stepper-data.md` にあります。

| 部分 | 内容 |
|---|---|
| `intro` | ゴールを1文で（「〜を自分の言葉で説明できるようになる」） |
| ステップ1 | 何のためのものか |
| ステップ2 | どう動くか（手元のコードで追う） |
| ステップ3 | いつどちらを選ぶか（今の判断に戻る） |
| 確認テスト | 選択式4問 ＋ 記述1問 |

**各ステップ**
- 本文は300字程度。コードの引用は10〜20行まで（`file` に `path:line`）。
- 流れや構造は `diagrams` で示します。
- 最後に `correct` 付きの確認問題を1問付けます。
- 誤答の選択肢は、よくある誤解にします。`explanation` に、正解の理由と、ほかが違う理由を書きます。

**確認テスト**
- 選択式4問（`single`、`correct` と `explanation` 付き）。1問以上は、いま止まっている判断に直接つながる問いにします。
- 記述1問（`text`、`required: true`）：「〜を自分の言葉で説明してください」

作って開きます。

```bash
node $SKILL/scripts/fill.mjs  $SKILL/assets/md3-stepper.html lesson.json $D/<YYYYMMDD>-<slug>.html
node $SKILL/scripts/serve.mjs $D/<YYYYMMDD>-<slug>.html --out $D/<YYYYMMDD>-<slug>.answers.json
```

URL を伝えて回答を待ちます。ブラウザを開けない環境では、HTML を直接開いてもらい、ダウンロードされた JSON を受け取ります。

## 4. 採点して次を提案する

選択式は自動で採点済みです。記述は次の3点で評価します。

- 要点が入っているか
- 誤解がないか
- 自分の言葉か（教材の丸写しでないか）

結果は短く返します（正答数と、記述の良い点1つ・足りない点1つ）。

| 結果 | 次の提案 |
|---|---|
| 選択式が 3/4 未満、または記述に誤解がある | **別の切り口で再レッスン**（たとえ話、リクエストを1件追う、図を中心にする など）。同じ説明は繰り返さない |
| それ以外 | **発展トピックを2〜3個**（このコードベースで次に知っておくと効くもの） |

判断の途中で呼ばれたなら、最後に**止まっていた判断に戻る**よう促します。`wizardry` から来たなら、その問いをもう一度出します。

## 5. 記録する

`$D/<YYYYMMDD>-<slug>.md` に残し、パス（一時的な場所であること）を伝えます。

```markdown
# <トピック>
- つまずき: …
- 要点: （3行）
- 引用したコード: path:line, …
- 確認テスト: 3/4、記述: …
- 次の一歩: …
```
