# scene3d と props3d（小道具・カメラ・寸法）

3D の図に、部品を自由に置くための土台。3D にするのは、理由（配置・形・体）を brief.yaml の `content.three_d` に書いて了承をもらった図だけ（steps/2-plan.md）。人体（anatomy-bio）やモデル（nn-arch）が無い図（機器の構成、カメラの配置、データ収集の現場）は scene3d で作る。人体やモデルの図に小道具を足すときは、それぞれのスキルの定義に同じ書き方で書く。

- `../props3d/props3d.js` — 部品集。抽象の部品 12 種、具体の部品 26 種、場面の部品 42 種（道路・車・衛星・部屋と家具・顕微鏡・実験器具・計測器・天気など。下の「場面の部品」）、カメラ（視野・光軸）、寸法（距離・角度・高さ）、座標軸、目盛りつきの床、3 面図と一覧表の SVG
- `page.tpl.html`・`build_page.py` — 定義（JSON）から、回せる 3D のページを作る
- `catalog.json`・`catalog.tpl.html` — 小道具の一覧（`build_page.py --catalog`）。聞き取りで「何を置くか」を選んでもらうときに見せる
- `export.mjs` — 3 面図（SVG・PNG）と、立体・上面・側面・正面の PNG を書き出す
- 挿絵（背景なし・名札なし・点つき）は `../illust.mjs`（`window.__illust`・`__anchors` の口がある。`../illust.md`）。小道具は `at:"人の id.点"`（＋`offset` mm）で体の点に置ける
- `../simready/` — NVIDIA SimReady の 3D モデルを取り込む（座席・机・モニターなど。許可の扱いは `simready/README.md`）
- `examples/cabin_dms.json` — 運転席の DMS の見本（anatomy-bio の人体と、車の座席・ハンドルの部品）
- `examples/cabin_simready.json` — 座席を SimReady のモデルにした見本（先に `simready.py fetch interiorPart_bucket_seat_c01` で取り込む）
- `examples/bench_no_person.json` — 人のいない機器の配置の見本（rPPG の試験台。周りの物は灰色、確かめたい機器だけ色）
- `examples/room_robot.json` — 部屋＋掃除ロボットの見本（部屋・家具・目印・視線の円錐。`quality:"hq"`）
- `examples/car_satellite.json` — 車＋GPS 衛星の見本（道路・車・衛星・視線の円錐・位置の点列・ピン。`quality:"hq"`）
- `examples/person_watch.json` — 人＋腕時計の見本（anatomy-bio の人体の腕の姿勢を `pose_overrides` で上書き。`quality:"hq"`）
- `tools/solve_arm_touch.py` — 腕の姿勢を探す手順の見本（右手の指先が腕時計の電極に触れる向きを探す。出た向きを `pose_overrides` に写す）

```bash
python3 build_page.py --def examples/cabin_dms.json --out site        # ページ（site/index.html が Artifact 用、test.html が単体。人がいれば site/data/body.glb.txt も）
python3 build_page.py --catalog --out site-catalog                    # 小道具の一覧
# スライドの embed・資料のヒーローには、URL の末尾に #stage を付ける（site/test.html#stage）。見出し・操作の帯・横の表を隠して 3D だけを枠いっぱいに出す（ドラッグで回せる）
node export.mjs site/test.html out                                    # 資料に貼る静止画
python3 build_page.py --def examples/room_robot.json --out site --three ./package   # ネットが閉じた環境：npm pack three@0.160.0 を展開した package/ を three/ に置く（撮影用）
node ../illust.mjs site/index.html --out room --set '{"az":-32,"el":30}' --width 2400 --anchors-uv   # 入口の絵（高解像度・名札の点つき）
```

## 定義（JSON）

