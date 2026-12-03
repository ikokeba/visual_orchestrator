---
name: nn-arch
description: AI モデル（CNN・ResNet・U-Net・Transformer・拡散モデル・DiT など）の構造を、層を直方体で並べた図（PlotNeuralNet 風）にするスキル。1 つの JSON 定義から、入力と出力の中身（画像・波形・2 次元配列・語の列）を添えた回せる 3D のページ（画面用・NHK 風の映像用、データが層を順に流れる光のアニメーション、まとまりの折りたたみ）、論文用・特許用・図版用の SVG・PDF・PNG、動画を作る。ニューラルネットの構造図、モデルのアーキテクチャ図、推論の流れの図を頼まれたときに使う。
---

# nn-arch

AI モデルの層を直方体で並べた構造図を作る。見た目の決まりは anatomy-bio・bio-micro と同じ組（画面用・図版用・映像用、論文と特許の型）にそろえてある。文章は書いたら必ず yomiyasu で推敲する。

**挿絵**（スライドや資料の箱に添える絵。文字と背景なし）は `node scripts/export.mjs 定義.json illust 名前` で SVG と PNG を書く（visual-orchestrator の `kit/illust.md`）。

**注意の重みの弧**（語の列の上に、ある語が各語を見る重みを弧で描く）は、定義の最上位を `"kind":"attention_arcs"` にして同じ `export.mjs` で書く（下の「注意の重みの弧」）。

## 成果物には依頼のモデルだけを入れる

`presets/` の雛形（CNN・U-Net・Transformer・拡散・DiT・rPPG など）は、このスキルの試すときと見本のためのもの。**成果物のページに雛形を入れない。**

- 作る前に、描くモデルの資料（論文の図・コード・設定）と、入出力の中身を何にするかを利用者に確かめる。近い雛形を下敷きにしてよいが、出来上がった定義は別のファイル（例 `mymodel.json`）に保存する。
- 成果物：`python3 scripts/build_page.py --def mymodel.json --out 出力先`。渡した定義だけが入り、雛形の選択と「定義を貼る」の欄は出ない。定義が 1 つならモデルの選択も出さない。題と説明は定義の `title_ja`・`desc_ja`（無ければ `--title`・`--hint`）。
- 見本帳（このスキルを試すとき）：`python3 scripts/build_page.py --samples`。成果物には使わない。
- 公開や埋め込みの前に、ページのモデルの選択（あれば）を開いて、依頼に無いモデルが無いことを確かめる。

## 画面に収まる配置

図（stage）の高さは `scripts/fit.js` が決める：幅 × 9/16 と、画面の高さ − 図の上端の小さいほう。16:9 の画面で、見出し・操作・図・右の欄が 1 画面に収まり、右の欄ははみ出す分を欄の中でスクロールさせる。iframe に埋め込まれたとき（motion-visual-handbook）は、親が送る画面の高さで決める。ページの幅は 1600px まで広がる。

## 定義（JSON）

```json
{"name":"DiT","title":"Diffusion Transformer","title_ja":"DiT（拡散トランスフォーマー）",
 "layers":[{"id":"z","type":"Input","shape":[32,32,4],"label_ja":"ノイズを含む潜在 z_t",
            "data":{"kind":"patches","gen":"noisy","args":[32,0.55],"grid":8,"caption_ja":"潜在 z_t をパッチに分ける（例）"}},
           {"id":"te","type":"Embed","shape":[384],"level":-1,"visual_size":{"d":0.7,"h":0.7,"w":2.6},"label_ja":"時刻の埋め込み"}],
 "connections":[{"from":"z","to":"pe"}],
 "skips":[{"from":"pe","to":"a1"}],
 "conds":[{"from":"c","to":"n1","label_ja":"adaLN-Zero"}],
 "loops":[{"from":"eps","to":"z","label_ja":"サンプリングで T 回くり返す"}],
 "groups":[{"id":"blk","ja":"DiT ブロック ×N","members":["n1","at","a1"]}],
 "collapsed":["blk"],
 "process":{"kind":"steps","frames":[{"gen":"noisy","args":[24,1]},{"gen":"noisy","args":[24,0]}],"labels":["t = T","t = 0"]},
 "view":{"az":-28,"el":20},"layout":{"levelGap":12,"gap":3.6}}
```

