# 方針 A：論文・概念の紹介（核の図は白地の技術文書型、対象の絵は NHK 風）

**このファイルを読むとき**：論文・古典的な手法・概念（Pan–Tompkins、PTT、Bland–Altman、Hodgkin–Huxley、注意、Kalman、SLAM など）を、資料・スライド・動くレポートで紹介するとき。実験結果の説明は [policy-experiment-report.md](policy-experiment-report.md)。

**関連**：[entry-and-realdata.md](entry-and-realdata.md)（入口の図と実データの図の一般則）／[parts-library.md](parts-library.md)（部品庫を先に引く）／[../parts/nhk-entry-scene/README.md](../parts/nhk-entry-scene/README.md)／[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md)／[../kit/dataplots/README.md](../kit/dataplots/README.md)／[../kit/illust.md](../kit/illust.md)

決定の日付：2026-12-03（ka「各 A はいい感じ。ただしブルームが強すぎる。入口はこれでよい」「グラフを立体にしない」）。

## 1. 1 つの紹介は「核の図」と「対象の絵」の 2 枚でできている

冒頭（スライドは表紙の次）に置くのは核の図。対象の絵（NHK 風）は、その物を説明する節・枚に置く（[rich-defaults.md](rich-defaults.md) §0）。下の表の「入口の絵」は、この対象の絵を指す。

| | 入口の絵（entry） | 核の図（core） |
|---|---|---|
| 役目 | 何の話かを、絵で一目で伝える | 論文の核（仕組み・式・結果）を 1 枚で読ませる |
| 見た目 | NHK 風：暗い背景、縁だけ光る X 線風の材質、光の粒 | 白地の技術文書型 |
| 3D | 主役 | 小さな挿絵として使う |
| plot | 板（canvas）に置くだけ。立体にしない | 実データの plot が主役 |
| 文字 | 名札だけ（細い引き出し線＋小さな文字、14px 相当以上） | 式・結果カード・出典の帯 |
| 出力 | 横 1400px 前後 `kN_s1.png` と、スマホ用の縦構図 `kN_s1n.png` | `kN_core.png`（横 1400）と `kN_core_n.png`（幅 600） |

## 2. 入口の絵（NHK 風）の決まり

部品は [parts/nhk-entry-scene](../parts/nhk-entry-scene/README.md)。新しく作るときは `lib_k11_13/`（共通ライブラリ v2）から始める。

- 暗い背景。縁だけ光る X 線風の材質。光の粒。名札は細い引き出し線で指し、小さな文字（14px 相当以上）。
- **ブルーム（光のにじみ）は弱め：強さ 0.25 前後、上限 0.3**（しきい値 0.24 以上）。v4 の 0.5〜0.85 は強すぎた。白飛びさせない。撮ったあとに画像を見て、潰れ・暗すぎ・白飛びを直す。
- **グラフを 3D の立体にしない**（ka：わかりにくい）。グラフは平らな光る板（canvas）に置く。軌道のように元から空間の曲線のものだけ 3D にする。
- 数値は本物の計算結果。
- スマホ用の縦構図を、必ず 2 枚目として出す。幅 600px で、名札と文字が 14px 以上に読める構図にする（縦長か 1:1）。
- 3D を安っぽくしない。次の 4 点を守る。
  1. `parts/INDEX.md` と `parts/AVOID.md` を先に引き、good の部品をベースにする。
  2. scene3d の定義は `"quality":"hq"` にする（`kit/scene3d/README.md`）。
  3. 人体は anatomy-bio、機器・部屋は props3d と SimReady、AI モデルは nn-arch、脳は brain-bio を使う。手描きの SVG にしない。
  4. 灰一色ののっぺりした面にしない（材質と陰影を付ける）。
- **自作部品は黙って埋めない。** SimReady・カタログ・小道具に無い部品や、取り込めない部品は、自作したものを列挙して ka に確認する。選択肢は、SimReady の別の物、小道具で代用、自作で設計、絵から外す、の 4 つで、推奨も添える。自作したら、報告と出典の帯に書く。一覧の書き方は、nhk-entry-scene README の「自作部品の一覧」にある。

## 3. 核の図（白地の技術文書型）の決まり