```json
{"name": "cabin-dms", "title_ja": "運転席の DMS カメラの配置", "lead_ja": "…", "unit": "mm", "measure": "full",
 "origin_ja": "原点は、運転者の股関節の中点の真下の床です。x は運転者から見て左、y は上、z は前です。",
 "floor": 0, "facing": [0, 0, 1], "axes_names": {"x": "左", "y": "上", "z": "前"},
 "props": [
  {"id": "driver", "kind": "person", "pose": "seat", "pos": [0, 275, 0], "label_ja": "運転者"},
  {"id": "seat", "kind": "car_seat", "pos": [0, 0, -154], "base_h": 110, "back_tilt": 28, "opacity": 0.6, "label_ja": "座席"},
  {"id": "wheel", "kind": "steering_wheel", "pos": [3, 442, 377], "label_ja": "ハンドル"},
  {"id": "dms", "kind": "camera", "pos": [3, 675, 419], "mount": "wheel.column_top", "scale": 1, "look_at": "eye", "fov": {"h": 50, "v": 38}, "range": 900,
   "res": [1280, 800], "color": "ok", "label_ja": "DMS カメラ（運転者の顔）", "short_ja": "DMS", "dims": ["distance", "elev", "height"]}],
 "targets": [{"id": "eye", "label_ja": "目", "at": "driver.eye", "face_w": 150}],
 "view": {"az": 58, "el": 12}, "grid": {"size": 2000, "step": 500},
 "tour": [{"t": "全体の配置", "d": "…", "view": "3d"}, {"t": "側面図で上下の角度を確かめる", "d": "…", "view": "side"}]}
```

- **配置の数値を出すか（measure）**：距離・角度・高さなどの数値は、**頼まれたときだけ出す**。既定は出さない。聞き取りで決める。
  - `"none"`（既定）：部品・カメラ・視野・名札だけ。数値は出さない。位置関係を見せるだけの図に使う。
  - `"dims"`：図に寸法（カメラの `dims` に書いたもの。省くと距離と上下の角度）を書き、右の欄にカメラごとの値を出す。
  - `"full"`：さらに、ページの下に 3 面図と一覧表を出す。データ収集計画や設置の指示のように、数値で確かめる資料に使う。
- **単位と座標**：`unit`（mm・cm・m、既定 mm）。x・y（上）・z（前）の右手系。原点と軸の意味は `origin_ja` と `axes_names` に書き、図と 3 面図に出す。**原点と軸の向きは必ず書く**（書かないと、位置の数値が読めない）。
- **部品（props）**：`kind`（一覧は `--catalog`）、`pos`（底面の中心）、`rot`（度。y → x → z）、`look_at`（id・対象の id・座標。+z がそちらを向く）、`size`・`r`・`h`（抽象の部品）、`scale`（具体の部品）、`color`（navy・wine・ok・gold・muted・dark・#rrggbb）、`opacity`（0〜1。透かす）、`emph`（強調。下の「色の付け方」）、`label_ja`。`at: "id"` と `offset` で、ほかの部品からの相対でも置ける。
- **形だけの部品に本物の名札を付けない**：箱・角の丸い箱・円柱・球・輪・板・管（box・rbox・cyl・sphere・ellipsoid・cone・torus・plate・tube）に `label_ja` を付けて「座面」「ハンドル」「照明」と呼ぶと、`build_page.py` が止める（わら人形に見える元）。組み込みの小道具（`--catalog`）か取り込んだモデル（asset）に置き換える。合う物が無ければ自作で黙って埋めず利用者に確認する。模式図として見せると利用者が了承したときだけ、定義の最上位に `"schematic": true` を書く。ページの出典の欄に「形は模式：「座面」…は本物の形ではありません」と出る。名札の無い形（床の目印・飾り）はそのまま使える。
- **人（person）**：箱や円柱の人形は使わない。**anatomy-bio の人体**（BodyParts3D の肌・動脈・静脈・心臓。anatomy-bio の `scripts/biobody.js`）を置く。`{"kind": "person", "pose": "seat", "pos": [0, 275, 0]}`。anatomy-bio がスキルの並ぶフォルダにあれば自動で読み込む（別の場所なら `--bio`）。
  - `pose`：`rest`（立つ）・`T`（腕を横に）・`stand`（作業台の前に立つ）・`seat`（運転席）・`passenger`（助手席）・`desk`（机に向かって座る）・`sofa`。正面は +z、本人の左は +x（`rot` で向きを変える）。
  - `pos` に合わせる点（`anchor`）：座った姿勢は**左右の股関節の中点**（`"hip"`。座面の上面より 15〜30 mm ほど上）、立った姿勢は**足もとの中央**（`"feet"`）。`"eye"` も書ける。
  - `vessels`：`false`（既定。肌だけを不透明に描く）／`true`（肌を透かし、動脈・静脈・心臓を見せる）。**聞き取りで毎回決める**。生体センシング（脈・PPG・心電図など）を一緒に説明するときだけ `true`。`true` のときは体の奥を淡い肌色でふさぎ、体の後ろの台や背もたれが人越しに見えない（`"backdrop": false` で後ろまで透ける）。
  - 目・頭・胸・股関節の位置は `"driver.eye"`・`"driver.head"`・`"driver.chest"`・`"driver.hip"` で指せる（カメラの `look_at`、対象の `at`）。体の寸法は標準の成人 1 種類。
  - 体のデータ（6.9 MB）は、ページとは別のファイル `data/body.glb.txt` に書く。**公開するときは、このファイルも一緒に載せる**（Artifact の `files` に `data/body.glb.txt`）。
  - ページの下に、人体の出典の文（BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International）が自動で出る。消さない。
  - 脈の到着の動き（波形・解説ツアー）まで見せる図は、scene3d ではなく anatomy-bio の pulse で作る。
