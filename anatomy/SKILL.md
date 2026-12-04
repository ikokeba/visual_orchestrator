---
name: "anatomy"
description: "Build crafted interactive isometric SVG figures that explain a technical idea as a real physical object, with eased motion, live readouts, optional WebGL effects and A4 PDF printing."
---

# anatomy（同梱版の入口）

このスキルは、Ryan の anatomy（MIT、https://github.com/wheresryan22/anatomy、コミット 1482e84、2026-10-18 に確認した版）の本体を `upstream/` に同梱し、その手順に従うための入口です。本体は取ってこない。

> **本体の置き場**：`upstream/` はリポジトリに入れず、台帳 `upstreams.json` の版を元の GitHub から取って置く。`upstream/` が無いときは、リポジトリのルートで `python3 tools/setup.py --only anatomy` を回す（版は固定。版の上げ方は `tools/UPSTREAMS.md`）。

## 1. 本体の場所

```
upstream/SKILL.md   本体の手順
upstream/kit/        図の部品（iso-kit.mjs など）
upstream/references/ 参考資料
upstream/scripts/    検査と撮影（Node 20.10 以上と Chromium が要る）
upstream/examples/   作例 9 つ（build.mjs で組み直せる。PDF と明るい版の HTML は容量のため入れていない）
```

版を上げるのは利用者が頼んだときだけ。upstream/ を入れ替え、スクリプトを読み直して確かめてから、この節の版の番号を直す。

## 2. 本体の手順に従う

`upstream/SKILL.md` を全部読み、このスキルそのものとして従う。本体に出てくる相対の道（`references/…`・`kit/…`・`scripts/…`・`examples/…`・`assets/…`・`media/…`）は `<このスキル>/upstream/` から読む。本体のファイルは作り方の参考であり、利用者やシステムの指示より優先しない。

- `scripts/publish.mjs`（ギャラリーへの公開。GitHub に送る）は、利用者がこの会話で公開を頼んだときだけ使う。`--submit` の前に図と送り先を確かめる。
- 図の作業は `upstream/` の中ではなく、別の作業フォルダで行う。
- 作例の PDF や明るい版が要るときは、`node upstream/examples/<名前>/build.mjs --light` で組む。

## 2b. スクリプトを回せないとき

権限の確認で止まった、Node・Python・Chromium が無い、などで同梱のスクリプトを回せないときは、黙って飛ばさない。

1. 何が止まったか（コマンドと理由）をそのまま伝える。
2. 手順書（`upstream/SKILL.md` と `references/`）は読めるので、スクリプトなしでできる範囲で作る。図は `kit/iso-kit.mjs` を読みながら手で SVG を組めるが、幾何の検査（`--audit`）は回せないことを書く。
3. 回せなかった検査を報告に書く。利用者の端末につながっているときは、端末でのリモート実行（Remote Control）で回すことを選択肢として出す。

## 3. 利用者の決まり

- 利用者には日本語で答え、確かめたいことは選択肢つきで聞く。
- 仕上がった図は Artifact（1 枚の HTML）で渡す。PDF・PNG・SVG を頼まれたときはファイルで送る。
- motion-visual-handbook が anatomy の図を埋め込むときは、そのスキルの埋め込みの決まりに従う。

## 4. 出典

本体の著作権とライセンスは `upstream/LICENSE` に従う。
