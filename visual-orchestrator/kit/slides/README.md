# kit/slides — 編集できる HTML スライド

1 枚の HTML で、発表と PowerPoint 型の編集ができるスライドを作る部品。作り方の順（聞き取り・骨格の了承・図・本番・検査・報告）は visual-orchestrator の `steps/`（1-hearing.md から）に従い、出す形が「スライド」「両方」のときにここを使う。

```
 原稿 slides.md ──md2deck.py──▶ deck.json ──build.py──▶ page.html（Artifact）
                                                   └──▶ --standalone（そのまま開ける HTML）
 page.html を開く ─▶ 発表（→ で進む・段階表示・一覧・ノート）
                  └─ E ─▶ 編集（自由配置・吸着ガイド・取り消し・保存）─▶ HTML／JSON に保存／公開ページに保存（db）
```

このファイルは、スライドを**作る**ときに読む分だけ。グラフを置く枚があれば [CHART.md](CHART.md)、道具を**直す**・保存や PPTX の細部を調べるときは [DETAILS.md](DETAILS.md)。

## 書き方の決まり（visual-orchestrator の references/writing.md）

- 上の行は、そのページの**結論の 1 文**（キーメッセージ）。名詞だけの題にしない。2 行まで入る。
- 本文は**絵で語る**。挿絵（`kit/illust.md`）・図・波形を主にし、文字は 1 枚 90 字まで。説明はノートへ。
- 名札や注記は、配置と線で分からないときだけ。略語は初出で展開する。
- `check.mjs` が textlint を回し、結論になっていない表題・多すぎる文字・展開のない略語を知らせる。

**数値の書き方**（writing.md §1b）：どの数値にも指標の名前と単位を付ける（`SBP の MAE は 12.0 mmHg`）。条件（試行・データ・校正の有無）は、ページの表題・表の見出し・出典の帯（`<!-- source: 条件：… -->`）のどれかに 1 回書く。

## 作り方

```bash
python3 kit/slides/make.py slides.md --out page.html [--tone editorial] [--figs figs.js]   # 型・トーン・検査まで 1 本で。「注意・指摘」が 0 になるまで直す（残ると失敗で終わる。途中の確認は --draft）
# 編集は editor.js に一本化（別の編集機能は付けない）。公開ページの db に保存する層 kit/dbsave は build.py が入れる
# Artifact に載せる：page.html を公開（capabilities: {"artifact":{},"downloads":true}。artifact は Ctrl+S の上書き保存、downloads は HTML／JSON／PPTX のダウンロード）
# 3D・動く図のページ（figs/…/index.html と data/…）は files で一緒に載せる
```

## 聞き取りシートと骨格（作る前の 2 つの関所）

1. **聞き取りシート**：原稿と同じフォルダに `brief.yaml` を置く（雛形は `../brief.template.yaml`）。形・読み手の立場と場と専門度・文体・題材の 6 項目は、利用者に聞いた答え（`asked`）か依頼文の言葉（`user_said`）でないと、make.py が最初に止まる。文体は原稿の `style` とも突き合わせる。
2. **骨格の絵コンテ**：図を作り込む前に、図の場所を灰色の箱にした骨格を見せて了承をもらう。

```bash
python3 kit/slides/make.py slides.md --skeleton      # 骨格：slides.skeleton.html（検査・PPTX なし）。todo の箱を数えて知らせる
node kit/brief.mjs brief.yaml --print                # 利用者に見せる表（推測の行に印）
# 了承をもらったら brief.yaml を plan.approved: yes | asked にし、todo の箱を図に置き換えて本番
python3 kit/slides/make.py slides.md --out page.html # 了承が無い・todo の箱が残る、のどちらでも止まる
```

骨格の箱の書き方（原稿の中）：`<!-- todo: 図の種類 | 使う部品（無ければ「無い」） -->`。その枚の図の場所に箱が入る。`<!-- todo#名前: … | … | x,y,w,h -->` なら、別の箱として指定の位置に置く。`--no-brief` は、利用者が「聞かずに作って」と言ったときだけ使い、報告にそう書く。

## 原稿の書き方（slides.md）

