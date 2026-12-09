# 外部スキルとの連携（§11）

**このファイルを読むとき**：diagram-design・anatomy・anatomy-bio・bio-micro・nn-arch・scene3d の図を資料に入れるとき。anatomy の枚数を聞くとき（§11.2）、可視化系スキルの中身の範囲（§11.5）。

**関連**：[visuals.md](visuals.md)／[interview.md](interview.md)（3-4）／[verify-publish.md](verify-publish.md)／[../../anatomy/SKILL.md](../../anatomy/SKILL.md)／[../../anatomy-bio/SKILL.md](../../anatomy-bio/SKILL.md)／[../../bio-micro/SKILL.md](../../bio-micro/SKILL.md)／[../../nn-arch/SKILL.md](../../nn-arch/SKILL.md)／[../../diagram-design/SKILL.md](../../diagram-design/SKILL.md)／[../../visual-orchestrator/kit/scene3d/README.md](../../visual-orchestrator/kit/scene3d/README.md)

## 11. 外部スキルとの連携（diagram-design・anatomy）

3つのスキルは独立したまま使う。このスキルは**指揮役**で、図の制作だけを任せ、図番号・主張タイトル・キャプション・本文との配置はこのスキルが持つ。どちらのスキルも無い環境や Node が使えない環境では figkit だけで作り、そのことを報告に書く。

### 11.1 どの図をどこに任せるか

| 伝えたいこと | 担当 | 目安 |
|---|---|---|
| 形の変化・数値の推移・行列・処理の様子（計算値で描く小図） | figkit（このスキル） | 制限なし |
| 関係・順序・規則・担当・循環・位置づけ（45種類。アーキテクチャ・シーケンス・状態遷移・判断のフロー・**ループ**・時系列・ガント・内訳の積み上げ・四象限・フィッシュボーン など。一覧は `references/visuals.md`） | diagram-design | 章に1〜2枚。1枚5〜15分 |
| 空間・時間・因果を**触って体感させたい**最重要の概念（視線と遮蔽、遅れ、動くと何が起きるか） | anatomy | §11.2 で枚数を質問してから |
| 人体・センサーの装着位置・車室の乗員（PAT・PTT など） | anatomy-bio | 場所と姿勢を聞いてから（§11.5） |
| 組織と光（PPG・SpO2・rPPG の光の通り道） | bio-micro | 題材を聞いてから（§11.5） |
| 機器・カメラ・センサーの配置（位置関係・距離・角度）。人体やモデルの無い 3D の図 | scene3d（visual-orchestrator の `kit/scene3d`） | 置く部品と、書く寸法を聞いてから（§11.5） |
| AI モデルの構造と入出力 | nn-arch | モデルの定義の元になる資料を確かめてから（§11.5） |

- 迷ったら「構造（何がどうつながり、どの順か）なら diagram-design、現象（どこで・どう見え・動くと何が起きるか）なら anatomy」。
- 循環（判断のサイクル・悪循環・繰り返して育つ仕組み）は diagram-design の **loop** で描く。`chain` で横に並べて最後を最初へ戻す描き方はしない。
- 数値の推移や比較は figkit の `lineChart`・`heat` か diagram-design のグラフで足りる。anatomy にしない。
- 1つの概念を「規則は diagram-design、それが生む現象は anatomy」の組で見せると効く。読む順は図→模型。
- 見た目は**各スキルのものを残す**（diagram-design の書体と強調色、anatomy の模型の風合い）。このスキルの配色に合わせて描き直さない。

### 11.2 anatomy の枚数は毎回質問する

図の設計（ワークフロー 3）で anatomy に向く候補を洗い出したら、作り始める前に AskUserQuestion で次の3パターンを示して選んでもらう。各選択肢には**どの概念を模型にするか**、所要時間、トークン数、費用感を必ず書く。推奨を先頭に置き「(推奨)」と付ける。

| パターン | 内容 | 所要時間 | トークン数の目安 | 費用感 |
|---|---|---|---|---|
| 少なめ | 最重要の1枚（2D の Figure） | 30〜60分 | 入力 200〜400万（大半はキャッシュ読み取り）・出力 3〜6万 | 少 |
| 中くらい | 2〜3枚（うち1枚は Hero 規模も可） | 1.5〜3時間 | 入力 600〜1,200万・出力 10〜20万 | 中（少なめの約3倍） |
| 多め | 章ごとに1枚、4〜6枚（3D の回転台を1枚含めてもよい） | 4〜7時間 | 入力 1,500〜3,000万・出力 25〜45万 | 大（少なめの約8倍） |

- 時間とトークン数は、ECHELON の砂盤シリーズ（2D の Figure 4枚と 3D 1枚。1枚あたり30分〜2時間）の実績からの概算。依頼の規模（1枚に入れる部品・動き）で上下するので、候補ごとに見積もりを直して示す。
- 費用は、トークン数の内訳（キャッシュ読み取り・キャッシュ書き込み・通常入力・出力）にその時点のモデル単価を掛けて、円とドルで示す。**単価は記憶で答えず claude-api スキルで確認する**。確認できないときは「少なめの何倍」という相対で示し、そう断る。
- 「作らない（figkit と diagram-design だけ）」も選べることを、質問文か選択肢で伝える。
- 3D（回転台）はベータ機能で、全角度の監査に15〜20分かかる。含めるときはその旨を選択肢に書く。

### 11.3 埋め込みの手順

