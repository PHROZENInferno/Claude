<?php
/**
 * server/project_stats.php
 * -----------------------------------------------------------------------------
 * Live project and asset statistics for Inferno Hub Build/Fairplay and Admin.
 * The counters are derived from files that are actually present on the server.
 */
declare(strict_types=1);

function bc_project_stats_root(): string
{
    return realpath(__DIR__ . '/..') ?: dirname(__DIR__);
}

function bc_project_stats_excluded_dirs(): array
{
    return [
        '.git', '.idea', '.vscode', 'node_modules', 'vendor', '.cache', 'cache', 'tmp', 'temp',
        'storage', 'backups', 'logs', 'server/data', 'server/backups'
    ];
}

function bc_project_stats_normalize_path(string $path): string
{
    return str_replace('\\', '/', $path);
}

function bc_project_stats_is_excluded(string $absolutePath, string $root): bool
{
    $relative = trim(bc_project_stats_normalize_path(str_replace($root, '', $absolutePath)), '/');
    if ($relative === '') return false;
    foreach (bc_project_stats_excluded_dirs() as $excluded) {
        $excluded = trim($excluded, '/');
        if ($relative === $excluded || str_starts_with($relative, $excluded . '/')) return true;
    }
    return false;
}

function bc_project_stats_asset_categories(): array
{
    return [
        'image' => ['png','jpg','jpeg','webp','gif','svg','ico','bmp','avif','xcf'],
        'video' => ['mp4','webm','mov','m4v','ogv'],
        'text'  => ['txt','json','xml','csv','md','markdown','yml','yaml','ini','fods','html','css','js','php','webmanifest'],
        'audio' => ['mp3','wav','ogg','oga','m4a','aac','flac'],
    ];
}

function bc_project_stats_code_extensions(): array
{
    return ['php','js','mjs','cjs','css','html','htm'];
}

function bc_project_stats_empty_bucket(string $label): array
{
    return ['label' => $label, 'count' => 0, 'bytes' => 0, 'humanBytes' => '0 B'];
}

function bc_project_stats_human_bytes(int $bytes): string
{
    $units = ['B','KB','MB','GB','TB'];
    $value = max(0, $bytes);
    $i = 0;
    while ($value >= 1024 && $i < count($units) - 1) {
        $value /= 1024;
        $i++;
    }
    if ($i === 0) return (string)((int)$value) . ' B';
    return number_format((float)$value, $value >= 100 ? 0 : ($value >= 10 ? 1 : 2), ',', '.') . ' ' . $units[$i];
}

function bc_project_stats_format_duration(int $seconds): string
{
    $seconds = max(0, $seconds);
    $days = intdiv($seconds, 86400);
    $seconds %= 86400;
    $hours = intdiv($seconds, 3600);
    $seconds %= 3600;
    $minutes = intdiv($seconds, 60);
    return sprintf('%d:%02d:%02d', $days, $hours, $minutes);
}

function bc_project_stats_count_file_lines(string $path): int
{
    $lines = 0;
    $handle = @fopen($path, 'rb');
    if (!$handle) return 0;
    try {
        while (!feof($handle)) {
            $chunk = fgets($handle);
            if ($chunk === false) break;
            $lines++;
        }
    } finally {
        fclose($handle);
    }
    return $lines;
}

function bc_project_stats_iter_files(string $startDir, string $root): Generator
{
    if (!is_dir($startDir)) return;
    $iterator = new RecursiveIteratorIterator(
        new RecursiveCallbackFilterIterator(
            new RecursiveDirectoryIterator($startDir, FilesystemIterator::SKIP_DOTS),
            static function (SplFileInfo $current) use ($root): bool {
                if ($current->isLink()) return false;
                if ($current->isDir()) return !bc_project_stats_is_excluded($current->getPathname(), $root);
                return $current->isFile();
            }
        ),
        RecursiveIteratorIterator::LEAVES_ONLY
    );
    foreach ($iterator as $file) {
        if ($file instanceof SplFileInfo && $file->isFile()) yield $file;
    }
}

function bc_project_stats_build_marker(): array
{
    $root = bc_project_stats_root();
    $source = '';
    foreach ([$root . '/src/version.js', $root . '/js/config/config-build.js'] as $candidate) {
        if (is_file($candidate)) {
            $source .= "\n" . (string)@file_get_contents($candidate);
        }
    }
    $pick = static function (string $key, string $fallback = '') use ($source): string {
        if (preg_match('/\\b' . preg_quote($key, '/') . '\\s*:\\s*["\\\']([^"\\\']+)["\\\']/', $source, $m)) return $m[1];
        return $fallback;
    };
    return [
        'version' => $pick('VERSION', '1.9.8'),
        'patchVersion' => $pick('PATCH_VERSION', '1.9.8:7'),
        'clientVersion' => $pick('CLIENT_VERSION', 'BCBSDC2-1.9.8'),
        'codeCacheVersion' => $pick('CODE_CACHE_VERSION', ''),
        'buildHash' => $pick('BUILD_HASH', ''),
        'buildChannel' => $pick('BUILD_CHANNEL', ''),
    ];
}

