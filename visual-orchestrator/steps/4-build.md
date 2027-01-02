# 手順 4　本番：組み立てる。止まったら理由を直す

**このファイルを読むとき**：図の箱（todo）が 0 になり、本文の文章を書き終えた後。
**次のファイル**：組み立てが最後まで回ったら [5-check.md](5-check.md)。

コマンドの `kit/` は visual-orchestrator のフォルダの中。本番の組み立ては、どちらの形でも最初に brief.yaml を検査する（`--stage build`：6 項目の出どころ・骨格の了承・原稿の文体）。

## 4-1. 組み立ての前に

1. **文章を推敲する。** 本文・図の題と説明・名札・操作のヒントを 1 つの md にまとめ、Skill ツールで `yomiyasu` を呼んで推敲する。`yomiyasu_check.py run --final <最終稿> --source <原文>`（原文が無いときは `--material <材料>`）の warn 以上を直すか、残す理由を控える。手順は [../references/common-rules.md](../references/common-rules.md) §3.5。文章の決まりは [../references/writing.md](../references/writing.md)。
2. **原稿の front matter を確かめる。** `style:` は brief.yaml の `voice.style` と同じ値。トーンは brief.yaml の `voice.tone`。副題（スライドの `sub:`、資料の `arch`・`archAccent`）は書かない。
3. **brief.yaml を確かめる。** `node kit/brief.mjs brief.yaml --stage build --source 原稿.md` が「通った」になること。

## 4-2. 組み立てのコマンド

**スライド（slides・both）**：これ 1 本で、型・並び方・文章・3D の静止画・組み立て・トーン・撮影の検査・PPTX まで回る。

```bash
python3 kit/slides/make.py slides.md --out page.html --tone <聞き取りで決めた名前> [--figs figs.js]
```

**資料（page・both）**：作業フォルダの `handbook.json`（`md`・`figs`・`out`・`ext` など）を読んで、差し込み・組み立て・文章の検査・3 つの画面幅の検査・一覧の画像まで回る。

```bash
node <motion-visual-handbook>/scripts/make.mjs 作業フォルダ
```

**説明動画（video）**：make.py と make.mjs は使わない。`node kit/brief.mjs brief.yaml --stage build` が「通った」になってから、撮影用のページを 1 コマずつ撮り、MP4 にする（[../references/explain-video.md](../references/explain-video.md) §3）。

**トーンの差し込みは、資料（page・both の HTML 資料）だけ手で行う。** 組み立ての直後、検査の前に差し込む（visual-tones §3）。`standard` は `moves.css` だけを渡す。スライドは `make.py --tone` が中で差し込むので、ここでは行わない（2 回入れると「すでにトーンが入っている」で止まる）。

```bash
python3 -I kit/tones/inject.py page.html kit/tones/<トーン>.css kit/tones/moves.css --out page.html
```

本番に `--draft`・`--no-check`・`--no-verify`・`--no-brief` は付けない。`--no-brief` は、利用者が「聞かずに作って」と言ったときだけで、報告の最初にそう書く。

## 4-3. 止まったときの意味と直し方

| 出た言葉 | 意味 | 直し方 |
|---|---|---|
| 聞き取りシートで止まりました（`[聞き取り]` の行つき） | brief.yaml の 6 項目のどれかが asked・user_said でない。骨格の了承が無い。原稿の `style` が brief と違う | 項目が足りないなら [1-hearing.md](1-hearing.md) で 1 問聞く。了承が無いなら [2-plan.md](2-plan.md) で骨格を見せる。文体の食い違いは原稿を brief に合わせる（brief を原稿に合わせない） |
| 聞き取りシートが無い | 作業フォルダに brief.yaml が無い | 手順 1 から。雛形は kit/brief.template.yaml |
| 骨格の箱（`<!-- todo -->`）が N 個残っています | 図に置き換えていない箱がある | [3-figures.md](3-figures.md) に戻って置き換える。箱の行を消すだけで済ませない |
| front matter に style: 常体 か 敬体 を書く | 原稿に文体が無い | brief.yaml の `voice.style` を写す |
| md2deck・patterns・build で止まりました | 原稿の書き方の誤り（型の欄・図の名前・数の不一致など） | 上に出た理由の行を読んで原稿を直す（[../kit/slides/README.md](../kit/slides/README.md)） |
| トーンの差し込みで止まりました | トーンの名前か CSS の場所が違う | `python3 -I kit/tones/tones.py list` にある名前にする |
| 注意・指摘 N 件（終了コード 1） | 組み立てはできたが、検査の注意が残る | [5-check.md](5-check.md) で 0 にする |
| ブラウザなしの検査で代わりに確かめる | Chromium が無いので、代わりの検査で続けた | そのままでよい。3D・動き・編集画面は未確認と報告に書く |
| 撮影の検査を回せなかった（ブラウザも、代わりの検査の部品も無い） | はみ出し・文体・編集画面を確かめていない | 出た「入れ方」の 1 行で部品を入れて回し直す |
| 本文が無い | handbook.json の `md` の場所が違う | 場所を直す |
| 文体（常体・敬体）が混ざっている | 本文に `style` と違う文末がある | 文末を直す（[../../motion-visual-handbook/references/style.md](../../motion-visual-handbook/references/style.md)） |
| 検査で問題が見つかった（終了コード 1） | verify.js が問題を見つけた | [5-check.md](5-check.md) で直す |

止まったら、止まった理由を直して、同じコマンドをもう一度回す。関所を外す引数で通さない。

## 4-4. 形ごとの補足

- 公開ページの編集は、スライドが `kit/slides/editor.js`、資料が motion-visual-handbook の hbedit。make.py と build.mjs が入れるので、別の編集機能を足さない。
- 3D・動く図のページ（`figs/…/index.html` と `data/…`）は、公開のとき一緒に載せる。
- 動画・GIF・静止画の書き出しは [../references/capture-and-kit.md](../references/capture-and-kit.md) §4、寸法は [../references/dimensions-fallbacks.md](../references/dimensions-fallbacks.md) §5。

次は [steps/5-check.md](5-check.md)
