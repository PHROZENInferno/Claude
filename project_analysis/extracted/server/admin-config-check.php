<?php
/**
 * Admin Config Check for BudCatcher.
 * Uses the same shared helper as api.php and never prints secrets.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/admin_auth.php';
echo json_encode(bc_admin_public_config_report(__DIR__), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