- **色の付け方**：周りの物は灰色、**特に大事な物・点だけに色**を付ける（何を強調するかは聞き取りで決める）。
  - 具体の部品（机・椅子・PC・モニターなど）は、既定で灰色の濃淡になる。元の色が要るときだけ `gray: false`。
  - 取り込んだモデル（asset）は、既定で透ける灰色（anatomy-bio の座席と同じ調子。中の人が透けて見える）。
  - 強調は `emph: true`（紺）か `emph: "gold"` のように色の名前・`#rrggbb` を書く（`color` と同じ）。カメラは、いつも自分の色で描く。
- **取り込んだ 3D モデル（asset）**：`{"kind": "asset", "src": "名前", "pos": […], "rot": […]}`。`../simready/simready.py fetch 名前` で取り込み、`--assets` で置き場所を渡す（既定は、定義のあるフォルダの `assets/simready`）。出典の文が自動で出る。再配布できない素材は `--local-only` を付けたときだけ入る。SimReady に無い物は、Sketchfab・NIH 3D などの CC BY 4.0 の形を `simready.py import` で同じように取り込める（`../simready/README.md`「SimReady に無い物」）。
- **対象（targets）**：カメラや照明が狙う点。`pos` か `at`（`"driver.eye"`・`"driver.head"` のように、人の目・頭を指せる）。`pos` で書いた対象は、小道具の `look_at` にも使える（人のいない配置で「顔の位置」を狙うときなど）。`face_w` は顔の幅（既定 150 mm）で、画素数の目安に使う。`facing` は対象の正面の向き（既定は全体の `facing`）。
- **カメラ**：`fov`（横・縦の画角、度）、`range`（届く距離。判定に使う）、`res`（解像度）、`dims`（図に書く寸法）。
  - `distance`：対象までの距離（2 点を結んだ長さ）
  - `elev`：上下の角度（光軸と水平のあいだ。見上げ・見下ろし）
  - `azim`：対象の正面から見た、左右の角度（上から見た角度）
  - `height`：床からの高さ
  - 視野の錐体は、対象の少し先（距離の 1.12 倍）まで描く。`fov_draw: "range"` で届く距離まで描く。
  - カメラ本体は実物が小さいので、既定で 1.8 倍に描く（`scale` で変える）。
  - `mount`：カメラを付ける点（例 `"wheel.column_top"`、ハンドルの軸の上の面）。カメラからその点へ細い支柱と台座を描くので、宙に浮いて見えない。カメラはその点の真上に置くとよい。
- **右の欄と一覧表に出る値**（measure が dims・full のとき）：位置、距離、上下の角度、正面からの角度、画角、対象が視野に入るか（届く距離の内か外かも）、顔の幅に当たる画素数の目安（`res` と `face_w` から）。
- **見え方**：立体（回せる）・上面・側面・正面（正投影）。**表示**で寸法・視野・名札を出し入れできる。
- **3 面図と一覧表**（measure が full のとき）：ページの下に出る。3 つの図は同じ縮尺。資料に貼る静止画は `export.mjs` で書き出す（単体で開いたときは「SVG を保存」も出る。Artifact の中では保存が働かないので出さない）。
- **tour**：解説の段（`t`・`d`・`view`）。書くと「解説を見る」が出る。

