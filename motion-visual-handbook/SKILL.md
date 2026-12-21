---
name: "motion-visual-handbook"
description: "visual-orchestrator の配下で、材料（Markdown・Docs・メモ・添付）から図解とモーション入りの社内向けHTML資料と、PowerPoint型で編集できるHTMLスライドを組み立てて公開するスキル。利用者が資料・スライドを直接頼んだときも、まず visual-orchestrator を使い、聞き取り（brief.yaml）を通してからここで作る。学習ロードマップ・解説・Runbook・提案・振り返り・ハンズオン・調査比較・会議資料・進捗報告・データ収集計画の10型、常体／敬体、16:9に広げる配置と読み物の幅。下書きの了承→本番→図ごとのフィードバック保存。構造図はdiagram-design、模型はanatomy、人体・組織・AIモデルはanatomy-bio・bio-micro・nn-archと連携。"
---

# motion-visual-handbook

> **入口は visual-orchestrator**：このスキルを直接呼ばれ、聞き取りシート（`brief.yaml`）がまだ無いときは、先に visual-orchestrator の [steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md) で聞き取りをする。シートが無いと `kit/brief.mjs` の関所で止まる。

与えられた材料（Markdown、Docs、メモ、添付ファイル）を、**上からなぞれば手順がわかり、ざっと眺めれば図で流れがわかる**、落ち着いた社内向け HTML 資料に変換する。図は実際の計算値で描き、モーションは「データが流れる・順に処理される」意味を持たせて付ける。

作れる文書は 10 の型（`references/profiles.md`）。どの型も、**最初からリッチな組**（冒頭の核の図・各節の動く図・データの節の操作できるグラフ・対象に物があり 3D で分かりやすくなるなら 3D・印刷用の静止の代替）で作る（[rich-defaults.md](../visual-orchestrator/references/rich-defaults.md)。別には問わず図の一覧に推奨として書き、利用者が言った物だけ外す）。冒頭は、どの型も核の図（資料の全体像の 1 枚。front matter の `hero` に `"core":true`。rich-defaults.md §0）。見た目は共通で、型が変えるのは項目の呼び名・強調する欄・枠のラベル・特別な節・教示用の部品の有無。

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
| `collection` | データ収集計画（何を・どの配置で・どの順で集めるか） | — |

**教示用でない型に、教科書の部品を入れない。** 手計算（答えを隠す枠）・確認問題・「確かめ方」「つまずきポイント」の欄・読む目安時間・完了ボタンは、教示用の型だけで使う。報告や解説では、計算は答えを見せて書き、概要表は「要点→詳細」「結論→根拠→条件」のように情報を渡す欄にする。

## 必読（読みこぼし防止。作り始める前に、該当する行のファイルを開く）

このファイルは入口。細部は `references/` に分けてあり、節番号（§2a・§11.2 など）は分割後も同じ番号で各ファイルの見出しに残してある。**いまの作業の行は必ず開いてから進む。** 全ファイルの索引は [../visual-orchestrator/references/INDEX.md](../visual-orchestrator/references/INDEX.md)。