```markdown
---
title: 脈波の到着時間から血圧を考える      ← 保存するファイル名の元にもなる
style: 常体                                ← 必須。常体か敬体（聞き取りで決める）。無いと止まり、反対の文末が混ざると注意
footer: 生体センシング勉強会               ← 下の帯の文字
file: pat-slides
library: 運転席の乗員と DMS カメラ | figs/cabin/index.html   ← 編集画面の「3D ▾」の候補
transition: fade                           ← ページ間の動き（既定 fade。none で止める）
plain: 社外のメールに添付する               ← 豊かさの注意を止めるときだけ、理由を書く
---
# 脈波の到着時間から、\n血圧を考える        ← # は表紙（\n で改行）
kicker: 生体センシング勉強会
Note: 発表者ノート（次のスライドまで）

---
## PAT は、心拍から脈波までの時間差        ← ## は表題
<!-- fig: pat {"pat":220} | kind=plot -->  ← 図があれば「説明＋図」になる。大きな図には種類（kind）を書く
- 心電図の R 波から、指先の脈波が立ち上がるまでの時間
  - 下の階層は行頭に空白 2 つ
- 次の行 {step}                            ← 行末の {step} から、1 段ずつ出す
```

- レイアウトは中身から決まる（`#`→表紙、図あり→説明＋図、図だけ→大きな図、表だけ→表題だけ、`<!-- col -->` あり→左右 2 段、ほか→表題＋本文）。決めたいときは `<!-- layout: content -->`。
- 図：`<!-- fig: 名前 {値} -->`（`VK.figs` に登録した SVG の図）、`<!-- embed: 場所 | 名前 | 静止画 -->`（anatomy・anatomy-bio・bio-micro・nn-arch・scene3d・diagram-design・dataplots の操作版のページを iframe で。3 つ目は PDF と印刷に出す静止画。省くと make.py の poster の段が撮って入れる）、`<!-- image: path.png | 代わりの文 -->`（handbook の図の撮影や静止画。ファイルを埋め込む）。
- 表は Markdown の表。1 行目が見出しになる。
- **種類（kind）**：画像・図・embed の後ろに `| kind=photo`（写真）・`kind=3d`（3D）・`kind=plot`（材料の図のグラフをそのまま使うとき。`| keep=理由` も書く。数値があるグラフは画像にせず `chart`）・`kind=illust`（挿絵）を書く。
  本文域の 4 割以上を占めるのに種類が無いと、`layoutcheck.py` が止める（make.py は `--draft`・`--skeleton` でも止まる）。
  核の図の枚（`<!-- core -->`）と構造の型の枚（flow・matrix・roadmap・org など）では、挿絵も大きく置けない。大きく置いてよいのは写真・3D・グラフだけ。
  構造・流れ・比べる図は 1 枚の絵にせず、slide-patterns の型で箱・線・表を別々の要素として組む（編集画面で 1 つずつ動かせる）。試しの原稿は `examples/onepic.slides.md`（3 枚が止まる）。
  種類の無い大きな図（fig、本文域の 15% 以上）は、make.py の 2s が箱・線・文字に分ける（`explode.mjs`。分けた部品は `grp` に元の図の id を持つ）。分けても大きな線画（波形など）が残ると止まる。軸のあるグラフは `chart` で置き直す（値で形の決まる模式の図なら `kind=plot`）。画像のグラフ（image・embed に `kind=plot`）は注意が出て、plan.rules が 2026-12-21 以降の資料では止まる。結ぶ線（link）の端になっている図は分けない。
  核の図の 3D には、変化を描いた拡大図を添える。corefig の塊 `zoom` で書くか、手で置く部品に `| zoom=1` を書く。無いと layoutcheck が注意を出し、新しい資料では止まる（[figure-craft.md](../../references/figure-craft.md) §1）。
  kit/corefig の PNG も、核の図の枚に 1 枚で置くと止まる。代わりに `<!-- corefig: 図.corefig.json | hero -->` と書くと、同じ JSON から 3D の絵（`kind=3d`）・段のプロット（`kind=plot`）以外を箱・線・文字で組む（`corefig2deck.py`。書き方は [../corefig/README.md](../corefig/README.md) §6）。

## 絵で語る：挿絵・流れ・並べて比べる・結ぶ線

```markdown
## 脈が心臓から指先に届く時間 PAT（Pulse Arrival Time）は、血圧が高いほど短くなる
<!-- image#body: illust/body.png | 胸の電極と指先のセンサー | 64,160,380,500 -->
<!-- fig#pat: pat {"pat":220} | 500,180,716,440 | kind=plot -->
<!-- link: body.e2 -> pat.ecg -->                 ← 電極から心電図へ線を引く（点は挿絵の anchors）
<!-- link: body.clip -> pat.ppg | color=ok -->

## 車内のカメラ映像から、4 段で血圧を推定する
<!-- flow: step -->
- カメラで顔を撮る | illust/cabin.png              ← scene3d の挿絵
- 肌の色の変化から脈をとる | illust/face.jpg       ← bio-micro の挿絵
- 脈の波形から時間差と形を読む | fig:rppg {"beats":2}
- 学習したモデルが血圧を出す | fig:cnn {"labels":"none"}  ← 概要なので模式図（内部構造なら nn-arch の挿絵）

<!-- cards -->                                     ← 矢印なしで並べて比べる
- 見出し | 挿絵 | 一言
```

