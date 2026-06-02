<?php
/**
 * smtp_mailer.php
 * -----------------------------------------------------------------------------
 * Externer SMTP-Versand für Resident-Account-Aktivierungscodes.
 * - Keine Client-Secrets: alle SMTP-Werte kommen ausschließlich aus Environment Variables.
 * - Port 587 + STARTTLS oder Port 465 + implizites TLS.
 * - Keine vollständigen Codes, Passwörter oder SMTP-Passwörter im Log.
 */
declare(strict_types=1);

function bc_env_bool(string $name, bool $default = false): bool
{
    $raw = getenv($name);
    if ($raw === false || $raw === '') return $default;
    return in_array(strtolower(trim((string)$raw)), ['1', 'true', 'yes', 'on'], true);
}

function bc_smtp_config(): array
{
    $local = is_array($GLOBALS['BC_CONFIG']['smtp'] ?? null) ? $GLOBALS['BC_CONFIG']['smtp'] : [];

    $envPort = getenv('SMTP_PORT');
    $port = (int)($envPort !== false && $envPort !== '' ? $envPort : ($local['port'] ?? 587));
    $port = $port > 0 ? $port : 587;

    $ttl = (int)(getenv('ACTIVATION_CODE_TTL_MINUTES') ?: (($GLOBALS['BC_CONFIG']['account_activation_ttl_seconds'] ?? 900) / 60));

    $secureRaw = strtolower(trim((string)(getenv('SMTP_SECURE') ?: getenv('SMTP_ENCRYPTION') ?: ($local['secure'] ?? ''))));
    if ($secureRaw === '') {
        // Port 465 uses implicit TLS/SSL. Port 587 uses STARTTLS when enabled.
        if ($port === 465) {
            $secureRaw = 'ssl';
        } else {
            $localUseTls = array_key_exists('use_tls', $local) ? (bool)$local['use_tls'] : true;
            $secureRaw = bc_env_bool('SMTP_USE_TLS', $localUseTls) ? 'tls' : 'none';
        }
    }
    if (!in_array($secureRaw, ['tls', 'ssl', 'none'], true)) $secureRaw = 'tls';

    $username = trim((string)(getenv('SMTP_USERNAME') ?: ($local['username'] ?? '')));
    $fromAddress = trim((string)(getenv('SMTP_FROM_ADDRESS') ?: ($local['from_address'] ?? '')));
    if ($fromAddress === '' && bc_smtp_safe_email($username) !== '') $fromAddress = $username;

    $envTimeout = getenv('SMTP_TIMEOUT_SECONDS');
    $timeout = (int)($envTimeout !== false && $envTimeout !== '' ? $envTimeout : ($local['timeout_seconds'] ?? 12));

    $envMock = getenv('SMTP_MOCK_MAILER');
    $mockDefault = array_key_exists('mock_mailer', $local) ? (bool)$local['mock_mailer'] : false;

    return [
        'host' => trim((string)(getenv('SMTP_HOST') ?: ($local['host'] ?? ''))),
        'port' => $port,
        'username' => $username,
        'password' => (string)(getenv('SMTP_PASSWORD') ?: ($local['password'] ?? '')),
        'fromAddress' => $fromAddress,
        'fromName' => trim((string)(getenv('SMTP_FROM_NAME') ?: ($local['from_name'] ?? 'BudCatcher BudStorm'))),
        'secure' => $secureRaw,
        'useTls' => $secureRaw === 'tls',
        'useSsl' => $secureRaw === 'ssl',
        'ttlMinutes' => max(1, min(120, $ttl)),
        'mock' => $envMock === false || $envMock === '' ? $mockDefault : bc_env_bool('SMTP_MOCK_MAILER', false),
        'timeoutSeconds' => max(3, min(30, $timeout ?: 12)),
        'allowPhpMailFallback' => bc_env_bool('SMTP_ALLOW_MAIL_FALLBACK', (bool)($local['allow_php_mail_fallback'] ?? true)),
    ];
}

function bc_smtp_safe_email(string $email): string
{
    $email = strtolower(trim($email));
    if ($email === '' || str_contains($email, "\r") || str_contains($email, "\n")) return '';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return '';
    return $email;
}

function bc_smtp_safe_header_text(string $text, int $max = 120): string
{
    $text = trim(preg_replace('/[\r\n]+/', ' ', $text) ?? '');
    $text = preg_replace('/[^\pL\pN _\-.#@()+:&!]/u', '', $text) ?? '';
    if (function_exists('mb_substr')) return mb_substr($text, 0, $max, 'UTF-8');
    return substr($text, 0, $max);
}

function generateActivationCode(): string
{
    return (string)random_int(1000000, 9999999);
}

function bc_activation_code_hash(string $email, string $code): string
{
    $email = bc_smtp_safe_email($email);
    $code = preg_replace('/\D/', '', $code) ?? '';
    return bc_hmac('activation|' . $email . '|' . $code, (string)($GLOBALS['BC_CONFIG']['secret'] ?? ''));
}

