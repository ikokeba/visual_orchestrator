# 撮影と録画の手順・kit の部品・配布（§4）

**このファイルを読むとき**：動画・GIF・静止画の撮影、書体の準備、kit の各部品（stage・props3d・simready・scene3d・illust・glyphs・biosig・textlint・dbsave・slides・fit）の役目を確かめるとき、スキルを直して配るとき。

**関連**：[recipes.md](recipes.md)（R3 の録画）／[dimensions-fallbacks.md](dimensions-fallbacks.md)（寸法）／[../kit/slides/README.md](../kit/slides/README.md)／[../kit/scene3d/README.md](../kit/scene3d/README.md)／[../kit/simready/README.md](../kit/simready/README.md)／[../kit/dbsave/README.md](../kit/dbsave/README.md)

## 4. 撮影と録画の手順（実績のある方法）

### 書体を手元で効かせる（撮影前に一度だけ）
この作業環境からは Google Fonts に届かないことがある。撮影の見た目を本番に近づけるため：
```bash
mkdir -p ~/.fonts ~/.config/fontconfig && cd $(mktemp -d) && npm pack geist@1.3.1 --silent && tar xzf geist-*.tgz
cp package/dist/fonts/geist-sans/Geist-{Regular,Medium,SemiBold,Bold}.ttf package/dist/fonts/geist-mono/GeistMono-{Regular,Medium}.ttf ~/.fonts/
cat > ~/.config/fontconfig/fonts.conf <<'EOF'
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><alias><family>Noto Sans JP</family><prefer><family>Noto Sans CJK JP</family></prefer></alias></fontconfig>
EOF
fc-cache -f
```
報告には「Web フォントの実読み込みは未確認」と書く。

### ページの採点用スクショ
スクロールで現れる部品があるページは、全画面撮影だと空白になる。半画面ずつスクロールしてから全画面を撮る。PC 1440×900 とスマホ 390×844 の両方。見せ場の操作（ボタンを押した状態）も1枚撮る。

### 採点表（豊かさ・伝わりやすさ。rich-defaults.md）

撮影（PC と スマホ、見せ場の操作をした状態を含む）を読み、10 点満点で採点する。**8 点以上か 3 周まで**直す。点と直した所を報告に書く。

| 観点 | 2 点 | 1 点 | 0 点 |
|---|---|---|---|
| 核の図 | 冒頭（スライドは表紙の次）に全体像の 1 枚があり、要素の関係と結論が一目で分かる | 図はあるが、関係や結論が分かりにくい | 図が無い |
| 動き | 流れ・段・変化のある図が動き、動きが順序・因果・変化を運ぶ | 動くが、意味の薄い動きが混ざる | 動く図が無い |
| 操作 | データ・仕組みの図を、触って確かめられる（回す・つまみ・十字線・表で見る）。既定のままで迷わない | 操作できるが、迷う・既定が悪い | 操作できる図が無い |
| 一目で分かる | 最初の画面に結論の文。各図の上に主張の 1 文。1 画面に 1 主張 | 結論が下にある・1 画面に主張が 2 つ以上 | 結論が見つからない |
| 静かさ | 文字が増えていない（スライドは 3 文・40 字まで）。飾りだけの動きが無い。印刷と動きを減らす設定で静止画が出る | どれか 1 つが欠ける | 2 つ以上欠ける |

点とは別に、数値の文（指標・単位・条件。writing.md §1b）に漏れが無いかを確かめる。漏れがあれば、点が足りていても直す。

機械の数え上げは `motion-visual-handbook/scripts/verify.js`（資料）と `kit/slides/check.mjs`（スライド）の「豊かさ」の行。点が低い観点は、[rich-defaults.md](rich-defaults.md) §4 の部品で埋める。

