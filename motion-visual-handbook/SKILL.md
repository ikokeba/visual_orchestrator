---
name: "motion-visual-handbook"
description: "材料（Markdown・Docs・メモ・添付）から、図解とモーション入りの社内向けHTML資料と、PowerPoint型で編集できるHTMLスライドを作りArtifactで公開する。学習ロードマップ・解説・Runbook・提案・振り返り・ハンズオン・調査比較・会議資料・進捗報告の9型、常体／敬体、16:9に広げる配置と読み物の幅。聞き取り（図は1枚ずつ推奨案付きで）→下書きの了承→本番→図ごとのフィードバック保存。構造図はdiagram-design、模型はanatomy、人体・組織・AIモデルはanatomy-bio・bio-micro・nn-archと連携。"
---

# motion-visual-handbook

与えられた材料（Markdown、Docs、メモ、添付ファイル）を、**上からなぞれば手順がわかり、ざっと眺めれば図で流れがわかる**、落ち着いた社内向け HTML 資料に変換する。図は実際の計算値で描き、モーションは「データが流れる・順に処理される」意味を持たせて付ける。

作れる文書は10 の型（`references/profiles.md`）。見た目は共通で、型が変えるのは項目の呼び名・強調する欄・枠のラベル・特別な節・教示用の部品の有無。

| 型 | 用途 | 教示用 |
|---|---|---|
| `learning` | 学習ロードマップ（Phase を順に進める） | ○ |
| `tutorial` | ハンズオン・チュートリアル | ○ |
| `runbook` | 運用手順書（上からなぞって作業を終える） | ○ |
| `explainer` | 設計・仕組みの解説 | — |
| `research` | 調査・比較レポート | — |
| `proposal` | 提案・意思決定（案を比べて決める） | — |
| `postmortem` | 振り返り（事実・原因・対策） | — |
| `meeting` | 会議資料（事前に読み、会議で決める） | — |
| `status` | 進捗報告（計画に対する現在地・状態の信号・相談） | — |

**教示用でない型に、教科書の部品を入れない。** 手計算（答えを隠す枠）・確認問題・「確かめ方」「つまずきポイント」の欄・読む目安時間・完了ボタンは、教示用の型だけで使う。報告や解説では、計算は答えを見せて書き、概要表は「要点→詳細」「結論→根拠→条件」のように情報を渡す欄にする。

## 0. 最初にやること

1. Artifact ツールで公開するので、**artifact-design スキル（または quickstart）を先に読む**。ページ契約（cdnjs のみ、:root トークンとダークモード、16px ガター、ビューポートを超えるヒーロー禁止、静止状態で内容が見えること）を守る。
2. 材料が Docs の場合は export（markdown）で本文を取り出す。タイトル行と署名は本文から外し、ヒーローに回す。
3. **方向を詰める聞き取りをする**（`references/interview.md`）：型 → 読み手 → **読み手の前提**（対象を知っているか・用語の扱い・コードを読むか）→ 読み終えたときの状態 → 文体（常体／敬体）→ 題 → 構成案 → 分量 → **ページの幅**（16:9 に広げるか、読み物の幅か）→ **図の一覧の確認**（全部の図の案を、示すこと・形・見取り図・動き・中身の範囲・置き方まで推奨で埋めた一覧にして一度に見せ、直したい図と迷う図だけ深く聞く。可視化系のスキルに何を入れるか、配置の数値を出すかは必ず聞く。**入口の図と実データの図の行は必ず入れる**（visual-orchestrator §3.7）。anatomy を使うなら §11.2 の3パターン）。選択肢で聞き、推奨を先頭に「(推奨)」と付け、勧める理由を 1 行添える。材料から明らかな問いと、覚えてある既定（文体・幅・図の側）は聞かないが、**図の一覧の確認は省かない**。読み手は毎回聞く。往復は少なくする。**どんな図にするかが聞き取りで決まるまで、図を作らない。** 読み手の専門度を聞いたら、**前提の地図**（§2b）を作って、どの前提を説明し、どれを省くかを決める。見た目の**トーン**（§2a）は、下書きで違う 3 案の表紙を見せて決める。
4. **下書きを作って提示する**（`references/draft.md`）：図を指定する前に `feedback/INDEX.md`（ユーザーが評価した良い例・悪い例）を読み、良い例に倣い、悪い例の教訓を避ける。本番の前に、見出しの全体・概要表の中身・図の指定を書いた Markdown の下書き（`draft.md`）を作り、返答に貼って了承を取る。図の指定には、図ごとに**使うスキルと種類**（`references/visuals.md` の名前。例「diagram-design・loop」「figkit・lineChart」「anatomy・砂盤（Figure）」）と、**どんなイメージになるか**（配置・強調・動き）を書く。**了承されるまで、本番の本文・図・外部の図は作らない。** 下書きには、前提の地図の表（§2b）と、違うトーン 3 案の表紙を並べた画像（§2a、visual-tones §4）も添える。
5. 選んだ型に近い実例を開く：`examples/echelon-explainer/`（解説・本文と図と外部の図の分け方）、`examples/diffusion-roadmap.*`（学習ロードマップの完成形）。

## 1. ワークフロー

了承された下書きを元に、次の順で本番を作る。

