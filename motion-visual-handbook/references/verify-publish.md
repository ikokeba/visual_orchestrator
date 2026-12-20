# 検証・公開・コツ（§8〜§10）

**このファイルを読むとき**：組み立てのあと、検証（verify.js）・公開・編集モード（hbedit）・報告をするとき。

**関連**：[figures-and-motion.md](figures-and-motion.md)／[feedback.md](feedback.md)（フィードバックの保存）／[external-skills.md](external-skills.md)（外部の図の検査）／[../SKILL.md](../SKILL.md)

## 8. 検証

```bash
npm i -s marked@12.0.2 playwright@1.47.2 mathjax-full@3.2.2   # 入っていなければ
node scripts/make.mjs 作業フォルダ            # 差し込み → 組み立て → 検査 → 一覧の画像
node scripts/make.mjs 作業フォルダ --draft    # 試し（台帳に登録しない・撮影しない）
```

- `make.mjs` は、作業フォルダの `handbook.json`（`md`・`figs_src`・`data`・`figs`・`out`・`ext`・`shots`）を読んで、データの差し込み・`build.mjs`・`verify.js`・`contact_sheet.py` を順に実行する。個別に呼んでもよい。**試しの組み立てには `--draft`（build.mjs なら `--no-register`）を付け、文書の台帳を汚さない。**
- 組み立ての後に `render_check.mjs`（jsdom）で本文を本当に組み、囲み（補足・限界・計算など）の中身が空でないか、外へのリンクが新しいタブで開くかを確かめる。ブラウザが無い作業場所でも回る。jsdom と marked が無ければ知らせて続ける。囲みは「> **限界**」の次の行に本文を続けて書いてよい（2026-12-19 に、この書き方で中身が消える不具合を直した）。
- `verify.js` は 3 つの画面幅（1920×1080・1366×768・390×844）で開き、図ごとに調べる：文字が 10px 未満／文字の重なり／文字が図の外に切れる／横スクロール／表のはみ出し／凡例の不足／色だけの区別／図の番号の順／説明文が道具の名前で始まる／数式が組めていない／ページのエラー。問題が 1 件でもあれば終了コード 1。**問題が 0 件になるまで直す。** 確かめたうえで残す指摘は、図に `verifyOk:"凡例"` のように書く。
- 検査が通ったあと、一覧の画像（`shots/sheet*.png`）を目で見る。機械で拾えないもの（線と文字の重なり、意味の取り違え、動きの見え方、ダークモード）を確かめる。
- **豊かさ**（2026-12-09）：`verify.js` は [rich-defaults.md](../../visual-orchestrator/references/rich-defaults.md) の既定の組がそろっているかも数える（冒頭のヒーローとその poster・動く図・操作できる図・最初の画面の結論・動きを減らす設定で止まるか）。足りなければ「豊かさ」の問題として出る。利用者が減らすと言ったときだけ `--plain-ok "理由"` を付ける。そのうえで撮影を、[capture-and-kit.md の採点表](../../visual-orchestrator/references/capture-and-kit.md)（入口・動き・操作・一目で分かる・静かさ）で採点し、8 点以上か 3 周まで直す。
- 数式は、`mathjax-full` が入っていれば組み立てのときに SVG にして埋め込む（外部の配信に頼らない）。入っていなければ警告が出て、開いたときに外部の配信で組む。数式は ```` ```latex ```` のブロックか、1 行の `$$…$$` で書く。
- 外部の図（iframe）の中身は、それぞれのスキルの検査で調べる。

## 9. 公開と報告

- 同じファイルパスで Artifact を再公開すれば URL は変わらない。初回は icon を付ける。
- 報告は 1〜2 文：何ができたか、未確認の点（フォント・数式）、次の一手。
- **編集モード（hbedit）**：build.mjs が出すページには、PowerPoint 型の編集モードが付く（左下の「編集」、または入力欄の外で E キー）。文章（見出し・段落・箇条書き・表のマス・図の題と説明）をその場で直し、節・段落・図・表を ↑↓・複製・削除で並べ替え、図（SVG）の箱・文字・線を選んで動かす・大きさ・文字・色・重ね順・複製・削除・足す。保存は「上書き保存」（Ctrl+S。下）・「HTML をダウンロード」（直した見た目のまま開ける）・「変更の記録（JSON）」。ページは source.md と figs.js から毎回描き直すので、直したことは操作の記録（`#hb-edits`）として持ち、描いたあとに順に当て直す。JSON を受け取ったら、`changes` を source.md・figs.js に反映して作り直す。外すときは `--no-edit`。
  - **上書き保存（Ctrl+S）**：公開のとき `capabilities` に `{"artifact":{},"downloads":true}` を付ける（新しいページは公開してから宣言、宣言の無い既存のページは宣言してから再公開）。Claude のページでは編集できる人の Ctrl+S で、同じ URL の新しい版になる（files の形で `index.html` と `_saved/edits.json` を出し、3D などほかのファイルは残る。前の版は版の履歴に残る）。Chrome・Edge で開いた手元のファイルでは、最初の 1 回だけ保存先を選び、以後は同じファイルに書き戻す。どちらも使えない所はダウンロード。ほかの所で先に保存されていたら最新の版に読み直し、保存メニューの「保存できなかった内容をコピー」に残す
  - **作り直す前に読み戻す**：上書き保存したページは、原稿（source.md・figs.js・deck）より新しい。公開中のページを原稿から作り直して再公開する前に、`list_files` で `_saved/edits.json`（資料）か `_saved/deck.json`（スライド）があるか見て、あれば `read_file` で読み、資料は `changes`（`ops`）を原稿に当て、スライドは deck.json を次の元にしてから作り直す。読み戻した後は `_saved/` を消して再公開する（remove）。html の形で保存されたページ（`_saved/` が無い）は、`read_artifact` の `#hb-edits`／`#vk-deck` を見る。当てられない直しは利用者に知らせる。読まずに作り直すと、利用者がページで直した内容が消える
  - **公開ページに保存（db、前の方式）**：`{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}` を付けたページでは、上書き保存が使えないときだけ、Editor 以上の人の保存メニューに「公開に保存」が出る。記録を db の `edits`（ドキュメント `hb.<文書ID>`、1 件）に書き、開いた人全員に直した見た目で出る。元のページが変わったら適用せず知らせる。「公開の保存を消して元に戻す」で消せる。db が無い公開・ローカルでは何も出ない（HTML・JSON の保存は変わらない）。1 件 256 KiB まで（画像を足した記録は HTML で保存する）。Claude が読むには `ArtifactData`（action list・get、collection `edits`）。
  - **幅の 3 段切替**：道具帯の「幅：狭／標準／広」（Alt+1／2／3）。固定幅（`.wrap` の max-width など）を持つページは、`HB_CONFIG.widthTarget`（と、中に自前の上限があれば `widthInner`）で対象を指す。仕様は README「幅の 3 段切替」
  - **handbook 以外の 1 本の HTML（レポートなど）に付ける**：`python3 scripts/add_hbedit.py page.html --out page-edit.html --config 場所の決まり.js [--css 色.css] --docid ID`。ページの構造に合わせた `window.HB_CONFIG`（直せる文・並べ替えの塊・直さない所・スクリプトが書き換える入れ物・数式など動かさない部品）をレポート側で書く（例：famous-papers の `report/hbedit_report.js`）。元の HTML まるごとを `<template id="hb-orig">` に持つので、ファイルは倍近くになる。

## 10. コツ

- 文字ばかりの節は「形・流れ・入出力・処理の様子」のどれかで必ず 1 枚描けないか考える。
- 1 つのデータ（例：同じ時系列データ）を全章で使い回すと、図の比較で性能差が体感できる。
- 図の中のラベルは短く、説明はキャプションへ。長いラベルは sub テキストに逃がす。
