# 1 人の実データの図：断面積の波形・拍ごとの SBP と DBP・1 拍の当てはめ

- 部品の名前：`dataplots-realdata`
- 種類：図
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | こめかみの断面積の波形（eafe9263、f1_raw） | good |
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | 拍ごとの SBP・DBP（e471516f、f2_course） | good |
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | 1 拍の当てはめ（3 成分）（e9953ba2、f3_beatfit） | good |

## 生成元

visual-orchestrator `kit/dataplots/dataplots.py`（`fig_raw`・`fig_course`・`fig_beat_fit`、`save()` が `check()` で図の決まりを確かめる）。呼び出しは `/mnt/project-files/design-direction/concrete-data/proto/make_figs.py`。出典の帯の文は `source_bands.json`

## このフォルダのファイル

- `make_figs.py`
- `source_bands.json`
- `slides_v5_realdata.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 make_figs.py <v5 の材料> <出力>`（`kit/dataplots` を import する）

## ベースにして変えてよい所

1 人の選び方（s01654）、時間の範囲、軸の名前と単位、題、出典の帯

## 印が付いた所（ここを崩さない）

統計の前に 1 人の生データを見せる 3 枚の並び