## 座席・台・誘導線・照明（段階 7 の 7-3・7-4）

箱や輪で「座面」「ハンドル」を作らずに済むように足した具体の部品。原点は**底面の中心**、mm。灰色の濃淡で描く（`gray:false` で元の色）。

| 部品（kind） | 中身 | 主な値 |
|---|---|---|
| `bench_seat` | 実験の椅子（土台・座面・縫い目・傾いた背もたれ） | `size:[幅,座面の高さ,奥行]`（既定 620×450×560）・`back_tilt`（既定 12 度） |
| `car_seat` | 車の座席（レール・膨らんだ座面と背もたれ・ヘッドレスト） | `back_tilt`（既定 22 度）・`base_h`（座面の下の台の高さ、既定 180。人の股関節の高さに合わせて座面の上面 `top` を決める） |
| `stand` | 機器を載せる台（角の丸い柱・天板・台座） | `size:[幅,高さ,奥行]`（既定 300×760×300） |
| `steering_wheel` | ハンドル（輪・中心・3 本の腕・軸）。運転する人の側（-z）を向く | `tilt`（既定 24 度）。輪の中心は原点から上へ 196・後ろへ 104（既定の tilt のとき）。点は `grip_l`・`grip_r`・`center`・`column_top`（軸の上の面、カメラの `mount` に使う） |
| `light_panel` | 照明のパネル（枠・光る面・後ろの金具）。光る面が +z を向く | `size:[幅,高さ]`（既定 220×160）・`glow`（光る面の色）。`look_at` で顔などへ向ける |
| `lead_wire` | 電極からモニターへの線。下にたるむ | `from`・`to`・`sag`（既定は長さの 0.18 倍）・`via`・`r`（既定 2.5） |

- **名前の付いた点**：`bench_seat`・`car_seat`・`stand` は上面の中心に `top` を持つ。`{"kind":"monitor","at":"st.top"}` のように、ほかの部品の上に載せられる。
- **モニターの画面**：`monitor` に `"wave":"ecg"` で心電図の波形（青い画面・方眼・緑の波）を描く。`"trace": [数の並び]` なら、その波形を画面いっぱいに描く（高さは画面の 12〜88 % にそろえる、`trace_color` で線の色）。画面の前に線（cable）を浮かせて波形を描かない（向きを変えるとつぶれる）。`screen` で画面の色を変える。線の差し込み口は `port`（`"mon.port"`）。
- **`lead_wire` の端**：部品の id（底面の中心）・`"id.名前"`（`mon.port`・`p.elRA` など人の電極の点）・mm の座標 `[x,y,z]` のどれか。端が見つからないと、描くときにエラーを出して止まる（黙って線を省かない）。

## 場面の部品（42 種）

入口の絵（論文解説の 13 枚。`../illust.md`）で足した部品。`--catalog` に「場面の部品」として出る。どれも原点は**底面の中心**で、`pos` の y に床や机の上面を書けば載る。色が要る物は `gray:false`（付けないと灰色の濃淡になる。模様・透明・光る面は灰色に潰さない）。倍率は `k` か `scale`。

| 区分 | 部品（kind） |
|---|---|
| 道路・車・衛星 | `road`（道路。長さは x）・`car`（セダン。`paint`）・`satellite`（衛星）・`beam`（視線・電波の円錐。`from`・`to` は mm の絶対位置）・`gps_dots`（毎回ずれる位置の点列）・`pin`（位置のピン） |
| 部屋・家具 | `room`（床と壁。`walls`）・`sofa`・`bookshelf`・`round_table`・`desk_office`・`chair_office`・`lab_bench`（実験台） |
| ロボット | `robot_vac`（掃除ロボット）・`marker`（目印の旗）・`sight`（ロボットから目印への視線） |
| 顕微鏡 | `microscope`・`glass_slide`（スライドグラスと水の滴）・`brownian_track`（粒の軌跡）・`loupe`（拡大の円） |
| 腕 | `wristwatch`（腕時計型の機器。`axis`＝前腕の向き、`up`＝手の甲の側） |
| 実験器具 | `test_tube_rack`・`flask`・`dropper`・`sugar_pile`・`stopwatch`・`polarimeter`（偏光計）・`aquarium`（水槽）・`electrode_stand`・`amplifier`・`oscilloscope` |
| 計測 | `mic_stand`・`recorder`・`drum_recorder`（記録ドラム）・`seismograph`（地震計）・`spectrum_monitor`・`sound_waves`（音のふるえ） |
| 天気・地形 | `terrain`・`sky_cloud`（天気の雲。`cloud` はネットワークの雲）・`storm`（嵐）・`weather_map`（天気図の板）・`butterfly` |

