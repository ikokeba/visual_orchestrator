# 変更履歴

## 2027.01.02-3（オフィス・教室・空調・カメラの配置・卓上ロボットの部品と図）

利用者 ka の依頼（「小手先ではなく、全体として整合が取れるよう網羅的・体系的に整理してから」）。新しいスキルは作らず、今ある仕組みを広げた。入口は `references/indoor-robot.md`（新規）。
- 3D の部品 72 種を部品パック `kit/props3d/packs/` に分けた（場面が使うときだけページに入る）。名前・外形・平面図の記号は台帳 `registry.json`、色の段は `scales.json` の 1 か所。カメラ 11 種（取り付け場所と写り方で分けた）・教室 12 種・対面の席 3 種を含む。見本の場面 11。
- `kit/dataplots` に `indoor.py`（11 種）・`robot.py`（9 種）・`camera.py`（4 種）と計算 `calc_*.py`。カメラの写る範囲・死角・画素密度は、3D と平面図で同じ計算を使う。平面図と分布の地図は、3D と同じ定義から描く。名前は色の面や機器の記号に重ねず、離れたときは細い線でつなぐ。操作版に色の面 `heat`（`mathplot.js`）。
- `kit/glyphs.js` に空調 6 種・ロボット 2 種。`slides/chart_spec.py` は散布図も編集できるグラフに直す。
- scene3d：カメラを `at`（ほかの部品の点）で置くとページが止まっていたのを直した。`view.zoom`・`credits_ja`、色の目盛り。
- 検査（リポジトリ）：`tools/domain_check.py`（公開の検算の値と突き合わせ）・`tools/packs_check.mjs`（全部品の組み立てと外形、3D と Python の順運動学）を CI に足した（合わせて数秒）。

## 2027.01.02-2（brain-bio の部位の数を 142 にそろえる）

- 説明と索引が 141、本文とライセンスの表が 142 だった。`brain-bio/assets/brain.glb` と `regions.json` を数えると 142 部位（左右の対 141 と、中央に 1 つの視交叉。メッシュは 283 個）。

## 2027.01.02-1（文字と下地の比の誤判定を直す）

- `kit/slides/figlint.py`：図を部品に分けると塗った箱と文字が別の要素になり、箱に重ねた白い文字を背景の白と比べて「比 1.0」と誤って止めていた。下に重なる箱の塗りを下地にする（濃い箱に濃い文字の見落としも止まる）。`tools/figlint_check.py` と CI で確かめる。
- 資料の検査（motion-visual-handbook の `scripts/verify.js`）にも同じ誤りがあったので、同じ考え方で直した（`tools/textground_check.mjs`）。画像に載せた文字の下地は、どちらも見ない（目で確かめて `lintOk`・`verifyOk`）。

## 2027.01.02（実装と文書の食い違いを直す）

利用者 ka の依頼（「最新の実装状況とドキュメント類が整合取れてるか確認して」「6件とも直して」）。
- `references/capture-and-kit.md`・`explain-video.md`：録画の式が毎秒 60 コマ、MP4 のコマンドが毎秒 30 コマで、両方に従うと半分の速さになった。`FPS` を 1 つ決めて両方に使う書き方にした。
- `steps/4-build.md`：トーンを手で差し込むのは資料だけ。スライドは `make.py --tone` が入れるので、2 回入れると止まる。
- `kit/review_sheet.py`：`tools/` から移した。`tools/` は zip に入らず、手順 5 のコマンドが動かなかった。
- 説明を移した先（kit/slides の CHART.md・DETAILS.md、INDEX-files.md）への案内、「公開に保存」が前の方式であること、部品と図の種類の数を、実物に合わせた。

## 2027.01.01（結果やしくみを説明する動画の説明書）

- `references/explain-video.md`（新規）：1 本で答える問いは 1 つ、元の記録から描いて照らす、左右の比較は変える物を 1 つにする、全部の結果とばらつき、言えないこと、渡す前の検査。配色・型・音楽は持たず、見た目は visual-tones から選ぶ。描く道具は入れていない（撮影は `references/capture-and-kit.md` §4）。
- 聞き取りの形に `video` を足した（`kit/brief.mjs` と写し、`brief.template.yaml`、steps/1・2・4・5、R3、索引）。

## 2026.12.31（ブラウザの無い環境でも検査と PPTX、12 月後半の指摘を決まりに）

12 月の作業で受けた指摘を洗い出し、まだ入っていなかった物を足した。
- `kit/slides/nobrowser.mjs`・`open_page.mjs`・`palt.json`（新規）：Chromium が無いと、撮影の検査も PPTX も 1 件も出なかった。CSS の値の計算・文字の折り返し・絵の描画だけを補い、`check.mjs`・`to_pptx.mjs` が自動で切り替える。3D・動き・編集画面の見え方は見ない。`tools/nobrowser_check.mjs` と CI で確かめる。
- `kit/figcheck.mjs`（新規）：資料の SVG の図を 1 枚ずつ PNG にし、文字の重なり・図の外・小さすぎる字・線のかかった字を数える。
- `deck.css`：入りきらない行が縮んで重なり、はみ出しの検査が気づかないことがあったのを直した（行を縮めない）。古い資料を組み直すと、字が小さくなって収まることがある。
- `check.mjs`：同じフォルダで 2 つ同時に回すと、互いの一時ファイルを読んで違う資料を撮っていたのを直した。1〜2 字だけの最後の行も知らせる。
- `references/writing.md` §1b：値の種類（測定値・推定値・誤差・割合・ばらつき・差・見込み）を書く表と、式を添える決まり。`textlint` に「値の意味」、`terms.json` に造語 6 つ、`FIGURE_RULES.md` に E1b・E1c。
- `references/screen-figures.md`・`kit/annotate.py`（新規）：画面の写しに番号と枠の印を付けた図と、知らない人に説明する並べ方。
- 1 か所の指摘を同じ種類の全部に当てる（steps/5）、体の図は部位と順番（steps/3）、資料の図をスライドに貼らない・離れた所でも言い換える・教材の番号をそろえる（writing.md）。
- feedback-store に決まり 8 件（有効 18 件）。
- 読む量：INDEX.md 30.0 → 5.8 KB（全 md の一覧は INDEX-files.md へ）、kit/slides/README.md 33.7 → 14.1 KB（グラフは CHART.md、道具の細部は DETAILS.md へ）。文は 1 行も落としていない。
- 図のスキル 4 つ（anatomy-bio・brain-bio・bio-micro・nn-arch）の説明に、資料の一部なら visual-orchestrator から始めることを足した。
- 資料（motion-visual-handbook）も、Chromium が無いときは `make.mjs` が `figcheck` を回して図を 1 枚ずつ絵にする。`<body>` の無いページの埋め込みで止まっていたのを直した。
- `tools/check_skill_docs.py`：「先のファイルの §3」と書いた節番号が、先の見出しにあるかと、了承の欄の名前（`plan.approved`）を検査する。
- CI に Windows の段を足した（説明文・zip・見本のスライドと PPTX・資料のページ）。Windows でファイルを読み込めない書き方を 2 か所直した。

