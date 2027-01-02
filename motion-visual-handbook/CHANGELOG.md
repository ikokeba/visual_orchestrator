# 変更履歴

## 2027.01.02-3（空調・ロボットの模式図）

- `scripts/glyphs.js`（visual-orchestrator の kit の写し）：空調 6 種（系統・混合と置換・天井カセット・冷凍サイクル・フィードバック制御・CO2 の収支）とロボット 2 種（関節の鎖・主な形）を足した。

## 2027.01.02-1（文字と下地の比の誤判定を直す）

- `scripts/verify.js`：塗った図形に載せた文字を、図の背景ではなく、その図形の塗り（半透明は重ねた色）と比べる。箱の上の白い文字を「比 1.0」と誤って問題に数えていた。`tools/textground_check.mjs` と CI で確かめる。

## 2027.01.02（12 月 5 日〜1 月 2 日のまとめ）

- 聞き取りシート（brief.mjs）の関所、ブラウザの無い環境での図の検査、囲みの中身が消える不具合の直し、SKILL.md の分割（references/workflow.md・files.md）、README の型の表に `collection`、diagram-design の種類の数（54）。
- 日付ごとの細かい記録は visual-orchestrator の CHANGELOG とリポジトリの CHANGES.md。

## 2026.12.20（hbedit：上書き保存）

- Ctrl+S を上書き保存にした。Claude のページは同じ URL の新しい版、Chrome・Edge で開いた手元のファイルは同じファイル、どちらも使えない所はダウンロード。仕組みは `scripts/overwrite.js`（visual-orchestrator の kit/dbsave/overwrite.js の写し。build.mjs・add_hbedit.py が hbedit.js の前に入れる）。公開の capabilities は `{"artifact":{},"downloads":true}`。
- 保存メニュー：「上書き保存（保存先）」「HTML をダウンロード」「上書きするファイルを選び直す」「保存できなかった内容をコピー」。db の「公開に保存」は上書き保存が使えないときだけ出す。
- 書き出す HTML に入れる元のスクリプトは、読み込みの最中に控える（Claude の画面が後から差し込むスクリプトを入れない）。
- 上書き保存したページを原稿から作り直す前に、`_saved/edits.json` を読み戻して原稿に当てる（verify-publish.md §9）。

## 2026.12.04（hbedit：幅の 3 段切替）

- 編集の道具帯に「幅：狭／標準／広」を足した（Alt+1／2／3。編集の外でも使える）。狭は約 760px、標準はそのページの今の幅（既定）、広はほぼ全幅（余白 24px）。
- `html[data-hb-width]` と `--hb-doc-w` で本文の幅を変える。`HB_CONFIG.widthTarget`（幅を変える要素。既定は content の親）・`widthInner`（自前の max-width を持つ要素の上限を外す）・`widthNarrow` を足した。目次の列は標準の状態で測って、本文の幅だけを変える。
- 画像・iframe・canvas・表は幅に追従。幅を変えたあと `resize` を知らせて、canvas の図を描き直させる。
- 選んだ幅は localStorage（使えなければ記憶しない）と、「HTML で保存」の `data-hb-width` に残す。編集の外でも反映。印刷と 480px 以下は標準のまま（ボタンも隠す）。
- 適用：レポート（famous-papers）の `hbedit_report.js` に widthTarget・widthInner を設定し、index-e6.html を作った。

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
