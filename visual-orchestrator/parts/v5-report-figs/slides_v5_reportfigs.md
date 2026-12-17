<!-- 元：/mnt/project-files/v5-rebuild/summary/slides.md（2026-12-03 に写した切り出し） -->
## カフ測定値は、SBP を平均 6.5 mmHg 低く出す
<!-- pattern: evidence -->
<!-- image: img/fig4-3_cuff_ba.png | Bland–Altman 図。横軸は真値とカフ測定値の平均、縦軸は差 | kind=plot -->
<!-- source: v5 報告 図 4-3 ／ n = 3,950 本（カフ測定値） ／ シミュレーション -->
- −6.5 | mmHg | SBP の ME | 低く出る（SD 2.8）
- +6.5 | mmHg | DBP の ME | 高く出る（SD 2.5）
Note: カフ測定値の誤差が、較正を通して AI の推定に持ち込まれる。

---
## 推定した波形は形がよく合い、差は主に水準に出る
<!-- pattern: evidence -->
<!-- image: img/fig7-1_waves.png | 行は MAE の 5・50・95 パーセンタイルの人。左が指先、中が大動脈の根元、右が拍に揃えた中央値と四分位 | kind=plot -->
<!-- source: v5 報告 図 7-1 ／ グループ E の 3 人 ／ 10 秒の窓、真値（黒）と推定（橙） -->
- 形は 3 人とも合う。差は水準に出る。
- 行は MAE の 5・50・95 パーセンタイルの人
Note: 良い例は線がほぼ重なり、中央の例は全体が数 mmHg 高く、悪い例は拍の頂点の高さがずれる。