## 2026.12.30（見た目を、公開されているデザインシステムからも選べる）

利用者 ka の依頼（「さまざまなデザインシステムに対応し、コンテンツに合わせて選択できるようにしてほしい」）。
- `kit/tones/systems.json`（新規）：台帳。7 つのデザインシステムの色（MIT・Apache-2.0）と、4 つの手作りのトーンの選び方。
- `kit/tones/tones.py`（新規、標準ライブラリだけ）：選ぶ（pick）・作る（build）・確かめる（check）・配布元から色を取り直す（pull）・一覧（list）。CSS は台帳から 7 枚を作る。
- `make.py --tone` は、kit/tones にある CSS の名前を全部受け取る。
- 聞き取りの選択肢は、中身・読み手・場から出した 3 つ（推奨・標準・別の系統）。名前の指定があれば聞かない。
- `sketch.css` の赤と `editorial.css` のコードの数字を濃くした（文字と背景のコントラスト比 4.32:1・4.42:1 → 4.78:1・4.74:1。目安は WCAG 2 の 4.5:1）。

## 2026.12.22（核の図の配置の見本：kit/figref）

利用者 ka の依頼（cns-paper-figure-gallery を足せるか）と決定「CC BY の図だけ見る」。
- `kit/figref/`（新規）：似た論文の図を探し（find）、一時フォルダで見て（look）、消す（clear）。出典の文（credit）、成果物への混ざりの検査（audit）。
- 索引は、ギャラリーの記録と PMC の公式の記録の両方が CC BY の 2,886 枚だけ。ギャラリーの許可の列だけだと、3,125 件中 208 件が PMC では CC BY ではなかった。
- 手順 2 に「似た論文の図を 3 枚まで探す」、手順 3・5・figure-craft §4 に続きを足した。make.py は、原稿に見本の画像が入っていると始めに止まる。
- 自動で拾った 5 色と、結果の図の索引は入れない（色は役目の色、結果の図は plot-atlas のまま）。plot-atlas などの「論文の図の画像は開かない」は変えていない。
- claude.ai 用の zip が 200 ファイルを超えて作れなくなっていたのを直した（部品庫を 1 つの束に）。CI で毎回 zip を作って確かめる。

## 2026.12.21-19（残りの直し 9：重い説明書（SKILL.md）を軽く）

スキルが動くたびに SKILL.md は全部読まれる。重い 5 つを、入口として要る所だけ残して軽くした（細部は各スキルの references/ にそのまま移し、SKILL.md には 1 行の案内）。
- nn-arch 20,974 → 7,236 バイト（定義・注意の重みの弧・rPPG の作例を references/ へ）
- slide-patterns 20,492 → 9,944（型の選び方・込んだ図の型・原稿の例・編集画面の型を references/ へ。§1 の決まりと §番号はそのまま）
- anatomy-bio 18,039 → 9,822（場所とカメラ・しくみ・ページの操作を references/ へ。素材とライセンス、臓器の決まりは残す）
- motion-visual-handbook 17,652 → 9,899（§0・§1 の全文を references/workflow.md、同梱ファイルを files.md へ。SKILL.md には手順の要点と必ず守る決まり）
- visual-tones 17,027 → 9,896（§4 表紙の試し・§7.2 図の部品・§9 作例を references/ へ。見出しは案内として残す）
- 決まり・利用者の決定・止める条件は SKILL.md に残し、移した文は 1 行も落としていない（行ごとに照合。違いはリンクの付け替えだけ）。
- 検査：check_skill_docs.py（CI）が SKILL.md を 12,000 バイトまでに保つ（feedback-store は生成物なので除く）。

## 2026.12.21-18（残りの直し 8：ブルームの言い回しをそろえる）

- 文書の言い回しを「ブルーム（光のにじみ）は弱め：強さ 0.25 前後、上限 0.3」の 1 つにそろえた（figure-craft・rich-defaults・policy-paper-intro・AVOID・nhk-entry-scene・samples・bob・anatomy-bio）。前は「0.3 以下」「0.25 前後」「しきい値 0.24〜0.4」などがばらばらだった。しきい値は「0.24 以上」にそろえた。
- feedback-store の決まり（F-20261219-1ca9fd）は「4 分の 1 前後・3 割を超えない」のまま（同じ値。決まりの文を変えると保管庫の版が変わるため、利用者の直しの文として残す）。

## 2026.12.21-17（残りの直し 7：光の強さ（ブルーム）の検査の穴をふさぐ）

利用者 ka の決まり「ブルームは弱め（0.25 前後、上限 0.3）」の検査に、見ていない所があった。
- **Python の後処理**：bio-micro/cg/post.py のにじみは 3 つの重みの和が 1.35 で強かった。強さを `BLOOM = 0.25` の 1 つにまとめ、重みをその割合にした（にじみは前よりかなり弱い）。
- **ページの引数・定義での上書き**：`?bloom=`・`CFG.bloom`・`o.bloom` で何を渡しても、各ページで 0.3 を上限に丸める（nhk-entry-scene の 3 つ・anatomy-bio・brain-bio）。
- **検査**（tools/check_bloom.py）：.py の `BLOOM = x` と定義の JSON の `"bloom": x`、`Math.min(…)` で丸めた式も読む（11 か所）。