- **`place` の規約**：three.js で作る部品は、`props3d.js` の `place(o,x,y,z)`（底面の中心を置く。どちらの原点の物にも使える）・`at`（いまの位置からずらす。底面原点の部品の中の組み合わせ）・`mid`（中心が原点の Mesh の中心を絶対位置に置く）を使い分ける。底面原点の部品に `mid` を使うと床に沈むので、迷ったら `place`。
- **原点の例外**：`wristwatch`＝手首の中心、`satellite`＝本体の中心、`beam`・`sight`＝始点、`brownian_track`＝軌跡の面の高さ。
- 実験器具・計測器・天気の部品は cm で組み、0.01 倍してメートルにしてある（`k` で倍率）。画面や記録紙は文字なし。
- 新しい部品は、`props3d.js` の「追加の具体の部品」に同じ書き方で足し、`CATALOG.scene` と `catalog.json`（1 行の説明つき）にも載せる。

## オフィス・教室・空調・カメラの配置・卓上ロボットの部品（72 種、部品パック）

`../props3d/packs/` に分けて置いてあり、場面の `kind` に出てきたときだけページに入る。一覧と置き方は [../../references/indoor-robot.md](../../references/indoor-robot.md) §3、見た目は `--catalog`。

- `office_room`：`size:[幅,奥行]`・`h`・`walls`・`openings`（窓・ガラス・ドア。`at` は壁の中央からのずれ）・`ceiling:"grid"`・`wall_h`（見下ろす図で壁を低くする）。点は `ceiling`・`floor`。
- `duct`（`path`・`section:[幅,高さ]`・`air`）と `airflow`・`flow_vectors`・`field_slice` は、部屋の座標（mm）で書く。`airflow` は `from:"ac.intake"` のように点からも出せる（`pattern` は `cassette4`・`radial`・`wall`・`displacement`・`plume`）。
- `field_slice`：`axis`（y は水平の面、x・z は縦の面）・`plane`（面の位置）・`bounds`・`values`・`range`・`ramp`・`unit`・`quantity_ja`。色の目盛りがページに出る。
- `robot_arm`・`workspace_shell`：`robot`（`packs/robots/` の名前か定義そのもの）・`q`（関節の角度か姿勢の名前）。点は `base`・`j1`…・`tcp`。
- 席が並ぶ部品：`school_rows`（`rows`・`cols`・`pitch`）と `lecture_bench`（`n`・`rows`・`rise`）。人は `"at":"seats.hip_r1c3"` で座らせる。`"occupied":true` は、写る範囲の計算で全部の席に人がいるとみなす（絵には出ない）。
- **カメラの部品（`cam_*`）**：形・向き・画角をまとめて持つ。`pan`・`tilt`（deg、左回りと上が正）か `aim_at:"user.eye"` で向け、`fov:{h,v}`・`res`・`range` を機種の仕様に合わせ、`"draw_fov":true` で視野の錐体を描く。画面の上は `"at":"mon.top"`、内蔵カメラは形の無い `cam_lens` を `"at":"pc.lens"` に置く。
- **写る範囲と死角（`cam_coverage`）**：`{"kind":"cam_coverage","cams":["front"],"plane":1150,"step":100}`。床から `plane` mm の面を升に分け、画角と、物の外形の箱での隠れを `build_page.py` が計算して色の面で描く（凡例と「実機の写りではない」の断りも出る）。ガラスの仕切りは隠さない。`"blocks":false` の部品は数えない。
- 前からある `camera` は、撮影の計画（距離・見下ろしの角度・3 面図と一覧表）に使う。部屋のカメラと写る範囲は `cam_*` を使う。
- 天井の部品は下の面が天井（天井カメラと投影機は天井の面から下へ出る）、壁の部品は背中（−z）が壁。ほかの部品と同じく、数値は `origin_ja` と `lead_ja` に見本か実測かを書く。

