# 全ファイルの索引（自作の説明文 md）

**このファイルを読むとき**：どのファイルを開くべきか迷ったとき、読みこぼしがないかを確かめるとき。作業に入る前に、該当する行のファイルを必ず開く。

**関連**：[../SKILL.md](../SKILL.md)（6 つの手順のチェックリスト）／[../../README.md](../../README.md)（リポジトリの入口）／[../../tools/check_skill_docs.py](../../tools/check_skill_docs.py)（この索引を含む md の自動検査）

`upstream/`・`examples/` 配下の md（取り込んだ本体と作例）は対象外。新しい md を足したら、ここに 1 行足す（足さないと `tools/check_skill_docs.py` が「索引に無い」と報告する）。

## 作業別：いつ何を読むか

| 作業 | 読むファイル |
|---|---|
| 作る順の 6 つの手順（各段で 1 つだけ開く） | [../steps/1-hearing.md](../steps/1-hearing.md)・[../steps/2-plan.md](../steps/2-plan.md)・[../steps/3-figures.md](../steps/3-figures.md)・[../steps/4-build.md](../steps/4-build.md)・[../steps/5-check.md](../steps/5-check.md)・[../steps/6-report.md](../steps/6-report.md) |
| 最初に（どの成果物でも） | [../SKILL.md](../SKILL.md)、[rich-defaults.md](rich-defaults.md)、[figure-craft.md](figure-craft.md)（拡大図・チープさを避ける・見直し・形の手がかり）、[common-rules.md](common-rules.md)（§3.0 基本の考え方）、[writing.md](writing.md)、[../parts/INDEX.md](../parts/INDEX.md)、[../parts/AVOID.md](../parts/AVOID.md) |
| 論文・概念・手法の紹介 | [policy-paper-intro.md](policy-paper-intro.md)、[../kit/corefig/README.md](../kit/corefig/README.md)、[../kit/figref/README.md](../kit/figref/README.md)、[../parts/nhk-entry-scene/README.md](../parts/nhk-entry-scene/README.md)、[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md) |
| 実験結果の説明・解説 | [policy-experiment-report.md](policy-experiment-report.md)、[experiment-plot-checklist.md](experiment-plot-checklist.md)、[../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)、[../kit/dataplots/README.md](../kit/dataplots/README.md) |
| 入口の図・実データの図 | [entry-and-realdata.md](entry-and-realdata.md)、[../kit/illust.md](../kit/illust.md) |
| 資料（HTML）・スライドを作る | [../../motion-visual-handbook/SKILL.md](../../motion-visual-handbook/SKILL.md)、[../kit/slides/README.md](../kit/slides/README.md)、[../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)、[../../visual-tones/SKILL.md](../../visual-tones/SKILL.md) |
| 3D・生体・AI モデルの図 | [../../anatomy-bio/SKILL.md](../../anatomy-bio/SKILL.md)、[../../bio-micro/SKILL.md](../../bio-micro/SKILL.md)、[../../brain-bio/SKILL.md](../../brain-bio/SKILL.md)、[../../nn-arch/SKILL.md](../../nn-arch/SKILL.md)、[../kit/scene3d/README.md](../kit/scene3d/README.md)、[../kit/simready/README.md](../kit/simready/README.md)、[../kit/bob/README.md](../kit/bob/README.md) |
| 式・グラフ | [math-graphs.md](math-graphs.md)、[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md) |
| 図を選ぶ・論文投稿用の図・描いた後の検査・主張と反証条件・語りの型 | [../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md)（§8〜§10）、[../../plot-atlas/SKILL.md](../../plot-atlas/SKILL.md)、[../../scipilot-figure/SKILL.md](../../scipilot-figure/SKILL.md)、[../../experiment-atlas/SKILL.md](../../experiment-atlas/SKILL.md)、[../../story-atlas/SKILL.md](../../story-atlas/SKILL.md) |
| 録画・書き出し・配布 | [capture-and-kit.md](capture-and-kit.md)、[dimensions-fallbacks.md](dimensions-fallbacks.md) |
| 作る前（利用者の直しから学んだ決まり） | [../../feedback-store/SKILL.md](../../feedback-store/SKILL.md) |
| 日本語の推敲 | [common-rules.md](common-rules.md)（§3.5）、[../../yomiyasu/SKILL.md](../../yomiyasu/SKILL.md) |