- `props`：モデルの外に置く小道具（入力の前のカメラ、出力の後ろの PC など）。`[{"kind":"camera","at":"層の id","side":"left|right|above|below","label_ja":"…","size":4,"color":"dark"}]`。`kind` は共通の部品集（`scripts/props3d.js`。一覧は visual-orchestrator の `kit/scene3d` の `--catalog`）。層（その側に入出力のパネルがあれば、その外）に並べ、点線でつなぐ。大きさは層に合わせる。置くのは、依頼に出てくる機器だけ。人（person）と取り込んだ 3D モデル（asset）は、ここには置けない（人や実物の形を見せる図は scene3d で作る）。
- `type`：Input・Conv・Pool・Norm・Act・Up・Linear・Attention・Embed・Softmax・Output・Add・Concat・Custom（Group は畳んだときに自動で作る）。色は種類ごと（dataviz の既定パレットの色相）で、名札も必ず付く。
- `shape`：`[H,W,C]`（箱の高さ・奥行き・厚み）、`[長さ, 次元]`（Transformer の列）、`[N]`（細い板）。大きさは対数で縮める。`visual_size: {h, w, d}` で手で決めてもよい。
- 線：`connections`（書かなければ並んだ順）、`skips`（残差・スキップ。橙の点線）、`conds`（条件づけ。紫の線。既定は上の層から縦に下ろす `route:"down"`、エンコーダの出力から交差注意へも使う）、`loops`（くり返し。灰色の点線で、図では名札の下を通して出力のパネルから入力のパネルへ戻す）。`route` は arc・straight・below・down・up・cross。`label_ja` を書くと線に名札が付く（同じ文は 1 つだけ）。
- `level`：段（U-Net の U の字、条件の層は -1 で上の段）。`rank`・`offset` で位置を手で直せる。`layout` で段の間（levelGap）と列の間（gap）、`view` で既定の向き（az・el）を定義ごとに変えられる。
- `in`：入力のチャンネル数（パラメータ数の計算に使う。書かなければ前の層の形から取る）。`params` を書くと、その値を使う。

### 入力と出力の中身（`data`）

層に `data` を書くと、最初の段の層と Input の層は左に、最後の段の層は右にパネルを出し、層の面（流れに直交する面）にも同じ中身を貼る。中身は `scripts/nndata.mjs` が SVG で描く（ブラウザと Node の両方）。

| kind | 中身 | 書き方 |
|---|---|---|
| image | 画像（画素の格子で描く） | `gen`: face・noisy（拡散の x_t、`args:[画素, t, seed]`）・noise、または `px` と `w`・`h` |
| mask | 2 値のマスク | `gen`: face_mask |
| patches | 画像をパッチに分けたところ（ViT・DiT） | image と同じ＋`grid` |
| wave | 波形 | `values` か `gen`: ppg・abp。`ref` で点線の正解、`unit` |
| heatmap | 2 次元配列（時空間マップ、特徴マップ） | `values`（行の配列）か `channels:[{name, rows}]`。`signed`（発散の色）か `relu`（順序の色） |
| classes | クラスの確率 | `labels_ja`・`values` |
| tokens | 語の列 | `tokens` |
| steps | 過程の帯（拡散のサンプリング） | 定義の `process` に書く。`frames`・`labels` |

色は dataviz の作法：発散は青↔灰↔橙、順序は青の明→暗。特許の型では、画像は白黒の 2 値、2 次元配列は行ごとの線（滝の図）に置き換える。例の値には caption に「例」と書く。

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

- この図は 2 次元の SVG だけ。3D のページの層の弧は、上の `arcs`（層と層の間の管）を使う。
- 論文の構成図と並べる 1 枚（k7 の入口の絵）は、この SVG の断片の横や下に構成図を足して作る（visual-orchestrator の `parts/k7-attention-entry`）。

