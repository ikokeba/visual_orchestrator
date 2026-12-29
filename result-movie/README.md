# result-movie：検証結果の説明動画

検証・実験・シミュレーションの結果を、計算の記録から 1 コマずつ描いて、60〜120 秒の説明動画（mp4）にする。左右の比較、全部の試行の一覧、理由の図、言えないことまでを 1 本にまとめ、記事用の軽い動く画像（webp、3 MB 以下）も作る。映像生成 AI は使わない。

- **いつ使うか**：比較実験の結果を、初めて見る人に動画で説明するとき。
- **入口**：[SKILL.md](SKILL.md)

## 主なファイル

- `tools/render.mjs`：記録の照合、はみ出し・重なり・速い字幕の検査、一覧画像、書き出し
- `tools/lib.js`：描く部品（文字・字幕・窓・一覧・グラフ・統計）
- `data/mk-demo.mjs`・`scenes/demo.js`：見本（合成データ）
- [references/script-parts.md](references/script-parts.md)：台本の書き方と部品の一覧

## 使い方（最小）

作業フォルダーで：

```bash
cp -r リポジトリ/result-movie/. .
npm install
node data/mk-demo.mjs && node tools/render.mjs demo check && node tools/render.mjs demo mp4
```

Node 20 以上と ffmpeg が要る。クラウドの Linux で確かめた。Windows 11 はまだ確かめていない。

## 一緒に使うスキル

[visual-orchestrator](../visual-orchestrator/README.md)、[yomiyasu](../yomiyasu/README.md)、[design-to-motion](../design-to-motion/README.md)（画面のデザインを動かすとき）

## 出典・ライセンス

自作（MIT）。描く部品 @napi-rs/canvas（MIT）と書体 Noto Sans JP（SIL OFL 1.1、@fontsource/noto-sans-jp）は、使うときに npm から入れる。リポジトリには入っていない。
