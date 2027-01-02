# オフィス・教室・空調・カメラの配置・卓上ロボットの図

**このファイルを読むとき**：題材がオフィス（全体・個人の机・会議室）、教室、面談や窓口（対面の席）、室内のカメラの配置、空調や換気、温熱環境、卓上ロボット（アーム・対話・移動）のとき。骨格（手順 2）で図の一覧を書く前に読む。

**関連**：[recipes.md](recipes.md)（R6e）／[../kit/scene3d/README.md](../kit/scene3d/README.md)（3D の書き方）／[../kit/dataplots/README.md](../kit/dataplots/README.md)（図の使い方）／[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md)（図表の決まり）／[entry-and-realdata.md](entry-and-realdata.md)（入口の図と実データの図）

## 1. しくみ：場所の定義は 1 つ、図は 4 通り

```
 部屋の定義（JSON。scene3d の書き方）
   ├─▶ 3D の絵      kit/scene3d/build_page.py（回せるページ）・kit/illust.mjs（挿絵）
   ├─▶ 平面図       dataplots/indoor.py の fig_plan（同じ位置。記号は台帳の plan）
   ├─▶ 分布の地図   fig_plan(field=…)・fig_section（測った値・計算の値を色の面で重ねる）
   └─▶ 写る範囲     cam_coverage（3D）・fig_camera_cover（平面図）。どちらも calc_camera.py の計算
 部品の台帳 kit/props3d/packs/registry.json（名前・外形・取り付け方・平面図の記号・語彙）
 色の段     kit/props3d/packs/scales.json（3D・静止画・操作版で同じ色）
```

- 位置は 1 か所（JSON）にだけ書く。3D と平面図を別々に描くと、機器の位置が食い違う。
- 部品パック（`packs/*.js`）は、場面が使うときだけページに入る。ほかの題材のページは重くならない。

## 2. 図を選ぶ（題材 × 見せたい関係）

カメラの配置は §2b の表から選ぶ。描く前に、読み手に何を結論させるかを 1 文で書く（FIGURE_RULES §8）。関係の列を決めてから、関数を選ぶ。

| 見せたい関係 | オフィス・会議室・教室・対面の席 | 空調・換気 | 卓上ロボット |
|---|---|---|---|
| しくみ（概要） | ― | glyphs：`hvac_system`・`mixing_displacement`・`cassette_flow`・`refrigeration`・`co2_balance`・`feedback` | glyphs：`kinematic_chain`・`robot_types`・`feedback` |
| 配置（どこに何があるか） | scene3d、`fig_plan` | scene3d（`ahu`・`duct`・`vav_box`・`diffuser`） | scene3d（`robot_arm`・`robot_face`）、`camera` の視野 |
| 空間の分布 | `fig_plan(field=…)`（温度・CO2・照度）、`fig_seats`（席ごとの値） | `fig_section`（縦の断面と気流）、`fig_profile`（高さ方向） | `fig_workspace`（届く範囲と可操作度） |
| 時間の変化 | `fig_stack`（在室・設備・室内）、`fig_carpet`（日 × 時刻） | `fig_stack`、`fig_decay`（換気回数） | `fig_joint_tracking`・`fig_step` |
| 状態の関係 | ― | `fig_psychro`（湿り空気線図） | ― |
| 予測と評価 | `fig_pmv`・`fig_categories` | `fig_tsv_pmv`（申告とのずれ） | `fig_pose_accuracy`・`fig_error_map`・`fig_success` |
| 人との関係 | `person` と視線 | 人の位置の気流（`draught_rate`） | `fig_proxemics`・`fig_doa`・`fig_latency` |

`fig_…` は `kit/dataplots/indoor.py`（室内と空調）と `robot.py`（ロボット）。図と一緒に操作版（HTML・JSON）も出る。値を重ねない `fig_plan` と `fig_psychro`・`fig_categories` は静止画だけになる。色の面の操作版はスライドでは `embed` で置く（編集できるグラフにはならない）。

### 2b. カメラの配置（取り付け場所 × 写り方 × 見せたい関係）