手本：**作り始める前に [../samples/core/](../samples/README.md) の 4 枚（`k1_core.jpg`・`k3_core.jpg`・`k9_core.jpg`・`k4_core.jpg`）を開いて見る**。並べ方・字の大きさ・色の使い方を、この 4 枚に合わせる。説明は [../samples/README.md](../samples/README.md)。

構成は、上から次の順にする。

1. 題と 1 行のリード（副題は付けない）。
2. 3D の小挿絵。hq の scene3d・anatomy-bio・nn-arch の絵を撮って貼る。名札は 3 つまで。
3. 実データの plot。`kit/dataplots` の共通スタイル（§4）で、段ごとに並べ、各段に式（KaTeX）を添える。
4. 結果カード。数えた結果（検出数・見逃し・誤検出など）を数値で出す。手法と比較対象は、同じ形で並べる。
5. 出典の帯。データの出どころ（合成なら「合成」と明記し、乱数の種も書く）と、論文の条件を書く。

**組むのは雛形 [../kit/corefig/](../kit/corefig/README.md)。** 並べ方を一から書かない。用意するのは中身だけ。

| ファイル | 役目 |
|---|---|
| `gen_data.py` | 本物の計算で段の数値（`stack.json`）を作る（乱数の種を固定） |
| `stack.json` → `kit/corefig/stackplot.py` | 段のプロットを `parts/` に出す（wide と narrow の 2 種） |
| `scene.json` → `kit/scene3d`・`kit/illust.mjs` | hq で 3D の絵と名札の位置（anchors）を撮る |
| `図.corefig.json` → `kit/corefig/corefig.mjs` | 題・名札・結果カード・段・式・出典を組み、横 1400 と 600 を撮る。重なり・はみ出し・22 px 未満の字で止まる |
| `build.sh` | 上を順に回す（例：`kit/corefig/examples/k1/`） |

## 4. plot の共通スタイル（kit/dataplots）

どの plot も `kit/dataplots` の `setup()` と `style_pass()` の 1 か所で整える。各図のスクリプトで個別に直さない。

- 線は太く：本線 2.2〜2.8 pt。字は書き出し幅 1400px で 24px 以上。
- 色は役目で固定：真値・主＝墨、推定＝橙、補助＝青、当てはめ＝緑、基準＝灰の点線。
- **凡例は図の上。題は図の下**（本文の figcaption に「図 N　体言止め」）。**画像の中に題を入れない**（`CAPTION_IN_IMAGE = False`）。
- `save()` が `check(fig)` で自動の項目を確かめる。注意を 0 にしてから使う。
- plot の前後の比較は `core-figs/plot_before_after.jpg`（サンプルに抜粋）。

## 5. 手順

1. 材料（論文・README）の図を一覧にし、使う図と理由を決める（[entry-and-realdata.md](entry-and-realdata.md)）。
2. 部品庫（`parts/INDEX.md`・`AVOID.md`）を引き、近い部品をベースにする。
3. 入口の絵を作る（§2）。自作部品の一覧を作り、ka に確認する。
4. 核の図を作る（§3・§4）。plot は本物のデータか、材料の仕組みで作る。
5. 画像を見て、潰れ・暗すぎ・白飛び・文字の重なりを直す。スマホ用（幅 600px）も見る。
5b. **リッチな組を作る**（[rich-defaults.md](rich-defaults.md)）：対象の絵は撮影（静止）だけで終えず、回せる 3D のページ（暗い背景・NHK 風）も作って、対象を説明する節の iframe とスライドの `embed` に使う。撮影は poster と印刷用にする。核の図は、流れ・段のある図を動かし（なぞり・順次点灯）、主要な結果の plot は操作版（dataplots の `interactive=True`・mathplot）も作る。
6. スライドなら、核の図を表紙の次の `evidence`（`<!-- core -->`、段階表示）に、対象の絵を型 `scene`（3D を `embed`）に載せる（[../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)）。
7. 文章は yomiyasu で推敲する（[common-rules.md](common-rules.md) §3.5）。

## 6. 公開済みの手本

- 動く論文レポート：https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut
- 論文解説スライド：https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr
- 部品の一覧：`parts/INDEX.md` の「分野（印が付いた資料）から引く」の「1. 論文解説」
