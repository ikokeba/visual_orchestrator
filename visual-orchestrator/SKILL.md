---
name: "visual-orchestrator"
description: "LP、静止・動くサムネイル、動画、解説資料とそのインタラクティブ版、スライド／プレゼン（発表資料）、技術図版・ストア画像・告知素材、生体センシングの人体図と組織の図、AI モデルの構造図、数式とグラフを使う解説、論文・概念の紹介、実験結果の説明（プロットを多数付けた要約版と全量版）を、配下のビジュアル系スキルを順に指揮して作るときに使う。資料・スライド・図の依頼の入口で、motion-visual-handbook・slide-patterns などはここから呼ぶ。日本語の文章は必ず yomiyasu で推敲する。"
---

# visual-orchestrator

配下のビジュアル系スキル（§1 の表）を、用途に合わせて**どれを・どの順で・どこで止めて確認するか**を決めて動かす指揮役。自分では絵を描かず、各スキルの手順を呼び出してつなぐ。各スキルの見た目と決まりはそのまま尊重する。作った日本語の文章は、見せる前に必ず yomiyasu で推敲する（[common-rules.md](references/common-rules.md) §3.5）。

## 必読（読みこぼし防止。作り始める前に、該当する行のファイルを開く）

このファイルは入口で、細部は `references/` に分けてある（全ファイルの索引は [references/INDEX.md](references/INDEX.md)）。**「いつ何を読むか」の表のうち、いまの作業の行は必ず開いてから作る。** 節番号（§3.7 など）は分割後も同じ番号で各ファイルの見出しに残してある。

| 手順 | 必読ファイル |
|---|---|
| どの成果物でも最初 | [../feedback-store/SKILL.md](../feedback-store/SKILL.md)（利用者の直しから学んだ決まり。範囲の合う「必ず」は守る）、このファイルの「基本の考え方」「0. 最初にやること」、[references/common-rules.md](references/common-rules.md)（§3・§3.5）、[references/writing.md](references/writing.md)（文章）、[parts/INDEX.md](parts/INDEX.md)・[parts/AVOID.md](parts/AVOID.md)（部品庫） |
| 論文・概念・手法の紹介 | [references/policy-paper-intro.md](references/policy-paper-intro.md)（方針 A：入口は NHK 風、核の図は白地の技術文書型） |
| 実験結果の説明・解説 | [references/policy-experiment-report.md](references/policy-experiment-report.md)（方針 B）と [references/experiment-plot-checklist.md](references/experiment-plot-checklist.md) |
| 資料・スライド・解説ページ（対象が物理的／結果を扱う） | [references/entry-and-realdata.md](references/entry-and-realdata.md)（§3.7）、[kit/illust.md](kit/illust.md)、[kit/dataplots/FIGURE_RULES.md](kit/dataplots/FIGURE_RULES.md) |
| 用途の工程を決める | [references/recipes.md](references/recipes.md)（R1〜R10） |
| 式・グラフがある | [references/math-graphs.md](references/math-graphs.md)（§3.6） |
| 録画・書き出し・kit の部品・配布 | [references/capture-and-kit.md](references/capture-and-kit.md)（§4） |
| 寸法の確認・スキルが無いとき | [references/dimensions-fallbacks.md](references/dimensions-fallbacks.md)（§5・§6） |
| 最後（報告） | このファイルの「報告の形」 |

## 基本の考え方（すべての成果物に当てはめる）

**日本の伝統的な大企業（JTC）で通用する、誇張しない最高の UI/UX を、使う人と見る人の両方に届ける。** 資料・報告のページ、社内ツールと業務画面、スライドと配布物、3D と可視化のページのどれにも当てはめる。迷ったら、この考え方に照らして決める。「誇張しない」は言葉と数値の決まりで、見た目を 1 通りに固定する決まりではない。見た目は、場と読み手に合わせてトーンを選ぶ（visual-tones）。受け入れられやすい `standard` を推奨にし、下書きで違う 3 案の表紙を見せて資料ごとに選ぶ（motion-visual-handbook の design-defaults.md §2a）。どの資料も同じ顔にならないようにする。

- **見る人（読む・判断する人）**：誰が見るかは毎回聞く（部課長・決裁者、現場の担当者・技術者、役員・他部門、社外）。そのうえで次を守る。
  - 結論と根拠が、最初の画面で分かる。数値には単位・条件・出どころを添える。
  - 触らなくても要点が読める。操作する図も、開いた直後の見え方で主張が伝わる。
  - 画面に映す・転送する・印刷する、のどれでも崩れない。文字は縮んでも 10px を下回らない。色だけで区別しない。
  - 用語は初出で補う。前提を知らない人が途中から見ても、どこの何の話かが分かる。
