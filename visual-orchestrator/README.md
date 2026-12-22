# visual-orchestrator：指揮役。kit・部品庫・方針・レシピ

配下のビジュアル系スキルを、用途に合わせて、どれを・どの順で・どこで止めて確認するか決めて動かす。スライド・図表・3D の共通の部品（kit）と、ka が good を付けた部品庫（parts）を持つ。

- **いつ使うか**：資料・スライド・LP・動画・図版・論文紹介・実験結果の解説など、ビジュアル系の成果物を作るとき。最初に読むスキル。
- **入口**：[SKILL.md](SKILL.md)（6 つの手順のチェックリストつき。手順は `steps/`）。全ファイルの索引は [references/INDEX.md](references/INDEX.md)。

## 主なファイル

- `steps/`：作る順の 6 つの手順（[1-hearing](steps/1-hearing.md)・[2-plan](steps/2-plan.md)・[3-figures](steps/3-figures.md)・[4-build](steps/4-build.md)・[5-check](steps/5-check.md)・[6-report](steps/6-report.md)）。各段で 1 つだけ開く
- `kit/brief.mjs`・`kit/brief.template.yaml`：聞き取りシート（brief.yaml）の検査と雛形
- `references/`：レシピ・共通の決まり・方針 A（論文紹介）・方針 B（実験結果解説）ほか
- `kit/`：`slides/`（make.py）・`dataplots/`・`scene3d/`・`simready/`・`figref/`（核の図の配置の見本）・`tones/` など
- `parts/`：部品庫（[INDEX.md](parts/INDEX.md)・[AVOID.md](parts/AVOID.md)）
- `scripts/`：`release.py`・`selftest.mjs`

## 使い方（最小）

```bash
python3 visual-orchestrator/kit/slides/make.py visual-orchestrator/kit/slides/examples/sample.slides.md --out /tmp/out.html --no-check --no-brief   # 見本を試すだけ（本番は聞き取りシート brief.yaml が要る）
```

## 関連スキル

全スキル：[../SKILLS.md](../SKILLS.md)

## 出典・ライセンス

three.js（MIT）、BodyParts3D（CC BY 4.0）、SimReady（許可は個別）ほか。ルートの [../README.md](../README.md) を参照。
