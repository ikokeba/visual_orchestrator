# visual-tones：資料・スライド・図の見た目のトーンと表現の技

標準・エディトリアル・設計図・手描きと、公開されているデザインシステムの色から作った 7 つのトーンを、資料（handbook）とスライド（kit/slides）に差し込む。人形グラフ・路線図・拡大鏡・図への注記・打ち消し線・蛍光ペンなどの表現の技の部品も持つ。

- **いつ使うか**：資料やスライドの顔（トーン）を選ぶとき、表現の技を使うとき。
- **入口**：[SKILL.md](SKILL.md)。CSS と差し込みは [../visual-orchestrator/kit/tones/](../visual-orchestrator/kit/tones/)。

## 主なファイル

- `SKILL.md` と `references/`。コードは visual-orchestrator の `kit/tones/`（台帳 `systems.json`・`tones.py`・`inject.py`・各 CSS）にある

## 使い方（最小）

トーンは中身・読み手・場から `tones.py pick` で出した 3 つを、聞き取りで推奨つきで選ぶ（迷うときだけ、下書きで違うトーン 3 案の表紙を撮って並べる）。選んだら front matter の `tone:` に書く。差し込みは SKILL.md §3。

## 一緒に使うスキル

[motion-visual-handbook](../motion-visual-handbook/README.md)、[slide-patterns](../slide-patterns/README.md)

## 出典・ライセンス

自作。デザインシステムの色の値の出どころと許可文は [kit/tones/LICENSES.md](../visual-orchestrator/kit/tones/LICENSES.md)。