1. **本文を書く**（`source.md`）：文章は visual-orchestrator の `references/writing.md`（平易な文・指標は正式な名前・略語の初出展開・独自の指標の定義・話の流れ・引き算の設計）に従う。先頭の front matter に `profile`・`style`・`audience`（専門度と深さ）・`reader`（読み手と前提。ページには出さない）・`title`・`layout`（wide か read）・ヒーローの情報を書く。**冒頭に数値を並べない**（`meta` は使わない。数値は本文の中で、意味の分かる文と一緒に出す）。**題は「対象＋文書の種類」**（例「装甲車（IFV）設計概要」「迫撃砲の命中精度 調査報告」）にし、主張はリード（`lead`）に回す。**副題は付けない**（`arch`・`archAccent` は書かない。聞き取りでも下書きでも副題を案に出さない。`references/profiles.md`・`interview.md`・`draft.md` にある副題の記述より、この決まりを優先する）。読み手が対象を知らないときは `## 前提` の節を最初に置く。見出しは型の約束どおり（## 章・特別な節 / ### `<項目の語> N：題`）、各項目に概要表（`- **欄**：…`）と枠（§3）を入れる。書き方は `references/profiles.md`、文末は `references/style.md` に従う。本文に `</script>` を含めない。
2. **図を作る**：下書きの図の指定どおりに作る（指定を変えるなら、先にユーザーに伝える）。`figs.js` に `add("phase-1",[…])` のように登録だけを書く（部品はテンプレートにある）。figkit で足りない図は diagram-design・anatomy に任せる（§11）。**anatomy の模型を作る前に、必ず枚数を3パターンで質問する**（§11.2）。
3. **組み立てる**：
   ```bash
   node scripts/build.mjs --md source.md --figs figs.js --out page.html [--ext ext-a.html ext-b.html …]   # --ext は繰り返してもよい
   ```
   汎用テンプレート `assets/handbook.template.html` に、型（`assets/profiles.json`）・ヒーロー・本文・図・外部の図を入れて1枚にする。表示される「型・文体」が聞き取りの結果と合っているか確かめる。front matter の `tone:` が standard 以外なら、ここで visual-tones §3 の手順でトーンを差し込む（検証の前。standard でも表現の技の CSS は差し込む）。「注意:」が出たら（題に文書の種類が無い・reader が無い・教示用でない型に教示用の部品がある）、本文を直してから進む。
4. **モーションを足す**：figkit の mount() が矢印の粒・曲線のなぞり点・ブロックの順次点灯を自動で付ける。図固有の動き（canvas の o.anim）を足す（§7）。
5. **検証する**：`scripts/verify.js` で全図を撮影し、`scripts/contact_sheet.py` でまとめて目視（§8）。外部の図は、埋め込む前に各スキルの検査を通す（§11.4）。
6. **公開・報告**（§9）。報告に「図の右上の「フィードバック」を押してチャットに貼り、評価とコメントを書いて送ってください」と必ず添える。
7. **フィードバックを保存する**（`references/feedback.md`）：貼られた文面ごとに、評価・コメントと、エージェントが書く教訓を `items.json` にまとめ、`node scripts/feedback.mjs save --json items.json` を実行する。対象の図の部品（本文の項目・図の登録・外部の図の元・撮影）が `feedback/examples/` に保存され、`feedback/INDEX.md` が作り直される。教訓がスキルの決まりに足すべきものなら、修正案を示して了承を得てから直す。

## 2. 既定のデザイン

- 色はトークンで：`--bg --ink --muted --line --card --navy --wine --ok`（落ち着いた紺・ワイン・緑）。ダークモードは `@media (prefers-color-scheme: dark)` を `:root:not([data-theme="light"])` で守り、`:root[data-theme="dark"]` でも再定義。
- 書体と色は**トーン**で決める（§2a）。既定の `standard` は Noto Sans JP（Google Fonts）と紺・ワイン・緑で、この節の見た目。ほかのトーンは visual-tones の CSS を組み立てたあとに差し込んで替え、テンプレートの色・書体を直接書き換えない。コードは等幅の system スタック。
- **文節改行**：`<html lang="ja">` と `word-break:auto-phrase`。非対応ブラウザ向けに Intl.Segmenter で漢字・カタカナ・英字で始まる語の前に `<wbr>` を入れ、`word-break:keep-all` を当てる。
- ヒーロー：タイトルは **全幅の 1 行目**（grid-template-areas）、図・キャンバスは 2 行目。**凡例はキャンバスの外**に置き、文字と線が重ならないようにする。ヒーローに数値の並び（何章・何項目・中身の数値）を置かない。冒頭の数値は、本文を読む前には意味が分からないため。
- **ページの幅（layout）**：`wide`（既定。聞き取りで決める）は、16:9 の画面に合わせてページを 1720px まで広げ、項目と節の中で本文と図を左右に並べる（幅 1280px 以上。図が 1 枚なら図は画面に貼り付いてついてくる）。図の側は front matter の `figside` で選ぶ：`auto`（既定。**図を左・本文を右**にし、横に長い図＝SVG の横:縦 が 2.3 以上は段の下に全幅）／`left`（図を左）／`right`（図を右）。図ごとに変えたいときは figs.js の図に `side:"left"|"right"|"full"` を書く（同じ段に図が複数あれば、最初に side を書いた図に合わせる）。操作できる大きな図（iframe の模型・3D、`full:true`）は 2 段に入れず、段の下に全幅で置く。`read` は従来の読み物の幅（1 段）。どちらもスマホでは 1 段。
- 図の高さは画面に収める（SVG は画面の高さ − 170px まで。iframe の図は中のページが fit.js で画面に合わせる）。図の上下が同時に見え、操作部品が画面からはみ出さないようにする。
- 目次（TOC）は**右**に置く（front matter の `toc: right | left | off`、既定は right）。読み始めの左端から中身が始まるようにするため。「目次を畳む」を押すと細い帯になり、章ごとの点で現在地を示す（幅 1600px 未満では、初めから畳んでおく。選んだ状態は端末に覚える）。狭幅では下から出る引き出し。各項目はカード化し、ステッパーで現在位置を示す。
- **文字の下限は 10px**（縮んだあとの実寸）。段に入れて 10px を下回る図は、テンプレートが自動で段の下の全幅に回し、図の番号を読む順に振り直す。構造図（diagram-design）の小さい文字は 10.5 に引き上げる。狭い画面（600px 未満）では、figkit のグラフ（lineChart・scatter・barH・ciDots・hist・chain）を細い幅で組み直す。自分で `S()` に書いた図は、`NARROW`（狭い画面なら true）を見て幅と位置を変える。
- 列の多い表（本文の段からはみ出す表）は、段の下に全幅で出る。操作する図（iframe）の説明は 2 行まで見せ、「説明の続きを読む」で開く。
- **図の題は図の下に「図 N　体言止め」**（ピリオドなし。表の題は表の上）。色は役目で固定（真値＝墨・推定＝橙・補助＝青・基準＝灰の点線）、白黒で刷っても見分けられること（visual-orchestrator `kit/dataplots/FIGURE_RULES.md`）。
- **図の説明文（cap）は「何を見る図か」から書く**。作った道具の名前（diagram-design・anatomy・figkit など）を書かない。色だけで系列を分けず、形・線種・名札を重ねる。系列が 2 つ以上ある図には凡例を必ず付ける。