| 取り付け場所 | 部品（kind） | 写り方 | 向く用途 |
|---|---|---|---|
| 画面の上 | `cam_webcam`・`cam_bar` | 中心投影（見本の横の画角は 78・110 deg） | 着席した 1 人の顔、会議の参加者 |
| 機器に内蔵 | `cam_lens`（形なし。`pc.lens`・`tab.lens`・`disp.camera` に置く） | 中心投影 | ノート PC・タブレット・大型の画面 |
| 机の上 | `cam_table360`・`cam_document` | 全周・中心投影 | 机を囲む全員、手元 |
| 天井 | `cam_dome`・`cam_fisheye`・`cam_ptz` | 中心投影・魚眼（等距離射影） | 部屋の全体、在室の人数 |
| 壁 | `cam_bullet` | 中心投影 | 教室の前方、出入口 |
| 床に立てる | `cam_tripod` | 中心投影 | 実験や面談の記録 |

| 見せたい関係 | 図 |
|---|---|
| カメラと人の位置、視野の形 | 3D（`draw_fov`）、`fig_plan`（横の画角の扇） |
| どこが写り、どこが隠れるか（死角） | 3D の `cam_coverage`、`fig_camera_cover`（割合つき） |
| どこまで細かく写るか | `fig_camera_density`（画素密度の段） |
| 高さと見下ろし角で、写り始める距離 | `fig_camera_side` |
| 席ごとの顔の大きさ | `fig_camera_seats`（前の人に隠れる席は ×） |

## 3. 3D の部品

一覧は `python3 kit/scene3d/build_page.py --catalog --out site`。見本の場面は `kit/scene3d/examples/` の `office_floor`・`meeting_room`・`desk_workspace`・`hvac_system`・`airflow_section`・`desk_robot_arm`・`desk_robot_talk`・`webcam_desk`・`ceiling_cameras`・`classroom`・`facing_desk`。

| 区分 | 部品（kind） |
|---|---|
| 部屋と間仕切り | `office_room`（壁・窓・ドア・天井の下地）・`partition`・`phone_booth` |
| 机・椅子・備品 | `desk_bench`（島。席の点 `seat_a1`・`top_a1`）・`desk_sit_stand`・`meeting_table`・`chair_task`・`chair_meeting`・`cabinet`・`whiteboard`・`display_stand`・`desk_lamp`・`keyboard_set`・`plant`・`mug` |
| 対面の席 | `desk_facing`（2 人が向き合う。透明の板か布の仕切り）・`counter_service`（窓口）・`booth_facing`（ボックス席）。面接のように 1 対複数は `meeting_table` |
| 教室 | `school_rows`（席の行 × 列）・`school_desk`・`chair_school`・`lecture_bench`（長机。`rise` で階段教室）・`lectern`・`stage`・`blackboard`・`interactive_board`・`projection_screen`・`projector`（投影の光）・`cubby`・`tablet` |
| カメラと写る範囲 | `cam_*` 10 種（§2b）・`cam_coverage`（写る範囲と死角の計算） |
| 空調の機器 | `ac_cassette4`・`ac_duct`・`ac_wall`・`outdoor_unit`・`ahu`・`vav_box`・`erv`・`radiant_panel`・`circulator`・`air_purifier` |
| 風の通り道 | `duct`・`diffuser`・`diffuser_line`・`grille`・`floor_diffuser` |
| 照明とセンサー | `light_ceiling`・`sensor_ceiling`・`sensor_env`・`thermostat`・`sensor_pole`（高さ 0.1・0.6・1.1・1.7 m）・`globe` |
| 空気の流れ・分布 | `airflow`（模式）・`field_slice`（値の面）・`flow_vectors`（値の矢印） |
| 卓上ロボット | `robot_arm`・`robot_face`・`robot_mobile`・`sensor_station`・`workspace_shell`・`coord_frame`・`work_block` |