## 節番号の対応（旧 visual-orchestrator/SKILL.md の節）

| 節 | ファイル |
|---|---|
| §2（R1〜R10） | [recipes.md](recipes.md) |
| 基本の考え方・§3・§3.5 | [common-rules.md](common-rules.md)（基本の考え方は §3.0） |
| §3.6 | [math-graphs.md](math-graphs.md) |
| §3.7 | [entry-and-realdata.md](entry-and-realdata.md) |
| §3.8 | [parts-library.md](parts-library.md) |
| §4 | [capture-and-kit.md](capture-and-kit.md) |
| §5・§6 | [dimensions-fallbacks.md](dimensions-fallbacks.md) |
| §0（最初にやること）・§1（使い分け）・§7（報告） | [../steps/1-hearing.md](../steps/1-hearing.md)・[../steps/2-plan.md](../steps/2-plan.md)・[../steps/6-report.md](../steps/6-report.md)（スキルの一覧は [../SKILL.md](../SKILL.md) に 1 行ずつ） |

motion-visual-handbook の節番号は [../../motion-visual-handbook/SKILL.md](../../motion-visual-handbook/SKILL.md) の「必読」の表に対応を書いてある（§2・§2a・§2b＝design-defaults、§3〜§7＝figures-and-motion、§8〜§10＝verify-publish、§11＝external-skills、§12＝slides-mode）。anatomy-bio の設計書の §3.10 は [../../anatomy-bio/references/design-callouts.md](../../anatomy-bio/references/design-callouts.md)。

## 全ファイル（スキル別）

### リポジトリ直下

| ファイル | 内容 |
|---|---|
| [CHANGES.md](../../CHANGES.md) | リポジトリ全体の変更の記録 |
| [README.md](../../README.md) | リポジトリの README（何か・スキル一覧・入口・使い方・サンプル・運用・ライセンス） |
| [SKILLS.md](../../SKILLS.md) | スキル一覧と役割・他者作スキルの版 |
| [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) | 他者の著作物と許可の一覧 |
| [tools/UPSTREAMS.md](../../tools/UPSTREAMS.md) | 他者作スキルの取り込み（台帳＋取得スクリプト＋週 1 の自動取り込み）の使い方 |
| [UPSTREAM_LOG.md](../../UPSTREAM_LOG.md) | 他者作スキルの取り込みの記録（自動・手作業） |

### samples

| ファイル | 内容 |
|---|---|
| [samples/README.md](../samples/README.md) | サンプル（入口の絵・核の図・plot の前後・実験結果）と作り方・公開 URL |

### visual-orchestrator

