# 部品庫（parts）の一覧

ka が既存のアーティファクトに「good」の印を付けた部品だけを集めた（2026-12-03 の印。一覧の元は `/mnt/project-files/skill-fixes/good-parts/ka_marks_2026-12-03.md`）。Claude が自分で良し悪しを選んだものは入れていない。印の無いものも入れていない。Claude は自分の判断で部品を足さない。bad と直してほしいというコメントは `AVOID.md` にある。

## 使い方

1. **作る前にここを引く。** 作りたい物の節（下の一覧）を開き、似た部品を探す。
2. **似た部品があれば、それをベースにする。** `parts/<部品>/README.md` の「生成元」と「作り直す手順」をたどり、フォルダの定義ファイル（JSON・md・py・js）を写して、「ベースにして変えてよい所」だけを変える。「印が付いた所」は崩さない。
3. **3D・生体の図は、ゼロから作らない。** 必ず「回せる 3D のページ」か「入口の絵・挿絵」の部品から始める。3D にするかは、先に `AVOID.md` の 1 で判断する。
4. 作る前に `AVOID.md` を読み、同じ失敗をしない。
5. 重い画像・glb・base64 はここに無い。生成元のスキル（brain-bio・anatomy-bio・bio-micro・nn-arch・kit/scene3d など）のアセットを使う。

印の場所・生成元・作り直すコマンド・変えてよい所は、各部品の README にある。README の URL は持ち主だけが開ける private の公開物。元のフォルダ（`/mnt/project-files/…`）は作ったときの作業場所で、スキルの zip には入っていない。部品フォルダの写しを正として使い、元が読めるときは元と見比べる。

部品の数：39（12/3 05:00 の印で k7・k8 の入口の絵の 2 つを足した）。1 つの部品は 2 つの節まで載せた。

状態の見方：

- `動く`：作り直すスクリプトか定義ファイルが、このリポジトリ（部品のフォルダか生成元のスキル）にある。パスの書き換えや材料のデータが要ることはある。
- `説明だけ`：README に作り方の説明しかなく、そのまま動く元がリポジトリに無い。元のスクリプトの切り出し（単体では動かない）だけの物も入れた。

節：核の図／入口の絵・挿絵／回せる 3D のページ／つまみで動く部品／データの図・プロット／数値の読み出し・表／スライドの型・並べ方／文章の型・表現の技／トーン（表紙の見本）。

## 核の図（論文・概念の中心の図）

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [意識が途切れる原因の分け方](syncope-cause-tree/README.md) | 原因を枝に分け、割合を添える図 | 動く |
| [1 つの映像が 3 本に分かれる流れ／4 つの信号の時間軸](syncope-video-signals/README.md) | 処理の分かれ方と、同じ時間軸に並べた信号 | 動く |
| [脈波の特徴（立ち上がり・山・切痕）](ppg-parts-figure/README.md) | 1 拍の波形に特徴の名前を書き込む図 | 動く |
| [k2 PTT：時間の区切りと PAT＝PEP＋PTT](k2-ptt/README.md) | 1 本の時間軸に区間を並べる図と式 | 説明だけ |
| [k6 CNN：全結合と畳み込み](k6-cnn/README.md) | 2 つの考え方を左右に並べて比べる図 | 動く |
| [k7 注意の計算の図と式](k7-attention/README.md) | Q・K・V の行列の計算を順に並べる図 | 動く |
| [k8 Kalman：概念図・分布の図](k8-kalman/README.md) | 予測で広がり、観測で縮む分布の図 | 説明だけ |
| [k9 SLAM：不確かさの楕円](k9-slam/README.md) | 推定の不確かさが育ち、縮む様子を 1 枚に | 説明だけ |
| [k14 Hubel–Wiesel：受容野](k14-hubel-wiesel/README.md) | 小さな要素が集まって新しい形になる筋道 | 動く |
| [前提の地図](premise-map/README.md) | 結論から逆にたどって前提を並べる下書きの図 | 説明だけ |

