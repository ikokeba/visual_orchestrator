# nn-arch：注意の重みの弧

**このファイルを読むとき**：語の列の上に注意の重みの弧を描く図（`kind:"attention_arcs"`）を作るとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[definition.md](definition.md)

### 注意の重みの弧（`kind:"attention_arcs"`）

語の列の上に、ある語（見る側）が各語を見る重みを弧で描く 1 枚の図。Transformer の「注意」を一目で見せる入口の絵に使う。弧の太さと濃さは重みに比例し、見る側の語は橙で塗り、いちばん重い先は橙の縁にする。語の箱は `tokens` と同じ描き方。定義の最上位に `kind` を書く（層の定義ではない）。

```json
{"kind":"attention_arcs",
 "title_ja":"注意：ある語が、文の中のどの語を見るかを「重み」で決める",
 "note":"橙の線の太さと下の数字＝「それ」が各語を見る重み（説明のための例の値。足すと 1）",
 "tokens":["ネコ","が","魚","を","食べた","それ","は","満腹","だった"],
 "query":5,
 "weights":[0.52,0.03,0.14,0.03,0.12,0.04,0.02,0.08,0.02],
 "mix":true, "conclusion_ja":"→「それ」はネコのことだと分かる", "layout":"wide"}
```

- `tokens`：語の列。`query`：見る側の語の番号（0 から）。`weights`：見る側から各語への重み（語と同じ数。足して 1。1 でなければ割って 1 にし、注意を出す）。全部の語の注意の行列（`[[…],…]`）を渡すと `query` の行を使う。
- `title_ja`・`note`：題と説明（配列なら 1 要素 1 行）。学習したモデルの値でなければ、説明に「例の値」と書く。
- `mix`：`true` で「重みで混ぜると、「それ」の中身は 0.52 × ネコ ＋ …」の行を重い順に自動で書く。文字列（か配列）なら、その文。`false` で出さない。`conclusion_ja`：最後の橙の太字の結び。
- `layout`：`wide`（1 行、1600px 幅。既定）か `narrow`（2 行に折る、900px 幅、スマホ用）。`rows`（語の番号の配列の配列）で折り方を決められる。折るときは見る側を最後の行に置く（同じ行の弧は下に回り、数字は上に出る）。
- そのほか：`color`（弧と見る側の色、既定は橙）、`decimals`（数字の桁、既定 2）、`numbers:false`（数字を出さない）、`options`（`rowH`・`hMax`〔弧の高さの上限〕・`hStep`・`fsN`〔数字の大きさ〕・`width`・`pad` を変える）。

書き出し：`node scripts/export.mjs 定義.json <plate|paper|patent|illust> 名前 [倍率]` → SVG と PNG（倍率は既定 2）。plate は題・説明・式・結びの文が付く。paper は語と弧と数字だけ。patent は白黒。illust は**挿絵**（文字・数字・背景なし。PNG の背景は透明）。PNG は playwright（Chromium）で撮り、無ければ cairosvg。見本は `examples/attention_arcs.json`（横長）と `attention_arcs_narrow.json`（縦長）、出来上がりは `examples/attention_arcs.png`・`attention_arcs_illust.png`。

- この図は 2 次元の SVG だけ。3D のページの層の弧は、[definition.md](definition.md) の `arcs`（層と層の間の管）を使う。
- 論文の構成図と並べる 1 枚（k7 の入口の絵）は、この SVG の断片の横や下に構成図を足して作る（visual-orchestrator の `parts/k7-attention-entry`）。
