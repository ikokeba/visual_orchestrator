k2・k5・k10 の入口の絵 v5（A：NHK 風）。
作り方：three@0.160.0（npm pack three@0.160.0 を展開した package/）を <作業>/three に置き、各論文の make_data を <作業>/<k>.json に実行し（k2 は k2/k2data.py）、
  bash make_final.sh <k2|k5|k10> <作業フォルダ>
→ entry-v5/<k>/<k>_s1.png（1400×800）と <k>_s1n.png（600×1060）。
共通：nhk_lib.js（ブルーム 0.42＝v4 の約半分・しきい値 0.24、X 線風の材質、光の粒・管、名札）、nhk.css、build_site.sh、shoot.mjs、run.sh（確認用に撮るだけ）。
