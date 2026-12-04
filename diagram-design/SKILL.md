---
name: "diagram-design"
description: "Create editorial architecture, flowchart, sequence, state machine, data flow, ER, timeline, Gantt, Sankey, fishbone, heatmap, scatter and 30+ other diagram types as HTML/SVG/PNG, or import Mermaid/draw.io/Excalidraw."
---

# diagram-design（入口）

このスキルは、Cathryn Lavery の diagram-design（MIT、https://github.com/cathrynlavery/diagram-design。版は台帳 `upstreams.json`）の本体（`upstream/`）に従うための入口です。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only diagram-design` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/PROCEDURE.md     本体の手順（元の SKILL.md。claude.ai は SKILL.md が 2 個だと断るので改名して置く）
upstream/references/  図の種類ごとの参考（61 ファイル）
upstream/assets/      テンプレート（zip 版の作例は明るい版だけ。暗い・full・動く・ターミナル版はテンプレートから作る）
upstream/scripts/     書き出しと取り込み（Python）
```

版は台帳 `upstreams.json` で固定する。上げるのは、台帳の更新（Actions の自動取り込み、または `--latest --update-lock`）だけで、使うときに最新を取りに行かない。この入口は版の番号を持たない。

## 2. 本体の手順に従う

`upstream/PROCEDURE.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

- 同梱の Python は、別の作業フォルダから `python3 -I <このスキル>/upstream/scripts/<名前>.py …` で回す。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/PROCEDURE.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。テンプレート（`assets/`）を写して HTML・SVG を手で組み、PNG への書き出しや Mermaid などの取り込みは回せなかったと書く。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答える。図の中の文字は、利用者が中身を書いた言語に合わせる。
- 本体の最初の「スタイルを選ぶ」問いは、選択肢つきで聞く。
- 仕上がった図は Artifact（1 枚の HTML）で渡す。PNG・SVG を頼まれたときはファイルで送る。
- **本体の「§13 スキル自体の不具合の報告」は使わない。** `scripts/report_issue.py` は `gh` で元のリポジトリ（cathrynlavery/diagram-design）に issue を作る。利用者がはっきり頼んだときだけ下書きを見せ、`--submit` は利用者が内容を見て「出してよい」と言ったあとだけ回す。環境変数 `DIAGRAM_DESIGN_AUTO_REPORT` は設定しない。
- `scripts/mcp_server.py` は MCP サーバー用で、ここでは起動・登録しない。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