- **使う人（作る・操作する人）**：
  - 少ない往復で作れる。聞くことは推奨案と見取り図を付けてまとめて聞く。前に覚えた答えは推奨案として示すだけにし、黙って当てはめない。文体・読み手・形（資料・スライド・両方）・専門度は毎回聞く。
  - 操作する部品は 1 画面に収め、どのページでも同じ位置と見た目にする。既定のままで迷わず使える。
  - 直しやすい。定義（JSON・front matter）を変えれば図が変わり、1 コマンドで組み立てと検査が済む。
- **文章と構成**（詳しくは `references/writing.md`）：
  - 平易にするのは文の組み立てだけ。指標・用語・物理量は分野の正式な呼び方（MAE・ME・SD・r・SBP・SNR など）で書き、日常の言葉に置き換えた造語（外れの平均・ずれ・読み・きれい など）は使わない。初学者向けでも言い換えず、初出で補う：`MAE（平均絶対誤差）`。数値には物理量と単位を付け、独自の指標は式で定義するページを先に置く（`references/writing.md` §1・§2b）。
  - 略語は初出で元の言葉と意味を並べる：`PAT（Pulse Arrival Time：脈波の到着時間）`。
  - 前の節を受けて次を書き、話を流れる川のようにつなぐ。論理を飛ばさない。
  - 引き算の設計：副次的なラベルや説明の説明を足さず、見出しの階層・余白・配置で関係と重要度を伝える。
  - スライドは、上に結論の 1 文を置き、本文は絵（スキル群で作った挿絵・図・波形）で語る。構造・流れ・比べる図は slide-patterns の型で、箱・線・表を別々の要素として組む（1 枚の画像にしない）。実験結果の説明の表紙は、評価の条件と話の項目を箇条書きで書く（feedback-store F-20261211-09661d）。
- **ベース資料の図を尊重する**：材料（レポート・論文・仕様書・README）に図やグラフがあれば、その図を流用するか、同じデータで描き直して載せる。図には意味があり、出どころの分かる図が信ぴょう性を支える。スキルの部品で作る図は、概念や読み方の説明に回し、材料の図を置き換えない。材料の図を使わないときは、その理由を報告に書く。
- **入口の絵（対象の物の絵）を 3D にするのは、題材が 3D で分かりやすくなるときだけ**（[parts/AVOID.md](parts/AVOID.md) 1）。知らない人が一目で概要が分かる絵にし、論文の図を出典つきで引用してもよい。灰色でのっぺりした人形・家具の 3D は作らず、部品庫と既存のアセットから組む。3D にするときは手描きの SVG にせず、3D のスキルで作る（人体＝anatomy-bio、脳＝brain-bio（人体に脳は無い）、機器・部屋・車の配置＝scene3d、AI モデル＝nn-arch、皮膚と光＝bio-micro、そのほかの現象・装置＝scene3d の小道具。見本・選び方は `kit/illust.md`）。**SimReady・カタログ・小道具に無い、または取り込めない部品は、自作で黙って埋めず、選択肢つきで利用者に確認する**（候補・推奨を示し、自作したら報告と出典の帯に書く）。
- **核の図は、どの資料にも入れる**：全体像（構造・流れ・因果・比較）を 1 枚にした図を冒頭に置く（[rich-defaults.md](references/rich-defaults.md) §0）。
- **具体を見せる**：扱う対象が生体・ロボット・実空間・物体・物理現象なら、抽象の説明や統計より先に、**対象そのものの絵**を核の図の後の節で見せる。全体（人と場所）→ 部位（付ける場所・動く部品）→ 中身（信号や力が生まれる仕組み）の順に寄る。小中学生向けの解説の入口のように、文字は少なく、絵の上の名札は 3 つまで。読み手が専門家でも省かず、量だけを減らす（[entry-and-realdata.md](references/entry-and-realdata.md) §3.7）。
- **実データを見せる（個別 → 分布 → 統計）**：論文や教科書と同じく、統計の表やグラフの前に、**1 例の生のデータ・1 単位（1 拍・1 回の動作）の拡大・推定と真値の重ね・良い例と悪い例・全員分の分布**を見せる。材料にその図が無くても、材料の生データか、材料の仕組み（シミュレータ・学習済みモデル）で自分で作って載せる。例は誤差の順位で機械的に選び、選び方を出典の帯に書く（[entry-and-realdata.md](references/entry-and-realdata.md) §3.7）。
- **最初からリッチに作る**：コストを問わず手持ちのスキルを使い切り、読み手の認知負荷を下げることと使い心地を最優先にする。冒頭の核の図・動く図・操作できる図と、3D で分かりやすくなる対象の 3D を、既定の組として図の一覧に推奨で書き込み（別には問わない）、印刷・PDF 用の静止画を必ず添える。減らすのは利用者が言ったときだけ。既定の組は [rich-defaults.md](references/rich-defaults.md)。
- **誇張しない**：根拠のない強い言葉（大幅に、最高、革新的、圧倒的 など）を使わない。良さは数値と条件で書く。文章は yomiyasu で確かめる。見た目の演出（対象の 3D・動く図・操作できる図・ページの切り替え）は**既定で入れる**（[rich-defaults.md](references/rich-defaults.md)）。どの動きも順序・因果・変化のどれかを運び、飾りだけの動きは入れない。豊かにするのは絵・動き・操作で、文字は増やさない。トーン（書体・色・罫）や、人形グラフ・路線図・拡大鏡などの表現の技も、伝わり方が良くなる所に積極的に使う。

