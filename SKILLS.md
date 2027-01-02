# visual-orchestrator が指揮するスキル一式（2027-01-02 更新）

自作 9 スキルはこのリポジトリに入っている。他者作 10 スキル（anatomy・diagram-design・design-to-motion・landing-page-design・motionsites-web-builder・yomiyasu・scipilot-figure・plot-atlas・experiment-atlas・story-atlas）は、台帳 [upstreams.json](upstreams.json) の版を `python3 tools/setup.py` で元の GitHub から取る（使うときに最新を取りに行くことはない）。許可の一覧は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

「主な変更」は目立つ物だけを書く。全部の記録は [CHANGES.md](CHANGES.md) と [visual-orchestrator/CHANGELOG.md](visual-orchestrator/CHANGELOG.md)。

| スキル | 主な変更 | 中身 |
|---|---|---|
| visual-orchestrator | あり（1/2：オフィス・教室・空調・カメラの配置・卓上ロボットの部品 72 種と図 24 種〔indoor-robot.md〕。1/1：説明動画の説明書〔explain-video.md〕。12/31：ブラウザの無い環境での検査と PPTX。12/30：デザインシステムから選ぶトーン〔kit/tones〕。12/22：核の図の配置の見本〔kit/figref〕。12/21：編集できるグラフ。12/20：図の作法と拡大図・上書き保存・器具の絵〔kit/bob〕。12/17：入口を 6 つの手順に分割・核の図の雛形〔kit/corefig〕。12/9：リッチな既定の組〔rich-defaults.md〕、操作できるグラフ 4 種と dataplots の操作版、論文投稿用の図〔profile="paper"〕、図を選ぶ・統計の示し方の決まり。12/4：方針 A・B〔論文紹介・実験結果解説〕、説明文を references/ に分割、索引と検査、README。12/3：3D 小道具 42 種・高画質描画・不足部品は確認・図表の決まり・brain-bio の指揮・部品庫〔k7・k8 の入口の絵を追加。今は 39 件〕） | 指揮役。kit（slides・tones・textlint・terms.json など） |
| slide-patterns | あり（12/21：細部を references/ に分割） | スライドの配置の型（コードは kit/slides） |
| visual-tones | あり（12/30：デザインシステムの色から作った 7 つを足し、11 種に） | トーン（CSS は kit/tones） |
| motion-visual-handbook | あり（12/20：上書き保存。12/21：手順の全文を references/workflow.md へ。12/4：SKILL.md を入口と references/ に分割） | 資料と HTML スライド |
| yomiyasu | あり | 日本語の推敲 |
| feedback-store | 追加（12/4。別スレッドの zip だったものをリポジトリに入れた） | 利用者の直しから学んだ決まりの保管庫。作る前に必ず読む |
| anatomy | 台帳で取る | 立体の模型の図（作例の PDF と明るい版の HTML は除く。build.mjs で組める） |
| diagram-design | 台帳で取る | 構造図 54 種（2026-12-28 の版）（Mermaid・draw.io・Excalidraw・PlantUML の取り込みつき） |
| design-to-motion | 同梱（元が削除済みのため） | 静止デザインを動かして MP4・GIF に |
| landing-page-design | 台帳で取る | LP の構成とコピー |
| motionsites-web-builder | 台帳で取る | 映像つきの LP（examples と media は © MotionSites。リポジトリには入れない） |
| scipilot-figure | 追加（12/9）・台帳で取る | データ図の選び方・論文誌の規格・描いた後の 3 層の検査（kit/dataplots の audit() が visual_qa を呼ぶ） |
| plot-atlas | 追加（12/9）・台帳で取る | 結果の図を言いたいこと（message）で選ぶ型の辞書（図の画像とサイト用のファイルは取らない） |
| experiment-atlas | 追加（12/9）・台帳で取る | 主張ごとの反証条件と対照 |
| story-atlas | 追加（12/9）・台帳で取る | 語りの型（seems → really） |
| anatomy-bio | あり（12/19：臓器の 3D 12 個。12/20：見た目 cinema。12/18：手を物に届かせる。12/4：設計書の分割・README） | 人体・血管の図 |
| bio-micro | あり（12/4：README） | 組織と光の図 |
| brain-bio | 追加（12/3） | 脳の部位と働き・病変の広がり（142 部位の 3D の脳、HuBMAP／Allen、CC BY 4.0） |
| nn-arch | あり（12/3：注意の重みの弧） | AI モデルの構造図（3D の拡張〔弧・板の重ね・語のブロック・挿絵を 3D から直接撮る〕も同梱） |

各スキルの 1 画面の説明は、各フォルダの `README.md`。全ファイルの索引は [visual-orchestrator/references/INDEX.md](visual-orchestrator/references/INDEX.md)。
