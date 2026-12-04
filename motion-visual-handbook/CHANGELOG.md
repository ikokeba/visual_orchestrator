# 変更履歴

## 2026.12.04（説明文の分割。動作は変えない）

- SKILL.md（342 行）を、入口（必読の表つき、約 95 行）と `references/` に分割：`design-defaults.md`（§2・§2a・§2b）、`figures-and-motion.md`（§3〜§7）、`verify-publish.md`（§8〜§10）、`external-skills.md`（§11）、`slides-mode.md`（§12）。内容は削らず、節番号は各ファイルの見出しに残した。
- 既存の references（draft・feedback・interview・profiles・style・visuals）の先頭に「このファイルを読むとき」と「関連」を付けた。
- README に 1 画面の要約と新しい references を足した。他のスキルから参照していた節番号をリンクに直した。

## 2026.12.03（編集モード hbedit）

- 公開した実績ページ（motion-visual-handbook 製）にだけ入っていた編集機能 hbedit を、スキルの部品にした。
  - `scripts/hbedit.js`（本体）・`scripts/hbedit.css`（見た目）。`build.mjs` が `#hb-edits`（直した記録）・`#hb-snap`（保存のための元の姿）・CSS・本体を埋め込む。`--no-edit` で外せる。`data-docid`（文書 ID）をページに振る。
  - PowerPoint 型：文章をその場で直す・節／段落／図／表の並べ替え・複製・削除・足す・図（SVG）の部品の移動／大きさ／文字／色／重ね順。元に戻す・やり直し。保存は HTML（記録を埋め込む）と JSON。E キーでも入る。
  - 色は `--hb-*`（資料の `--ink`・`--navy` があればそれ）。ページ側で上書きできる。
- 公開ページへの保存（任意）：db の `edits`（ドキュメント `hb.<文書ID>`、記録を 1 件）。Editor 以上の保存メニューに「公開に保存」「公開の保存を消して元に戻す」。開いた人全員に出る。元のページが変わったら適用しない。HTML・JSON の保存は変わらない。capabilities：`{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}`。
- 一般化：`window.HB_CONFIG`（page・content・text・unit・notext・big・dyn・atoms・nodup・kinds・figs・img・docId）で、#page・#content・`figure.viz` 以外の構造のページにも使える。`scripts/add_hbedit.py` が build.mjs を通らない 1 本の HTML（レポート）に差し込む（元の HTML を `<template id="hb-orig">` に持つ）。
- 直した点（実績ページの版から）：
  - 番号（data-hb）は「描いた直後の並び」で振る。テンプレートの図の置き直し（promote）が先に走ると、画面の幅や時機で番号がずれ、保存した記録が別の場所に当たった。置き直しを、番号を振り終えるまで待たせた（`__hbWait`）。
  - 保存の HTML が、head にある `<template>`（外部の図）を落としていた。
  - 塊の移動・削除のとき、すぐ後ろのスクリプト・スタイルを一緒に動かす（再生のとき、スクリプトが塊より前で動かないように）。スクリプトを挟んだ塊も動かせる。
  - 文の中の数式（MathML）は動かさず、記録に編集用の属性（contenteditable）を入れない。canvas・iframe・入力欄を含む塊は複製しない。
  - 記録の「元の文」に数式の TeX を二重に入れない。
