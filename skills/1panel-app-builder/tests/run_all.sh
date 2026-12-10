#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

bash -n scripts/download-icon.sh
bash -n scripts/generate-app.sh
bash -n scripts/validate-app.sh
bash -n tests/test_skills_scripts.sh

bash tests/test_skills_scripts.sh

echo "All skills checks passed."
