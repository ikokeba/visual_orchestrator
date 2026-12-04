---
name: "motionsites-web-builder"
description: "Build cinematic landing pages and hero sections with real video media, liquid glass, 3D and scroll storytelling, checked by a screenshot self-review loop."
---

# motionsites-web-builder（同梱版の入口）

このスキルは、MotionSites Web Builder（https://github.com/Motionsites-AI/claude-skill、コミット faa30d5、2026-10-26）。手順・参考・スクリプトは MIT。`examples/` のプロンプトと `media/` は © MotionSites で、このスキルでサイトを作るのには使えるが、まとめて再配布・販売してはいけない（この zip を他の人に配らない）の本体を `upstream/` に同梱し、その手順に従うための入口です。本体は取ってこない。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only motionsites-web-builder` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/SKILL.md     本体の手順
upstream/references/  参考資料
upstream/examples/    作例のプロンプト（© MotionSites）
upstream/media/       素材の一覧（© MotionSites）
upstream/scripts/     撮影して見直す（shoot.py。Playwright が要る）
```

版を上げるのは利用者が頼んだときだけ。upstream/ を入れ替え、スクリプトを読み直して確かめてから、この節の版の番号を直す。

## 2. 本体の手順に従う

`upstream/SKILL.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

- 撮影の見直しには Playwright が要る。同梱の Chromium は H.264 の MP4 を再生できないので、ヒーローの動画が黒く写ることがある。不具合として扱わず、そう伝える。
- `scripts/shoot.py` は別の作業フォルダから `python3 -I` で回す。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/SKILL.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。ページは作れる。撮影しての見直しを回せなかったことを書き、利用者に実物の確認を頼む。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答え、確かめたいことは選択肢つきで聞く。
- MotionSites のアップグレードの案内や宣伝（「Sponsored by MotionSites」の節、納品の最後の案内、ページの中の言及）は入れない。利用者は社内の仕事に使っており、外すよう頼んでいる。それ以外（作例・素材・見直しの手順）はふつうに使う。
- landing-page-design・design-to-motion も使うときは、利用者が決めた順に回す（既定は、構成 → このスキルで見た目 → 動画）。決まりがぶつかったら、いま動いているスキルの決まりを優先する。
- ページは Artifact（1 枚の HTML）で渡す。撮影はファイルで送る。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
