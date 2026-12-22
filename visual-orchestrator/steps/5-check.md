# 手順 5　検査：注意を 0 にする

**このファイルを読むとき**：手順 4 の組み立てが最後まで回った後。検査の注意が残っているとき。
**次のファイル**：どの検査も 0 になり、撮影を目で見て直したら [6-report.md](6-report.md)。

コマンドの `kit/` は visual-orchestrator のフォルダの中。検査 → 直す → 組み立て直す（手順 4 のコマンド）→ 検査、を 0 になるまで回す。

## 5-1. 何が何を見るか

| 検査 | 回し方 | 見るもの |
|---|---|---|
| 聞き取りシート | `node kit/brief.mjs brief.yaml --stage build --source 原稿.md`（make.py・make.mjs の 0 番） | 6 項目の出どころ、骨格の了承、原稿の文体、原稿に 3D があれば `content.three_d` の理由（配置・形・体） |
| textlint | `node kit/textlint.mjs 原稿.md [--slides]`（両方の組み立てが回す） | 数値の単位・指標・条件、略語の初出、強い言葉、説明の説明、結論になっていない表題、文字の量、文体の混ざり |
| patterns・explode・layoutcheck | make.py の 2・2s・2a | 核の図の 3D に拡大図が無い（新しい資料は止める。figure-craft.md §1）、スライドの型の欄、出典の帯、核の図の印、種類の無い大きな図を部品に分ける、種類の無い大きな 1 枚絵（分けても残る大きな線画を含む。下書きでも止まる）、絵 1 枚だけの枚の割合、同じレイアウトの続き、核の図の枚に 3D の絵 1 枚だけ（部品 2 個未満で止める） |
| 色と文字 | make.py の 2d（kit/slides/figlint.py）、verify.js（1 つ目の幅） | 文字と下地の明るさの比、資料の色の組に無い色、派手すぎ、字の大きさの種類、つながらない箱（新しい資料は止める。figure-craft.md §6） |
| 3D の場面 | `kit/scene3d/build_page.py`（核の図の雛形の build.sh も通る） | 置けない部品、形だけの部品（箱・円柱・輪など）に本物の名札（模式図と了承をもらったときだけ `"schematic": true`） |
| check.mjs | make.py の 5（`node kit/slides/check.mjs page.html --out check` で単独でも） | 入りきらない文字、舞台の外、空の枠、豊かさ（核の図・静止画・段階表示・切り替え）。1 枚ずつ撮る |
| verify.js | make.mjs の 3 | 3 つの画面幅で、10px 未満の文字・重なり・はみ出し・横スクロール・凡例・色だけの区別・図の番号・数式・ページのエラー・豊かさ |
| dataplots の check | 図ごとの `check(fig)` と、FIGURE_RULES §8〜§10 の 3 層 | 題の位置、単位、色の数、白黒での見分け、凡例の位置 |
| 見本の画像の混ざり | make.py の始め（原稿）、資料は `python3 kit/figref/figref.py audit 成果物.html` | 配置の見本にした論文の図の住所・一時フォルダの画像が入っていないか（入っていたら止める） |
| 外部の図 | 各スキルの検査（handbook external-skills.md §11.4） | 埋め込む前に、diagram-design・anatomy・nn-arch などの検査を通す |
| yomiyasu | `yomiyasu_check.py run --final … --source …`（手順 4 で回した） | warn 以上 |

## 5-2. 直し方

- 注意は、出た行の言うとおりに原稿・図・定義を直す。直したら手順 4 のコマンドで組み立て直し、もう一度検査する。
- **撮影を目で見る。** check.mjs の `check/slide-NN.png`、verify.js の撮影と一覧の画像（contact_sheet）を開く。機械が拾わない崩れ（図が真ん中に 1 枚だけ・名札の重なり・読めない色）も直す。
- **豊かさを採点する。** 撮影を [../references/capture-and-kit.md](../references/capture-and-kit.md) の採点表（核の図・動き・操作・一目で分かる・静かさ）で 10 点満点で採点し、8 点以上か 3 周まで直す。点と直した所は報告に書く。
- **5 秒テスト。** 図だけを 5 秒見て、結論の 1 文が言えるかを確かめる。言えなければ、説明文を足さずに図の組み方を直す（figure-craft.md §4）。
- **等倍と拡大。** 置く大きさで全体を見てから、拡大して部分ごとに見る。`python3 tools/review_sheet.py 図.png … --width-mm 180 --out sheet.html` で、白黒・3 倍・50 mm の物差しで見られる。
- **定義を直す。** 直すときは撮った絵をいじらず、原稿・corefig の JSON・scene.json を直して作り直す。
- **核の図を見本と並べる。** check.mjs が書く `check/core_compare.html` を開き、作った核の図と [../samples/core/](../samples/README.md) の 4 枚を見比べる。見本との差（並べ方・字の大きさ・色の使い方など）を 3 つ書き出し、直せる物は直す。資料（handbook）では、核の図の撮影を samples/core の 4 枚の横に置いて、同じように見比べる。
- 数値の文（指標・単位・条件。writing.md §1b）に漏れがあれば、点が足りていても直す。
- 編集画面を開き、図が部品ごとに選べるか（箱・線・文字が別々か）を確かめる。箱と中の文字はまとまりになっていて、1 回目のクリックでまとめて、もう一度押すと 1 つずつ選べる。1 枚の画像になっている図は、手順 3 に戻って部品に分ける。

## 5-3. してはいけない抜け道

- `--draft`・`--no-check`・`--no-verify`・`--no-brief` で 0 にしない。`--draft` は途中の確認だけ。
- 検査のスクリプトや `kit/terms.json` を書き換えて、注意を消さない（誤りの指摘なら、別に直す案として報告に書く）。
- brief.yaml の値や出どころを、検査を通すために書き換えない（推測を asked と書かない）。`plan.rules` を消して新しい検査を黙らせない。
- 原稿の `style:` を、本文の文末に合わせて書き換えない。本文を brief の文体に直す。
- `<!-- todo -->` の行を、図を入れずに消さない。
- 豊かさの注意を `plain` や `--plain-ok` で黙らせない。使うのは、利用者が「減らしてよい」と言ったときだけで、理由を書く。
- verify.js の指摘を `verifyOk` で残すのは、目で確かめて意図どおりだったときだけ。その図と理由を報告に書く。

## 5-4. 回せない検査があるとき

- Playwright と Chromium が無いと、check.mjs と verify.js の撮影は回らない。入れられないときは、textlint と yomiyasu だけは回し、「はみ出し・文体の撮影・編集画面は確かめていない」と報告に書く。
- yomiyasu が無い、または検査を回せないときは、yomiyasu の §2b（textlint と 5 つの観点で見直す）で代え、回せなかったことを報告に書く。

次は [steps/6-report.md](6-report.md)