## 0. 最初にやること

1. **用途を決める**（[recipes.md](references/recipes.md) の R1〜R10 から1つ。複合なら主となる1つ＋後工程）。依頼から明らかなら聞かない。迷うときだけ AskUserQuestion で選択肢を出し、推奨を先頭に「(推奨)」と付ける。
1b. **事前ヒアリング（必須・毎回）**：作り始める前に、**読み手の専門度と踏み込みの深さ**を 1 問で聞く（初学者向け・やさしく／業務の担当者向け・要点と根拠 (推奨)／専門家向け・式と数値まで。`references/writing.md` §0）。ほかの質問と同じ呼び出しにまとめてよいが、省かない。答えは `audience:` として配下のスキルに渡す。文体（常体／敬体）・読み手（誰が見るか）・形（資料・スライド・両方）も、同じ呼び出しで毎回聞く。推測で決めない。答えから前提の地図（[motion-visual-handbook design-defaults.md §2b](../motion-visual-handbook/references/design-defaults.md)）を作り、前置きの量・図の中身・細かさを読み手の段に合わせる。
1c. **図の用途を聞く（データの図があるとき）**：画面・スライド (推奨)／論文投稿（誌の名前と段：Nature・Science・IEEE・Elsevier・PNAS、1 段か 2 段）。1b と同じ呼び出しにまとめる。論文投稿なら `kit/dataplots` を `setup(profile="paper", journal=…, width=…)` で描き、PDF も出す（[FIGURE_RULES.md §10](kit/dataplots/FIGURE_RULES.md)）。画面用の操作版は、論文用でも資料の確認用に作ってよい。
2. **使えるスキルを確かめる**：Skill の一覧に §1 の表のスキルがあるか見る。無いものがあれば、その工程は代わりの方法（[dimensions-fallbacks.md](references/dimensions-fallbacks.md) §6）で進め、報告に書く。
2b. **部品庫（`parts/`）を先に引く**：ゼロから作る前に、必ず `parts/INDEX.md` と `parts/AVOID.md` を見る。似た部品があればそれをベースに組む（[references/parts-library.md](references/parts-library.md)、§3.8）。zip 版でフォルダに `_bundle.tar.gz` があるときは、そのフォルダで `tar xzf _bundle.tar.gz` と展開してから使う（一覧は `BUNDLED.md`）。
2b2. **リッチな既定の組を決める**：[rich-defaults.md](references/rich-defaults.md) の §2 から、成果物の既定の組（入口・動く図・操作できる図・3D・静止の代替）を図の一覧に書き込む。別には問わず図の一覧に推奨として書き、下書きの了承のときに外したい物だけを聞く。3D は [parts/AVOID.md](parts/AVOID.md) 1 の判断を通る物だけを入れる。題材に物がない（進捗・提案・会議など）ときは、入口を「概念の模型」か「動く表紙」かで推奨を付けて聞く（同 §3。1b の質問と同じ呼び出しにまとめてよい）。
2c. **方針を選ぶ**：論文・概念・手法の紹介なら [方針 A](references/policy-paper-intro.md)、自分たちの実験結果の説明・解説なら [方針 B](references/policy-experiment-report.md)（2 層＝要約版＋全量版、plot を多数付ける）。両方なら、紹介の部は A、結果の部は B。
3. **素材を先に集める**：ユーザーの実物（リポジトリの画面・GIF・動画・仕様書・README・告知文）を最優先。材料に図・グラフがあれば全部を一覧にし、どれをどこに使うかを図の案に入れる（使わない図には理由を付ける）。リポジトリが関係するなら読みに行く。架空の利用者の声・ロゴ・数字は作らない。
4. **工程表を TaskCreate で作る**（工程ごとに1タスク。文章がある成果物には「yomiyasu で推敲」の工程を入れ、最後は必ず検証）。
5. **ユーザーへの返答は日本語**。質問は選択肢つき。結果はできるだけ図や表で見せる。