- **置き方**：床と机の部品は底面の中心、天井の部品は下の面が天井（`"at":"room.ceiling","offset":[x,0,z]`）、壁の部品は背中（−z）が壁。
- **自作の一般形**：どれも一般的な寸法から起こした形で、特定の製品の写しではない。実在の製品を見せる図では先に [../kit/simready/README.md](../kit/simready/README.md) の `simready.py plan` で候補を探し、無ければ利用者に写真か図面をもらう。
- **模式の気流と、値の気流を分ける**：`airflow` は向きだけの模式で、ページに「計算や実測の値ではありません」と自動で出る。計算や実測があるときは `field_slice`・`flow_vectors` を使い、`credits_ja` に出どころを書く。
- **ロボットの姿勢は関節の角度で書く**：`{"kind":"robot_arm","robot":"desk_arm","q":[18,40,-12,62,0]}`。形の定義は `packs/robots/*.json`（座標は URDF と同じ、x 前・y 左・z 上、mm と deg）。同じ定義を `calc_robot.py` が読むので、絵の手先と計算の手先が一致する。新しい腕を使うときは、この JSON を 1 つ足す。
- 点に名前がある（`monitor` の `top`、`school_rows` の `hip_r1c1`、`desk_facing` の `seat_a`、`robot_arm` の `tcp`、`robot_face` の `eye`、`ac_cassette4` の `out_n`・`out_s`・`out_e`・`out_w` など）。カメラや矢印は `"at":"bot.eye"` のように点から出す。

## 4. 用語と式

図の軸・凡例・本文で、次の呼び方と単位をそろえる。計算は `calc_indoor.py`・`calc_robot.py`（標準ライブラリだけで動く）。

| 用語（記号、単位） | 定義・式 | 気をつけること |
|---|---|---|
| 予測平均温冷感申告 PMV [−] | 気温・平均放射温度・相対風速・湿度・代謝量・着衣量から、Fanger の熱平衡式で求める（ISO 7730） | 集団の平均の予測。個人の感じ方ではない。6 つの入力を全部書く |
| 予測不満足者率 PPD [%] | 100 − 95·exp(−0.03353·PMV⁴ − 0.2179·PMV²) | PMV = 0 でも 5 % |
| 区分 A・B・C | PMV ±0.2・±0.5・±0.7（PPD 6・10・15 % 未満） | 「快適」「不快」の 2 択にしない |
| ドラフトによる不満足者率 DR [%] | (34 − t)(v − 0.05)^0.62·(0.37·v·Tu + 3.14) | 局所の風速と乱れの強さ Tu [%] が要る |
| 作用温度 t_o [°C] | A·t_a + (1 − A)·t_r | 気温と分けて書く |
| CO2 濃度 [ppm] | 収支：V·dC/dt = G + Q·(C_外 − C) | 換気の目安で、空気の質そのものではない |
| 換気回数 [h⁻¹] | 減衰法：ln(C − C_外) の傾きの符号を変えた値 | 95 % 信頼区間と、外気濃度の決め方を書く |
| 絶対湿度 [g/kg(DA)] | 622·p_v/(p − p_v) | DA は乾き空気 |
| NMBE・CV(RMSE) [%] | 計算モデルの校正の指標（ASHRAE Guideline 14） | 分母は実測の平均。時間の刻みを書く |
| 位置の正確さ AP [mm] | 到達点の重心と指令の距離（ISO 9283） | 同じ指令に繰り返し向かった点だけで計算する |
| 繰返し精度 RP [mm] | l̄ + 3·S_l（l は重心からの距離） | 違う位置の誤差をまとめた値は RP ではない |
| 可操作度 w | √det(J·Jᵀ)（並進だけ。単位は関節の数と種類で変わる） | 図では最大で割った比 [−] にする |
| 成功率 [%] | 成功の数 / 試行の数 | Wilson の 95 % 信頼区間と「成功 / 試行」を書く |
| 到来方向の誤差 [deg] | 推定 − 真値を −180〜180 に折り返す | 前後の取り違えは平均に埋めず、数を書く |
| 画角 [deg] | 2·arctan(撮像素子の辺 / (2·焦点距離)) | 横・縦・対角のどれかを書く。仕様書の値は対角のことがある |
| 画素密度 [px/m] | 横の画素数 / (2·tan(横の画角/2)·光軸に沿う距離) | 距離は光軸に沿って測る。魚眼は（画素数 / 画角 [rad]）/ 距離 |
| 顔の幅の画素数 [px] | 画素密度 × 0.16 m | 顔の幅は仮定の値。正面を向いたときの大きさ |
| 写る割合 [%] | 写る升の数 / 物の中を除く升の数 | 床からの高さと升の大きさを書く。高さで値が変わる |
| 応答潜時 [ms] | 人の発話の終わりからロボットの発話の始まりまで | 測り始めと終わりの決め方を書く |