| 手順 | 必読ファイル |
|---|---|
| 0 最初・聞き取り | [../visual-orchestrator/steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md)（聞き方の手順と brief.yaml）、[../feedback-store/SKILL.md](../feedback-store/SKILL.md)（利用者の直しから学んだ決まり。範囲の合う「必ず」は守る）、[../visual-orchestrator/parts/INDEX.md](../visual-orchestrator/parts/INDEX.md)・[../visual-orchestrator/parts/AVOID.md](../visual-orchestrator/parts/AVOID.md)（部品庫と避ける例）、[../visual-orchestrator/references/rich-defaults.md](../visual-orchestrator/references/rich-defaults.md)（リッチな既定の組）、[references/interview.md](references/interview.md)（資料ならではの問いと選択肢）、[references/profiles.md](references/profiles.md)（10 の型） |
| 下書き | [references/draft.md](references/draft.md)、[feedback/INDEX.md](feedback/INDEX.md)（良い例・悪い例を先に読む） |
| 本文を書く | [references/style.md](references/style.md)（常体・敬体）、[../visual-orchestrator/references/writing.md](../visual-orchestrator/references/writing.md) |
| 見た目・トーン・前提の地図 | [references/design-defaults.md](references/design-defaults.md)（§2・§2a・§2b） |
| 図・枠・figkit・モーション | [references/figures-and-motion.md](references/figures-and-motion.md)（§3〜§7）、[references/visuals.md](references/visuals.md)（部品の一覧） |
| 外部の図（diagram-design・anatomy・anatomy-bio・bio-micro・nn-arch・scene3d） | [references/external-skills.md](references/external-skills.md)（§11） |
| スライド・両方 | [references/slides-mode.md](references/slides-mode.md)（§12） |
| 検証・公開・編集モード | [references/verify-publish.md](references/verify-publish.md)（§8〜§10） |
| フィードバックの保存 | [references/feedback.md](references/feedback.md) |
| 実験結果の報告・論文紹介の資料 | [../visual-orchestrator/references/policy-experiment-report.md](../visual-orchestrator/references/policy-experiment-report.md)・[../visual-orchestrator/references/policy-paper-intro.md](../visual-orchestrator/references/policy-paper-intro.md) |

## 0. 最初にやること

1. Artifact ツールで公開するので、**artifact-design スキル（または quickstart）を先に読む**。ページ契約（cdnjs のみ、:root トークンとダークモード、16px ガター、ビューポートを超えるヒーロー禁止、静止状態で内容が見えること）を守る。
2. 材料が Docs の場合は export（markdown）で本文を取り出す。タイトル行と署名は本文から外し、ヒーローに回す。
3. **聞き取りをする**：手順は visual-orchestrator の [steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md)（1 問ずつ・選択肢つき・推奨が先頭）。資料ならではの問い（型・前提・読み終えたときの状態）と選択肢は [references/interview.md](references/interview.md)。答えは作業フォルダの `brief.yaml` に書き、`node scripts/brief.mjs brief.yaml --print` が通るまで下書きを作らない。**どんな図にするかが図の一覧の了承で決まるまで、図を作らない。** 読み手の専門度を聞いたら、**前提の地図**（[design-defaults.md](references/design-defaults.md) §2b）を作って、どの前提を説明し、どれを省くかを決める。見た目の**トーン**は聞き取りで選んでもらい、表紙を見て決めたいと言われたら、下書きで違う 3 案の表紙を見せる（[design-defaults.md](references/design-defaults.md) §2a）。
4. **下書きを作って提示する**（`references/draft.md`）：図を指定する前に `feedback/INDEX.md`（ユーザーが評価した良い例・悪い例）を読み、良い例に倣い、悪い例の教訓を避ける。本番の前に、見出しの全体・概要表の中身・図の指定を書いた Markdown の下書き（`draft.md`）を作り、返答に貼って了承を取る。図の指定には、図ごとに**使うスキルと種類**（`references/visuals.md` の名前。例「diagram-design・loop」「figkit・lineChart」「anatomy・砂盤（Figure）」）と、**どんなイメージになるか**（配置・強調・動き）を書く。**了承されるまで、本番の本文・図・外部の図は作らない。** 了承をもらったら `brief.yaml` を `plan.approved: yes | asked` にする。 下書きには、前提の地図の表（[design-defaults.md](references/design-defaults.md) §2b）と、違うトーン 3 案の表紙を並べた画像（[design-defaults.md](references/design-defaults.md) §2a、visual-tones §4）も添える。
5. 選んだ型に近い実例を開く：`examples/echelon-explainer/`（解説・本文と図と外部の図の分け方）、`examples/diffusion-roadmap.*`（学習ロードマップの完成形。構成だけを見る。常体と敬体が混ざっているので文体の手本にしない）。

## 1. ワークフロー

了承された下書きを元に、次の順で本番を作る。

