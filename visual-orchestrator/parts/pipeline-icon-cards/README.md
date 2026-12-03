# アイコンのカードを矢印でつなぐ流れ（pipeline: step）

- 部品の名前：`pipeline-icon-cards`
- 種類：スライドの型
- 分野：3. 運転中の意識障害

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 運転中の意識障害 発表スライド | https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp | スライド ef84f2d9 の 2 つ目の div（「同じ顔の映像から、頭の位置・目の開き・推定した血圧の 3 つを取る」の、アイコンのカード） | good |

## 生成元

visual-orchestrator `kit/slides`（原稿の `<!-- pipeline: step -->` と `- 名前 | icon:camera | 補足`）。アイコンは `kit/slides/figs_glyphs.js`（`icon:camera`・`person`・`face`・`pulse`・`output` など）

## このフォルダのファイル

- `slides_pipeline.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

段の数（5〜6）、各段の名前・アイコン・補足の 1 行。`step` で 1 段ずつ出る

## 印が付いた所（ここを崩さない）

角丸のカードにアイコン・名前・補足を縦に置き、矢印でつなぐ形

## ほかで使われた場所

- 脈波の到着時間で血圧の変化を追う（kit/slides の見本）（https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et）：スライド「推定の中では、映像を 6 つの処理に通して血圧を出す」の同じ型。印なし

## 注意

印は 1 枚目のカード（div の 2 つ目）に付いている。カード全体の型として登録した。
