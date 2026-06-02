#!/usr/bin/env sh
cd "$(dirname "$0")/.." || exit 1
php tools/publish-patcher.php
