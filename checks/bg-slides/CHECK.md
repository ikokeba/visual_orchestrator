# 血糖値のスライド 20 枚：本物のブラウザでの確認（NHK 風の作り直しのあと）

このフォルダーは確認用の写しです（main には入れません）。index.html が組み立て済みのスライドです。

## お願いしたいこと
1. `node visual-orchestrator/kit/slides/check.mjs checks/bg-slides/index.html --out checks/bg-slides/shots`
   - 20 枚の撮影と、文字のはみ出し・舞台の外・空の枠の数。出力をそのまま `shots/check.log` に。
2. 3D のページ 3 つを本物のブラウザで開いて、場面が出るか（「読み込み中」で止まらないか）を 1 枚ずつ撮る。
   - figs/body/organs.html・effects.html・sites.html（暗い背景・弱いブルームの映像向けの見た目）
   - 撮影は `shots/3d-*.png`。止まった・真っ黒・名札が重なるなどがあれば一言。
3. 動くグラフ 3 つ（figs/plots/a1c.html・iso.html・lag.html）を開いて撮る（`shots/plot-*.png`）。
4. PPTX に書き出して PowerPoint で開けるか：`node visual-orchestrator/kit/slides/pptx_export.js checks/bg-slides/index.html` と、Windows なら `pptx_check.ps1`。出来た .pptx と結果も `shots/` に。
5. 結果はこのブランチ（bg-slides-check）に push。

## してほしくないこと
- 測定（eval）の再開、main や他のブランチへの push・マージ、ファイルの削除はしないでください。
