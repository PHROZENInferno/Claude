<?php
/** r00150 SQL Admin Info JSON. Keine HTML-Abhängigkeit, direkt als Dashboard-Feed nutzbar. */
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
if (!bc_is_local_request() && !empty($GLOBALS['BC_CONFIG']['production'])) {
    bc_error('Admin info disabled in production', 403);
}
if (bc_sql_enabled()) bc_response(bc_sql_info_report());
bc_response(bc_info_report());
