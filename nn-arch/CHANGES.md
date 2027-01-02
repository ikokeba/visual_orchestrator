# nn-arch の 3D の拡張（2026-12-02、ka の決定「全部取り込む」）

## 2027.01.02（12 月 5 日〜1 月 2 日のまとめ）

- 部品の写しを kit にそろえた。SKILL.md を references/ に分割。
- 日付ごとの細かい記録は visual-orchestrator の CHANGELOG とリポジトリの CHANGES.md。

## 2026.12.04（説明文の整備。動作は変えない）

- `README.md`（1 画面の説明）を新設。VERSION を 2026.12.04 に。SKILL.md・scripts は変えていない。


元：synced の nn-arch（VERSION 2026.11.23-2）の写し。この版は 2026.12.02-1。SKILL.md は変えていない（追記の文は SKILL_ADDITIONS.md）。node_modules・大きな素材は入れていない。

## 変えたファイル

| ファイル | 中身 |
|---|---|
| templates/page.tpl.html | `style`（影・光・質感）、層の `color`、`stack`（板の重ね）、`arcs`（弧）、`tokens` のブロック列（blockRow）、パネルの `scale`・`marks`、挿絵モード（`?illust`・CFG.illust：背景透明・名札なし・preserveDrawingBuffer・解像度 3 倍まで）、`__nn.snapshot(幅, 余白, 時刻)`・`__nn.ranks()` |
| scripts/nnarch.mjs | normalize が `arcs`・`style` を通す。layout が `stack.thickness` から層の奥行きを決める |
| scripts/nndata.mjs | `tokens` の `words` を SVG 用の `tokens` に読み替える（resolve） |
| scripts/build_page.py | `--illust`（挿絵モードのページ） |
| scripts/illust3d.js（新規） | 3D のページから背景透明の PNG を直接撮る（playwright、three はローカル：THREE_DIR） |
| scripts/export.mjs | `illust3d` を追加。`illust` は cairosvg が無いと、SVG を書いて案内を出して終わる（以前は例外で落ちた） |
| examples/illust3d/（新規） | k6_lenet5.json・k7_transformer.json（新しい書き方だけで k6・k7 の絵になる）、README.txt |
| VERSION | 2026.12.02-1 |
| SKILL_ADDITIONS.md（新規） | SKILL.md へ足す文 |

使い方は SKILL_ADDITIONS.md。きまりごと：新しい項目は 3D だけで、SVG の書き出しは無視する（箱のまま）。どれも書かなければ見た目は変わらない。

## 確かめた結果（/tmp/nn-3d、three@0.160.0 をローカル、playwright は `--use-gl=swiftshader`）

- 見本の見た目：presets の 6 つ（simple_cnn・unet・transformer_ed〔映像用〕・dit・diffusion_unet〔図版用〕・rppg_stmap）を元のスキルと変更後で同じ手順で撮って画素を比べた。5 つは完全に一致（差 0）。映像用だけ 0.1% の差で、これは漂う微粒子が乱数のため（元のスキルを 2 回撮っても 0.08% 違う）。
- k6・k7：後処理（post_*.js、mkillust.py、finish.py）なしで、examples/illust3d の定義だけから `illust3d.js` で撮った。これまでの出力（/tmp/ai-3d/out_k6_s1.png、out_k7_s1.png）と比べると、k6 は縁の 1px のずれ（行数 1237 と 1236）を除いて同じ、k7 は平均差 2.2/765（縁のにじみ程度）。3 つの見た目（画面・映像・図版）でも落ちない。
- 違う点：既定の撮る場面を「最後の層が光っている時刻」から「どの層も光っていない時刻」にした（挿絵に光を残さないため）。以前の時刻に戻すなら `--at`（k6 は 4700、k7 は 1100）。
- 撮った高さの元の解像度：既定の viewport 2400×1500、dpr 2 で、図の幅は k6 で約 1800px、k7 で約 2040px。2400px 幅は少し引き伸ばす。もっと細かくするなら `--dpr 3`。

## 未対応・注意

- 新しい項目は SVG（paper・patent・plate）に出ない。論文・特許の図に弧や板の重ねが要るなら、SVG 側の対応が別に要る。
- 語のブロック列は光のアニメーションで現れない（常に見える）。弧は静止。
- 群（`groups`）の弧は、群が開いている（個々の層が見えている）ときだけ上面の中央に付く。畳んだ群は 1 つの層なので、その id を使う。
- k6 の画素データは make_defs.py（famous-papers/ai/s1_3d）が書く。DIGIT を変えたら、そのあとに style・scale・marks を足す（examples の k6 は足した後の版）。

# 注意の重みの弧（2026-12-03、ka の了承「正式に足して」）。VERSION 2026.12.03-1

上の 3D の拡張（2026.12.02-1）を重ねたうえで、k7 の入口の絵で自作した「語の列の上に注意の重みの弧」（famous-papers/ai/s1_attn/make_k7_entry.mjs）を部品にした。SKILL.md には 3D の拡張の文（もとの SKILL_ADDITIONS.md）も取り込んだので、SKILL_ADDITIONS.md は同梱しない。

| ファイル | 中身 |
|---|---|
| scripts/attnarcs.mjs（新規） | `attentionSVG(def, {theme})`：定義の最上位 `"kind":"attention_arcs"`（tokens・query・weights・title_ja・note・mix・conclusion_ja・layout〔wide／narrow〕・rows・color・decimals・numbers・options）。theme は plate・paper・patent・illust（文字・背景なし）。`checkWeights`（数の不一致は止める、合計が 1 でなければ割って注意を出す、行列なら query の行）。`svgToPng`（playwright、無ければ cairosvg。illust は透明） |
| scripts/export.mjs | 定義が attention_arcs なら attnarcs.mjs で SVG・PNG を書く（4 つ目の引数は PNG の倍率、既定 2） |
| examples/attention_arcs.json・attention_arcs_narrow.json（新規） | k7 と同じ例文（ネコが魚を食べた。それは満腹だった）と同じ例の重み |
| examples/attention_arcs.png・attention_arcs_illust.png（新規） | 上の見本から書いた絵（横長の plate、挿絵） |
| SKILL.md | 「注意の重みの弧」の節、3D の拡張の節、しくみに attnarcs.mjs。「まだないもの」から「注意の重みの表示」を外した（行列の升目の図と複数の頭はまだ） |
| VERSION | 2026.12.03-1 |

確かめた結果：見本の plate（倍率 1）を famous-papers/ai/s1_attn/out/k7_s1.png の上の 730px（注意の部分。下の構成図は k7 だけのもの）と画素で比べ、差 0。縦長の見本も k7_s1n.png の上の 1050px と差 0。paper・patent・illust、語が 3 つや 6 つの定義、合計が 1 でない重み、数の合わない重み（止まる）も試した。
