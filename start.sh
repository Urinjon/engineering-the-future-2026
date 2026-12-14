#!/usr/bin/env sh
# Builds (if needed) and starts Engineering the Future at http://localhost:8080
cd "$(dirname "$0")"
[ -f dist/index.html ] || npm run build
node server/server.mjs
