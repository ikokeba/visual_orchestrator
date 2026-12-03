# MS-PTT 人体モデル（脈の到着時刻）

- 部品の名前：`ms-ptt-body`
- 種類：3D ページ
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| MS-PTT 人体モデル | https://claude.ai/artifact/URd8iqmnLS7rTuyCNNNMYP | ページ全体（人体・拡大・MAP のつまみ・PAT/PTT の読み値・説明） | good |

## 生成元

anatomy-bio `scripts/build_page.py`（`--mode pulse` が既定）＋`templates/page.tpl.html`（題の既定が「MS-PTT 人体モデル」）。体は `assets/body.glb`、注記・姿勢・カメラは `assets/scene_meta.json`。設計は `DESIGN.md` §3「最初の 1 本：MS-PTT」

## このフォルダのファイル

- （定義ファイルなし。下の手順の引数で決まる）

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`cd anatomy-bio/scripts && python3 build_page.py --places <場所> --title <題>`（成果物は依頼の場所だけ。見本帳は `--samples`）。公開は `site/index.html` と `data/body.glb.txt`

## ベースにして変えてよい所

`--places`（立位・腕を横に・運転席 など）、`--title`・`--lead`、`--vessels on|off`、`--measure`（数値は頼まれたときだけ）、`--scene 追加.json`（カメラや小道具を足す。scene3d と同じ書き方）、`--mode layout`（配置だけの説明）

## 印が付いた所（ここを崩さない）

人体・血流の拡大・MAP のつまみ・PAT/PTT の読み値・説明の文を 1 ページにまとめた組み

## 注意

公開版を作ったときの `--places` の値は記録が無い。合わせるときは URL を開いて場所の選択を見る。定義ファイルは無い（引数と `scene_meta.json` で決まる）。