function requestActivation(string $email): array
{
    $email = bc_smtp_safe_email($email);
    if ($email === '') {
        return ['ok' => false, 'error' => 'invalid_email'];
    }
    $cfg = bc_smtp_config();
    $code = generateActivationCode();
    $now = bc_now_ms();
    $expiresAt = $now + ($cfg['ttlMinutes'] * 60 * 1000);
    return [
        'ok' => true,
        'email' => $email,
        'emailHash' => hash('sha256', $email),
        'code' => $code,
        'codeHash' => bc_activation_code_hash($email, $code),
        'expiresAt' => $expiresAt,
        'ttlMinutes' => $cfg['ttlMinutes'],
    ];
}

function verifyActivationCode(string $email, string $code, string $expectedHash = '', int $expiresAtMs = 0): bool
{
    $email = bc_smtp_safe_email($email);
    $code = preg_replace('/\D/', '', $code) ?? '';
    if ($email === '' || strlen($code) !== 7 || $expectedHash === '') return false;
    if ($expiresAtMs > 0 && $expiresAtMs < bc_now_ms()) return false;
    return hash_equals($expectedHash, bc_activation_code_hash($email, $code));
}

function bc_smtp_read_line($socket): string
{
    $line = '';
    while (!feof($socket)) {
        $part = fgets($socket, 515);
        if ($part === false) break;
        $line .= $part;
        if (preg_match('/^\d{3}\s/m', $part)) break;
    }
    return $line;
}

function bc_smtp_expect($socket, array $codes, string $step): string
{
    $response = bc_smtp_read_line($socket);
    $code = (int)substr($response, 0, 3);
    if (!in_array($code, $codes, true)) {
        throw new RuntimeException($step . '_failed_' . $code);
    }
    return $response;
}

function bc_smtp_send_line($socket, string $line): void
{
    fwrite($socket, $line . "\r\n");
}

function bc_smtp_ehlo($socket, string $name): void
{
    bc_smtp_send_line($socket, 'EHLO ' . $name);
    bc_smtp_expect($socket, [250], 'ehlo');
}

