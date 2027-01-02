# 図の種類の一覧（figkit・diagram-design・anatomy）

**このファイルを読むとき**：下書きの図の指定で、figkit・diagram-design・anatomy のどの部品を使うか選ぶとき。

**関連**：[figures-and-motion.md](figures-and-motion.md)（figkit の関数）／[external-skills.md](external-skills.md)／[draft.md](draft.md)／[../SKILL.md](../SKILL.md)

下書き（`references/draft.md`）で図を指定するときは、この一覧から「スキル・種類」を選んで書く。

## 使い分けの原則

| 伝えたいこと | 担当 | 理由 |
|---|---|---|
| ページの中で計算した値（曲線・分布・区間・予定と実績） | figkit | 値をその場で計算して描ける。テーマで色が変わる。矢印の粒などの動きが自動で付く |
| 関係・順序・規則・担当・循環・位置づけ（構造） | diagram-design | 1枚で主張を言い切る、編集的な構造図。注釈と強調色（1〜2か所）で読ませる |
| 1枚で主張を言い切るグラフ（注釈つきの棒・内訳の積み上げ・散布など） | diagram-design | 注釈と強調が主役のグラフ。値は書き込む（ページ内では計算しない） |
| 空間・時間・因果を触って体感させる（現象） | anatomy | 本物の機械や砂盤に見立てた模型。動かして読む |

- 迷ったら、構造（何がどうつながり、どの順か）なら diagram-design、現象（どこで・どう見え・動くと何が起きるか）なら anatomy、計算した数値なら figkit。
- 1つの概念を「規則は diagram-design、それが生む現象は anatomy」の組で見せると効く。読む順は図→模型。

## 挿絵（スキル群で作った絵を、箱や段に添える）

文字で説明を足す代わりに、絵で語る（visual-orchestrator の `references/writing.md`）。人体とセンサー・車室とカメラ（scene3d＋anatomy-bio）、皮膚と光（bio-micro）、AI モデル（nn-arch）の絵は、共通の型（背景なし・名札なし・点つき）で作る：visual-orchestrator の `kit/illust.md`。生体信号の模式の波形は `kit/biosig.js`。資料には画像の図として貼り、出典の文を図の下に出す。

## figkit（このスキルの図の部品）

figkit は、このスキルに同梱した小さな作図の部品集。`assets/handbook.template.html` に組み込まれていて、`figs.js` から呼ぶだけで使える。

- 描き方：SVG（一部は canvas）で、その場で値を計算して描く。
- 色：ページのトークン（紺・ワイン・緑）を使う。
- 自動で付くもの：図番号、出現アニメ、矢印に沿って流れる粒、折れ線をなぞる点、箱の順次点灯。いずれも画面に入っているときだけ動く。

| 部品 | 描くもの | 向く場面 |
|---|---|---|
| `chain(items, label, {arrows})` | 横に並ぶ箱と矢印 | 処理の流れ・手順・時刻の積み重ね（4〜6段） |
| `flow(items, H, label)` | 立体のブロックと演算の矢印 | データ・配列の形が変わっていく様子 |
| `stackV(layers, label, {add})` | 縦に積んだ層と迂回線 | 層構造・残差のつながり |
| `lineChart({xr, yr, xt, yt, series, add, legend})` | 折れ線（複数系列・基準線。series の name で凡例） | 数値の推移・式から計算した曲線 |
| `heat(x, y, M, cell, colFn)` | 行列の濃淡 | 相関・重み・条件×条件の表 |
| `spark(...)` | 小さな波形 | 入出力の見本 |
| `mkCanvas(高さ, draw)` ＋ `o.anim` | canvas の描画と動き | 処理そのものの様子（走査・ノイズ・軌跡） |
| `barH(label, rows, {max, unit, tick})` | 横棒（見出し行つき） | 計測値の比較・前後比較 |
| `ciDots(label, rows, {lo, hi, ref, fmt})` | 平均の点と区間の横線 | 条件ごとの比較（区間が重なるかを見せる） |
| `hist(label, counts, {bins, hi, mark})` | 度数分布の縦棒と基準線 | 分布としきい値の関係 |
| `scatter({xr, yr, xt, yt, groups, diag})` | 散布図（色＋形、凡例つき） | 2 つの量の関係・真の値と推定 |
| `legend(x, y, items)` / `mark(shape, …)` | 凡例と印 | 系列が 2 つ以上ある図には必ず付ける |
| `multiples(cells)` | 小さい図の横並び | 同じ軸で 2〜4 個の条件を比べる |
| `stepCtl({steps, onChange})` / `toggleCtl(ラベル, fn)` | 段を選ぶつまみ・入切のボタン | 段階を追って見せる図・条件の切り替え |
| `planActual({from, to, today, rows})` | 予定（点線）と実績（状態の色）の横棒・今日の線 | 進捗報告の予定と実績 |
| `S`・`T`・`B`・`A`・`L`・`C` | 外枠・文字・箱・矢印・線・円 | 上の部品で足りない図を手で組む |

## diagram-design（54種類）

diagram-design は、`references/type-*.md` に54種類の図を持つ（台帳の版 987b526。2026-12-28）。下の表は、よく使う物を選んだ一覧。載せていない種類は末尾に名前を挙げる。どの図にも約束がある：直角の線・強調色は1〜2か所・1枚に9個まで。作る前に、そのスキルの該当リファレンスを読む。

