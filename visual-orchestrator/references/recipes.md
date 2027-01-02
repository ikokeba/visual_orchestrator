# 用途ごとの工程（レシピ R1〜R10）

**このファイルを読むとき**：用途が決まったあと、その工程と確認の位置を確かめるとき（§2）。LP・サムネイル・動画・資料・スライド・インタラクティブ・特許図版・生体・AI モデル・機器配置・ストア画像・開発記録・README・チュートリアル。

**関連**：[common-rules.md](common-rules.md)（共通の決まり）／[entry-and-realdata.md](entry-and-realdata.md)（入口の図と実データ）／[policy-paper-intro.md](policy-paper-intro.md)・[policy-experiment-report.md](policy-experiment-report.md)（論文紹介・実験結果解説）／[capture-and-kit.md](capture-and-kit.md)（録画と kit）／[INDEX.md](INDEX.md)

## 2. 用途ごとの工程（レシピ）

各工程の終わりの【確認】では、作った物を見せてユーザーの了承を取ってから次へ進む。ユーザーが「任せる」と言ったら【確認】を省き、最後にまとめて報告する。ただし、聞き取り（brief.yaml）と骨格の了承（brief.yaml の `plan.approved`）の関所は省かない（[../SKILL.md](../SKILL.md) の「関所」）。文章を含む【確認】の前には、§3.5 の推敲を済ませておく。

### R1. ランディングページ
1. landing-page-design：聞き取り（主行動・ターゲット・不安・流入元・証拠・言語と調子・端末）→ 構成・ヒーローのコピー・ベネフィット・手順・FAQ・SEO・レイアウト案。→ コピー全体を yomiyasu で推敲（見出しの短さと語の強さは landing-page-design の規則を保つ）。【確認：コピーと構成】
2. motionsites-web-builder：近い例を2〜3読み、実素材でビルド仕様書を書く（シグネチャーを1つ決める）。【確認：仕様の要点と図解の配置図】→ 実装 → 撮影・採点・修正を平均8以上か3回まで → Artifact で公開。宣伝ブロックは入れない。
3. （任意）design-to-motion：ヒーローを告知動画に（R3）。
- 端末の矛盾を必ず確かめる（例：流入はスマホ、製品は PC 専用）。CTA の扱いを選択肢で聞く。
- 規則がぶつかったら：ユーザーの明示 > いま動いているスキル > 先に動いたスキル。例外にした点は仕様書と報告に書く。

### R2. 静止サムネイル（OGP・YouTube・X・itch・ブログ）
1. 用途と寸法を決める（§5）。主張は1つ、文字は7〜12字の太い見出し＋小さな補足まで。補足の文は yomiyasu で推敲する（見出しは短さを優先）。
2. 見た目の担当を選ぶ：写真・映像が主役なら motionsites-web-builder の作法、仕組みを見せるなら diagram-design、モノを見せるなら anatomy。
3. 寸法ちょうどの HTML を作り、Playwright で deviceScaleFactor 2 で撮影 → PNG（文字が多い）か JPG（写真が多い、品質85）。縮小版（実際の表示サイズ、例：OGP は 600×315）も撮って、小さくても読めるか確かめる。【確認：2〜3案の縮小版を並べて選んでもらう】
4. 文字が安全域に収まっているか（端から 5% 以上内側、YouTube は右下の再生時間の欄を避ける）を確かめる。

### R3. 動くサムネイル・動画
画面のデザインを動かす動画の工程。実験の結果やしくみを、順を追って説明する動画は [explain-video.md](explain-video.md) に従う。

1. 動かす元を用意する：既存のページ・R2 の静止版・実画面。
2. design-to-motion：作業計画（空の状態・登場の順・各要素の物語・周期）を数行で示す。画面に出る文と告知文は yomiyasu で推敲する。【確認】
3. 録画は §4 の決定論的な方法で。つなぎ目と空の間が始まりと一致することを PSNR で確かめる（inf が合格）。
4. 書き出し：X 用 MP4（1920×1200 か 1920×1080、60fps、CRF 15）、サイト用 GIF（幅960）、800×500 GIF。縦長が要るなら 1080×1920 も。向きは最初に聞く（既定は横）。

