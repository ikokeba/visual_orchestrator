# kit/corefig：核の図の雛形

中身を 1 つの JSON（`図.corefig.json`）に書くと、見本 [../../samples/core/](../../samples/README.md) と同じ組み方の核の図が 1 枚できる。並べ方・字の大きさ・色は雛形が決めるので、作る人は**中身（題・3D の絵・数・式・プロット）だけ**を用意する。

```
 gen_data.py（本物の計算）─▶ stack.json ─▶ stackplot.py ─▶ parts/p_wide_*.png ・ p_narrow_*.png ─┐
 scene.json ─▶ scene3d ─▶ illust.mjs ─▶ scene.png ＋ scene.anchors.json ─────────────────────────┼─▶ corefig.mjs ─▶ <id>.png（横 1400）
 図.corefig.json（題・名札・結果・段・式・出典）──────────────────────────────────────────────┘                  <id>_n.png（横 600）
```

## 1. 使い方

```bash
node corefig.mjs 図.corefig.json --assets 素材のフォルダ --out 出力のフォルダ
```

- 出るもの：`<id>.png`（横 1400）、`<id>_n.png`（横 600 のスマホ用）、それぞれの `.html`、`<id>.layout.json`（塊の位置と字の大きさ）。
- 画像と点の JSON の相対パスは `--assets` のフォルダから引く（無ければ JSON のあるフォルダ）。
- `--html-only` は HTML だけ書く（撮らない）。
- 文の中の「60 %」「150 ms」のような数と単位の間では折り返さない（自動で詰める）。
- python は `PYTHON` があればそれ、無ければ python3・python のうち使える方（Windows の python3 が空の入口でも動く）。
- 撮影は Playwright の Chromium。KaTeX は環境変数 `KATEX`（katex のフォルダ）があればそれを、無ければ cdnjs から読む。読めないときは式が TeX の文字のまま残り、報告に出る。

## 2. 止まるとき（終了 2）

撮る前に止まる：画像が無い、名札の点（anchor）が無い、知らない塊の種類。

撮ったあとに止まる：

- 塊どうしの重なり、枠からのはみ出し
- 名札どうしの重なり、名札が絵の外、名札がほかの物に重なったまま（下の「名札の置き場所」）
- 式・プロットのはみ出し、式の欠け（式は字の範囲で測る。KaTeX の見えない支えは数えない）
- 撮った幅で 22 px 未満の字（`min_font_px` で変えられるが、下げない）
- 画像の読み込み失敗、式の組み立ての失敗

止まったら直してからもう一度回す。止まったまま使わない。

## 3. 書き方

```json
{
  "id": "k1_core",
  "title": {"wide": "横 1400 の題", "narrow": "横 600 の題"},
  "lead": "1 行のリード（文字列でもよい）",
  "blocks": [ { "type": "hero", … }, { "type": "steps", … }, { "type": "source", … } ]
}
```

文字・画像・幅は、`{"wide": …, "narrow": …}` で 2 つの幅を書き分けられる（片方だけなら両方に使う）。

### 塊（blocks）の種類

| type | 見本での役目 | 書くもの |
|---|---|---|
| `hero` | 3D の絵と名札、横に結果 | `scene{image, anchors, tags[{text, sub, tone, at, pos}], halos[], glows[{at}], note}`、`scene_width`、`side[]`（中に他の塊） |
| `stats` | 大きな数を横に並べる | `items[{label, value, unit, sub, tone, bar}]` |
| `result` | 手法と比べる相手を同じ形のカードで | `head`、`cards[{title, value, unit, lines[], bar:[値, 最大], tone}]`、`note` |
| `panels` | 状態のこま・前と後 | `items[{badge, head, meta, image, lines[], note}]`、`arrow`、`arrow_text` |
| `zoom` | 変化を描いた拡大図（破線の橙の枠。場面の点と破線で結ぶ） | `from`（場面の点の名前か `[横, 縦]`）、`head`、`items[{head, svg, image, lines[]}]`（2 つの状態）、`plot`・`plot_head`（変化のグラフ）、`note`。hero の `side` の中か、上の段に置く |
| `formula` | 式の箱 | `head`、`tex[]`、`text` |
| `steps` | 番号つきの段（左に見出し・説明・式、右にプロット） | `items[{n, head, desc, tex[], tex_note, plot}]`（`n` が無い段は「入」の印） |
| `flow` | 段へ流れる 1 行 | `text` |
| `key` | 印の説明 | `items[{mark, tone, text}]` |
| `source` | 出典の帯 | `text` |
| `conclusion` | 結論の 1 行 | `text` |

