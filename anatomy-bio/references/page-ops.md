# anatomy-bio：拡大縮小・組織の図へのつなぎ・静止画と動画

**このファイルを読むとき**：ページの操作（回す・拡大）、bio-micro へのつなぎ、静止画（`still.js`）と動画（`record_page.js`）を作るとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[places-cameras.md](places-cameras.md)

## 拡大縮小

3D は左ドラッグで回す、右ドラッグ（Shift＋ドラッグ）で動かす、ホイールかピンチで拡大する。左下の ＋ − 戻す でも操作できる。波形と血流の図（SVG）は `scripts/svgzoom.js` で、ホイール・ピンチ・ドラッグ・ダブルクリック（戻す）と右上のボタンで拡大縮小できる。

## 組織の図へのつなぎ

拡大の窓（指先クリップ）を押すと、bio-micro のページを `#mode=finger&hr=70&sa=97` つきで開く。bio-micro は `#` の値（mode・hr・sa）を読んで同じ値で始まる。

## 静止画と動画（Blender なし）

- `scripts/still.js`：ページの場面を 2 倍の解像度で PNG にする（映像用の静止画など）。
- 動画は下の `record_page.js`。

## 動画

`scripts/record_page.js`：ページを1コマずつ撮って MP4 にする（24 fps、libx264）。Blender は使わない。例：`node record_page.js <URL> '__msptt.seek($T)' 3.43 out.mp4 1280 800 "__msptt.look('cinema')"`（70 拍/分の4拍でつなぎ目なし）。
