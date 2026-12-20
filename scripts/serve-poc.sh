#!/bin/bash
# Prototype: build with the mock settings, then serve public/ on http://localhost:8090
set -euo pipefail
cd "$(dirname "$0")"
./build.sh poc
cd ../site/public
exec node ../../scripts/serve.mjs 8090