### R4. システム・モノの解説資料
1. 聞き取りは [../steps/1-hearing.md](../steps/1-hearing.md)（1 問ずつ。資料ならではの問いは handbook の interview.md）。図の一覧と下書き（図ごとに担当スキルと種類、使う部品か「無い」）は [../steps/2-plan.md](../steps/2-plan.md) で見せて了承をもらう。可視化系のスキルに何を入れるかと、配置の数値を出すかは、一覧で必ず確かめる。図が決まるまで作らない。下書きの本文を yomiyasu で推敲。【確認：下書き】
2. 構造図は diagram-design、体感させたい最重要の概念は anatomy（枚数は handbook の決まりどおり3パターンで質問）。人体・組織・AI モデルの図は anatomy-bio・bio-micro・nn-arch を、**依頼の対象だけを入れる成果物用のオプション**で作る（§3「見本を混ぜない」）。
2b. **リッチな既定の組**（[rich-defaults.md](rich-defaults.md) §2）を図の一覧に推奨として書き込む（別には問わない）：冒頭の核の図（全体像の 1 枚。§0）、各節に動く図を 1 つ以上（diagram-design は animation の約束でなぞる）、データの節は操作できるグラフ（mathplot・dataplots の `interactive=True`）、それぞれの静止の代替（印刷・PDF 用）。
3. ページ冒頭に数値を並べない（handbook の front matter の meta は使わない）。
3b. **入口の図と実データの図**（§3.7）を図の一覧に必ず入れる。冒頭は核の図。入口の図（対象の絵）は核の図の後の前提の節に、実データの図は結果の統計より前に置く。
4. 本番の原稿（source.md・図の題と説明文・画像の枠の説明）を yomiyasu で推敲してから組み立てる。組み立て・検証・公開・図ごとのフィードバック保存は handbook に従う。

### R4b. 発表用のスライド
1. 「スライド」「発表」「プレゼン」と言われたら、同じ 6 つの手順（[../steps/1-hearing.md](../steps/1-hearing.md) から）で作る（別のスキルにしない。聞き取りの「形」でスライドか両方を選ぶ）。資料と同じ下書きと図から作れる。
2. 部品は `kit/slides`（`README.md`）。組み立ては **`kit/slides/make.py` の 1 本**（md2deck → patterns → build → トーン → check → PPTX。PowerPoint で直せる `.pptx` も一緒に出るので、HTML と両方を渡す。build が保存の層 `kit/dbsave` を入れる）。データ・根拠を載せるスライドは slide-patterns の型（図＋読み取り（中身で 8 つの書き方を自動で使い分ける）・数値と条件・結果の表・同じ目盛りの 2 図・図の一部の拡大・分かっていること）で組み、出典の帯（出典 ／ n ／ 条件）を付ける。表紙の次に核の図（`<!-- core -->`）、結果の統計の前に個別の例（型 `case`、出典の帯に選び方）を置く（§3.7）。開くと発表、E で PowerPoint 型の編集（自由配置・吸着ガイド・取り消し・レイアウト・段階表示・ノート）、HTML・JSON に保存できる。Ctrl+S は上書き保存（公開したページは同じ URL の新しい版、手元のファイルは同じファイル）。「公開に保存」（db）は前の方式で、上書き保存が使えないページだけに出る。
2b. **リッチな既定の組**（[rich-defaults.md](rich-defaults.md) §2）：表紙の次に核の図（`<!-- core -->`）、対象や仕組みの枚に回せる 3D（3D で分かりやすくなるとき。[../parts/AVOID.md](../parts/AVOID.md) 1）か動く図を `embed`、図のページは段階表示（`{step}`・`class="step"`）、ページの切り替えの動き（`deck.js` の既定。外すなら front matter に `transition: none`）。データの枚のグラフは `chart`（編集できるグラフ。dataplots の操作版の JSON をそのまま読む）で置く。画像にしない。`embed` の `poster` は build が自動で撮るので、PDF にも絵が残る。
3. Claude の Slides の型（Artifact の型）を使うのは、ユーザーがそれを名指ししたとき、または PowerPoint のファイルで渡したいと言われたとき。このスキル群の図（3D・段階表示）を載せるなら `kit/slides` を使う。
4. スライドの原稿も yomiyasu で推敲してから組み立てる。
5. 処理の流れ・構造図・親子関係の図は、1 枚の SVG の図にまとめず、箱・線（矢印）・挿絵を別々の要素として置く。編集画面で 1 つずつ動かして直せるようにするため。slide-patterns の型（`flow`・`layers`・`swimlane` など）を使う。`image`・`embed` は 3D・写真だけに使う。軸のあるグラフは `chart`。処理の流れの各段には、文字の箱だけでなく挿絵（`kit/glyphs.js` の模式図、`kit/biosig.js` の波形、`kit/illust.md` の挿絵）を付ける。
6. グラフは数値から `chart` で描く（kit/dataplots で描くなら、同じ名前の操作版の JSON を `<!-- chart: 名前.json -->`）。論文の図など材料の図をそのまま使うときだけ `image` に `| kind=plot | keep=理由` で載せ、上に結論の 1 文、下に読み方（軸・色・線の意味）を 1〜2 行添える。
7. 検査は `check.mjs` に加えて、図の中の文字どうしの重なりと、舞台の外へのはみ出し（SVG の text の外接矩形）を確かめ、撮影を目で見る。

