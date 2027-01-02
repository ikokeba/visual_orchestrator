# visual_orchestrator

資料・スライド・図・3D・動くページを作る、**ビジュアル系スキルの一式**。指揮役の `visual-orchestrator` が、配下のスキルを用途に合わせて順に使う。作り方の方針は 2 つある。

- 論文・概念の紹介：入口は NHK 風の絵、核の図は白地の技術文書型にする。
- 実験結果の説明：要約版と、プロットを多数付けた全量版の 2 層にする。

## どれから読むか

| あなたの目的 | 最初に開くファイル |
|---|---|
| 何を作るか決まっていない・全体を知りたい | [visual-orchestrator/SKILL.md](visual-orchestrator/SKILL.md)（6 つの手順のチェックリストつき） |
| 作業から読むファイルを探す | [visual-orchestrator/references/INDEX.md](visual-orchestrator/references/INDEX.md)（全ファイルの一覧は [INDEX-files.md](visual-orchestrator/references/INDEX-files.md)） |
| 論文・概念の紹介を作る | [方針 A](visual-orchestrator/references/policy-paper-intro.md) |
| 実験結果の説明・解説を作る | [方針 B](visual-orchestrator/references/policy-experiment-report.md)・[plot のチェックリスト](visual-orchestrator/references/experiment-plot-checklist.md) |
| オフィス・教室・空調・カメラの配置・卓上ロボットの図を作る | [選び方・用語と式・公開データ](visual-orchestrator/references/indoor-robot.md) |
| 出来上がりの例を見る | [visual-orchestrator/samples/README.md](visual-orchestrator/samples/README.md) |
| 変えた点を知る | [CHANGES.md](CHANGES.md)・各スキルの CHANGELOG |
| スキルを直した効果を数字で確かめる | [eval/README.md](eval/README.md)（お題 8 つ・物差し 12・モデルの比較） |

## スキル一覧（1 行ずつ）

| スキル | 役割 |
|---|---|
| [visual-orchestrator](visual-orchestrator/README.md) | 指揮役。kit（スライド・図表・3D・トーン）、部品庫 parts、方針、レシピ |
| [motion-visual-handbook](motion-visual-handbook/README.md) | 図解とモーション入りの社内向け HTML 資料と、編集できるスライド |
| [slide-patterns](slide-patterns/README.md) | 根拠を主にしたスライドの配置の型と出典の帯 |
| [visual-tones](visual-tones/README.md) | 見た目のトーン 11 種（デザインシステムの色から作った 7 つを含む）と表現の技 |
| [yomiyasu](yomiyasu/README.md) | AI が書いた日本語の推敲（検査つき） |
| [feedback-store](feedback-store/README.md) | 利用者の直しから学んだ「決まり」の保管庫。作る前に必ず読む |
| [anatomy-bio](anatomy-bio/README.md) | 人体マネキンと血管網で生体センシングを見せる |
| [bio-micro](bio-micro/README.md) | 組織と光（PPG・SpO2・rPPG） |
| [brain-bio](brain-bio/README.md) | 142 部位の回せる 3D の脳 |
| [nn-arch](nn-arch/README.md) | AI モデルの構造を層の直方体で描く |
| [anatomy](anatomy/README.md) | 触れる・動くアイソメトリックの模型の図（他者作・台帳で取る） |
| [diagram-design](diagram-design/README.md) | 構造図 54 種（他者作・台帳で取る） |
| [design-to-motion](design-to-motion/README.md) | 静止デザインを MP4・GIF に（他者作・元が削除済みのため固定版を同梱） |
| [landing-page-design](landing-page-design/README.md) | LP の構成とコピー（他者作・台帳で取る） |
| [motionsites-web-builder](motionsites-web-builder/README.md) | 映像つきの LP（他者作・台帳で取る） |
| [scipilot-figure](scipilot-figure/README.md) | データ図の選び方・論文の規格・描いた後の検査（他者作・台帳で取る） |
| [plot-atlas](plot-atlas/README.md) | 言いたいことから結果の図の型を選ぶ（他者作・台帳で取る） |
| [experiment-atlas](experiment-atlas/README.md) | 主張ごとの反証条件と対照（他者作・台帳で取る） |
| [story-atlas](story-atlas/README.md) | 語りの型（一見こう見える → 実はこうだ）（他者作・台帳で取る） |

スキルの一覧と、他者作スキルの取得元・版は [SKILLS.md](SKILLS.md)・[upstreams.json](upstreams.json)。

## 使い方

