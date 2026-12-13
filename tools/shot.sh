#!/bin/sh
# Layout check of TK SchoolHub with a fake database (tools/shot.html) at 375, 768, 1280 px. Run from the repo root in Git Bash.
# Prints width / overflow / buttons under 44 px and saves screenshots to tools/shots/ (git-ignored).
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
python -I -m http.server 5182 --bind 127.0.0.1 --directory .. >/dev/null 2>&1 & SRV=$!
sleep 1; mkdir -p tools/shots
for AS in signin staff student; do for W in 375 768 1280; do
  P=$(cygpath -w "${TMP:-/tmp}/hub-shot-$W"); rm -rf "${TMP:-/tmp}/hub-shot-$W"
  U="http://127.0.0.1:5182/THK-Student/tools/frame.html?as=$AS&w=$W"
  timeout 60 "$CH" --headless=new --disable-gpu --user-data-dir="$P" --window-size=1300,1400 --virtual-time-budget=8000 --dump-dom "$U" 2>/dev/null | grep -o '<pre id="out"[^>]*>[^<]*' | sed 's/.*>//'
  timeout 60 "$CH" --headless=new --disable-gpu --user-data-dir="$P" --window-size=1300,1400 --virtual-time-budget=8000 --hide-scrollbars --screenshot="$(cygpath -w "$PWD/tools/shots/$AS-$W.png")" "$U" >/dev/null 2>&1
done; done
kill $SRV
