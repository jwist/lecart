#!/bin/bash
# Build the site and its search index.
#   scripts/build.sh            production build (Google services from hugo.toml)
#   scripts/build.sh poc        prototype build (Google services = local mock)
set -euo pipefail
cd "$(dirname "$0")/../site"
ENV="${1:-production}"
hugo --environment "$ENV" --cleanDestinationDir --minify
uv run --quiet --no-project --with "pagefind[extended]==1.*" python -m pagefind --site public --output-subdir pagefind
