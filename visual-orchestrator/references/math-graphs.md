# 数式とグラフ（§3.6）

**このファイルを読むとき**：式やグラフを含むページ・スライド・資料を作るとき。KaTeX、図表の作法、`kit/mathplot.js`、静止画への書き出し。

**関連**：[../kit/dataplots/FIGURE_RULES.md](../kit/dataplots/FIGURE_RULES.md)（図表ルール）／[../kit/dataplots/README.md](../kit/dataplots/README.md)／[entry-and-realdata.md](entry-and-realdata.md)／[common-rules.md](common-rules.md)

## 3.6 数式とグラフ

式やグラフを含むページは、題材によらず次の決まりで作る。部品は同梱の `kit/` にある。

- **数式**：KaTeX 0.16.9 を cdnjs から読み、`output:"mathml"` で描く（CSS と Web フォントが要らない）。読めなかったときは TeX の原文を等幅で見せる。`kit/mathplot.js` の `renderMath(root)` が `.tex[data-tex]` を描く（`data-display` で別行立て）。
- **図表の作法**：どの図表も、論文の図表の決まり `kit/dataplots/FIGURE_RULES.md`（荒瀬「科学論文での図表作成のルール」2024 から作った確かめる項目）に合わせる。要点：図の題は**図の下**に「図 N　体言止め」（ピリオドなし。表の題は表の上）、色は役目で固定（真値・主＝墨、推定＝橙、2 番目の系列・補助＝青、当てはめ＝緑、基準線＝灰の点線。資料は黒一色が原則だが、ka の決定で色を残し、白黒で刷っても見分けられることを確かめる。色の文字なし）、軸のラベルと単位、凡例はグラフの上、折れ線は 4 本まで・縦の範囲の約 2/3、棒は 0 から、複数の枠は A・B・C、表は横の罫 3 本。スライドの上の行（結論の 1 文）は図の題とは別に残す。
- **グラフ**：dataviz の作法に従う（色は上の作法を優先）。`kit/mathplot.js` の部品を使う：線 `lineChart`、分布 `histChart`（平均と ±SD の線）、推定と真値の散布と BA 図 `scatterChart`（`mode:"xy"` は x = y の線、`mode:"ba"` は偏りと ±1.96 SD の帯）、横棒 `barHChart`（誤差の棒つき）。系列には役目 `role`（`true`・`est`・`aux`・`fit`・`ref`）を書くと色と線が決まる。
  - **HTML では操作できるグラフを既定にする**（[rich-defaults.md](rich-defaults.md)）。実データの図は `kit/dataplots` の `save()` が静止版と一緒に操作版（`名前.html`）を書くので、資料にはそれを置き、印刷・PDF・スライドの静止には静止版を使う。
  - 画面に入ると線と棒が描き込まれる（順序を運ぶ動き）。動きを減らす設定と印刷では最後の姿で出る。`animate:false` で止める。
  - 縦軸は 1 本だけ。単位の違う量は別のグラフに分け、`group` を同じにして十字線を共有する。
  - 色は系列の役目で決める（真値・主＝墨、推定＝橙、補助＝青、基準＝灰の点線。順位では変えない）。色の組は dataviz の `validate_palette.js` で、ページの背景色に対して検査してから使う。kit の色は明・暗の両方で検査済み。
  - 系列が 2 つ以上なら凡例を出し、線の端にも名前を書く。色だけに頼らないよう「表で見る」の表を必ず付ける。
  - 線は 2px（真値・主は 2.6px）、十字線かツールチップを付ける。値は必ずページ内で計算する（数値積分なら刻みと周期数を説明文に書く）。
- **静止画に書き出す**：`kit/export_svg.js <URL> <出力名>` で、`svg[data-export]` を SVG・PDF・PNG に書き出す。CSS 変数を実際の色に直し、十字線などの操作用の部品は外す。cairosvg は書体の先頭の 1 つしか見ないため、書体は "Noto Sans CJK JP" にする。
- 式の前後の説明と、グラフの題・軸の名前は yomiyasu の対象（§3.5）。式そのものと単位は対象外。
