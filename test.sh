#!/bin/sh
# Runs every automated test. Nothing to install: the tests use only Node.js.
set -eu
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js 22 or later is needed to run the tests." >&2; exit 1; }
node --test --test-concurrency=1 test/*.test.js
(cd experiment && node --test test/core.test.js)
