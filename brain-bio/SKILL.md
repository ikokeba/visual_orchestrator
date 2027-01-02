---
name: brain-bio
description: 脳の部位と働き、脳の病気の進み方（レビー小体型認知症・パーキンソン病・アルツハイマー型認知症の病変の広がりなど）を、142 部位に分かれた回せる 3D の脳で見せるスキル。見た目（リアル・色分け・透かす・ワイヤー・線画）、断面、部位を選ぶと名札と説明、解説ツアー（やさしく／要点と根拠）、病期のタイムライン（部位ごとの濃さ）。スライドや資料に添える挿絵も撮れる。脳の図、脳の部位の解説、神経の病気の広がりの図を頼まれたときに使う。 資料・スライドの一部として使うときは、まず visual-orchestrator から始める（聞き取りと配置はそちら。この図だけの依頼なら、このスキルを直接使う）。
---

# brain-bio

anatomy-bio（人体と血管）の脳版。HuBMAP の 3D Reference Organ for Brain（Allen Human Reference Atlas – 3D 由来、**CC BY 4.0**）を間引いた脳で、部位の場所と働き、病変の広がりを見せる。

- 文章（題・説明・ツアー・症状）は、書いたら必ず yomiyasu で推敲する（visual-orchestrator の決まり）。医学の内容は出典を確かめて書き、`sources` に載せる。
- 書く前に、読み手と深さを聞く（visual-orchestrator の事前ヒアリング）。ページは「やさしく」と「要点と根拠」の 2 つの深さを持てる（`text` に `easy` と `std` を書く）。片方だけなら文字列で書く。
- 病変の濃さ（`load`）は**模式**。測った値でないことを、ページの説明に必ず書く。
- 出典の文（`assets/regions.json` の `credit`）は、ページの下に自動で出る。挿絵を貼る所にも出す（`__credits`）。

## 出せるもの

| 出力 | 中身 | 作り方 |
|---|---|---|
| 解説のページ | 回せる 3D の脳、解説ツアー（場面ごとに注目する部位・名札・向き・見た目・断面・半球） | 場面の JSON（`tour`）→ `build_page.py` → Artifact で公開 |
| 進み方のページ | 時期のつまみと再生、部位ごとの濃さ（色）、時期ごとの説明と出やすい症状 | 場面の JSON（`stages`）→ `build_page.py` |
| 挿絵（背景なし・名札なし） | スライドの箱や資料の段に添える脳の絵と、部位の点 | visual-orchestrator の `kit/illust.mjs`（下の「挿絵」） |
| 静止画 | ページの「表示」→「画像（PNG）を保存」 | 図版の向き・見た目に合わせてから保存 |

見本：`examples/brain-regions.json`（脳の部位と働き、9 場面）、`examples/dlb-progression.json`（レビー小体型認知症の進み方、6 時期）。

```bash
python3 scripts/build_page.py examples/dlb-progression.json --out site      # site/index.html と site/data/brain.glb.txt
python3 scripts/build_page.py 場面.json --out site --standalone              # 1 ファイル（handbook の図に埋めるとき・手元で開くとき）
```

Artifact で公開するときは、`site/index.html` を本体に、`data/brain.glb.txt` を `files` で一緒に出す（Artifact は .glb を配れないので base64）。

## 体と脳を 1 画面で（build_bodybrain.py）

失神・脳の血流の低下など、体の変化と脳の変化を同じ時間で見せる図。大きな 1 枚に、脳と血管が入った人形を置く（anatomy-bio の運転席の人体。肌は X 線のように縁だけ光らせ、頭の中に透かしの脳を入れる）。話に出る部位（心臓・頸動脈・脚の静脈と、脳の役の部位）は、すべてこの 1 枚に名札を付ける。脳の拡大は右上の別枠（スマートフォンでは下）に出す。

