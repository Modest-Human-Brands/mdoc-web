#!/bin/sh
set -eu

TARGET="${MDOC_CONFIG_PATH:-/usr/share/nginx/html/config.js}"

js_string() {
  printf '%s' "$1" | tr -d '\r\n' | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/</\\u003c/g'
}

cat > "$TARGET" <<EOF
window.__MDOC_CONFIG__ = {
  apiBaseUrl: "$(js_string "${VITE_MDOC_WEB_API_URL:-}")",
  siteUrl: "$(js_string "${VITE_MDOC_WEB_SITE_URL:-}")",
}
EOF

echo "runtime-config: wrote $TARGET"
