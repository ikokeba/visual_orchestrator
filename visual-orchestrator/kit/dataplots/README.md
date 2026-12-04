# kit/dataplots：実データの図（論文の図）

[entry-and-realdata.md §3.7](../../references/entry-and-realdata.md)「実データの図」の 6 種を、同じ色・同じ書体・出典の帯つきで描く。matplotlib と scipy を使う（無ければ `pip install matplotlib scipy`）。

```
 材料の生データ ─┐
 シミュレータ・モデル ─┼─▶ dataplots の関数 ─▶ 名前.svg ＋ 名前.png ─▶ スライド（型 evidence・case）／資料の図
 （無ければ合成）─┘                    └─ source_band() の文 ─▶ <!-- source: … -->
```

| 図 | 関数 | 返すもの |
|---|---|---|
| ① 1 例の生データ | `beat_feet(t, y)` で拍の頭 → `fig_raw(t, y, marks=…)` | fig |
| ② 1 例の時系列 | `fig_course({名前:(t, y, 色)}, bands=[(t0,t1,"課題")], points={…})` | fig |
| ③ 1 単位の拡大 | `fig_beat_fit(t, y, n=3)`（ガウスの和を最小二乗で当てはめ） | fig, {params, rmse, r2} |
| ④ 推定と真値の重ね | `fig_overlay(t, true, est, base=None)` | fig |
| ⑤ 良い例・中央・悪い例 | `pick_cases({ID: MAE})` → `fig_cases([{title, t, true, est}, …])` | 選んだ例の一覧 → fig |
| ⑥ 分布 | `fig_error_dist(err, mean_ref)`（窓ごとの誤差のヒストグラム＋Bland–Altman）、数だけなら `error_stats(err)` | fig, {n, ME, SD, MAE, LoA, outside} |
| 横棒（項目名が長い比較） | `fig_hbar(labels, values, unit=…)`（大きさ順・「その他」は最後・値を棒の右に） | fig |
| ⑥ 人ごとの分布 | `fig_metric_dist([{values, xlabel, title}], marks=[{label, values}])`（人ごとの MAE・ME のヒストグラムに ⑤ の人を縦線で） | fig |

## 使い方

```python
import sys; sys.path.insert(0, "kit/dataplots")
import dataplots as dp
dp.setup(["NotoSansJP-400.ttf", "NotoSansJP-700.ttf"])   # 日本語の書体（無ければ既定の書体で描く）
fig = dp.fig_raw(t, y, marks=dp.beat_feet(t, y), caption="s01654 のこめかみの動脈の断面積（安静の 10 秒）", no=1, ylabel="断面積 [mm²]")
dp.save(fig, "figs/f1_raw")                                # 注意を出してから f1_raw.svg と f1_raw.png
band = dp.source_band("bp-simulator 0.6.0 で s01654 を作り直した値", "1 人・10 s", "雑音の前", sim=True)
```

## 決まり

- **図表の作法は `FIGURE_RULES.md`**（荒瀬「科学論文での図表作成のルール」人間ドック 2024 から作った確かめる項目）。`save()` が毎回 `check(fig)` を呼び、外れた項目を「注意」で出す。0 にしてから使う。
- 図の題は図の下に「図 N　体言止め」（`caption=`・`no=`、ピリオドなし）。図の上に題を置かない。複数の枠は A・B・C（`panel_label`）。
- 色と線は役目で固定（ka の決定 2026-12-02：資料の「黒一色」ではなく、いまの色を残す）：真値・主＝`INK` 墨、推定＝`EST` 橙、2 番目の系列・補助・ヒストグラム＝`AUX`・`HIST` 青、当てはめ＝`FIT` 緑、基準線＝`BASE` 灰の点線。文字は黒と灰だけ。白黒で刷っても見分けられることを `check()` が確かめる（C5）。
- 縦軸のラベルは軸の上に横書き（`ylabel_top`）、単位を [ ] で。凡例はグラフの上（`legend_top`）。折れ線は 4 本まで、縦の範囲の約 2/3（`fit23`）。
- 指標は正式名（MAE・ME・SD・RMSE・R²）。図の中の統計は関数が計算した値だけを書き、小数の桁をそろえる（`fmt`）。
- 合成データは `synthetic=True`。図の隅と帯に「合成」が入る。合成の図で数値の主張をしない。
- シミュレーションの値は `source_band(…, sim=True)`。版・ID・乱数の種を `src` に書く。
- ⑤ は `pick_cases` の選び方（誤差の何パーセンタイルか）を枠の名前と帯に書く（slide-patterns の型 `case` の lint が確かめる）。
- 副題は付けない。
- **共通の見た目は `setup()` と `style_pass()`（`save()` が毎回呼ぶ）の 1 か所**（FIGURE_RULES §7）：本線 2.2〜2.8 pt・薄い格子・字は書き出し幅 1400 px で 24 px 以上（印刷で 14 px 相当）・凡例は図の上・題は画像に入れない（`CAPTION_IN_IMAGE`）。書き出しの幅は `TARGET_PX`。個別の図のスクリプトでは `dpi=` を渡さない。
