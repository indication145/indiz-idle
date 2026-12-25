#!/bin/bash
# ใส่เลขเวอร์ชันให้ไฟล์ js/css ก่อนขึ้นเว็บ: stamp.sh <โฟลเดอร์เกม> <เวอร์ชัน>
set -euo pipefail
sed -i -E "s/(src|href)=\"((\.\.\/)?[a-z_]+\.(js|css))\"/\1=\"\2?v=$2\"/; s/(name=\"indiz-build\" content=\")\"/\1$2\"/" "$1/index.html" "$1/admin/index.html"
printf %s "$2" > "$1/version.txt"
# ถ้ามีไฟล์ที่ไม่ได้ใส่เลขเหลืออยู่ ให้ deploy ล้ม
! grep -nE '(src|href)="(\.\./)?[a-z_]+\.(js|css)"' "$1/index.html" "$1/admin/index.html"
grep -q "indiz-build\" content=\"$2\"" "$1/index.html"
