<?php
/**
 * Admin asset browser for visual editor thumbs and sprite selection.
 * Scans only the whitelisted assets/img subdirectories used by the game.
 */
declare(strict_types=1);

function bc_admin_asset_directories(): array
{
    return [
        'backgnd' => 'Backgrounds',
        'enemy' => 'Enemies',
        'endboss' => 'Endboss',
        'drone' => 'Drones',
        'hud' => 'HUD',
        'items' => 'Items',
        'badges' => 'Badges',
        'minigame' => 'Minigame',
        'pod' => 'Pods',
        'projectile' => 'Projectiles',
        'content' => 'Content',
    ];
}

function bc_admin_asset_public_path(string $category, string $file): string
{
    $category = preg_replace('/[^a-z0-9_-]/i', '', $category) ?: 'items';
    $file = str_replace('\\', '/', $file);
    $file = ltrim($file, '/');
    return 'assets/img/' . $category . '/' . $file;
}

function bc_admin_asset_key_from_file(string $category, string $relativeFile): string
{
    $base = pathinfo($relativeFile, PATHINFO_FILENAME);
    $base = preg_replace('/[^a-z0-9]+/i', ' ', $base) ?: $base;
    $parts = preg_split('/\s+/', trim((string)$base)) ?: [];
    $camel = '';
    foreach ($parts as $i => $part) {
        $part = strtolower($part);
        $camel .= $i === 0 ? $part : ucfirst($part);
    }
    return ($category === 'items' ? 'item' : ($category === 'enemy' ? 'enemy' : $category)) . ucfirst($camel ?: 'asset');
}

function bc_admin_assets_list(): array
{
    $root = realpath(__DIR__ . '/../assets/img');
    $dirs = bc_admin_asset_directories();
    $allowedExt = ['png'=>true,'jpg'=>true,'jpeg'=>true,'webp'=>true,'gif'=>true,'svg'=>true];
    $items = [];

    foreach ($dirs as $dir => $label) {
        $base = $root ? realpath($root . '/' . $dir) : false;
        if (!$base || !is_dir($base)) {
            continue;
        }
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST
        );
        foreach ($iterator as $fileInfo) {
            if (!$fileInfo->isFile()) continue;
            $ext = strtolower($fileInfo->getExtension());
            if (!isset($allowedExt[$ext])) continue;
            $full = $fileInfo->getRealPath();
            if (!$full) continue;
            $relative = str_replace('\\', '/', substr($full, strlen($base) + 1));
            if (str_contains($relative, '..')) continue;
            $path = bc_admin_asset_public_path($dir, $relative);
            $items[] = [
                'key' => bc_admin_asset_key_from_file($dir, $relative),
                'category' => $dir,
                'categoryLabel' => $label,
                'file' => basename($relative),
                'relative' => $relative,
                'path' => $path,
                'size' => (int)$fileInfo->getSize(),
                'mtime' => (int)$fileInfo->getMTime(),
            ];
            if (count($items) >= 2500) break 2;
        }
    }

    usort($items, static fn(array $a, array $b): int => [$a['category'], $a['file']] <=> [$b['category'], $b['file']]);
    return [
        'ok' => true,
        'rootExists' => (bool)$root,
        'basePath' => 'assets/img/',
        'directories' => array_map(static fn($key, $label): array => ['key'=>$key,'label'=>$label,'path'=>'assets/img/'.$key.'/'], array_keys($dirs), array_values($dirs)),
        'count' => count($items),
        'items' => $items,
    ];
}
