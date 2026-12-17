# 挿絵の共通の型（illust）

どの絵を使うかは、そのページで言いたいことで決める（`references/writing.md` §5）：概要なら模式図（`glyphs.js`）、内部構造なら nn-arch、測った値ならグラフ、物理的な配置なら下の挿絵。

スライドの箱や資料の段に添える「絵」を、スキル群の技術で作るための決まり。見る人は絵で考える人だと思って、文字の代わりに絵で語る（`references/writing.md` §5）。

```
 各スキルのページ ──(window.__illust / __anchors)──▶ kit/illust.mjs ──▶ 名前.png（背景なし・名札なし）
                                                                    ├─ 名前.anchors.json（部位・部品の点と、scene3d の部品の外形 boxes。絵に対する 0〜1）
                                                                    └─ 名前.credits.txt（出典。貼る所に必ず出す）
 nn-arch ──(export.mjs … illust)──▶ 名前.svg（文字なし・背景なし）
                         ▼
 kit/slides（image・fig・link）／handbook（画像の図）に貼る。点は「結ぶ線」の端に使える
```

**先に部品庫を見る**：挿絵を作る前に `../parts/INDEX.md`（ka が good を付けた部品。とくに「入口の絵・挿絵」と「回せる 3D のページ」）と `../parts/AVOID.md` を見て、似た部品があればそれをベースにする（[parts-library.md §3.8](../references/parts-library.md)）。

## 型の決まり

- **背景なし**（透ける PNG か SVG）。資料の色とライト／ダークの両方になじむ。bio-micro の 3D は白地（図版用の見た目）で出す。
- **名札・寸法・格子・軸を入れない**。何の絵かは、置いた先の配置と一言で伝える。
- **色はスキル群の色**：強調する物だけ色（`emph`）、ほかは各スキルの既定の色。
- **点（anchors）**：結ぶ線や注目の印に使う位置。名前は各スキルの部位・部品の名前（下の表）。
- **出典**：人体（BodyParts3D）や取り込んだモデル（SimReady）を使った絵は、`credits.txt` の文を貼った所に出す。kit/slides は自動で下の帯に出す。

## スキルごとの作り方

| 絵 | 作るスキル | 作り方 | 点の名前 |
|---|---|---|---|
| 人体とセンサー（電極・指先のクリップ・カメラ） | anatomy-bio の人体を scene3d に置く | 定義（`person`＋`electrode` など。`at:"body.elRA"` で体の点に置く）→ `scene3d/build_page.py` → `illust.mjs --set '{"view":"front"}'` | `body.heart`・`aorta`・`carotid`・`brachial`・`radial`・`elRA`・`elLA`・`elLL`・`ear`・`finger`・`tipR`・`tipL`・`eye`・`head`・`chest`・`hip`、部品の `id` |
| 車室・機器・カメラの配置 | scene3d | 定義 → `build_page.py` → `illust.mjs`（視野の錐体を残すなら `hide` から `fov` を外す） | 部品の `id`、`人.eye` |
| 皮膚と光（rPPG・PPG） | bio-micro | `build_page.py --modes face` → `illust.mjs --set '{"mode":"face"}'` | `cam`・`light`・`pap`・`ret`・`fat`・`epi`（指先は `led`・`pd`・`art`・`bone`） |
| 脳の部位・視覚の経路・病変の広がり | brain-bio | `build_page.py 場面.json --out site` → `illust.mjs site/index.html --set '{"style":"glass","focus":[…],"view":{…}}' --anchors 部位名` | `style`・`focus`・`stage`・`view`・`hide`・`show`・`hemi`・`cut`（`brain-bio/SKILL.md` の「挿絵」） |
| AI モデル・手法の概要（決定木・回帰・SVM・k-means・MLP・ランダムフォレスト・注意機構・拡散・PCA・CNN・RNN・Transformer・オートエンコーダー・U-Net） | kit/glyphs.js | スライドの図 `fig:mlp` など（`{"labels":"none"}` で名札なし）。資料では figs.js で `GLYPHS.draw("mlp").svg` | `mlp.in`・`mlp.out` など |
| AI モデルの内部構造（層・形・数） | nn-arch | `node scripts/export.mjs 定義.json illust 名前`（SVG） | なし |
| 脈波・心電図の各部（名前が内容になる図） | kit/glyphs.js | `fig:ppg_parts`・`fig:ecg_parts` | `ppg_parts.begin`・`peak`・`notch`・`dpeak`・`end`、`ecg_parts.r` |
| 生体信号の波形 | kit/biosig.js | スライドの図 `ecg`・`ppg`・`rppg`・`pat`（kit/slides/figs_biosig.js） | `pat.ecg`・`pat.ppg`・`pat.r1`・`pat.foot1`、`ecg.r1`、`ppg.foot1` など |
| 構造・流れ | diagram-design | そのスキルの書き出し（SVG） | なし |