## 2026.12.21-16（残りの直し 6：各スキルの版をそろえる）

- 自分たちのスキル 6 つ（visual-orchestrator・motion-visual-handbook・nn-arch・anatomy-bio・bio-micro・brain-bio）の VERSION を 2026.12.21-16 にそろえた。配下の 5 つは 2026.12.04 のまま、中身（部品の写し・説明）だけ変わっていた。
- `tools/bump_version.py`：版を全部に書く。スキルの一覧は tools/sync_copies.py の OWN（release.py も使う。brain-bio を足した）。
- 検査：check_skill_docs.py（CI）が、6 つの版がそろっているかを見る。

## 2026.12.21-15（残りの直し 5：資料スキルの説明を入口経由に）

- motion-visual-handbook の説明（description）を「visual-orchestrator の配下で組み立てるスキル。直接頼まれても、まず visual-orchestrator で聞き取りを通す」から始めた。前は「材料から資料を作る」で始まり、入口（聞き取り・brief.yaml の関所）を飛ばして呼ばれやすかった。
- 本文の頭に「入口は visual-orchestrator」の一言（brief.yaml が無いときは steps/1 から）。

## 2026.12.21-14（残りの直し 4：PPTX の書体を選べるように）

- PowerPoint の書体を資料ごとに替えられる：front matter の `pptx_font:`、または編集画面の「資料全体」の「PPTX の書体」（Yu Gothic UI・Meiryo UI・BIZ UDPGothic・Hiragino Sans・Noto Sans JP）。前は Yu Gothic UI 決め打ちで、Mac で開くと別の書体に置き換わった。グラフの日本語の書体（a:ea）も同じ書体になる。
- 検査 chart_pptx_check.mjs が、選んだ書体が a:ea に入るかを見る。

## 2026.12.21-13（残りの直し 3：漏れていた検査を CI に）

- **explode_check**（図を箱・線・文字に分ける）を CI で回す。1 件落ちていた「SVG の図（svgraw）」は、既定の中身が空のためで、検査で確かめ用の中身を渡すようにした（図そのものは正しい）。
- **大きな 1 枚絵の見本**（examples/onepic.slides.md）が 3 枚で止まることを CI で確かめる。

## 2026.12.21-12（残りの直し 2：静止画と操作版の色をそろえる）

- 操作版のグラフ（kit/mathplot.js）の明るい面の役目の色を、静止画（kit/dataplots/dataplots.py）と同じにした：墨 #18212d・推定の橙 #c8571b・補助の青 #1f4e8c・当てはめの緑 #0f7b6c・基準の灰 #8a94a3・格子 #e4e8ee（前は #0b0b0b・#eb6834・#2a78d6・#1baf7a など、より派手だった）。暗い面は同じ色相を明るくした。
- 検査 tools/palette_check.py（CI）：6 つの役目の色が両方でそろっているかを見る。

## 2026.12.21-11（残りの直し 1：番号の丸をグラフの値で指す）

- **番号の丸を点に留める**：読み取りの `@` に、割合（`@u,v`）のほかに点の名前を書ける。グラフでは `@v50_200`（x=50・y=200 の値）や `@pt`（強調の点の id）、図や画像では anchors の名前。丸は要素の `pin`（'図の id.点'）として残り、描くたびに `VK.placePins` がその点へ置き直す。図の大きさや軸の範囲が変わっても、画像からグラフに置き換えても、ずれない。
- 編集画面で丸を手で動かすと、留めは外れて置いた所に残る。
- 検査：tools/fig_missing_check.mjs が、留めた丸が点の上にあるか（点の名前の書き違いも）を見る（CI）。
- 見本 charts.slides.md の Clarke の枚を `@v318_282`・`@v22_214` に書き換えた。

## 2026.12.21-10（グラフの編集 E5：その場で直す・点を引く）
- **文字をその場で直す**：グラフの文字をダブルクリックすると、その上に欄が出る（PowerPoint と同じ）。軸の名前・注・系列の名前・帯／基準の線／区域の名前・強調の点の説明と大きな数字・行の名前。Enter で決め、Esc でやめる。
- **強調の点を引いて動かす**：選んだ強調の点を引くと、値（x・y）ごと動く。値は軸の目盛りの間隔の 1/20 で丸め、グラフの描く範囲の中に収める。Shift で横だけ。動かしている間は値を出す。
- chart.js に `invert`（画面の位置 → 値）と `snapValue`。chart_check.mjs が位置と値の行き来を確かめる。tools/chart_edit_check.mjs に 4 つ足した。
- これで案1（自前で作る PowerPoint 風の編集）の 5 歩（E1〜E5）がそろった。

## 2026.12.21-9（グラフの編集 E4：データの表）
- **データの表**（PowerPoint の「データの編集」）：浮くボタンの表、系列の書式の「表で編集する」で、画面の下に表が開く。1 マス 1 欄（日本語の入力も効く）。Tab で右、Enter で下、Shift+Enter で上、最後の行の Enter で行が増える。Excel などから写して貼ると、貼った所から表が広がる。行を足す・消す、系列を足す・消す。直すとその場で描き直し、Ctrl+Z で表も戻る。Esc で閉じる。
- 表の形は種類で変わる：折れ線と散布図は「x と系列ごとの列」（x がそろわない系列は x・y の 2 列ずつ）、縦棒と横棒は「項目×系列」、ヒストグラムは「左・右・数」、区切りの帯は「行・から・まで・名前・色」。
- **定義が正**：表は見せ方で、直すたびに `VK.chart.fromTable` で定義（JSON）に戻す（`toTable`・`pasteTable` も chart.js に）。PPTX の書き出しは前と同じ。
- 検査：chart_check.mjs が「定義 → 表 → 定義」で値が変わらないこと（見本と全種類）と貼り付けを確かめる。tools/chart_edit_check.mjs に 6 つ足した。