## 2a. トーン（見た目の顔）

中身（型）と読み手とは別に、見た目のトーンを選ぶ。CSS と部品は **visual-tones** スキルにある。

| トーン | 向く場 |
|---|---|
| `standard`（既定。§2 の見た目） | 定例・進捗・手順書・初めての相手 |
| `editorial`（明朝の見出し・細い罫・深緑） | 解説・年次の報告・役員向け・社外の読み物 |
| `blueprint`（方眼・等幅の札。暗い設定では青図） | 設計の解説・仕様・技術発表 |
| `sketch`（手書きの見出し・点の方眼・揺れる線） | 勉強会・ワークショップ・初学者向け |

- 決め方：下書きを見せるときに、**違うトーン 3 案の表紙**（題とリードで組んだ最初の画面。副題は付けない）を撮って並べ、推奨つきで選んでもらう（visual-tones §2・§4）。覚えた既定にせず、資料ごとに選ぶ。
- 選んだトーンは front matter の `tone:` に書く。組み立てたあと、verify の前に差し込む（visual-tones §3）。
- どのトーンでも §2 の検査（10px の下限・色だけで区別しない・凡例・重なり）は同じに守る。
- 図の形を変える**表現の技**（人形グラフ・路線図・拡大鏡・図への注記・打ち消し線・蛍光ペン・言葉の札）も visual-tones §7 にある。下書きの図の指定には「visual-tones・metro」のように書く。技は「この図でしか言えないこと」があるときだけ使い、1 つの資料で同じ技を 3 回以上使わない。

## 2b. 読み手に合わせる（前提の地図）

言葉は、読み手がすでに知っていることにつながって初めて伝わる。そこで、読み手の段（visual-orchestrator の `references/writing.md` §0 の 3 段：初学者／業務の担当者／専門家）を聞いたら、**前提の地図**を作って、前置きの量・図の中身・細かさを決める。

1. 資料で言いたいこと（結論）を 1〜3 個書き、そこから逆にたどって、理解に要る前提を 4〜8 個並べる。前提どうしを矢印でつなぐ。地図のいちばん下（最初に説明する前提）は、対象が物理的なものなら「何を・どこで・どう測るか」にし、入口の図（visual-orchestrator §3.7）で説明する。
2. 前提ごとに「どの段の読み手に説明がいるか」を付ける。初学者にだけ要るもの、担当者にも要るもの、専門家にも要るもの（ほぼ無い）に分ける。
3. 読み手の段で説明がいる前提は、`## 前提` の節か、その前提を最初に使う項目の冒頭で説明する。いらない前提は書かない。
4. 下書き（`references/draft.md`）に、地図を表で載せる：

```
| 前提 | 初学者 | 担当者 | 専門家 | どこで説明するか |
| 脳の血流が 6〜8 秒止まると意識が途切れる | 説明 | 説明 | 省く | 前提の節 |
| カメラで顔の肌の色から脈が取れる（rPPG） | 説明 | 説明 | 省く | 項目 7 の冒頭 |
| 推定した血圧はほかの原因でも動く | 説明 | 説明 | 1 行 | 項目 10 |
```

段ごとに変えるもの：

| 変えるもの | 初学者 | 業務の担当者 | 専門家 |
|---|---|---|---|
| 前置き | 地図で「説明」の前提をすべて書く。`## 前提` を最初に置く | 担当者に要る前提だけ。用語は初出で補う | なし。結論から入る |
| 図の中身 | たとえ・絵・人形グラフ・路線図・拡大鏡 | 流れ図・構造図・注記つきのグラフ | 表・小さな図の並び・条件と誤差つきのグラフ |
| 細かさ | 1 項目（1 枚）に 1 つのこと。数値は 1 つまで | 1 つのこと＋根拠の数値 2〜3 | 結論・根拠・限界を 1 か所に |
| 言葉 | 文は日常の言葉で。指標・用語は正式な名前のまま、初出で補う（例：MAE（平均絶対誤差）） | 略語・指標は初出で開く | 分野の用語のまま |
| 結論の書き方 | 日常のたとえ（「黄信号」「赤信号」） | 動きと数値で言い切る | 条件と限界つきで言い切る |

