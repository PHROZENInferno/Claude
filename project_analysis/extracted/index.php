<?php require_once __DIR__ . '/server/version.php'; if (!defined('BCBSDC_DEBUG')) define('BCBSDC_DEBUG', false); header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0'); header('Pragma: no-cache'); $cacheBust = bcbsdc_asset_version(BCBSDC_DEBUG); ?>
<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, height=device-height, initial-scale=1, maximum-scale=1, viewport-fit=cover, user-scalable=no">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="BudCatcher">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="theme-color" content="#000000">
  <link rel="manifest" href="manifest.json?v=<?= bcbsdc_h($cacheBust) ?>">
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png?v=<?= bcbsdc_h($cacheBust) ?>">
  <link rel="icon" href="favicon.ico?v=<?= bcbsdc_h($cacheBust) ?>" type="image/x-icon">
  <title>BudCatcher BudStorm - Drop Control</title>
</head>
<body>
  <script>
    window.BCBSDC_DEBUG = false;
    window.BCBSDC_BACKEND_URL = "server/api.php";
    window.BCBSDC_CLIENT_VERSION = <?= json_encode(bcbsdc_client_version(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
    window.BCBSDC_PATCH_VERSION = <?= json_encode(bcbsdc_patch_version(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
    window.BCBSDC_CODE_VERSION = <?= json_encode(bcbsdc_patch_version(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
    window.BCBSDC_CODE_CACHE_VERSION = <?= json_encode($cacheBust, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
    window.BCBSDC_ASSET_VERSION = <?= bcbsdc_asset_version_json(BCBSDC_DEBUG) ?>;
  </script>
  <script src="js/boot/loader.js?v=<?= bcbsdc_h($cacheBust) ?>"></script>
</body>
</html>