## 2026.12.21-8（グラフの編集 E3：グラフの横に浮くボタン）
- **浮くボタン**（PowerPoint のグラフの横の ＋・刷毛・フィルター に当たる）：グラフを 1 つ選ぶと右上に 3 つ出る。
  - ＋ 要素：凡例・注・横軸の名前・縦軸の名前の出し入れ（✓ 印）と、系列（区切りの帯では行）・帯・基準の線・強調の点を足す。足すとその部品の書式に移る。
  - 刷毛：見た目（白・落ち着いた色／スライドの色／紺の面）と種類（折れ線・散布図・縦棒・横棒・ヒストグラム・区切りの帯）。
  - 表：データの編集（今は 1 つ目の系列の値。次の歩 E4 で表を開く）。
- 足す処理を 1 つにまとめた（chartAdd）。帯・基準の線・強調の点は、いま描いている軸の範囲の真ん中に置く（前は 0〜100 の決め打ち）。
- 軸の名前を消しても、出し直すと元の名前に戻る（`_label` に預ける）。
- 検査 tools/chart_edit_check.mjs に 6 つ足した。

## 2026.12.21-7（グラフの編集 E2：選んだ部品の書式だけを出す）
- **部品の書式**（editor.js の chartPartPanel）：部品を選ぶと、右のパネルにその部品の欄だけが出る（PowerPoint の「書式」ウィンドウ）。系列：名前・色（見た目の色の見本から選ぶ）・線の下を塗る／破線／点・値。軸：名前・単位・最小・最大・対数・小数の桁。凡例：置き場所。帯：向き・範囲・名前・色・濃さ。基準の線・強調の点・区域・行も。各部品に「消す」。
- **グラフ全体のパネルを短く**：種類・見た目・題・部品の一覧（押すとその部品を選ぶ）・「＋ 系列／行・帯・基準の線・強調の点」（足すとその書式に移る）・定義（JSON）。前の縦に長い一覧は無くした。
- 検査 tools/chart_edit_check.mjs を新しい流れに合わせ、6 つ足した。

## 2026.12.21-6（グラフの編集 E1：部品を押して選ぶ）
利用者 ka「グラフの編集機能は後付け感が強すぎる。PowerPoint や Excel のような統合された使いやすい編集機能を」→ 案1（自前で作る）を選択。その 1 歩目。
- **部品の印**（chart.js）：描いた SVG の部品を `<g data-part="series|axisx|axisy|xlabel|ylabel|note|legend|band|rule|zone|mark|row" data-i="番号">` で囲む。名前は `VK.chart.PARTS`・`partName()`。
- **2 段の選択**（editor.js）：グラフを 1 回押すとグラフ全体、もう一度押すと押した部品を選ぶ（PowerPoint と同じ）。部品は点線の枠と名札で示し、右のパネルの上に名前を出す。Esc でグラフ全体に戻る。読み上げも部品の名前。
- 検査 tools/chart_edit_check.mjs に 5 つ足した（部品の印・1 回目と 2 回目・名前・Esc）。
- 次の歩：選んだ部品の書式だけを右に出す（E2）、浮くボタン（E3）、データの表（E4）、その場で直す・点のドラッグ（E5）。

## 2026.12.21-5（番号の丸の「図がありません」を止める）
試しのページの最後の枚で「図「mark」がありません」の代わりの文字が 6 か所出た（利用者 ka が見つけた）。build.py を直接使い、番号の丸の定義（figs_patterns.js）を渡し忘れたのが原因。
- **build.py が figs_patterns.js を必ず入れる**（前は make.py だけが渡していた）。--figs に重ねて渡しても 1 度だけ。
- **検査**：check.mjs（実物のブラウザ）が代わりの文字（「〜がありません」「〜描けません」）を数えて問題にする。jsdom の tools/fig_missing_check.mjs を CI で回す（make.py の出力と、build.py に --figs を渡さない組み立ての両方）。
- 見本 charts.slides.md の Clarke の枚の番号の丸の位置（`@u,v`）を、グラフの値の位置から計算し直した（画像の頃の割合のままで、軸の名前や点に重なっていた）。

## 2026.12.21-4（グラフの見た目：白・落ち着いた色を既定に）
利用者 ka が試しのページを見て「色の主張が強すぎるので、落ち着いた色、背景も白め基準に」。
- **新しい見た目 `calm` を既定に**（chart.js）：白い面（ごく薄い灰へのぼかし・細い縁）、くすんだ青 #3e6896・赤茶 #c07c56・青緑 #4f8c84・灰の基準線。影と面の濃さを弱めた。`look` を書かないグラフはこれになる。
- `rich`（スライドの色）と `broadcast`（紺の面）は選べるまま。編集画面の見た目の切り替えに「白・落ち着いた色」を足した。
- 暗い面かどうかを `dark` で持つ（前は面があると暗いとみなしていた）。PPTX も同じ（面に細い縁）。
- 検査 chart_check.mjs が 3 つの見た目を描く。

## 2026.12.21-3（総点検 3：部品の写しのずれを直す）
総点検で、kit の部品の写し（スキルを 1 つずつ claude.ai に入れるため各スキルの scripts/ に置くもの）が古いままのものが見つかった。
- **古かった写し**：nn-arch・anatomy-bio の props3d.js（kit の 7 段の部品が無かった）、motion-visual-handbook の textlint.mjs（数値と単位の検査が無かった）と terms.json（用語の追加が無かった）。kit と同じにした。
- **表を 1 つに**：配る先の表を tools/sync_copies.py に置く（brief.mjs・dbsave/overwrite.js・terms.json も表に入れた）。`python3 tools/sync_copies.py` で配る、`--check` で調べる。release.py はこの表を使い（リポジトリの外では同じ中身の自分の表）、build_zips.py は zip を作る前に配る。
- **検査**：check_skill_docs.py（CI）が表のすべての組（26 組）と、release.py の表が同じかを見る。写しを手で直すと CI で止まる。
- claude.ai に入れたスキルは古い写しのままなので、新しい zip の入れ直しが要る（利用者の手順）。