## 入口の絵・挿絵

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [入口の挿絵（3D の場面を撮った絵）](entry-scene-illust/README.md) | 全体の場面 → 部位 → 中身の順の入口の絵 | 動く |
| [NHK 風の入口の絵の共通部品](nhk-entry-scene/README.md) | 暗い背景・X 線風・弱いブルームの入口の絵 <img src="nhk-entry-scene/samples/k1_s1.jpg" width="120"> | 動く |
| [k6 の入口：LeNet-5 風の nn-arch 3D](k6-lenet-entry/README.md) | 画像の CNN の流れを 1 枚の 3D の絵に | 動く |
| [k14 の入口：視覚の経路を光らせた脳](k14-brain-entry/README.md) | 脳の部位を光らせた絵（次は回せる版に） | 動く |
| [k7 の入口：注意の弧＋論文の図 1](k7-attention-entry/README.md) | 語の列の注意を一目で見せる（3D にしない） | 動く |
| [k8 の入口：3D と式を引き出し線で 1 枚に](k8-kalman-entry/README.md) | 3D の場面と式のつながりを 1 枚に（汎用の型） | 動く |

## 回せる 3D のページ

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [回せる 3D の脳と右の解説の欄](brain-viewer/README.md) | 脳の部位の解説ツアー、病気の進み方 | 動く |
| [体と脳を 1 画面で：倒れ込むまで](bodybrain-syncope/README.md) | 人体と脳を時間のつまみで一緒に動かす（埋め込める） | 動く |
| [MS-PTT 人体モデル](ms-ptt-body/README.md) | 人体・血流の拡大・PAT/PTT の読み値を 1 ページに | 動く |
| [組織の光（指先・手首・顔）](tissue-light/README.md) | 組織の断面と光の通り道、波形と校正の曲線 | 動く |
| [AI モデルの構造図](nn-arch-viewer/README.md) | 層を直方体で並べた回せる構造図 | 動く |
| [顔の rPPG の推論](rppg-inference/README.md) | 顔の ROI から推論した脈波までを順に見せる | 動く |
| [運転席と DMS カメラの位置](dms-cabin-3d/README.md) | 車室のカメラと顔の位置関係（スライドに埋め込む） | 動く |

## つまみで動く部品

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [k1 Pan–Tompkins：式・各段の波形・動く部品](k1-pan-tompkins/README.md) | 式と記号の表、雑音のつまみで変わる検出 | 説明だけ |
| [k4 Hodgkin–Huxley：ゲート変数と動く部品](k4-hodgkin-huxley/README.md) | つまみ・読み値・「何を見るか」の 1 行の組 | 説明だけ |
| [k6 CNN：動く部品](k6-cnn/README.md) | 位置をずらすと答えが変わる学習済みの部品 | 動く |
| [k8 Kalman：つまみ・比較の図・数値](k8-kalman/README.md) | つまみ → 図 → RMSE の比較の 1 ブロック | 説明だけ |
| [k13 Lorenz：軌道と動く部品](k13-lorenz/README.md) | 初期値の差で分かれる 2 つの軌道と再生 | 説明だけ |
| [顔の rPPG の推論](rppg-inference/README.md) | 脈拍・頭の動き・照明のつまみで推論が変わる | 動く |

## データの図・プロット

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [1 人の実データの図](dataplots-realdata/README.md) | 統計の前に 1 人の生データを 3 枚で見せる | 動く |
| [v5 報告の図をそのまま使う](v5-report-figs/README.md) | 材料の図を描き直さず、図番号を添えて貼る | 説明だけ |
| [k3 Bland–Altman：散布図・差・BA 図](k3-bland-altman/README.md) | 相関と一致の違い、2 つの測り方の一致 | 説明だけ |
| [k1 Pan–Tompkins：各段の波形](k1-pan-tompkins/README.md) | 処理の段ごとに波形を縦に並べる図 | 説明だけ |
| [k4 Hodgkin–Huxley：ゲート変数](k4-hodgkin-huxley/README.md) | 4 つのグラフを同じ時間軸で並べる | 説明だけ |
| [k9 SLAM：不確かさの楕円](k9-slam/README.md) | シミュレーションの経過を 1 枚に並べる | 説明だけ |
| [k13 Lorenz：X の時間変化と軌道](k13-lorenz/README.md) | 時間変化と X–Z 平面の軌道を並べる | 説明だけ |

## 数値の読み出し・表

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [数値の読み取り（大きな数字・左右の数値）](readout-numbers/README.md) | 数値を大きく、横に単位、下に何の値か | 動く |
| [図＋番号の丸＋読み取り 3（evidence）](evidence-readouts/README.md) | 図の上の番号と、言えることを 3 つ対応させる | 動く |
| [論文の一覧の表（索引表）](papers-index-table/README.md) | 横の罫だけの表。1 行に 1 本を並べる | 動く |

