# visual-orchestrator：指揮役。kit・部品庫・方針・レシピ

配下のビジュアル系スキルを、用途に合わせて、どれを・どの順で・どこで止めて確認するか決めて動かす。スライド・図表・3D の共通の部品（kit）と、ka が good を付けた部品庫（parts）を持つ。

- **いつ使うか**：資料・スライド・LP・動画・図版・論文紹介・実験結果の解説など、ビジュアル系の成果物を作るとき。最初に読むスキル。
- **入口**：[SKILL.md](SKILL.md)（必読の表つき）。全ファイルの索引は [references/INDEX.md](references/INDEX.md)。

## 主なファイル

- `references/`：レシピ・共通の決まり・方針 A（論文紹介）・方針 B（実験結果解説）ほか
- `kit/`：`slides/`（make.py）・`dataplots/`・`scene3d/`・`simready/`・`tones/` など
- `parts/`：部品庫（[INDEX.md](parts/INDEX.md)・[AVOID.md](parts/AVOID.md)）
- `scripts/`：`release.py`・`selftest.mjs`

## 使い方（最小）

```bash
python3 visual-orchestrator/kit/slides/make.py visual-orchestrator/kit/slides/examples/sample.slides.md --out /tmp/out.html --no-check
```

## 関連スキル

全スキル：[../SKILLS.md](../SKILLS.md)

## 出典・ライセンス

three.js（MIT）、BodyParts3D（CC BY 4.0）、SimReady（許可は個別）ほか。ルートの [../README.md](../README.md) を参照。