- 読み手が混ざるときは、いちばん前提の少ない人に合わせる（既定）。
- 3 段で同じ結論を描き分けた見本：https://claude.ai/artifact/A1yhPj2c8UWB43fk6A63tT の 5。

## 3. 枠（コールアウト）の約束

本文では引用ブロックの 1 行目を太字ラベルにするだけでよい。後処理で色付きの枠になる。下の表は学習ロードマップの既定。型ごとのラベル（`設計判断`・`計算`・`計測条件`・`影響`・`決めたいこと` など）は `references/profiles.md`。`やること`・`確認`・`手計算` は教示用の型だけで使う。

| 書き方 | 枠 | 用途 |
|---|---|---|
| `> **やること**` | 紺 | 上からなぞれば作業がわかる手順。番号付きリスト推奨 |
| `> **確認**`（概要表の「クリア条件」も自動で移動） | 緑 | 合格条件・チェック |
| `> **手計算：…**` ＋ `答え：…` の段落 | 黄 | 答えは details で隠して「答えを見る」 |
| `> **コラム：…**` | 灰 | 補足・背景 |
| `> **課題（…）**` 等の独自ラベル | ワイン | 演習・副テーマ |

`- [ ]` はチェックボックス、`**Q1**` のような復習問題はタグ化される。

## 4. 図の種類と原則

| 伝えたいこと | 部品 |
|---|---|
| テンソル・配列の形の変化 | `flow`（立体ブロック＋演算矢印） |
| 処理の流れ・パイプライン | `chain`（横の箱） |
| モデルの層構造・残差 | `stackV`（縦の層＋ `add` で迂回線） |
| 数値の推移・比較・スケジュール | `lineChart` |
| 行列・注意重み・相関 | `heat` |
| 入出力の見本の波形 | `spark` |
| 処理そのものの様子（畳み込み、ノイズ付加、サンプリング） | `mkCanvas` ＋ `o.anim` |
| 人数・件数の割合を「人」として | `isotype`（visual-tones §7.2） |
| 2 つの流れが合流する時点 | `metro`（visual-tones §7.2） |
| 全体の中の場所と、その細部 | `zoom` ＋ `note`（visual-tones §7.2） |
| 何の話か（対象の人・物・場所） | 入口の図の 3 カット：anatomy-bio・scene3d・bio-micro・anatomy の挿絵を画像で（visual-orchestrator §3.7、`kit/illust.md`） |
| 1 例の生データ・推定と真値・良い例と悪い例・誤差の分布 | `kit/dataplots` の 6 種（visual-orchestrator §3.7）。SVG を画像で貼る |

原則：
- **材料の図を尊重する**：材料に図やグラフがあれば、流用するか同じデータで描き直して載せる。figkit などで作る図は概念と読み方の説明に回し、材料の図を置き換えない。下書きの図の一覧には、材料の図をどこに使うかも書く。
- **具体から入り、統計の前に実データを見せる**：対象が物理的なものなら最初に入口の図。結果は、統計の表やグラフの前に 1 例の生データ・良い例と悪い例・分布を置く。材料にその図が無ければ、材料の生データか材料の仕組みで作る（visual-orchestrator §3.7。合成のときは「合成」と書く）。
- **値は必ず実際に計算する**（スケジュール、softmax、スペクトル、畳み込み等をページ内で計算して描く）。手描きの「それっぽい曲線」は禁止。
- **タイトルは主張にする**（「ᾱ の推移」ではなく「cosine は終盤までゆっくり壊す」）。キャプションに読み方を書く。
- **偶然の一致を確認**：例が主張を裏切っていないか（例：照明の周期の高調波が心拍と重なっていないか）を計算で確かめる。
- 図番号は挿入後に **DOM の順で振り直す**（figkit が行う）。
- 文字と線・凡例・枠の重なりは撮影して必ず確認。軸ラベルの範囲（yr）や余白は値に合わせて調整する。

## 5. ページの骨格

- 読み込み（cdnjs、版を固定）：marked 12.0.2、highlight.js 11.9.0（＋必要な言語、例：powershell）、MathJax 3.2.2 tex-svg（async、`startup.typeset:false` で後から typeset）。
- 処理順：marked.parse → 節（section）化と id 付け → 項目カード化 → 概要表 → 枠 → ステッパー → 問題タグ → タスクリスト → **図（figkit.mount）** → 目次 → 文節改行 → コードハイライト → MathJax typeset。
- 図の挿入位置：項目なら概要表（`ul.fields`）の後、節なら最初の段落の後。`at:host=>要素` で個別指定。

## 6. 部品（figkit）

figkit は、このスキルに同梱した作図の部品集。値をページの中で計算して SVG・canvas で描き、図番号・出現アニメ・流れる粒などの動きを自動で付ける。汎用テンプレート `assets/handbook.template.html` に組み込み済みで、`figs.js` から直接呼べる。部品の一覧と向く場面は `references/visuals.md`。

