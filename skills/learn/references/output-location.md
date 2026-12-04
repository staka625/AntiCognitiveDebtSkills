# 出力先の決め方

このスキルセットが作る文書（計画、決定ログ、学習記録、ウィザード、レビュー）を置く場所は、**リポジトリの流儀に合わせて決めます。**
`docs/` に決め打ちしません。

## 手順

作業対象のリポジトリのルートで、最初に1回実行します（`$SKILL` はスキルのフォルダ）。

```bash
node $SKILL/scripts/resolve-output.mjs
```

結果の `status` で分かれます。

| `status` | 意味 | すること |
|---|---|---|
| `configured` | `.anti-cognitive-debt.json` がある | `dirs` の場所を使う |
| `detected` | 既存のドキュメント用フォルダが1つ見つかった（例 `Documents/`） | `dirs` の場所を使う。最初の1回だけ「ここに置きます」と伝える |
| `ask` | 見つからない、または候補が複数ある | 下の「聞き方」で1回だけ聞き、`--save` で保存する |

`dirs` の中身：

| キー | 置くもの |
|---|---|
| `plans` | 計画書（pfd-plan） |
| `decisions` | 決定ログ（wizardry） |
| `learning` | レッスンと学習記録（learn） |
| `wizard` | ウィザード画面と回答 |
| `reviews` | レビュー画面と回答（個人の作業物） |

## スクリプトより優先するもの

次のどれかに文書の置き場所の決まりが書いてあれば、それに従います。そのうえで `--save` で保存します。

- `AGENTS.md`、`CLAUDE.md`、`.github/copilot-instructions.md`
- `CONTRIBUTING.md`、`README.md` のドキュメント規約
- ユーザーの指示

モノレポで、対象のパッケージが自分のドキュメントフォルダを持っているときは、`--cwd <パッケージのパス>` を付けて実行し、そのパッケージ内に置くか確認します。

## 聞き方（`status: "ask"` のとき）

`candidates` と `ecosystem` を使って、1問だけ聞きます。

> 理解のための文書（計画・決定ログなど）をどこに置きますか？
> 1. `Documents/Understanding`（.NET でよく使う場所）
> 2. `docs/understanding`
> 3. その他（パスを指定）

答えを保存します。次回からは聞きません。

```bash
node $SKILL/scripts/resolve-output.mjs --save "Documents/Understanding"
```

`.anti-cognitive-debt.json` はコミットしてチームで共有するよう勧めます。

## 設定ファイル

```json
{
  "outputDir": "Documents/Understanding",
  "dirs": { "reviews": ".local/reviews" }
}
```

| キー | 意味 |
|---|---|
| `outputDir` | 文書を置くフォルダ。種類ごとのフォルダはこの下にできる |
| `dirs` | 種類ごとに場所を変えたいときだけ指定する（任意） |

フォルダ名の大文字・小文字は、`outputDir` の最後のフォルダ名に合わせます（`Understanding` → `Plans`、`understanding` → `plans`）。
