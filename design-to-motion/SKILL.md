---
name: "design-to-motion"
description: "Turn a static design (Figma frame, screenshot, dashboard, cards, hero) into a pixel-exact animated HTML showcase that loads in and loops, exported as an MP4 for X and website/800x500 GIFs."
---

# design-to-motion（入口）

このスキルは、Elaya の design-to-motion（MIT）。作者は 2026-10-27 に別のリポジトリへ移したが、まだ公開されていないので、https://github.com/elayadesign/ai-design-skills の履歴にある最後の版（コミット 5e57840）を使うの本体（`upstream/`）に従うための入口です。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only design-to-motion` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/PROCEDURE.md   本体の手順（これ 1 枚）
upstream/LICENSE
```

版は台帳 `upstreams.json` で固定する。上げるのは、台帳の更新（Actions の自動取り込み、または `--latest --update-lock`）だけで、使うときに最新を取りに行かない。この入口は版の番号を持たない。

## 2. 本体の手順に従う

`upstream/PROCEDURE.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

- 書き出しには ffmpeg（とコマ撮りの Playwright・Chromium）が要る。無ければ入れる。H.264 は、利用者が最高画質を頼まない限り `-preset veryfast`。
- 新しいリポジトリが公開され、利用者が更新を頼んだら、そちらへ移って中身を確かめ直す。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/PROCEDURE.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。動く HTML までは作れる。MP4・GIF に書き出せなかったことを書き、利用者の端末での書き出し手順を添える。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答え、確かめたいことは選択肢つきで聞く。
- 普通は最後に回す（landing-page-design・motionsites-web-builder で仕上げたページやヒーローに使う）。
- MP4 と GIF はファイルで送る。HTML の写しは、残したいと言われたら Artifact にする。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
