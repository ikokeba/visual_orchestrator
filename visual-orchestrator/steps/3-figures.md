# 手順 3　図：灰色の箱を、部品から組んだ図に置き換える

**このファイルを読むとき**：骨格の了承をもらい、brief.yaml が `plan.approved: yes | asked` になった後。
**次のファイル**：todo の箱が 0 になったら [4-build.md](4-build.md)。

コマンドの `kit/` は visual-orchestrator のフォルダの中。始める前に `node kit/brief.mjs brief.yaml --stage build` が「通った」になるかを確かめる。止まるなら [2-plan.md](2-plan.md) に戻る。

## 3-0. 読むもの（当てはまる行だけ）

| 場合 | 読むファイル |
|---|---|
| いつも | [../references/figure-craft.md](../references/figure-craft.md)（拡大図・濃さの 4 段・チープに見える癖・形の手がかり）、[../parts/INDEX.md](../parts/INDEX.md)・[../parts/AVOID.md](../parts/AVOID.md)、[../references/parts-library.md](../references/parts-library.md)、[../references/common-rules.md](../references/common-rules.md) §3 |
| 核の図（論文・仕組み） | [../kit/corefig/README.md](../kit/corefig/README.md)（JSON を書けば見本の形の 1 枚。重なり・小さい字で止まる。スライドでは同じ JSON を `<!-- corefig: … -->` で部品に分けて置く：§6） |
| 入口の絵・実データの図 | [../references/entry-and-realdata.md](../references/entry-and-realdata.md)、[../kit/illust.md](../kit/illust.md) |
| データの図・式とグラフ | [../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md)、[../kit/dataplots/README.md](../kit/dataplots/README.md)、[../references/math-graphs.md](../references/math-graphs.md) |
| スライドの図 | [../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)、[../kit/slides/README.md](../kit/slides/README.md)（絵で語る・図を入れる 3 つの道） |
| 資料の図 | [../../motion-visual-handbook/references/figures-and-motion.md](../../motion-visual-handbook/references/figures-and-motion.md)、[../../motion-visual-handbook/references/external-skills.md](../../motion-visual-handbook/references/external-skills.md) |
| 3D の配置 | [../kit/scene3d/README.md](../kit/scene3d/README.md)、[../kit/simready/README.md](../kit/simready/README.md) |
| オフィス・教室・空調・カメラの配置・卓上ロボット（3D・平面図・分布・評価） | [../references/indoor-robot.md](../references/indoor-robot.md) |
| 表現の技 | [../../visual-tones/SKILL.md](../../visual-tones/SKILL.md) |

## 3-1. 決まり

- **了承した図の一覧のとおりに作る。** 1 つの todo の箱を、一覧の「形」と「使う部品」の列どおりの図 1 つに置き換える。形や部品を変えたくなったら、作る前に利用者に伝えて聞く。
- **部品庫から始める。** 一覧に parts のフォルダがあれば、その README の「生成元」と「作り直す手順」をたどる。定義ファイル（JSON・md・py・js）を写し、「ベースにして変えてよい所」だけを変える。「印が付いた所」は崩さない。
- **部品に分けて置く。** 図は、箱・線・文字・挿絵・グラフを別々の要素にする。1 枚の大きな画像にして真ん中に置かない。利用者が編集画面で 1 つずつ動かせるようにする。大きく置く画像・図・embed には種類（`kind=photo`・`3d`・`plot`・`illust`）を書く。種類が無い大きな 1 枚絵と、核の図・構造の型の枚の大きな挿絵は、組み立てで止まる（下書きでも）。種類の無い大きな図（fig）は、組み立てで箱・線・文字に分かれる（make.py の 2s）。**軸のあるグラフは画像にせず `<!-- chart: 名前.chart.json -->` で置く**（値・色・軸を編集画面で直せ、PPTX では本物のグラフになる。kit/dataplots の操作版の JSON もそのまま読める。kit/slides/CHART.md「編集できるグラフ」）。画像のグラフは注意が出て、plan.rules が 2026-12-21 以降の資料では止まる。論文の図など材料の図をそのまま使うときだけ、画像に `| kind=plot | keep=理由` を書く。
- **体の反応・しくみの連鎖は、「どこで」と「何番目に」の両方が分かる図にする。** 体の絵の上に番号を振り（①→②→③）、同じ番号の段を横に並べて、それぞれの段で何が起きるかを 1 行で書く。箱と矢印だけ、体の絵だけ、のどちらか一方で済ませない。
- **材料の図を使う。** 材料（レポート・論文・仕様書・README）に図やグラフがあれば、その図を流用するか、同じデータで描き直す。スキルの部品で作る図は、概念や読み方の説明に回す。
- **核の図は灰色で先に組む。** 図の一覧に書いた見本の配置（kit/figref。絵・文・色は写さない）から始め、色を付ける前に灰色だけで組み、主の流れと濃さの 4 段が読めるかを確かめてから色を付ける（figure-craft.md §2・§4）。
- **核の図の 3D には拡大図を添える。** 2 つの状態を同じ形で並べ、変化そのものを描く。corefig の塊 `zoom` で書くと、スライドでは部品に分かれて 1 つずつ動かせる（figure-craft.md §1、corefig README）。
- **見本を混ぜない。** 配下のスキルの見本（nn-arch の雛形、anatomy-bio の 9 つの場所、bio-micro の 3 つの題材、作例）を、依頼に無いまま入れない。成果物用のオプションで作る（nn-arch `--def`、anatomy-bio `--places`、bio-micro `--modes`）。`--samples` は試すときと見本帳だけ。

