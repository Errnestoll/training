// Робота без інтернету: застосунок, шрифти й модуль Excel зберігаються в телефоні.
const V = 'trening-v1';
const CORE = ['./', './index.html', './icon.png', './hero.jpg'];
const EXT = [
  'https://fonts.googleapis.com/css2?family=Exo+2:wght@400;500;600;700;800&family=Permanent+Marker&display=swap',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];
const EXT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V).then(c =>
      c.addAll(CORE).then(() =>
        Promise.all(EXT.map(u =>
          fetch(u, { mode: 'cors' }).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})
        ))
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Мережа з обмеженням часу: у залі з поганим зв'язком не чекаємо довше 3 секунд.
function netFirst(req) {
  return caches.open(V).then(c => {
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    const slow = new Promise(res => setTimeout(res, 3000)).then(() =>
      c.match(req, { ignoreSearch: true }).then(m => m || net)
    );
    return Promise.race([net, slow]).catch(() =>
      c.match(req, { ignoreSearch: true }).then(m => m || c.match('./index.html'))
    );
  });
}

function cacheFirst(req) {
  return caches.open(V).then(c =>
    c.match(req).then(m => m || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') c.put(req, r.clone());
      return r;
    }))
  );
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
      e.respondWith(netFirst(req));
    } else {
      e.respondWith(cacheFirst(req));
    }
  } else if (EXT_HOSTS.includes(url.hostname)) {
    e.respondWith(cacheFirst(req));
  }
});
