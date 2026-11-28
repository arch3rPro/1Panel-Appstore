#!/bin/bash
set -euo pipefail

APP_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
# The upstream Node image runs the application as node (UID/GID 1000).
# Change only the mount root; keep existing files and their ownership intact.
mkdir -p "$APP_DIR/data/storage"
chown 1000:1000 "$APP_DIR/data/storage"
chmod 750 "$APP_DIR/data/storage"
chmod 600 "$APP_DIR/data/backend.env"
