// Tricks Typing service worker (scope /typing/): works offline after the first visit.
// The page is network-first; versioned files (/typing/assets/name.<hash>.ext,
// /assets/sections.<hash>.*, /shared/mini.X.Y.Z.*, /icons/*.vN.*) are cache-first.
// The shared stylesheet is live on adrianlam.com: network-first, with the copy
// from the last visit offline. The app switcher's list (adrianlam.com/apps/) is
// a frame and is never cached here.
const CACHE = 'tricks-typing-v1';
const PAGE = '/typing/';
const SHARED_CSS = 'https://adrianlam.com/shared/1/mini.css';
const VERSIONED = /^\/(typing\/assets|assets|shared|icons)\//;

async function precache() {
  const cache = await caches.open(CACHE);
  const res = await fetch(PAGE, { cache: 'no-cache' });
  const html = await res.clone().text();
  await cache.put(PAGE, res);
  const urls = [...html.matchAll(/(?:href|src)="(\/(?:typing\/assets|assets|shared|icons)\/[^"]+)"/g)].map(m => m[1]);
  // files a stylesheet points at (the template's dog mark)
  for (const css of urls.filter(u => u.endsWith('.css'))) {
    const text = await (await fetch(css)).text();
    for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (!m[1].startsWith('data:')) urls.push(new URL(m[1], location.origin + css).pathname);
    }
  }
  await cache.addAll(urls);
  // drop versioned files the current page no longer uses
  for (const req of await cache.keys()) {
    const p = new URL(req.url).pathname;
    if (VERSIONED.test(p) && !urls.includes(p)) await cache.delete(req);
  }
}

self.addEventListener('install', e => { e.waitUntil(precache().catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tricks-typing-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method === 'GET' && url.href === SHARED_CSS) {
    e.respondWith(caches.open(CACHE).then(cache =>
      fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(SHARED_CSS, res.clone()); return res; })
        .catch(async () => (await cache.match(SHARED_CSS)) ?? Response.error())));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Only the Typing page itself; links out to the courses or Study go to the network.
    if (url.pathname !== PAGE && url.pathname !== '/typing/index.html') return;
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(PAGE, copy));
      // refresh the cached assets in the background when the page changes
      precache().catch(() => {});
      return res;
    }).catch(() => caches.match(PAGE)));
    return;
  }
  if (VERSIONED.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req).catch(() => caches.match(req)));
});
