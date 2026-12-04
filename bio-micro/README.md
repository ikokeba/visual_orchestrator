# bio-micro：組織と光（PPG・SpO2・rPPG）を断面と光子の道で見せる

指先の SpO2、手首の PPG、顔の rPPG を、皮膚の層・血色素・メラニンの吸収と、計算した光の通り道で見せる。操作ページ（注記・解説ツアー・波形・校正の曲線）を作る。

- **いつ使うか**：皮膚の層と光の通り道、PPG・rPPG・SpO2 の仕組みを図にするとき。全身の図は anatomy-bio。
- **入口**：[SKILL.md](SKILL.md)

## 主なファイル

- `scripts/build_page.py`：ページの組み立て（`copy.json` を差し込む）
- `scripts/mc.py`：光子のモンテカルロ計算
- `scripts/export_micro.py`：静止画
- [LICENSES.md](LICENSES.md)

## 使い方（最小）

```bash
cd bio-micro/scripts && python3 build_page.py --modes face --title 題   # 依頼の題材だけ
```

## 一緒に使うスキル

[anatomy-bio](../anatomy-bio/README.md)、[visual-orchestrator](../visual-orchestrator/README.md)（入口の挿絵 `kit/illust.md`）

## 出典・ライセンス

計算と素材の出典は [LICENSES.md](LICENSES.md)。
