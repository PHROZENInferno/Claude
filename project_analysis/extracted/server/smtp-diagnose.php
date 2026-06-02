<?php
declare(strict_types=1);

/**
 * BCBSDC SMTP Diagnostic Tool
 *
 * Upload to:
 *   /volume1/web/arcade/bcbsdc/server/smtp-diagnose.php
 *
 * Call:
 *   https://YOUR-DOMAIN/arcade/bcbsdc/server/smtp-diagnose.php?token=CHANGE_THIS_DIAG_TOKEN
 *
 * Optional real mail test:
 *   https://YOUR-DOMAIN/arcade/bcbsdc/server/smtp-diagnose.php?token=CHANGE_THIS_DIAG_TOKEN&send=1&to=you@example.com
 *
 * DELETE THIS FILE after diagnosis.
 */

const DIAG_TOKEN = 'CheckD1s';
const DEFAULT_EHLO_NAME = 'bcbsdc-diagnostic.local';

@ini_set('display_errors', '0');
@ini_set('html_errors', '0');
@set_time_limit(45);

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow, noarchive');

function h($value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function out(string $class, string $label, string $message = ''): void
{
    echo '<div class="' . h($class) . '"><strong>' . h($label) . '</strong>';
    if ($message !== '') {
        echo '<pre>' . h($message) . '</pre>';
    }
    echo '</div>';
    @ob_flush();
    @flush();
}

function mask_secret(?string $value): string
{
    $value = (string)$value;
    if ($value === '') {
        return '[empty]';
    }
    $len = strlen($value);
    if ($len <= 4) {
        return str_repeat('*', $len);
    }
    return substr($value, 0, 2) . str_repeat('*', max(4, $len - 4)) . substr($value, -2);
}

function mask_email(?string $email): string
{
    $email = (string)$email;
    if ($email === '' || strpos($email, '@') === false) {
        return $email === '' ? '[empty]' : $email;
    }
    [$local, $domain] = explode('@', $email, 2);
    $localMasked = strlen($local) <= 2 ? substr($local, 0, 1) . '*' : substr($local, 0, 2) . str_repeat('*', max(1, strlen($local) - 2));
    return $localMasked . '@' . $domain;
}

function read_config(): array
{
    $config = [];
    $configFile = __DIR__ . '/config.local.php';

    if (is_file($configFile)) {
        try {
            $loaded = require $configFile;
            if (is_array($loaded)) {
                $config = $loaded;
            }
        } catch (Throwable $e) {
            out('bad', 'config.local.php konnte nicht geladen werden', $e->getMessage());
        }
    }

    $smtp = is_array($config['smtp'] ?? null) ? $config['smtp'] : [];

    $host = (string)($smtp['host'] ?? getenv('SMTP_HOST') ?: '');
    $port = (int)($smtp['port'] ?? getenv('SMTP_PORT') ?: 0);
    $secure = strtolower((string)($smtp['secure'] ?? getenv('SMTP_SECURE') ?: ''));
    $useTls = $smtp['use_tls'] ?? null;

    if ($secure === '' && $useTls !== null) {
        $secure = filter_var($useTls, FILTER_VALIDATE_BOOLEAN) ? 'tls' : '';
    }

    if ($secure === '' && $port === 465) {
        $secure = 'ssl';
    } elseif ($secure === '' && $port === 587) {
        $secure = 'tls';
    }

    return [
        'host' => $host,
        'port' => $port > 0 ? $port : 465,
        'secure' => $secure,
        'username' => (string)($smtp['username'] ?? getenv('SMTP_USERNAME') ?: ''),
        'password' => (string)($smtp['password'] ?? getenv('SMTP_PASSWORD') ?: ''),
        'from_address' => (string)($smtp['from_address'] ?? getenv('SMTP_FROM_ADDRESS') ?: ''),
        'from_name' => (string)($smtp['from_name'] ?? getenv('SMTP_FROM_NAME') ?: 'BCBSDC SMTP Diagnostic'),
        'timeout' => (int)($smtp['timeout_seconds'] ?? getenv('SMTP_TIMEOUT_SECONDS') ?: 15),
    ];
}

final class SmtpDiag
{
    /** @var resource|null */
    private $socket = null;
    private array $cfg;
    private array $transcript = [];
    private int $step = 0;

    public function __construct(array $cfg)
    {
        $this->cfg = $cfg;
    }

    public function transcript(): string
    {
        return implode("\n", $this->transcript);
    }

    private function logLine(string $direction, string $line): void
    {
        $line = preg_replace('/(AUTH\s+(?:LOGIN|PLAIN)\s+)[A-Za-z0-9+\/=]+/i', '$1[base64-redacted]', $line);
        $line = preg_replace('/^[A-Za-z0-9+\/=]{8,}$/', '[base64-redacted]', $line);
        $this->transcript[] = sprintf('%02d %s %s', ++$this->step, $direction, rtrim($line));
    }

    private function readLine(): string
    {
        if (!$this->socket) {
            throw new RuntimeException('Socket not connected');
        }
        $line = fgets($this->socket, 8192);
        if ($line === false) {
            $meta = stream_get_meta_data($this->socket);
            throw new RuntimeException('SMTP read failed. timed_out=' . (($meta['timed_out'] ?? false) ? 'yes' : 'no'));
        }
        $this->logLine('<-', $line);
        return $line;
    }

    private function readResponse(): array
    {
        $lines = [];
        $code = 0;

        while (true) {
            $line = $this->readLine();
            $lines[] = $line;

            if (preg_match('/^(\d{3})([ -])/', $line, $m)) {
                $code = (int)$m[1];
                if ($m[2] === ' ') {
                    break;
                }
            } else {
                break;
            }
        }

        return [$code, implode('', $lines)];
    }

    private function sendLine(string $line): void
    {
        if (!$this->socket) {
            throw new RuntimeException('Socket not connected');
        }
        $this->logLine('->', $line);
        $written = fwrite($this->socket, $line . "\r\n");
        if ($written === false) {
            throw new RuntimeException('SMTP write failed');
        }
    }

    private function command(string $line, array $expect = []): array
    {
        $this->sendLine($line);
        [$code, $response] = $this->readResponse();

        if ($expect && !in_array($code, $expect, true)) {
            throw new RuntimeException("Unexpected SMTP code {$code} for command {$line}. Response:\n{$response}");
        }

        return [$code, $response];
    }

    public function connect(): void
    {
        $host = $this->cfg['host'];
        $port = (int)$this->cfg['port'];
        $secure = strtolower((string)$this->cfg['secure']);
        $timeout = max(3, (int)$this->cfg['timeout']);

        if ($host === '') {
            throw new RuntimeException('SMTP host is empty');
        }

        $target = ($secure === 'ssl' || $secure === 'smtps')
            ? 'ssl://' . $host . ':' . $port
            : 'tcp://' . $host . ':' . $port;

        $context = stream_context_create([
            'ssl' => [
                'verify_peer' => true,
                'verify_peer_name' => true,
                'allow_self_signed' => false,
                'SNI_enabled' => true,
                'peer_name' => $host,
                'crypto_method' => STREAM_CRYPTO_METHOD_TLS_CLIENT,
            ],
        ]);

        $errno = 0;
        $errstr = '';
        $this->socket = @stream_socket_client($target, $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $context);

        if (!$this->socket) {
            throw new RuntimeException("Connection failed to {$target}. errno={$errno}; error={$errstr}");
        }

        stream_set_timeout($this->socket, $timeout);
        [$code, $banner] = $this->readResponse();

        if ($code !== 220) {
            throw new RuntimeException("Invalid SMTP banner code {$code}. Banner:\n{$banner}");
        }
    }

    public function ehlo(): string
    {
        [, $response] = $this->command('EHLO ' . DEFAULT_EHLO_NAME, [250]);
        return $response;
    }

    public function startTlsIfNeeded(string $ehloResponse): string
    {
        $secure = strtolower((string)$this->cfg['secure']);

        if ($secure !== 'tls' && $secure !== 'starttls') {
            return $ehloResponse;
        }

        if (stripos($ehloResponse, 'STARTTLS') === false) {
            throw new RuntimeException('Server did not advertise STARTTLS, but secure=tls/starttls was configured');
        }

        $this->command('STARTTLS', [220]);

        $result = @stream_socket_enable_crypto($this->socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
        if ($result !== true) {
            throw new RuntimeException('STARTTLS crypto negotiation failed');
        }

        [, $ehloAfterTls] = $this->command('EHLO ' . DEFAULT_EHLO_NAME, [250]);
        return $ehloAfterTls;
    }

    public function detectAuthMechanisms(string $ehloResponse): array
    {
        $mechs = [];
        foreach (preg_split('/\r\n|\r|\n/', $ehloResponse) as $line) {
            if (preg_match('/^250[\- ]AUTH\s+(.+)$/i', trim($line), $m)) {
                foreach (preg_split('/\s+/', trim($m[1])) as $mech) {
                    if ($mech !== '') {
                        $mechs[] = strtoupper($mech);
                    }
                }
            }
        }
        return array_values(array_unique($mechs));
    }

    public function authLogin(): void
    {
        $username = $this->cfg['username'];
        $password = $this->cfg['password'];

        if ($username === '' || $password === '') {
            throw new RuntimeException('Username or password is empty');
        }

        $this->command('AUTH LOGIN', [334]);
        $this->sendLine(base64_encode($username));
        [$codeUser, $respUser] = $this->readResponse();
        if ($codeUser !== 334) {
            throw new RuntimeException("AUTH LOGIN username rejected. Code {$codeUser}. Response:\n{$respUser}");
        }

        $this->sendLine(base64_encode($password));
        [$codePass, $respPass] = $this->readResponse();
        if ($codePass !== 235) {
            throw new RuntimeException("AUTH LOGIN password rejected. Code {$codePass}. Response:\n{$respPass}");
        }
    }

    public function authPlain(): void
    {
        $username = $this->cfg['username'];
        $password = $this->cfg['password'];

        if ($username === '' || $password === '') {
            throw new RuntimeException('Username or password is empty');
        }

        $payload = base64_encode("\0" . $username . "\0" . $password);
        $this->command('AUTH PLAIN ' . $payload, [235]);
    }

    public function sendTestMail(string $to): void
    {
        $from = $this->cfg['from_address'];
        $fromName = $this->cfg['from_name'] ?: 'BCBSDC SMTP Diagnostic';

        if (!filter_var($from, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('from_address is not a valid email address');
        }
        if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('to is not a valid email address');
        }

        $this->command('MAIL FROM:<' . $from . '>', [250]);
        $this->command('RCPT TO:<' . $to . '>', [250, 251]);
        $this->command('DATA', [354]);

        $subject = 'BCBSDC SMTP Diagnose ' . date('c');
        $body = "SMTP diagnostic test mail.\r\nTime: " . date('c') . "\r\nHost: " . gethostname() . "\r\n";

        $headers = [
            'From: ' . self::encodeHeader($fromName) . ' <' . $from . '>',
            'To: <' . $to . '>',
            'Subject: ' . self::encodeHeader($subject),
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
        ];

        $data = implode("\r\n", $headers) . "\r\n\r\n" . $body;
        $data = preg_replace('/^\./m', '..', $data);

        $this->sendLine($data . "\r\n.");
        [$code, $response] = $this->readResponse();
        if ($code !== 250) {
            throw new RuntimeException("DATA finalization failed. Code {$code}. Response:\n{$response}");
        }
    }

    public function quit(): void
    {
        if ($this->socket) {
            try {
                $this->command('QUIT', [221, 250]);
            } catch (Throwable $e) {
                // ignore on shutdown
            }
            fclose($this->socket);
            $this->socket = null;
        }
    }

    private static function encodeHeader(string $value): string
    {
        if (preg_match('/^[\x20-\x7E]*$/', $value)) {
            return $value;
        }
        return '=?UTF-8?B?' . base64_encode($value) . '?=';
    }
}

echo '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>BCBSDC SMTP Diagnose</title>';
echo '<style>
body{font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;margin:24px;background:#101114;color:#f2f2f2}
h1{font-size:24px;margin-bottom:8px}
small{color:#aaa}
div{border-radius:10px;padding:12px 14px;margin:10px 0}
pre{white-space:pre-wrap;word-break:break-word;margin:8px 0 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px}
.ok{background:#14351f;border:1px solid #2e8b45}
.bad{background:#3b1717;border:1px solid #a33}
.warn{background:#3b3117;border:1px solid #a87e22}
.info{background:#1b2638;border:1px solid #385f9e}
table{border-collapse:collapse;width:100%;margin:12px 0;background:#17191d}
td,th{border:1px solid #333;padding:8px;text-align:left}
th{background:#20242b}
</style></head><body>';

echo '<h1>BCBSDC SMTP Diagnose</h1>';
echo '<small>Diese Datei nach erfolgreicher Diagnose wieder löschen.</small>';

$token = (string)($_GET['token'] ?? '');
if (!hash_equals(DIAG_TOKEN, $token) || DIAG_TOKEN === 'CHANGE_THIS_DIAG_TOKEN_123456789') {
    out('bad', 'Zugriff verweigert', 'Setze zuerst DIAG_TOKEN in dieser Datei und rufe sie dann mit ?token=DEIN_TOKEN auf.');
    echo '</body></html>';
    exit;
}

$cfg = read_config();

echo '<table><tr><th>Parameter</th><th>Wert</th></tr>';
$display = [
    'host' => $cfg['host'],
    'port' => $cfg['port'],
    'secure' => $cfg['secure'],
    'username' => mask_email($cfg['username']),
    'password' => mask_secret($cfg['password']),
    'from_address' => mask_email($cfg['from_address']),
    'from_name' => $cfg['from_name'],
    'timeout' => $cfg['timeout'],
];
foreach ($display as $k => $v) {
    echo '<tr><td>' . h($k) . '</td><td>' . h((string)$v) . '</td></tr>';
}
echo '</table>';

if ($cfg['secure'] === 'tls' && (int)$cfg['port'] === 465) {
    out('warn', 'Konfigurationswarnung', 'Port 465 sollte secure=ssl verwenden. secure=tls ist typischerweise Port 587/STARTTLS.');
}
if ($cfg['secure'] === 'ssl' && (int)$cfg['port'] === 587) {
    out('warn', 'Konfigurationswarnung', 'Port 587 verwendet typischerweise secure=tls/STARTTLS, nicht ssl.');
}
if ($cfg['username'] !== '' && $cfg['from_address'] !== '' && strtolower($cfg['username']) !== strtolower($cfg['from_address'])) {
    out('warn', 'Mögliche Strato-Policy', 'Bei Strato sollten SMTP_USERNAME und SMTP_FROM_ADDRESS meistens identisch sein.');
}

try {
    $ips = gethostbynamel($cfg['host']);
    if (!$ips) {
        out('bad', 'DNS-Auflösung fehlgeschlagen', $cfg['host']);
    } else {
        out('ok', 'DNS-Auflösung ok', implode("\n", $ips));
    }
} catch (Throwable $e) {
    out('bad', 'DNS-Fehler', $e->getMessage());
}

$diag = new SmtpDiag($cfg);

try {
    out('info', 'Verbinde...', $cfg['host'] . ':' . $cfg['port'] . ' secure=' . $cfg['secure']);
    $diag->connect();
    out('ok', 'SMTP-Verbindung und Banner ok');

    $ehlo = $diag->ehlo();
    $ehlo = $diag->startTlsIfNeeded($ehlo);
    $mechs = $diag->detectAuthMechanisms($ehlo);

    out('ok', 'EHLO ok', trim($ehlo));
    out('info', 'AUTH-Mechanismen', $mechs ? implode(', ', $mechs) : 'Keine AUTH-Zeile im EHLO gefunden');

    $authOk = false;
    $authErrors = [];

    if (in_array('PLAIN', $mechs, true)) {
        try {
            $diagPlain = new SmtpDiag($cfg);
            $diagPlain->connect();
            $ehloPlain = $diagPlain->ehlo();
            $diagPlain->startTlsIfNeeded($ehloPlain);
            $diagPlain->authPlain();
            $authOk = true;
            out('ok', 'AUTH PLAIN erfolgreich');
            out('info', 'AUTH PLAIN Transcript', $diagPlain->transcript());
            $diagPlain->quit();
        } catch (Throwable $e) {
            $authErrors[] = 'AUTH PLAIN: ' . $e->getMessage();
            out('bad', 'AUTH PLAIN fehlgeschlagen', $e->getMessage() . "\n\nTranscript:\n" . ($diagPlain ?? $diag)->transcript());
            try { if (isset($diagPlain)) { $diagPlain->quit(); } } catch (Throwable $ignore) {}
        }
    }

    if (!$authOk && (in_array('LOGIN', $mechs, true) || empty($mechs))) {
        try {
            $diagLogin = new SmtpDiag($cfg);
            $diagLogin->connect();
            $ehloLogin = $diagLogin->ehlo();
            $diagLogin->startTlsIfNeeded($ehloLogin);
            $diagLogin->authLogin();
            $authOk = true;
            out('ok', 'AUTH LOGIN erfolgreich');
            out('info', 'AUTH LOGIN Transcript', $diagLogin->transcript());

            if ((string)($_GET['send'] ?? '') === '1') {
                $to = (string)($_GET['to'] ?? '');
                $diagLogin->sendTestMail($to);
                out('ok', 'Testmail wurde vom SMTP-Server angenommen', 'Empfänger: ' . mask_email($to));
            } else {
                out('info', 'Kein Testversand ausgeführt', 'Für echten Versand aufrufen mit &send=1&to=deine-adresse@example.com');
            }

            $diagLogin->quit();
        } catch (Throwable $e) {
            $authErrors[] = 'AUTH LOGIN: ' . $e->getMessage();
            out('bad', 'AUTH LOGIN fehlgeschlagen', $e->getMessage() . "\n\nTranscript:\n" . ($diagLogin ?? $diag)->transcript());
            try { if (isset($diagLogin)) { $diagLogin->quit(); } } catch (Throwable $ignore) {}
        }
    }

    if (!$authOk) {
        out('bad', 'SMTP-Authentifizierung nicht erfolgreich', implode("\n\n", $authErrors));
        out('warn', 'Interpretation', "Wenn Verbindung, SSL und EHLO ok sind, aber AUTH mit 535 scheitert, lehnt Strato die Zugangsdaten ab.\nPrüfe: exaktes Mailbox-Passwort, SMTP-Zugang aktiv, User exakt info@infernoharvest.com, keine Leerzeichen im Passwort, Passwort nicht HTML-escaped kopiert.");
    }

    $diag->quit();
} catch (Throwable $e) {
    out('bad', 'Diagnose abgebrochen', $e->getMessage() . "\n\nTranscript:\n" . $diag->transcript());
    try { $diag->quit(); } catch (Throwable $ignore) {}
}

echo '<div class="warn"><strong>Sicherheit</strong><pre>Diese Datei nach der Diagnose löschen: server/smtp-diagnose.php</pre></div>';
echo '</body></html>';
