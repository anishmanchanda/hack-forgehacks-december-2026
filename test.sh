#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test --test-concurrency=1
