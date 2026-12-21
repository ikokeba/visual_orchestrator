---
name: "visual-tones"
description: "資料（handbook）・スライド（kit/slides）・図の見た目のトーン（標準・エディトリアル・設計図・手描き）を選んで当て、人形グラフ・路線図・拡大鏡・図への注記・打ち消し線などの表現の技を使うときに使う。"
---

# visual-tones

同じ中身を、場と読み手に合う「顔」で見せるための部品集。motion-visual-handbook と visual-orchestrator から呼ぶ。2 つを持つ。

1. **トーン**：色・書体・罫・角・背景を持つ CSS 1 枚。組み立てたページに差し込むだけで、資料とスライドの見た目が入れ替わる。図（figkit・kit/slides）は色を変数で持つので、図も一緒に変わる。
2. **表現の技**：トーンを問わず使える図と文字の部品（人形グラフ・路線図・拡大鏡・図への注記・打ち消し線・蛍光ペン・言葉の札）。

元にした考え方（beautiful-html-templates・html-ppt-skill、MIT）：[references/cover-trials.md](references/cover-trials.md)。

## 1. トーンの台帳

| トーン | 雰囲気 | 受け入れられやすさ | 向く場 | 避ける場 |
|---|---|---|---|---|
| `standard`（標準） | 紺・ワイン・灰、Noto Sans JP、白いカード | 高 | 定例・進捗・手順書・初めての相手 | 記憶に残したい発表 |
| `editorial`（エディトリアル） | 明朝の見出し、細い罫、深緑と弁柄、余白 | 高 | 解説・年次の報告・役員向け・社外の読み物 | 手順書（明朝の見出しは拾い読みに向かない） |
| `blueprint`（設計図） | 方眼、等幅の札、角のない枠。暗い設定では青図 | 高 | 設計の解説・仕様・技術発表・技術者向け | 一般の人向け、感情に訴える話 |
| `sketch`（手描き） | 手書きの見出しと図の文字、点の方眼、少し揺れる線 | 中 | 勉強会・ワークショップ・初学者向け・検討中の案 | 決裁・監査・確定した数値の報告 |

- 方針のページで試した残りのトーン（和モダン・新聞の一面・ダーク・ポップ）は、まだ CSS にしていない。頼まれたら同じ形で足す。
- **明朝と生成り色、黒地に蛍光の 1 色は、生成 AI のページに多い見た目でもある。** トーンは場に合うから選ぶものとし、毎回の既定にしない。既定は `standard`。
- **場に合わせた推奨**（2026-12-09。リッチな既定の組 [rich-defaults.md](../visual-orchestrator/references/rich-defaults.md) と合わせる）：推奨を下書きに書いて見せ、利用者が選び直せるようにする。

  | 場 | 推奨のトーン | 合わせる表現 |
  |---|---|---|
  | 役員向け・年次の報告・社外の読み物 | `editorial` | 打ち消し線（旧→新）・拡大鏡・注記 |
  | 設計の解説・仕様・技術発表 | `blueprint` | 3D の 3 面図・寸法・路線図 |
  | 勉強会・初学者向け | `sketch` | 人形グラフ・言葉の札・蛍光ペン |
  | 論文紹介・技術の入口の場面（暗い 3D） | `standard`＋NHK 風の入口（[policy-paper-intro.md](../visual-orchestrator/references/policy-paper-intro.md)） | 光の粒・縁の光る 3D |
  | 手順書・決裁・監査・進捗 | `standard` | 路線図（工程）・注記 |

## 2. 選び方（聞き取りで決める。迷うときだけ下書きで 3 案の表紙）

1. トーンは聞き取りで 1 問として聞く（visual-orchestrator [steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md) の「トーンの聞き方」）。読み手と場から §1 の推奨を 1 つ決め、印のある比較の見本（[parts/tone-covers](../visual-orchestrator/parts/tone-covers/README.md)）を見せて選んでもらう。答えは聞き取りシートの `voice.tone` に書く。
2. 利用者が「下書きの表紙を見て決めたい」を選んだときだけ、下書きで**互いに違う 3 案**の表紙（最初の画面）を、本物の題で撮って並べる。3 案は「推奨」「標準」「もう 1 つの読み方」にする（同じ系統を 3 つ並べない）。
3. 3 案を撮るときは本文ができていないので、題とリードだけの source.md で組み立てて撮る（§4 の手順）。副題（`arch`）は付けない。
4. 選ばれたトーンは front matter の `tone:` に書く（build.mjs は知らない欄として無視する。§3 で差し込む）。

## 3. 当て方

組み立てたあとに、`<style id="tone">` を最初の `</style>` の直後に差し込む。**元のテンプレートと deck.css は変えない。** トーンの CSS・技の CSS・差し込みの道具は、visual-orchestrator の `kit/tones/` にある本物のファイルを使う（書き写さない）：`editorial.css`・`blueprint.css`・`sketch.css`・`moves.css`・`inject.py`。`standard` は `moves.css` だけを差し込む。

