入口の挿絵（S1）の 3D 版。作り直し：three@0.160.0 を npm pack で展開して three/ に置く（node_modules は入れない）→
  DSF=4 SUN="-1.2,3.0,2.0" ./shoot.sh k8 --size 2000x1250 --set '{"az":35,"el":20}' --anchors car,pin   （k9: SUN="-1.6,3.2,2.2" az -32 el 30、k12: az -35 el 20 --crop 0,0,1,0.56）
各 kN/make_def.py が定義（def.json）を書く。小道具は props_extra.js、build_hq.py が影・環境光・色調を足す。許可：外部の 3D モデルは不使用、three.js は MIT。
