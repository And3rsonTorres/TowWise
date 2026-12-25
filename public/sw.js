/**
 * TowWise PWA Service Worker (v4.0.0)
 * Offline-first caching for same-origin app shell, icons, photography, and lookups.
 * Bypasses /media/ video binaries and cross-origin traffic, and always resolves
 * respondWith() to a valid Response (never undefined) on offline cache misses.
 */

const CACHE_NAME = "towwise-v4.5.0";
const PRECACHE_ASSETS = [
  "/",
  "/vehicles",
  "/tow-capacity",
  "/compare",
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

const STATIC_EXT = /\.(?:jpg|png|svg|ico|vtt)$/;
const MEDIA_VIDEO = /\.(?:mp4|webm)$/;

const cachePut = (request, response) => {
  if (response && response.status === 200 && response.type === "basic") {
    const clone = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
  }
  return response;
};

const offlineResponse = (json = false) =>
  json
    ? new Response(JSON.stringify({ error: "Offline and no cached data available." }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      })
    : new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : null))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GET requests; bypass large /media/ video streams
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/media/") && MEDIA_VIDEO.test(url.pathname)) return;

  // Static assets (_next/static, icons, assets, images): Cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    STATIC_EXT.test(url.pathname)
  ) {
    event.respondWith(
      caches
        .match(request)
        .then((cached) => cached || fetch(request).then((res) => cachePut(request, res)))
        .catch(() => offlineResponse(false))
    );
    return;
  }

  // API routes (/api/towing, /api/vin): Network-first with guaranteed fallback Response
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((res) => cachePut(request, res))
        .catch(() => caches.match(request).then((cached) => cached || offlineResponse(true)))
    );
    return;
  }

  // HTML page navigation: Network-first with offline shell fallback
  event.respondWith(
    fetch(request)
      .then((res) => cachePut(request, res))
      .catch(() => caches.match(request).then((c) => c || caches.match("/")).then((c) => c || offlineResponse(false)))
  );
});