## 描画の質（quality）

定義の `"quality": "hq"`（または `build_page.py --quality hq`）で、入口の絵向けの描き方になる。既定（書かない・`"std"`）は従来どおり。

- 影（日なたの光。`"sun":[x,y,z]` で向き）・環境光（RoomEnvironment）・ACES の色調（`"exposure"`、既定 1.05）・金属とガラスの映り込み（`clearcoat` などの材質）。
- 接地の影：床に近い部品の下に、柔らかい影（ぼかした円）を落とす。`"contact_shadow":false` で無し。床の部品が無い図で床に影だけを落とすときは `"floor_shadow":true`（宙に浮く物の影が床の外に落ちるので既定は無し）。完全な AO（遮蔽）ではなく、形に合わせた影ではない。
- 輪郭線（段階 7 の 7-5）：`"edges": true` で、部品（props3d）の面の折れ目に細い線を引く。灰色の箱の重なりが読みやすくなり、見本の図版の見た目に寄る。`"edges": {"color":"#3a4350","opacity":0.45,"angle":35}` で色・濃さ・折れ目とみなす角度を変える。部品ごとに `"edges": false` で外す。人・線・ケーブル・名札・地面など、線が邪魔な部品には付かない。既定は無し（PC で撮って確かめてから既定を決める）。k1 と cabin_dms は付けてある。
- 撮るときは `../illust.mjs --width 2400`（下の「高解像度」）。ページ上の表示は、画素比 4 まで上げる。

## 高解像度で撮る（`../illust.mjs`）

- `--scale N`（絵の倍率。既定 2）・`--width PX`（余白を詰めて切り出したあとの幅が PX 以上になるよう、倍率を自動で決める。入口の絵は 2400）。
- WebGL のバッファの上限（`window.__limits()`）か総画素の上限（`--max-mp`、既定 90 メガ画素）を超えるときは、倍率を自動で下げて警告する（分割はしない。足りないときは `--size` を小さくして、絵が占める割合を上げる）。
- `--anchors-uv`：定義の `label_ja` のある部品の点を、絵の左上 0,0・右下 1,1 の `@u,v` で `名前.uv.md` に書く（`- 名札 | @0.42,0.33`。kit/slides の名札にそのまま貼る）。
- `--set` の `dir:[x,y,z]` で、平行投影（front・side・top）の向きを自由にできる（`center`・`zoom` と組み合わせて、手首のような部位に寄る）。

## 手を物に届かせる（`reach`、段階 7 の 7-7）

人の手を、物の点に届かせる。腕の向きは逆算する（肩・ひじ・手首の 2 本の骨の計算。ひじは外へ少し下へ逃がす）。目で向きを探すより先にこれを使う。

```json
{"id": "driver", "kind": "person", "pose": "seat", "pos": [0, 275, 0], "reach": {"R": "wheel.grip_r", "L": "wheel.grip_l"}}
```

- 左右は `R`（本人の右手）と `L`。届かせる先は、ほかの部品の点（`"wheel.grip_r"`）・対象の id・座標 `[x, y, z]`（mm）。
- 手のどこを合わせるかは `{"at": "wheel.grip_r", "by": "palm"}` の `by`：`palm`（既定、手のひらの中ほど）・`tip`（指先。電極に触れるとき）・`wrist`（手首）。
- ハンドルは `grip_l`・`grip_r`（10 時と 2 時）・`center` の点を持つ。ハンドルの握る所へ届かせると、**手は自動で握る形になる**（手のひらはハンドルの奥の向き、指は輪の外へ伸ばして巻く）。
- 握る形を自分で決めるときは `{"at": …, "palm": …, "hand": …, "grip": 1, "gap": 0.05}`：
  - `palm`：手のひらを向ける先。向き `[x, y, z]` か点（`"wheel.center"` など）。書くと手首を回してその向きにし、指を曲げる。
  - `hand`：手の伸びる向き（手首から指の先へ）。向きか点。書かなければ肩から目標への向き。
  - `grip`：指の曲げ方（0 は伸ばす・1 は握る）。`palm` があるときの既定は 1、無ければ 0。
  - `gap`：目標（握る物の芯）から手のひらまでの長さ（m、既定 0.05）。太い物を握るときは大きく。
  - 物の点に「点名_palm」「点名_hand」があれば、書かなくてもそれを使う（ハンドルの `grip_r_palm`・`grip_r_hand` など）。