### 挿絵・論文の入口の絵のための定義（3D の拡張）

次の項目は **3D のページ（three.js）と `illust3d` の挿絵でだけ**出る。SVG（paper・patent・plate・illust）は読み飛ばす（層は今までどおりの箱）。書かなければ今までと同じ見た目。

- `stack`（層に書く）：「×N」を、板を隙間をあけて N 枚重ねる表現。`"stack":{"n":6,"gap":.55,"thickness":.9,"fade":.06}`。`n` は枚数、`gap` は板の隙間、`thickness` は板 1 枚の厚み（書くと層の奥行き = n×厚み＋隙間の分。書かなければ `visual_size` の奥行きを n 枚で割る）、`fade` は奥の板ほど白に寄せる量（既定 .06）。層の `color`（"#2f7fe0" など）で色を決める。光のアニメーションは板ごとに光る。
- `arcs`（定義の最上位）：任意の 2 つの層（または群）の間に弧を張る。自己注意・交差注意・スキップ接続に使う。
  `"arcs":[{"from":"enc#0","to":"enc#5","h":4.2,"r":.2,"color":"#e8710a","arrow":false,"dot":.32},{"from":"enc#5","to":"dec#0","h":7.5,"r":.25,"arrow":true,"dot":.32}]`
  `from`・`to`：層の id、`"id#i"`（stack の i 枚目の板。0 から）、または `groups` の id（群の上面の中央）。`h`：弧の膨らみ（両端から頂点までの高さ）、`r`：管の太さ、`color`：色（既定は橙）、`arrow`：終点の矢じり、`dot`：端に付ける球の半径（`true` で .32）、`anchor`：`"bottom"` で下から張る、`dz`：奥行き方向のずらし、`label_ja`：弧の名札。同じ位置の球は 1 つだけ。
- 語のブロック列（入力・出力の `data`）：`tokens` の挿絵用の版。`"data":{"kind":"tokens","style":"blocks","words":[{"w":"A","n":3},{"w":"B","n":5}],"unit":.58,"h":3.4,"d":1.9,"gap":.5,"link":4.5}`。色つきの直方体を、語ごとに長さ `n`（×`unit`）で並べる。**同じ語（`w`）は同じ色**（定義の中で最初に出た順にパレットから振る。語に `color`、`data.colors:{"A":"#…"}`、`palette:[…]` で変えられる）。最初の段の層の `data` は左、最後の段の層の `data` は右に出て、矢印でつなぐ。`words` は SVG では文字の `tokens` として描く。
- 入力パネルの `marks`（画像の `data` に書く）：窓の枠・点の印。位置と大きさは画像に対する割合（左上が 0,0）。`"marks":[{"kind":"rect","x":.45,"y":.61,"w":.22,"h":.22,"color":"#e8710a","line":.02,"fill":0}]`、点は `{"kind":"dot","x":…,"y":…,"r":.03}`。`x`・`y` は中心。
- 入出力パネルの倍率：`data` の `"scale":1.3`。層に近い辺は動かさずに大きくする。
- 層の下の柔らかい影と見た目の調整（定義の最上位の `style`）：`"style":{"shadow":{"kx":1.8,"add":1.2,"kz":1.3,"strength":1},"light":{"hemi":.8,"key":2.3},"material":{"roughness":.5,"metalness":.05}}`。`shadow` は `true` でも書ける（影の幅 = 層の奥行き×kx＋add、奥行き = 層の幅×kz。層ごとに `"shadow":false` で外せる）。`light` は画面用の光の強さ、`material` は層の質感。映像用（暗い背景）では影を出さない。

#### 挿絵を 3D のページから直接撮る（背景透明・文字なし・高解像度）

cairosvg が無くても撮れる。three.js はネットを使わず、ローカルに置く（`npm pack three@0.160.0 && tar xzf three-0.160.0.tgz` で `./package`）。

