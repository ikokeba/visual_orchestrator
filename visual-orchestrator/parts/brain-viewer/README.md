# 回せる 3D の脳と右の解説の欄

- 部品の名前：`brain-viewer`
- 種類：3D ページ
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 脳の部位と働き | https://claude.ai/artifact/DgwycRxKsEmJTVGq5zAPev | 3D の脳＋右の解説・部位・表示の欄（ページ全体の構成） | good |
| レビー小体型認知症の進み方 | https://claude.ai/artifact/P3qKkQQtbWDKf2svsCNEfn | 3D の脳＋右の欄（ページ全体の構成） | good |

## 生成元

brain-bio `scripts/build_page.py`＋`templates/brain.tpl.html`。定義は `examples/brain-regions.json`（`tour`：9 場面。脳の部位と働き）と `examples/dlb-progression.json`（`stages`：6 時期。レビー小体型認知症）。脳の形は `assets/brain.glb`（HuBMAP／Allen、CC BY 4.0）

## このフォルダのファイル

- `brain-regions.json`
- `dlb-progression.json`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`cd brain-bio && python3 scripts/build_page.py examples/brain-regions.json --out site`（進み方は `examples/dlb-progression.json`）。公開は `site/index.html` を本体に、`data/brain.glb.txt` を `files` で一緒に出す

## ベースにして変えてよい所

`title`・`pre`・`lead`、`tour` の場面（`focus`・`labels`・`view`・`style`・`hemi`・`cut`）、`stages` の `load`・`symptoms`、`desc`、`sources`。深さは `text` に `easy` と `std`。解説の形（`tour`）と進み方の形（`stages`）はどちらか一方

## 印が付いた所（ここを崩さない）

ページの組み（左の 3D の脳と、右の解説・部位・表示の欄）。2 件とも同じテンプレートで、ka は両方の構成に good を付けた

## 注意

病変の濃さ（`load`）は模式。ページに「測った値でない」と書く（brain-bio の決まり）。出典の文は自動でページの下に出る。
