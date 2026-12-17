// Service worker template. The build fills in the cache version and the list of files to precache (see vite.config.ts).
const CACHE_PREFIX = "edotor-";
const CACHE = CACHE_PREFIX + "__VERSION__";
const PRECACHE = __PRECACHE__;

self.addEventListener("install", event => {
	event.waitUntil(
		caches
			.open(CACHE)
			// Bypass the HTTP cache, which may still hold index.html of the previous version.
			.then(cache =>
				cache.addAll(PRECACHE.map(url => new Request(url, { cache: "no-cache" }))),
			)
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", event => {
	event.waitUntil(
		caches
			.keys()
			.then(keys =>
				Promise.all(
					keys
						.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE)
						.map(k => caches.delete(k)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", event => {
	const { request } = event;
	if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
		return;
	}

	if (request.mode === "navigate") {
		// Network first, so online users always get the latest version. Fall back to the cached app when offline.
		event.respondWith(fetch(request).catch(() => caches.match("./", { cacheName: CACHE })));
		return;
	}

	event.respondWith(caches.match(request).then(cached => cached ?? fetch(request)));
});
