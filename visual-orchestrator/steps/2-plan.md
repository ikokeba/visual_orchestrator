# 手順 2　骨格（絵コンテ・下書き）を見せて、了承をもらう

**このファイルを読むとき**：brief.yaml が `node kit/brief.mjs brief.yaml` で「通った」の後。図を作り込む前。
**次のファイル**：了承をもらい `plan.approved: yes | asked` にしたら [3-figures.md](3-figures.md)。

コマンドの `kit/` は visual-orchestrator のフォルダの中。brief.yaml が通っていなければ [1-hearing.md](1-hearing.md) に戻る。

## 2-0. 読むもの（当てはまる行だけ）

| 場合 | 読むファイル |
|---|---|
| いつも | [../references/rich-defaults.md](../references/rich-defaults.md)（既定の組）、[../references/figure-craft.md](../references/figure-craft.md)（原理の拡大図・チープさを避ける・形の手がかり）、[../references/entry-and-realdata.md](../references/entry-and-realdata.md)（必ず入れる図の行）、[../parts/INDEX.md](../parts/INDEX.md)・[../parts/AVOID.md](../parts/AVOID.md)、[../references/recipes.md](../references/recipes.md)（用途の工程） |
| 論文・概念・手法の紹介 | [../references/policy-paper-intro.md](../references/policy-paper-intro.md)（方針 A） |
| 自分たちの実験結果の説明 | [../references/policy-experiment-report.md](../references/policy-experiment-report.md)（方針 B）、[../references/experiment-plot-checklist.md](../references/experiment-plot-checklist.md) |
| 資料（page・both） | [../../motion-visual-handbook/references/draft.md](../../motion-visual-handbook/references/draft.md)（下書きの枠）、[interview.md](../../motion-visual-handbook/references/interview.md) の 3（図の一覧の列と、3D の細部の選択肢） |
| 説明動画（video） | [../references/explain-video.md](../references/explain-video.md)（場面の一覧と並べ方、正しさの決まり、検査） |
| スライド（slides・both） | [../kit/slides/README.md](../kit/slides/README.md)（原稿の書き方・聞き取りシートと骨格）、[../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)（配置の型） |

## 2-1. 使えるスキルと方針を決める

1. Skill の一覧に、使いたいスキルがあるかを見る。無いものは代わりの方法で進め、報告に書く（[../references/dimensions-fallbacks.md](../references/dimensions-fallbacks.md) §6）。
2. 方針を選ぶ。論文・概念・手法の紹介は方針 A、自分たちの実験結果の説明は方針 B（要約版＋全量版、plot を多数）。両方なら、紹介の部は A、結果の部は B。
3. 部品庫を先に引く。zip 版でフォルダに `_bundle.tar.gz` があるときは、そのフォルダで `tar xzf _bundle.tar.gz` と展開してから使う（一覧は `BUNDLED.md`）。

## 2-2. 図の一覧を作る

図を入れる場所を全部洗い出し、1 枚の表にする。どの列も推奨で埋めておく。

| 列 | 中身 |
|---|---|
| 場所 | 節・項目、またはスライドの何枚目か |
| 示すこと | その場所の主張から、図で伝えること 1 つ |
| 形 | 担当のスキルと種類（下の表）。例「slide-patterns・flow」「diagram-design・ガント」「kit/dataplots・fig_cases」 |
| 使う部品・見本・素材 | parts のフォルダ名、材料の図の番号、使うアセット。**無ければ「無い」と書く** |
| 形の手がかり | 自作の 3D の器具・小道具の形の元（利用者の写真・材料の図・部品庫や SimReady の物）。**無ければ「無い」と書く**（figure-craft.md §5） |
| 動き・操作 | 静止／自動で動く／触って動かす |
| 置き方 | 本文の横（左・右）／全幅／スライドの位置 |