### 動画の決定論的な録画
- 録画専用ページ（capture.html）を作る：対象部分だけを固定サイズ（例 1440×900）で置き、CSS の transition と animation を全部止め、**すべての動きを JS の時刻関数 draw(t) で描く**。`window.__start()` と `window.__tick(dt)`（非同期可）と `window.__lt` を用意する。
- 背景の video は再生させず、各コマで `currentTime` を目的の時刻に合わせ、`seeked` を待つ。区間を切り替える見せ場は、切り替え時刻の前後 0.2 秒だけ映像を暗くしてつなぐ。
- 録画ループ：毎秒のコマ数 `FPS` を先に決め（画面のデザインを動かす R3 は 60、説明動画は 30）、1コマごとに `dt = round((i+1)*1000/FPS) - round(i*1000/FPS)` ミリ秒進め、`__tick` → screenshot。開始前に 15 コマ空の状態を撮る。deviceScaleFactor は `min(1920/W, 1200/H)`。
- 速度の目安：1920×1200 で 1 秒あたり約 3 コマ。20 秒超の動画は数分かかるので、バックグラウンドで走らせてユーザーに目安時間を伝える。
- **ffmpeg の `-framerate` は、録画の `FPS` と同じ値にする。** 違うと再生の速さが変わる（60 で撮って 30 でつなぐと、半分の速さ・2 倍の長さになる）。MP4 の長さ（`ffprobe`）が、コマ数 ÷ FPS と合うかを確かめる。
- 先に要所の時刻だけ撮って1枚に並べ（コンタクトシート）、動きを確かめてから本番を録る。
- 検証：開始フレームと1周後のフレーム、空の間と開始前のフレームの PSNR が inf であること。
- `kit/stage/stage.css`・`stage.js`：操作できる 3D・可視化のページに共通の決まり（触る的は 32px 以上、文字は 11px 以上、説明を畳んで図と操作を 1 画面に収める、印刷では操作を隠す）。nn-arch・anatomy-bio・bio-micro・scene3d が読み込む。
- `kit/props3d/props3d.js`：3D の図に置く部品集（抽象 12 種・具体 26 種・場面 42 種・カメラと視野・寸法・3 面図と一覧表）。オフィス・教室・空調・カメラの配置・卓上ロボットの 72 種は、部品パック `kit/props3d/packs/`（台帳 `registry.json`。使う場面のページにだけ入る。[indoor-robot.md](indoor-robot.md)）。nn-arch・anatomy-bio は `scripts/props3d.js` に同じものを持つ（配布のときに配る）。直すのは kit の側。
- `kit/simready/`：NVIDIA SimReady の 3D モデル（座席・机・モニター・作業台など）を、形だけの軽い GLB にして取り込む。**3D の配置を作るときは、小道具を置く前に必ず `plan` で候補を探し、使えるものは積極的に使う**（人に頼むのは、許可が別・不明のときと通信が届かないときだけ）。許可を確かめ、出典の文をページに出す。3D モデルはスキルの zip に入れず、その都度取り込む（`kit/simready/README.md`）。
- `kit/scene3d/`：部品を自由に置く 3D の図のページ（R6d）。`build_page.py`・`export.mjs`・小道具の一覧（`--catalog`）・見本（`examples/cabin_dms.json`・`cabin_simready.json`・`bench_no_person.json`）。
- `kit/illust.mjs`・`kit/illust.md`：挿絵の共通の型（背景なし・名札なし・点つき）。scene3d（人体・機器）・bio-micro（皮膚と光）のページから撮り、nn-arch は `export.mjs … illust`。スライドと資料で、文字の代わりに絵で語るときに使う。
- `kit/glyphs.js`：概要を伝える代表的な構造の模式図（機械学習 14 種・脈波と心電図の各部・空調 6 種・ロボット 2 種）。内部構造は nn-arch、概要はこちら（`references/writing.md` §5）。スライドの図と handbook の figs.js の両方で使える。
- `kit/biosig.js`：心電図・脈波・rPPG の模式の波形（SVG と点）。スライドの図 `ecg`・`ppg`・`rppg`・`pat`。
- `kit/textlint.mjs`：文章の共通ルールの検査（略語の初出・強い言葉・説明の説明・スライドの結論の表題と文字量）。handbook の make.mjs とスライドの check.mjs が使う。
- `kit/dbsave/`：「保存の層」（編集の本体ではない）。`overwrite.js`（Ctrl+S の上書き保存。資料とスライドで共通）、`dbsave.js`（db・文のハッシュ id・消毒）、`deck_share.js`（スライドの「公開に保存」。上書き保存が使えないときだけ出る前の方式）。build.py が入れる。レポート・資料の編集は motion-visual-handbook の hbedit。
- `kit/slides/`：編集できる HTML スライド（R4b）。`deck.js`（描画・発表・保存）・`editor.js`（PowerPoint 型の編集）・`md2deck.py`（原稿→deck.json）・`build.py`・`check.mjs`（入りきらない文字・はみ出しの検査と撮影）。
- `kit/fit.js`：操作できるページの図の高さを、画面に収まるように決める部品（§3「画面に収める」）。anatomy-bio・bio-micro・nn-arch のテンプレートに入っている。
- anatomy-bio・bio-micro・nn-arch のページと §3.6 の作例は、同梱の `kit/record_page.js`（時刻を進める式を渡す。毎秒 24 コマで撮り、同じ 24 で MP4 にする）と `kit/still.js`（2 倍の解像度の静止画）で撮れる。three.js を手元から読ませるときは、環境変数 `THREE_DIR` に置き場所を渡す。

### GIF の現実
背景の映像が動き続ける 20 秒超のループは、色数とフレームレートを下げても 6〜9MB になる。先に伝え、サイトでは `<video muted loop playsinline>` の MP4 を勧める。GIF は 8fps・64色・bayer_scale 5 が見た目とサイズの釣り合いがよかった。

### 配布と自己検査（スキルを直したとき）

- **共通の部品は kit が唯一の元。** `fit.js`・`stage/`・`props3d/`・`svgzoom.js`・`record_page.js`・`still.js` は、各スキルの `scripts/` に写しがあるが、直すのは kit の側だけ。写しは `release.py` が配る。
- `node scripts/selftest.mjs --root <スキルの並ぶフォルダ>`：配下のスキルの見本を全部組み立て、3 つの画面幅で検査する（エラー・横スクロール・操作と図の収まり・10px 未満の文字・小さい触る的。handbook は verify.js）。**問題 0 件を確かめてから配る。**
- `python3 scripts/release.py --root <同じフォルダ> --version 2026.11.14 --note "変更の要約" --out dist`：kit を配り、`VERSION` と `CHANGELOG.md` を書き、スキルごとの zip とフルセットの zip を作る。