- `S(w,h,label,body)`：SVG 外枠（矢印マーカー付き。`#M-navy` などで参照）
- `T(x,y,文字,cls,anchor)` / `B(x,y,w,h,主,副,cls,i)` / `A(d,色,破線)` / `L(d,cls)` / `C(x,y,r,文字)`
- `flow(items,H,label)`：`{lab,sub,w,h,d,cls}` と `{op,note,cls}` を交互に
- `chain(items,label,{arrows})` / `stackV(layers,label,{add})` / `lineChart({xr,yr,xt,yt,series,add,legend})`：series に `name` を書くと凡例が自動で付く（`cls` に `dash` を足すと破線）
- `legend(x,y,[[名前,色,{dash,shape,open}]…],間隔)` / `mark(shape,cx,cy,色,r,open)`：凡例と印（shape は dot・sq・tri・dia）
- `scatter({xr,yr,xt,yt,xlab,ylab,groups:[{name,col,shape,pts}],diag})`：散布図。色に形を重ね、凡例を自動で付ける
- `multiples([{head,sub,svg,stat}…])`：小さい図の横並び（同じ軸で 2〜4 枚を比べる。`html:` で返す）
- `stepCtl({steps,onChange})` / `toggleCtl(ラベル,fn)`：段を選ぶつまみ（自動つき）と、入・切のボタン
- `NARROW` / `NW(幅)`：狭い画面かどうかと、そのときの幅。図の登録には `full:true`・`side:"left|right|full"`・`verifyOk:"凡例,色だけ"`（確かめ済みの検査を外す）を書ける
- `mkCanvas(高さ,draw)`：リサイズとテーマ変更で再描画。`o.anim=now=>{…}` で画面内だけ動く
- `rnd()/gauss()`：シード固定の乱数（毎回同じ図になる）
- 報告系：`barH`（横棒）・`ciDots`（平均と区間）・`hist`（度数分布）・`planActual`（予定と実績）
- 実際の画面・写真：`{lab:"画面",t,cap,img:"media/x.gif",alt}`。`lab` を付けた図は「画面 N」として図とは別に番号が振られる。画像は Artifact の `files` に同梱する

## 7. モーション

- **線を描くアニメの鉄則**：`stroke-dasharray`/`stroke-dashoffset` は **@keyframes の from/to の中だけ**に書く。外に書くとアニメ無効時に線が消える。
  ```css
  @keyframes vdash{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
  .viz.play .draw{animation:vdash 1.2s ease both}
  ```
- figkit.mount() が自動で付けるもの：
  - 矢印（`path[marker-end]`）に沿って流れる粒（SMIL `animateMotion`、`.pkt`）
  - 色付きの `polyline.draw` をなぞる点（`.tracer`）
  - 3 個以上の箱がある図の順次点灯（`.lit-seq`、CSS 変数 `--per` / `--dl`）
  - 初回表示の出現アニメ（`.play`）と、画面内だけ動かす制御（`.live`、SVG の pause/unpause）
- 必要な CSS（例）：
  ```css
  .pkt{opacity:0}.pkt.n{fill:var(--navy)}.pkt.w{fill:var(--wine)}.pkt.g{fill:var(--ok)}
  .tracer{fill:var(--card);stroke-width:2.4;opacity:0}   /* 動き出す前は原点に見えるので隠す（開始で set が 1 にする） */
  .viz:not(.live) .pkt,.viz:not(.live) .tracer{visibility:hidden}
  @keyframes lit{0%,100%{filter:none}8%,22%{filter:drop-shadow(0 0 6px var(--navy))}}
  .viz.live svg.lit-seq .anim{animation:lit var(--per) var(--dl) infinite}
  @media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}
  ```
- 図固有の動きの例：畳み込みのカーネルが走査する／ノイズが段階的に乗る・取れる／サンプリングの軌跡が伸びる／注意の重みが行ごとに光る／位置エンコーディングの読み取り線が動く。
- `prefers-reduced-motion` では全て止め、静止状態で内容が完結すること。

## 8. 検証

```bash
npm i -s marked@12.0.2 playwright@1.47.2 mathjax-full@3.2.2   # 入っていなければ
node scripts/make.mjs 作業フォルダ            # 差し込み → 組み立て → 検査 → 一覧の画像
node scripts/make.mjs 作業フォルダ --draft    # 試し（台帳に登録しない・撮影しない）
```

- `make.mjs` は、作業フォルダの `handbook.json`（`md`・`figs_src`・`data`・`figs`・`out`・`ext`・`shots`）を読んで、データの差し込み・`build.mjs`・`verify.js`・`contact_sheet.py` を順に実行する。個別に呼んでもよい。**試しの組み立てには `--draft`（build.mjs なら `--no-register`）を付け、文書の台帳を汚さない。**
- `verify.js` は 3 つの画面幅（1920×1080・1366×768・390×844）で開き、図ごとに調べる：文字が 10px 未満／文字の重なり／文字が図の外に切れる／横スクロール／表のはみ出し／凡例の不足／色だけの区別／図の番号の順／説明文が道具の名前で始まる／数式が組めていない／ページのエラー。問題が 1 件でもあれば終了コード 1。**問題が 0 件になるまで直す。** 確かめたうえで残す指摘は、図に `verifyOk:"凡例"` のように書く。
- 検査が通ったあと、一覧の画像（`shots/sheet*.png`）を目で見る。機械で拾えないもの（線と文字の重なり、意味の取り違え、動きの見え方、ダークモード）を確かめる。
- 数式は、`mathjax-full` が入っていれば組み立てのときに SVG にして埋め込む（外部の配信に頼らない）。入っていなければ警告が出て、開いたときに外部の配信で組む。数式は ```` ```latex ```` のブロックか、1 行の `$$…$$` で書く。
- 外部の図（iframe）の中身は、それぞれのスキルの検査で調べる。

## 9. 公開と報告

- 同じファイルパスで Artifact を再公開すれば URL は変わらない。初回は icon を付ける。
- 報告は 1〜2 文：何ができたか、未確認の点（フォント・数式）、次の一手。
- **編集モード（hbedit）**：build.mjs が出すページには、PowerPoint 型の編集モードが付く（左下の「編集」、または入力欄の外で E キー）。文章（見出し・段落・箇条書き・表のマス・図の題と説明）をその場で直し、節・段落・図・表を ↑↓・複製・削除で並べ替え、図（SVG）の箱・文字・線を選んで動かす・大きさ・文字・色・重ね順・複製・削除・足す。保存は「HTML で保存」（直した見た目のまま開ける）と「変更の記録（JSON）」。ページは source.md と figs.js から毎回描き直すので、直したことは操作の記録（`#hb-edits`）として持ち、描いたあとに順に当て直す。JSON を受け取ったら、`changes` を source.md・figs.js に反映して作り直す。外すときは `--no-edit`。
  - **公開ページに保存（任意）**：公開のとき `capabilities` に `{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}` を付けると、Editor 以上の人の保存メニューに「公開に保存」が出る。記録を db の `edits`（ドキュメント `hb.<文書ID>`、1 件）に書き、開いた人全員に直した見た目で出る。元のページが変わったら適用せず知らせる。「公開の保存を消して元に戻す」で消せる。db が無い公開・ローカルでは何も出ない（HTML・JSON の保存は変わらない）。1 件 256 KiB まで（画像を足した記録は HTML で保存する）。Claude が読むには `ArtifactData`（action list・get、collection `edits`）。
  - **handbook 以外の 1 本の HTML（レポートなど）に付ける**：`python3 scripts/add_hbedit.py page.html --out page-edit.html --config 場所の決まり.js [--css 色.css] --docid ID`。ページの構造に合わせた `window.HB_CONFIG`（直せる文・並べ替えの塊・直さない所・スクリプトが書き換える入れ物・数式など動かさない部品）をレポート側で書く（例：famous-papers の `report/hbedit_report.js`）。元の HTML まるごとを `<template id="hb-orig">` に持つので、ファイルは倍近くになる。

