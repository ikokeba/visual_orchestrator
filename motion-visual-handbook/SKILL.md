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

## 0〜1. 手順の要点（全文は [references/workflow.md](references/workflow.md)。作り始める前に必ず開く）

**最初にやること（§0）**

1. Artifact ツールで公開するので、**artifact-design スキル（または quickstart）を先に読む**。ページ契約（cdnjs のみ、:root トークンとダークモード、16px ガター、ビューポートを超えるヒーロー禁止、静止状態で内容が見えること）を守る。
2. Docs の材料は export（markdown）で本文を取り出す。タイトル行と署名は本文から外し、ヒーローに回す。
3. **聞き取りをする**（[steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md)・[references/interview.md](references/interview.md)）。答えは `brief.yaml` に書き、`node scripts/brief.mjs brief.yaml --print` が通るまで下書きを作らない。**どんな図にするかが図の一覧の了承で決まるまで、図を作らない。** 前提の地図（§2b）とトーン（§2a）もここで決める。
4. **下書きを作って提示する**（`references/draft.md`）：先に `feedback/INDEX.md` を読む。図ごとに**使うスキルと種類**と**どんなイメージになるか**を書き、前提の地図の表と違うトーン 3 案の表紙を添える。**了承されるまで、本番の本文・図・外部の図は作らない。** 了承をもらったら `brief.yaml` を `plan.approved: yes | asked` にする。
5. 選んだ型に近い実例を開く（`examples/echelon-explainer/`、`examples/diffusion-roadmap.*`。後者は文体の手本にしない）。

**ワークフロー（§1）**

1. **本文を書く**（`source.md`、`references/writing.md` に従う。front matter の欄は全文）。**冒頭に数値を並べない**（`meta` は使わない）。**題は「対象＋文書の種類」**にし、主張はリード（`lead`）に回す。**副題は付けない**（`arch`・`archAccent` は書かない）。読み手が対象を知らないときは `## 前提` の節を最初に置く。本文に `</script>` を含めない。
2. **図を作る**：下書きの図の指定どおりに作る（指定を変えるなら、先にユーザーに伝える）。**anatomy の模型を作る前に、必ず枚数を3パターンで質問する**（§11.2）。
3. **組み立てる**：ふつうは `node scripts/make.mjs 作業フォルダ`（関所 → 組み立て → 文章の検査 → 3 つの画面幅の検査。下書きの試しは `--draft`）。単体は `node scripts/build.mjs --md source.md --figs figs.js --out page.html [--ext …]`。`tone:` が standard 以外なら visual-tones §3 の手順でトーンを差し込む（検証の前）。「注意:」が出たら、本文を直してから進む。
4. **モーションを足す**（§7）。
5. **検証する**：`scripts/verify.js` と `scripts/contact_sheet.py`（§8）。外部の図は、埋め込む前に各スキルの検査を通す（§11.4）。
6. **公開・報告**（§9）。報告に「図の右上の「フィードバック」を押してチャットに貼り、評価とコメントを書いて送ってください」と必ず添える。
7. **フィードバックを保存する**（`references/feedback.md`、`node scripts/feedback.mjs save --json items.json`）。教訓がスキルの決まりに足すべきものなら、修正案を示して了承を得てから直す。

## 同梱ファイル

スクリプト・テンプレート・実例の一覧：[references/files.md](references/files.md)
