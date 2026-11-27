/**
 * TowWise PWA Service Worker (v3.0)
 * Offline-first caching for app shell, icons, photography, and vehicle lookups.
 * Explicitly bypasses /media/ video binaries so narrated MP4s stream on demand
 * without bloating offline PWA cache storage.
 */

const CACHE_NAME = "towwise-v3.1.1";
const PRECACHE_ASSETS = [
  "/",
  "/guides",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/apple-touch-icon.png",
  "/opengraph-image.png",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/icon.svg",
  "/assets/aiden-frazier-EKNVOn3zWUw-unsplash.jpg",
  "/assets/eugene-chystiakov-Iib52-P3NO4-unsplash.jpg",
];

// Install: Pre-cache core shell & lightweight static assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate: Clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch: Smart caching strategy
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignore non-GET requests or non-HTTP schemes
  if (request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  // Bypass large narrated video streams in /media/ (stream directly over network)
  if (
    url.pathname.startsWith("/media/") &&
    (url.pathname.endsWith(".mp4") || url.pathname.endsWith(".webm"))
  ) {
    return;
  }

  // Static Assets (_next/static, icons, assets, images): Cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".vtt")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // API Routes (/api/towing, /api/vin): Network-first with cache fallback
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // HTML Page Navigation: Network-first with offline shell fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => cached || caches.match("/"))
      )
  );
});
