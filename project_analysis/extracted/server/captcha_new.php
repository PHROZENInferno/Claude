<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
bc_rate_limit('captcha');
bc_require_method('GET');
bc_response(bc_captcha_new(['purpose' => $_GET['purpose'] ?? 'auth']));