## 10. コツ

- 文字ばかりの節は「形・流れ・入出力・処理の様子」のどれかで必ず 1 枚描けないか考える。
- 1 つのデータ（例：同じ時系列データ）を全章で使い回すと、図の比較で性能差が体感できる。
- 図の中のラベルは短く、説明はキャプションへ。長いラベルは sub テキストに逃がす。

## 11. 外部スキルとの連携（diagram-design・anatomy）

3つのスキルは独立したまま使う。このスキルは**指揮役**で、図の制作だけを任せ、図番号・主張タイトル・キャプション・本文との配置はこのスキルが持つ。どちらのスキルも無い環境や Node が使えない環境では figkit だけで作り、そのことを報告に書く。

### 11.1 どの図をどこに任せるか

| 伝えたいこと | 担当 | 目安 |
|---|---|---|
| 形の変化・数値の推移・行列・処理の様子（計算値で描く小図） | figkit（このスキル） | 制限なし |
| 関係・順序・規則・担当・循環・位置づけ（45種類。アーキテクチャ・シーケンス・状態遷移・判断のフロー・**ループ**・時系列・ガント・内訳の積み上げ・四象限・フィッシュボーン など。一覧は `references/visuals.md`） | diagram-design | 章に1〜2枚。1枚5〜15分 |
| 空間・時間・因果を**触って体感させたい**最重要の概念（視線と遮蔽、遅れ、動くと何が起きるか） | anatomy | §11.2 で枚数を質問してから |
| 人体・センサーの装着位置・車室の乗員（PAT・PTT など） | anatomy-bio | 場所と姿勢を聞いてから（§11.5） |
| 組織と光（PPG・SpO2・rPPG の光の通り道） | bio-micro | 題材を聞いてから（§11.5） |
| 機器・カメラ・センサーの配置（位置関係・距離・角度）。人体やモデルの無い 3D の図 | scene3d（visual-orchestrator の `kit/scene3d`） | 置く部品と、書く寸法を聞いてから（§11.5） |
| AI モデルの構造と入出力 | nn-arch | モデルの定義の元になる資料を確かめてから（§11.5） |

- 迷ったら「構造（何がどうつながり、どの順か）なら diagram-design、現象（どこで・どう見え・動くと何が起きるか）なら anatomy」。
- 循環（判断のサイクル・悪循環・繰り返して育つ仕組み）は diagram-design の **loop** で描く。`chain` で横に並べて最後を最初へ戻す描き方はしない。
- 数値の推移や比較は figkit の `lineChart`・`heat` か diagram-design のグラフで足りる。anatomy にしない。
- 1つの概念を「規則は diagram-design、それが生む現象は anatomy」の組で見せると効く。読む順は図→模型。
- 見た目は**各スキルのものを残す**（diagram-design の書体と強調色、anatomy の模型の風合い）。このスキルの配色に合わせて描き直さない。

### 11.2 anatomy の枚数は毎回質問する

図の設計（ワークフロー 3）で anatomy に向く候補を洗い出したら、作り始める前に AskUserQuestion で次の3パターンを示して選んでもらう。各選択肢には**どの概念を模型にするか**、所要時間、トークン数、費用感を必ず書く。推奨を先頭に置き「(推奨)」と付ける。

| パターン | 内容 | 所要時間 | トークン数の目安 | 費用感 |
|---|---|---|---|---|
| 少なめ | 最重要の1枚（2D の Figure） | 30〜60分 | 入力 200〜400万（大半はキャッシュ読み取り）・出力 3〜6万 | 少 |
| 中くらい | 2〜3枚（うち1枚は Hero 規模も可） | 1.5〜3時間 | 入力 600〜1,200万・出力 10〜20万 | 中（少なめの約3倍） |
| 多め | 章ごとに1枚、4〜6枚（3D の回転台を1枚含めてもよい） | 4〜7時間 | 入力 1,500〜3,000万・出力 25〜45万 | 大（少なめの約8倍） |

