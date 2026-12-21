# motion-visual-handbook：同梱ファイル

**このファイルを読むとき**：どのスクリプト・テンプレート・実例がどこにあり、何をするかを調べるとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[workflow.md](workflow.md)

## 同梱ファイル

- [references/profiles.md](profiles.md) — 10 の型の構成・欄・枠・向く図、教示用の部品の使い分け、題の付け方、型の足し方
- [references/interview.md](interview.md) — 資料ならではの聞き取りの問いと選択肢（聞き方の手順は visual-orchestrator の steps/1-hearing.md）
- `scripts/brief.mjs`：聞き取りシート（brief.yaml）の検査。make.mjs が最初に回す（visual-orchestrator の kit/brief.mjs と同じ中身）
- [references/draft.md](draft.md) — 本番の前に提示する下書きの書き方（図の指定の枠と例）
- [references/visuals.md](visuals.md) — figkit の部品・diagram-design の45種類・anatomy の見立ての一覧と使い分け
- [references/feedback.md](feedback.md) — 図ごとのフィードバックの受け取り方と保存の仕方
- [feedback/INDEX.md](../feedback/INDEX.md) — ユーザーが評価した図の良い例・悪い例の一覧（各例のフォルダに本文・図の登録・外部の図の元・撮影）。図を作る前に読む
- [references/style.md](style.md) — 常体・敬体の約束と確かめ方
- [references/design-defaults.md](design-defaults.md) — 既定のデザイン・トーン・前提の地図（§2・§2a・§2b）
- [references/figures-and-motion.md](figures-and-motion.md) — 枠・図の種類・ページの骨格・figkit・モーション（§3〜§7）
- [references/verify-publish.md](verify-publish.md) — 検証・公開・編集モード・コツ（§8〜§10）
- [references/external-skills.md](external-skills.md) — 外部スキルとの連携（§11）
- [references/slides-mode.md](slides-mode.md) — スライド形式（§12）
- `scripts/feedback.mjs` — フィードバックを、対象の部品と一緒に `feedback/` に保存し、一覧を作り直す
- `assets/handbook.template.html` — 型で切り替わる汎用テンプレート（`__TITLE__ __META__ __PROFILE__ __MD__ __LAYOUT__ /*__FIGS__*/`）
- `assets/profiles.json` — 型の定義
- `scripts/build.mjs` — front matter 付きの本文・図・外部の図から1枚の HTML を組み立てる
- `scripts/hbedit.js`・`scripts/hbedit.css` — 編集モードの本体と見た目（build.mjs が埋め込む。`--no-edit` で外す）。幅の 3 段切替（狭・標準・広。`widthTarget`）も持つ（README「幅の 3 段切替」）
- `scripts/add_hbedit.py` — build.mjs を通らない 1 本の HTML（レポートなど）に編集モードを差し込む（[verify-publish.md](verify-publish.md) §9）
- `examples/echelon-explainer/` — 解説の型の実例（diagram-design 2枚・anatomy 2枚・figkit 2枚、敬体）
- `scripts/make.mjs` — 差し込み・組み立て・検査を 1 コマンドで（`handbook.json` を読む）
- `scripts/verify.js` — 3 つの画面幅での検査（文字・重なり・はみ出し・凡例・番号・説明文・数式）と撮影
- `scripts/contact_sheet.py` — 撮影結果を数枚ずつまとめる
- `examples/diffusion-roadmap.html` — 完成例（PyTorch→拡散モデル学習ロードマップ）
- `examples/diffusion-roadmap.template.html` — 完成例のテンプレート（図定義入り。新しい資料には `assets/handbook.template.html` を使う）
- `examples/diffusion-roadmap.source.md` — 完成例の本文 Markdown
- `scripts/embed.mjs` — diagram-design・anatomy の図を、ページに差し込む `<template>` にする（[external-skills.md](external-skills.md) §11.3）
- `scripts/external.js` / `scripts/external.css` — 外部の図の組み込み（`extFig()`、テーマと高さの橋渡し）。テンプレートには組み込み済み
