# nn-arch：定義（JSON）の書き方と 3D の拡張

**このファイルを読むとき**：定義（JSON）を書く・直すとき。層の種類・線・入力と出力の中身（`data`）・挿絵用の 3D の拡張・込み入ったモデルの読みやすさ・プリセットを調べるとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[attention-arcs.md](attention-arcs.md)／[example-rppg.md](example-rppg.md)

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

プリセット：`presets/` に simple_cnn・resnet_block・unet・transformer・transformer_ed（エンコーダ・デコーダ）・diffusion_unet（DDPM のノイズ除去 U-Net、時刻の条件、サンプリングの帯）・dit（DiT、adaLN-Zero の条件、パッチ）・ppg_bp（PPG → 血圧の波形、1 次元）・rppg_stmap と rppg_stmap_1ch（[example-rppg.md](example-rppg.md) の作例の実際のネットワークと入出力。RGB 版と緑だけの版）。