- 時間とトークン数は、ECHELON の砂盤シリーズ（2D の Figure 4枚と 3D 1枚。1枚あたり30分〜2時間）の実績からの概算。依頼の規模（1枚に入れる部品・動き）で上下するので、候補ごとに見積もりを直して示す。
- 費用は、トークン数の内訳（キャッシュ読み取り・キャッシュ書き込み・通常入力・出力）にその時点のモデル単価を掛けて、円とドルで示す。**単価は記憶で答えず claude-api スキルで確認する**。確認できないときは「少なめの何倍」という相対で示し、そう断る。
- 「作らない（figkit と diagram-design だけ）」も選べることを、質問文か選択肢で伝える。
- 3D（回転台）はベータ機能で、全角度の監査に15〜20分かかる。含めるときはその旨を選択肢に書く。

### 11.3 埋め込みの手順

1. **作る**：各スキルの手順どおりに作る（diagram-design は `--dark` 相当のダーク版も作るとテーマで出し分けられる。anatomy は `--light` 相当の既定とダークを持つ1ページ）。
2. **取り出す**：
   ```bash
   node scripts/embed.mjs dd 図.html --id flow-a [--dark 図-dark.html] > ext-flow-a.html
   node scripts/embed.mjs anatomy 模型.html --id mortar --out figs > ext-mortar.html
   ```
   - dd：最初の `<svg>` を取り出し、id と参照に接頭辞を付ける（同じページに何枚あっても衝突しない）。
   - anatomy：模型のページを `figs/<id>.html` に書き出し、**iframe で隔離**する（kit のスクリプトはページに1つしか置けない前提なので、直接は埋め込まない）。余白を詰める CSS、キャプションを隠す CSS、テーマを受け取るスクリプト、高さを知らせるスクリプトが足される。
3. **貼る**：出力したファイルを `build.mjs --ext` に渡す（メインスクリプトより前に入る。diagram-design の図があれば書体の読み込みも足される）。手で貼るときは `<body>` の先頭に置く。後ろに貼ると、図を差し込む時点でまだ読み込まれておらず「見つかりません」になる。図は `figs.js` で登録する。
   ```js
   F["sec-2"]=[{t:"主張のタイトル",cap:"読み方",ext:"mortar",html:()=>extFig("mortar")}];
   ```
   `ext:` を付けた図には、figkit の自動モーション（矢印の粒・なぞり点・順次点灯）と書体の上書きが掛からない。
4. **公開する**：anatomy の iframe のページは Artifact の `files` に `figs/<id>.html` として含める。ダーク版の無い diagram-design の図は、自前の紙の色の台に載せて見せる。

### 11.4 検査

- 埋め込む前：diagram-design は `python3 scripts/self_check.py 図.html`（diagram-design のスキル内）、anatomy は `node scripts/lines.mjs 模型.html`（anatomy のスキル内）を 0 件にする。
- 埋め込んだ後：§8 の verify.js に加え、外部の図ごとに「見えているか（iframe の高さが合っているか）」「ダークモードで切り替わるか」「狭幅（390px）で横スクロールしないか」を撮影して確かめる。
- 動きの約束：anatomy の模型は画面内でだけ動く（kit の既定）。`prefers-reduced-motion` では全部止まる。

### 11.5 可視化系のスキル（nn-arch・anatomy-bio・bio-micro）の中身の範囲

これらのスキルは、試すときや見せるときのための**見本**（nn-arch の U-Net・Transformer などの雛形、anatomy-bio の 9 つの場所、bio-micro の 3 つの題材）を持っている。**成果物には依頼の対象だけを入れる。見本を混ぜない。**

- 何を入れるかは、聞き取り（`references/interview.md` の 3-4）で決める。
- 作るときは、成果物用のオプションでページを作る。見本帳のオプション（`--samples`）は使わない。
  - nn-arch：`python3 scripts/build_page.py --def モデル.json --out 出力先`（渡した定義だけが入り、雛形の選択と「定義を貼る」の欄は出ない）
  - anatomy-bio：`python3 build_page.py --places seat --title 題`（入れる場所だけ。1 つなら場所の選択を出さない）
  - bio-micro：`python3 build_page.py --modes face --title 題`（入れる題材だけ。1 つなら切り替えを出さない）
  - scene3d（機器・カメラの配置）：`python3 <visual-orchestrator>/kit/scene3d/build_page.py --def 配置.json --out 出力先`。定義の書き方は `kit/scene3d/README.md`。距離・角度・高さの数値は、聞き取りで頼まれたときだけ出す（定義の `measure`：none＝出さない（既定）／dims＝図に寸法／full＝さらに 3 面図と一覧表）。資料の本文に静止画で貼るなら `node kit/scene3d/export.mjs site/test.html out` で 3 面図の SVG・PNG を書き出す
  - anatomy-bio にカメラや小道具を足す：`--scene 追加.json`（`{"place":"lab","props":[…]}`。書き方は scene3d と同じ）。数値は `--measure dims|full` を付けたときだけ出る（既定は出さない）。配置だけのページにするなら `--mode layout`（血管は既定で隠れる。見せるときは `--vessels on`。組み込みのカメラを選ぶなら `"cams":["dms"]`）
  - scene3d に人を置く：`{"kind":"person","pose":"seat","pos":[…]}`。anatomy-bio の人体が入り、体のデータ `data/body.glb.txt` が出力先に出る（公開のときに一緒に載せる）。血管は `"vessels":true` のときだけ
  - nn-arch に小道具を足す：定義に `"props":[{"kind":"camera","at":"層の id","side":"left","label_ja":"…"}]`
