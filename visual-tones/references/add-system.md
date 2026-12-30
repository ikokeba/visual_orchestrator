# visual-tones：デザインシステムを 1 つ足す（§6）

**このファイルを読むとき**：台帳 `visual-orchestrator/kit/tones/systems.json` に、新しいデザインシステムを足すとき、今あるものの色を配布元の新しい版に合わせるとき。

**関連**：[../SKILL.md](../SKILL.md)（§6）／[../../visual-orchestrator/kit/tones/LICENSES.md](../../visual-orchestrator/kit/tones/LICENSES.md)

## 手順

1. 使用条件を、配布物の LICENSE で確かめる。MIT・Apache-2.0・CC0・CC BY なら使える。色の再利用や、目的外の利用を断っているものは入れない（コードが MIT でも、サイトの規約で断っていることがある）。
2. `systems.json` の近い区画（`dads` など）を写し、名前・出どころ・合う内容・形を書く。色は 11 個の役目に、**配布元の変数名だけ**を書く。
3. `tones.py pull <名前>` が、配布元から色の値を入れる（npm が要る）。
4. `tones.py build` で CSS を作り、`tones.py check` が 0 件になるまで色の段を選び直す（文字のコントラスト比 4.5:1 以上、主と強調の OKLab 色差 0.10 以上。1 型・2 型の色覚の近似でも）。
5. 資料とスライドを明暗で撮り、§8 で確かめる。`LICENSES.md` に 1 行足す。
6. 台帳の 1 行を利用者に見せ、了承を得てから入れる。
