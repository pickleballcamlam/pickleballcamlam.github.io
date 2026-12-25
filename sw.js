/* Service worker — PWA Cộng Đồng Pickleball Cam Lâm (01/12/2026).
   Nguyên tắc: KHÔNG bao giờ cache version.json và KHÔNG cache-first
   trang HTML — bộ tự cập nhật bản mới (fetch version.json, cache no-store)
   phải luôn thấy bản mới nhất. Chỉ cache ảnh/font/tĩnh (cùng origin) để
   mở lại nhanh; điều hướng luôn đi mạng trước, rớt mạng mới dùng cache. */
var CACHE = 'camlam-pwa-v2';
var STATIC_RE = /\.(?:png|jpe?g|gif|webp|svg|ico|woff2?|ttf|css|js)$/i;

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // Chỉ xử lý cùng origin; Apps Script, Google Fonts, GA... đi thẳng mạng.
  if (url.origin !== self.location.origin) return;
  // version.json: LUÔN đi mạng, không cache (bộ tự cập nhật phụ thuộc vào nó).
  if (url.pathname.endsWith('version.json')) return;
  // Điều hướng (mở trang): mạng trước, rớt mạng mới dùng cache.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  // Ảnh/font/css/js cùng origin: cache-first, cập nhật ngầm.
  if (STATIC_RE.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
