# 入口の挿絵（3D の場面を撮った絵：全体・中身）

- 部品の名前：`entry-scene-illust`
- 種類：挿絵
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | 入口の絵「座った人・こめかみのセンサー・机の上の顔のカメラ・上腕のカフ」（e2ea40d7、cut1） | good |
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | 「皮膚の断面。光源（緑）と受光部（青）、光の通り道」（ec35d921、cut3） | good |
| 脈波の到着時間で血圧の変化を追う（kit/slides の見本） | https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et | 画像「カメラで顔を撮る」（e330ddb7、`illust/cabin.png`） | good |
| 脈波の到着時間で血圧の変化を追う（kit/slides の見本） | https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et | 画像「肌の色の変化から脈をとる」（eafe818f、`illust/face.jpg`） | good |

## 生成元

visual-orchestrator `kit/illust.mjs`（3D のページを背景なしで撮る）。cut1 は `kit/scene3d` の定義 `scene.json`（`/mnt/project-files/design-direction/concrete-data/proto/`）、cut3 は bio-micro の `--modes wrist`、`cabin.png` は scene3d の車室、`face.jpg` は bio-micro の `face`。手順は `kit/illust.md`「入口の図（全体 → 部位 → 中身）」

## このフォルダのファイル

- `scene.json`
- `scene_v.json`
- `slides_v5_entry.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

① `python3 kit/scene3d/build_page.py --def scene.json --out s1 && node kit/illust.mjs s1/index.html --out cut1 --set '{"view":"3d","az":-35,"el":12}' --anchors ...` ③ `cd bio-micro/scripts && python3 build_page.py --modes wrist` → `node kit/illust.mjs site/index.html --out cut3 --set '{"mode":"wrist"}'`

## ベースにして変えてよい所

`scene.json` の `props`（人の `pose`、机・いす・機器、センサーの `at`・`offset`）、`view`（`az`・`el`）。中身の絵は bio-micro の `--modes`（wrist・face・finger）

## 印が付いた所（ここを崩さない）

印の付いた 4 枚：座位の全体の場面（cut1）、皮膚の断面と光（cut3）、車室のカメラ（cabin.png）、顔の肌（face.jpg）

## 注意

cut2（`scene_v.json`、頭を右から）は印なし。比べるために定義だけ置いた。スライドでは型 `scene` に置き、出典の帯に「どのスキルの何の模型か」を書く。

## 索引から移した詳細

- 見本スライドの 3 枚目の画像 2 枚（cabin.png・face.jpg）は、この部品と流れの型 `flow-step-illust` の両方に書いた。印は 1 回だけ数える。
