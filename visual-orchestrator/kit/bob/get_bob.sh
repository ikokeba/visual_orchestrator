#!/bin/sh
# bob（形を作り、光の通り道を計算して描く道具。MIT）を取ってくる。版と指紋は固定し、合わなければ止める。
# 使い方: sh get_bob.sh [置く場所]（既定は ~/.local/bin/bob）
set -eu
VER=v0.1.9
SHA=2be37de18483e1bb33d3e5256698207c286d5d75ef07cc548508a49b7e645fb5
DEST=${1:-$HOME/.local/bin/bob}
if [ -x "$DEST" ] && echo "$SHA  $DEST" | sha256sum -c - >/dev/null 2>&1; then echo "bob $VER は入っています: $DEST"; exit 0; fi
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ;;
  *) echo "bob は 64 ビットの Linux でだけ動きます（Mac は Docker、Windows は WSL の中で使う）"; exit 1 ;;
esac
mkdir -p "$(dirname "$DEST")"; TMP=$(mktemp)
curl -fsSL -o "$TMP" "https://github.com/bndrwe/bob/releases/download/$VER/bob-linux-x86_64"
echo "$SHA  $TMP" | sha256sum -c - >/dev/null || { echo "指紋が合いません。取り込みを止めます"; rm -f "$TMP"; exit 1; }
mv "$TMP" "$DEST"; chmod +x "$DEST"; echo "bob $VER を入れました: $DEST"