**最初に 1 回**：他者作の 10 スキルのうち 9 つは、リポジトリに入っていない（design-to-motion だけは元が削除済みのため同梱）。clone のあと、`python3 tools/setup.py`（Windows は `py -3 tools\setup.py`）で元の GitHub から取る。取ったあと、一覧と差分を見せて y/N を聞き、`~/.claude/skills` に導入する（置き換える前に `~/.claude/skills-backup/` へ退避。確認を省くなら `--yes`、導入しないなら `--no-install`）。版は台帳で固定（仕組みは [tools/UPSTREAMS.md](tools/UPSTREAMS.md)）。zip が要るときは `python3 tools/setup.py --zip`（`dist/` に出る。claude.ai の決まり＝SKILL.md が 1 個・200 ファイル以下を自動で検査。規則は `tools/zip_rules.json`。MotionSites の見本・素材は入れない）。

**スキルとして入れる**：各フォルダがスキル 1 つ（`SKILL.md` が入口）。Claude の設定画面にアップロードするときは、フォルダごと zip にする。`visual-orchestrator` は他のスキルが同じ場所に並んでいる前提で動く（`kit/` と `parts/` は visual-orchestrator の中）。Claude Code では、このフォルダ全体を `~/.claude/skills/` に置く。

**kit を動かす**。Python 3・Node.js・Playwright・matplotlib・scipy が要る。

```bash
# スライドの組み立て（サンプルの原稿。検査なし）
python3 visual-orchestrator/kit/slides/make.py visual-orchestrator/kit/slides/examples/sample.slides.md --out /tmp/sample.html --no-check --no-brief   # 見本を試すだけ（本番は聞き取りシート brief.yaml が要る）

# 説明文（md）の検査：行数 300 以下・リンク切れ・索引・到達
python3 tools/check_skill_docs.py

# 資料（HTML）の組み立てと検査
cd motion-visual-handbook && node scripts/make.mjs 作業フォルダ
```

## サンプルの置き場所

[visual-orchestrator/samples/](visual-orchestrator/samples/README.md)：入口の絵（NHK 風）、核の図、plot の前後、実験結果の図、公開 URL（論文レポート・スライド・血圧推定 v5・運転中の意識障害）と、それぞれの作り方。全体で 3 MB 前後の軽量版。

## 更新の運用

- 基準になるのは、このリポジトリ（main）。スキルを直したら、ここを更新する（zip は更新しない）。
- 直したら `python3 tools/check_skill_docs.py` を 0 件にしてから push する。新しい md は [INDEX-files.md](visual-orchestrator/references/INDEX-files.md) に 1 行足す。
- 変更の記録：ルートの [CHANGES.md](CHANGES.md)、細かい記録は [visual-orchestrator/CHANGELOG.md](visual-orchestrator/CHANGELOG.md)、配下のスキルの CHANGELOG はまとめ。VERSION は日付の版（2026.12.21-16 など）。自分たちのスキル（visual-orchestrator・motion-visual-handbook・nn-arch・anatomy-bio・bio-micro・brain-bio）の版は 1 つにそろえる：`python3 tools/bump_version.py`（CI の check_skill_docs.py が見る）。
- `upstream/` は台帳から取った本体で、リポジトリには入れない（`.gitignore`）。直さない。版を上げるときは [tools/UPSTREAMS.md](tools/UPSTREAMS.md)。週 1 回の Actions（`.github/workflows/upstream-sync.yml`）が、新しい版を検査して、通れば自動で台帳に取り込み（記録は [UPSTREAM_LOG.md](UPSTREAM_LOG.md)）、引っかかれば Issue で知らせる。

## ライセンス・出典

- このリポジトリの自作の部分は MIT（[LICENSE](LICENSE)）。他者の素材と許可の一覧は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 他者作の 10 スキル（`upstream/`）は、各 `upstream/LICENSE` に従う。motionsites-web-builder の examples と media は © MotionSites で再配布しない（リポジトリにも入れていない）。
- 人体の 3D モデル：BodyParts3D 4.0（DBCLS、CC BY 4.0）。臓器：HuBMAP HRA（CC BY 4.0）。成果物には出典の文を入れる（[anatomy-bio/LICENSES.md](anatomy-bio/LICENSES.md)）。
- 脳の 3D モデル：HuBMAP・Allen（CC BY 4.0）（[brain-bio/LICENSES.md](brain-bio/LICENSES.md)）。
- 3D 描画：three.js（MIT）。
- SimReady のモデルは許可が個別（CC BY 4.0・Apache-2.0・BSD-3-Clause のものだけ使う）。リポジトリには入れず、使うときに取り込む。
- 図表の作法：荒瀬康司「科学論文での図表作成のルール」人間ドック 38(5), 2024 から作った確かめる項目（[FIGURE_RULES.md](visual-orchestrator/kit/dataplots/FIGURE_RULES.md)）。