## 2026.12.21-2（総点検 2：グラフの文書と検査）
- **画像のグラフの検査**（layoutcheck）：軸のあるグラフ（kind=plot）を image・embed で置くと注意。聞き取りシートの plan.rules が 2026-12-21 以降の資料では止める（make.py が `--rules` を渡す。雛形の rules を 2026-12-21 に）。論文の図など材料の図をそのまま使うときは `| keep=理由`。作りかけの資料（血糖値など）は注意だけ。
- **出典の帯**（patterns）：型の無い枚でも、グラフの枚に `<!-- source: -->` が無いと注意。
- **corefig の段のプロット**：PNG の隣に 名前.chart.json か dataplots の 名前.json があれば、編集できるグラフ（chart）にする。無ければ今までどおり画像（keep 扱い）。
- **文書**：「グラフは kind=plot の画像で置く」と書いていた所を、`chart` を正に書き直した（steps/2・3、kit/slides・dataplots・corefig の README、rich-defaults・recipes、handbook の slides-mode・draft、slide-patterns）。README の最小の使い方に `--no-brief`。「まだ無いもの」からグループ化を外した。

## 2026.12.21（編集できるグラフ：1 歩目）
血糖値のスライドでグラフがほぼ画像になった（利用者 ka「グラフは編集可能な状態を維持したままリッチなテイストでプロットしてほしい」）。総点検で、kit/slides に「グラフの要素」が無く、軸のあるグラフは画像（kind=plot）で置く作りだったのが原因と分かった。
- **新しい要素 `chart`**（kit/slides/chart.js）：数値の定義（JSON）を持ち、描くたびに SVG を作る。折れ線・散布図・縦棒・横棒・ヒストグラム・区切りの帯。帯・基準の線・強調の点と大きな数字の吹き出し・多角形の区域・凡例。見た目は `rich`（スライドの色）と `broadcast`（紺の面・弱い光）。面の濃淡・角丸の棒・柔らかい影。
- 原稿：`<!-- chart: 名前.chart.json -->`（md2deck.py）。kit/dataplots の操作版の JSON もそのまま読める（chart_spec.py。multi は `#番号`）。結ぶ線の端にグラフの点を使える。
- 見本 examples/charts.slides.md（血糖値の 6 枚を再現）と検査 chart_check.mjs（CI）。
- **編集画面の値の欄**（2 歩目）：種類・見た目・軸・系列の値・帯・基準の線・強調の点・凡例・JSON。「図」のボタンからグラフを足せる。検査 tools/chart_edit_check.mjs（jsdom、CI）。
- **型の中のグラフ**（4 歩目）：slide-patterns の型（evidence・scene・pair など）がグラフを図として扱う（前は型を当てると消えた）。吹き出しの札の位置をデータの座標で書ける（`at`）。文字の大きさを幅と高さの両方から決める（横長の低いグラフで小さくなりすぎない）。血糖値のスライドの 8 枚を定義にして確かめた。
- **PPTX の本物のグラフ**（3 歩目）：chart_pptx.js。データは本物のグラフ（散布・棒）、帯・区域・吹き出し・凡例・軸の名前は同じ位置の図形と文字。日本語の書体（a:ea）と横軸の目盛りは書き出し後に直す。検査 chart_pptx_check.mjs（CI）。LibreOffice で開いて HTML と同じ並びを確かめた。PowerPoint での見た目は PC で確かめる。

## 2026.12.20-2（図の作法：4 つのリポジトリの考え方を取り入れる）
利用者（ka）が 1 問ずつ選んだ 6 つの方針で入れた（比喩を先に選ぶ決まりは、利用者の判断で入れていない）。
- **原理の拡大図**：核の図の 3D に、2 つの状態を並べて変化そのものを描く拡大図を添える。corefig に塊 `zoom`（破線の橙の枠・場面の点と破線で結ぶ）。スライドでは部品に分かれ、SVG の中身は 2s で箱・線・文字になる（新しい図 `svgraw`、explode の `explode:true`）。手で置く部品は `| zoom=1`。layoutcheck・corefig.mjs が見る。箱の破線の枠（`dash`）を deck.js・PPTX に足した。
- **新しい文書** references/figure-craft.md：濃さの 4 段と線の決まり、チープに見える癖の表、見直し（灰色で先に・5 秒テスト・等倍と拡大・定義を直す）、形の手がかり、検査、出どころ。
- **形の手がかり**：骨格の図の一覧に列を足し、写真の無い自作の器具は作る前に利用者に写真を頼む。kit/bob/render.sh は `<名前>.ref.json` が無いと止まる（前からの 5 つは devices/PENDING.txt で注意だけ）。
- **色と文字の検査**：kit/slides/figlint.py（make.py の 2d）と verify.js（1 つ目の幅）。front matter の `palette:`。
- **新しい資料だけ止める**：聞き取りシートの `plan.rules`（雛形に 2026-12-20）。無い資料（作りかけ）は注意だけ。brief.mjs が `strictRules` を返す。
- 細かい技：FIGURE_RULES §11（注目点・軸・良い方向・OKLab・個別の値）、slide-patterns §1 の 13〜15（7 対 3・同じ形を続けない・色は 1 組）、visual-tones §4（強調を変えた 3 案）。
- tools/review_sheet.py：置く幅で並べ、白黒・3 倍・50 mm の物差しで見る。
- 直した不具合：corefig2deck.py を単独で回すと塊が読めずに落ちた。