血管は光らせ、流れを動かして見せる（NHK の解説番組のような見せ方。ブルームで光をにじませる）。動脈は心臓から外へ脈ごとの光が走り、首から上は脳へ届く血流（`cbf`）に合わせて暗くなる。静脈は心臓へ戻る光が流れ、脚では、たまった血液（`pool`）に合わせて青く明るくなり、流れが遅くなる。脳は頭の骨に付けてあるので、倒れ込むと一緒に動く。下に時間のつまみ（▶ で再生）と、血圧・心拍・脳の血流のグラフ。体は骨を回して、座ったまま倒れ込む（頭が前に落ち、手がハンドルから離れる）。

```bash
python3 scripts/build_bodybrain.py examples/syncope-driving.json --out site     # site/index.html・data/body.glb.txt・data/brain.glb.txt
```

場面（JSON）：`duration`（秒）、`tracks`（`[[秒, 値], …]`。`sbp`・`hr`・`cbf`・`pool`（脚の静脈にたまる血液 0〜1）・`slump`（倒れ込み 0〜1）と、`brainRoles` の役ごとの血流 0〜1）、`phases`（t0・t1・short・title・text）、`chart`、`brainRoles`（光らせる部位の組。`regions`・`label`・`sub`・`color`・`anchor`。`cortex` は透かしの皮質の明るさになる。`mainSide` で人形の図の名札の左右を変えられる。既定は左）、`bodyLabels`（at：`heart`・`carotid`・`aorta`・`leg`・`brain:<役>`）、`vesselKey`（光の色の説明。グラフの凡例の行に並ぶ）、`marks`、`note`。見せ方の調整：`bodyCam`・`bodyTarget`（人形のカメラ）、`bodyShift`（人形を左へ寄せる幅。画面の幅に対する割合、既定 0.13）、`brainCam`（拡大の枠のカメラ）、`brainFit`・`brainOffset`（頭の中の脳の大きさと位置）、`legPin`（脚の名札の点の高さ）。`bloom`（光のにじみの強さ。既定 0.7）、`linkViews`（人形と拡大の枠の見る向きを連動させる。どちらをドラッグで回しても、もう一方がついてくる。距離はそれぞれのまま。既定 true）、`brainFollow`（拡大の枠の脳を、倒れ込みの頭の傾きに合わせて回す割合。0〜1、既定は回さない）。背景は黒。倒れ方は `slump`（骨ごとの世界の軸と角度）で変えられる。anatomy-bio がスキルの並ぶ同じフォルダに要る。見本：`examples/syncope-driving.json`（運転中の起立性の失神、30 秒の模式）。

## 場面の書き方（JSON）

```json
{"title": "題", "pre": "上の小さな行", "lead": "題の下の説明", "style": "real", "level": "std", "view": "oblique",
 "hide": ["white", "ventricle"],
 "tour": [{"title": {"easy": "…", "std": "…"}, "text": {"easy": ["段落"], "std": ["段落"]},
           "focus": ["substantia_nigra", "group:basal"], "labels": ["substantia_nigra"],
           "style": "glass", "view": {"az": 35, "el": 22, "zoom": 1.4, "target": [0, 0, 0]},
           "hemi": "L", "cut": {"axis": "x", "pos": 0}, "show": ["white"], "hideGroups": ["white"]}],
 "stages": [{"short": "目盛りの名前", "label": "時期の説明", "title": {...}, "text": {...},
             "symptoms": [{"easy": "…", "std": "…"}], "load": {"substantia_nigra": 0.8, "group:frontal": 0.5},
             "labels": ["substantia_nigra"], "view": {...}, "hemi": "L", "style": "real"}],
 "desc": {"部位の id": {"easy": "…", "std": "…"}}, "note": "注意書き", "sources": ["出典"]}
```

