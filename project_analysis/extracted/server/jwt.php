<?php
/**
 * jwt.php
 * -----------------------------------------------------------------------------
 * Minimaler HS256-JWT-Helper ohne Composer-Abhängigkeit.
 * Nutzt ausschließlich die serverseitige Secret-Konfiguration.
 */
declare(strict_types=1);

function bc_jwt_b64url_encode(string $raw): string
{
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}

function bc_jwt_b64url_decode(string $encoded): string|false
{
    $pad = strlen($encoded) % 4;
    if ($pad > 0) $encoded .= str_repeat('=', 4 - $pad);
    return base64_decode(strtr($encoded, '-_', '+/'), true);
}

function bc_jwt_sign(array $claims): string
{
    $config = $GLOBALS['BC_CONFIG'];
    $header = ['typ' => 'JWT', 'alg' => 'HS256'];

    $h = bc_jwt_b64url_encode(json_encode($header, JSON_UNESCAPED_SLASHES));
    $p = bc_jwt_b64url_encode(json_encode($claims, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    $sig = hash_hmac('sha256', $h . '.' . $p, (string) $config['secret'], true);

    return $h . '.' . $p . '.' . bc_jwt_b64url_encode($sig);
}

function bc_jwt_verify(string $jwt, string $expectedType = ''): array
{
    $config = $GLOBALS['BC_CONFIG'];
    $parts = explode('.', $jwt);

    if (count($parts) !== 3) {
        return ['ok' => false, 'error' => 'jwt_format'];
    }

    [$h, $p, $s] = $parts;
    $headerRaw = bc_jwt_b64url_decode($h);
    $payloadRaw = bc_jwt_b64url_decode($p);
    $sigRaw = bc_jwt_b64url_decode($s);

    if ($headerRaw === false || $payloadRaw === false || $sigRaw === false) {
        return ['ok' => false, 'error' => 'jwt_decode'];
    }

    $header = json_decode($headerRaw, true);
    $claims = json_decode($payloadRaw, true);

    if (!is_array($header) || !is_array($claims) || ($header['alg'] ?? '') !== 'HS256') {
        return ['ok' => false, 'error' => 'jwt_header'];
    }

    $expectedSig = hash_hmac('sha256', $h . '.' . $p, (string) $config['secret'], true);

    if (!hash_equals($expectedSig, $sigRaw)) {
        return ['ok' => false, 'error' => 'jwt_signature'];
    }

    $now = time();

    if (!empty($claims['nbf']) && (int) $claims['nbf'] > $now) {
        return ['ok' => false, 'error' => 'jwt_not_before', 'claims' => $claims];
    }

    if (!empty($claims['exp']) && (int) $claims['exp'] < $now) {
        return ['ok' => false, 'error' => 'jwt_expired', 'claims' => $claims];
    }

    if ($expectedType !== '' && (($claims['typ'] ?? '') !== $expectedType)) {
        return ['ok' => false, 'error' => 'jwt_type', 'claims' => $claims];
    }

    return ['ok' => true, 'claims' => $claims];
}