1. **本文を書く**（`source.md`）：文章は visual-orchestrator の `references/writing.md`（平易な文・指標は正式な名前・略語の初出展開・独自の指標の定義・話の流れ・引き算の設計）に従う。先頭の front matter に `profile`・`style`・`audience`（専門度と深さ）・`reader`（読み手と前提。ページには出さない）・`title`・`layout`（wide か read）・冒頭の核の図（`hero`、`"core":true`）の情報を書く。**冒頭に数値を並べない**（`meta` は使わない。数値は本文の中で、意味の分かる文と一緒に出す）。**題は「対象＋文書の種類」**（例「装甲車（IFV）設計概要」「迫撃砲の命中精度 調査報告」）にし、主張はリード（`lead`）に回す。**副題は付けない**（`arch`・`archAccent` は書かない。聞き取りでも下書きでも副題を案に出さない）。読み手が対象を知らないときは `## 前提` の節を最初に置く。見出しは型の約束どおり（## 章・特別な節 / ### `<項目の語> N：題`）、各項目に概要表（`- **欄**：…`）と枠（[figures-and-motion.md](references/figures-and-motion.md) §3）を入れる。書き方は `references/profiles.md`、文末は `references/style.md` に従う。本文に `</script>` を含めない。
2. **図を作る**：下書きの図の指定どおりに作る（指定を変えるなら、先にユーザーに伝える）。`figs.js` に `add("phase-1",[…])` のように登録だけを書く（部品はテンプレートにある）。figkit で足りない図は diagram-design・anatomy に任せる（[external-skills.md](references/external-skills.md) §11）。**anatomy の模型を作る前に、必ず枚数を3パターンで質問する**（[external-skills.md](references/external-skills.md) §11.2）。
3. **組み立てる**：
   ```bash
   node scripts/build.mjs --md source.md --figs figs.js --out page.html [--ext ext-a.html ext-b.html …]   # --ext は繰り返してもよい
   ```
   ふつうは `node scripts/make.mjs 作業フォルダ` で、聞き取りシートの関所（`brief.yaml`。本番は `plan.approved: yes` も要る）→ 組み立て → 文章の検査 → 3 つの画面幅の検査を 1 本で回す（下書きの試しは `--draft`。止まったときの意味は visual-orchestrator の [steps/4-build.md](../visual-orchestrator/steps/4-build.md)）。
   汎用テンプレート `assets/handbook.template.html` に、型（`assets/profiles.json`）・ヒーロー・本文・図・外部の図を入れて1枚にする。表示される「型・文体」が聞き取りの結果と合っているか確かめる。front matter の `tone:` が standard 以外なら、ここで visual-tones §3 の手順でトーンを差し込む（検証の前。standard でも表現の技の CSS は差し込む）。「注意:」が出たら（題に文書の種類が無い・reader が無い・教示用でない型に教示用の部品がある）、本文を直してから進む。
4. **モーションを足す**：figkit の mount() が矢印の粒・曲線のなぞり点・ブロックの順次点灯を自動で付ける。図固有の動き（canvas の o.anim）を足す（[figures-and-motion.md](references/figures-and-motion.md) §7）。
5. **検証する**：`scripts/verify.js` で全図を撮影し、`scripts/contact_sheet.py` でまとめて目視（[verify-publish.md](references/verify-publish.md) §8）。外部の図は、埋め込む前に各スキルの検査を通す（[external-skills.md](references/external-skills.md) §11.4）。
6. **公開・報告**（[verify-publish.md](references/verify-publish.md) §9）。報告に「図の右上の「フィードバック」を押してチャットに貼り、評価とコメントを書いて送ってください」と必ず添える。
7. **フィードバックを保存する**（`references/feedback.md`）：貼られた文面ごとに、評価・コメントと、エージェントが書く教訓を `items.json` にまとめ、`node scripts/feedback.mjs save --json items.json` を実行する。対象の図の部品（本文の項目・図の登録・外部の図の元・撮影）が `feedback/examples/` に保存され、`feedback/INDEX.md` が作り直される。教訓がスキルの決まりに足すべきものなら、修正案を示して了承を得てから直す。

