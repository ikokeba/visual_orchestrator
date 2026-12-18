# 段階 7 の撮影（k1・運転席・手の届き方）

main `72518bb`（PR #19〜#26 入り。74a698e を含む）から。`build_page.py --quality hq` で組み、`illust.mjs`（scale 2、背景なし PNG）で撮った。人の模型は、このリポジトリの `anatomy-bio`（reach の入った版）を `--bio` で渡した。この PC に入っているスキル（~/.claude/skills/anatomy-bio）は reach の前の版で、そのまま使うと手が動かない（`__reach` が空になる）。`setup.py` は流していない。

## 絵（背景なし PNG。`_sheet_*.jpg` は白地に並べた確認用）

| 定義 | 斜め前（az -35・el 15） | 横 | 前 | 手もと |
|---|---|---|---|---|
| k1（`kit/corefig/examples/k1/scene.json`） | `k1_oblique.png` | `k1_side.png` | `k1_front.png` | — |
| 運転席 `kit/scene3d/examples/cabin_dms.json` | `cabin_dms_oblique.png` | `cabin_dms_side.png` | `cabin_dms_front.png` | `cabin_dms_hands.png`（前）・`cabin_dms_hands_side.png`（横）、center=wheel.grip_r・zoom 4 |
| 運転席 `parts/dms-cabin-3d/cabin.json` | `parts_cabin_oblique.png` | `parts_cabin_side.png` | `parts_cabin_front.png` | `parts_cabin_hands.png`・`parts_cabin_hands_side.png` |
| 比べる用 `person_watch.json`（reach なし） | `person_watch_oblique.png` | `person_watch_side.png` | `person_watch_front.png` | — |

ページ全体の撮影は `<名前>/page.png`。ページ本体（`<名前>/site/`、各 9 MB）は置いていない。作り直しは `python visual-orchestrator/kit/scene3d/build_page.py --def <定義> --quality hq --out <場所>`、撮り方は `probe.mjs`（`__reach` の読み取り）と `illust.mjs`。

## window.__reach と「届かない」の注意（各ページを開いて 6 秒待って読んだ）

| ページ | `__reach` | 左下の注意 |
|---|---|---|
| k1 | `[]`（reach の指定なし） | なし |
| cabin_dms | 右手 miss_mm = 0・左手 miss_mm = 0 | なし |
| parts_cabin | 右手 0・左手 0 | なし |
| person_watch | `[]`（reach なし） | なし |

ページのエラー（pageerror）は 4 つとも 0 件。

## 見て気づいた点

運転席（cabin_dms・parts_cabin。2 つはほぼ同じ見え方）
- **手がハンドルを握っていない。** `miss_mm` は 0 だが、手のひらを上に向けて指を開いた形のまま、リムの上に浮いて見える。握る形（指が巻く）にはなっていない。点は合うが、手の形（指・手首の向き）は合わない。
- 手もと（`*_hands.png`）で、両手がリムの手前に重なり、指がリムをまたいでいる。突き抜けと言うより、握らずに添えた形に見える。横（`*_hands_side.png`）は、手がリムの上端の少し後ろに載っている。
- ひじは外へ少し下がっていて、向きは自然。腕の長さは、肩から手まで無理なく届いている。
- 横から見ると、ハンドルの傾きが大きく（コラムが前へ長く下がる）、胸からリムまでが遠い。座席の傾きと合っているかは、人が見て決めたほうがよい。
- 人の大きさはシートに対して自然。ただし、体と座席の重なりで、座席の背が透けて見える（半透明の見え方）。
- 緑の箱（カメラの本体）がハンドルのコラムの根もとで、リムと一緒に重なる。

k1
- 輪郭線つきで、人は半透明。血管・心臓が見える。モニターは青い画面と波形になった（前の版の黒い画面ではない）。
- 前（`k1_front.png`）では、ベンチの背の板が人に重なって大きく、人が画面の中ほどで埋もれる。モニターは台と一緒に細くなり、画面の波形が潰れ気味。
- 横（`k1_side.png`）で、ケーブルが台に入る所は見えるが、電極から台までの線が体の中を通って見える。
- 斜め前の絵が一番読みやすい。

person_watch（比べる用）
- 時計を持つ手の形は、握らず、手のひらを開いた形。reach の運転席と同じ開いた手。運転席で握る形にならないのは、reach が点と向きだけを合わせ、指の形を変えないためだと思われる（コードは未確認）。
- 3 方向とも、輪郭線なし。影は斜め前だけ足もとに出る。
