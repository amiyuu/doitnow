#!/bin/bash
# 確認用ページ（https://amiyuu.github.io/doitnow/beta/）に、今の版をコピーする。
# 本番（ルート）は変えない。確認用は保存の名前に beta- が付くので、本番の記録も変わらない。
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p beta
for f in index.html logic.js manifest.webmanifest; do
  [ -f "$f" ] && cp "$f" beta/
done
if [ -d icons ]; then rm -rf beta/icons && cp -R icons beta/icons; fi
echo "beta/ を更新しました"
