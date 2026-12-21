# slide-patterns：編集画面で型を選ぶ・部品の中身

**このファイルを読むとき**：E キーの編集画面で型のレイアウト（`p-scene` など）や小さな図（mark・num・frame）を使うとき、patterns.py・figs_patterns.js が何をするかを調べるとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[types.md](types.md)

## 5. 編集画面で型を選ぶ

`figs_patterns.js` を `--figs` で入れると、E キーの編集画面の「レイアウト ▾」と右のパネルの一覧に、`型：図＋読み取り` など 14 の型のレイアウト（`p-scene`・`p-scene-wide`・`p-case`・`p-case-wide`・`p-evidence`・`p-evidence-wide`・`p-figures`・`p-pair`・`p-zoom`・`p-flow`・`p-matrix`・`p-table`・`p-summary`・`p-limits`）が出る。新しいスライドで選ぶと、表題・図・読み取り・出典の枠が置かれる。図の型のレイアウトは、出典の上の罫を飾りとして持つ。

- 小さな図（「図 ▾」から置ける）：`mark`（番号の丸）・`num`（数値と単位、桁をそろえる）・`frame`（拡大した場所の囲み）。
- 数値は、文字の箱・表の中でも桁をそろえる（tabular-nums）。

## 部品の中身（SKILL.md の §6 部品の置き場所から）

- `patterns.py`：deck.json に型のレイアウトを当てる。md2deck は PNG・SVG 以外（JPEG など）の縦横比を持たないので、画像から読み直す。zoom は画像を切り出して新しい画像として deck.json に足す（PIL を使う）。
- `figs_patterns.js`：小さな図（mark・num・frame）と、編集画面の型のレイアウト。
