<?php
/**
 * Server-side Cannabis-Captcha for auth/account anti-bot protection.
 * PHP creates the task, stores the solution in the PHP session, renders SVG,
 * and validates answers server-side. No client-side answer is trusted.
 */
declare(strict_types=1);

function bc_captcha_store(): array
{
    if (session_status() !== PHP_SESSION_ACTIVE && function_exists('bc_session_start')) bc_session_start();
    if (!isset($_SESSION['bc_captcha']) || !is_array($_SESSION['bc_captcha'])) $_SESSION['bc_captcha'] = [];
    return $_SESSION['bc_captcha'];
}

function bc_captcha_prune(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE && function_exists('bc_session_start')) bc_session_start();
    if (!isset($_SESSION['bc_captcha']) || !is_array($_SESSION['bc_captcha'])) { $_SESSION['bc_captcha'] = []; return; }
    $now = time();
    foreach ($_SESSION['bc_captcha'] as $id => $row) {
        if (!is_array($row) || (int)($row['expires'] ?? 0) < $now) unset($_SESSION['bc_captcha'][$id]);
    }
    if (!isset($_SESSION['bc_captcha_tokens']) || !is_array($_SESSION['bc_captcha_tokens'])) $_SESSION['bc_captcha_tokens'] = [];
    foreach ($_SESSION['bc_captcha_tokens'] as $token => $row) {
        if (!is_array($row) || (int)($row['expires'] ?? 0) < $now) unset($_SESSION['bc_captcha_tokens'][$token]);
    }
}

function bc_captcha_tasks(): array
{
    return [
        'leaves' => ['label' => 'Cannabis-Blätter', 'question' => 'Wie viele Cannabis-Blätter siehst du?', 'asset' => 'cannabis-leaf.svg', 'min' => 2, 'max' => 5],
        'buds' => ['label' => 'Blüten', 'question' => 'Wie viele Blüten siehst du?', 'asset' => 'cannabis-bud.svg', 'min' => 2, 'max' => 5],
        'trichomes' => ['label' => 'Trichome', 'question' => 'Wie viele Trichome siehst du?', 'asset' => 'trichome.svg', 'min' => 3, 'max' => 7],
        'fingers' => ['label' => 'Blattfinger', 'question' => 'Wie viele Blattfinger sind markiert?', 'asset' => 'leaf-fingers.svg', 'min' => 3, 'max' => 7],
    ];
}

function bc_captcha_safe_purpose(string $purpose): string
{
    $purpose = strtolower(bc_clean_string($purpose, 40));
    return preg_replace('/[^a-z0-9_-]/', '', $purpose) ?: 'auth';
}

function bc_captcha_public_url(string $path): string
{
    $script = (string)($_SERVER['SCRIPT_NAME'] ?? 'server/api.php');
    $base = rtrim(str_replace('\\', '/', dirname($script)), '/');
    if ($base === '.' || $base === '/') $base = '';
    return $base . '/api.php' . $path;
}

function bc_captcha_new(array $payload = []): array
{
    bc_captcha_prune();
    $purpose = bc_captcha_safe_purpose((string)($payload['purpose'] ?? $_GET['purpose'] ?? 'auth'));
    $tasks = bc_captcha_tasks();
    $keys = array_keys($tasks);
    $key = $keys[random_int(0, count($keys) - 1)];
    $task = $tasks[$key];
    $answer = random_int((int)$task['min'], (int)$task['max']);
    $id = 'cap_' . bc_random_hex(16);
    $expires = time() + 300;
    $_SESSION['bc_captcha'][$id] = [
        'id' => $id,
        'purpose' => $purpose,
        'type' => $key,
        'answer_hash' => password_hash((string)$answer, PASSWORD_DEFAULT),
        'answer' => $answer,
        'question' => $task['question'],
        'asset' => $task['asset'],
        'expires' => $expires,
        'tries' => 0,
        'created' => time(),
    ];
    return [
        'ok' => true,
        'captchaId' => $id,
        'purpose' => $purpose,
        'question' => $task['question'],
        'expiresAt' => $expires * 1000,
        'renderUrl' => bc_captcha_public_url('/api/captcha/render?id=' . rawurlencode($id) . '&v=' . rawurlencode((string)($GLOBALS['BC_CONFIG']['api_version'] ?? time()))),
    ];
}

