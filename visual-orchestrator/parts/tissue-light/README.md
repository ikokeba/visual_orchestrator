# 組織の光（指先・手首・顔の断面と光子）

- 部品の名前：`tissue-light`
- 種類：3D ページ
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 組織の光 | https://claude.ai/artifact/4RshnsBTWMSZZFuqAFbbRP | ページ全体（#card） | good |

## 生成元

bio-micro `scripts/build_page.py --samples`（finger・wrist・face の 3 つ）＋`templates/page.tpl.html`＋`scripts/micro3d.js`。文章は `scripts/copy.json`、値は `scripts/params.json`、形は `cg/scene.json`、光子は `assets/viz_traces.json`（計算済み・重いので写していない）

## このフォルダのファイル

- `copy.json`
- `params.json`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`cd bio-micro/scripts && python3 build_page.py --samples`（成果物は `--modes face` のように依頼の題材だけ。`--title` で題）

## ベースにして変えてよい所

`--modes`（finger・wrist・face）、`--title`、`copy.json` の説明文（CAPF・CAPR・CAPW・CAPM・CAPS）、`params.json` の値。光子を計算し直すときは `mc.py`→`prep_data.py`

## 印が付いた所（ここを崩さない）

ページ全体（#card）の組み：断面の 3D、つまみ、読み値、波形、校正の曲線

## 注意

誇張の倍率（毛細血管 2.2・赤血球 3 など）と出典は説明文に書く（bio-micro の決まり）。
