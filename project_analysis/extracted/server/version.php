<?php
/**
 * Central build/version helper for cache-busting.
 *
 * Rule:
 * - src/version.js is the single source of truth for VERSION/PATCH_VERSION/CODE_CACHE_VERSION.
 * - index.php uses CODE_CACHE_VERSION, not a generic mtime token, so a deployed
 *   patch cannot keep loading an older loader/service-worker cache bucket.
 */

declare(strict_types=1);

function bcbsdc_root_dir(): string
{
    return dirname(__DIR__);
}

function bcbsdc_build_source_files(): array
{
    return [
        bcbsdc_root_dir() . '/src/version.js',
        bcbsdc_root_dir() . '/js/config/config-build.js',
    ];
}

function bcbsdc_build_marker_value(string $key, string $fallback = ''): string
{
    static $cache = [];
    $key = strtoupper(trim($key));
    if ($key === '') return $fallback;
    if (array_key_exists($key, $cache)) return $cache[$key] !== '' ? $cache[$key] : $fallback;

    foreach (bcbsdc_build_source_files() as $buildFile) {
        if (!is_file($buildFile)) continue;
        $source = (string) file_get_contents($buildFile);
        $source = preg_replace('/^\s*\/\/.*$/m', '', $source) ?? $source;
        if (preg_match('/\b' . preg_quote($key, '/') . '\s*:\s*["\']([^"\']+)["\']/', $source, $m)) {
            return $cache[$key] = $m[1];
        }
        if ($key === 'VERSION' && preg_match('/\bvar\s+version\s*=\s*["\']([^"\']+)["\']/', $source, $m)) {
            return $cache[$key] = $m[1];
        }
    }

    return $cache[$key] = $fallback;
}

function bcbsdc_app_version(): string
{
    return bcbsdc_build_marker_value('VERSION', 'dev');
}

function bcbsdc_patch_version(): string
{
    return bcbsdc_build_marker_value('PATCH_VERSION', bcbsdc_app_version());
}

function bcbsdc_release_stage(): string
{
    return bcbsdc_build_marker_value('RELEASE_STAGE', 'dev');
}

function bcbsdc_client_version(): string
{
    return bcbsdc_build_marker_value('CLIENT_VERSION', 'BCBSDC2-' . bcbsdc_app_version());
}

function bcbsdc_code_cache_version(): string
{
    $fallback = bcbsdc_client_version() . '-' . str_replace(':', '-', bcbsdc_patch_version());
    return bcbsdc_build_marker_value('CODE_CACHE_VERSION', $fallback);
}

function bcbsdc_asset_pack_version(): string
{
    return bcbsdc_build_marker_value('ASSET_PACK_VERSION', bcbsdc_code_cache_version());
}

function bcbsdc_asset_tree_mtime(): int
{
    static $mtime = null;
    if ($mtime !== null) return $mtime;

    $mtime = 0;
    $paths = [
        'index.php', 'index.html', 'index.debug.html', 'admin.html', 'maintenance.html',
        'manifest.webmanifest', 'manifest.json', 'style.css', 'css', 'src', 'js', 'assets', 'server/api.php', 'server/config.php'
    ];

    foreach ($paths as $path) {
        $absolute = bcbsdc_root_dir() . '/' . $path;
        if (is_file($absolute)) {
            $mtime = max($mtime, (int) filemtime($absolute));
            continue;
        }
        if (!is_dir($absolute)) continue;
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($absolute, FilesystemIterator::SKIP_DOTS)
        );
        foreach ($iterator as $file) {
            if ($file->isFile()) $mtime = max($mtime, (int) $file->getMTime());
        }
    }

    return $mtime ?: time();
}

function bcbsdc_asset_version(bool $debug = false): string
{
    if ($debug) return bcbsdc_code_cache_version() . '-' . time();
    return bcbsdc_code_cache_version();
}

function bcbsdc_asset_version_json(bool $debug = false): string
{
    return json_encode(bcbsdc_asset_version($debug), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function bcbsdc_h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function bcbsdc_asset_url(string $path, ?string $version = null): string
{
    $version = $version ?? bcbsdc_asset_version(false);
    $hash = '';
    $hashPos = strpos($path, '#');
    if ($hashPos !== false) {
        $hash = substr($path, $hashPos);
        $path = substr($path, 0, $hashPos);
    }
    $separator = str_contains($path, '?') ? '&' : '?';
    return $path . $separator . 'v=' . rawurlencode($version) . $hash;
}