- `tone` は役目の色：`main`（橙・主）、`aux`（青・補助）、`alert`（赤・注意）、`ink`（墨）、`mute`（灰）。dataplots と同じ色。
- 名札の `at` は `scene.anchors.json` の点の名前（illust.mjs が書く）か、絵の中の割合 `[横, 縦]`。`pos` は名札の箱の左上を絵の中の % で置く。引き出し線は雛形が引く。
- 名札の置き場所：`pos` の所が、ほかの名札の指す物（`anchors.json` の `boxes`、illust.mjs が書く部品の外形）・ほかの名札の点・ほかの名札に重なるときは、雛形が近くの空いた所へずらす（重ならなければ動かさない）。外形が絵の 3 割を超える物（人など）は囲みが粗いのでよけない。ずらしても重なるときは止まる（スライドの部品では注意）。`boxes` の無い古い `anchors.json` では、点と名札どうしだけをよける。
- 名札は 3 つまで（[policy-paper-intro.md](../../references/policy-paper-intro.md) §3）。

## 4. 段のプロット（stackplot.py）

```bash
uv run --with matplotlib --with numpy python stackplot.py stack.json parts/
```

`stack.json` の `rows[]` 1 つが 1 段。`p_wide_<id>.png`（836 幅）と `p_narrow_<id>.png`（556 幅）を出す。字は 22 px、色と書体は [../dataplots/](../dataplots/README.md) の `setup()` と同じ。日本語の書体が無ければ止まる。

| 項目 | 中身 |
|---|---|
| `x` | 配列か `{start, step, n}` |
| `xlim`・`xticks`・`xlabel` | 横軸（最後の段にだけ目盛りの字） |
| `vlines` | 全段に通す縦の破線（見つけた時刻など） |
| `rows[].y`・`role` | 線と役目（`main`・`aux`・`est`・`mute`） |
| `rows[].ghost`・`fill`・`line2` | 薄い前の線、塗り、2 本目の線 |
| `rows[].marks` | 印 `[{x, y, kind, role}]`（kind は `o` か `x`） |
| `rows[].bracket` | 幅の括弧 `{x0, x1, y, text}` |
| `rows[].height` | 段の高さ `{wide, narrow}` |

## 5. 例：k1（Pan–Tompkins）

[examples/k1/](examples/k1/) は見本 `k1_core.jpg` を作り直す一式。

```bash
bash examples/k1/build.sh 作業のフォルダ
```

1. `gen_data.py`：parts/k1-pan-tompkins の計算で模擬心電図を作り、数を確かめて `stack.json`・`numbers.json` を書く（70 拍、Pan–Tompkins 70／見逃し 0／誤検出 0、しきい値 69／1／22。違えば止まる）。
2. `stackplot.py`：5 段のプロット。
3. `scene.json` → scene3d → illust.mjs：長椅子（`bench_seat`）に座った人・電極 3 つ・台（`stand`）の上のモニター（青い画面に段「入」の波形）・電極からモニターへの線 3 本（`lead_wire`）の絵と点。
4. `corefig.mjs`：`k1.corefig.json` で組んで撮る。

`scene.json` の配置は、12-17 の撮影（机と大きなモニターで人が隠れた）を受けて見本の形（座面・台の上のモニター）に組み直した。組み直した版は 12-17 に利用者の PC で撮り、検査は終了 0（重なり・はみ出し・22 px 未満なし）、数は見本と一致した。12-18（段階 7 の 7-4）に、箱で組んでいた座面・背もたれ・台を本物の部品（`bench_seat`・`stand`）に替え、電極からモニターへの線 3 本（`lead_wire`）と青い画面を足して、`schematic` の印を外した。この版はまだ PC で撮っていない。見本との残りの違いは、人が見本より大きいこと、モニターの台が高いこと。画面の波形（`trace`）はモニターの位置の座標を持つので、モニターを動かすときは波形の座標も作り直す。