| ファイル | 内容 |
|---|---|
| [visual-orchestrator/CHANGELOG.md](../CHANGELOG.md) | 変更履歴 |
| [visual-orchestrator/README.md](../README.md) | visual-orchestrator：指揮役。kit・部品庫・方針・レシピ |
| [visual-orchestrator/SKILL.md](../SKILL.md) | 指揮役の入口（6 つの手順のチェックリスト・関所・止まる考え） |
| [steps/1-hearing.md](../steps/1-hearing.md)・[steps/2-plan.md](../steps/2-plan.md)・[steps/3-figures.md](../steps/3-figures.md)・[steps/4-build.md](../steps/4-build.md)・[steps/5-check.md](../steps/5-check.md)・[steps/6-report.md](../steps/6-report.md) | 6 つの手順：聞き取り（1 問ずつ・brief.yaml）・骨格の了承・図・本番・検査・報告 |
| [visual-orchestrator/kit/bob/README.md](../kit/bob/README.md) | kit/bob：器具と小物を bob で作って描く（人体と臓器には使わない） |
| [visual-orchestrator/kit/corefig/README.md](../kit/corefig/README.md)・[kit/figref/README.md](../kit/figref/README.md) | 核の図の雛形（JSON から見本の形の 1 枚）・核の図の配置の見本を論文の図（CC BY だけ）から探す |
| [visual-orchestrator/kit/illust.md](../kit/illust.md) | 挿絵の共通の型（illust） |
| [visual-orchestrator/kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md) | 図表の決まり（論文の作法）— 確かめる項目 |
| [visual-orchestrator/kit/dataplots/README.md](../kit/dataplots/README.md) | kit/dataplots：実データの図（論文の図） |
| [visual-orchestrator/kit/dbsave/README.md](../kit/dbsave/README.md) | kit/dbsave — 公開ページで「他の人にも見える保存」をする層（編集の本体ではない） |
| [visual-orchestrator/kit/scene3d/README.md](../kit/scene3d/README.md) | scene3d と props3d（小道具・カメラ・寸法） |
| [visual-orchestrator/kit/simready/README.md](../kit/simready/README.md) | simready：NVIDIA SimReady の 3D モデルを、図に置ける形で取り込む |
| [visual-orchestrator/kit/slides/README.md](../kit/slides/README.md) | kit/slides — 編集できる HTML スライド |
| [visual-orchestrator/parts/AVOID.md](../parts/AVOID.md) | 避ける例（ka の bad と、直してほしいというコメント） |
| [visual-orchestrator/parts/INDEX.md](../parts/INDEX.md) | 部品庫（parts）の一覧 |
| [visual-orchestrator/parts/before-after-pair/README.md](../parts/before-after-pair/README.md) | 変更前・変更後を左右に並べる |
| [visual-orchestrator/parts/bodybrain-syncope/README.md](../parts/bodybrain-syncope/README.md) | 体と脳を 1 画面で：座ったまま倒れ込むまで |
| [visual-orchestrator/parts/brain-viewer/README.md](../parts/brain-viewer/README.md) | 回せる 3D の脳と右の解説の欄 |
| [visual-orchestrator/parts/dataplots-realdata/README.md](../parts/dataplots-realdata/README.md) | 1 人の実データの図：断面積の波形・拍ごとの SBP と DBP・1 拍の当てはめ |
| [visual-orchestrator/parts/dataplots-realdata/slides_v5_realdata.md](../parts/dataplots-realdata/slides_v5_realdata.md) | slides_v5_realdata.md |
| [visual-orchestrator/parts/dms-cabin-3d/README.md](../parts/dms-cabin-3d/README.md) | 運転席と DMS カメラの位置の 3D |
| [visual-orchestrator/parts/entry-scene-illust/README.md](../parts/entry-scene-illust/README.md) | 入口の挿絵（3D の場面を撮った絵：全体・中身） |
| [visual-orchestrator/parts/entry-scene-illust/slides_v5_entry.md](../parts/entry-scene-illust/slides_v5_entry.md) | slides_v5_entry.md |
| [visual-orchestrator/parts/evidence-readouts/README.md](../parts/evidence-readouts/README.md) | 図＋番号の丸＋読み取り 3（evidence） |
| [visual-orchestrator/parts/evidence-readouts/after.md](../parts/evidence-readouts/after.md) | 運転中の意識障害 解説 |
| [visual-orchestrator/parts/evidence-readouts/before.md](../parts/evidence-readouts/before.md) | 運転中の意識障害 解説 |
| [visual-orchestrator/parts/evidence-readouts/slides_fft_readouts.md](../parts/evidence-readouts/slides_fft_readouts.md) | slides_fft_readouts.md |
| [visual-orchestrator/parts/expression-moves/README.md](../parts/expression-moves/README.md) | 表現の技（打ち消し線・蛍光ペン・言葉の札・図の部品） |
| [visual-orchestrator/parts/flow-step-illust/README.md](../parts/flow-step-illust/README.md) | 挿絵と図を矢印でつなぐ 4 段の流れ（flow: step） |
| [visual-orchestrator/parts/flow-step-illust/sample.slides.md](../parts/flow-step-illust/sample.slides.md) | 脈波の到着時間で、\n血圧の変化を追う |
| [visual-orchestrator/parts/k1-pan-tompkins/README.md](../parts/k1-pan-tompkins/README.md) | 論文 k1 Pan–Tompkins：式と記号・各段の波形・動く部品 |
| [visual-orchestrator/parts/k1-pan-tompkins/slides_k1.md](../parts/k1-pan-tompkins/slides_k1.md) | slides_k1.md |
| [visual-orchestrator/parts/k13-lorenz/README.md](../parts/k13-lorenz/README.md) | 論文 k13 Lorenz：X の時間変化と X–Z 平面の軌道・動く部品 |
| [visual-orchestrator/parts/k14-brain-entry/README.md](../parts/k14-brain-entry/README.md) | 論文 k14 の入口の絵：視覚の経路を光らせた脳 |
| [visual-orchestrator/parts/k14-hubel-wiesel/README.md](../parts/k14-hubel-wiesel/README.md) | 論文 k14 Hubel–Wiesel：外側膝状体から視覚野の細長い受容野へ |
| [visual-orchestrator/parts/k2-ptt/README.md](../parts/k2-ptt/README.md) | 論文 k2 PTT：時間の区切りの図と PAT＝PEP＋PTT の式 |
| [visual-orchestrator/parts/k2-ptt/slides_k2.md](../parts/k2-ptt/slides_k2.md) | slides_k2.md |
| [visual-orchestrator/parts/k3-bland-altman/README.md](../parts/k3-bland-altman/README.md) | 論文 k3 Bland–Altman：相関と一致の 2 例・散布図と差・ヒストグラムと BA 図 |
| [visual-orchestrator/parts/k3-bland-altman/slides_k3.md](../parts/k3-bland-altman/slides_k3.md) | slides_k3.md |
| [visual-orchestrator/parts/k4-hodgkin-huxley/README.md](../parts/k4-hodgkin-huxley/README.md) | 論文 k4 Hodgkin–Huxley：ゲート変数の図と動く部品 |
| [visual-orchestrator/parts/k6-cnn/README.md](../parts/k6-cnn/README.md) | 論文 k6 CNN：全結合と畳み込み・フィルタと特徴マップ・誤り率・動く部品 |
| [visual-orchestrator/parts/k6-cnn/slides_k6.md](../parts/k6-cnn/slides_k6.md) | slides_k6.md |
| [visual-orchestrator/parts/k6-lenet-entry/README.md](../parts/k6-lenet-entry/README.md) | 論文 k6 の入口の絵：LeNet-5 風の nn-arch 3D |
| [visual-orchestrator/parts/k7-attention/README.md](../parts/k7-attention/README.md) | 論文 k7 注意：スケールド・ドット積注意の計算の図と式 |
| [visual-orchestrator/parts/k7-attention/slides_k7.md](../parts/k7-attention/slides_k7.md) | slides_k7.md |
| [visual-orchestrator/parts/k7-attention-entry/README.md](../parts/k7-attention-entry/README.md) | 論文 k7 の入口の絵：語の列の上の注意の弧＋論文の図 1 の描き直し |
| [visual-orchestrator/parts/k8-kalman/README.md](../parts/k8-kalman/README.md) | 論文 k8 Kalman：概念図・分布の図・比較の図・動く部品（k8 全体） |
| [visual-orchestrator/parts/k8-kalman-entry/README.md](../parts/k8-kalman-entry/README.md) | 論文 k8 の入口の絵：3D の場面と式を引き出し線で 1 枚に |
| [visual-orchestrator/parts/k9-slam/README.md](../parts/k9-slam/README.md) | 論文 k9 SLAM：自己位置と地図の不確かさの楕円 |
| [visual-orchestrator/parts/ms-ptt-body/README.md](../parts/ms-ptt-body/README.md) | MS-PTT 人体モデル（脈の到着時刻） |
| [visual-orchestrator/parts/nhk-entry-scene/README.md](../parts/nhk-entry-scene/README.md) | nhk-entry-scene：NHK 風の入口の絵（暗い背景・縁だけ光る X 線風・光の粒・細い名札） |
| [visual-orchestrator/parts/nn-arch-viewer/README.md](../parts/nn-arch-viewer/README.md) | AI モデルの構造図（層の直方体・名札・まとまり・読み方） |
| [visual-orchestrator/parts/papers-index-table/README.md](../parts/papers-index-table/README.md) | 論文の一覧の表（索引表） |
| [visual-orchestrator/parts/papers-index-table/head.slides.md](../parts/papers-index-table/head.slides.md) | 有名な論文を、\n7 分野 14 本で読む |
| [visual-orchestrator/parts/pipeline-icon-cards/README.md](../parts/pipeline-icon-cards/README.md) | アイコンのカードを矢印でつなぐ流れ（pipeline: step） |
| [visual-orchestrator/parts/pipeline-icon-cards/slides_pipeline.md](../parts/pipeline-icon-cards/slides_pipeline.md) | slides_pipeline.md |
| [visual-orchestrator/parts/ppg-parts-figure/README.md](../parts/ppg-parts-figure/README.md) | 脈波の特徴（立ち上がり・山・切痕）の図 |
| [visual-orchestrator/parts/ppg-parts-figure/slides_ppg_parts.md](../parts/ppg-parts-figure/slides_ppg_parts.md) | slides_ppg_parts.md |
| [visual-orchestrator/parts/premise-map/README.md](../parts/premise-map/README.md) | 前提の地図 |
| [visual-orchestrator/parts/readout-numbers/README.md](../parts/readout-numbers/README.md) | 数値の読み取り（大きな数字・左右の数値） |
| [visual-orchestrator/parts/readout-numbers/slides_v5_numbers.md](../parts/readout-numbers/slides_v5_numbers.md) | slides_v5_numbers.md |
| [visual-orchestrator/parts/rppg-inference/README.md](../parts/rppg-inference/README.md) | 顔の rPPG の推論（つまみ・顔と 7 ROI・ネットワーク 3D・推論した脈波） |
| [visual-orchestrator/parts/rppg-inference/copy.md](../parts/rppg-inference/copy.md) | HINT |
| [visual-orchestrator/parts/same-grammar-section/README.md](../parts/same-grammar-section/README.md) | 「どの図も同じ文法」の節（いまの傾向を作例で示す） |
| [visual-orchestrator/parts/slide-title-cover/README.md](../parts/slide-title-cover/README.md) | スライドの表紙の題 |
| [visual-orchestrator/parts/slide-title-cover/slides_cover.md](../parts/slide-title-cover/slides_cover.md) | slides_cover.md |
| [visual-orchestrator/parts/syncope-cause-tree/README.md](../parts/syncope-cause-tree/README.md) | 意識が途切れる原因の分け方の図 |
| [visual-orchestrator/parts/syncope-video-signals/README.md](../parts/syncope-video-signals/README.md) | 1 つの映像が 3 本に分かれる流れ／4 つの信号の時間軸 |
| [visual-orchestrator/parts/tissue-light/README.md](../parts/tissue-light/README.md) | 組織の光（指先・手首・顔の断面と光子） |
| [visual-orchestrator/parts/tone-covers/README.md](../parts/tone-covers/README.md) | 同じ表紙を 4 つのトーンで並べる |
| [visual-orchestrator/parts/v5-report-figs/README.md](../parts/v5-report-figs/README.md) | v5 報告の図をそのまま使った 2 枚：Bland–Altman・MAE の 5/50/95 パーセンタイルの人 |
| [visual-orchestrator/parts/v5-report-figs/slides_v5_reportfigs.md](../parts/v5-report-figs/slides_v5_reportfigs.md) | slides_v5_reportfigs.md |
| [visual-orchestrator/references/capture-and-kit.md](capture-and-kit.md) | 撮影・録画・kit の部品・配布（§4） |
| [visual-orchestrator/references/common-rules.md](common-rules.md) | 基本の考え方・共通の決まり・文章の推敲（§3.0・§3・§3.5） |
| [visual-orchestrator/references/dimensions-fallbacks.md](dimensions-fallbacks.md) | 寸法の早見表・スキルが無いときの代わり（§5・§6） |
| [visual-orchestrator/references/entry-and-realdata.md](entry-and-realdata.md) | 入口の図と実データの図（§3.7） |
| [visual-orchestrator/references/figure-craft.md](figure-craft.md) | 図の作法：原理の拡大図・濃さの 4 段と線・チープに見える癖・見直し（5 秒・等倍と拡大）・形の手がかり・色と文字の検査 |
| [visual-orchestrator/references/rich-defaults.md](rich-defaults.md) | リッチな既定の組（入口・動く図・操作できる図・3D・静止の代替）、物のない題材の入口、採点 |
| [visual-orchestrator/references/experiment-plot-checklist.md](experiment-plot-checklist.md) | 実験結果解説の plot の網羅チェックリストと枚数の目安 |
| [visual-orchestrator/references/math-graphs.md](math-graphs.md) | 数式とグラフ（§3.6） |
| [visual-orchestrator/references/parts-library.md](parts-library.md) | 部品庫を先に引く（§3.8） |
| [visual-orchestrator/references/policy-experiment-report.md](policy-experiment-report.md) | 方針 B：実験結果の説明・解説（要約版＋全量版、plot を多数） |
| [visual-orchestrator/references/policy-paper-intro.md](policy-paper-intro.md) | 方針 A：論文・概念の紹介（入口は NHK 風、核の図は白地の技術文書型） |
| [visual-orchestrator/references/recipes.md](recipes.md) | 用途ごとの工程 R1〜R10（§2） |
| [visual-orchestrator/references/writing.md](writing.md) | 文章の書き方（読み手の段・指標の呼び方・絵の深さ） |

