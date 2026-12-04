# スキルの修正の記録（zip に入れるもの）

元：orig/ ／ 直したもの：work/

| 件 | ファイル | 中身 |
|---|---|---|
| 高・コード埋め込み | orchestrator kit/slides/patterns.py・figs_patterns.js（新規）、slide-patterns SKILL.md §4・§6 | SKILL.md からコードを消し、kit/slides の本物のファイルを $K/ で呼ぶ |
| 高・検査 | kit/slides/patterns.py | 読み取りの数・40 字・@ の有無・出典の n・造語を「注意」で出す（枚の番号つき、止めない）。注意の件数を最後に出す |
| 高・textlint | kit/textlint.mjs（handbook scripts/ の写しも同じに） | 出典の帯を本文の字数に数えない。「最高」は後ろに名詞が続く複合語（最高血圧・最高値…）を除く。造語の検査。リンク経由の道でも直接実行で動く |
| 中・SD | kit/textlint.mjs | SD を KNOWN から外した |
| 用語の決まり（ka 了承、terms/rule-draft.md） | orchestrator SKILL.md 文章と構成、references/writing.md §0・§1・§2b、handbook SKILL.md 読み手の表・§1、slide-patterns §1-10・原稿の例 | 平易にするのは文だけ。指標は正式名＋初出で補う。独自の指標は式で定義するページ |
| 用語の一覧 | kit/terms.json（新規、handbook scripts/ にも） | 造語→論文の呼び方。textlint と patterns.py が読む |
| 高・textlint（ka の案） | kit/textlint.mjs | 「最高」は語の終わり（文末・句読点・助詞の前）に来るときだけ弾く。最高血圧は SBP の注意へ |
| 高・fig#名前 | kit/slides/md2deck.py・deck.js・patterns.py、slide-patterns §2 | fig の置き場所の名前を name ではなく label に入れる。結ぶ線は label でも引ける。patterns.py の戻す処理は消した |
| 高・道を 1 本 | kit/slides/make.py（新規）、kit/slides/README.md、slide-patterns §4、orchestrator SKILL.md、handbook SKILL.md | md2deck → patterns → build → トーン → check を 1 行で。--html の道は手順から消した（md2deck の機能は残す） |
| 低・トーンの写し | kit/tones/（新規：editorial・blueprint・sketch・moves.css、inject.py）、visual-tones §3・§4・§6・§7.1 | SKILL.md の CSS とコードを消し、本物のファイルを指す |
| 高・yomiyasu | yomiyasu（upstream/ に 29d67cc を同梱、SKILL.md §1・§2・§2b）、orchestrator §6 | 取ってこない。回せないときは textlint＋5 観点＋報告 |
| 入口だけの 5 つを同梱版に（2026-11-30、ka の依頼） | anatomy（1482e84、作例の PDF と明るい版の HTML は除く）・diagram-design（0b9b10c）・design-to-motion（5e57840）・landing-page-design（ded7efc）・motionsites-web-builder（faa30d5） | 本体を upstream/ に入れ、取ってこない。SKILL.md を日本語の入口に書き直し、§2b「スクリプトを回せないとき」を足した。利用者の決まり（日本語・選択肢・Artifact・MotionSites の宣伝を外す）はそのまま |
| nn-arch：注意の重みの弧（2026-12-03、ka の了承「正式に足して」） | nn-arch（VERSION 2026.12.03-1）：scripts/attnarcs.mjs（新規）・export.mjs・SKILL.md・CHANGES.md・examples/attention_arcs*.json・*.png。12/2 の 3D の拡張（弧・板の重ね・語のブロック・illust3d.js）も重ねた | 定義の最上位 `"kind":"attention_arcs"`（tokens・query・weights）で、語の列の上に注意の重みの弧を描く。plate・paper・patent・illust（文字・背景なし）の SVG と PNG。見本は k7 の入口の絵の上半分と画素で一致 |
| visual-orchestrator：部品庫に k7・k8 の入口の絵（2026-12-03 05:00 ka「どちらもいい感じです」） | parts/k7-attention-entry・k8-kalman-entry（新規）、parts/INDEX.md・AVOID.md・k7-attention・k8-kalman の README、SKILL.md §3.8、CHANGELOG.md | 部品 38 件。k8 の README に「3D と数式のつながりの 1 枚」の汎用の型 |
| visual-orchestrator：編集機能 kit/edit（2026-12-03、ka の決まり「レポートやスライドには編集機能を必ず付ける」） | kit/edit/（add_edit.py・edit.js・edit.css・README.md、新規）、kit/slides/make.py・README.md、SKILL.md、CHANGELOG.md | 文章をその場で直す部品。db の edits に 1 文ずつ保存（ページ全体は再公開しない）。元の文のハッシュで古い編集を適用しない。make.py の最後で add_edit.py を呼ぶ。SKILL.md に「必ず付ける。公開時に capabilities を渡す」を決まりとして追加 |
| visual-orchestrator：編集を PowerPoint 型（kit/slides/editor.js）に一本化（2026-12-03、ka の方針「別機能を作らない」） | kit/edit → kit/dbsave（dbsave.js・deck_share.js・report_editor.js/.css・add_report_editor.py・README.md）、kit/slides/make.py・build.py・deck.js・editor.js・README.md、SKILL.md、CHANGELOG.md | スライドの「文章を直す」を外し、editor.js に「公開に保存」（db の edits）を足した。レポートは同じ操作体系（E・元に戻す・やり直し・ノート）の report_editor.js。VERSION は変えない |
| motion-visual-handbook：編集モード hbedit をスキル化（2026-12-03、ka「スキル化してレポートに使う」） | scripts/hbedit.js・hbedit.css・add_hbedit.py（新規）、build.mjs・assets/handbook.template.html、SKILL.md §9・README・CHANGELOG（新規）、VERSION 2026.12.03 | 実績ページの編集（PowerPoint 型。文章・図の部品・並べ替え、HTML／JSON 保存）を build.mjs が埋め込む。公開に保存（db の edits、hb.<文書ID>）は任意。番号のずれ（図の置き直しが先に走る）・head の template を落とす不具合を直した。build.mjs を通らない 1 本の HTML には add_hbedit.py と HB_CONFIG |
| 2026-12-03 反映（clone を正本に） | slide-patterns・visual-tones の SKILL.md（作業の最新に）、visual-orchestrator（編集の一本化：report_editor 系を削除、SKILL.md・CHANGELOG・kit/dbsave/README を直す、資料の手本の 1 行）、parts/nhk-entry-scene（新規）、parts/INDEX.md・AVOID.md | hbedit・kit/dbsave・editor.js・parts・nn-arch attention arcs・brain-bio は clone に反映済みだった |
| 2026-12-04 方針の明記・説明文の整理・README・サンプル（ka の依頼） | visual-orchestrator references/（policy-paper-intro・policy-experiment-report・experiment-plot-checklist・recipes・common-rules・math-graphs・entry-and-realdata・parts-library・capture-and-kit・dimensions-fallbacks・INDEX を新設、SKILL.md を入口に）、motion-visual-handbook references/（design-defaults・figures-and-motion・verify-publish・external-skills・slides-mode を新設、SKILL.md を入口に）、anatomy-bio（DESIGN.md から references/design-callouts.md を分離）、全スキルの README.md、samples/、tools/check_skill_docs.py、ルート README、SKILLS.md | 全 md を 300 行以下、リンク切れなし、全 md が索引から到達できる状態にした（`python3 tools/check_skill_docs.py` で 0 件）。upstream/・examples/ 配下は触っていない |
| 2026-12-04 他者作スキルを台帳＋取得スクリプトに（ka の方針） | upstreams.json・tools/setup.py・tools/UPSTREAMS.md・.github/workflows/upstream-check.yml（新規）、LICENSE・THIRD_PARTY_NOTICES.md（新規）、6 スキルの SKILL.md・README、README・SKILLS・.gitignore | 他者作 6 スキルの `upstream/` をリポジトリから外し、clone 後に `python3 tools/setup.py` で元から取る（版は 40 桁の commit と内容の指紋で固定。`--latest` で最新）。MotionSites の examples・media を外した。diagram-design の THIRD_PARTY_LICENSES.md と yomiyasu の UNICODE-LICENSE.txt（同梱漏れ）は取得時に付く。週 1 の確認が新しい版を Issue にする |
