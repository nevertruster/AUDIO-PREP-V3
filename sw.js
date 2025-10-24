const CACHE_NAME = 'live-concert-report-v' + self.VITE_BUILD_ID;
const urlsToCache = [
  '/',
  '/index.html',
  '/index.tsx',
  '/manifest.json',
  '/pwa-icon.svg',
  'https://cdn.tailwindcss.com',
  'https://rsms.me/inter/inter.css',
  'https://aistudiocdn.com/react-dom@^19.2.0/',
  'https://aistudiocdn.com/react-dom@^19.2.0',
  'https://aistudiocdn.com/react@^19.2.0/',
  'https://aistudiocdn.com/react@^19.2.0',
  'https://aistudiocdn.com/@google/genai@^1.25.0'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        // Use fetch with cache: 'no-store' to ensure we get fresh resources during install
        const cachePromises = urlsToCache.map(urlToCache => {
            return fetch(urlToCache, { cache: 'no-store' })
                .then(response => {
                    if (!response.ok) {
                        throw new TypeError('bad response status');
                    }
                    return cache.put(urlToCache, response);
                })
                .catch(err => {
                    console.warn(`Skipping caching for ${urlToCache}: ${err}`);
                });
        });
        return Promise.all(cachePromises);
      })
  );
});



self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