## 1. 手持ちのスキル

| スキル | 役割 | 主な出力 |
|---|---|---|
| landing-page-design | 戦略・構成・コピー・厳格な見た目の規則（書体・余白・角丸・動き） | 構成案とコピー、規則 |
| motionsites-web-builder | シネマティックな作り込み。仕様書→実装→スクショ採点の修正ループ | 1枚の index.html |
| design-to-motion | 静止デザインを「空→登場→物語→ループ」に。1コマずつ録画して書き出す | MP4（X用）・GIF・800×500 GIF |
| diagram-design | 構造図45種（アーキテクチャ・シーケンス・状態遷移・ループ・ガント等） | HTML/SVG/PNG |
| anatomy | 物理的な模型として見せるアイソメトリックの図。触れる・動く。A4 PDF も | HTML（1図1ページ） |
| slide-patterns | スライドの配置の型 19 と出典の帯。根拠の型 11（入口の図 `scene`・個別の例 `case` など）と、込んだ図の型 8（`org`・`squads`・`kpitree`・`portfolio`・`roadmap`・`swimlane`・`layers`・`asistobe`）。核の図も型で組む。`kit/slides` の md2deck と build の間に入れる。編集画面のレイアウトの一覧にも型が出る | 型で組んだスライド |
| visual-tones | 見た目のトーン（標準・エディトリアル・設計図・手描き）を資料とスライドに差し込む CSS と、表現の技の部品（人形グラフ・路線図・拡大鏡・図への注記・打ち消し線・蛍光ペン） | トーンを当てたページ、技の図 |
| motion-visual-handbook | 社内向けの解説資料の指揮役（10 の型。どれもリッチな既定の組で作る）。diagram-design と anatomy を埋め込める。形は資料・スライド・両方（スライドは `kit/slides`） | 資料・編集できるスライド（Artifact） |
| anatomy-bio | 生体センシングの全身図。可動式の人体（BodyParts3D）と血管網、脈の到着時刻、9つの場所（車室・オフィス・リビング・FA・ラボ）とカメラの視野 | 回せるページ（画面用・図版用・映像用）、論文・特許・図版の静止画、MP4 |
| bio-micro | 組織と光。指先の SpO2・手首の PPG・顔の rPPG を、光源とセンサー・光子が吸われる場所と相手（HbO₂・Hb・メラニン）まで 3D で見せる | 回せるページ、論文・特許の静止画、MP4 |
| brain-bio | 脳の部位と働き・脳の病気の進み方。141 部位の回せる 3D の脳（HuBMAP／Allen、CC BY 4.0）。解説ツアー・断面・病期のつまみ。体と脳を 1 画面で見せる失神の図も | 回せるページ、挿絵（背景なし）、静止画 |
| nn-arch | AI モデルの構造図。1 つの JSON の定義から、層の直方体・スキップ接続・条件づけ・入出力の中身・形と引数の数を描き、まとまりを畳める（CNN・ResNet・U-Net・Transformer・拡散 U-Net・DiT の雛形と、顔の rPPG を推論する作例つき） | 回せるページ（画面用・図版用・映像用、順伝播の動き）、論文・特許・図版の静止画、MP4 |
| plot-atlas | 結果の図を「読み手に何を結論させるか（message）」で選ぶ型の辞書（他者作、815 枚の注釈）。描くのは `kit/dataplots` | 図の形・軸・強調の設計 |
| scipilot-figure | データ図の選び方・典型的な誤り・論文誌の規格・描いた後の 3 層の検査（他者作）。`kit/dataplots` の `audit()` が `visual_qa` を呼ぶ | 選んだ図の形、検査の結果 |
| experiment-atlas | 主張ごとの反証条件と対照（同じ調整予算・ランダムの置き換え・乱数の種）を、似た主張の実験から引く（他者作） | 主張と反証条件の表 |
| story-atlas | 語りの型（一見こう見える → 実はこうだ）の 2〜3 案と、要る証拠・弱点（他者作） | 冒頭の語りの案 |
| dataviz | グラフの作法（組み込みのスキル。同梱しない）。形の選び方・色の検査・線の太さ・ホバー。色と題の位置は `kit/dataplots/FIGURE_RULES.md` を優先 | グラフの規則と色の検査 |
| yomiyasu | AIが書いた日本語の推敲（主述・比喩・装飾・文長）。検査スクリプト付き | 推敲した文章と検査の記録 |