function bc_project_stats_snapshot(): array
{
    $root = bc_project_stats_root();
    $assetRoot = $root . '/assets';
    $assetCategoryExtensions = bc_project_stats_asset_categories();
    $extensionToCategory = [];
    foreach ($assetCategoryExtensions as $category => $extensions) {
        foreach ($extensions as $extension) $extensionToCategory[$extension] = $category;
    }
    $assetLabels = [
        'image' => 'Bilddaten',
        'video' => 'Videodaten',
        'text' => 'Textdaten',
        'audio' => 'Audiodaten',
        'other' => 'Sonstige Assets',
    ];
    $assetBuckets = [];
    foreach ($assetLabels as $key => $label) $assetBuckets[$key] = bc_project_stats_empty_bucket($label);
    $assetTotal = bc_project_stats_empty_bucket('Assets gesamt');

    foreach (bc_project_stats_iter_files($assetRoot, $root) as $file) {
        $bytes = (int)$file->getSize();
        $extension = strtolower(pathinfo($file->getFilename(), PATHINFO_EXTENSION));
        $category = $extensionToCategory[$extension] ?? 'other';
        $assetBuckets[$category]['count']++;
        $assetBuckets[$category]['bytes'] += $bytes;
        $assetTotal['count']++;
        $assetTotal['bytes'] += $bytes;
    }
    foreach ($assetBuckets as $key => $bucket) $assetBuckets[$key]['humanBytes'] = bc_project_stats_human_bytes((int)$bucket['bytes']);
    $assetTotal['humanBytes'] = bc_project_stats_human_bytes((int)$assetTotal['bytes']);

    $projectFileCount = 0;
    $projectBytes = 0;
    $codeFileCount = 0;
    $codeLineCount = 0;
    $codeExtensions = array_flip(bc_project_stats_code_extensions());
    foreach (bc_project_stats_iter_files($root, $root) as $file) {
        $projectFileCount++;
        $projectBytes += (int)$file->getSize();
        $extension = strtolower(pathinfo($file->getFilename(), PATHINFO_EXTENSION));
        if (isset($codeExtensions[$extension])) {
            $codeFileCount++;
            $codeLineCount += bc_project_stats_count_file_lines($file->getPathname());
        }
    }

    $tzName = (string)($GLOBALS['BC_CONFIG']['timezone'] ?? getenv('BCBSDC_TIMEZONE') ?: 'Europe/Berlin');
    try { $timezone = new DateTimeZone($tzName); } catch (Throwable $e) { $timezone = new DateTimeZone('Europe/Berlin'); }
    $startRaw = (string)(getenv('BCBSDC_PROJECT_START_ISO') ?: getenv('BCBSDC_PROJECT_STARTED_AT') ?: '2026-05-01T00:00:00+02:00');
    try { $start = new DateTimeImmutable($startRaw, $timezone); } catch (Throwable $e) { $start = new DateTimeImmutable('2026-05-01T00:00:00+02:00', $timezone); }
    $now = new DateTimeImmutable('now', $timezone);
    $durationSeconds = max(0, $now->getTimestamp() - $start->getTimestamp());

    return [
        'ok' => true,
        'source' => 'server_filesystem_live_scan',
        'calculatedAt' => $now->format(DATE_ATOM),
        'cachePolicy' => 'no-store',
        'build' => bc_project_stats_build_marker(),
        'assets' => [
            'root' => 'assets/',
            'total' => $assetTotal,
            'categories' => $assetBuckets,
        ],
        'project' => [
            'root' => './',
            'filesTotal' => $projectFileCount,
            'bytesTotal' => $projectBytes,
            'humanBytesTotal' => bc_project_stats_human_bytes($projectBytes),
            'codeFilesTotal' => $codeFileCount,
            'codeLinesTotal' => $codeLineCount,
            'developmentStartedAt' => $start->format(DATE_ATOM),
            'developmentDurationSeconds' => $durationSeconds,
            'developmentDuration' => bc_project_stats_format_duration($durationSeconds),
            'developmentDurationLabel' => 'Tage:Stunden:Minuten',
        ],
    ];
}

function bc_project_stats_send_no_store_headers(): void
{
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
}
