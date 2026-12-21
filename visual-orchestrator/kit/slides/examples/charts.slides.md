---
title: 編集できるグラフの見本
style: 敬体
footer: kit/slides 編集できるグラフ
file: charts
---
# 編集できるグラフの見本
kicker: kit/slides chart.js

---
## HbA1c 7.0% は、平均の血糖値でおよそ 154 mg/dL です
<!-- chart: charts/a1c.chart.json -->
- 線・帯・吹き出しは、編集画面で値を直すと描き直します
- PPTX では本物のグラフになります
<!-- source: Nathan ら 2008 ／ n = 507 人 ／ 推定の平均血糖値 ＝ 28.7 × HbA1c − 46.7 -->

---
## 皮膚の下の液の値は、血液より数分遅れます
<!-- chart: charts/lag.chart.json | look=rich -->
- 一次遅れ τ ＝ 6 分のシミュレーション
<!-- source: 一次遅れの式で計算したシミュレーション -->

---
## 空腹時と食後 2 時間で、区切りが違います
<!-- chart#ruler: charts/ruler.chart.json | 64,164,1152,440 -->
<!-- source: 日本糖尿病学会・厚生労働省 -->

---
## Clarke の誤差の格子で、測定の危なさを区域に分けます
<!-- pattern: evidence -->
<!-- key -->
<!-- chart: charts/clarke.chart.json -->
- 斜めの線の近く（区域 A）は正確です | @0.571,0.352
- 本物 50 を 200 と読むと区域 E（逆の手当て） | @0.137,0.456

<!-- source: 区域：Clarke ら 1987 ／ 点は説明のための 1 例（模式） -->

---
## 顔の動画のモデルは、年齢などだけのモデルに勝てていません
<!-- chart: charts/camera.chart.json -->
- 小さいほど良い
<!-- source: Abdullah ら、Frontiers in Digital Health 2026 ／ n = 90 人・106 人 -->

---
## 針なしの方式を人で試した数は、まだ少ないです
<!-- chart: charts/pas.chart.json -->
<!-- source: 東北大学 2025 ／ 上海 2025（Nature Metabolism） -->
