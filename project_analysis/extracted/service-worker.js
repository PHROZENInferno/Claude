/* BudCatcher BudStorm Drop Control service worker - 1.9.8:25 version-hall-profile-return-r25 */
// Legacy smoke cache token: BCBSDC2-1.9.8-attract-ads-fullplay-r10
// Legacy smoke cache token: BCBSDC2-1.9.8-pi-gameplay-perf-r11
// Legacy smoke cache token: BCBSDC2-1.9.8-level-transition-spawn-reset-r12
const BCBSDC_SW_VERSION = 'BCBSDC2-1.9.8-version-hall-profile-return-r25';
const BCBSDC_ASSET_CACHE_VERSION = 'assetpack-core-2026-06-01-r25';
const STATIC_CACHE = `bcbsdc-static-${BCBSDC_SW_VERSION}`;
const RUNTIME_CACHE = `bcbsdc-runtime-${BCBSDC_SW_VERSION}`;
const ASSET_CACHE = `bcbsdc-assets-${BCBSDC_ASSET_CACHE_VERSION}`;
const OFFLINE_URL = './offline.html';
const PRECACHE = [
  './', './index.html', './offline.html', './manifest.json', './manifest.webmanifest',
  './css/base.css', './css/mobile.css', './src/version.js', './js/boot/loader.js', './js/boot/loader-manifest.js',
  './js/core/performance-mode.js', './js/data/attract-mode-data.js', './js/ui/attract-video-overlay.js', './js/systems/idle-attract-system.js',
  './android-chrome-192x192.png', './android-chrome-512x512.png', './apple-touch-icon.png'
];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => /^bcbsdc-/i.test(key)).map((key) => caches.delete(key)))).then(() => caches.open(STATIC_CACHE)).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => {
    if (!/^bcbsdc-/i.test(key)) return false;
    if (key === STATIC_CACHE || key === RUNTIME_CACHE || key === ASSET_CACHE) return false;
    if (/^bcbsdc-assets-/i.test(key)) return key !== ASSET_CACHE;
    return true;
  }).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
async function clearLanguageNavigationCache() {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const requests = await cache.keys();
    await Promise.all(requests.filter((request) => {
      try {
        const url = new URL(request.url);
        return request.mode === 'navigate' || /\/(?:index\.html)?$/.test(url.pathname);
      } catch (_) {
        return false;
      }
    }).map((request) => cache.delete(request)));
  } catch (_) {}
}
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'CLEAR_BCBSDC_CACHES') {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => /^bcbsdc-/i.test(key)).map((key) => caches.delete(key)))));
  }
  if (event.data && event.data.type === 'BCBSDC_LANGUAGE_SWITCH') {
    event.waitUntil(clearLanguageNavigationCache());
  }
});
function isApiRequest(url) { return /\/server\/api\.php(?:\/|$)|\/api\//.test(url.pathname); }
function isLiveStatsRequest(url) {
  const target = `${url.pathname}${url.search}`;
  return /\/(?:api\/)?(?:project\/stats|info\/project-stats|admin\/project-stats)\b/i.test(target);
}
function isPackAsset(url) { return /\/assets\//i.test(url.pathname); }
function isVideoAsset(request, url) {
  return request.destination === 'video' || /\.(?:mp4|webm|mov|m4v)$/i.test(url.pathname);
}
function isStaticAsset(request, url) {
  if (request.destination && ['style','script','image','font','audio','video','manifest'].includes(request.destination)) return true;
  return /\.(?:js|css|png|jpg|jpeg|webp|gif|ico|svg|woff2?|ttf|mp3|wav|ogg|m4a|aac|mp4|webm|webmanifest|json)$/i.test(url.pathname) && !isApiRequest(url);
}
async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (request.method === 'GET' && response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}
async function cacheFirst(request, cacheName = STATIC_CACHE) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

function isCodeAsset(request, url) {
  if (request.destination && ['script','style','manifest'].includes(request.destination)) return true;
  return /\.(?:js|css|webmanifest|json)$/i.test(url.pathname) && !isApiRequest(url);
}
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isLiveStatsRequest(url)) {
    event.respondWith(fetch(request).catch(() => new Response(JSON.stringify({ ok:false, offline:true, error:'offline_project_stats' }), { headers:{ 'Content-Type':'application/json', 'Cache-Control':'no-store' }, status:200 })));
    return;
  }
  if (isApiRequest(url)) {
    event.respondWith(networkFirst(request).catch(() => new Response(JSON.stringify({ ok:false, offline:true, error:'offline' }), { headers:{ 'Content-Type':'application/json' }, status:200 })));
    return;
  }
  // Video range requests must bypass Cache Storage. Otherwise MP4 streaming can
  // break on mobile browsers when the Attract Mode starts actionplay.mp4 or
  // tutorialplay.mp4 from the menu idle loop.
  if (isVideoAsset(request, url) && request.headers.has('range')) {
    event.respondWith(fetch(request));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
      return response;
    }).catch(async () => (await caches.match(OFFLINE_URL)) || (await caches.match('./index.html')) || Response.error()));
    return;
  }
  if (isCodeAsset(request, url)) {
    event.respondWith(networkFirst(request).catch(() => caches.match(request)));
    return;
  }
  if (isStaticAsset(request, url)) {
    event.respondWith(cacheFirst(request, isPackAsset(url) ? ASSET_CACHE : STATIC_CACHE).catch(() => caches.match(request)));
  }
});
