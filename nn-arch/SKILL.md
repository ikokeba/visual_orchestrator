---
name: nn-arch
description: AI モデル（CNN・ResNet・U-Net・Transformer・拡散モデル・DiT など）の構造を、層を直方体で並べた図（PlotNeuralNet 風）にするスキル。1 つの JSON 定義から、入力と出力の中身（画像・波形・2 次元配列・語の列）を添えた回せる 3D のページ（画面用・NHK 風の映像用、データが層を順に流れる光のアニメーション、まとまりの折りたたみ）、論文用・特許用・図版用の SVG・PDF・PNG、動画を作る。ニューラルネットの構造図、モデルのアーキテクチャ図、推論の流れの図を頼まれたときに使う。 資料・スライドの一部として使うときは、まず visual-orchestrator から始める（聞き取りと配置はそちら。この図だけの依頼なら、このスキルを直接使う）。
---

# nn-arch

AI モデルの層を直方体で並べた構造図を作る。見た目の決まりは anatomy-bio・bio-micro と同じ組（画面用・図版用・映像用、論文と特許の型）にそろえてある。文章は書いたら必ず yomiyasu で推敲する。

**挿絵**（スライドや資料の箱に添える絵。文字と背景なし）は `node scripts/export.mjs 定義.json illust 名前` で SVG と PNG を書く（visual-orchestrator の `kit/illust.md`）。

**注意の重みの弧**（語の列の上に、ある語が各語を見る重みを弧で描く）は、定義の最上位を `"kind":"attention_arcs"` にして同じ `export.mjs` で書く（[references/attention-arcs.md](references/attention-arcs.md)）。

## 成果物には依頼のモデルだけを入れる

`presets/` の雛形（CNN・U-Net・Transformer・拡散・DiT・rPPG など）は、このスキルの試すときと見本のためのもの。**成果物のページに雛形を入れない。**

- 作る前に、描くモデルの資料（論文の図・コード・設定）と、入出力の中身を何にするかを利用者に確かめる。近い雛形を下敷きにしてよいが、出来上がった定義は別のファイル（例 `mymodel.json`）に保存する。
- 成果物：`python3 scripts/build_page.py --def mymodel.json --out 出力先`。渡した定義だけが入り、雛形の選択と「定義を貼る」の欄は出ない。定義が 1 つならモデルの選択も出さない。題と説明は定義の `title_ja`・`desc_ja`（無ければ `--title`・`--hint`）。
- 見本帳（このスキルを試すとき）：`python3 scripts/build_page.py --samples`。成果物には使わない。
- 公開や埋め込みの前に、ページのモデルの選択（あれば）を開いて、依頼に無いモデルが無いことを確かめる。

## 画面に収まる配置

図（stage）の高さは `scripts/fit.js` が決める：幅 × 9/16 と、画面の高さ − 図の上端の小さいほう。16:9 の画面で、見出し・操作・図・右の欄が 1 画面に収まり、右の欄ははみ出す分を欄の中でスクロールさせる。iframe に埋め込まれたとき（motion-visual-handbook）は、親が送る画面の高さで決める。ページの幅は 1600px まで広がる。

## 定義と細部（別ファイル）

定義を書く前に、該当するファイルを開く。

- 定義（JSON）の書き方（`props`・`type`・`shape`・線・`level`・`in`）、入力と出力の中身（`data`）、挿絵・論文の入口の絵のための 3D の拡張（`stack`・`arcs`・語のブロック列・`marks`・`style`）、挿絵を 3D のページから直接撮る（`illust3d.js`）、込み入ったモデルの読みやすさ、プリセットの一覧：[references/definition.md](references/definition.md)
- 注意の重みの弧（`kind:"attention_arcs"`）の定義と書き出し：[references/attention-arcs.md](references/attention-arcs.md)
- 作例：顔の rPPG の推論（`examples/rppg/`）：[references/example-rppg.md](references/example-rppg.md)

細部のファイルにある決まり（作るとき必ず守る）：

- 例の値には caption に「例」と書く。注意の重みの弧も、学習したモデルの値でなければ、説明に「例の値」と書く。
- 特許の型では、画像は白黒の 2 値、2 次元配列は行ごとの線（滝の図）に置き換える。
- `props` に置くのは、依頼に出てくる機器だけ。人（person）と取り込んだ 3D モデル（asset）は置けない（人や実物の形を見せる図は scene3d で作る）。
- 作例の評価の値は合成データでのもの。実際の映像（肌の色、動き、圧縮）ではもっと難しいことを説明文に書く。

## しくみ

- `scripts/nnarch.mjs`：中核。`normalize` → `layout`（入力からの最長の距離で段を決め、左から右へ並べる）→ `renderSVG`（平行投影、見える面だけを奥から描く。層は `<g class="nnl" data-l>` で包むので、ページで光らせたりクリックしたりできる）。`params`、`collapse`、`groupsOf`、`defaultCollapsed`、`ioPanels`。
- `scripts/nndata.mjs`：入力と出力の中身の生成と描画。
- `scripts/attnarcs.mjs`：注意の重みの弧の図（`attentionSVG(def, {theme})`、`checkWeights`、`svgToPng`）。
- `templates/page.tpl.html`：three.js の 3D。回す・動かす・拡大、＋ − 戻す。ポインターを重ねた層の形・パラメータ数・中身を右の欄に出す。順伝播のアニメーション（段ごとに 0.6 秒、光の粒が線を進み、着いた層が光り、最後に出力のパネルが現れる）。映像用は暗い背景・光のにじみ・漂う微粒子（入出力の画像は光のにじみで見えなくならないよう暗めに貼る）。図版用は同じ定義の SVG。定義を貼って描き直せる。フック `window.__nn`（preset・look・groups・labels・t・pause）。
- `scripts/build_page.py`：テンプレートに中核・定義・文章を入れて 1 枚のページを作る → Artifact で公開。成果物は `--def`（渡した定義だけ）、見本帳は `--samples`（上の「成果物には依頼のモデルだけを入れる」）。
- `scripts/export.mjs <定義> <paper|patent|plate|cinema|illust|illust3d> <名前> [az el]`：SVG を書き、PDF と PNG は cairosvg で作る。paper は IEEE 両段 7.16 in・英語の名札、patent は A4 縦・黒の線画・符号（層は 10, 12, …、入出力のパネルは 2〜、過程の帯は 6）・【図1】・符号の説明.txt。
- 動画は `scripts/record_page.js`（`'__nn.t($T)'` か `'__rp.t($T)'`。`#stage` が無いページは `#card` を撮る）、静止画は `scripts/still.js`。

## 確かめ方

PC・スマホ（390 px）・ダークで撮る。SVG は PNG を開いて、名札が重ならないこと、点線が箱を横切らないこと、パネルの説明が切れないことを見る。層が多いモデルは、畳んだ形と開いた形の両方を撮る。

## まだないもの

PyTorch や Keras のモデルからの自動の取り出し、ドラッグでの位置の編集、入れ子のまとまり。注意の重みは 1 つの見る側の語の弧だけ（全部の語の注意の行列を升目の色で見せる図、複数の頭〔ヘッド〕を並べる図はまだない）。