### slide-patterns
| ファイル | 内容 |
|---|---|
| [slide-patterns/README.md](../../slide-patterns/README.md) | slide-patterns：根拠を主にしたスライドの配置の型 |
| [slide-patterns/SKILL.md](../../slide-patterns/SKILL.md) | slide-patterns：根拠を主にしたスライドの配置の型 |
| [slide-patterns/references/types.md](../../slide-patterns/references/types.md)・[complex-diagrams.md](../../slide-patterns/references/complex-diagrams.md)・[examples.md](../../slide-patterns/references/examples.md)・[editor-layouts.md](../../slide-patterns/references/editor-layouts.md) | slide-patterns の細部（SKILL.md から移した）：読み取りの 8 つの書き方・型の選び方・注意の一覧／込んだ図の型／原稿の例／編集画面の型のレイアウトと部品の中身 |

### visual-tones
| ファイル | 内容 |
|---|---|
| [visual-tones/README.md](../../visual-tones/README.md) | visual-tones：資料・スライド・図の見た目のトーンと表現の技 |
| [visual-tones/SKILL.md](../../visual-tones/SKILL.md) | visual-tones |
| [visual-tones/references/cover-trials.md](../../visual-tones/references/cover-trials.md)・[figure-parts.md](../../visual-tones/references/figure-parts.md)・[add-system.md](../../visual-tones/references/add-system.md)・[kit/tones/LICENSES.md](../kit/tones/LICENSES.md) | visual-tones の細部（SKILL.md から移した。デザインシステムを足す手順と、色の値の使用条件も）：3 案の表紙を撮る（§4）・元にした考え方・作例／図の部品（§7.2 人形グラフ・路線図・拡大鏡・注記） |

