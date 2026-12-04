---
name: wizardry
description: Run a design interview (the "grilling" skill's design-tree rounds) as a browser wizard instead of a wall of text — one question per screen, with comparison tables, diagrams, one-line option descriptions, a recommended mark, "Other" and a notes field. Use when designing a feature, resolving the human-owned decisions from a plan, or whenever grilling would dump many questions at once; also for "wizardry", "ウィザードで聞いて", "設計を詰めたい", "1問ずつ".
---

# Wizardry

> grilling の問いを、**1画面1問のブラウザウィザード**にして答えてもらう。

grilling は論点の漏れを防ぎますが、問いが長いテキストでまとめて届くと、推奨案を流し読みで受け入れがちです。
Wizardry は1問ずつ、比較表や図と一緒に見せます。

## 流れ

1. grilling が入っているか確認し、作業フォルダを用意する
2. grilling の進め方で、いま聞ける問いを決める
3. 問いをウィザードにして開く
4. 回答を受け取り、決定ログに残す
5. 問いがなくなるまで 2〜4 を繰り返し、決定ログを保管するか聞く

コマンドは**作業対象のリポジトリのルート**で実行します。`$SKILL` はこの SKILL.md があるフォルダです（`scripts/`・`assets/`・`references/` はその中）。

---

## 1. grilling を確認する（毎回）

使えるスキル一覧に `grilling` があるか見ます。見えなければ次を実行します。

```bash
bash $SKILL/scripts/check-grilling.sh   # 見つかればパスを表示して終了コード 0
```

**見つからなければ、先へ進まず次を伝えます。**

> `grilling` スキルが見つかりませんでした。Wizardry は grilling の問いの立て方を使います。
>
> | ツール | コマンド |
> |---|---|
> | Claude Code | `claude plugin install mattpocock-skills@claude-plugins-official` |
> | Codex | `codex plugin marketplace add mattpocock/skills` → `codex plugin add mattpocock-skills@mattpocock` |
> | Copilot CLI | `copilot plugin marketplace add mattpocock/skills` → `copilot plugin install mattpocock-skills@mattpocock` |
> | VS Code | **Chat: Install Plugin From Source** → `https://github.com/mattpocock/skills` |
> | その他 | `npx skills@latest add mattpocock/skills` |
>
> 導入後にもう一度呼んでください。導入せずに続ける場合は「このまま」と言ってください。

「このまま」と言われたときだけ、下の手順2の原則で続けます。その場合は「grilling ほど厳密ではない」と一言添えます。

続けて作業フォルダを用意します。ファイルはまずリポジトリの外に作ります（保存の流れは `references/saving.md`）。

```bash
W=$(node $SKILL/scripts/workspace.mjs temp wizard --base <作業フォルダ>)      # ウィザード画面と回答
L=$(node $SKILL/scripts/workspace.mjs temp decisions --base <作業フォルダ>)   # 決定ログ
```

`<作業フォルダ>` は、使っているツールが一時ファイル用に指定しているフォルダです（Claude Code の scratchpad など）。指定がなければ `--base` ごと省きます（OS の一時フォルダを使います）。

## 2. 問いを決める

- grilling を読み込み、その進め方に従います。
- 設計を決定の木にし、**前提がすべて決まった問いだけ**をこのラウンドで聞きます。
- 事実（コード、設定、データ）は自分で調べます。人に聞くのは判断だけです。

## 3. ウィザードにする

問い1つを1ステップにします。データ形式は `references/stepper-data.md` にあります。`kind` は `"wizard"` です。

| 項目 | 書くこと |
|---|---|
| `title` | 問いそのもの（「〜をどうしますか？」） |
| `body` | なぜこの判断が要るか、何に影響するか（2〜4文） |
| `tables` | 選択肢の比較表。観点は2〜4個（安全性、コスト、運用、戻しやすさ など） |
| `diagrams` | 流れや構造が判断材料になるときだけ |
| `questions` | 下の表 |

| 問いの設定 | 値 |
|---|---|
| 数 | 通常1つ |
| `type` | `single`（複数選べるなら `multi`） |
| `required` | `true` |
| 選択肢 | `label` と**一行の** `description` |
| 推奨 | `recommended: true` を1つまで |
| 自由記述 | `allowOther: true` と `notes: true` を必ず付ける |

- 推奨の理由は `body` か比較表に書きます。選択肢の説明で推奨へ誘導しません。
- 重要な判断の直後には、理解を確かめる問い（`correct` 付き）を1つ足してもかまいません。

作って開きます。

```bash
node $SKILL/scripts/fill.mjs  $SKILL/assets/md3-stepper.html data.json $W/<slug>-r<N>.html
node $SKILL/scripts/serve.mjs $W/<slug>-r<N>.html --out $W/<slug>-r<N>.answers.json
```

| `serve.mjs` の出力 | すること |
|---|---|
| `SERVING <url>` | URL をユーザーに伝える（ブラウザも自動で開く） |
| `ANSWERS_WRITTEN <path>` | 回答が届いた。ファイルを読む |

`serve.mjs` はバックグラウンドで起動し、回答ファイルができるまで待ちます。
ブラウザを開けない環境では、HTML を直接開いてもらいます。送信すると JSON がダウンロードされ、クリップボードにも入るので、それを貼ってもらいます。

## 4. 回答を受け取る

| 回答 | 扱い |
|---|---|
| `value` が `__other` | `other` の文を回答にする |
| `note` | 判断の理由・条件として必ず読む |
| メモに「わからない」「違いが説明できない」 | 決める前に `learn` で学ぶことを勧める |

決まったことを `$L/<slug>.md` に追記します。

```markdown
## <問い>
- 決定: <選んだ案>
- 理由: <ユーザーのメモがあればその言葉で>
- 却下: <ほかの案>
```

回答で決定の木が変わるので、聞ける問いを計算し直して次のラウンドを作ります。

## 5. 終わり方

聞ける問いがなくなったら、決定ログの要約を見せ、共有理解に達したかを確認します。

続けて決定ログのパス（一時的な場所であること）を伝え、**「保管しますか？」**と聞きます。
はいなら `references/saving.md` の手順3で置き場所を選んでもらい、そこへコピーします。ウィザード画面と回答は、頼まれたときだけ保存します。

---

## やらないこと

- 確認が取れる前に実装を始めること
- 人に事実を聞くこと（事実は自分で調べる）
- 聞かずにリポジトリへ保存・コミットすること