## 2026.12.20（上書き保存。VERSION は変えない）
- **Ctrl+S を上書き保存にした**（資料の hbedit とスライドの editor の両方）。新しい `kit/dbsave/overwrite.js`（window.VKOW）が保存先を選ぶ：Claude のページは capability `artifact` の publish で同じ URL の新しい版（files の形で `index.html` と `_saved/edits.json`・`_saved/deck.json`。前の版は版の履歴に残る）、Chrome・Edge で開いた手元のファイルは File System Access API で同じファイル（最初の 1 回だけ選ぶ。保存先は IndexedDB に覚える）、どちらも使えない所は今までどおりダウンロード。保存メニューに「HTML をダウンロード」「上書きするファイルを選び直す」「保存できなかった内容」を足した。
- 公開の capabilities は資料もスライドも `{"artifact":{},"downloads":true}`。db の「公開に保存」は、上書き保存が使えないページだけに出す（読み込みはそのまま）。
- 書き出す HTML は「元の姿＋記録」から組む。hbedit は、元のページのスクリプトを読み込みの最中に控えるようにした（保存のときに画面から拾うと、Claude の画面が後から差し込むスクリプトまで入るため）。
- **作り直す前の読み戻し**を手順に足した（steps/6-report.md、motion-visual-handbook の verify-publish.md §9）。
- 検査：`tools/overwrite_check.mjs`（jsdom で Claude の画面と File System Access を代役にして、保存先・形・失敗のときの回り先を確かめる）。skill-check に足した。写し `motion-visual-handbook/scripts/overwrite.js` を check_skill_docs.py の写しの組に足した。
- 比べた方法：TiddlyWiki の保存の仕組み（download・PUT/WebDAV・GitHub API など）、Feather Wiki の nests（PUT を受ける小さなサーバー）。小さなサーバーは毎回起動が要り、GitHub への直接の保存はページに鍵を置くことになるので採らなかった。実物のブラウザ・claude.ai での確認はまだ（初回に確かめる）。

## 2026.12.17（段階 4：入口を薄くし、6 つの手順に分ける。VERSION は変えない）

- **入口を薄くした**：SKILL.md（23,820 バイト）を、写して使う 6 行のチェックリスト・関所（HARD-GATE）・「こう考えたら止まる」の表・配下のスキルの 1 行ずつの一覧だけにした（約 5,400 バイト）。
- **6 つの手順のファイル**：`steps/1-hearing.md`（聞き取り）・`2-plan.md`（骨格の了承）・`3-figures.md`（図）・`4-build.md`（本番と止まったときの意味）・`5-check.md`（検査と抜け道の禁止）・`6-report.md`（報告とフィードバック）。どれも 1 つだけ開いて進められる。
- **聞き取りを 1 か所に**：聞き方は `steps/1-hearing.md` だけにした。1 問ずつ、選択肢と推奨つき、形 → 読み手の立場・場・専門度 → 文体（同じ文を敬体と常体で見せる）→ 題材・核の図 → 素材と部品 → トーンの順。答えは brief.yaml に書き、`kit/brief.mjs` を通す。材料に書いてあっても見せて確かめ、user_said と書く。
- **トーンの見本**：持ち主が印を付けた見本（parts/tone-covers）だけを見せる。トーンごとの単独の見本には印が無いので、名前と 1 行の説明で示す。
- 旧 SKILL.md の節の移し先：基本の考え方 → `references/common-rules.md` §3.0、§0 → `steps/1-hearing.md`・`2-plan.md`、§1 の使い分け → `steps/2-plan.md`、§7 報告の形 → `steps/6-report.md`、必読の表・いつ何を読むか → 各手順の「読むもの」と `references/INDEX.md`。
- 聞き方を重ねて書いていた common-rules.md・writing.md §0・recipes.md（R4・R4b）・entry-and-realdata.md・policy-experiment-report.md・kit/dataplots/FIGURE_RULES.md §10、motion-visual-handbook の SKILL.md と references/interview.md を、steps/1-hearing.md への案内に直した。interview.md の「1 回に最大 4 問」は「1 回に 1 問」にした。

## 2026.12.04（追記：方針 B を血圧推定 v5 の実測に合わせた。VERSION は変えない）

- 全体版 169 枚・要約版 19 枚の deck の JSON を集計し、部・節・各枚の型と図の種類の表を `/mnt/project-files/famous-papers/core-figs/v5_structure.md` に残した（読み取りだけで、公開物は変えていない）。
- `policy-experiment-report.md`・`experiment-plot-checklist.md` の枚数の目安と流れを実測に直した。全量版は「共通 約 70 枚＋試行 1 本につき約 2 枚」、方式 1 つ平均 9 枚（旧：実験ごと 8〜14 枚）。試行が 10 本を超えるときは、共通の節＋試行の辞書にする。チェックリストを 18 種から 21 種にし、v5 の枚数の列を付けた。
- 方針 A・B、各 README、samples/README.md の日本語を yomiyasu で推敲した（内容は変えていない）。

## 2026.12.04（ka「論文紹介と実験結果解説の方針を明記・skills ファイルの整理・README・サンプル」）

- **方針を明記**：`references/policy-paper-intro.md`（方針 A：論文・概念の紹介。入口は NHK 風・ブルーム 0.25 前後、核の図は白地の技術文書型、plot は kit/dataplots 共通スタイル、グラフを立体にしない、3D のチープさ対策、自作部品は列挙して確認、スマホ用の縦構図）と `references/policy-experiment-report.md`＋`references/experiment-plot-checklist.md`（方針 B：実験結果解説の型。要約版＋全量版の 2 層、個別→分布→統計→条件別→良い例／悪い例→失敗例、plot の網羅チェックリスト 18 種、1 実験あたりの枚数の目安、主役と付録、型の割り当て）を新設。
- **全 md を 300 行以下に**：SKILL.md（315 行＋追記）を分割。§2→`references/recipes.md`、§3・§3.5→`references/common-rules.md`、§3.6→`references/math-graphs.md`、§3.7→`references/entry-and-realdata.md`、§3.8→`references/parts-library.md`、§4→`references/capture-and-kit.md`、§5・§6→`references/dimensions-fallbacks.md`。内容は削らず、節番号は各ファイルの見出しに残した。SKILL.md は「必読」の表と「いつ何を読むか」の表を持つ入口（315 行 → 約 100 行）。
- 各 references の先頭に「このファイルを読むとき」と「関連」を付け、全 md の索引 `references/INDEX.md` を新設。検査 `tools/check_skill_docs.py`（行数・リンク切れ・索引・到達・先頭の案内）を追加。
- 他のスキルの md が参照していた節番号（§3.7・§3.8・handbook §2b・§11.2・§12・§9）を、分割後のファイルへのリンクに直した。
- `README.md`（スキルの 1 画面の説明）を新設。リポジトリ直下 README と `samples/` を整備。

