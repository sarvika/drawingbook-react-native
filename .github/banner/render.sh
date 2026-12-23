#!/bin/sh
# Renders banner.html to banner.png (2x) and social-preview.png (1x) with headless Chrome.
# CHROME defaults to Chrome's path on macOS; on Linux set it, for example CHROME=google-chrome ./render.sh
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
render() {
  "$CHROME" --headless --disable-gpu --hide-scrollbars --virtual-time-budget=5000 \
    --window-size=1280,640 --force-device-scale-factor="$1" --screenshot="$PWD/$2" "file://$PWD/banner.html"
}
render 2 banner.png
render 1 social-preview.png
