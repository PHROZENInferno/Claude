<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
bc_rate_limit('captcha');
bc_require_method('POST');
bc_response(bc_captcha_verify_payload(bc_json_input(), true));