- 結ぶ線（`link`）は要素の点どうしをつなぐ。編集画面で絵・図・箱を動かすと、線もついてくる。
  - 点：挿絵や図の anchors の名前、箱の辺（`c`・`t`・`b`・`l`・`r`・`tl`・`tr`・`bl`・`br`）、比の数（`名前.1,0.4`）。点を書かない（`a -> b`）と、相手の方を向いた縁（四角は辺、楕円は円周）に付く
  - 図（fig）の辺は、図が描かれる範囲（縦横比を保った範囲）の辺。模式図は中に余白があるので、図の中の物に届かせたいときは図の点（`cnn.in`・`cnn.out` など）を使う
  - 書き足せる値：`route=elbow`（かぎ形。上か下の辺から出る線は縦から折る）・`color=ok`・`arrow=end`（`end` 矢印・`both` 両矢印・`none` 線だけ・`dot` 両端の点＝既定・`odot` 先だけ点）・`gap=8`（両端を箱から離す px）・`bend=40`（かぎ形の折れる所を、始まりの点から 40px 先に。書かないと真ん中）・`dash=1`・`step=1`
  - 編集画面では 2 つ選んで Ctrl+Shift+K（右クリックの「線で結ぶ（矢印）」）で結ぶ。右のパネルで矢印の向きとかぎ形を変える。箱を消すと、その箱の結ぶ線も消える
  - 込んだ図の型（`diagrams.py`）の線と、図を部品に分けたとき（`explode.js`）両端が箱に付いている線は、結ぶ線になる
- 挿絵は `kit/illust.md` の型で作る。出典（`<名前>.credits.txt`）は下の帯に自動で出る。

## 図をスライドに入れる 4 つの道

| 道 | 向く図 | 書き方 |
|---|---|---|
| `chart` | **軸のあるグラフ**（折れ線・散布・縦棒・横棒・ヒストグラム・区切りの帯）。値・色・軸を後から直したいもの | `<!-- chart: 名前.chart.json -->`。[CHART.md](CHART.md) の「編集できるグラフ」 |
| `fig` | 段階で出したい図、値を編集画面で直したい図 | `figs.js` に `VK.figs.名前={label,w,h,params,labels,render(p){return '<svg…'}}`。`class="step"` の部分は → で 1 段ずつ出る |
| `embed` | 回せる 3D・動く図（anatomy・nn-arch・scene3d など） | 各スキルで作ったページを `figs/名前/index.html` に置く。編集中は枠ごと動き、「3D を操作する」で中を回せる |
| `image` | 写真、論文用の静止画、材料の図をそのまま使うとき | 撮影した PNG（`verify.js` の撮影、`kit/still.js`） |

構造・流れ・比べる図は、4 つの道に入れず、slide-patterns の型で箱・線・表を別々の要素として組む（1 枚の画像にしない）。資料（handbook）と両方を作るときは、3D・写真を使い回す（外部のページは同じ HTML を embed に）。グラフは資料の操作版と同じ JSON を chart で読む。

## リッチな既定（[rich-defaults.md](../../references/rich-defaults.md)）

- **ページ間の動き**：front matter の `transition`（既定 `fade`。`none` で止める）。進むと右から、戻ると左から 0.4 秒で入る。動きを減らす設定・印刷・編集中は動かない。
- **表紙の次に 3D の `scene`**：題材の対象（人・機器・場所）を `embed` で回せる 3D にし、静止画を 3 つ目に。物の無い題材は rich-defaults.md §3 の 2 案から。
- **図の枚は段階表示**（`{step}`・`flow: step`）、データの図は dataplots の操作版の JSON を `chart`（編集できるグラフ）。
- `check.mjs` は、3D・embed と静止画・段階表示・ページ間の動きの数を「豊かさ」として出し、足りなければ注意を出す。減らす理由があるときは front matter に `plain: 理由` と書くと注意を止める。

### 作例の 3D（`examples/figs/cabin`）

`sample.slides.md` が embed する運転席の 3D。ページは scene3d の `cabin_dms.json` から作ってある。人体のデータ（`data/body.glb.txt`、anatomy-bio の写し 8.9 MB）はリポジトリに入れていないので、使う前に作り直す：

```bash
python3 visual-orchestrator/kit/scene3d/build_page.py --def visual-orchestrator/kit/scene3d/examples/cabin_dms.json --out visual-orchestrator/kit/slides/examples/figs/cabin
cp visual-orchestrator/kit/slides/examples/figs/cabin/test.html visual-orchestrator/kit/slides/examples/figs/cabin/index.html   # embed は単体で開ける test.html を使う
```
