/*
 * Keeps the app itself on the device so the till opens without a connection.
 * Pages: the network first, the saved copy when it fails. Built files (/assets, hashed names): the saved
 * copy first, since a name never changes its content. Calls to the API are never touched here.
 */
const CACHE = 'pharmasmart-app-v3'
const SHELL = '/index.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(['/', SHELL, '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png']),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // When the app and Laravel share one address: the API, sign-in, uploads and downloads go straight through.
  if (/^\/(api|sanctum|storage|up)(\/|$)/.test(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          if (response.ok) void caches.open(CACHE).then((cache) => cache.put(SHELL, copy))
          return response
        })
        .catch(() => caches.match(SHELL)),
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || /\.(svg|png|webp|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (saved) =>
          saved ??
          fetch(request).then((response) => {
            const copy = response.clone()
            if (response.ok) void caches.open(CACHE).then((cache) => cache.put(request, copy))
            return response
          }),
      ),
    )
  }
})