### 構造・つながり

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| architecture | 部品とつながり（入れ子の範囲つき） | explainer・proposal |
| architecture-delta | 変更前と変更後の構成と、変更点の一覧 | proposal・postmortem |
| high-level | 全体構成の俯瞰 | explainer・meeting |
| deployment | 動く場所（ゾーン・ホスト・ポート） | explainer・runbook |
| dependency | 依存関係（合流・循環を含む） | explainer・research |
| layers | 積み重なった抽象の層 | explainer・learning |
| nested | 入れ子の範囲・包含 | explainer |
| tree | 親子の分解 | explainer・learning |
| org-chart | 人・役割の指揮・報告の系統 | explainer・meeting |
| er / db-schema / uml-class | データの実体と関係・テーブル定義・クラス | explainer |
| data-flow / process | 役割ごとのデータの流れ・工程 | explainer・runbook |
| medallion / dp-integration / dp-security-matrix / it-state | データ基盤の層・連携・権限・現状構成 | explainer・proposal |

### 順序・振る舞い

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| flowchart | 分岐のある判断の流れ | runbook・explainer・meeting |
| sequence | 時刻順のやり取り（登場者ごとの縦線） | explainer・postmortem |
| state | 状態と遷移・条件 | explainer |
| swimlane | 担当をまたぐ手順と受け渡し | runbook・proposal |
| **loop** | **循環・自己強化（最後の段が最初に戻り、中心にたまるものがある）** | **explainer・postmortem・learning・meeting** |
| journey / service-blueprint | 利用者の行動と気持ち・裏側の仕組み | proposal・research |

**loop を使う場面**
- 判断のサイクル（見る→判断→動く→見る）。
- 悪循環・好循環（遅れが遅れを呼ぶ、など）。
- 繰り返して育つ仕組み（計測→調整→計測）。

loop は段の数を4〜6にする。最後の段から最初の段へ戻る矢印と、中心の「たまるもの」（状態・在庫・信頼など）を必ず描く。振り返りでは、原因の連鎖が循環しているときに fishbone の代わりに使う。

### 時間・計画

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| timeline | 時点に置いた出来事 | postmortem・status・meeting |
| gantt | 期間を持つ作業と段階 | status・proposal |
| kanban | 状態ごとの作業と滞留 | status |
| story-map | 骨格の流れとリリースの区切り | proposal |

### 量と比較（編集的なグラフ）

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| bar | 項目ごとの量の比較 | research・status・meeting |
| line | 推移・2時点の変化（slope）・分布（ridgeline）・順位の推移（bump） | research・status |
| scatter | 2変数の相関（bubble・beeswarm を含む） | research |
| heatmap | 行×列の値の濃淡 | research・explainer |
| waterfall | 始まりから終わりへの内訳の積み上げ | research・postmortem・status |
| treemap | 全体に占める割合 | research・meeting |
| sankey | 段階をまたぐ量の分かれと合流 | research・explainer |
| pyramid | 階層の順位・ファネルの目減り | explainer・proposal |
| radar / polar | 3〜5基準の採点・周期的な量 | proposal・research |

### 位置づけ・分析

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| quadrant | 2軸での位置づけ・優先順位 | proposal・meeting |
| venn | 集合の重なり | explainer・proposal |
| fishbone | 1つの結果の原因の分類 | postmortem |
| wardley | 価値の連鎖と成熟度 | proposal |

### 空間・物

| 種類（type） | 描くもの | 向く型 |
|---|---|---|
| exploded | 1つの物を軸に沿って分解した図 | explainer |
| axonometric-plan | 床・敷地を斜め上から見た平面図 | explainer・proposal |

表に載せていない種類（9 つ）：event-modeling・git-graph・packet-structure・procedure-chart・requirement-traceability・sbgn・schedule-network・steps・unit-grid。使うときは、そのスキルの `references/type-<名前>.md` を読む。

diagram-design の図は、そのスキルの animation の約束（線のなぞり・段の順次点灯）で**動かすのが既定**（2026-12-09。[rich-defaults.md](../../visual-orchestrator/references/rich-defaults.md)）。動きは順序・因果・変化を運ぶ所に付け、`prefers-reduced-motion` と印刷では最後の姿で止める。静止にするのは、利用者が言ったときと、動きが意味を持たない図（一覧の表・凡例だけの図）だけ。

## anatomy（触れる模型）

anatomy は、概念を「本物の機械・道具・砂盤」に見立てた模型で見せる。大きさは3段階で、作る前に [external-skills.md §11.2](external-skills.md) の3パターンで枚数を聞く。

| 大きさ | 中身 | 目安 |
|---|---|---|
| Figure | 1つの仕組み、40〜80部品、2D（SVG）＋WebGL 1層まで | 30分〜1時間 |
| Hero | 密な物、80〜150部品、WebGL 数層か 3D 1つ | 2〜4時間 |
| 3D（回転台） | 真の3Dで回して見る（ベータ） | 監査込みで +15〜20分 |

**見立ての型**（同梱の例と、ECHELON の砂盤シリーズから）
- **砂盤・ジオラマ**：地形と駒の配置で、視線・遮蔽・移動を見せる（迫撃砲・躍進・装甲車）。
- **並べた盤**：同じ場面を条件違いで横に並べ、同時に動かす（階層ごとの地図・拠点確保の前後）。
- **計器・試験台**：ダイヤル・ばね・針で、数値の関係を見せる（dial-indicator・test-rig）。
- **分解する機械**：部品を持ち上げて、構成と損傷を見せる（raptor-engine）。
- **WebGL の現象**：波・光・煙など連続した現象を見せる（ripple-tank）。

下書きでは、模型ごとに次を書く。
- 何に見立てるか
- 動く部分
- 読み手の操作（なぞる・タップ）
- 読み取り（右下に出る数値）
- 大きさ
