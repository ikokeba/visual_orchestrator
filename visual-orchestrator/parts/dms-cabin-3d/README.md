# 運転席と DMS カメラの位置の 3D

- 部品の名前：`dms-cabin-3d`
- 種類：3D ページ（スライドに埋め込む）
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 運転中の意識障害 発表スライド | https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp | スライド eb9c7e51（「ハンドルの奥の DMS カメラ 1 台が、運転者の顔を撮る」の 3D の埋め込み） | good |

## 生成元

visual-orchestrator `kit/scene3d/build_page.py`＋定義 `/mnt/project-files/syncope-driver/src/cabin.json`（人は anatomy-bio の人体）。近い見本は `kit/scene3d/examples/cabin_dms.json`。資料への埋め込みは `ext-dms-cabin.html`

## このフォルダのファイル

- `cabin.json`
- `ext-dms-cabin.html`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/scene3d/build_page.py --def cabin.json --out site`。スライドは `library: DMS カメラの位置 | figs/dms-cabin.html` と `<!-- embed: figs/dms-cabin.html | 説明 -->`

## ベースにして変えてよい所

`props`（座席・ハンドル・カメラの `pos`・`rot`・`size`・`look_at`・`fov`）、`title_ja`・`lead_ja`・`origin_ja`、`measure`、人の `pose`

## 印が付いた所（ここを崩さない）

回せる 3D でカメラと運転者の顔の位置関係を見せる 1 枚

## ほかで使われた場所

- 運転中の意識障害 解説（https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP）：解説 phase-6 の同じ 3D（ext-dms-cabin）。印なし
