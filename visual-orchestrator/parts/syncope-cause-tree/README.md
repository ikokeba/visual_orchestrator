# 意識が途切れる原因の分け方の図

- 部品の名前：`syncope-cause-tree`
- 種類：図
- 分野：3. 運転中の意識障害

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 運転中の意識障害 解説 | https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP | 原因の分け方の図（#phase-2 の figure） | good |

## 生成元

motion-visual-handbook の figkit（`figs.js` に `add("phase-2",[…])` で登録。部品 `B`・`L`・`T` と `NARROW` の組み直し）。元は `/mnt/project-files/syncope-driver/src/figs.js`。資料は `scripts/build.mjs --md source.md --figs figs.js`

## このフォルダのファイル

- `figs_phase2.js`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`node motion-visual-handbook/scripts/build.mjs --md source.md --figs figs.js --out page.html --ext ext-bodybrain.html ext-dms-cabin.html`（原稿は `/mnt/project-files/syncope-driver/src/source.md`）

## ベースにして変えてよい所

`add("phase-2")` の中の箱の文（原因の名前・割合）、えんじの強調の位置、`cap` の説明文。狭い画面の組み（`if(NARROW)`）も一緒に直す

## 印が付いた所（ここを崩さない）

えんじの「失神」の下に運転中の失神の原因の割合を書いた分け方の図

## ほかで使われた場所

- 運転中の意識障害 発表スライド（https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp）：スライド e7b14640（同じ図の画像 f03）。印なし
