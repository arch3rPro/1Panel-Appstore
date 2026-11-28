#!/bin/bash
set -euo pipefail

APP_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
bash "$APP_DIR/scripts/init.sh"