## スライドの型・並べ方

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [スライドの表紙の題](slide-title-cover/README.md) | 表紙の題の 1 行（副題は bad） | 動く |
| [アイコンのカードを矢印でつなぐ流れ](pipeline-icon-cards/README.md) | 処理の段をアイコンのカードで 1 段ずつ出す | 動く |
| [挿絵と図を矢印でつなぐ 4 段の流れ](flow-step-illust/README.md) | 挿絵と図を段にして 1 段ずつ出す | 動く |
| [変更前・変更後を左右に並べる](before-after-pair/README.md) | 同じ大きさの 2 枚を左右に置いて比べる | 動く |
| [図＋番号の丸＋読み取り 3（evidence）](evidence-readouts/README.md) | 図と読み取りを並べるスライドの配置 | 動く |
| [論文の一覧の表（索引表）](papers-index-table/README.md) | 索引表のスライド（`pattern: table`） | 動く |

## 文章の型・表現の技

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [表現の技（打ち消し線・蛍光ペン・言葉の札・図の部品）](expression-moves/README.md) | 技ごとの使う場所と回数 | 動く |
| [「どの図も同じ文法」の節](same-grammar-section/README.md) | 作例を並べ、共通の決まりを 3 つ挙げる節 | 説明だけ |

## トーン（表紙の見本）

| 部品 | 何に使えるか | 状態 |
|---|---|---|
| [同じ表紙を 4 つのトーンで並べる](tone-covers/README.md) | 下書きでトーンを選んでもらう見本 | 動く |
| [表現の技（トーン × 技）](expression-moves/README.md) | トーンを変えても同じ技が顔を変えて効く | 動く |

## 分野（印が付いた資料）から引く

各 README の「分野」の行と同じ分け方。

| 分野 | 部品のフォルダ |
|---|---|
| 1. 論文解説 | `papers-index-table`・`k1-pan-tompkins`・`k2-ptt`・`k3-bland-altman`・`k4-hodgkin-huxley`・`k6-cnn`・`k7-attention`・`k7-attention-entry`・`k8-kalman`・`k8-kalman-entry`・`k9-slam`・`k13-lorenz`・`k14-hubel-wiesel` |
| 2. 血圧推定 v5 | `dataplots-realdata`・`v5-report-figs`・`readout-numbers`・`before-after-pair`・`evidence-readouts`・`premise-map`・`expression-moves`・`tone-covers`・`same-grammar-section` |
| 3. 運転中の意識障害 | `syncope-cause-tree`・`syncope-video-signals`・`slide-title-cover`・`pipeline-icon-cards` |
| 4. 3D・生体の図 | `brain-viewer`・`bodybrain-syncope`・`ms-ptt-body`・`tissue-light`・`nn-arch-viewer`・`rppg-inference`・`dms-cabin-3d`・`entry-scene-illust`・`nhk-entry-scene`・`k6-lenet-entry`・`k14-brain-entry`・`ppg-parts-figure`・`flow-step-illust` |

## まとめ方と照合のメモ

- 同じ生成元の物は 1 つの部品にまとめた。まとめた印と使われた場所は、各 README の「ka の印」と「ほかで使われた場所」にある。
- 見本スライドの 3 枚目の画像 2 枚は、`flow-step-illust` と `entry-scene-illust` の両方に書いた。印は 1 回だけ数える。
- 生成元が見つからない物（`v5-report-figs`・`premise-map`・`same-grammar-section`）と、記録が欠けている物（`ms-ptt-body` の `--places`、`flow-step-illust` の svg 図 em136l4i）は、各 README の「生成元」と「注意」に書いた。
- 論文解説スライド（J5wq…）のコメントは 10 件：2・5・6・9 枚目の全体、画像 4 枚（図 4・図 7・図 16・図 20）、文 2 つ（PAT＝PEP＋PTT、FFT の読み取り）。一覧の元（ka_marks）の「表紙」に当たるコメントは見つからなかった（2 枚目の索引表を表紙と数えた可能性）。ここでは表紙を部品にしていない。
- 論文レポートの 12/2 のコメント（k1・k2・k8 の入口の絵を 3D にしてほしい、など）は今回の印の範囲（12/3）の外なので、部品の基準にしていない。
