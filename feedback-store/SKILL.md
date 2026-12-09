---
name: feedback-store
description: 利用者が直した結果（資料・スライド・図の直し）から学んだ決まりの保管庫。visual-orchestrator・motion-visual-handbook・kit/slides・anatomy-bio・brain-bio・nn-arch・bio-micro・diagram-design などで資料や図を作るとき、作り始める前に必ず読み、範囲の合う決まりに従う。利用者が直した版を見せて「フィードバックとして保存して」と頼んだときは、ここの手順で決まりを足し、新しい zip を渡す。利用者が直接呼ぶスキルではない。
---

# feedback-store（フィードバックの保管庫）

利用者が直した結果は、スキルの作るものと利用者の期待のずれそのもの。ここに、そのずれを**決まり**にして溜め、以後の制作で読む。スキル本体（visual-orchestrator など）とは別のスキルなので、本体を新しい版に入れ替えても、ここに溜めた決まりは消えない。本体のスキルの中（例：handbook の `feedback/`）には書かない。

## 読む（作る前に、毎回）

1. 下の「決まり」から、これから作るもの（`outputs`：資料 doc・スライド slides・図 figure・グラフ plot・3D のページ 3d・挿絵 illust）と、使うスキル（`skills`）、資料の型（`profiles`）に合うものを選ぶ。
2. 「必ず」は守る。「できれば」は、依頼や材料の都合と合わないときだけ外してよい（外したら報告で一言書く）。
3. 依頼の言葉と決まりが食い違うときは、依頼の言葉を優先する。
4. 細かい理由・例・出どころは `RULES.md`。撮影などの写しは `examples/<id>/`。

## 足す（利用者が直した版を見せて、保存を頼んだとき）

1. **直した版を受け取る**：スライドは保存した HTML か「変更の記録（JSON）」、資料は「変更の記録（JSON）」か保存した HTML。チャットに貼られた記録は、ファイルに写す。
2. **ずれを取り出す**：`python3 scripts/fbdiff.py <直した版> --json ずれ.json`。種類ごとのまとめと、くり返し出た直しの一覧が出る。必要なら元の版（作った直後）と並べて撮影し、目で確かめる。
3. **決まりの案を作る**：ずれを、次の資料にも使える 1 文の決まりにする（例：「スライドの表題は、そのページの結論を 1 文で書く」「図の中の名札は 3 つまで」）。1 回きりの直し（その資料の事情・誤字）は決まりにしない。決まりごとに、理由（何を直したか）と、直す前と後の例を 1 つ付ける。数字は直した値から取る（例：文字を 20px から 24px に上げた → 「本文の文字は 24px 以上」）。
4. **どう残すかを聞く**（決まりの案ごとに、AskUserQuestion で 1 問。4 案ずつ）：
   - 問い：「この直しを、どう残しますか？」＋決まりの案の 1 文と、もとになった直しの例
   - 選択肢：「すべての資料・図で守る（推奨の範囲を書く）」「この種類（スライドだけ／資料だけ／この型だけ など）で守る」「この資料だけの直し（残さない）」。文言を直したいときは「その他」に書いてもらう。
   - 強さ（必ず／できれば）が案から決まらないときは、同じ呼び出しで聞く。
   - 既にある決まりと食い違うときは、「新しい方に置き換える／両方残す（範囲を分ける）／残さない」を聞く。
5. **保存する**：
   ```bash
   python3 scripts/fbstore.py work                 # 入っている最新の保管庫を /home/claude/fb-work に写す（ここに足す）
   python3 scripts/fbstore.py add --root /home/claude/fb-work --json new_rules.json
   python3 scripts/fbstore.py retire --root /home/claude/fb-work --id F-0003 --by F-0007   # 置き換えたとき
   python3 scripts/fbstore.py pack --root /home/claude/fb-work --out /home/claude/dist      # feedback-store.zip（版は決まりの中身から決まる）
   ```
   `new_rules.json` の形は `scripts/fbstore.py` の先頭。撮影などを残すときは `attach` に書く。
