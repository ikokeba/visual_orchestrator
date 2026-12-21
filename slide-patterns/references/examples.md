# slide-patterns：原稿の例

**このファイルを読むとき**：`pair`・`zoom`・`evidence`・`table` の原稿（slides.md）の書き方を手本で確かめるとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[types.md](types.md)

## 3. 原稿の例

```markdown
## カフ 1 回の較正で、変化を追う力は r 0.71 から 0.99 に上がる
<!-- pattern: pair -->
<!-- key -->
<!-- chart#a: charts/track_free.chart.json -->
<!-- chart#b: charts/track_cuff.chart.json -->
<!-- source: v5 報告 p.118・p.124 ／ 左が基本テスト、右が応用テスト ／ 2 つの図の目盛りは同じ（−45〜75 mmHg） -->
- R1-free（カフなし） | r = 0.71、応用テストでは 0.42 | @0.25,0.45
- R1-cuff（カフ 1 回） | r = 0.99、応用テストでも 0.91 | @0.25,0.45

---
## 顔の映像の方式は、カフ 1 回の列だけが 3 mmHg 前後に下がる
<!-- pattern: zoom -->
<!-- zoom: 0.015,0.47,0.33,0.365 -->
<!-- image: img/heatmap.jpg | 方式 × 入力・較正ごとの誤差の SD | kind=plot | keep=報告書の図をそのまま切り抜く -->
<!-- source: v5 報告 p.38 ／ 上腕の SBP の誤差の標準偏差（SD） ／ 基本テスト 399 人 -->
- R1 はカフなしの 11.3 から、カフ 1 回で 3.1 に下がる | @1.0,0.1
- R5 もカフ 1 回で 3.0。R1 とほぼ同じ | @1.0,0.9
（この枚は key でないので @ は無視され、丸なしの文で並ぶ）

---
## 人ごとの MAE は 2〜3 mmHg に集まり、ME は ±5 mmHg に広がる
<!-- pattern: evidence -->
<!-- chart: figs/subject_dist.json#0 -->
<!-- source: v5 P2-obs-cuff-rec ／ n = 399 人 ／ 上腕 SBP、ME は推定 − 真値 -->
- 2.58 | mmHg | 人ごとの MAE の中央値
- 41 | 人 | ME の絶対値が 5 mmHg を超える（10 %）
- 18 | 人 | MAE が 6 mmHg を超える
（数値の項目が 3 つなので G：数字の列＋図。1 つなら D、2 つなら E になる）

---
## 主な試行の結果：カフ 1 回の組はどれも 3 mmHg を切る
<!-- pattern: table -->
<!-- source: v5 報告 p.87〜p.151 ／ n = 399 人（基本テスト） -->
| 試行 | 入力 | 較正 | SBP の MAE（mmHg） | 変化量の相関係数 r（基本） | |
|---|---|---|---|---|---|
| R5-cuff | 顔の映像 | カフ 1 回 | 2.37 | 0.99 | * |
| R1-free | 顔の映像 | なし | 8.60 | 0.71 | |
```
