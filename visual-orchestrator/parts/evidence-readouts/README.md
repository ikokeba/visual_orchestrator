# 図＋番号の丸＋読み取り 3（evidence）

- 部品の名前：`evidence-readouts`
- 種類：スライドの型
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| スライドの配置の型 | https://claude.ai/artifact/7FyJyR5YGECDhMRQezKBej | 図＋読み取り（evidence）の前後比較（section 1 の div.pair） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 56 枚目の読み取り 3 つ（FFT：傾き 2.0・1.15/1.25・相対誤差） | good |

## 生成元

visual-orchestrator `kit/slides/patterns.py`（`<!-- pattern: evidence -->`、`- 読み取り | @x,y`、`<!-- key -->`）。前後の原稿は `/mnt/project-files/design-direction/layouts/src/before.md`・`after.md`。FFT の図は `famous-papers/signal/make_figs.py`

## このフォルダのファイル

- `before.md`
- `after.md`
- `slides_fft_readouts.md`
- `figs_k11.py`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

読み取りの文（3 つ）と、図の上の点 `@x,y`

## 印が付いた所（ここを崩さない）

図に番号の丸を置き、横に「読み取り」を 3 つ。見てほしい所と言えることが対応する形

## ほかで使われた場所

- 有名な論文を分野別に読む（スライド）（https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr）：6 枚目（k1）も同じ型。k1-pan-tompkins に登録