### R5. インタラクティブな解説ページ
- 1つの概念を触って分からせたい → anatomy 単体で1ページ（操作できる模型＋読み値）。
- 複数の概念をつなげて読ませたい → R4 の資料に anatomy の模型を iframe で埋め込む。
- 数値を動かして比べたい → handbook の figkit の小図か、スライダー付きの単体ページ。値は必ずページ内で計算する。
- 式とグラフで仕組みを見せる（物理・生理のモデルなど）→ 模式図＋回路図＋式＋スライダー＋グラフの 1 ページ。§3.6 に従う。作例は `examples/windkessel/`（ウィンドケッセルの 2・3・4 要素モデル）。
- 見出し・説明・操作のヒント・読み値の説明文は yomiyasu で推敲する。

### R6. 特許・技術発表の図版（提案）
- diagram-design（ブロック図・フロー・状態遷移）＋ anatomy（装置の見取り図）。白黒でも読めるか、線の太さと文字の大きさを印刷寸法で確かめる。出力は SVG・PNG（300dpi 相当）・A4 PDF（anatomy の印刷機能）。社外秘の内容は Artifact に公開せずファイルで渡す。図の説明文は yomiyasu で推敲する（請求項の文言は変えない）。

### R6b. 生体センシングの図・ページ・動画
1. 大きさの段で担当を決める：全身・場所・センサーの配置は anatomy-bio、組織の中の光は bio-micro。資料やスライドの入口の図（§3.7）に使うときは、全体・部位・中身の 3 カットを挿絵（`kit/illust.md`）で撮る。両方なら anatomy-bio の拡大の窓から bio-micro へつなぐ（心拍数と SpO2 を引き継ぐ）。
2. 値は各スキルの代表値で始め、評価結果やデータに合わせて設定ファイルで変える。誇張した大きさ・速さは説明文に書く。
3. 出力：回せるページ（Artifact）、論文（IEEE 両段）・特許（JPO の図面、符号つき）の SVG・PDF・PNG、ページを1コマずつ撮った MP4。BodyParts3D の出典の文を必ず入れる。
4. 見出し・説明・注記・ツアーの文は yomiyasu で推敲する。【確認：ページと静止画】

### R6c. AI モデルの構造図
1. nn-arch の定義（JSON）を書く。近い雛形（simple_cnn・resnet_block・unet・transformer・transformer_ed・diffusion_unet・dit・ppg_bp・rppg_stmap）から始め、層の形はユーザーの資料に合わせる。入力と出力の中身（画像・波形・2 次元配列・語の列）を `data` で添え、層が多いモデルはまとまりを畳んだ形から見せる。
2. 出力：回せるページ（画面用・図版用・映像用。順伝播の光が層を順に進む）、論文（paper）・特許（patent、符号の説明つき）・図版（plate）の SVG・PDF・PNG、MP4。
3. 引数の数はページ内で計算した値を出す。資料の値と違えば資料を優先し、差を報告に書く。
4. 層の名前・説明・ツアーの文は yomiyasu で推敲する。【確認：ページと静止画】