function bc_captcha_svg_shape(string $type, int $x, int $y, int $size, int $rot, string $color): string
{
    $cx = $x + $size / 2;
    $cy = $y + $size / 2;
    if ($type === 'buds') {
        return '<g transform="translate('.$cx.' '.$cy.') rotate('.$rot.') scale('.($size/64).')"><ellipse cx="0" cy="4" rx="18" ry="27" fill="'.$color.'" opacity=".92"/><ellipse cx="-10" cy="-8" rx="11" ry="18" fill="#9cffac" opacity=".65"/><ellipse cx="10" cy="-7" rx="10" ry="17" fill="#6cff8f" opacity=".55"/><path d="M-9 26 C-4 10 5 0 14 -22" stroke="#f5ffd7" stroke-width="3" fill="none" opacity=".62"/></g>';
    }
    if ($type === 'trichomes') {
        return '<g transform="translate('.$cx.' '.$cy.') rotate('.$rot.') scale('.($size/64).')"><line x1="0" y1="21" x2="0" y2="-12" stroke="#d8fff1" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-22" r="13" fill="#eaffff" opacity=".9"/><circle cx="-4" cy="-26" r="4" fill="#ffffff" opacity=".9"/></g>';
    }
    if ($type === 'fingers') {
        $out = '<g transform="translate('.$cx.' '.$cy.') rotate('.$rot.') scale('.($size/78).')" fill="'.$color.'" stroke="#d7ffe0" stroke-width="1.2" opacity=".95">';
        for ($i=-3; $i<=3; $i++) {
            $a = -90 + $i * 18;
            $out .= '<ellipse cx="0" cy="-22" rx="7" ry="28" transform="rotate('.$a.')"/>';
        }
        return $out.'<circle cx="0" cy="7" r="5" fill="#d7ffe0"/></g>';
    }
    $out = '<g transform="translate('.$cx.' '.$cy.') rotate('.$rot.') scale('.($size/76).')" fill="'.$color.'" stroke="#d7ffe0" stroke-width="1" opacity=".95">';
    for ($i=-3; $i<=3; $i++) {
        $a = $i * 22;
        $out .= '<ellipse cx="0" cy="-23" rx="8" ry="31" transform="rotate('.$a.')"/>';
    }
    return $out.'<path d="M0 12 C-2 27 -7 38 -16 48" stroke="#d7ffe0" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
}

