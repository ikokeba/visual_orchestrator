---
name: "landing-page-design"
description: "Design a conversion-focused landing page from scratch: intake questions, page structure, conversion copy, and a strict visual system for type, spacing, radius and motion."
---

# landing-page-design（入口）

このスキルは、Elaya の landing-page-design（MIT、https://github.com/elayadesign/ai-design-skills。版は台帳 `upstreams.json`）の本体（`upstream/`）に従うための入口です。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only landing-page-design` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/PROCEDURE.md   本体の手順（これ 1 枚）
upstream/LICENSE
```

版は台帳 `upstreams.json` で固定する。上げるのは、台帳の更新（Actions の自動取り込み、または `--latest --update-lock`）だけで、使うときに最新を取りに行かない。この入口は版の番号を持たない。

## 2. 本体の手順に従う

`upstream/PROCEDURE.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/PROCEDURE.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。このスキルはスクリプトを使わないので、止まるのは Artifact の公開くらい。止まったら HTML をファイルで渡す。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答える。本体の聞き取りは選択肢つきで、推奨を先頭に「(推奨)」と付けて聞く。
- motionsites-web-builder・design-to-motion も使うときは、利用者が決めた順に回す（既定は、このスキルで構成とコピー → 見た目 → 動画）。決まりがぶつかったら、いま動いているスキルの決まりを優先する。
- ページは Artifact（1 枚の HTML）で渡す。ファイルを頼まれたらファイルで。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