## 6. スライドに置く（部品に分けて）

スライドでは撮った PNG を 1 枚で置かない（核の図の枚では止まる）。同じ JSON を `kit/slides/corefig2deck.py` が箱・線・文字に組み直す。
絵のまま残るのは 3D の場面（`kind=3d`）と、定義の無い段のプロット（`kind=plot`）だけ。プロットの PNG の隣に `名前.chart.json` か kit/dataplots の `名前.json` を置くと、編集できるグラフ（chart）になる。名札・結果カード・段の見出し・式・凡例は 1 つずつ動かせ、名札と場面の点は結ぶ線でつながる（名札を動かすと線も付いてくる）。

```markdown
## Pan–Tompkins は、雑音の中から鼓動の山だけを数える
<!-- core -->
<!-- corefig: k1.corefig.json | hero | assets=. -->

---
## 4 段の計算で、どの段でも同じ時刻に山が立つ（入力〜2 段目）
<!-- corefig: k1.corefig.json | steps | rows=1-3 | assets=. -->

---
## 4 段の計算で、どの段でも同じ時刻に山が立つ（3〜4 段目）
<!-- corefig: k1.corefig.json | steps | rows=4-5 | assets=. -->
```

- 1 枚に 1 つの塊：`hero`（場面＋右の結果など）・`steps`（段。前の `flow` と後ろの `key` も付く）・`panels`・`stats`・`result`・`formula`・`conclusion`。
- `hero` の右（`side`）が入りきらないときは「注意」を出し、下の塊から外して中身をノートに入れる（重ねて描かない）。
- `rows=1-3` は段の行（1 から数える。入力の行も 1 行）。入りきらないと分け方を書いた「注意」が出る。分けた枚どうしでグラフの幅をそろえるので、時間の軸がそろう。
- `## ` が無ければ corefig の title を見出しにする（長いので、結論の 1 文を自分で書く方がよい）。`<!-- source: -->` が無ければ corefig の source を出典の帯にし、2 行に入らない分はノートへ入れる。
- 式は KaTeX で組まず、上付き・下付きの字にする（`y_{n-1}` → `yₙ₋₁`、`\tfrac{1}{8T}` → `1/(8T)`）。直せない命令が残ると「注意」が出る。
- 光のにじみ（glows）は部品にしない。色は corefig と同じ役目の色（橙・青・赤）なので、プロットの線と名札の色がそろう。
- 単独で中身を見る：`python3 kit/slides/corefig2deck.py k1.corefig.json hero --assets .`（部品の JSON を表示）。

## 7. 作ったあと

- 見本と並べる：[../../steps/5-check.md](../../steps/5-check.md) の `check/core_compare.html`。
- 違いを 3 つ書き出し、直すか理由を書く（[../../steps/6-report.md](../../steps/6-report.md) 8）。

## 7. 拡大図（塊 zoom）

3D の場面には、変化そのものを描いた拡大図を添える（[../../references/figure-craft.md](../../references/figure-craft.md) §1）。例は [examples/zoom/](examples/zoom/zoom.corefig.json)（皮膚の断面の SVG 2 枚と、波長ごとの戻る光のプロット。プロットは `make_plot.py` で作る）。

```json
{"type": "hero", "scene": {"image": "scene.png", "anchors": "scene.anchors.json"},
 "side": [{"type": "zoom", "from": "probe.tip", "head": "皮膚の中を拡大（差は誇張）",
           "items": [{"head": "糖が少ないとき", "svg": "skin_low.svg", "lines": ["戻る光：ほぼそのまま"]},
                     {"head": "糖が多いとき", "svg": "skin_high.svg", "lines": ["戻る光：わずかに減る"]}],
           "plot": "spectrum.png", "plot_head": "戻る光の強さ（波長ごと）"}]}
```

- 2 つの状態は同じ形・同じ大きさの絵にし、変わる所だけを変える。
- `svg` の絵は、スライドでは箱・線・文字の部品に分かれ（組み立ての 2s）、編集画面で 1 つずつ動かせる。`image` は 1 枚の挿絵のまま。
- `--strict`（新しい資料。聞き取りシートの `plan.rules` が 2026-12-20 以降）を付けると、3D の場面に zoom が無いと止まる。付けないときは注意だけ。
