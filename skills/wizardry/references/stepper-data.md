# Stepper data format (`md3-stepper.html`)

The stepper page is rendered entirely from JSON. Write the JSON to a file, then embed it:

```bash
node <skill>/scripts/fill.mjs <skill>/assets/md3-stepper.html data.json out.html
node <skill>/scripts/serve.mjs out.html --out answers.json     # opens browser, waits for answers
```

`fill.mjs` validates the data and escapes it, so never paste JSON into the HTML by hand.

## Shape

```jsonc
{
  "title": "画面タイトル",
  "kind": "wizard | lesson | review | tour",      // icon and step wording
  "intro": "<p>任意。最初のステップとして表示する HTML</p>",
  "steps": [
    {
      "id": "unique-step-id",
      "label": "ステップ一覧に出す短い名前",
      "title": "ステップの見出し",
      "body": "<p>本文 HTML。<code>file.ts:42</code> のように場所を書く</p>",
      "tables":   [{ "caption": "比較", "columns": ["案", "長所", "短所"], "rows": [["A", "…", "…"]] }],
      "diagrams": [{ "caption": "図の説明", "mermaid": "flowchart LR\n  A --> B" }],
      "code":     [{ "file": "src/a.ts", "text": "+ added\n- removed\n  context", "diff": true }],
      "questions": [
        {
          "id": "unique_question_id",
          "type": "single | multi | text",
          "prompt": "問い",
          "help": "<p>任意の補足 HTML</p>",
          "required": true,
          "options": [
            { "value": "a", "label": "選択肢", "description": "一行の説明", "recommended": true }
          ],
          "allowOther": true,      // 「その他」と自由記述欄
          "notes": true,           // 補足メモ欄
          "correct": ["a"],        // 指定すると「答え合わせ」が出て、採点するまで次へ進めない
          "explanation": "<p>答え合わせ後に出す解説</p>"
        }
      ]
    }
  ],
  "finish": { "title": "送信", "body": "<p>送信前の説明</p>" },
  "submit": { "endpoint": "/submit" }
}
```

## Answers (written by `serve.mjs`)

```jsonc
{
  "kind": "wizard", "title": "…", "submittedAt": "ISO-8601",
  "answers": {
    "<question id>": {
      "value": ["a"] ,            // single/multi: 選んだ value（"__other" は「その他」）。text: 文字列
      "other": "その他の内容",
      "note": "補足メモ",
      "correct": true             // correct を指定した問いだけ
    }
  }
}
```

If the browser cannot reach the server (for example, the file was opened directly), the page downloads
`<kind>-answers.json` and copies it to the clipboard. Ask the user to paste it or give you the file path.

## Rules

- One idea per step. A step that needs scrolling past several screens should be split.
- Diagrams are zoomable (wheel / pinch / buttons / fullscreen); still keep each one focused.
- Icons in body HTML: `<span class="md-icon">info</span>` (inline SVG; names are listed in the template's `MD_ICONS`).
- Body HTML is rendered as-is: only put content you wrote. Escape user or repository text that may contain `<`.
- Mermaid labels with parentheses, colons or quotes must be quoted: `A["保存する (hash)"]`.
