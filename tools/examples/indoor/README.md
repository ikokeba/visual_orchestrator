# 室内・空調・卓上ロボットの見本のデータ

`make_figs.py` が `kit/dataplots/` の `indoor.py`・`robot.py`・`camera.py` の図を 1 枚ずつ描く。データは公開の物の一部を切り出し、列を減らして小数の桁をそろえた（値の補正はしていない）。

| ファイル | 中身 | 出どころ・許可 |
|---|---|---|
| `office_roomD_5min.csv` | デンマークのオフィス 6 室のうち RoomD の、CO2・室温・在室の人数・ダンパ・建物の空調機の給気量。2023-03-08〜21、5 分ごと | Melgaard ほか「A Danish high-resolution dataset for six office rooms…」doi:10.5281/zenodo.10673763、CC BY 4.0 |
| `tsv_by_pmv_bin.csv` | 執務室の温冷感の申告（TSV）を、PMV の 0.5 ごとの段で集計した件数・平均・標準偏差（合計 38,718 件。数え方は下） | Parkinson ほか「ASHRAE global database of thermal comfort field measurements」doi:10.6078/D1F671、CC BY 4.0 |
| `office_vertical_temp.csv` | 執務室の床から 0.1・0.6・1.1 m の気温 1,500 件（無作為抽出） | 同上 |
| `cfd_room_z1.1m.csv`・`cfd_room_x3.83m.csv` | 天井吹出の部屋（8.80 × 6.10 × 3.20 m）の定常の気温と風速。**計算の値で、実測との比較は元の資料に書かれていない** | 「Indoor airflow CFD dataset」case B000、doi:10.5281/zenodo.22955315、CC BY 4.0 |
| `so100_episode0.csv` | 卓上アーム SO-100 の 1 回の動作の、関節の指令と実際の角度 [deg]、30 Hz | LeRobot の公開データ huggingface.co/datasets/lerobot/svla_so100_pickplace、Apache-2.0（`LICENSES/Apache-2.0.txt`） |
| `ur5_position_error.csv` | 産業用アーム UR5 の 1,020 点の指令の位置と、レーザートラッカーで測ったずれ [mm] | Yao ほか doi:10.1016/j.asoc.2026.116099、github.com/pauljac7700/serial_robots_datasets、MIT（`LICENSES/MIT_serial_robots_datasets.txt`） |

CC BY 4.0 の条文：https://creativecommons.org/licenses/by/4.0/

- `tsv_by_pmv_bin.csv` の件数：執務室で品質の確認を通り、計算に要る 8 列（申告・PMV・気温・放射温度・湿度・風速・代謝量・着衣量）がそろう申告は 38,762 件。このうち PMV が −3.25 未満の 27 件と +3.25 以上の 17 件、合わせて 44 件は段の外なので除き、残る 38,718 件を集計した。段は中心 ±0.25 で、下の端を含み上の端を含まない。
- `office_vertical_temp.csv` は、執務室で 3 つの高さの気温がそろう 6,790 件から 1,500 件を無作為に抜いた。内訳は冷房あり 1,266・自然換気 171・併用 45・空調の種類の記載なし 18 件で、`profile` の図は前の 2 つ（1,437 件）だけを使う。
- `ur5_position_error.csv` の 1,020 件は、格子の 1,000 点と無作為の 20 点。`error_map` の図は格子の 1,000 点だけを使う。
- `office_roomD_5min.csv` の CO2 は約 50 ppm 変わるごとに記録される。減衰法の例には使わず、`decay` の図は合成データにしている。
- `ur5_position_error.csv` は同じ指令の繰り返しを含まない。繰返し精度（RP）は計算できないので、`pose_accuracy` の図は合成データにしている。
- カメラの図（`cam_*`・`plan_classroom`・`plan_facing`）はデータを使わず、`kit/scene3d/examples/` の架空の部屋と架空の機種の画角から計算する。
- 図の題か図の右上に、実測・計算（数値流体計算、画角の計算）・合成の区別が出る。