- **核の図の見本を先に見る**：[../samples/core/](../samples/README.md) の 4 枚を Read で開いてから、核の図の行を書く。
- **似た論文の図を 3 枚まで探す**：核の図が仕組み・流れの図なら、`python3 kit/figref/figref.py find 英語の語 …` で探し、`look` で見て、配置だけを借りる。使った図の ID と借りる 1 点を「使う部品・見本・素材」の列に書く。合う図が無ければ「見本：無し」と書いて進む。見てよいのはこの索引の図（CC BY）だけで、画像は載せない・残さない（[../kit/figref/README.md](../kit/figref/README.md)）。
- **必ず入れる行**：冒頭の核の図（スライドは表紙の次、資料はリードのすぐ下。rich-defaults.md §0）。対象が生体・ロボット・実空間・物体・物理現象なら入口の図。測定・推定・シミュレーションの結果を扱うなら実データの図（個別 → 分布 → 統計の順。entry-and-realdata.md）。
- **リッチな既定の組**（rich-defaults.md §2：動く図・操作できる図・3D で分かりやすくなる対象の 3D・印刷用の静止画）は、別には問わず、この一覧に推奨として書く。利用者が減らすと言った物だけ外す。
- **材料の図**は全部を一覧に載せ、どこで使うかを書く。使わない図には理由を書く。
- **3D** は、[../parts/AVOID.md](../parts/AVOID.md) の 1 の判断を通る物だけ。知らない人が一目で概要が分かる絵にならないなら、3D にしない（論文の図を出典つきで引用してもよい）。
  - 3D にする理由は **配置**（物と物の位置・距離・向き）・**形**（立体の形そのもの）・**体**（体のどこに付けるか・どこを通るか）のどれか。一覧の 3D の行に理由を書き、了承をもらったら brief.yaml の `content.three_d` に `使う：配置` のように書く（出どころは asked）。どれにも当たらなければ 2D の図にする。
  - 原稿に 3D（`kind=3d`・核の図の hero）があるのに `content.three_d` が「使う：理由」でないと、組み立ての 0 番（brief.mjs）で止まる。
  - 核の図の枚に 3D の絵 1 枚だけを置かない。名札・式・結果の箱・グラフを部品で置いて 3D と結ぶ（AVOID.md 2。部品が 2 個未満だと layoutcheck が止める）。
  - 核の図の 3D には、変化そのものを描いた拡大図を添える。一覧の核の図の行に「拡大図：何と何を並べ、何が変わるか」を書く（figure-craft.md §1。新しい資料は拡大図が無いと組み立てで止まる）。
- **形の手がかりが「無い」自作の器具**（bob の器具・手で組む小道具）は、推測で作らない。一覧の後で、利用者に実物の写真（サンプル画像）を 1 問で頼む（figure-craft.md §5）。
- 部品・見本・素材が「無い」図は、表の後で 1 つずつ聞く。選択肢の例：SimReady の別の物・小道具の一覧から近い物・材料や論文の図を引用する・作る（作ったら報告と出典の帯に書く）。推奨を付けるが、自作を黙って選ばない。
- 3D の細部（人を置くか・血管・強調する物・寸法を出すか・SimReady で置き換える物）は、一覧の列に推奨で書いて見せる。細部の選択肢は interview.md の 3-4。

## 2-3. 形を選ぶ（スキルの使い分け）

| スキル | 担当 | 主な出力 |
|---|---|---|
| slide-patterns | スライドの配置の型 20（根拠の型 11：`scene`・`case` など。込んだ図の型 9：`org`・`squads`・`kpitree`・`portfolio`・`roadmap`・`swimlane`・`layers`・`asistobe`・`graph`）と出典の帯 | 箱・線・表で組んだスライド |
| diagram-design | 構造図（アーキテクチャ・シーケンス・状態遷移・ループ・ガントなど） | HTML・SVG・PNG |
| anatomy | 物理的な模型として見せるアイソメの図。触れる・動く | 1 図 1 ページの HTML、A4 PDF |
| anatomy-bio | 生体センシングの全身。人体・血管・脈の到着時刻・場所とカメラの視野 | 回せるページ、論文・特許・図版の静止画 |
| brain-bio | 脳の部位と働き・病気の進み方（142 部位の 3D の脳） | 回せるページ、挿絵、静止画 |
| bio-micro | 組織と光（指先の SpO2・手首の PPG・顔の rPPG） | 回せるページ、静止画 |
| nn-arch | AI モデルの層の構成（1 つの JSON の定義から） | 回せるページ、静止画 |
| kit/scene3d | 機器・部屋・車の配置。人は anatomy-bio の人体で置く | 回せるページ |
| kit/scene3d ＋ dataplots の indoor.py・robot.py・camera.py | オフィス・教室・空調・カメラの配置・卓上ロボット。同じ部屋の定義から 3D・平面図・分布の地図・カメラの写る範囲を作る（選び方は [../references/indoor-robot.md](../references/indoor-robot.md)） | 回せるページ・PNG・操作版 |
| kit/dataplots | 1 例の生データ・個別の例・誤差の分布（論文の図）と操作版 | PNG・PDF・操作版の HTML と JSON（スライドは JSON を `chart` で読み、編集できるグラフにする） |
| kit/mathplot.js | 式とグラフ（dataviz の作法） | 操作できるグラフ |
| plot-atlas・scipilot-figure | 結果の図の形を、言いたいことの 1 文から選ぶ。描いた後の 3 層の検査 | 図の形と検査の結果 |
| experiment-atlas・story-atlas | 主張ごとの反証の条件と対照、冒頭の語りの案 | 表と語りの案 |
| visual-tones | トーンと表現の技（人形グラフ・路線図・拡大鏡・注記・打ち消し線・蛍光ペン） | トーンを当てたページ、技の図 |
| landing-page-design → motionsites-web-builder | 売る・惹きつけるページ | 1 枚の index.html |
| design-to-motion | 静止デザインを動かして書き出す | MP4・GIF |
| [explain-video.md](../references/explain-video.md)（説明書） | 結果やしくみを、場面を並べて説明する動画。絵は上のスキルで作る | MP4 |