6. **渡す**：feedback-store.zip を送り、「Claude の設定のスキルで、feedback-store をこの zip に入れ替えてください。次の会話から効きます」と伝える。今の会話では、足した決まりをすぐに使う。
7. 文章（決まりの 1 文・理由）は yomiyasu で推敲してから保存する。

注意
- 利用者の名前・社名・資料の中身（数値や機密）を、決まりや例にそのまま書かない。例は、ずれが分かる最小の抜き出しにする。
- 決まりが 60 件を超えたら、似た決まりをまとめる案を出し、了承を得て `retire` と `add` で整理する。
- zip は、visual-orchestrator のリリース（フルセット）に入れない。入れると、溜めた決まりを空の版で上書きしてしまう。

## ローカル（Claude Code）で足す・共有する・取り込む

リポジトリの `feedback-store/` が正。`~/.claude/skills/feedback-store` は、そこから配られる写し（直接は足さない）。

```bash
python3 feedback-store/scripts/fbstore.py sync            # 先に最新を取り込む（衝突は自動で解く）
python3 feedback-store/scripts/fbstore.py add --json new_rules.json   # 「足す」の手順 5 と同じ。作業の場所は feedback-store/ そのもの（work は要らない）
python3 feedback-store/scripts/fbstore.py check           # 形・重複・生成物の検査
python3 feedback-store/scripts/fbstore.py push            # ブランチを切って push し、PR を作る（main には入れない）
python3 feedback-store/scripts/fbstore.py sync --install  # PR のマージ後。取り込んで ~/.claude/skills に導入する
python3 feedback-store/scripts/fbstore.py import <zip か フォルダ>   # claude.ai で足した zip や、導入先の決まりを、本文で重複を除いて足す
```

競合を避ける仕組み
- 決まり 1 件 = `rules/<id>.json` の 1 ファイル。別の端末で同時に足しても、別のファイルなので衝突しない。
- id は `F-<日付>-<本文のハッシュ 6 桁>`。連番にしないので、別の端末で同じ番号がぶつからない。同じ本文は、足すときも取り込むときも重複として飛ばす。
- 版（`VERSION`）は決まりの中身から決まる。`SKILL.md` の「決まり」・`RULES.md`・`VERSION` は作り直せる生成物で、衝突したら `sync` が作り直しで解く。
- `push` は `feedback-store/` だけをコミットする。自動マージはしない。PR 上で `check` が走る。
- `setup.py` の導入は、導入先にだけある決まりがあると feedback-store を上書きしない（先に `import` する。捨てるなら `--force-feedback`）。

claude.ai 側との往復：claude.ai で足して受け取った zip は `import` で取り込み、`push` で共有する。claude.ai に渡すときは `pack` の zip。

## 決まり

<!-- RULES:BEGIN（fbstore.py render が書く。手で直さない） -->

有効な決まり：2 件（版 2026.12.09-470f3f）。範囲が合うものだけを使う。「必ず」は守る。「できれば」は、依頼や資料の都合と合わないときは外してよい（外したら報告で一言）。


### すべて

- **F-20261209-34300d**［必ず・すべて］資料・スライド・図は、最初からリッチな形で作る。入口のヒーロー（3D か模型）、動く図、操作できる図、NHK 風の 3D を既定で入れ、印刷・PDF 用の静止画を必ず添える。豊かにするのは絵・動き・操作で、文字は増やさない。（例：「静止の図と表が中心。3D と動きは頼まれたときだけ」→「表紙の次に 3D の入口、章ごとに動く図、データは操作版、印刷には静止画」）

### 図・グラフ

- **F-0001**［必ず・図・グラフ］色で系列を分け、線の太さや線種で別の量も分ける折れ線は、線の端の名札だけに頼らず、空いた所に凡例（色と線種の対応）を必ず置く。重なる系列は破線にし、凡例にも破線で示す。（例：「線の端の名札だけ」→「凡例（色と線種の対応）を置く」）

<!-- RULES:END -->
