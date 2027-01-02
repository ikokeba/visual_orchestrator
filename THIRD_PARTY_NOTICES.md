# 他者の著作物と許可の一覧

最終更新：2027-01-02。リポジトリ全体の許可は [LICENSE](LICENSE)（MIT、自作の部分）。この表の物は、それぞれの許可に従う。

## 1. 他者作スキル（リポジトリに入れない。`python3 tools/setup.py` が元から取る）

取得元・版・指紋は台帳 [upstreams.json](upstreams.json)。取ると各 `upstream/` に元の LICENSE と帰属ファイルが一緒に置かれる。

| スキル | 作者・元 | 許可 | 配るときの注意 |
|---|---|---|---|
| anatomy | Ryan（wheresryan22/anatomy） | MIT | 著作権表示と許可文を残す（取得時に LICENSE も置かれる） |
| diagram-design | Cathryn Lavery（cathrynlavery/diagram-design） | MIT | 同梱アイコンの帰属 THIRD_PARTY_LICENSES.md（Tabler・Simple Icons・log-z/logos・Devicon・Instrument Serif）を一緒に配る。ブランドロゴは各社の商標で、説明用 |
| design-to-motion | Elaya（elayadesign） | MIT | 元の置き場（ai-design-skills）からは削除済みで、移動先は未公開。**例外：固定版（5e57840）の SKILL.md と LICENSE を design-to-motion/upstream/ に同梱している**（MIT の条件。Copyright (c) 2026 Elaya の表示は LICENSE に残してある） |
| landing-page-design | Elaya（elayadesign/ai-design-skills） | MIT | 元の README に taste-skill（Leonxlnx）を参考にしたと書かれている |
| motionsites-web-builder | MotionSites（Motionsites-AI/claude-skill） | 本文は MIT／**examples と media は © MotionSites** | **examples と media は再配布禁止**（自分のサイトを作るための利用は可）。公開リポジトリ・公開 zip に入れない |
| yomiyasu | nanaism（nanaism/yomiyasu） | MIT＋Unicode License V3 | UNICODE-LICENSE.txt を一緒に配る |
| scipilot-figure | Haojae（Haojae/scipilot-figure-skill） | MIT | 著作権表示と許可文を残す。誌の規格（journal_specs.md）の値を kit/dataplots の JOURNALS に写した（出典を書いてある） |
| plot-atlas・experiment-atlas・story-atlas | pengzhangzhi（PlotAtlas・ExperimentAtlas・StoryAtlas） | MIT（コードと注釈） | **論文の図・要旨・引用は各論文の著作物**。図の画像（Hugging Face）は取らず、注釈（テキスト）だけを使う。要旨・引用は構造だけ借り、文を成果物に写さない。サイト用のファイルと埋め込みのベクトルは取らない |

## 2. リポジトリに入っている他者の素材

