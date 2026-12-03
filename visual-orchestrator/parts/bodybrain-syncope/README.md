# 体と脳を 1 画面で：座ったまま倒れ込むまで

- 部品の名前：`bodybrain-syncope`
- 種類：3D ページ（iframe で資料・スライドに埋め込む）
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 座ったまま意識が途切れ、体が倒れ込むまで | https://claude.ai/artifact/M3vksRpHmzg7xB5r4BFW89 | 3D の canvas（#pb） | good |
| 運転中の意識障害 解説 | https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP | 体と脳の模型の iframe（phase-3） | good |

## 生成元

brain-bio `scripts/build_bodybrain.py`＋`templates/bodybrain.tpl.html`。定義は `examples/syncope-driving.json`（30 秒の模式）。人体は anatomy-bio の運転席の人体（同じフォルダに anatomy-bio が要る）。資料への埋め込みは `/mnt/project-files/syncope-driver/src/ext-bodybrain.html`（handbook の `--ext`）

## このフォルダのファイル

- `syncope-driving.json`
- `ext-bodybrain.html`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`cd brain-bio && python3 scripts/build_bodybrain.py examples/syncope-driving.json --out site`（`site/index.html`・`data/body.glb.txt`・`data/brain.glb.txt`）。資料に入れるときは handbook の `node scripts/build.mjs --md source.md --figs figs.js --out page.html --ext ext-bodybrain.html`、スライドは `library: 体と脳の模型 | figs/bodybrain.html` と `<!-- embed: figs/bodybrain.html | 説明 -->`

## ベースにして変えてよい所

`tracks`（`sbp`・`hr`・`cbf`・`pool`・`slump` と役ごとの血流）、`phases`、`brainRoles`（光らせる部位の組）、`bodyLabels`、`vesselKey`、`chart`、`note`。見せ方は `bodyCam`・`brainCam`・`bodyShift`・`bloom`・`linkViews`・`brainFollow`。倒れ方は `slump`

## 印が付いた所（ここを崩さない）

大きな 1 枚の人形（肌は縁だけ光る X 線風、頭の中に透かしの脳）、右上の脳の拡大の枠、光る血管の流れ、下の時間のつまみとグラフ。単独のページ（M3）と解説の iframe（EX）の両方に good

## ほかで使われた場所

- 運転中の意識障害 発表スライド（https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp）：スライド e0485ce6（`embed: figs/bodybrain.html`）。印なし

## 注意

値と時間は模式。ページとスライドの Note に「模式」と書く。
