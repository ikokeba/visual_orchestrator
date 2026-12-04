# 寸法の早見表とスキルが無いときの代わり（§5・§6）

**このファイルを読むとき**：サムネイル・ストア画像・論文図・特許図面の寸法を決めるとき（§5）。使いたいスキルが一覧に無い・動かないとき（§6）。

**関連**：[recipes.md](recipes.md)（R2 サムネイル・R7 ストア画像）／[capture-and-kit.md](capture-and-kit.md)／[../SKILL.md](../SKILL.md)

## 5. 寸法の早見表

| 用途 | 寸法 | 備考 |
|---|---|---|
| OGP（汎用） | 1200×630 | 中央 1000×520 に文字 |
| X 画像 | 1600×900（16:9） | タイムラインでは中央が切り抜かれることがある |
| X 動画 | 1920×1080 / 1920×1200 / 1080×1920 | 140 秒以内、MP4 H.264 |
| YouTube サムネ | 1280×720 | 2MB 以内、右下を避ける |
| itch.io カバー | 630×500 | |
| itch.io スクショ | 1600×900 など | |
| ブログ見出し | 1600×840 | |
| A4 ポスター・配布 | 210×297mm | anatomy の印刷機能 |
| 論文の図（IEEE） | 片段 3.5 in・両段 7.16 in | anatomy-bio・bio-micro の paper の型 |
| 特許の図面（JPO） | A4 縦、図は 170×255 mm 以内 | anatomy-bio・bio-micro の patent の型 |

## 6. スキルが無いときの代わり

- diagram-design が無い → Artifact の作図（SVG）で、構造図の決まり（矢印は直交、ラベルは線に重ねない）を守って描く。
- anatomy が無い → 2D の SVG＋スライダーの小さな操作図にとどめる。
- anatomy-bio・bio-micro が無い → 体や組織は 2D の模式図（diagram-design か SVG）にとどめ、値は文献の代表値を表で添える。
- nn-arch が無い → diagram-design の layer stack か、平面の SVG のブロック図で描き、形と引数の数を表で添える。
- dataviz が無い → §3.6 の決まりだけで描く（kit の色は検査済み）。
- matplotlib・scipy が無い（`kit/dataplots` が動かない）→ `pip install matplotlib scipy` を試す。入れられなければ `kit/mathplot.js` の `lineChart` で同じ 6 種を描き、例の選び方と出典の帯は §3.7 のまま。日本語の書体が無い環境では、npm の `@fontsource/noto-sans-jp` の woff を fontTools で ttf に直して `dp.setup([…])` に渡す。
- design-to-motion が無い → §4 の録画手順だけで書き出す。
- motion-visual-handbook が無い → 解説資料は Docs の型で作り、図は別に公開して貼る。
- yomiyasu が無い、または検査を回せない → yomiyasu の §2b（textlint と 5 つの観点で見直し、回せなかったことを報告に書く）。yomiyasu は本体と検査を同梱しているので、取ってこない。
