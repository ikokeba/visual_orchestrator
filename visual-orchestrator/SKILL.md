---
name: "visual-orchestrator"
description: "LP、静止・動くサムネイル、動画、結果やしくみの説明動画、解説資料とそのインタラクティブ版、スライド／プレゼン（発表資料）、技術図版・ストア画像・告知素材、生体センシングの人体図と組織の図、AI モデルの構造図、数式とグラフを使う解説、論文・概念の紹介、実験結果の説明（プロットを多数付けた要約版と全量版）を、配下のビジュアル系スキルを順に指揮して作るときに使う。資料・スライド・図の依頼の入口で、motion-visual-handbook・slide-patterns などはここから呼ぶ。日本語の文章は必ず yomiyasu で推敲する。"
---

# visual-orchestrator

資料・スライド・図・動画などを、配下のスキルを順に呼んで作る指揮役。自分では絵を描かない。利用者に 1 問ずつ聞いて聞き取りシート（brief.yaml）に残し、骨格を見せて了承をもらい、部品から図を組み、検査を 0 にしてから渡す。日本語の文章は yomiyasu で推敲する。返答は日本語で書く。

## 手順（下の 6 行を返答に写し、済んだ行に印を付ける）

作業の最初に、次の 6 行をそのまま返答に写す（TaskCreate があれば 1 行を 1 タスクにする）。各段では、その行のファイルを 1 つだけ開いて進む。

```
[ ] 1 聞き取り：1 問ずつ聞き、brief.yaml を通す → steps/1-hearing.md
[ ] 2 骨格：絵コンテか下書きを見せ、了承をもらう → steps/2-plan.md
[ ] 3 図：灰色の箱を、部品から組んだ図に置き換える → steps/3-figures.md
[ ] 4 本番：組み立てる。止まったら理由を直す → steps/4-build.md
[ ] 5 検査：注意を 0 にする → steps/5-check.md
[ ] 6 報告：聞き取りの表と結果を渡す → steps/6-report.md
```

各段のファイル：[1-hearing](steps/1-hearing.md)・[2-plan](steps/2-plan.md)・[3-figures](steps/3-figures.md)・[4-build](steps/4-build.md)・[5-check](steps/5-check.md)・[6-report](steps/6-report.md)。コマンドの `kit/` は、このスキルのフォルダの中にある。brief.yaml は原稿と同じ作業フォルダに置く。

## 関所

<HARD-GATE>
- `node kit/brief.mjs brief.yaml` が「通った」と出るまで、骨格も図も本番も作らない。
- 骨格を見せて了承をもらい、brief.yaml を `plan.approved: yes | asked` にするまで、本番を組まない（make.py も make.mjs も止まる）。
- 文体・読み手・形・題材を推測で決めない。書くのは、聞いた答え（asked）か依頼文の言葉（user_said）だけ。
- 検査の注意が残るうちは渡さない。`--no-brief` と `--draft` で関所を外すのは、利用者がそう言ったときだけ。
</HARD-GATE>

## こう考えたら止まる

| 頭に浮かんだこと | 代わりにすること |
|---|---|
| 材料から敬体だと分かる | 同じ文を敬体と常体で見せて聞き、asked にする |
| 読み手はたぶん部課長だ | 立場・場・専門度を 1 問ずつ聞く |
| 質問をまとめて 4 つ聞こう | 1 問ずつ聞き、答えを待ってから次を聞く |
| 前に覚えた答えを使えば早い | 推奨として見せるだけ。黙って当てはめない |
| 図は 1 枚の画像で真ん中に置けばよい | 箱・線・文字・挿絵の部品に分けて置く |
| それらしい 3D を作ろう | 見本・部品が無ければ「無い」と書いて聞く |
| 材料の図より自作の方がきれい | 材料の図を使う。使わないなら理由を報告に書く |
| 良さそうな見本を選んで見せよう | 持ち主が印を付けた見本だけを見せる |
| 骨格は飛ばして本番を見せよう | 骨格を見せ、了承をもらってから組む |
| 注意は小さいから残してよい | 0 になるまで直す |

## 配下のスキル（Skill ツールで名前を呼ぶ）

- motion-visual-handbook：資料（HTML）。スライドは kit/slides で組む
- slide-patterns：スライドの配置の型と出典の帯
- visual-tones：見た目のトーンと表現の技
- diagram-design：構造図（流れ・状態・ガントなど）
- anatomy：触れるアイソメの模型
- anatomy-bio：人体・血管・センサーの位置
- brain-bio：脳の部位と病気の広がり
- bio-micro：皮膚の層と光
- nn-arch：AI モデルの層の構造
- landing-page-design → motionsites-web-builder：LP
- design-to-motion：静止デザインを動画にする
- plot-atlas・scipilot-figure：データの図の選び方と検査（描くのは kit/dataplots）
- 器具と小物（CGM・測定器・採血管・プローブなど）の写真のような絵：[kit/bob](kit/bob/README.md)（bob、MIT。人体と臓器は今の 3D のまま）
- experiment-atlas・story-atlas：主張と反証の条件、冒頭の語り
- dataviz：グラフの作法（組み込み）
- yomiyasu：日本語の推敲（必ず通す）
- feedback-store：利用者の直しから学んだ決まり（作る前に読む）

結果やしくみを説明する動画は [references/explain-video.md](references/explain-video.md)（話の組み立てと検査。見た目は visual-tones から選ぶ）。
画面の写しを使う図（番号と枠の印）は [references/screen-figures.md](references/screen-figures.md)。
使い分けは steps/2-plan.md にある。基本の考え方と共通の決まりは [references/common-rules.md](references/common-rules.md)、そのほかの全ファイルは [references/INDEX.md](references/INDEX.md)。

## 報告

最後は steps/6-report.md の形で報告する。聞き取りの表・渡したもの・確かめられなかったことを並べる。
