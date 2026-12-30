# visual-tones：3 案の表紙を撮る（§4）・元にした考え方・作例

**このファイルを読むとき**：利用者が「下書きの表紙を見て決めたい」を選び、違う 3 案の表紙を撮って並べるとき、図の案を 3 つ出すとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)（§2 選び方・§3 当て方）

## 4. 3 案の表紙を撮る

```bash
# 題とリードだけの source.md で組み立て、3 つのトーンを差し込み、最初の画面を撮る
node <handbook>/scripts/build.mjs --md cover.md --figs empty.js --out cover.html
V=<orchestrator>/kit/tones; for t in <pick が出した、標準以外の 2 つ>; do python3 -I $V/inject.py cover.html $V/$t.css $V/moves.css --out cover-$t.html; done
cp cover.html cover-standard.html
# 撮影：playwright で 1440×900、document.fonts.ready を待ってから page.screenshot。暗い設定も撮る
```

撮った 3〜4 枚を横に並べた 1 枚の画像にして下書きの返答に添え、「どの顔にするか」を推奨つきの選択肢で聞く。

図の案を 3 つ出すときも同じ考えで、1 案ごとに変える軸を 1 つに決める：**色**（色の組と強さ）・**濃さの段**（何を目立たせ、何を引っ込めるか）・**細かさ**（描き込みの量）。並べて見て、はっきり違う案だけを見せる（似た案は 1 つにまとめる）。

## 元にした考え方（SKILL.md の冒頭から）

元にした考え方：beautiful-html-templates（MIT。型ごとに雰囲気と改まり度を台帳に持ち、違う 3 案の表紙を本物の題で試作して選ばせる）、html-ppt-skill（MIT。テーマはトークンだけを持つ CSS 1 枚で、骨組みと分ける）、Style Dictionary（Apache-2.0。1 つの台帳から、使う先ごとの形を作る。道具は使わず、考え方だけ）。

## 作例（SKILL.md の §9 から）

運転中の意識障害の解説（2026-11-28）に、3 トーンと 4 つの技を当てた比較：https://claude.ai/artifact/8vTGRkvYXN783gzBm7Pk31 。方針の全体（トーン 8 種の試作・読み手の 3 段）：https://claude.ai/artifact/A1yhPj2c8UWB43fk6A63tT 。
