# motion-visual-handbook：最初にやること（§0）とワークフロー（§1）の全文

**このファイルを読むとき**：作り始めるとき（聞き取り・下書き・本文・図・組み立て・検証・公開・フィードバックの各手順の細部を確かめるとき）（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)（要点）／[interview.md](interview.md)／[draft.md](draft.md)／[design-defaults.md](design-defaults.md)／[verify-publish.md](verify-publish.md)

## 0. 最初にやること

1. Artifact ツールで公開するので、**artifact-design スキル（または quickstart）を先に読む**。ページ契約（cdnjs のみ、:root トークンとダークモード、16px ガター、ビューポートを超えるヒーロー禁止、静止状態で内容が見えること）を守る。
2. 材料が Docs の場合は export（markdown）で本文を取り出す。タイトル行と署名は本文から外し、ヒーローに回す。
3. **聞き取りをする**：手順は visual-orchestrator の [steps/1-hearing.md](../../visual-orchestrator/steps/1-hearing.md)（1 問ずつ・選択肢つき・推奨が先頭）。資料ならではの問い（型・前提・読み終えたときの状態）と選択肢は [references/interview.md](interview.md)。答えは作業フォルダの `brief.yaml` に書き、`node scripts/brief.mjs brief.yaml --print` が通るまで下書きを作らない。**どんな図にするかが図の一覧の了承で決まるまで、図を作らない。** 読み手の専門度を聞いたら、**前提の地図**（[design-defaults.md](design-defaults.md) §2b）を作って、どの前提を説明し、どれを省くかを決める。見た目の**トーン**は聞き取りで選んでもらい、表紙を見て決めたいと言われたら、下書きで違う 3 案の表紙を見せる（[design-defaults.md](design-defaults.md) §2a）。
4. **下書きを作って提示する**（`references/draft.md`）：図を指定する前に `feedback/INDEX.md`（ユーザーが評価した良い例・悪い例）を読み、良い例に倣い、悪い例の教訓を避ける。本番の前に、見出しの全体・概要表の中身・図の指定を書いた Markdown の下書き（`draft.md`）を作り、返答に貼って了承を取る。図の指定には、図ごとに**使うスキルと種類**（`references/visuals.md` の名前。例「diagram-design・loop」「figkit・lineChart」「anatomy・砂盤（Figure）」）と、**どんなイメージになるか**（配置・強調・動き）を書く。**了承されるまで、本番の本文・図・外部の図は作らない。** 了承をもらったら `brief.yaml` を `plan.approved: yes | asked` にする。 下書きには、前提の地図の表（[design-defaults.md](design-defaults.md) §2b）と、違うトーン 3 案の表紙を並べた画像（[design-defaults.md](design-defaults.md) §2a、visual-tones §4）も添える。
5. 選んだ型に近い実例を開く：`examples/echelon-explainer/`（解説・本文と図と外部の図の分け方）、`examples/diffusion-roadmap.*`（学習ロードマップの完成形。構成だけを見る。常体と敬体が混ざっているので文体の手本にしない）。

## 1. ワークフロー

了承された下書きを元に、次の順で本番を作る。

1. **本文を書く**（`source.md`）：文章は visual-orchestrator の `references/writing.md`（平易な文・指標は正式な名前・略語の初出展開・独自の指標の定義・話の流れ・引き算の設計）に従う。先頭の front matter に `profile`・`style`・`audience`（専門度と深さ）・`reader`（読み手と前提。ページには出さない）・`title`・`layout`（wide か read）・冒頭の核の図（`hero`、`"core":true`）の情報を書く。**冒頭に数値を並べない**（`meta` は使わない。数値は本文の中で、意味の分かる文と一緒に出す）。**題は「対象＋文書の種類」**（例「装甲車（IFV）設計概要」「迫撃砲の命中精度 調査報告」）にし、主張はリード（`lead`）に回す。**副題は付けない**（`arch`・`archAccent` は書かない。聞き取りでも下書きでも副題を案に出さない）。読み手が対象を知らないときは `## 前提` の節を最初に置く。見出しは型の約束どおり（## 章・特別な節 / ### `<項目の語> N：題`）、各項目に概要表（`- **欄**：…`）と枠（[figures-and-motion.md](figures-and-motion.md) §3）を入れる。書き方は `references/profiles.md`、文末は `references/style.md` に従う。本文に `</script>` を含めない。
2. **図を作る**：下書きの図の指定どおりに作る（指定を変えるなら、先にユーザーに伝える）。`figs.js` に `add("phase-1",[…])` のように登録だけを書く（部品はテンプレートにある）。figkit で足りない図は diagram-design・anatomy に任せる（[external-skills.md](external-skills.md) §11）。**anatomy の模型を作る前に、必ず枚数を3パターンで質問する**（[external-skills.md](external-skills.md) §11.2）。
3. **組み立てる**：
   ```bash
   node scripts/build.mjs --md source.md --figs figs.js --out page.html [--ext ext-a.html ext-b.html …]   # --ext は繰り返してもよい
   ```
   ふつうは `node scripts/make.mjs 作業フォルダ` で、聞き取りシートの関所（`brief.yaml`。本番は `plan.approved: yes` も要る）→ 組み立て → 文章の検査 → 3 つの画面幅の検査を 1 本で回す（下書きの試しは `--draft`。止まったときの意味は visual-orchestrator の [steps/4-build.md](../../visual-orchestrator/steps/4-build.md)）。
   汎用テンプレート `assets/handbook.template.html` に、型（`assets/profiles.json`）・ヒーロー・本文・図・外部の図を入れて1枚にする。表示される「型・文体」が聞き取りの結果と合っているか確かめる。front matter の `tone:` が standard 以外なら、ここで visual-tones §3 の手順でトーンを差し込む（検証の前。standard でも表現の技の CSS は差し込む）。「注意:」が出たら（題に文書の種類が無い・reader が無い・教示用でない型に教示用の部品がある）、本文を直してから進む。
4. **モーションを足す**：figkit の mount() が矢印の粒・曲線のなぞり点・ブロックの順次点灯を自動で付ける。図固有の動き（canvas の o.anim）を足す（[figures-and-motion.md](figures-and-motion.md) §7）。
5. **検証する**：`scripts/verify.js` で全図を撮影し、`scripts/contact_sheet.py` でまとめて目視（[verify-publish.md](verify-publish.md) §8）。外部の図は、埋め込む前に各スキルの検査を通す（[external-skills.md](external-skills.md) §11.4）。
6. **公開・報告**（[verify-publish.md](verify-publish.md) §9）。報告に「図の右上の「フィードバック」を押してチャットに貼り、評価とコメントを書いて送ってください」と必ず添える。
7. **フィードバックを保存する**（`references/feedback.md`）：貼られた文面ごとに、評価・コメントと、エージェントが書く教訓を `items.json` にまとめ、`node scripts/feedback.mjs save --json items.json` を実行する。対象の図の部品（本文の項目・図の登録・外部の図の元・撮影）が `feedback/examples/` に保存され、`feedback/INDEX.md` が作り直される。教訓がスキルの決まりに足すべきものなら、修正案を示して了承を得てから直す。
