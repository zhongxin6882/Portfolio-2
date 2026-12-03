#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:-Etern_Network_Communications_WebP.zip}"
DEST="assets/work/etern-network-communications"

if [[ ! -f "$ARCHIVE" ]]; then
  echo "找不到资源包：$ARCHIVE" >&2
  echo "请先把 Etern_Network_Communications_WebP.zip 上传到仓库根目录，或将路径作为第一个参数传入。" >&2
  exit 1
fi

mkdir -p "$DEST"
unzip -oq "$ARCHIVE" -d "$DEST"

for file in cover.webp $(printf '%02d.webp ' {1..12}); do
  if [[ ! -s "$DEST/$file" ]]; then
    echo "资源缺失：$DEST/$file" >&2
    exit 1
  fi
done

echo "Etern Network Communications 素材已导入：$DEST"
du -sh "$DEST"