**使い分けの原則**：構造（何がどうつながり、どの順か）は diagram-design、現象（どこで・どう見え・動くと何が起きるか）は anatomy、売る・惹きつけるページは landing-page-design → motionsites-web-builder、動かして見せるのは design-to-motion。生体センシングの全身（体・血管・センサーの位置・場所）は anatomy-bio、脳（部位・働き・病変の広がり）は brain-bio、組織と光（皮膚の層・血色素・光子）は bio-micro。AI モデルの層の構成は nn-arch。数値のグラフは dataviz の作法で、同梱の `kit/mathplot.js` を使って描く（[§3.6](references/math-graphs.md)）。1 例の生データ・個別の例・誤差の分布の図（論文の図）は `kit/dataplots` で描く（[§3.7](references/entry-and-realdata.md)）。静止版と一緒に操作版も出す。図の形は、描く前に言いたいことの 1 文から plot-atlas・scipilot-figure で選び、描いた後は 3 層で確かめる（[FIGURE_RULES.md §8〜§10](kit/dataplots/FIGURE_RULES.md)）。実験報告の主張と反証条件は experiment-atlas、冒頭の語りは story-atlas。他者作の 4 つは使う工程を絞って使い、色・題・字は自作の FIGURE_RULES を優先する。対象の入口の図は anatomy-bio・brain-bio・scene3d・bio-micro・anatomy の挿絵（`kit/illust.md`）。文章の読みやすさは yomiyasu。見た目の顔（トーン）と表現の技は visual-tones。

## いつ何を読むか（全ファイルへの入口）

| 作業 | 読むファイル | 元の節 |
|---|---|---|
| リッチな既定の組（入口・動く図・操作できる図・3D・静止の代替）と、物のない題材の入口 | [references/rich-defaults.md](references/rich-defaults.md) | 新（2026-12-09） |
| 用途の工程（LP・サムネイル・動画・資料・スライド・生体・AI モデル・機器配置・ストア画像・README・チュートリアル） | [references/recipes.md](references/recipes.md) | §2（R1〜R10） |
| 副題・書体・Artifact・見本を混ぜない・画面に収める・編集機能・宣伝なし／日本語の推敲 | [references/common-rules.md](references/common-rules.md) | §3・§3.5 |
| 式・グラフ・図表の作法・静止画への書き出し | [references/math-graphs.md](references/math-graphs.md) | §3.6 |
| 入口の図と実データの図（表・データの出どころ） | [references/entry-and-realdata.md](references/entry-and-realdata.md) | §3.7 |
| 部品庫を先に引く | [references/parts-library.md](references/parts-library.md) | §3.8 |
| 撮影・録画・kit の部品・配布と自己検査 | [references/capture-and-kit.md](references/capture-and-kit.md) | §4 |
| 寸法・スキルが無いときの代わり | [references/dimensions-fallbacks.md](references/dimensions-fallbacks.md) | §5・§6 |
| 論文・概念の紹介 | [references/policy-paper-intro.md](references/policy-paper-intro.md) | 方針 A（新） |
| 実験結果の説明・解説 | [references/policy-experiment-report.md](references/policy-experiment-report.md)・[references/experiment-plot-checklist.md](references/experiment-plot-checklist.md) | 方針 B（新） |
| 図を選ぶ・統計の示し方・論文投稿用の図・描いた後の検査 | [kit/dataplots/FIGURE_RULES.md](kit/dataplots/FIGURE_RULES.md) §8〜§10、他者作の [plot-atlas](../plot-atlas/SKILL.md)・[scipilot-figure](../scipilot-figure/SKILL.md)・[experiment-atlas](../experiment-atlas/SKILL.md)・[story-atlas](../story-atlas/SKILL.md) | 新（2026-12-09） |
| 文章の書き方（読み手の段・用語・絵の深さ） | [references/writing.md](references/writing.md) | ― |
| 全ファイルの索引 | [references/INDEX.md](references/INDEX.md) | ― |

## 7. 報告の形

工程ごとに1〜2文：何ができたか・確認が要る点・次の一手（選択肢つき）。最後に、渡したファイル、公開したページ、ユーザーが差し替えるべき点（仮のリンク、アカウント名、仮置きの数字）、確認できなかったこと（Web フォント、実機）、yomiyasu の検査で残した指摘を並べる。
