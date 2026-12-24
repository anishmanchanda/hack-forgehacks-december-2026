#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test --test-concurrency=1 test/*.test.js
(cd experiment && node --test test/core.test.js)