function bc_activation_mail_payload(string $email, string $code, string $from, string $fromName, array $cfg): array
{
    $subject = 'BudCatcher BudStorm Aktivierungscode';
    $body = "Hi Grower,\n\n" .
        "dein BudCatcher BudStorm Aktivierungscode lautet: {$code}\n\n" .
        "Der Code ist {$cfg['ttlMinutes']} Minuten gültig und kann nur einmal verwendet werden.\n" .
        "Falls du diese Registrierung nicht gestartet hast, ignoriere diese E-Mail.\n";

    $messageIdHost = preg_replace('/[^A-Za-z0-9.-]/', '', parse_url('smtp://' . ($cfg['host'] ?: 'infernoharvest.com'), PHP_URL_HOST) ?: 'infernoharvest.com') ?: 'infernoharvest.com';
    $headers = [
        'From: ' . sprintf('"%s" <%s>', addcslashes($fromName, '"\\'), $from),
        'To: <' . $email . '>',
        'Subject: ' . $subject,
        'Date: ' . date(DATE_RFC2822),
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $messageIdHost . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    $payload = implode("\r\n", $headers) . "\r\n\r\n" . $body . "\r\n";
    $payload = preg_replace('/(?m)^\./', '..', $payload) ?? $payload;
    return [$subject, $body, $headers, $payload];
}

function bc_activation_mail_fallback(string $email, string $subject, string $body, array $headers, string $emailHash, array $cfg): bool
{
    if (empty($cfg['allowPhpMailFallback']) || !function_exists('mail')) return false;
    $mailHeaders = array_values(array_filter($headers, static function ($line) {
        return !preg_match('/^(To|Subject):/i', $line);
    }));
    $ok = @mail($email, $subject, $body, implode("\r\n", $mailHeaders));
    bc_log_security($ok ? 'smtp_activation_php_mail_fallback_sent' : 'smtp_activation_php_mail_fallback_failed', [
        'emailHash' => $emailHash,
    ]);
    return (bool)$ok;
}

function sendActivationMail(string $email, string $code): bool
{
    $email = bc_smtp_safe_email($email);
    $code = preg_replace('/\D/', '', $code) ?? '';
    $cfg = bc_smtp_config();
    $emailHash = $email !== '' ? hash('sha256', $email) : '';

    if ($email === '' || strlen($code) !== 7) {
        bc_log_security('smtp_activation_rejected', ['reason' => 'invalid_recipient_or_code', 'emailHash' => $emailHash]);
        return false;
    }

    $from = bc_smtp_safe_email((string)$cfg['fromAddress']);
    $fromName = bc_smtp_safe_header_text((string)$cfg['fromName'], 80) ?: 'BudCatcher BudStorm';
    if ($from === '') {
        bc_log_security('smtp_activation_not_configured', ['emailHash' => $emailHash, 'reason' => 'missing_from']);
        return false;
    }

    [$subject, $body, $headers, $payload] = bc_activation_mail_payload($email, $code, $from, $fromName, $cfg);

    if ($cfg['host'] === '' || $cfg['username'] === '' || $cfg['password'] === '') {
        bc_log_security('smtp_activation_not_configured', ['emailHash' => $emailHash, 'reason' => 'missing_smtp_credentials']);
        return bc_activation_mail_fallback($email, $subject, $body, $headers, $emailHash, $cfg);
    }

    if (!empty($cfg['mock'])) {
        bc_log_security('smtp_activation_mock_sent', ['emailHash' => $emailHash, 'host' => $cfg['host'], 'port' => $cfg['port']]);
        return true;
    }

    $socket = null;
    try {
        $errno = 0;
        $errstr = '';
        $socket = @stream_socket_client(
            ($cfg['useSsl'] ? 'ssl://' : 'tcp://') . $cfg['host'] . ':' . $cfg['port'],
            $errno,
            $errstr,
            (float)$cfg['timeoutSeconds'],
            STREAM_CLIENT_CONNECT
        );
        if (!$socket) throw new RuntimeException('connect_failed_' . $errno);
        stream_set_timeout($socket, (int)$cfg['timeoutSeconds']);
        bc_smtp_expect($socket, [220], 'banner');
        $ehloName = preg_replace('/[^A-Za-z0-9.-]/', '', (string)($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost';
        bc_smtp_ehlo($socket, $ehloName);
        if (!empty($cfg['useTls'])) {
            bc_smtp_send_line($socket, 'STARTTLS');
            bc_smtp_expect($socket, [220], 'starttls');
            $cryptoOk = @stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
            if ($cryptoOk !== true) throw new RuntimeException('tls_negotiation_failed');
            bc_smtp_ehlo($socket, $ehloName);
        }
        bc_smtp_send_line($socket, 'AUTH LOGIN');
        bc_smtp_expect($socket, [334], 'auth_login');
        bc_smtp_send_line($socket, base64_encode((string)$cfg['username']));
        bc_smtp_expect($socket, [334], 'auth_username');
        bc_smtp_send_line($socket, base64_encode((string)$cfg['password']));
        bc_smtp_expect($socket, [235], 'auth_password');
        bc_smtp_send_line($socket, 'MAIL FROM:<' . $from . '>');
        bc_smtp_expect($socket, [250], 'mail_from');
        bc_smtp_send_line($socket, 'RCPT TO:<' . $email . '>');
        bc_smtp_expect($socket, [250, 251], 'rcpt_to');
        bc_smtp_send_line($socket, 'DATA');
        bc_smtp_expect($socket, [354], 'data');
        fwrite($socket, $payload . "\r\n.\r\n");
        bc_smtp_expect($socket, [250], 'data_accept');
        bc_smtp_send_line($socket, 'QUIT');
        @fclose($socket);
        bc_log_security('smtp_activation_sent', ['emailHash' => $emailHash, 'host' => $cfg['host'], 'port' => $cfg['port'], 'secure' => $cfg['secure']]);
        return true;
    } catch (Throwable $e) {
        if (is_resource($socket)) @fclose($socket);
        bc_log_security('smtp_activation_failed', [
            'emailHash' => $emailHash,
            'host' => $cfg['host'],
            'port' => $cfg['port'],
            'secure' => $cfg['secure'],
            'error' => bc_smtp_safe_header_text($e->getMessage(), 120),
        ]);
        return bc_activation_mail_fallback($email, $subject, $body, $headers, $emailHash, $cfg);
    }
}

function bc_account_activation_rate_limit(string $email): void
{
    $email = bc_smtp_safe_email($email);
    if ($email === '') return;
    $now = time();
    $emailHash = hash('sha256', $email);
    $ipHash = bc_client_ip_hash();
    $windows = [
        ['key' => 'email_minute|' . $emailHash, 'window' => 60, 'max' => 2],
        ['key' => 'email_hour|' . $emailHash, 'window' => 3600, 'max' => 6],
        ['key' => 'ip_hour|' . $ipHash, 'window' => 3600, 'max' => 12],
    ];
    bc_storage_transaction('rate', function (array $data) use ($windows, $now, $emailHash) {
        $items = $data['items'] ?? [];
        $items = array_filter($items, fn($row) => is_array($row) && (($row['resetAt'] ?? 0) > $now));
        foreach ($windows as $limit) {
            $key = hash('sha256', 'activation|' . $limit['key']);
            $row = $items[$key] ?? ['count' => 0, 'resetAt' => $now + $limit['window'], 'bucket' => 'activation'];
            if (($row['resetAt'] ?? 0) <= $now) $row = ['count' => 0, 'resetAt' => $now + $limit['window'], 'bucket' => 'activation'];
            $row['count'] = (int)($row['count'] ?? 0) + 1;
            $items[$key] = $row;
            if ($row['count'] > $limit['max']) {
                $data['items'] = $items;
                bc_storage_write('rate', $data);
                bc_log_security('activation_rate_limited', ['emailHash' => $emailHash]);
                bc_error('Activation temporarily unavailable', 429, ['code' => 'activation_rate_limited', 'retryAfter' => max(1, ($row['resetAt'] ?? $now + $limit['window']) - $now)]);
            }
        }
        $data['items'] = $items;
        return $data;
    });
}