1. **作る**：各スキルの手順どおりに作る（diagram-design は `--dark` 相当のダーク版も作るとテーマで出し分けられる。anatomy は `--light` 相当の既定とダークを持つ1ページ）。
2. **取り出す**：
   ```bash
   node scripts/embed.mjs dd 図.html --id flow-a [--dark 図-dark.html] > ext-flow-a.html
   node scripts/embed.mjs anatomy 模型.html --id mortar --out figs > ext-mortar.html
   ```
   - dd：最初の `<svg>` を取り出し、id と参照に接頭辞を付ける（同じページに何枚あっても衝突しない）。
   - anatomy：模型のページを `figs/<id>.html` に書き出し、**iframe で隔離**する（kit のスクリプトはページに1つしか置けない前提なので、直接は埋め込まない）。余白を詰める CSS、キャプションを隠す CSS、テーマを受け取るスクリプト、高さを知らせるスクリプトが足される。
3. **貼る**：出力したファイルを `build.mjs --ext` に渡す（メインスクリプトより前に入る。diagram-design の図があれば書体の読み込みも足される）。手で貼るときは `<body>` の先頭に置く。後ろに貼ると、図を差し込む時点でまだ読み込まれておらず「見つかりません」になる。図は `figs.js` で登録する。
   ```js
   F["sec-2"]=[{t:"主張のタイトル",cap:"読み方",ext:"mortar",html:()=>extFig("mortar")}];
   ```
   `ext:` を付けた図には、figkit の自動モーション（矢印の粒・なぞり点・順次点灯）と書体の上書きが掛からない。
4. **公開する**：anatomy の iframe のページは Artifact の `files` に `figs/<id>.html` として含める。ダーク版の無い diagram-design の図は、自前の紙の色の台に載せて見せる。

### 11.4 検査

- 埋め込む前：diagram-design は `python3 scripts/self_check.py 図.html`（diagram-design のスキル内）、anatomy は `node scripts/lines.mjs 模型.html`（anatomy のスキル内）を 0 件にする。
- 埋め込んだ後：[verify-publish.md](verify-publish.md) §8 の verify.js に加え、外部の図ごとに「見えているか（iframe の高さが合っているか）」「ダークモードで切り替わるか」「狭幅（390px）で横スクロールしないか」を撮影して確かめる。
- 動きの約束：anatomy の模型は画面内でだけ動く（kit の既定）。`prefers-reduced-motion` では全部止まる。

### 11.5 可視化系のスキル（nn-arch・anatomy-bio・bio-micro）の中身の範囲

これらのスキルは、試すときや見せるときのための**見本**（nn-arch の U-Net・Transformer などの雛形、anatomy-bio の 9 つの場所、bio-micro の 3 つの題材）を持っている。**成果物には依頼の対象だけを入れる。見本を混ぜない。**

- 何を入れるかは、聞き取り（`references/interview.md` の 3-4）で決める。
- 作るときは、成果物用のオプションでページを作る。見本帳のオプション（`--samples`）は使わない。
  - nn-arch：`python3 scripts/build_page.py --def モデル.json --out 出力先`（渡した定義だけが入り、雛形の選択と「定義を貼る」の欄は出ない）
  - anatomy-bio：`python3 build_page.py --places seat --title 題`（入れる場所だけ。1 つなら場所の選択を出さない）
  - bio-micro：`python3 build_page.py --modes face --title 題`（入れる題材だけ。1 つなら切り替えを出さない）
  - scene3d（機器・カメラの配置）：`python3 <visual-orchestrator>/kit/scene3d/build_page.py --def 配置.json --out 出力先`。定義の書き方は `kit/scene3d/README.md`。距離・角度・高さの数値は、聞き取りで頼まれたときだけ出す（定義の `measure`：none＝出さない（既定）／dims＝図に寸法／full＝さらに 3 面図と一覧表）。資料の本文に静止画で貼るなら `node kit/scene3d/export.mjs site/test.html out` で 3 面図の SVG・PNG を書き出す
  - anatomy-bio にカメラや小道具を足す：`--scene 追加.json`（`{"place":"lab","props":[…]}`。書き方は scene3d と同じ）。数値は `--measure dims|full` を付けたときだけ出る（既定は出さない）。配置だけのページにするなら `--mode layout`（血管は既定で隠れる。見せるときは `--vessels on`。組み込みのカメラを選ぶなら `"cams":["dms"]`）
  - scene3d に人を置く：`{"kind":"person","pose":"seat","pos":[…]}`。anatomy-bio の人体が入り、体のデータ `data/body.glb.txt` が出力先に出る（公開のときに一緒に載せる）。血管は `"vessels":true` のときだけ
  - nn-arch に小道具を足す：定義に `"props":[{"kind":"camera","at":"層の id","side":"left","label_ja":"…"}]`
- 埋め込みは §11.3 の anatomy と同じ（`embed.mjs anatomy`、iframe で隔離）。layout が wide なら全幅に置く。中のページは親から画面の高さを受け取り（external.js が送る）、操作部品が画面に収まる高さにする（fit.js）。
- **ヒーローに 3D だけを出す**：scene3d のページは URL の末尾に `#stage` を付けると、見出し・操作の帯・横の表を隠して 3D だけを枠いっぱいに出す（ドラッグで回せる）。front matter の `hero: {"kind":"ext","id":"…","poster":"…","light":true}` の ext の iframe に `src="figs/…/index.html#stage"` と書く。
- **データの図は操作版を主に**：visual-orchestrator の `kit/dataplots` の `save()` が書く `名前.html`（操作版）を `embed.mjs anatomy` か `<template id="ext-…">` の iframe で置く。
- **iframe の図には静止の代替を必ず付ける**：figs.js の図に `poster:"名前.png"`（dataplots なら同じ名前の PNG、3D なら kit/still.js・kit/slides/poster.mjs の撮影）。印刷では iframe の代わりにこれが出る。無いと verify.js が「豊かさ」の注意を出す。
- 埋め込む前に、ページの中の選択肢（モデル・場所・題材）を開いて、依頼に無いものが残っていないかを確かめる。