### motion-visual-handbook
| ファイル | 内容 |
|---|---|
| [motion-visual-handbook/CHANGELOG.md](../../motion-visual-handbook/CHANGELOG.md) | 変更履歴 |
| [motion-visual-handbook/README.md](../../motion-visual-handbook/README.md) | motion-visual-handbook |
| [motion-visual-handbook/SKILL.md](../../motion-visual-handbook/SKILL.md) | motion-visual-handbook |
| [motion-visual-handbook/references/workflow.md](../../motion-visual-handbook/references/workflow.md)・[files.md](../../motion-visual-handbook/references/files.md) | 最初にやること（§0）とワークフロー（§1）の全文／同梱ファイルの一覧（SKILL.md から移した） |
| [motion-visual-handbook/feedback/INDEX.md](../../motion-visual-handbook/feedback/INDEX.md) | 図のフィードバック（良い例・悪い例） |
| [motion-visual-handbook/references/design-defaults.md](../../motion-visual-handbook/references/design-defaults.md) | 既定のデザイン・トーン・読み手に合わせる（§2・§2a・§2b） |
| [motion-visual-handbook/references/draft.md](../../motion-visual-handbook/references/draft.md) | 下書き（本番の前に必ず提示する） |
| [motion-visual-handbook/references/external-skills.md](../../motion-visual-handbook/references/external-skills.md) | 外部スキルとの連携（§11） |
| [motion-visual-handbook/references/feedback.md](../../motion-visual-handbook/references/feedback.md) | 図のフィードバック（公開のあとに必ず受け付ける） |
| [motion-visual-handbook/references/figures-and-motion.md](../../motion-visual-handbook/references/figures-and-motion.md) | 枠・図の種類・ページの骨格・figkit・モーション（§3〜§7） |
| [motion-visual-handbook/references/interview.md](../../motion-visual-handbook/references/interview.md) | 方向を詰める聞き取り |
| [motion-visual-handbook/references/profiles.md](../../motion-visual-handbook/references/profiles.md) | 文書の型（プロファイル） |
| [motion-visual-handbook/references/slides-mode.md](../../motion-visual-handbook/references/slides-mode.md) | スライド形式（§12） |
| [motion-visual-handbook/references/style.md](../../motion-visual-handbook/references/style.md) | 文体（常体・敬体） |
| [motion-visual-handbook/references/verify-publish.md](../../motion-visual-handbook/references/verify-publish.md) | 検証・公開・コツ（§8〜§10） |
| [motion-visual-handbook/references/visuals.md](../../motion-visual-handbook/references/visuals.md) | 図の種類の一覧（figkit・diagram-design・anatomy） |

