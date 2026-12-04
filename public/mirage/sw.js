const scope = new URL(self.registration.scope)
const prefix = 'mirage-2046:' + scope.pathname + ':'
const version = prefix + 'v4'
const shell = new URL('index.html', scope).href
const assets = new Set([
  'index.html', 'circuit.html', 'js/circuit-view.mjs', 'js/fzz.mjs', 'icon.svg', 'manifest.json', 'css/laboratoire.css', 'js/laboratoire.mjs', 'js/twin-model.mjs',
  'images/mirage-2046.webp', 'circuits/index.json', 'circuits/mobilite.fzz', 'circuits/photovoltaique.fzz',
].map((path) => new URL(path, scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll([...assets])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key !== version && key.startsWith(prefix))
    .map((key) => caches.delete(key)))).then(() => clients.claim()))
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const fromCache = async (key) => (await caches.open(version)).match(key)
  if (request.mode === 'navigate' && url.origin === scope.origin &&
      (url.pathname === scope.pathname || url.pathname === new URL(shell).pathname)) {
    event.respondWith(fetch(request).catch(async () => (await fromCache(shell)) ?? Response.error()))
  } else if (assets.has(url.href)) {
    event.respondWith(fromCache(url.href).then((cached) => cached ?? fetch(request)))
  }
})