## 2026.12.03（追記 5：編集機能の一本化。VERSION は変えない）

- スライドは `kit/slides/editor.js`、レポート・資料は motion-visual-handbook の hbedit に分けた。二重に見える簡易編集 `kit/dbsave/report_editor.js`・`.css`・`add_report_editor.py` を削除した（git の履歴に残る）。`kit/dbsave` は「保存の層」（dbsave.js・deck_share.js）として残す。make.py・build.py の呼び出しは dbsave.js・deck_share.js だけを読むので変わらない。
- SKILL.md の「編集機能を必ず付ける」を「2 つの道に分ける」に直し、資料の手本（運転中の意識障害解説）を 1 行足した。

## 2026.12.03（追記 4：編集を PowerPoint 型に一本化。VERSION は変えない）

- ka の方針「スキルには PowerPoint 型の編集（kit/slides/editor.js）が既にある。別機能を作らない」に従い、追記 3 の `kit/edit` を作り直した。**編集の操作体系は editor.js の 1 つ**。
- `kit/edit` → **`kit/dbsave`**（「編集機能」ではなく「公開ページで他の人にも見える保存の層」）。
  - `dbsave.js`：db・文のハッシュ id・消毒・順に書く層（共通）。
  - `deck_share.js`：editor.js に「公開に保存」（Ctrl+Shift+S）を足す。db の `edits` に 1 枚 1 件（`s.<id>`）＋並び順（`deck`）＋新しい画像（`a.<id>`）。HTML／JSON の保存は今までどおり。元の原稿が変わった枚は適用せず知らせる。「公開ページの保存を消して元に戻す」。
  - `report_editor.js`・`.css`・`add_report_editor.py`：レポート・資料（長い 1 本のページ）用。editor.js と同じキー（E・Ctrl+Z・Ctrl+Y・?）・道具帯・ノートで、文章の直接編集。自由配置・吸着は付けない。
- スライドから「文章を直す」ボタンと `add_edit` 呼び出しを外した（`make.py` の step 6 と `--no-edit` を削除）。`build.py` が dbsave.js・deck_share.js を入れる。`deck.js` に `P.redraw`・`app.editing`・`app.redraw`、`editor.js` に「公開に保存」と、取り消し・やり直しでボタンの状態が更新されない不具合の修正。
- 公開の capabilities は変わらない：`{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}`（スライドは `"downloads":true` も）。
- SKILL.md の「編集機能を必ず付ける」の項・kit の一覧、kit/slides/README.md、kit/dbsave/README.md を一本化に合わせて書き直した。

## 2026.12.03（追記 3：編集機能 kit/edit。VERSION は変えない）

- ka の決まり「レポートやスライドには編集機能を必ず付ける」を部品にした。`kit/edit/`（`add_edit.py`・`edit.js`・`edit.css`・`README.md`）。直した文章は Artifact の db（`edits`、ドキュメント＝要素の id）に 1 文ずつ保存する。ページ全体の再公開はしない（動く図・MathML を壊さない）。
- 元の文のハッシュを持たせ、元の文が変わったら古い編集は適用せず知らせる。書けるのは `canEdit()` の人だけ、閲覧のみの人には直した文だけ見える。スライドでは編集中に矢印キー・クリックを発表の側へ渡さない。
- `kit/slides/make.py`：最後の 6 で `add_edit.py` を呼ぶ（`--no-edit` で外せる）。SKILL.md に決まりと kit の項を足した。
- 公開の capabilities：`{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}`（スライドは `downloads` も）。

## 2026.12.03（追記 2：k7・k8 の入口の絵を good 部品に。VERSION は変えない）

- ka の印「2026-12-03 05:00 どちらもいい感じです」で、直した入口の絵 2 つを部品にした（部品は 38 件）。
  - `parts/k7-attention-entry`：語の列の上の注意の重みの弧＋論文の図 1 の描き直し。弧は nn-arch に正式に足した `kind:"attention_arcs"`（nn-arch 2026.12.03-1）と同じ絵。
  - `parts/k8-kalman-entry`：3D の場面の周りに式の箱を置き、記号が当たる物へ引き出し線を引いた 1 枚。README に「3D と数式のつながりの 1 枚」の汎用の型（6 段の作り方）を書いた。
- `parts/INDEX.md` の表、`parts/AVOID.md` の k7・k8 の項（「直した版は good」）、`parts/k7-attention`・`parts/k8-kalman` の README の注意、SKILL.md §3.8 を直した。

## 2026.12.03（追記：部品庫 parts/。VERSION は変えない）

- **部品庫 `parts/`**：ka が 2026-12-03 に good を付けた部品 36 件を、定義ファイルと README（生成元・作り直す手順・変えてよい所）にまとめた。一覧は `parts/INDEX.md`、bad と直してほしいというコメントは `parts/AVOID.md`（原文のまま）。SKILL.md §0 の 2b と §3.8、kit/illust.md の頭に「先に部品庫を見る」を足した。
- 例のギャラリー（references/GALLERY.md・GALLERY_SKILL_PATCH.md・examples の 10 件）は採らず、スキルから外した（windkessel は残す）。

## 2026.12.02（追記：入口の 3D の絵の部品と描画を kit に取り込み。VERSION は変えない）