```
THREE_DIR=<three の package> NODE_PATH=<playwright の node_modules> \
  node scripts/illust3d.js 定義.json 出力.png [--width 2400] [--viewport 2400x1500] [--dpr 2] [--at ms] [--pre "式"]
node scripts/export.mjs 定義.json illust3d 名前 [幅]      # 同じこと
```

`illust3d.js` は `build_page.py --illust` でページを作り（`?illust` を付けて開いても同じ挿絵モード）、`__nn.snapshot(幅)` で透明な PNG を余白を詰めて書く。名札・ボタン・背景は出ない。既定の場面は、光が出力まで届いて、どの層も光っていないところ（`--at` で変える）。playwright は `--use-gl=swiftshader` で起動する。`export.mjs` の `illust` は cairosvg が無いとき、SVG だけ書いて `illust3d` を案内する。

### 込み入ったモデルの読みやすさ

- まとまりの折りたたみ：`groups` は 1 つの箱（後ろに 2 枚ずらして重ねた形、「N 層をまとめた」）に畳める。`collapse(def, ids)` がつなぎを箱へ付け替え、中だけの線を消し、畳んだ層だけの段を詰める。既定は `collapsed`、無ければ層が 18 を超えるときに全部畳む。ページでは右の欄のボタンか、箱のクリックで開閉する。
- 名札の量：全部・主な層（加算・結合・正規化・活性化の名札を省く）・なし。ページの既定は「主な層」。SVG は `renderSVG(a, {labels})`。
- 重なりの回避：SVG は名札の幅（全角 1、半角 0.56 文字分）で重なりを調べて下へずらす。3D は選んだ層 → 入出力の説明 → 主な層 → 細かい層 → 線の名札の順に置き、重なるものは隠す（拡大すると現れる）。
- 2 段のモデル（エンコーダ・デコーダ）は `view` の az を小さく（-12 前後）して、段の傾きを抑える。

プリセット：`presets/` に simple_cnn・resnet_block・unet・transformer・transformer_ed（エンコーダ・デコーダ）・diffusion_unet（DDPM のノイズ除去 U-Net、時刻の条件、サンプリングの帯）・dit（DiT、adaLN-Zero の条件、パッチ）・ppg_bp（PPG → 血圧の波形、1 次元）・rppg_stmap と rppg_stmap_1ch（下の作例の実際のネットワークと入出力。RGB 版と緑だけの版）。

## 作例：顔の rPPG の推論（`examples/rppg/`）

顔の 7 つの ROI（額・こめかみ・頬・鼻・あご）の RGB の輝度を合成し、ΔI/I（1 秒の移動平均で割って 1 を引く）の時空間マップ 3×7×T にして、5 層の CNN（5.8k パラメータ）で脈波を推論する。推論はページの中で実際に計算する。

- `rppg.mjs`：合成（拍の形、呼吸による揺らぎ、ROI ごとの灌流と遅れ、色ごとの脈動の強さ、頭の動き、照明のゆらぎ、撮像のノイズ）、時空間マップ、推論（conv の前向き計算）、評価（スペクトルの山の脈拍、相関、ROI の緑の平均との比較）。ブラウザと Node の両方。
- `dump.mjs` → `train.py`（PyTorch、CPU で数分。`g` を付けると緑だけの 1ch 版）→ `weights.json`・`weights_1ch.json`（重みと評価）。ページの「RGB（3ch）／緑だけ（1ch）」で切り替える。`make_preset.mjs [g]` が `presets/rppg_stmap.json` を、実際の入力・各層の出力・推論結果つきで書き出す。
- `page.tpl.html` + `copy.md` → `build.py` → `site/`：①顔と ROI → ②ROI ごとの輝度 → ③時空間マップ → ④ネットワーク（面に各層の出力）→ ⑤推論と正解と比較、読み値、解説ツアー、スライダー（脈拍・頭の動き・照明・ノイズ・別の人）。数式とグラフは visual-orchestrator の `kit/mathplot.js`。フック `window.__rp`。
- 評価の値は合成データでのもの。実際の映像（肌の色、動き、圧縮）ではもっと難しいことを説明文に書く。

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
