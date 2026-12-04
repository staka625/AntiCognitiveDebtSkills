# 作業フォルダと保存

このスキルが作るファイルは、**まずエージェントの作業フォルダ（リポジトリの外）に作ります。**
リポジトリに置くかどうか、どこに置くかを決めるのはユーザーです。

## 1. 作業フォルダを決める

使っているツールが一時ファイル用のフォルダを指定していれば（Claude Code の scratchpad など）、それを `--base` に渡します。

```bash
D=$(node $SKILL/scripts/workspace.mjs temp <kind> --base <作業フォルダ>)   # 例: <作業フォルダ>/anti-cognitive-debt/plans
```

指定がなければ `--base` を省きます。OS の一時フォルダの下に、リポジトリごとのフォルダができます（例: `/tmp/anti-cognitive-debt/myapp-1a2b3c4d/plans`）。
リポジトリの中は `--base` に指定できません。

| `<kind>` | 使うスキル | 中身 |
|---|---|---|
| `plans` | pfd-plan | 計画書 |
| `decisions` | wizardry | 決定ログ |
| `wizard` | wizardry | ウィザード画面と回答 |
| `learning` | learn | レッスンと学習メモ |
| `reviews` | guided-review | レビュー画面と回答 |

- ファイルを渡すときは、フルパスと、**一時的な場所であること**を必ず添えます（セッション終了や再起動で消えることがあります）。

## 2. 保存するか聞く

| `<kind>` | 聞き方 |
|---|---|
| `plans`、`decisions` | 渡した直後に**「保管しますか？」**と聞く（あとで「なぜ」を辿るのに使うことが多いため） |
| `learning`、`wizard`、`reviews` | 聞かない。ユーザーが「保存して」と言ったときだけ下の手順3へ |

「保管しない」と言われたら、それで終わりです。一時フォルダのままにします。

## 3. 置き場所を決める

```bash
node $SKILL/scripts/workspace.mjs suggest <kind> [<ファイル名>]
```

リポジトリの構成から候補を JSON で返します（`candidates[].path` と `why`）。

| 候補の出どころ | 例 |
|---|---|
| 前回ユーザーが選んだ場所（`.anti-cognitive-debt.json`） | |
| 既存のドキュメント用フォルダの中で、種類に合うもの | `docs/adr`、`Documents/Design` |
| 既存のドキュメント用フォルダの下に新しく作る | `Documents/Plans`（大文字・小文字は既存に合わせる） |
| ドキュメント用フォルダがなければ、リポジトリの種類から | .NET なら `Documents/…`、それ以外は `docs/…` |

- `AGENTS.md`、`CLAUDE.md`、`CONTRIBUTING.md` などに置き場所の決まりがあれば、それを最初の候補にします。
- 候補を選択肢にして聞きます。**「別の場所」**（自由入力）を必ず付けます。勝手に決めません。
- 決まったら、一時フォルダのファイルをそこへコピーし、置いたパスを伝えます。同名ファイルがあれば上書きせず確認します。
- コミットはしません（頼まれたときだけ）。

## 4. 次回のために覚える（聞いてから）

置いたあとで「次回もここに保存しますか？」と聞き、はいのときだけ実行します。

```bash
node $SKILL/scripts/workspace.mjs remember <kind> <フォルダ>
```

リポジトリのルートに `.anti-cognitive-debt.json` ができます（`{ "save": { "plans": "Documents/Plans" } }`）。
次回はこれが候補の先頭に出ますが、**保存するかどうかは毎回聞きます。**
