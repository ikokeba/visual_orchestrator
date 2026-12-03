#!/bin/bash
# usage: shoot.sh dir [--set json] [--size WxH] [--anchors a,b]
K=/mnt/project-files/skill-fixes/work/visual-orchestrator/kit
D=$1; shift
python3 /tmp/robot-3d/build_hq.py /tmp/robot-3d/$D/def.json /tmp/robot-3d/$D/site ${SUN:+--sun $SUN} >/tmp/robot-3d/$D/build.log 2>&1 || { cat /tmp/robot-3d/$D/build.log; exit 1; }
cd /tmp/robot-3d && node /tmp/robot-3d/illust.mjs $D/site/index.html --out $D/shot "$@"
