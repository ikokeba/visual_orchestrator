# samples：代表例（軽量版）

スキルが作る成果物の代表例。**各画像は幅 1400px 以下の JPEG、全体で 3 MB 前後**（上限 10 MB）。元の大きい画像・生成物・公開ページは、下の「作り方」と URL から辿る。方針は [../visual-orchestrator/references/policy-paper-intro.md](../visual-orchestrator/references/policy-paper-intro.md)（論文・概念の紹介）と [../visual-orchestrator/references/policy-experiment-report.md](../visual-orchestrator/references/policy-experiment-report.md)（実験結果の解説）。

元の作業場所（`/mnt/project-files/…`）は作ったときの場所で、リポジトリには入っていない。作り直すときは自分の置き場所に直す。three.js（`three@0.160.0`）・props3d（`visual-orchestrator/kit/props3d/props3d.js`）・Node の Playwright が要る。

## 1. 入口の絵 A（NHK 風）：`entry/`

暗い背景・縁だけ光る X 線風・光の粒・細い引き出し線の名札。ブルームは 0.25 前後。グラフは平らな板に置く。

| 画像 | 内容 | 作り方（元：`famous-papers/entry-v5/<k>/`） |
|---|---|---|
| ![k1](entry/k1_entry.jpg) `k1_entry.jpg` | Pan–Tompkins：座った人・電極・心電図の板 | `make_all.sh`・`a_build.sh`・`a_page.tpl.html`（scene3d の hq＋`ecgdata.py`） |
| ![k3](entry/k3_entry.jpg) `k3_entry.jpg` | Bland–Altman：人と 2 つの測定器・散布の板 | `make_all.sh`・`make_dark.py`・`dark.tpl.html` |
| ![k9](entry/k9_entry.jpg) `k9_entry.jpg` | SLAM：部屋とロボット・不確かさの楕円 | `make_all.sh`・`make_defs.py`・`build_nhk.py`・`nhk_inject.js`（scene3d に差し込む方式） |
| ![k4](entry/k4_entry.jpg) `k4_entry.jpg` | Hodgkin–Huxley：軸索と膜 | `make_page_A.py`・`compose_A.mjs`・`hh_data.json` |
| ![k13](entry/k13_entry.jpg) `k13_entry.jpg` | ローレンツ：3D の軌道（元から空間の曲線なので 3D） | `data3d.py`・`scene_k13.js`、ライブラリ `lib_k11_13/build.sh` |
| ![k1 phone](entry/k1_entry_phone.jpg) `k1_entry_phone.jpg` | スマホ用の縦構図（幅 600px で 14px 以上） | k1 と同じ `make_all.sh` が `k1_s1n.png` を出す |

共通部品：[../visual-orchestrator/parts/nhk-entry-scene/README.md](../visual-orchestrator/parts/nhk-entry-scene/README.md)（`lib_k11_13`・`inject_k9`）。自作部品の一覧（ka の確認が要る）も同じ README にある。

## 2. 核の図（白地の技術文書型）：`core/`

3D 小挿絵＋実データ plot＋式＋結果カード＋出典帯。plot は `kit/dataplots` の共通スタイル。

| 画像 | 内容 | 作り方（元：`famous-papers/core-figs/<k>/`） |
|---|---|---|
| ![k1](core/k1_core.jpg) `k1_core.jpg` | Pan–Tompkins の 4 段（帯域通過・微分・二乗・積分） | `build_core.sh`（`gen_data.py`→`plots.py`→`make_scene.sh`→`make_core.mjs`） |
| ![k3](core/k3_core.jpg) `k3_core.jpg` | Bland–Altman の散布図と差の図 | `k3_core.html`・`src/`（同じ型） |
| ![k9](core/k9_core.jpg) `k9_core.jpg` | SLAM（部屋の 3D＋楕円＋式） | `make_all.sh`・`make_core.mjs`・`make_k9_def.py`・`build3d.sh` |
| ![k4](core/k4_core.jpg) `k4_core.jpg` | Hodgkin–Huxley（装置の 3D＋ゲート変数＋式。縦に長い） | `build_core.sh`・`make_core.mjs`・`make_def.py`・`build3d.sh` |

## 3. plot の前後（共通スタイルの適用）：`plot/`

| 画像 | 内容 |
|---|---|
| ![k1-k2](plot/plot_before_after_k1-k2.jpg) `plot_before_after_k1-k2.jpg` | 左が前、右が後（k1・k2 の plot）。線を太く、凡例を図の上、題を画像に入れない |
| ![k3-k4](plot/plot_before_after_k3-k4.jpg) `plot_before_after_k3-k4.jpg` | 同（k3・k4 の plot） |

作り方：`visual-orchestrator/kit/dataplots/dataplots.py` の `setup()`・`style_pass()`（[FIGURE_RULES §7](../visual-orchestrator/kit/dataplots/FIGURE_RULES.md)）。変更前のスクリプトは `famous-papers/core-figs/orig_scripts/*.orig`。

## 4. 実験結果の解説（血圧推定 v5）：`experiment/`

| 画像 | 内容 | 作り方 |
|---|---|---|
| ![f1](experiment/f1_raw.jpg) `f1_raw.jpg` | 1 人の生データ（こめかみの断面積） | `kit/dataplots` の `fig_raw`・`beat_feet`。呼び出しは [parts/dataplots-realdata](../visual-orchestrator/parts/dataplots-realdata/README.md) の `make_figs.py` |
| ![f5](experiment/f5_cases.jpg) `f5_cases.jpg` | 良い例・中央・悪い例（MAE の 5・50・95 パーセンタイル） | `pick_cases`→`fig_cases` |
| ![f6](experiment/f6_subject_dist.jpg) `f6_subject_dist.jpg` | 人ごとの MAE・ME の分布 | `fig_metric_dist` |

## 5. 公開されている手本（URL）

| 手本 | URL |
|---|---|
| 動く論文レポート（14 論文） | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut |
| 論文解説スライド | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr |
| 血圧推定 v5 要約版（19 枚） | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o |
| 血圧推定 v5 分析報告（全体版 169 枚） | https://claude.ai/artifact/Nn5i23HiU13Fv55MyvdQ4N |
| 運転中の意識障害 解説（回せる 3D・動くグラフ・hbedit。資料の手本） | https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP |
| 運転中の意識障害 発表スライド | https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp |

URL は持ち主だけが開ける private の公開物（共有の設定による）。

## 6. 自分で組むサンプル（コマンド）

```bash
python3 visual-orchestrator/kit/slides/make.py visual-orchestrator/kit/slides/examples/sample.slides.md --out /tmp/sample.html --no-check
python3 tools/check_skill_docs.py     # 説明文（md）の検査
```