```bash
python3 -I <orchestrator>/kit/tones/inject.py page.html <orchestrator>/kit/tones/editorial.css <orchestrator>/kit/tones/moves.css --out page.html
```

- **資料**（motion-visual-handbook）：`build.mjs`（または make.mjs）で page.html を作った直後に差し込む。そのあとで verify.js を通す（文字の 10px の下限・重なり・凡例の検査はトーンを入れた状態で行う）。
- **スライド**（kit/slides）：`make.py slides.md --tone <トーン>` が build のあとに差し込む（手で差し込まない）。deck.css の `--c-*` と `--vk-font` をトーンが上書きする。太字の箱（表題）には見出しの書体が付く。そのあとで check.mjs を通す。
- **データの図**（kit/dataplots のプロット・表）は、どのトーンでも論文の図表の作法（visual-orchestrator `kit/dataplots/FIGURE_RULES.md`：白地・役目で固定した色・図の題は図の下）のまま。トーンで色を付け替えない。
- **外部の図**（diagram-design・anatomy・nn-arch などの iframe）は、各スキルの見た目のまま残す（visual-orchestrator の決まり）。トーンが合わないときは、図の台の色だけ合わせ、描き直さない。
- 暗い設定（`prefers-color-scheme: dark` と `data-theme="dark"`）の色も、各トーンが持つ。両方で撮って確かめる。

## 4. 3 案の表紙を撮る

撮る手順と、図の案を 3 つ出すときの軸：[references/cover-trials.md](references/cover-trials.md)

## 5. 書体の約束

- Google Fonts から読む（Artifact の CSP で通る）。CSS の `@import` は `<style id="tone">` の先頭に置く。
- 見出しは `--f-head`（資料）・`--vk-head`（スライド）、本文は `--f-sans`・`--vk-font`。本文の書体は読みやすさを優先し、手書きの書体（Klee One）は見出しと図の文字だけに使う。
- 書体が読めないとき（オフライン）は、各トーンの代わりの書体（ヒラギノ・游・メイリオ）に落ちる。報告に「Web フォントの実読み込みは未確認」と書く（visual-orchestrator の決まり）。

## 6. トーンの CSS

`kit/tones/` の `editorial.css`（エディトリアル）・`blueprint.css`（設計図）・`sketch.css`（手描き）。直すときはそのファイルを直す。色・書体・罫の変数（`--c-*`・`--vk-font` など）を上書きするだけの CSS 1 枚ずつ。

## 7. 表現の技

### 7.1 文中の技（CSS。どのトーンでも差し込む。`kit/tones/moves.css`）

`kit/tones/moves.css` を差し込む。

本文（source.md・slides.md）での書き方：

| 技 | 書き方 | 使う場面 |
|---|---|---|
| 打ち消し線 | `~~よくある思い込み~~ ではなく **答え**` | 誤解を正す 1 か所だけ。1 節に 1 回まで |
| 蛍光ペン | `<mark>条件や数値</mark>` | 拾い読みで残したい語句。1 段落に 2 つまで |
| 言葉の札 | `<span class="chip">3.2 秒</span>` | 決め手の数値・判定に使う語。並べて比べる語 |

### 7.2 図の部品（figs.js の先頭に貼る）

`isotype`（人形グラフ）・`metro`（路線図）・`zoom`（拡大鏡）・`note`（図への注記）の一覧・例・JS：[references/figure-parts.md](references/figure-parts.md)。スライドでは `note` を重ねない（引き出し線は figs_patterns.js の `leader`）。

決まり：
- 値は計算して描く（motion-visual-handbook の原則）。人形グラフの `per` は丸めるので、正確な人数は名札（`txt`）に書く。
- 拡大鏡の中の絵が模式なら、説明文（cap）に「模式」と書く。
- 1 つの資料で同じ技を 3 回以上使わない。技は「この図でしか言えないこと」があるときだけ使う。
- 同じ節の図を置き換えるときは `F["key"]=[]` で空にしてから `add`。節に図が複数あるときは、残す図を `slice` で取り分けてから戻す。

## 8. 確かめ方

1. 明るい設定と暗い設定の両方で、最初の画面と図を撮って目で見る（文字が背景に沈んでいないか、方眼や点が文字に重ならないか）。
2. 資料は verify.js、スライドは check.mjs を、トーンを入れた状態で通す（0 件になるまで直す）。
3. 手描きの揺れる線は図形だけに当て、文字には当てない（CSS がそうなっている）。線が細すぎて消える図があれば、その図の線を 2px 以上にする。
4. 報告には、選んだトーンと、Web フォントの実読み込みが未確認であることを書く。

## 9. 作例

[references/cover-trials.md](references/cover-trials.md) の末尾（3 トーンと 4 つの技の比較・方針の全体）。