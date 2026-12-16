# v5 報告の図をそのまま使った 2 枚：Bland–Altman・MAE の 5/50/95 パーセンタイルの人

- 部品の名前：`v5-report-figs`
- 種類：図（材料の図）
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | Bland–Altman 図（e8664a23、fig4-3_cuff_ba） | good |
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | MAE の 5・50・95 パーセンタイルの人の波形（ecad35e2、fig7-1_waves） | good |

## 生成元

生成元は見つからない。v5 報告（材料）の図 4-3・図 7-1 の画像を `v5-rebuild/summary/img/` に写して貼ったもの。作るスクリプトは project-files にもスキルにも無い

## このフォルダのファイル

- `slides_v5_reportfigs.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

原稿 `slides_v5_reportfigs.md` の `<!-- image: … -->` で貼るだけ（`python3 kit/slides/make.py`）

## ベースにして変えてよい所

出典の帯（報告の図番号・n）と見出しの結論の文

## 印が付いた所（ここを崩さない）

材料の図を描き直さず、図番号を出典の帯に書いて使う使い方（references/common-rules.md §3.0「ベース資料の図を尊重する」）