### 基準の値

使う前に最新版で確かめる。

- 建築物環境衛生管理基準（厚生労働省）：気温 18〜28 °C、相対湿度 40〜70 %、CO2 1000 ppm 以下、気流 0.5 m/s 以下。CO2 は 1 日の平均で見る。瞬間の値が 1000 ppm を超えたことを「基準違反」と書かない。
- 学校環境衛生基準（文部科学省告示）の教室等：CO2 1500 ppm 以下、温度 18〜28 °C、相対湿度 30〜80 %、気流 0.5 m/s 以下（いずれも「望ましい」）、照度は 300 lx が下限で、教室と黒板は 500 lx 以上が望ましい。オフィスの 1000 ppm と取り違えない。
- 画素密度の段（IEC 62676-4:2025）：20・40・80・125・250・500・1500 px/m（Overview・Outline・Discern・Perceive・Characterize・Validate・Scrutinize）。2014 年版の detect・observe・recognize・identify とは呼び名が違うので、どちらの版かを書く。公開の解説で確かめた値で、規格の本文は見ていない。
- 教室の机：天板は 650 × 450 mm（新 JIS）。高さの組の例は、机 700 mm と椅子 420 mm、机 760 mm と椅子 460 mm。
- 照度（JIS Z 9110 の推奨照度）：事務所 750 lx、会議室 500 lx。二次資料で確かめた値で、規格の本文は見ていない。
- 上下の温度差（ISO 7730 の区分 B）：床から 0.1 m と 1.1 m の差が 3 K 未満。
- 対人距離（Hall）：0.45 m・1.2 m・3.6 m が境。文化で変わる目安。

## 5. 公開データ

見本と検算に使った公開データ。切り出した写しと許可の一覧はリポジトリの `tools/examples/indoor/`（zip には入らない）。

| データ | 中身 | 許可 |
|---|---|---|
| 6 室のオフィスの計測（doi:10.5281/zenodo.10673763） | CO2・室温・在室の人数・ダンパ・給気、5 分ごと（見本は 1 室の 2 週間） | CC BY 4.0 |
| ASHRAE Global Thermal Comfort Database II（doi:10.6078/D1F671） | 温冷感の申告と室内の環境 | CC BY 4.0 |
| 天井吹出の部屋の CFD 193 条件（doi:10.5281/zenodo.22955315） | 定常の気温と風速（計算の値） | CC BY 4.0 |
| LeRobot の SO-100・SO-101 の動作（Hugging Face） | 関節の指令と実際の角度 | Apache-2.0 |
| UR5 の位置の誤差（doi:10.1016/j.asoc.2026.116099） | 作業範囲 1,020 点の誤差 | MIT |

利用者のデータがあれば、それを使う。無いときは公開データを使い、それも無ければ `synthetic=True` で「合成」と書く。合成の図で数値の主張をしない。

## 6. 間違えやすい所

