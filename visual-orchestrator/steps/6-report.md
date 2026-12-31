# 手順 6　報告：聞き取りの表と結果を渡す

**このファイルを読むとき**：手順 5 の検査が 0 になった後。公開して、利用者に結果を渡すとき。
**次のファイル**：直しを頼まれたら、直す中身に合う手順（図なら [3-figures.md](3-figures.md)、聞き取りの答えが変わるなら [1-hearing.md](1-hearing.md)）。

コマンドの `kit/` は visual-orchestrator のフォルダの中。

## 6-1. 公開する

- Artifact で公開するページの書き方は [../references/common-rules.md](../references/common-rules.md) §3（`<title>` と `<style>` から始める、題は 2〜4 語、動画・画像は `files` で同梱し相対パスで参照）。公開の前に artifact-design スキルを読む。
- スライドも資料も capabilities に `{"artifact":{},"downloads":true}` を渡す（Ctrl+S の上書き保存。新しいページは公開してから宣言、宣言の無い既存のページは宣言してから再公開）。
- **公開中のページを作り直す前に、ページで上書き保存された直しを読み戻す**（`_saved/edits.json`・`_saved/deck.json`。手順は motion-visual-handbook の verify-publish.md §9）。読まずに作り直すと利用者の直しが消える。3D・動く図のページ（`figs/…/index.html` と `data/…`）も `files` で一緒に載せる。
- 資料（hbedit つき）の公開は [../../motion-visual-handbook/references/verify-publish.md](../../motion-visual-handbook/references/verify-publish.md) §9。
- ファイルで渡すもの（MP4・GIF・PNG・PDF・PPTX）は SendUserFile で送る。
- 宣伝やクレジットは入れない。

## 6-2. 報告の形

返答は日本語。結果は、できるだけ図や表で見せる。上から次の順に書く。

1. **聞き取りの表**：次を回した表をそのまま貼る。※ の付いた行（既定か推測）があれば、そう言う。`--no-brief` で組んだときは、ここで「聞き取りシートなしで作った」と書く。

   ```bash
   node kit/brief.mjs brief.yaml --print
   ```

2. **工程ごとに 1〜2 文**：何ができたか、確かめてほしい点、次の一手（選択肢つき）。
3. **渡したもの**：ファイル、公開したページ。
4. **差し替えてほしい点**：仮のリンク、アカウント名、仮置きの数字。
5. **確かめられなかったこと**：Web フォントの実際の読み込み、実機、回せなかった検査。ブラウザなしの検査で確かめたときは、3D・動き・編集画面が未確認だと書く。
6. **残した指摘**：yomiyasu の warn 以上で残した物と理由、`verifyOk` で残した物と理由、利用者の言葉で減らしたリッチな既定の組（`plain` の理由）。
7. **材料の図と自作**：使わなかった材料の図とその理由。部品・見本が無く、了承を得て自作した物（出典の帯にも書いたこと）。
8. **見本との差 3 つ**：手順 5 で核の図を samples/core と見比べて書き出した差と、直したか残したか。
9. **使った部品と自作の表**：部品庫・見本から使った物と、自作した物を 1 行ずつ並べた表（列は「図」「使った部品（無ければ「無い」）」「自作の理由」）。
10. **豊かさの点**：採点表の点と、直した所。
11. **スキルの状態**：使えなかったスキルと、代わりにした方法。

## 6-3. フィードバックを受け取る

- 資料（motion-visual-handbook）の報告には、必ず次の 1 文を添える：「図の右上の「フィードバック」を押してチャットに貼り、評価とコメントを書いて送ってください」。
- 貼られた評価は、handbook の [../../motion-visual-handbook/references/feedback.md](../../motion-visual-handbook/references/feedback.md) の手順で、`node scripts/feedback.mjs save --json items.json` に渡して保存する。教訓がスキルの決まりに足すべきものなら、直す案を示し、了承をもらってから直す。
- 利用者が直した版を見せて「フィードバックとして保存して」と言ったら、[../../feedback-store/SKILL.md](../../feedback-store/SKILL.md) の「足す」の手順で決まりにする。
- 良い例・悪い例の印は、利用者が付けた物だけを記録する。Claude が自分で「良い例」を選んで部品庫や見本に足さない。
- 聞き取りで初めて聞いた答え（ページの幅・図の側・目次の位置など）は、作り終えたときに「次からもこの答えを推奨にするか」を 1 回だけ聞く（[../../motion-visual-handbook/references/interview.md](../../motion-visual-handbook/references/interview.md) の「前に覚えた答えは推奨案にする」）。形・読み手・専門度・文体・型は、覚えても毎回聞く。

## 6-4. チェックリストを閉じる

手順 1 で写した 6 行に、全部印が付いているかを見る。付いていない行があれば、その行のファイルに戻る。

次は [steps/1-hearing.md](1-hearing.md)（次の依頼のとき）
