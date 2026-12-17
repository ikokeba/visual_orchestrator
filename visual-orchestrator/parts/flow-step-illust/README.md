# 挿絵と図を矢印でつなぐ 4 段の流れ（flow: step）

- 部品の名前：`flow-step-illust`
- 種類：スライドの型
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 脈波の到着時間で血圧の変化を追う（kit/slides の見本） | https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et | 3 枚目の画像「カメラで顔を撮る」「肌の色の変化から脈をとる」（entry-scene-illust と同じ印） | good |
| 脈波の到着時間で血圧の変化を追う（kit/slides の見本） | https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et | svg 図（data-id em136l4i） | good |

## 生成元

visual-orchestrator `kit/slides`（`<!-- flow: step -->`、`- 名前 | 画像` または `- 名前 | fig:ppg_parts {…}`）。原稿は `kit/slides/examples/sample.slides.md`、挿絵は `kit/slides/examples/illust/`

## このフォルダのファイル

- `sample.slides.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py kit/slides/examples/sample.slides.md --out deck.html`

## ベースにして変えてよい所

段の名前と、各段の挿絵（3D の挿絵）か図（`fig:`）

## 印が付いた所（ここを崩さない）

挿絵 2 枚＋図 2 枚を矢印でつなぎ、1 段ずつ出す形

## 注意

svg 図 em136l4i は、ページを開いたときに付く id で、原稿にも deck の JSON にも無い。どの図か（3 枚目の `ppg_parts` か `cnn`、または 2 枚目の `pat`）は特定できなかった。印の時刻の並び（カメラ → 肌 → svg → 脈波の特徴）から、3 枚目の流れの中の図とみて、ここに入れた。

## 索引から移した詳細

- 見本スライドの 3 枚目の画像 2 枚は、この部品と `entry-scene-illust` の両方に書いた。印は 1 回だけ数える。