### R6d. 機器・カメラの配置の図（データ収集計画など）
人体の血管やモデルが主役ではなく、**機器・カメラ・人の位置関係、距離、角度**を見せる図。`kit/scene3d` で作る（書き方は `kit/scene3d/README.md`）。
1. 聞く：置く部品（小道具の一覧 `build_page.py --catalog` を見せて選ぶ）、人を置くか（置くなら姿勢。人は必ず anatomy-bio の人体で描く。scene3d でも `kind:"person"` で置ける）、**血管を見せるか**（既定は肌だけ。生体センシングを一緒に説明するときだけ見せる）、**色を付けて強調する物・点**（周りの物は灰色のまま。強調は `emph`）、**SimReady で置き換える物**（置く前に必ず `python3 kit/simready/simready.py plan 配置.json` で、置く物ごとの候補を探して一覧で見せる。許可が CC BY 4.0・Apache-2.0・BSD-3-Clause なら私が自動で落として使う（索引の 4,003 件のうち 4,002 件）。候補が無い物だけ組み込みの小道具。`kit/simready/README.md` の「聞き取りで確かめること」）、カメラの台数と狙う対象、**距離や角度の数値を出すか**（出さない＝位置関係だけ／図に寸法を書く／さらに 3 面図と一覧表。`measure` の none・dims・full）。数値を出すときだけ、書く寸法（距離・上下の角度・正面からの角度・高さ）、位置の数値の出どころ（設計値・実測・仮の値）、原点と軸の向きを聞く。
2. 定義（JSON）を書き、`python3 kit/scene3d/build_page.py --def 配置.json --out site` でページを作る。見た目は `"quality":"hq"`（影・環境光・色調）を既定にする（rich-defaults.md）。人がいれば、体のデータ `site/data/body.glb.txt` も出るので、公開のときに一緒に載せる。3D の図は立体・上面・側面・正面に切り替えられる。`measure` が dims なら図に寸法と右の欄の値、full ならさらに下に 3 面図と一覧表が付く。**数値の表示は既定で出ない。頼まれたときだけ付ける。**
3. 資料に静止画で貼るなら `node kit/scene3d/export.mjs site/test.html out`（3 面図の SVG・PNG と各視点の PNG）。
4. 脈の到着の動きまで見せるなら anatomy-bio の pulse を使い、カメラや小道具は `--scene` で足す（同じ書き方。数値は `--measure dims|full`、配置だけのページは `--mode layout`、血管は `--vessels on|off`、組み込みのカメラは `cams:["dms"]` で選ぶ）。モデルの前後の機器は、nn-arch の定義の `props` に書く。
5. 資料にするなら motion-visual-handbook の `collection`（データ収集計画）の型を使う。【確認：配置の図と一覧表の数値】
- 仮の値は、図と本文に「仮の値」と書く。数値を作らない。置くのは依頼の配置に要る部品だけ。
- **外から取り込んだ素材の許可**：人体の模型（BodyParts3D、CC BY 4.0）と SimReady のモデルは、出典の文がページの下に自動で出る。消さない。静止画を資料に貼るときは `export.mjs` の `-credits.txt` の文を載せる。許可が CC BY 4.0・Apache-2.0・BSD-3-Clause 以外の素材は、公開するページ・資料・zip に入れない（手元で見るだけ）。社外に出す資料では、知財の担当への確認を勧める。

### R6e. オフィス・教室・空調・カメラの配置・卓上ロボットの図
先に [indoor-robot.md](indoor-robot.md) を読む（図の選び方、用語と式、公開データ、間違えやすい所）。
1. 聞く：見せたい関係（配置・空間の分布・時間の変化・予測と評価・人との関係）、データの種類（実測・計算・無し）、強調する機器や点。
2. 部屋の定義（JSON）を 1 つ書く。`kit/scene3d/examples/` の `office_floor`・`meeting_room`・`desk_workspace`・`hvac_system`・`desk_robot_arm`・`desk_robot_talk`・`classroom`・`facing_desk`・`webcam_desk`・`ceiling_cameras` から近い物を写して直す。
3. 同じ JSON から、3D のページ（`build_page.py`）と平面図（`indoor.fig_plan`）を作る。値があれば `field=` で重ねる。カメラの写る範囲と死角は `cam_coverage` を 1 つ置くと、両方に出る。
4. 根拠の図を `kit/dataplots/` の `indoor.py`・`robot.py`・`camera.py` で描く。注意を 0 にし、実測・計算・合成の区別を題か帯に書く。【確認：配置と、指標の定義・単位】

### R7. アプリ・ゲームのストア画像（提案）
- 実画面のスクショ ＋ 上部に1行の見出し。寸法はストアの規定（§5）。5枚組なら1枚ごとに主張を1つ、並べて物語になる順に。

### R8. 開発記録・リリース告知（提案）
- 話の順番と、印つきの画面の図は [screen-figures.md](screen-figures.md)。
- devlog 用の見出し画像（R2）＋ 変更点の図（diagram-design の timeline や architecture-delta）＋ 短い動画（R3）＋ X 投稿文（日本語と英語を別に、文字数を数えて上限内）。日本語の投稿文と devlog の本文は yomiyasu で推敲してから文字数を数える。

### R9. README のヒーロー GIF（提案）
- 実画面を R3 の方法で短く（6〜10秒）録る。幅800、8〜12fps、5MB 以内を目安。重ければ MP4 を併記。

### R10. チュートリアル・操作ガイド（提案）
- motion-visual-handbook の tutorial／runbook 型 ＋ 操作の要所だけ design-to-motion で短いアニメ。手順の文は yomiyasu で推敲する。