- 届かないときは、ページの左下に「運転者の右手が目標に N cm 届かない」と出る（人の位置か目標を近づける）。`build_page.py` は、先の id が定義に無いと止める。
- 腕を動かした後の指先・手首の点（`driver.tipR` など）は新しい位置になる。手に持たせる物は、届かせる先より後に `at` で置く。
- 体のほかの関節を変えたいときだけ、下の `pose_overrides` を使う。

## 人体の姿勢の上書き（`pose_overrides`）

anatomy-bio の既定の姿勢（`stand`・`seat` など）の関節の向きを、定義の JSON で差し替える。関節ごとの上書きで、書いていない関節は元のまま。向きは世界の向き（x は本人の左、y は上、z は前）で、単位ベクトルでなくてもよい。

```json
"pose_overrides": {"stand": {"forearm.L": [-0.1, 0.2, 0.97], "hand.L": [-0.05, 0, 1], "forearm.R": [0.89, 0.18, 0.42], "hand.R": [0.84, 0.23, 0.49]}}
```

関節：`hips`・`neck`・`upper_arm`・`forearm`・`hand`・`thigh`・`shin` に `.L`／`.R`。向きは目で探すより、`tools/solve_arm_touch.py` のように点（電極など）から逆算すると早い。体の点は `ページの window.__byId` と `illust.mjs --anchors` で位置を測れる。

## 足りない部品

**足りない部品は、自作で黙って埋めず確認する**（ka さんの決定）。3D の場面の計画（置く物の一覧を作る段）と組み立ての途中で、SimReady・カタログ・小道具に無い、または取り込めない（許可が合わない・ネットが閉じている）物が見つかったら、その場で利用者に確認する。確認は選択肢つきで、物ごとに「何が不足か」「候補（SimReady の別の物・組み込み小道具で代用・自作で設計して足す・その物を絵から外す）」「推奨」を示す。`build_page.py` と `simready.py plan` は、置けない物を「名前・理由」の一覧で出す（`build_page.py` は `missing.json` も書き、ページは作らない）。自作で足したときは、そのことと見た目の違いを、完成の報告と絵の出典の帯に書く。

## 決まり

- 数値は、根拠のある値（設計値・実測）を入れる。見本や仮の値のときは、`lead_ja` と `origin_ja` に「見本」「仮の値」と書く。
- 置くのは、依頼の配置に要る部品だけ。飾りの部品を足さない。
- **足りない部品は、自作で黙って埋めず確認する**（ka さんの決定）。3D の場面の計画（置く物の一覧を作る段）と組み立ての途中で、SimReady・カタログ・小道具に無い、または取り込めない（許可が合わない・ネットが閉じている）物が見つかったら、その場で利用者に確認する。確認は選択肢つきで、物ごとに「何が不足か」「候補（SimReady の別の物・組み込み小道具で代用・自作で設計して足す・その物を絵から外す）」「推奨」を示す。`build_page.py` と `simready.py plan` は、置けない物を「名前・理由」の一覧で出す（`build_page.py` は `missing.json` も書き、ページは作らない）。自作で足したときは、そのことと見た目の違いを、完成の報告と絵の出典の帯に書く。
- 人は anatomy-bio の人体で描く。机・椅子・座席・モニター・インパネなど実物がある物は、置く前に `simready.py plan 配置.json` で候補を探し、許可が通るものは取り込んで使う（出典の文は自動で出る）。候補が無い物と、抽象の部品・カメラ・照明だけ小道具にする。
- 色は、大事な物・点にだけ付ける。周りの物は灰色のまま（「色の付け方」）。
- 部品の色は意味で分ける（カメラごとに色を変え、寸法の札の枠も同じ色になる）。色だけに頼らず、名札（`short_ja`）を付ける。
- 名札は重なると自動でずれる・隠れる。寸法とカメラの名前は隠れない。