| 素材 | 場所 | 出どころ | 許可 | 守ること |
|---|---|---|---|---|
| 人体の 3D モデル（body.glb、joints_mm.json、scene_meta.json） | anatomy-bio/assets/ | BodyParts3D 4.0（DBCLS） | **CC BY 4.0** | 図とページに出典の文を入れ、形を加工したことを示す。[anatomy-bio/LICENSES.md](anatomy-bio/LICENSES.md) |
| 臓器の 3D モデル（12個） | anatomy-bio/assets/organs/ | HuBMAP HRA 3D 参照臓器 v1.2 | **CC BY 4.0** | 臓器を使う図とページに、organs.json の出典の文を入れる。許可は [公式ページ](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html) で確認 |
| 人体の挿絵（body.png・hand.png・cabin.png） | visual-orchestrator/kit/slides/examples/illust/ | BodyParts3D（DBCLS） | CC BY 4.0 | 図に出典の文を入れる（各 credits.txt） |
| 脳の 3D モデル | brain-bio/assets/ | HuBMAP 3D Reference Organ for Brain, Male v1.3（元は Allen Human Reference Atlas） | CC BY 4.0 | 出典の文を出す（[brain-bio/LICENSES.md](brain-bio/LICENSES.md)） |
| SimReady の索引（4,003 件の名前・提供元・許可） | visual-orchestrator/kit/simready/index.csv | NVIDIA SimReady の公開登録 | 索引のみ。モデル本体は入っていない | 取り込むたびに配布元で許可を確かめる（CC BY 4.0・Apache-2.0・BSD-3-Clause だけ自動） |
| 吸光係数・皮膚の光学の式 | bio-micro/assets/data.json ほか | S. Prahl（OMLC）、S. L. Jacques、Hale & Querry | 出典つきの数値・式。再配布の条件は個別に未確認 | [bio-micro/LICENSES.md](bio-micro/LICENSES.md) の出典を図に書く |
| 図表の作法 | visual-orchestrator/kit/dataplots/FIGURE_RULES.md | 荒瀬康司「科学論文での図表作成のルール」人間ドック 38(5), 2024 | 要約と確認項目のみ（本文の転載ではない） | 出典を書く |
| デザインシステムの色の値と変数名（Carbon・Charcoal・デジタル庁・Primer・Spindle・Ubie Vitals・Washington Post） | visual-orchestrator/kit/tones/systems.json と、そこから作った CSS | 各社が npm で配布する設定ファイル。版は [LICENSES.md](visual-orchestrator/kit/tones/LICENSES.md) | MIT（4 つ）・Apache-2.0（3 つ） | 著作権表示・許可文・変更点を残す（LICENSES.md、LICENSE-Apache-2.0.txt）。ロゴ・商標・専用の書体は入れない。各社の公式の資料に見せない |
| PptxGenJS 4.0.1（中に JSZip を含む） | visual-orchestrator/kit/slides/vendor/ | gitbrent/PptxGenJS（JSZip は Stuk/jszip） | MIT（JSZip は MIT か GPLv3 の選択で、MIT を使う） | 著作権表示と許可文（vendor/pptxgenjs-LICENSE.txt）を残す。組んだスライドの HTML にも入る |
| オフィスの計測（1 室・2 週間の切り出し） | tools/examples/indoor/office_roomD_5min.csv | Melgaard ほか、doi:10.5281/zenodo.10673763 | CC BY 4.0 | 図に作者と doi を書く。切り出しと桁の丸めを行った |
| 温熱環境の実測（集計と、上下の気温の抽出） | tools/examples/indoor/tsv_by_pmv_bin.csv・office_vertical_temp.csv | Parkinson ほか「ASHRAE Global Thermal Comfort Database II」、doi:10.6078/D1F671 | CC BY 4.0 | 同上。集計と抽出を行った |
| 部屋の気流の数値流体計算（2 つの断面） | tools/examples/indoor/cfd_room_*.csv、visual-orchestrator/kit/scene3d/examples/airflow_section.json | 「Indoor airflow CFD dataset」case B000、doi:10.5281/zenodo.22955315 | CC BY 4.0 | 同上。計算の値と書く |
| 卓上アーム SO-100 の関節の記録（1 回分） | tools/examples/indoor/so100_episode0.csv | LeRobot（huggingface.co/datasets/lerobot/svla_so100_pickplace） | Apache-2.0 | 許可の本文を同じフォルダの LICENSES に置いた |
| UR5 の位置の誤差 | tools/examples/indoor/ur5_position_error.csv | Yao ほか（pauljac7700/serial_robots_datasets） | MIT | 著作権表示と許可文を同じフォルダの LICENSES に置いた |
| 検算の値（PMV・PPD の 12 行、順運動学の寸法） | tools/domain_check.py | pythermalcomfort 1.10.0 の試験（MIT）、OpenMANIPULATOR-X の URDF（Apache-2.0） | 数値だけ。コードは写していない | 出どころを書く |
| 部品の類の名前（Brick Schema 1.5・RealEstateCore・IFC） | visual-orchestrator/kit/props3d/packs/registry.json | Brick・RealEstateCore（どちらも BSD-3-Clause）、buildingSMART（IFC） | 名前だけ。定義の本体は写していない | 語彙の名前を書く |
| 論文の図の索引（CC BY の 2,886 件の題・筆頭著者・doi・画像の住所・探すための語） | visual-orchestrator/kit/figref/index.csv | daydayup-xq/cns-paper-figure-gallery（Copyright (c) 2026 CNS Paper Figure Gallery Contributors）、許可の確認は PMC の公開記録 | コードと索引は MIT／**図と要旨は各論文の著作物（CC BY）** | 索引のみ。画像は入っていない。見るのは一時フォルダだけで、配置だけを参考にし、`figref.py credit` の出典を書く |
| 図の作法の考え方 | visual-orchestrator/references/figure-craft.md・visual-orchestrator/kit/review_sheet.py | qhy991/Scientific-Figure-Design（MIT）、dwzhu-pku/PaperBanana（Apache-2.0）、xzx34/PaperDraw（Apache-2.0）、lex8777/nature-skill（MIT） | 考え方だけを自分の言葉・自分のコードで取り入れた。文・コード・アイコンは写していない | 出どころを figure-craft.md §7 に書く。PaperBanana の流れ（Google が特許を出したと README にある）は取り入れない |
| bob v0.1.9（形を作り光の通り道を計算して描く道具） | リポジトリに入れない。visual-orchestrator/kit/bob/get_bob.sh が配布元から指紋つきで取る | bndrwe/bob（Copyright (c) 2026 Andrew） | MIT | 取った物を配るときは著作権表示と許可文を残す。kit/bob/devices の形の定義は自作 |

## 3. 実行時に外から読み込むもの（リポジトリには入っていない）

HTML を開くと、閲覧者のブラウザが次の配信元に接続する（閲覧者の IP が先方に渡る）。オフラインや社内資料では、同梱に切り替える。

| ライブラリ・フォント | 許可（確認した範囲） | どこで使うか |
|---|---|---|
| three.js 0.160.0（jsdelivr） | MIT | 3D の図（kit/scene3d・props3d、nn-arch、anatomy-bio ほか） |
| MathJax 3.2.2（cdnjs） | Apache-2.0 | 数式（handbook、kit） |
| KaTeX 0.16.9・marked 12.0.2（cdnjs） | MIT | handbook の読み込み |
| React 18.3.1・framer-motion 11・Babel standalone（unpkg） | MIT | handbook の例 |
| GSAP 3.12.5（cdnjs） | GSAP 独自の許可（要確認：用途によって条件がある） | handbook の例 |
| Font Awesome 6.5.2（cdnjs） | アイコン CC BY 4.0／フォント OFL／コード MIT | handbook の例 |
| Google Fonts：Noto Sans JP・JetBrains Mono ほか | SIL OFL 1.1 | 資料・スライドの書体 |
| SimReady の各モデル | 個別（上の表） | 3D の部品（使うときだけ取り込む） |

## 4. 守ること（短く）

- 他者の素材を足したら、この表に 1 行足してから使う。
- 公開する成果物には、使った素材の出典の文を入れる（credits.txt・LICENSES.md の「表示する文」）。
- 許可が分からない物は、リポジトリに入れず、台帳か「各自で入手」の手順にする。