### feedback-store

| ファイル | 内容 |
|---|---|
| [feedback-store/README.md](../../feedback-store/README.md) | feedback-store：利用者の直しから学んだ決まりの保管庫 |
| [feedback-store/SKILL.md](../../feedback-store/SKILL.md) | feedback-store の入口（作る前に読む・決まりを足す手順） |
| [feedback-store/RULES.md](../../feedback-store/RULES.md) | 決まりの全部（理由・例・出どころつき） |

### yomiyasu

| ファイル | 内容 |
|---|---|
| [yomiyasu/README.md](../../yomiyasu/README.md) | yomiyasu：AI が書いた日本語の推敲 |
| [yomiyasu/SKILL.md](../../yomiyasu/SKILL.md) | yomiyasu（同梱版の入口） |

### anatomy

| ファイル | 内容 |
|---|---|
| [anatomy/README.md](../../anatomy/README.md) | anatomy：触れる・動くアイソメトリックの模型の図 |
| [anatomy/SKILL.md](../../anatomy/SKILL.md) | anatomy（同梱版の入口） |

### anatomy-bio
| ファイル | 内容 |
| [anatomy-bio/CHANGELOG.md](../../anatomy-bio/CHANGELOG.md) | 変更履歴 |
|---|---|
| [anatomy-bio/DESIGN.md](../../anatomy-bio/DESIGN.md) | anatomy-bio 設計書（v0.4・2026-11-04） |
| [anatomy-bio/LICENSES.md](../../anatomy-bio/LICENSES.md) | 基盤モデルの台帳（出典と許可） |
| [anatomy-bio/README.md](../../anatomy-bio/README.md) | anatomy-bio：人体マネキンと血管網で生体センシングを見せる |
| [anatomy-bio/SKILL.md](../../anatomy-bio/SKILL.md) | anatomy-bio |
| [anatomy-bio/references/places-cameras.md](../../anatomy-bio/references/places-cameras.md)・[pipeline.md](../../anatomy-bio/references/pipeline.md)・[page-ops.md](../../anatomy-bio/references/page-ops.md) | anatomy-bio の細部（SKILL.md から移した）：場所とカメラ／しくみ（パイプライン）・車室の寸法・姿勢や場所を足す／拡大縮小・組織の図へのつなぎ・静止画と動画 |
| [anatomy-bio/references/design-callouts.md](../../anatomy-bio/references/design-callouts.md) | anatomy-bio 設計書：コールアウト（§3.10） |

