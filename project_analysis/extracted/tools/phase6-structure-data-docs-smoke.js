#!/usr/bin/env node
const { spawnSync } = require('child_process');
const path = require('path');
const target = path.join(__dirname, 'phase8-docs-daily-backend-smoke.js');
const result = spawnSync(process.execPath, [target], { stdio: 'inherit' });
process.exit(result.status || 0);
