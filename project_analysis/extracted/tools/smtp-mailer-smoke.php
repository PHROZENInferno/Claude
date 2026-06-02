<?php
declare(strict_types=1);

// CLI smoke test for the SMTP activation mailer. Uses mock mode unless explicitly disabled.
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REMOTE_ADDR'] = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
$_SERVER['HTTP_HOST'] = $_SERVER['HTTP_HOST'] ?? 'localhost';
putenv('SMTP_MOCK_MAILER=' . (getenv('SMTP_MOCK_MAILER') ?: 'true'));
putenv('SMTP_HOST=' . (getenv('SMTP_HOST') ?: 'smtp.strato.de'));
putenv('SMTP_PORT=' . (getenv('SMTP_PORT') ?: '587'));
putenv('SMTP_USERNAME=' . (getenv('SMTP_USERNAME') ?: 'info@infernoharvest.com'));
putenv('SMTP_PASSWORD=' . (getenv('SMTP_PASSWORD') ?: 'mock-password'));
putenv('SMTP_FROM_ADDRESS=' . (getenv('SMTP_FROM_ADDRESS') ?: 'info@infernoharvest.com'));
putenv('SMTP_FROM_NAME=' . (getenv('SMTP_FROM_NAME') ?: 'Inferno Harvest'));
putenv('SMTP_USE_TLS=' . (getenv('SMTP_USE_TLS') ?: 'true'));
putenv('ACTIVATION_CODE_TTL_MINUTES=' . (getenv('ACTIVATION_CODE_TTL_MINUTES') ?: '15'));

require __DIR__ . '/../server/bootstrap.php';

$email = 'test@example.com';
$request = requestActivation($email);
if (empty($request['ok'])) {
    fwrite(STDERR, "requestActivation failed\n");
    exit(1);
}
if (!preg_match('/^\d{7}$/', $request['code'])) {
    fwrite(STDERR, "activation code format invalid\n");
    exit(1);
}
if (!verifyActivationCode($email, $request['code'], $request['codeHash'], (int)$request['expiresAt'])) {
    fwrite(STDERR, "verifyActivationCode failed\n");
    exit(1);
}
if (!sendActivationMail($email, $request['code'])) {
    fwrite(STDERR, "sendActivationMail mock failed\n");
    exit(1);
}

echo "SMTP mailer smoke OK\n";