## 同梱ファイル

- [references/profiles.md](references/profiles.md) — 10 の型の構成・欄・枠・向く図、教示用の部品の使い分け、題の付け方、型の足し方
- [references/interview.md](references/interview.md) — 資料ならではの聞き取りの問いと選択肢（聞き方の手順は visual-orchestrator の steps/1-hearing.md）
- `scripts/brief.mjs`：聞き取りシート（brief.yaml）の検査。make.mjs が最初に回す（visual-orchestrator の kit/brief.mjs と同じ中身）
- [references/draft.md](references/draft.md) — 本番の前に提示する下書きの書き方（図の指定の枠と例）
- [references/visuals.md](references/visuals.md) — figkit の部品・diagram-design の45種類・anatomy の見立ての一覧と使い分け
- [references/feedback.md](references/feedback.md) — 図ごとのフィードバックの受け取り方と保存の仕方
- [feedback/INDEX.md](feedback/INDEX.md) — ユーザーが評価した図の良い例・悪い例の一覧（各例のフォルダに本文・図の登録・外部の図の元・撮影）。図を作る前に読む
- [references/style.md](references/style.md) — 常体・敬体の約束と確かめ方
- [references/design-defaults.md](references/design-defaults.md) — 既定のデザイン・トーン・前提の地図（§2・§2a・§2b）
- [references/figures-and-motion.md](references/figures-and-motion.md) — 枠・図の種類・ページの骨格・figkit・モーション（§3〜§7）
- [references/verify-publish.md](references/verify-publish.md) — 検証・公開・編集モード・コツ（§8〜§10）
- [references/external-skills.md](references/external-skills.md) — 外部スキルとの連携（§11）
- [references/slides-mode.md](references/slides-mode.md) — スライド形式（§12）
- `scripts/feedback.mjs` — フィードバックを、対象の部品と一緒に `feedback/` に保存し、一覧を作り直す
- `assets/handbook.template.html` — 型で切り替わる汎用テンプレート（`__TITLE__ __META__ __PROFILE__ __MD__ __LAYOUT__ /*__FIGS__*/`）
- `assets/profiles.json` — 型の定義
- `scripts/build.mjs` — front matter 付きの本文・図・外部の図から1枚の HTML を組み立てる
- `scripts/hbedit.js`・`scripts/hbedit.css` — 編集モードの本体と見た目（build.mjs が埋め込む。`--no-edit` で外す）。幅の 3 段切替（狭・標準・広。`widthTarget`）も持つ（README「幅の 3 段切替」）
- `scripts/add_hbedit.py` — build.mjs を通らない 1 本の HTML（レポートなど）に編集モードを差し込む（[verify-publish.md](references/verify-publish.md) §9）
- `examples/echelon-explainer/` — 解説の型の実例（diagram-design 2枚・anatomy 2枚・figkit 2枚、敬体）
- `scripts/make.mjs` — 差し込み・組み立て・検査を 1 コマンドで（`handbook.json` を読む）
- `scripts/verify.js` — 3 つの画面幅での検査（文字・重なり・はみ出し・凡例・番号・説明文・数式）と撮影
- `scripts/contact_sheet.py` — 撮影結果を数枚ずつまとめる
- `examples/diffusion-roadmap.html` — 完成例（PyTorch→拡散モデル学習ロードマップ）
- `examples/diffusion-roadmap.template.html` — 完成例のテンプレート（図定義入り。新しい資料には `assets/handbook.template.html` を使う）
- `examples/diffusion-roadmap.source.md` — 完成例の本文 Markdown
- `scripts/embed.mjs` — diagram-design・anatomy の図を、ページに差し込む `<template>` にする（[external-skills.md](references/external-skills.md) §11.3）
- `scripts/external.js` / `scripts/external.css` — 外部の図の組み込み（`extFig()`、テーマと高さの橋渡し）。テンプレートには組み込み済み