function bc_captcha_render(string $id = ''): never
{
    bc_captcha_prune();
    $id = bc_clean_string($id !== '' ? $id : ($_GET['id'] ?? ''), 80);
    $row = $_SESSION['bc_captcha'][$id] ?? null;
    if (!is_array($row)) {
        http_response_code(404);
        header('Content-Type: image/svg+xml; charset=utf-8');
        echo '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 160"><rect width="360" height="160" fill="#08100d"/><text x="180" y="82" fill="#ff6d7b" text-anchor="middle" font-family="Arial" font-size="16">Captcha abgelaufen</text></svg>';
        exit;
    }
    $type = (string)($row['type'] ?? 'leaves');
    $answer = max(1, min(9, (int)($row['answer'] ?? 3)));
    $noise = random_int(2, 5);
    $colors = ['#74ff9d', '#48df78', '#9cffac', '#31b861'];
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 160" role="img" aria-label="BCBSDC Captcha"><defs><radialGradient id="bg" cx="50%" cy="30%"><stop offset="0" stop-color="#173d2a"/><stop offset="1" stop-color="#07100d"/></radialGradient></defs><rect width="360" height="160" fill="url(#bg)"/><rect x="8" y="8" width="344" height="144" rx="18" fill="none" stroke="#2c5140" stroke-width="2"/><g opacity=".18">';
    for ($i=0; $i<$noise; $i++) $svg .= '<circle cx="'.random_int(20,340).'" cy="'.random_int(18,142).'" r="'.random_int(8,20).'" fill="#74ff9d"/>';
    $svg .= '</g>';
    $slots = [[36,38],[96,28],[158,42],[222,30],[286,42],[70,88],[132,96],[200,88],[270,92]];
    shuffle($slots);
    for ($i=0; $i<$answer; $i++) {
        [$x,$y] = $slots[$i];
        $svg .= bc_captcha_svg_shape($type, $x, $y, random_int(36,54), random_int(-24,24), $colors[array_rand($colors)]);
    }
    $svg .= '<path d="M18 130 C80 111 146 148 221 124 S306 117 342 134" stroke="#7bd5ff" stroke-width="2" fill="none" opacity=".22"/><text x="180" y="147" fill="#94b8a4" text-anchor="middle" font-family="Arial" font-size="11">Cannabis Captcha · serverseitig geprüft</text></svg>';
    header('Content-Type: image/svg+xml; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo $svg;
    exit;
}

function bc_captcha_verify_payload(array $payload = [], bool $tokenize = true): array
{
    bc_captcha_prune();
    $id = bc_clean_string($payload['captchaId'] ?? $payload['id'] ?? '', 80);
    $answer = trim((string)($payload['captchaAnswer'] ?? $payload['answer'] ?? ''));
    $purpose = bc_captcha_safe_purpose((string)($payload['purpose'] ?? 'auth'));
    if ($id === '' || $answer === '') bc_error('Captcha fehlt', 403, ['code' => 'captcha_required']);
    $row = $_SESSION['bc_captcha'][$id] ?? null;
    if (!is_array($row) || (int)($row['expires'] ?? 0) < time()) bc_error('Captcha abgelaufen', 403, ['code' => 'captcha_expired']);
    if ((string)($row['purpose'] ?? '') !== $purpose) bc_error('Captcha Zweck ungültig', 403, ['code' => 'captcha_purpose_mismatch']);
    $tries = (int)($row['tries'] ?? 0) + 1;
    $_SESSION['bc_captcha'][$id]['tries'] = $tries;
    if ($tries > 4) { unset($_SESSION['bc_captcha'][$id]); bc_error('Captcha zu oft versucht', 429, ['code' => 'captcha_too_many_tries']); }
    if (!password_verify($answer, (string)($row['answer_hash'] ?? ''))) bc_error('Captcha falsch', 403, ['code' => 'captcha_invalid']);
    unset($_SESSION['bc_captcha'][$id]);
    $token = '';
    if ($tokenize) {
        $token = 'ct_' . bc_random_hex(16);
        if (!isset($_SESSION['bc_captcha_tokens']) || !is_array($_SESSION['bc_captcha_tokens'])) $_SESSION['bc_captcha_tokens'] = [];
        $_SESSION['bc_captcha_tokens'][$token] = ['purpose' => $purpose, 'expires' => time() + 180, 'used' => false];
    }
    bc_log_security('captcha_passed', ['purpose' => $purpose]);
    return ['ok' => true, 'captchaToken' => $token, 'purpose' => $purpose];
}

function bc_captcha_consume_token(string $token, string $purpose): bool
{
    bc_captcha_prune();
    $token = bc_clean_string($token, 80);
    $purpose = bc_captcha_safe_purpose($purpose);
    if ($token === '') return false;
    $row = $_SESSION['bc_captcha_tokens'][$token] ?? null;
    if (!is_array($row) || !empty($row['used']) || (int)($row['expires'] ?? 0) < time()) return false;
    if ((string)($row['purpose'] ?? '') !== $purpose) return false;
    $_SESSION['bc_captcha_tokens'][$token]['used'] = true;
    unset($_SESSION['bc_captcha_tokens'][$token]);
    return true;
}

function bc_require_captcha_payload(array $payload, string $purpose): void
{
    $config = $GLOBALS['BC_CONFIG'] ?? [];
    $enabled = (bool)($config['captcha']['enabled'] ?? true);
    if (!$enabled) return;
    if (bc_captcha_consume_token((string)($payload['captchaToken'] ?? ''), $purpose)) return;
    bc_captcha_verify_payload($payload + ['purpose' => $purpose], false);
}

function bc_require_admin_captcha(string $purpose = 'admin_login'): void
{
    $config = $GLOBALS['BC_CONFIG'] ?? [];
    $enabled = (bool)($config['captcha']['enabled'] ?? true);
    if (!$enabled) return;
    if (!empty($_SESSION['bc_admin_captcha_ok_until']) && (int)$_SESSION['bc_admin_captcha_ok_until'] > time()) return;
    $headers = function_exists('getallheaders') ? (getallheaders() ?: []) : [];
    $token = (string)($_SERVER['HTTP_X_BCBSDC_CAPTCHA_TOKEN'] ?? $headers['X-BCBSDC-Captcha-Token'] ?? $headers['x-bcbsdc-captcha-token'] ?? '');
    if (!bc_captcha_consume_token($token, $purpose)) bc_error('Captcha erforderlich', 403, ['code' => 'captcha_required']);
    $_SESSION['bc_admin_captcha_ok_until'] = time() + 900;
}