- **入口の絵は 3D のスキルで作る**（ka の決定）：kit/illust.md にスキルの選び方と、論文解説の入口の絵 13 枚の見本。SKILL.md の入口の図の節に同じ決まり。
- **足りない部品は自作で黙って埋めず確認する**（ka の決定）：illust.md・scene3d/README.md・simready/README.md・SKILL.md に記載。build_page.py は置けない物を「名前・理由」で出して止まり（missing.json）、simready.py plan も一覧を出す。
- **props3d**：場面の部品 42 種（道路・車・衛星・視線の円錐・GPS の点列・ピン・部屋・家具・実験台・掃除ロボット・目印・顕微鏡・スライドグラス・粒の軌跡・拡大の円・腕時計・試験管立て・フラスコ・スポイト・砂糖の山・ストップウォッチ・偏光計・水槽・電極の保持台・増幅器・オシロスコープ・マイク・録音機・記録ドラム・地震計・周波数の画面・音のふるえ・地形・雲・嵐・天気図・蝶）。`place`（底面の中心を置く）の規約。模様・透明・光る面は灰色化で潰さない。catalog.json に 1 行の説明つきで追加。
- **scene3d**：`quality:"hq"`（影・環境光・ACES・金属とガラス・接地の影。既定は従来どおり）、`pose_overrides`（人体の姿勢の上書き）、`--quality`・`--three`、`dir`（平行投影の向き）。見本 3 つ（room_robot・car_satellite・person_watch）。
- **illust.mjs**：`--scale`・`--width`（高解像度。バッファの上限を超えるときは倍率を下げて警告）、`--anchors-uv`（名札の点を `@u,v` で書く）。

## 2026.12.02

具体から入り、統計の前に実データを見せる（§3.7）：入口の図の 3 カット（全体・部位・中身、kit/illust.md「入口の図」）と実データの図 6 種（kit/dataplots）。データの出どころは 材料 → 材料の仕組み → 合成（明記）。スライドの型 scene・case と、その検査。illust.mjs の配信の種類を直した。

スライドの読み取り：番号の丸は結論を支える key の枚だけ（2 割まで）。ほかの枚は帯に並べず、中身で 8 つの書き方（名札・図だけ・注記・大きな数字・対比・横に一言・数字の列・番号つき）を自動で使い分け、同じ形は 2 枚まで（slide-patterns 決まり 3）。

図表の作法：論文の図表の決まり（荒瀬 2024）を kit/dataplots/FIGURE_RULES.md の確かめる項目にし、dataplots を合わせた（図の題は図の下に「図 N　体言止め」、色は役目で固定し白黒で見分けられるかを検査、縦軸のラベルは軸の上に横書き、凡例は上、2/3、A・B・C の枠、横棒 fig_hbar）。save() が check() で自動の項目を確かめる。スライドの表は横の罫 3 本、空欄・カンマ・小数の桁の検査。

## 2026.11.23-2

共通の土台：事前ヒアリング（読み手の専門度と深さ）、文章ルール（平易・略語の初出展開・話の流れ・引き算の設計、references/writing.md）、kit/textlint。挿絵の共通の型 kit/illust（scene3d・bio-micro・nn-arch の口、体のセンサーの点）、概要の模式図 kit/glyphs（機械学習 14 種・脈波と心電図の各部）、生体信号 kit/biosig。スライド：結論の表題、挿絵つきの流れ・並べて比べる・結ぶ線。handbook：副次的なラベルを出さない

## 2026.11.23
スライド形式を追加：kit/slides（PowerPoint 型の編集・発表・保存、md2deck・check）、handbook の聞き取りに「形」、SimReady を積極的に使う決まり（simready.py plan）

## 2026.11.14-4
人は anatomy-bio の人体だけを使う（scene3d の person も biobody.js で anatomy-bio の人体を描く。血管は既定で隠し、聞き取りで決める）。取り込んだモデルと具体の小道具は灰色を基本に、大事な物だけ emph で色を付ける。anatomy-bio に --vessels と cams の選択を足した。見本を 3 つ（運転席の DMS を組み込みの座席と SimReady の座席で、人のいない機器の配置）に作り直した。

## 2026.11.14-3
人を図に置くときは、箱や円柱の人形をやめ、anatomy-bio の人の模型を使う（kit/mannequin。2026.11.14-4 で取り消し、anatomy-bio の人体そのもの（biobody.js）を読む形に改めた）。NVIDIA SimReady の 3D モデルを取り込めるようにした（kit/simready：索引 4,003 件、simready.py search・info・fetch・import・credits、usd2glb.py）。形だけを軽い GLB にし、出典の文をページに自動で出す。許可が CC BY 4.0・Apache-2.0・BSD-3-Clause 以外は自動で取り込まず、公開するページに入れない。3D モデルは zip に入れない。scene3d：asset（取り込んだモデル）、出典の欄、--assets・--anatomy-bio・--local-only。export.mjs は出典の文も書き出す。

## 2026.11.14-2
基本の考え方（JTC で通用する、誇張しない UI/UX を、使う人と見る人の両方に）を visual-orchestrator の冒頭に置いた。motion-visual-handbook：目次を右へ（畳むと細い帯）、文字の下限 10px（小さくなる図は全幅へ）、図の番号を読む順に、スマホ幅でグラフを組み直す、列の多い表は全幅、数式を組み立て時に埋め込む。figkit に凡例・散布図・小さい図の横並び・段のつまみ。verify.js を 3 つの幅・11 項目の検査に。make.mjs（1 コマンド）、--no-register、フィードバックの --prev。型にデータ収集計画（collection）を追加。聞き取りは、図の案の一覧を一度に確かめる形に。kit に props3d（小道具 33 種・カメラ・寸法・3 面図と一覧表）と scene3d（部品を自由に置く 3D の図、小道具の一覧）を追加。配置の数値は頼まれたときだけ出す（measure: none・dims・full）。anatomy-bio：カメラを共通の部品で描く。--measure・--mode layout・--lead・--scene（小道具の追加）。足もとと床まで入る視点。初めから小道具を出す。nn-arch：定義の props（モデルの前後の小道具）、解説ツアー、モデルの形に合わせた図の縦横比。3D のページ共通：kit/stage（触る的 32px、文字 11px、説明を畳む、印刷）。bio-micro のスマホ幅の文字。release.py（kit を配る・版・zip）と selftest.mjs（見本を全部組み立てて検査）。