### bio-micro

| ファイル | 内容 |
| [bio-micro/CHANGELOG.md](../../bio-micro/CHANGELOG.md) | 変更履歴 |
|---|---|
| [bio-micro/LICENSES.md](../../bio-micro/LICENSES.md) | bio-micro の素材と出典 |
| [bio-micro/README.md](../../bio-micro/README.md) | bio-micro：組織と光（PPG・SpO2・rPPG）を断面と光子の道で見せる |
| [bio-micro/SKILL.md](../../bio-micro/SKILL.md) | bio-micro |
| [bio-micro/scripts/copy.md](../../bio-micro/scripts/copy.md) | 指先の SpO2（説明） |

### brain-bio

| ファイル | 内容 |
| [brain-bio/CHANGELOG.md](../../brain-bio/CHANGELOG.md) | 変更履歴 |
|---|---|
| [brain-bio/LICENSES.md](../../brain-bio/LICENSES.md) | brain-bio の素材と許可 |
| [brain-bio/README.md](../../brain-bio/README.md) | brain-bio：141 部位の回せる 3D の脳（部位・働き・病変の広がり） |
| [brain-bio/SKILL.md](../../brain-bio/SKILL.md) | brain-bio |

### nn-arch
| ファイル | 内容 |
|---|---|
| [nn-arch/CHANGES.md](../../nn-arch/CHANGES.md) | nn-arch の 3D の拡張（2026-12-02、ka の決定「全部取り込む」） |
| [nn-arch/README.md](../../nn-arch/README.md) | nn-arch：AI モデルの構造を層の直方体で描く |
| [nn-arch/SKILL.md](../../nn-arch/SKILL.md) | nn-arch |
| [nn-arch/references/definition.md](../../nn-arch/references/definition.md)・[attention-arcs.md](../../nn-arch/references/attention-arcs.md)・[example-rppg.md](../../nn-arch/references/example-rppg.md) | nn-arch の細部（SKILL.md から移した）：定義（JSON）・入出力の中身・3D の拡張・読みやすさ・プリセット／注意の重みの弧／作例（顔の rPPG） |
| [nn-arch/copy.md](../../nn-arch/copy.md) | HINT |
| [nn-arch/material.md](../../nn-arch/material.md) | material.md |

