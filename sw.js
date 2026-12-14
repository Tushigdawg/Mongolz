// =====================================================
// sw.js — service worker (PWA): сайт открывается без интернета.
// • При установке кладёт в кэш страницы, стили и скрипты (список CORE).
// • Страницы (переходы): сначала сеть, если её нет — копия из кэша, иначе offline.html.
// • Картинки, CSS и JS: берём из кэша и тихо обновляем в фоне (stale-while-revalidate).
// • Запросы к /api/ и чужим сайтам (карта) не трогаем.
// Работает только на https:// и http://localhost (не на file://).
// =====================================================
const VERSION = 'mongolz-v3';
const CORE = [
  './',
  'offline.html',
  'about.html',
  'account.html',
  'admin.html',
  'alerts.html',
  'article.html',
  'cart.html',
  'catalog.html',
  'checkout.html',
  'club.html',
  'compare.html',
  'contacts.html',
  'css/extra.css',
  'css/extras.css',
  'css/features.css',
  'css/mongolz.css',
  'css/polish.css',
  'css/responsive.css',
  'css/services.css',
  'css/shop.css',
  'css/style.css',
  'favicon.svg',
  'favorites.html',
  'gift-cards.html',
  'gift-finder.html',
  'images/apple-touch-icon.png',
  'images/hero-desktop.svg',
  'images/hero-mobile.svg',
  'images/hero-tablet.svg',
  'images/icon-192.png',
  'images/icon-512.png',
  'images/icon-maskable-512.png',
  'index.html',
  'invoice.html',
  'journal.html',
  'js/account-shop.js',
  'js/admin-catalog.js',
  'js/admin.js',
  'js/alerts.js',
  'js/auth.js',
  'js/basics.js',
  'js/calculator.js',
  'js/cart.js',
  'js/catalog.js',
  'js/checkout.js',
  'js/club.js',
  'js/compare.js',
  'js/data.js',
  'js/extras.js',
  'js/favorites.js',
  'js/features.js',
  'js/gift-cards.js',
  'js/gift-finder.js',
  'js/home.js',
  'js/invoice.js',
  'js/journal-data.js',
  'js/journal.js',
  'js/main.js',
  'js/masters.js',
  'js/notify.js',
  'js/order.js',
  'js/returns.js',
  'js/reviews.js',
  'js/services-ui.js',
  'js/shop-core.js',
  'js/size-guide.js',
  'js/support.js',
  'js/utils.js',
  'js/validation.js',
  'lab.html',
  'login.html',
  'manifest.webmanifest',
  'masters.html',
  'order.html',
  'product.html',
  'returns.html',
  'services.html',
  'size-guide.html',
  'support.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null)))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || caches.match('offline.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