## illust.mjs

```bash
node kit/illust.mjs site/index.html --out illust/body --set '{"view":"front"}' --anchors e1,clip,body.heart --size 2000x2600 --crop 0,0,1,0.62
```

- `--set`：ページの口に渡す値。scene3d は `view`（3d・top・side・front）・`az`・`el`・`hide`（消す部品の種類）・`center`（寄る点）・`zoom`・`dir`（平行投影の向き `[x,y,z]`）。bio-micro は `mode`。
- `--scale N`・`--width PX`：高解像度で撮る（`--width 2400` で、余白を詰めたあとの幅が 2400px 以上になる倍率を自動で決める）。WebGL のバッファの上限や総画素の上限（`--max-mp`）を超えるときは、倍率を下げて警告する。scene3d の `quality:"hq"` と組み合わせる。
- `--anchors-uv`：名札のある部品（定義の `label_ja`）の点を `@u,v`（絵の左上 0,0、右下 1,1）で `名前.uv.md` に書く。
- `--crop`：余白を詰めた絵の一部（0〜1）を切り出す。上半身だけ、など。
- 解像度は `--size` で上げる（舞台はページの幅に合わせて大きくなる）。スライドで 1 枚の半分を使う絵は、幅 500px 以上を目安にする。
- 新しいスキルのページに口を作るときは、`window.__illust(opts)`（名札などを消して描き、`{shoot:"撮る canvas の選択子"}` を返す）と `window.__anchors(names)`（canvas の左上からの CSS px）を置く。

## 入口の絵を 3D で作るとき

3D にするのは、題材が 3D で分かりやすくなるときだけ（[../parts/AVOID.md](../parts/AVOID.md) 1。論文の図を出典つきで引用してもよい）。3D にすると決めた入口の絵は、**手描きの SVG にせず、3D のスキルで作る**。手で書いた絵は、形・影・縮尺がそろわず、直すたびに描き直しになる。3D なら、定義（JSON）を直して同じ見た目で撮り直せる。

### スキルの選び方

| 描くもの | 使うスキル |
|---|---|
| 人体（姿勢・センサーの位置・血管） | anatomy-bio（scene3d に `person` として置く。姿勢の上書きは `pose_overrides`） |
| 機器・部屋・車の配置 | scene3d |
| AI モデルの構造 | nn-arch |
| 皮膚と光（PPG・rPPG・SpO2） | bio-micro |
| 脳（部位・働き・病変の広がり） | brain-bio |
| そのほかの現象・装置（実験器具・計測器・天気・顕微鏡・衛星など） | scene3d の小道具（`scene3d/README.md`「場面の部品」の 42 種。無い物は下の確認） |

### 足りない部品は確認する

**足りない部品は、自作で黙って埋めず確認する**（ka さんの決定）。3D の場面の計画（置く物の一覧を作る段）と組み立ての途中で、SimReady・カタログ・小道具に無い、または取り込めない（許可が合わない・ネットが閉じている）物が見つかったら、その場で利用者に確認する。確認は選択肢つきで、物ごとに「何が不足か」「候補（SimReady の別の物・組み込み小道具で代用・自作で設計して足す・その物を絵から外す）」「推奨」を示す。自作で足したときは、そのことと見た目の違いを、完成の報告と絵の出典の帯に書く。`scene3d/build_page.py` と `simready/simready.py plan` は、置けない物を「名前・理由」の一覧で出す。

### 見本：論文解説の入口の絵 13 枚（2026-12-02）

`/mnt/project-files/famous-papers/<分野>/s1_3d/`（スキルの kit からの相対ではなく、この作業の置き場）に、13 枚の作り方が残っている。代表の絵は `/mnt/project-files/famous-papers/<分野>/img/k番号_s1.png`（背景なし）。

