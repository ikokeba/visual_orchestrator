---
name: "diagram-design"
description: "Create editorial architecture, flowchart, sequence, state machine, data flow, ER, timeline, Gantt, Sankey, fishbone, heatmap, scatter and 30+ other diagram types as HTML/SVG/PNG, or import Mermaid/draw.io/Excalidraw."
---

# diagram-design（同梱版の入口）

このスキルは、Cathryn Lavery の diagram-design（MIT、https://github.com/cathrynlavery/diagram-design、コミット 0b9b10c、v2.6、2026-10-24。6 つの Python スクリプトは通信もシェルの呼び出しもしないことを確認済み）の本体を `upstream/` に同梱し、その手順に従うための入口です。本体は取ってこない。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only diagram-design` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/SKILL.md     本体の手順
upstream/references/  図の種類ごとの参考（61 ファイル）
upstream/assets/      テンプレート
upstream/scripts/     書き出しと取り込み（Python）
```

版を上げるのは利用者が頼んだときだけ。upstream/ を入れ替え、スクリプトを読み直して確かめてから、この節の版の番号を直す。

## 2. 本体の手順に従う

`upstream/SKILL.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

- 同梱の Python は、別の作業フォルダから `python3 -I <このスキル>/upstream/scripts/<名前>.py …` で回す。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/SKILL.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。テンプレート（`assets/`）を写して HTML・SVG を手で組み、PNG への書き出しや Mermaid などの取り込みは回せなかったと書く。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答える。図の中の文字は、利用者が中身を書いた言語に合わせる。
- 本体の最初の「スタイルを選ぶ」問いは、選択肢つきで聞く。
- 仕上がった図は Artifact（1 枚の HTML）で渡す。PNG・SVG を頼まれたときはファイルで送る。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
