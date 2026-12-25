#!/bin/sh
# Serves the page. Nothing to install: it needs only Python 3, and works offline.
set -eu
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "Python 3 is needed to serve the page." >&2; exit 1; }
port="${PORT:-${1:-8000}}"
echo "Mark Twice: http://localhost:$port"
exec python3 -m http.server "$port" --bind 127.0.0.1
