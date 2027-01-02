# kit/dataplots：実データの図（論文の図）

[entry-and-realdata.md §3.7](../../references/entry-and-realdata.md)「実データの図」の 6 種を、同じ色・同じ書体・出典の帯つきで描く。matplotlib と scipy を使う（pip install はせず、`uv run --with matplotlib --with scipy --with numpy python …` で回す）。

```
 材料の生データ ─┐
 シミュレータ・モデル ─┼─▶ dataplots の関数 ─▶ 名前.svg ＋ 名前.png ─▶ 印刷・PDF・スライドの静止（poster）
 （無ければ合成）─┘          ├─▶ 名前.html ＋ 名前.json（操作版）─▶ 資料の図（iframe）・スライドの embed
                             └─ source_band() の文 ─▶ <!-- source: … -->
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

## オフィス・教室・空調・カメラの配置・卓上ロボットの図

同じ色・書体・検査で、題材の図を足してある。選び方と式は [../../references/indoor-robot.md](../../references/indoor-robot.md)、見本は `tools/examples/indoor/make_figs.py`（リポジトリ）。

| ファイル | 図（関数） |
|---|---|
| `indoor.py` | 平面図と分布 `fig_plan`、縦の断面 `fig_section`、高さ方向 `fig_profile`、在室と空調の推移 `fig_stack`、換気回数 `fig_decay`、PMV と PPD `fig_pmv`、区分の割合 `fig_categories`、申告と予測 `fig_tsv_pmv`、湿り空気線図 `fig_psychro`、日 × 時刻 `fig_carpet`、席ごとの値 `fig_seats` |
| `camera.py` | 写る範囲と死角 `fig_camera_cover`、画素密度の段 `fig_camera_density`、高さと見下ろし角の断面 `fig_camera_side`、席ごとの顔の画素数 `fig_camera_seats` |
| `robot.py` | 関節の追従 `fig_joint_tracking`、ステップ応答 `fig_step`、届く範囲と可操作度 `fig_workspace`、正確さと繰返し精度 `fig_pose_accuracy`、作業範囲の誤差 `fig_error_map`、成功率 `fig_success`、音の向き `fig_doa`、対人距離 `fig_proxemics`、応答潜時 `fig_latency` |
| `calc_indoor.py`・`calc_robot.py` | 計算だけ（標準ライブラリ）。PMV・ドラフト・湿り空気・CO2 の収支・換気回数、順運動学・可操作度・AP と RP・Wilson の信頼区間など |
| `calc_layout.py`・`calc_camera.py` | 部屋の定義を位置・外形・点に解く計算と、カメラの向き・画角・隠れ・画素密度の計算（標準ライブラリ）。3D のページも同じ計算を使う |

色の面の図（平面図の分布・断面・日 × 時刻・届く範囲）は、操作版が `heat` という形になる。スライドでは `chart` ではなく `embed` で置く。

## 操作版（既定で作る。[rich-defaults.md](../../references/rich-defaults.md)）

`save()` は、静止版（SVG・PNG）と一緒に**操作版**の `名前.html`（1 本で開ける。`kit/mathplot.js` を埋め込む）と `名前.json` を書く。
操作版は十字線かツールチップで値を読め、「表で見る」で数の表に切り替えられ、画面に入ると線や棒が描き込まれる（動きを減らす設定と印刷では最後の姿）。

- 資料（handbook）：HTML では操作版を主にする（iframe か `ext`）。figcaption と読み取りは静止版と同じ文。印刷用には静止版の PNG を代わりに置く。
- スライド：`<!-- chart: 名前.json -->`（操作版の JSON を、そのまま編集できるグラフ（chart）にする。値・色・軸を編集画面で直せ、PPTX では本物のグラフ。multi は `名前.json#1` で枠を選ぶ）。画像（PNG）で置くと layoutcheck が注意を出す（plan.rules が 2026-12-21 以降の資料では止まる）。
- 作らないとき：`save(fig, stem, interactive=False)`。
- 形：線（fig_raw・fig_course・fig_overlay）、縦に並べた線（fig_cases。十字線がそろう）、ヒストグラムと BA 図（fig_error_dist）、ヒストグラム（fig_metric_dist）、横棒（fig_hbar）。fig_beat_fit は静止だけ。

## 用途：画面・スライド（既定）と論文投稿

作る前に用途を聞く。論文投稿用は `dp.setup(profile="paper", journal="nature", width="single")`（journal は nature・science・ieee・elsevier・pnas、width は single・onehalf・double かインチの数）。
段の幅に縮め、字を誌の範囲に収め、線を細くし、PDF（書体を埋め込む）・SVG・PNG（誌の DPI）を書く。操作版は既定で作らない。決まりは [FIGURE_RULES.md §10](FIGURE_RULES.md)。2 枠以上の図はふつう `width="double"`。

## 使い方

```python
import sys; sys.path.insert(0, "kit/dataplots")
import dataplots as dp
dp.setup(["NotoSansJP-400.ttf", "NotoSansJP-700.ttf"])   # 日本語の書体（無ければ既定の書体で描く）
fig = dp.fig_raw(t, y, marks=dp.beat_feet(t, y), caption="s01654 のこめかみの動脈の断面積（安静の 10 秒）", no=1, ylabel="断面積 [mm²]")
dp.save(fig, "figs/f1_raw")                                # 注意を出してから f1_raw.svg・.png と操作版 f1_raw.html・.json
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
- **描く前に言いたいことの 1 文を決め、形を選ぶ**（FIGURE_RULES §8。plot-atlas・scipilot-figure）。誤差の棒・帯は SD・SEM・95% CI のどれかと n を書く（§9）。
- **描いた後の検査は 3 層**：意味（§8・§9）→ 形式（`check()`）→ 見た目（`audit()`＝scipilot-figure の `visual_qa`、取ってあれば `save()` が自動で呼ぶ。撮影を読んで 8 項目）。
- **共通の見た目は `setup()` と `style_pass()`（`save()` が毎回呼ぶ）の 1 か所**（FIGURE_RULES §7）：本線 2.2〜2.8 pt・薄い格子・字は書き出し幅 1400 px で 24 px 以上（印刷で 14 px 相当）・凡例は図の上・題は画像に入れない（`CAPTION_IN_IMAGE`）。書き出しの幅は `TARGET_PX`。個別の図のスクリプトでは `dpi=` を渡さない。
