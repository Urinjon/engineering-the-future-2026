/* Engineering the Future — offline service worker (generated at build time). */
const VERSION = '77c0269810e4';
const CACHE = `etf-${VERSION}`;
const RUNTIME = 'etf-runtime';
const PRECACHE = ["./","assets/app-AFVAYNCM.css","assets/app-LUJIUJIU.js","assets/chunks/About-CGAJIYNI.js","assets/chunks/Admin-WNMRX53J.js","assets/chunks/Exhibition-NLQEBHMG.js","assets/chunks/ExpoMode-E3ACIV5A.js","assets/chunks/Fishbone-HTADREBZ.js","assets/chunks/Home-UGQQQE43.js","assets/chunks/Inventions-BXCKHNBM.js","assets/chunks/Journey-NYWW5AFQ.js","assets/chunks/Lab-L237YP6Q.js","assets/chunks/NotFound-U4F3N2QF.js","assets/chunks/Projects-P2LL2K32.js","assets/chunks/RescueBot-MZ72CQ3I.js","assets/chunks/Resources-GW2PMRK7.js","assets/chunks/SmartCity-7O3YJOTC.js","assets/chunks/Survey-UYRZ5S2I.js","assets/chunks/SurveyRespond-7YQVPBPF.js","assets/chunks/Timeline-W2DYOKVR.js","assets/chunks/University-EYVDNGUY.js","assets/chunks/chunk-2LIX4K3Y.js","assets/chunks/chunk-6LUVASH3.js","assets/chunks/chunk-BIU4TXWW.js","assets/chunks/chunk-BKEJUXYU.js","assets/chunks/chunk-DRZ5CLVF.js","assets/chunks/chunk-E4GDTSUK.js","assets/chunks/chunk-JA22DYOD.js","assets/chunks/chunk-JH2HYDEN.js","assets/chunks/chunk-NJMQF7KV.js","assets/chunks/chunk-O5OHQLLX.js","assets/chunks/chunk-PYVG566N.js","assets/chunks/chunk-SDGST6V5.js","assets/chunks/chunk-WPNNJXJ7.js","assets/chunks/chunk-WYKDVNH4.js","assets/chunks/chunk-XCMLN7J6.js","assets/chunks/chunk-ZWJEOPUW.js","content/m09-inventions.json","content/m10-survey.json","content/m11-university.json","content/m12-rescuebot.json","content/m13-smart-city.json","content/m14-journey.json","content/m15-timeline.json","content/m16-fishbone.json","content/portfolio.json","fonts/inter-400.woff","fonts/inter-500.woff","fonts/inter-600.woff","fonts/interdisplay-300.woff","fonts/interdisplay-600.woff","fonts/interdisplay-700.woff","fonts/mono-400.woff","icons/icon-192.png","icons/icon-512.png","icons/logo-mark.svg","index.html","manifest.webmanifest"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // API: always network. Survey results must never be served stale as if live.
  if (url.pathname.startsWith('/api/')) return;

  // Content JSON: network first so edits from the admin panel show up, cache as fallback.
  if (url.pathname.includes('/content/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true })),
    );
    return;
  }

  // Navigation: app shell.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }

  // Static assets: cache first, then network (and remember uploaded media).
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (url.pathname.includes('/uploads/') || url.pathname.includes('/downloads/'))) {
            const copy = res.clone();
            caches.open(RUNTIME).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