- 構造（何がどうつながり、どの順か）は slide-patterns の型か diagram-design。現象（どこで・どう見え、動くと何が起きるか）は anatomy。
- 生体の全身は anatomy-bio、脳は brain-bio、組織と光は bio-micro。AI モデルの層は nn-arch。
- 対象の入口の絵は anatomy-bio・brain-bio・scene3d・bio-micro・anatomy の挿絵（[../kit/illust.md](../kit/illust.md)）。
- 数値のグラフは kit/mathplot.js、論文の図は kit/dataplots。図の形は、描く前に言いたいことの 1 文から plot-atlas・scipilot-figure で選ぶ（[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md) §8〜§10）。色・題・字は FIGURE_RULES を優先する。
- スライドの構造・流れ・比べる図は、型で箱・線・表を別々の要素として組む。1 枚の画像にしない。

## 2-4. 骨格を組む

文章は推奨で書いてよい。題は「対象＋文書の種類」、副題は付けない。原稿の front matter の `style:` には brief.yaml の `voice.style` と同じ値を書く。専門度（`reader.expertise`）は原稿の `audience:` と配下のスキル（brain-bio の深さなど）に渡す。前提の地図（handbook の design-defaults.md §2b）を作り、前置きの量・図の中身・細かさを読み手の段に合わせる。

**スライド（slides・both）**：`slides.md` を書き、図の場所に灰色の箱を置く。

```markdown
## 車内のカメラ 1 台で、顔の向きを測る
<!-- todo: 入口の図（車室の 3D） | parts/dms-cabin-3d -->
<!-- todo#chart: 角度の時系列 | 無い | 520,180,700,420 -->
```

```bash
python3 kit/slides/make.py slides.md --skeleton   # slides.skeleton.html ができる。todo の箱の数を知らせる
```

**資料（page・both）**：handbook の draft.md の形で下書き（`draft.md`）を書く。図の指定には、図ごとに使うスキルと種類、使う部品（無ければ「無い」）、イメージを書く。続けて、題・リード・見出し・概要表だけの `source.md` を書き、図の場所は仮の枠にして、試しに組む。

```bash
node <motion-visual-handbook>/scripts/make.mjs 作業フォルダ --draft   # 台帳に登録せず、撮影もしない
```

**説明動画（video）**：explain-video.md §3 の場面の一覧を `storyboard.md` に書き、図の場所は灰色の箱のままで見せる。

**トーンを表紙で選ぶとき**（手順 1 で「表紙を見て決めたい」）：本物の題で 3 案の表紙を撮って並べる（visual-tones §4）。

## 2-5. 見せて、1 回で了承をもらう

1. 見せるもの：骨格（slides.skeleton.html か、試しに組んだ資料と draft.md）、図の一覧、`node kit/brief.mjs brief.yaml --print` の表。
2. 聞くのは 1 問。「この骨格で進める (推奨)」「直す点を伝える」「構成から考え直す」。
3. 直したい図と、推奨に自信が持てない図（示すことが 2 通りに取れる・形の候補が拮抗する）だけを、1 問ずつ深く聞く（資料は interview.md の 3-3）。迷いの無い図まで聞かない。直しが来たら、骨格を直して 1 からやり直す。
4. 了承をもらったら、brief.yaml を `plan.approved: yes | asked` に書き換え、本番の関所を確かめる。

```bash
node kit/brief.mjs brief.yaml --stage build   # 「通った」が出れば次へ
```

了承の前に、本番の図・本文・外部の図を作り込まない。了承した図の指定を変えたくなったら、先に利用者に伝える。

次は [steps/3-figures.md](3-figures.md)