- 二重の縦軸：温度と CO2 を左右の軸で重ねない。`fig_stack` で縦に並べ、横軸をそろえる。
- 虹色の分布図：使わない。温度は青・灰・赤の 2 方向、濃度・風速・照度は 1 方向の濃さ（`scales.json`）。
- 分布の面の補間：測った点が少ないのに、なめらかな面を描かない。点が少なければ、平面図に点と数値で示す。
- CO2 センサーの記録の刻み：変化が一定の幅を超えたときだけ記録する機種がある（見本のデータは約 50 ppm の階段になる）。このデータで減衰法を使わない。
- 計算と実測の混ぜ書き：CFD の図には「数値流体計算」と題に書く。実測と比べていない計算なら、そのことも書く。
- PMV の当てはまる範囲：PMV が ±2 を超える所、気温 10〜30 °C の外、風速 1 m/s 超では使わない。
- ロボットの届く範囲：`workspace_shell` と `fig_workspace` は関節の可動範囲だけの計算で、腕どうしや机との干渉を見ていない。図の注に書く。
- カメラの写る範囲：画角と、物を箱に置き換えた計算。レンズのゆがみ・ぼけ・暗さ・逆光は入らない。実機の写りとして書かず、場面の JSON の `camera_basis` に根拠（「計算（架空の機種の画角）」「計算（仕様書の画角）」など）を書くと、図の右下に出る。
- 見本の画角を製品の値のように書かない：部品の既定の画角は架空の機種の値。機種が分かれば `fov`・`res` を仕様の値にする。
- 人が写る計画：教室・面談・在室の検知の図では、撮影の目的・本人への説明と同意・保存の期間を、図とは別に書く。画素密度が足りることを、撮ってよい理由として書かない。
- 安全の言い切り：対人距離や速度の図を、規格に適合した証拠として書かない。

## 7. 部屋ごとの組み合わせの例

| 題材 | 入口の図 | 根拠の図 | 締めの図 |
|---|---|---|---|
| オフィス全体 | `office_floor` の 3D | `fig_plan`（機器とセンサーの位置）→ `fig_plan(field=…)` | `fig_carpet`（日 × 時刻）か `fig_categories` |
| 個人の机 | `desk_workspace` の 3D | `fig_profile`（頭と足もとの気温）→ `fig_pmv` | 条件ごとの `fig_categories` |
| 会議室 | `meeting_room` の 3D | `fig_stack`（在室・給気・CO2） | `fig_decay`（換気回数と信頼区間） |
| 教室 | `classroom` の 3D | `fig_plan` → `fig_camera_cover` か `fig_stack`（在室と CO2） | `fig_camera_seats` か `fig_seats` |
| 対面の面談・窓口 | `facing_desk` の 3D | `fig_plan`（2 台の画角） | 計測の結果の図 |
| 着席者と Web カメラ | `webcam_desk` の 3D | `fig_camera_side` → `fig_camera_density` | 計測の結果の図 |
| 在室の検知 | `ceiling_cameras` の 3D | `fig_camera_cover`（死角の割合） | `fig_camera_density` |
| 空調の系統 | `hvac_system` の 3D か glyphs | `fig_psychro` → `fig_section` | `fig_tsv_pmv` か `fig_categories` |
| 卓上アーム | `desk_robot_arm` の 3D | `fig_workspace` → `fig_joint_tracking` → `fig_pose_accuracy` | `fig_success` |
| 対話ロボット | `desk_robot_talk` の 3D | `fig_proxemics` → `fig_doa` | `fig_latency` |

## 8. 足すとき・確かめるとき

1. 部品：`packs/` の `indoor.js`・`classroom.js`・`camera.js`・`deskrobot.js` のどれかに 1 つ足し、`registry.json` に 1 行（名前・外形・取り付け方・記号・語彙）を書く。カメラは `optic`（首の位置・レンズ・画角・写り方）も書く。語彙は Brick Schema 1.5、RealEstateCore、IFC の類の名前から選ぶ。
2. 図：`indoor.py`・`robot.py`・`camera.py` に足す。計算は `calc_*.py` に分け、公開の値か手で解ける値を `tools/domain_check.py` に足す。
3. 検査（リポジトリのルートで）：`python3 tools/domain_check.py`（計算と台帳）、`node tools/packs_check.mjs`（全部品の組み立てと外形、3D と Python の順運動学・点・カメラの向き）、`python3 tools/examples/indoor/make_figs.py`（見本の図。作図の決まりと、字が濃い面・線・ほかの字に重なっていないかを見る。注意 0 件）。
