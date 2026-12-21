# スライド形式（§12）

**このファイルを読むとき**：形が「スライド」「両方」のとき。

**関連**：[draft.md](draft.md)（スライドの下書き）／[interview.md](interview.md)（1b）／[../../slide-patterns/SKILL.md](../../slide-patterns/SKILL.md)／[../../visual-orchestrator/kit/slides/README.md](../../visual-orchestrator/kit/slides/README.md)／[../SKILL.md](../SKILL.md)

## 12. スライド形式（形がスライド・両方のとき）

聞き取りで形（`references/interview.md` の 1b）を聞き、「スライド」「両方」なら、同じ聞き取り・下書き・了承の流れのまま、出力にスライドを足す。部品は visual-orchestrator の `kit/slides/`（書き方は `kit/slides/README.md`）。

```
 聞き取り（形：資料／スライド／両方）─▶ 下書き（資料の節＋スライドの 1 枚ごと）─▶ 了承
   ├─ 資料：source.md ─ build.mjs ─▶ page.html
   └─ スライド：slides.md ─ md2deck.py ─▶ deck.json ─ build.py ─▶ slides.html
        構造・流れ・比べる図 → 型（箱・線・表）、軸のあるグラフ → chart（編集できるグラフ）、3D・写真 → embed・image
```

1. 下書きに、スライドの 1 枚ごとの枠を書く（`references/draft.md`「スライドの下書き」）。割り付けの表には **「型」と「出典」の欄**を足す（型は slide-patterns の 20：根拠の型 scene・case・evidence・figures・flow・matrix・table・pair・zoom・summary・limits と、込んだ図の型 org・squads・kpitree・portfolio・roadmap・swimlane・layers・asistobe・graph、出典は「資料 ／ n ／ 条件」。表紙の次は核の図（`<!-- core -->`）、scene は対象の絵、case は統計の前の個別の例）。表紙は題と `kicker:`（会の名前・日付）だけにし、`sub:`（副題）は書かない。処理の流れ・構造図・比べる図は型で組み、`image`・`embed` は 3D・写真・実データのプロットだけに使う。
2. 了承されたら `slides.md` を書き（front matter の `style:` に、聞き取りで決めた文体を必ず書く。資料と同じ文体）、yomiyasu で推敲してから組み立てる。組み立ては型を使っても使わなくても 1 本：`python3 <orchestrator>/kit/slides/make.py slides.md --out slides.html --tone <資料と同じトーン> --figs figs.js`（slide-patterns [figures-and-motion.md](figures-and-motion.md) §4）。
3. `node <orchestrator>/kit/slides/check.mjs slides.html --out check` で、入りきらない文字・舞台の外・空の枠が 0 になるまで直す。撮影を目で見る。処理の流れ・構造図は、箱・線・挿絵を別々の要素で置き（1 枚の SVG にしない）、各段に挿絵を付ける。図の中の文字の重なりも確かめる。
4. Artifact に載せるときは `capabilities: {"artifact":{},"downloads":true}` を付ける（Ctrl+S で同じ URL の新しい版に上書き保存し、HTML・JSON のダウンロードもできるように）。作り直す前の読み戻しは verify-publish.md §9。3D・動く図のページは `files` で一緒に載せる。
5. 報告では、開くと発表の画面になり、E キー（または「編集」）で編集できること、? で操作の一覧が出ること、保存した HTML を開いて印刷すると PDF にできることを伝える。
6. 両方を作るときは、3D・写真は資料の図を使い回す。データのグラフは、資料の操作版と同じ JSON をスライドでは `chart`（編集できるグラフ）で読む。構造・流れ・比べる図は、スライドでは型で組み直す。数値と言い回しは両方でそろえる。
