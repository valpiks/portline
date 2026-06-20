#!/usr/bin/env bash
set -euo pipefail

APP_PATH="/Applications/Portline.app"

sudo xattr -rd com.apple.quarantine "$APP_PATH"
sudo chmod -R 755 "$APP_PATH"
