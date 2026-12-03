# AI モデルの構造図（層の直方体・名札・まとまり・読み方）

- 部品の名前：`nn-arch-viewer`
- 種類：3D ページ
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| AI モデルの構造図 | https://claude.ai/artifact/KLMbpRv3qtuE24uBGCTABF | ページ全体（#card：3D・名札・まとまり・読み方） | good |

## 生成元

nn-arch `scripts/build_page.py --samples`（presets/ の 10 件を全部入れた見本帳）＋`templates/page.tpl.html`＋`scripts/nnarch.mjs`・`nndata.mjs`。定義は `presets/*.json`

## このフォルダのファイル

- `simple_cnn.json`
- `ppg_bp.json`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

成果物：`cd nn-arch && python3 scripts/build_page.py --def mymodel.json --out site`（渡した定義だけが入る）。見本帳：`--samples`。静止画は `scripts/export.mjs`

## ベースにして変えてよい所

定義 JSON の `layers`（`type`・`shape`・`kernel`・`label_ja`・`data`）、`skips`・`conds`・`loops`、`groups`（畳むまとまり）、`title_ja`・`desc_ja`、`view`。ここに写した `simple_cnn.json`（画像の CNN）と `ppg_bp.json`（1 次元の波形）を写して変える

## 印が付いた所（ここを崩さない）

#card の組み：回せる 3D、名札（全部／主な層／なし）、右の欄のまとまり（畳む・開く）、図の下の「読み方」の文

## 注意

同じ nn-arch でも、論文解説 k7 の入口の Transformer の 3D は ka が「意味不明」とした（AVOID.md）。文の流れを見せる Transformer をこの形の 3D にしない。
