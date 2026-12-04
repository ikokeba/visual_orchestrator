---
name: "yomiyasu"
description: "AIが書いた日本語を推敲するスキル。「/yomiyasu」や「yomiyasu で推敲して」と名前を出して頼まれたとき、または visual-orchestrator などの指示で yomiyasu を通すよう求められたときだけ使う。"
---

# yomiyasu（入口）

このスキルは、nanaism/yomiyasu（MIT ライセンス、https://github.com/nanaism/yomiyasu。版は台帳 `upstreams.json`）の本体（`upstream/`）に従うための入口です。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only yomiyasu` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

本体は、このスキルの `upstream/` にある（台帳で固定した版。使うときに最新を取りに行かない）。本体の手順の `${CLAUDE_SKILL_DIR}` は `<このスキル>/upstream` と読み替える。

```
upstream/PROCEDURE.md      本体の手順（約 1.6 万字（v3 で短く書き直された）。冒頭と目次から読み、要る節だけ読み足す）
upstream/references/   参考資料（文書の種類・分野・言い換えの一覧など）
upstream/scripts/      検査（yomiyasu_lint.py・yomiyasu_check.py・yomiyasu_diff.py）。標準のライブラリだけで動く
```

版は台帳 `upstreams.json` で固定する。上げるのは、台帳の更新（Actions の自動取り込み、または `--latest --update-lock`）だけで、使うときに最新を取りに行かない。この入口は版の番号を持たない。

## 2. 本体の手順に従う

- `upstream/PROCEDURE.md` を Read で読み、その手順どおりに推敲する。まず冒頭から「1. 基本原則」までと目次を読み、必要な節と `references/` を手順の指示どおりに読み足す。
- 検査は同梱のスクリプトを使う：`python3 <このスキル>/upstream/scripts/yomiyasu_lint.py <最終稿>`、まとめて行うときは `python3 <このスキル>/upstream/scripts/yomiyasu_check.py run --final <最終稿> --source <原文>`（新規作成なら `--material <資料>`）。
- 他の日本語校正スキルと同時に効かせない。
- 検査（`yomiyasu_check.py run`）は、既定で検査の記録を作る（`--no-record` で作らない）。記録は手元に残るだけで、外へは送らない。
- `upstream/scripts/yomiyasu_hook.py` は Claude Code の hook 用で、ここでは設定しない（勝手に hook を入れない）。

## 2b. 検査を回せないとき

権限の確認で止まった、Python が無い、などで検査を回せないときは、黙って飛ばさない。

1. 文章の機械の検査として、visual-orchestrator の `kit/textlint.mjs` を回す（略語の初出・強い言葉・指標の名前・説明の説明・スライドの結論の表題と字数）。
2. 対象の文を、次の 5 つの観点で 1 文ずつ見直す：主語と述語が対応しているか／比喩を平易な語にしたか／1 文 30〜45 字か／読点は 1 文 2 個までか／太字と箇条書きを増やしていないか。
3. 報告に「yomiyasu の検査を回せなかった（理由）。textlint と 5 つの観点で見直した」と書く。

## 3. 出典

yomiyasu © 2026 nanaism, MIT License（https://github.com/nanaism/yomiyasu）。ライセンスの全文は `upstream/LICENSE`。