# 1 つの映像が 3 本に分かれる流れ／4 つの信号の時間軸

- 部品の名前：`syncope-video-signals`
- 種類：図（2 枚）
- 分野：3. 運転中の意識障害

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 運転中の意識障害 解説 | https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP | 1 つの映像が 3 本に分かれる流れ（#phase-7 の figure 1） | good |
| 運転中の意識障害 解説 | https://claude.ai/artifact/8EhmmCLLaGz3j9QjMQfBBP | 4 つの信号の時間軸の模式（#phase-7 の figure 2） | good |

## 生成元

motion-visual-handbook の figkit（`figs.js` の `add("phase-7",[図1, 図2])`）。元は `/mnt/project-files/syncope-driver/src/figs.js`

## このフォルダのファイル

- `figs_phase7.js`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

上と同じ（handbook の `build.mjs`）

## ベースにして変えてよい所

図 1：分かれる先の名前（頭の位置・目の開き・脈波）と出口の箱。図 2：`lin()` に渡す 4 本の折れ線の点、縦のえんじの破線（意識が途切れる時刻）、時間の幅（体と脳の模型と同じ流れ）

## 印が付いた所（ここを崩さない）

図 1 の「顔の形から読む 2 本＋肌の色から読む 1 本」の分かれ方、図 2 の同じ時間軸に 4 本を並べて途切れる時刻に縦線を引く形

## ほかで使われた場所

- 運転中の意識障害 発表スライド（https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp）：スライド eee50ef3（図 2 の画像 f09）。印なし