## 3-2. スライドの図（kit/slides）

原稿の `<!-- todo: … -->` を、次のどれかに書き換える。

| 図 | 原稿の書き方 |
|---|---|
| 構造・流れ・比べる図、核の図 | slide-patterns の型（`flow`・`matrix`・`roadmap`・`swimlane`・`layers`・`asistobe`・`graph` など）。込んだ図は kit/slides/diagrams.py の 9 つの型。矢印でつながる流れは `graph`（`- a → b → c` と書くか、Mermaid の flowchart をそのまま貼る。箱と結ぶ線に分かれて並ぶ） |
| 段を矢印でつなぐ流れ | `<!-- flow: step -->` と箇条書き（`- 名前 \| 挿絵か fig:名前`） |
| 並べて比べる | `<!-- cards -->` と箇条書き |
| 軸のあるグラフ | `<!-- chart#名前: 名前.chart.json \| x,y,w,h -->`（折れ線・散布・縦棒・横棒・ヒストグラム・区切りの帯。帯・基準の線・吹き出し・区域も定義に書く。書き方は [../kit/slides/CHART.md](../kit/slides/CHART.md)） |
| 登録した SVG の図 | `<!-- fig#名前: 図の名前 {値} \| x,y,w,h \| kind=plot -->`（値で形が決まる模式の波形など） |
| 挿絵・撮影した図 | `<!-- image#名前: path.png \| 代わりの文 \| x,y,w,h \| kind=illust -->`（写真は `photo`。材料の図のグラフをそのまま使うときだけ `plot \| keep=理由`） |
| 図と図を結ぶ線 | `<!-- link: body.e2 -> pat.ecg -->`。箱どうしは `<!-- link: a -> b \| arrow=end -->`（点を書かないと縁に付く。箱を動かすと線もついてくる。kit/slides の README「結ぶ線」） |
| 3D・操作版のページ | `<!-- embed: 場所 \| 名前 \| 静止画 \| kind=3d -->`（静止画は印刷と PDF に出る。グラフは embed にせず chart で置く） |

- 結論の 1 文を上の行に書き、本文は絵で語る。名札は配置と線で分からないときだけ、絵の上に 3 つまで。
- 番号の丸や読み取りの帯を全ページに付けない。結論を支える枚だけにする。
- 核の図の枚には `<!-- core -->` を付ける。

## 3-3. 資料の図（motion-visual-handbook）

- `figs.js` に `add("節id",[…])` で登録する。部品（figkit）はテンプレートにある。
- figkit で足りない図は、diagram-design・anatomy・anatomy-bio・bio-micro・nn-arch・scene3d に任せ、`scripts/embed.mjs` で差し込む（external-skills.md §11）。anatomy の模型は、作る前に枚数を 3 パターンで聞く（同 §11.2）。
- 冒頭の核の図は front matter の `hero` に `"core":true` を付ける。

## 3-4. 3D と入口の絵

- 3D は 3D のスキルで作る。手描きの SVG にしない。人体は anatomy-bio、脳は brain-bio、機器・部屋・車の配置は scene3d、AI モデルは nn-arch、皮膚と光は bio-micro、そのほかの装置は scene3d の小道具。人を置くときは必ず anatomy-bio の人体を使う。箱や円柱の人形は使わない。
- 灰色でのっぺりした人形・家具は作らない。部品庫の「回せる 3D のページ」「入口の絵・挿絵」と既存のアセットから組む。
- 3D の配置では、小道具を置く前に `python3 kit/simready/simready.py plan 配置.json` で候補を探す。SimReady に無い物は、ほかの CC BY 4.0 の形（Sketchfab・NIH 3D など）を `simready.py import` で取り込める（作者・題名・出どころが要る。kit/simready/README.md）。
- **形の手がかりの無い器具を作らない。** bob の器具は、隣に `<名前>.ref.json`（利用者の写真など）が無いと `render.sh` が止まる。写真をもらってから作る（figure-craft.md §5）。
- **アセットも部品も無い物を、それらしく自作して埋めない。** 骨格の時点で「無い」と書いた物は、了承した答え（引用する・近い物・作る）のとおりにする。ここで新たに無いと分かった物は、手を止めて 1 問で聞く。作ったときは、報告と出典の帯に書く。
- 3D は回せるまま置き（資料は iframe、スライドは `embed`）、開いた直後は主張の見える角度で止める。印刷と PDF 用の静止画（`kit/illust.mjs --width 2400`）を添える。

## 3-5. データの図

- kit/dataplots で描き、値は必ず計算する。`dataplots.save()` の `check(fig)` の注意を 0 にしてから使う。
- データの出どころは、材料の生データ → 材料の仕組み（シミュレータ・学習済みモデル）を回して作る → 合成（図と帯に「合成」と書く）の順。合成の図で数値の主張をしない。
- 例は誤差の順位で機械的に選び、選び方・ID・条件・n を出典の帯に書く。
- 描いた後は、FIGURE_RULES の 3 層の検査（§8〜§10）を通す。

## 3-6. 箱が残っていないかを確かめる

```bash
grep -c "<!-- *todo" slides.md   # 0 になるまで置き換える
```

資料は、draft.md の図の指定が全部 figs.js か外部の図になったかを見比べる。図の説明文と名札は、手順 4 の前に yomiyasu で推敲する。

次は [steps/4-build.md](4-build.md)