- 埋め込みは §11.3 の anatomy と同じ（`embed.mjs anatomy`、iframe で隔離）。layout が wide なら全幅に置く。中のページは親から画面の高さを受け取り（external.js が送る）、操作部品が画面に収まる高さにする（fit.js）。
- 埋め込む前に、ページの中の選択肢（モデル・場所・題材）を開いて、依頼に無いものが残っていないかを確かめる。

## 12. スライド形式（形がスライド・両方のとき）

聞き取りで形（`references/interview.md` の 1b）を聞き、「スライド」「両方」なら、同じ聞き取り・下書き・了承の流れのまま、出力にスライドを足す。部品は visual-orchestrator の `kit/slides/`（書き方は `kit/slides/README.md`）。

```
 聞き取り（形：資料／スライド／両方）─▶ 下書き（資料の節＋スライドの 1 枚ごと）─▶ 了承
   ├─ 資料：source.md ─ build.mjs ─▶ page.html
   └─ スライド：slides.md ─ md2deck.py ─▶ deck.json ─ build.py ─▶ slides.html
        図は資料と共通：外部のページ → embed、figkit の図 → 撮影を image、段階で出す図 → fig
```

1. 下書きに、スライドの 1 枚ごとの枠を書く（`references/draft.md`「スライドの下書き」）。割り付けの表には **「型」と「出典」の欄**を足す（型は slide-patterns の scene・case・evidence・figures・flow・matrix・table・pair・zoom・summary・limits、出典は「資料 ／ n ／ 条件」。scene は表紙の次の入口の図、case は統計の前の個別の例）。表紙は題と `kicker:`（会の名前・日付）だけにし、`sub:`（副題）は書かない。
2. 了承されたら `slides.md` を書き、yomiyasu で推敲してから組み立てる。組み立ては型を使っても使わなくても 1 本：`python3 <orchestrator>/kit/slides/make.py slides.md --out slides.html --tone <資料と同じトーン> --figs figs.js`（slide-patterns §4）。
3. `node <orchestrator>/kit/slides/check.mjs slides.html --out check` で、入りきらない文字・舞台の外・空の枠が 0 になるまで直す。撮影を目で見る。処理の流れ・構造図は、箱・線・挿絵を別々の要素で置き（1 枚の SVG にしない）、各段に挿絵を付ける。図の中の文字の重なりも確かめる。
4. Artifact に載せるときは `capabilities: {downloads: true}` を付ける（編集した結果を HTML・JSON に保存するため）。3D・動く図のページは `files` で一緒に載せる。
5. 報告では、開くと発表の画面になり、E キー（または「編集」）で編集できること、? で操作の一覧が出ること、保存した HTML を開いて印刷すると PDF にできることを伝える。
6. 両方を作るときは、資料の図をスライドに使い回し、数値と言い回しを両方でそろえる。

## 同梱ファイル

- `references/profiles.md` — 10 の型の構成・欄・枠・向く図、教示用の部品の使い分け、題の付け方、型の足し方
- `references/interview.md` — 起動時の聞き取り（読み手の前提・題を含む）の順番と選択肢
- `references/draft.md` — 本番の前に提示する下書きの書き方（図の指定の枠と例）
- `references/visuals.md` — figkit の部品・diagram-design の45種類・anatomy の見立ての一覧と使い分け
- `references/feedback.md` — 図ごとのフィードバックの受け取り方と保存の仕方
- `feedback/INDEX.md` — ユーザーが評価した図の良い例・悪い例の一覧（各例のフォルダに本文・図の登録・外部の図の元・撮影）。図を作る前に読む
- `scripts/feedback.mjs` — フィードバックを、対象の部品と一緒に `feedback/` に保存し、一覧を作り直す
- `references/style.md` — 常体・敬体の約束と確かめ方
- `assets/handbook.template.html` — 型で切り替わる汎用テンプレート（`__TITLE__ __META__ __PROFILE__ __MD__ __LAYOUT__ /*__FIGS__*/`）
- `assets/profiles.json` — 型の定義
- `scripts/build.mjs` — front matter 付きの本文・図・外部の図から1枚の HTML を組み立てる
- `scripts/hbedit.js`・`scripts/hbedit.css` — 編集モードの本体と見た目（build.mjs が埋め込む。`--no-edit` で外す）
- `scripts/add_hbedit.py` — build.mjs を通らない 1 本の HTML（レポートなど）に編集モードを差し込む（§9）
- `examples/echelon-explainer/` — 解説の型の実例（diagram-design 2枚・anatomy 2枚・figkit 2枚、敬体）

- `scripts/make.mjs` — 差し込み・組み立て・検査を 1 コマンドで（`handbook.json` を読む）
- `scripts/verify.js` — 3 つの画面幅での検査（文字・重なり・はみ出し・凡例・番号・説明文・数式）と撮影
- `scripts/contact_sheet.py` — 撮影結果を数枚ずつまとめる
- `examples/diffusion-roadmap.html` — 完成例（PyTorch→拡散モデル学習ロードマップ）
- `examples/diffusion-roadmap.template.html` — 完成例のテンプレート（図定義入り。新しい資料には `assets/handbook.template.html` を使う）
- `examples/diffusion-roadmap.source.md` — 完成例の本文 Markdown
- `scripts/embed.mjs` — diagram-design・anatomy の図を、ページに差し込む `<template>` にする（§11.3）
- `scripts/external.js` / `scripts/external.css` — 外部の図の組み込み（`extFig()`、テーマと高さの橋渡し）。テンプレートには組み込み済み