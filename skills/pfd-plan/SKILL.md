---
name: pfd-plan
description: Plan implementation work as a Process Flow Diagram (PFD) so every decision shows its inputs and hidden assumptions surface as explicit deliverables; human-owned decisions are marked and never decided by the agent. Outputs a Material Design 3 HTML plan with a zoomable Mermaid PFD. Use when asked to plan, break down, or decompose a feature/task, when an AI-written plan is hard to follow, or for "PFD", "計画", "実装計画", "タスク分解", "計画の根拠".
---

# PFD Plan

> 計画を PFD（Process Flow Diagram）で描き、**判断の根拠と隠れた仮定を図の上に出す。**

箇条書きの計画では、「とりあえずこの方式で」の裏にある前提が見えません。
PFD では、どの判断にも「何を見て決めたか」を描く必要があるので、前提が表に出ます。

## 流れ

0. 出力先を決める
1. ゴールを1文にする
2. コードを読んで事実を集める
3. 終点から逆算して PFD を描く
4. プロセス表を作る
5. チェックリストで直す
6. HTML にして渡す

コマンドは**作業対象のリポジトリのルート**で実行します。`$SKILL` はこの SKILL.md があるフォルダです（`scripts/`・`assets/`・`references/` はその中）。

---

## PFD の書き方

### 要素は3つ

| 要素 | 意味 | 例 |
|---|---|---|
| 成果物 | 作られる・使われるもの | 文書、コード、データ、確認結果、決定事項 |
| プロセス | 成果物から成果物を作る行為 | 「容量を見積もる」「保存先を決める」 |
| フロー | 成果物 → プロセス → 成果物 | |

### 規則（例外なし）

1. **プロセスの入力は必ず成果物。** プロセス同士を直接つながない。
2. **終点から逆算する。** 「最後に何があればよいか」→「それを作るのは何か」→「それに何が要るか」を繰り返す。
3. **判断もプロセスにする。** 「〜を決める」と書き、判断材料を入力に置く。
4. **仮定は成果物にする。** 「容量は小さいはず」と思ったら、「容量の見積もり」という成果物と、それを作るプロセスを足す。
5. **担当を書く。** 各プロセスは `agent` か `human`。

### 人間が決めること

次のような判断は `human` にします。エージェントは材料を集めますが、決めません。

- 個人情報・機密情報の扱い
- 権限（誰が実行・閲覧できるか）
- 料金・契約・法務
- UX やプロダクトの方向性
- 取り消せない操作（移行、削除、公開）
- 組織の方針・優先順位

迷ったら `human` にします。

---

## 手順

### 0. 出力先を決める

`node $SKILL/scripts/resolve-output.mjs` を実行し、`references/output-location.md` の手順に従います。
計画書は、その結果の `dirs.plans` に置きます。

### 1. ゴールを1文にする

最終成果物を1文で書きます。曖昧なときだけ、1問確認します。

### 2. 事実を集める

コード、スキーマ、設定、既存の実装を読みます。**事実は自分で調べ、人には聞きません。**

### 3. PFD を描く

上の規則に沿って描きます。ID は成果物を `D1, D2…`、プロセスを `P1, P2…` とします。

```mermaid
flowchart LR
  classDef human fill:#FFD8E4,stroke:#7D5260,color:#31111D
  classDef decision stroke-width:3px
  classDef assumption stroke-dasharray:5 4

  D1@{ shape: doc, label: "過去のアップロード統計" }
  P1(["容量を見積もる"])
  D2@{ shape: doc, label: "アップロード容量の見積もり" }
  P2(["保存先を決める"])
  D3@{ shape: doc, label: "保存先（DB / オブジェクトストレージ）" }
  P3(["サムネイル生成を実装する"])
  D4@{ shape: doc, label: "サムネイル生成機能" }
  D5@{ shape: doc, label: "既存の画像処理モジュール" }

  D1 --> P1 --> D2 --> P2 --> D3 --> P3 --> D4
  D5 --> P3

  class P1 human
  class P2 decision
  class D2 assumption
```

| 書き方 | 意味 |
|---|---|
| `D1@{ shape: doc, label: "…" }` | 成果物 |
| `P1(["…"])` | プロセス |
| `class P1 human` | 人間の担当（ピンク） |
| `class P2 decision` | 判断（太枠） |
| `class D2 assumption` | 仮定から切り出した成果物（破線） |

- 向きは左から右（`LR`）。
- 20 ノードを超えたら `subgraph` で段階に分けます。
- 括弧やコロンを含むラベルは `"…"` で囲みます。
- `@{ … }` の直後に `:::class` は書けません。分類は末尾の `class` 行で付けます。

### 4. プロセス表を作る

| 列 | 書くこと |
|---|---|
| ID / プロセス | `P1` 容量を見積もる |
| 入力 / 出力 | 成果物の ID |
| 担当 | `agent` / `human` |
| 根拠 | なぜこのやり方か（1〜2文） |
| 仮定 | なければ「なし」 |

### 5. チェックリストで直す

すべて満たすまで直します。

- [ ] プロセス同士が直接つながっていない
- [ ] すべてのプロセスに入力成果物がある
- [ ] 最終成果物は1つで、すべての経路がそこに着く
- [ ] すべての判断がプロセスになっていて、判断材料が入力にある
- [ ] 「〜と仮定」「〜のはず」「とりあえず」「仮に」がすべて成果物になっている
- [ ] 「人間が決めること」に当たるプロセスがすべて `human` になっている
- [ ] すべてのプロセスに根拠がある

### 6. HTML にして渡す

`$SKILL/assets/md3-doc.html` を `<dirs.plans>/YYYYMMDD-<slug>.html` にコピーし、`{{…}}` を埋めます。

| セクション | 内容 |
|---|---|
| 概要 | ゴール、スコープ、成果物の数、人間の判断の数 |
| PFD | Mermaid 図（拡大縮小できる `.diagram` ブロックに入れる） |
| プロセス表 | 手順4の表 |
| 仮定一覧 | 仮定、確かめ方、確かめるプロセス |
| 人間の判断 | 判断、材料、選択肢の候補 |
| 実行順 | 依存順の番号付きリスト（並行できるものはまとめる） |
| 未解決の問い | |

渡すときは、人間の判断の一覧を示し、`wizardry` で1問ずつ決めることを提案します。`wizardry` が使えなければ `grilling` を提案します。

---

## やらないこと

- 人間の判断を、エージェントが「決定」として書くこと（推奨は書いてよい）
- 人間の判断が決まる前に、それに依存するプロセスを実装すること