### diagram-design

| ファイル | 内容 |
|---|---|
| [diagram-design/README.md](../../diagram-design/README.md) | diagram-design：構造図 30 種以上（アーキテクチャ・シーケンス・状態遷移など） |
| [diagram-design/SKILL.md](../../diagram-design/SKILL.md) | diagram-design（同梱版の入口） |

### design-to-motion・result-movie
| ファイル | 内容 |
|---|---|
| [design-to-motion/README.md](../../design-to-motion/README.md) | design-to-motion：静止デザインを動かして MP4・GIF に |
| [design-to-motion/SKILL.md](../../design-to-motion/SKILL.md) | design-to-motion（同梱版の入口） |
| [result-movie/README.md](../../result-movie/README.md)・[SKILL.md](../../result-movie/SKILL.md)・[references/script-parts.md](../../result-movie/references/script-parts.md) | result-movie：検証結果の説明動画（手順・記録の決まり・場面の型・検査／台本の書き方と部品の一覧） |

### scipilot-figure

| ファイル | 内容 |
|---|---|
| [scipilot-figure/README.md](../../scipilot-figure/README.md) | scipilot-figure：データ図の選び方・論文の規格・描いた後の検査 |
| [scipilot-figure/SKILL.md](../../scipilot-figure/SKILL.md) | scipilot-figure（他者作の入口） |

### plot-atlas

| ファイル | 内容 |
|---|---|
| [plot-atlas/README.md](../../plot-atlas/README.md) | plot-atlas：言いたいことから結果の図の型を選ぶ |
| [plot-atlas/SKILL.md](../../plot-atlas/SKILL.md) | plot-atlas（他者作の入口） |

### experiment-atlas

| ファイル | 内容 |
|---|---|
| [experiment-atlas/README.md](../../experiment-atlas/README.md) | experiment-atlas：主張ごとの反証条件と対照を決める |
| [experiment-atlas/SKILL.md](../../experiment-atlas/SKILL.md) | experiment-atlas（他者作の入口） |

### story-atlas

| ファイル | 内容 |
|---|---|
| [story-atlas/README.md](../../story-atlas/README.md) | story-atlas：語りの型（seems → really）を選ぶ |
| [story-atlas/SKILL.md](../../story-atlas/SKILL.md) | story-atlas（他者作の入口） |

### landing-page-design

| ファイル | 内容 |
|---|---|
| [landing-page-design/README.md](../../landing-page-design/README.md) | landing-page-design：コンバージョンを狙う LP の構成とコピー |
| [landing-page-design/SKILL.md](../../landing-page-design/SKILL.md) | landing-page-design（同梱版の入口） |

### motionsites-web-builder

| ファイル | 内容 |
|---|---|
| [motionsites-web-builder/README.md](../../motionsites-web-builder/README.md) | motionsites-web-builder：映像つきのシネマティックな LP |
| [motionsites-web-builder/SKILL.md](../../motionsites-web-builder/SKILL.md) | motionsites-web-builder（同梱版の入口） |