| 絵 | 分野 | 作り方 | kit に取り込んだ物 |
|---|---|---|---|
| k1 ベッドサイドの心電図モニター・k2 腕時計型の機器・k3 2 つの測定器 | bio | `defs/k*.json`（anatomy-bio の人体＋小道具）→ `build_page.py` → `illust.mjs`。k2 は腕の姿勢を `defs/k2.poses.json` で上書き | `wristwatch`、`pose_overrides`、`dir`、`examples/person_watch.json` |
| k4 イカの軸索・k5 砂糖の偏光 | life | 場面ごとの three.js（`scenes/k4.js`・`k5.js`、`lib/common.js`）。cm で組む | 試験管立て・フラスコ・偏光計・水槽・オシロスコープなどの部品 |
| k6・k7 AI のモデル | ai | 手描きの SVG（この決定の前の作り。今後は nn-arch で作る） | なし |
| k8 GPS で走る車・k9 部屋を回る掃除ロボット | robot | `k8/def.json`・`k9/def.json`（`make_def.py` が書く）＋ `props_extra.js` ＋ `build_hq.py`（影・環境光・色調） | `road`・`car`・`satellite`・`room`・家具・`robot_vac` など、`quality:"hq"`、`examples/car_satellite.json`・`room_robot.json` |
| k10 マイクと波・k11 地震計 | signal | 場面ごとの three.js（`scenes/k10.js`・`k11.js`） | `mic_stand`・`recorder`・`seismograph`・`drum_recorder`・`spectrum_monitor` |
| k12 顕微鏡で見る粒・k13 天気 | physics | `k12/def.json`（小道具）、`scenes/k13.js`（地形・雲・嵐・天気図） | `microscope`・`glass_slide`・`brownian_track`・`loupe`・`lab_bench`、`terrain`・`sky_cloud`・`storm`・`weather_map`・`butterfly` |

撮り方の例：`node kit/illust.mjs site/index.html --out k9 --set '{"az":-32,"el":30}' --width 2400 --anchors-uv`。`--anchors-uv` が出す `k9.uv.md`（`- 名札 | @u,v`）が、スライドの名札の点になる。

## 入口の図（全体 → 部位 → 中身）

[entry-and-realdata.md §3.7](../references/entry-and-realdata.md) の入口の図を撮る手順。v5 の試作（座位・こめかみのセンサー・顔のカメラ・上腕のカフ）で確かめた形。

```
 ① 全体  scene3d の定義（person＋机・いす・機器）──▶ illust.mjs view 3d（az・el で斜めから）
 ② 部位  同じ定義の別版（血管を見せる人）     ──▶ illust.mjs view side＋center＋zoom（寄る）
 ③ 中身  bio-micro（--modes wrist または face）──▶ illust.mjs mode（皮膚の断面と光の通り道）
```

| カット | 定義の要点 | 撮る値（`--set`） |
|---|---|---|
| ① 全体 | `person`（`pose` は場面に合わせる。座位は `desk`）・`desk`・`chair`・機器。センサーは `at:"p.eye"` などの体の点に置き、`offset`（mm）でずらす（こめかみ＝目から横・上・後ろへ数 cm） | `{"view":"3d","az":-35,"el":12}` |
| ② 部位 | ① の定義を写し、見せる部位の側から撮る。肌を透かす・血管を赤にするのは anatomy-bio の設定 | `{"view":"side","center":"p.eye","zoom":3}`（`center`・`zoom` は正面・側面・上面の平行投影のときだけ効く） |
| ③ 中身 | bio-micro の `build_page.py --modes wrist`（反射型の PPG。こめかみや手首は同じ仕組み）または `face`（rPPG） | `{"mode":"wrist"}` |

- 入口の図は名札を絵の上に置く（slide-patterns 決まり 3 の書き方 A）。`--anchors` で出した点（0〜1）をスライドの `- 名札 | @x,y` に写す（名札は 20 字まで。3 枚続くと 3 枚目は自動で「図だけ＋1 行」になり、1 行には画像の説明の文が入る）。点が無い所は絵を見て決め、出典の帯に「位置は見本の値」と書く。
- スライドでは型 `scene`（slide-patterns）に置く。n の確認はしない代わりに、帯に出どころ（どのスキルの何の模型か）を書く。
- ネットが閉じた環境では、scene3d のページが読む three.js を CDN から取れない。`npm pack three@0.160.0` でローカルに置き、ページの import の先を書き換えてから撮る。illust.mjs は `.js`・`.mjs`・`.json` を正しい種類で返す（直し済み）。
- bio-micro の `build_page.py` は平らなフォルダと `../cg/scene.json` を前提にする。別の場所で組むときは、出力を 1 つのフォルダにまとめ、`assets/scene.json` を `cg/` に写す（bio-micro 側で直す課題）。

## 分かっている限界

- anatomy-bio の指先の点（`tipR`・`tipL`・`finger`）は、姿勢によって指先から数 cm ずれる。クリップは `offset`（mm）で合わせる。
- 3D の場面の絵は撮った時点の静止画。回して見せたいときは、スライドに embed で 3D のページを載せる。