- `tour` と `stages` はどちらか一方。`stages` があると、下に時期のつまみ（▶ で再生）と、濃さの凡例が出る。時期の間は濃さがなめらかにつながる。
- `focus`：注目する部位（色を付け、ほかを薄くする）。`group:系` で系ごとまとめて指せる。奥の部位に注目すると、皮質は透ける。
- `labels`：名札を出す部位（10 個まで。左右の端に並べて線で結ぶ）。書かないと `focus` の部位に出す。
- `view`：`az`（水平の角度。90 が左から、-90 が右から、0 が前から）、`el`（上下）、`zoom`、`target`（見る点、mm）。名前でも書ける：`oblique`・`left`・`right`・`front`・`back`・`top`・`bottom`・`medial`。
- `style`：`real`（リアル）・`atlas`（色分け）・`glass`（透かす）・`wire`（ポリゴン調。外形を約 2,000 面に間引いた殻の点と線、暗い背景。注目・病変の部位だけ光る面で出す）・`line`（線画）。見る人は左上でいつでも切り替えられる。`style` を書かないときは `glass`（透かす）になる。
- `hemi`：`L`・`R`（片方の半球だけ。内側の面を見せるとき）。`cut`：`axis` は `x`（左右で切る）・`z`（前後）・`y`（上下）、`pos` は mm。
- `load`：時期ごとの病変の濃さ（0〜1）。部位の id か `group:系`。
- 部位の id と系の名前は `assets/regions.json`。`build_page.py` が、表にない id を知らせる。

## 部位（assets/regions.json）

142 部位（左右に分かれたものは左右の 2 つのメッシュ）。系（`group`）は 16：前頭葉 `frontal`・頭頂葉 `parietal`・側頭葉 `temporal`・後頭葉 `occipital`・島 `insula`・辺縁系 `limbic`・嗅覚の通り道 `olfactory`・大脳基底核 `basal`・前脳基底部 `forebrain`・間脳 `dien`・中脳 `midbrain`・橋 `pons`・延髄 `medulla`・小脳 `cerebellum`・白質と線維 `white`・脳室 `ventricle`。

元のデータにない細かい核は、含む部位で代わりに示し、名前に書いてある：青斑核 → 橋被蓋 `pontine_tegmentum`、迷走神経背側核 → 延髄被蓋 `tegmentum_of_medulla_oblongata`、マイネルト基底核 → 前脳基底部 `basal_forebrain`、嗅内野 → 海馬傍回の前部 `anterior_parahippocampal_gyrus`。病気の説明で使うときは、本文でもそう書く。

座標は mm、脳の中心が原点、x は本人の左が +、y は上、z は前。

## 挿絵（kit/illust.mjs）

```bash
node <orchestrator>/kit/illust.mjs site/index.html --out illust/brain_sn \
  --set '{"style":"glass","focus":["substantia_nigra","group:basal"],"view":{"az":35,"el":20}}' --anchors substantia_nigra,putamen.L
```

`--set` に書けるもの：`style`・`focus`・`stage`（時期の番号。間の小数も可）・`view`（または `az`・`el`・`zoom`）・`hide`・`show`（系）・`hemi`・`cut`。点の名前は部位の id（左右を選ぶなら `putamen.L`）。

## しくみ

0. `scripts/make_lowpoly.py <同じ GLB>`：ポリゴン調の殻（左右の半球と小脳・脳幹、計約 2,300 面）を `assets/lowpoly.json` に作る。
1. `scripts/prep_brain.py <3d-vh-m-allen-brain.glb>`：元のデータ（GitHub の hubmapconsortium/ccf-releases、`v2.0/models/3d-vh-m-allen-brain.glb`）を mm に直し、向きをそろえ、部位ごとに間引いて（約 65 万 → 28 万の三角形）、meshopt で圧縮する（`assets/brain.glb`、約 1 MB）。部位の日本語名と系の表も、このスクリプトの中にある。
2. `templates/brain.tpl.html`：three.js（0.160、jsDelivr）。meshopt の復号は three の同梱の部品で、外へ取りに行かない。
3. `scripts/build_page.py`：場面と部位の表をページに入れ、脳を base64 にして置く。

## 同梱の素材と許可

`LICENSES.md` を見る。脳の形は CC BY 4.0 なので、公開してよい（出典の文を必ず出す）。
