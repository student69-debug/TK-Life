/* TK SchoolHub service worker (13 Dec 2026, owner: "ทำให้ติดตั้งเป็นแอปได้เลย"): makes the site installable and keeps
   program files that carry a ?v= stamp (js / css / pictures, this site's and the Student Life files the student page loads)
   in Cache Storage 'hub-static'. Never pages (index.html), never Supabase, never data. Own cache name: never sa-* / thk-acad-*.
   No push yet (needs push_subs.app + push_notify routing, owned by the other sites). */
const STATIC = 'hub-static';
const FILE = /\.(js|css|png|webp|jpg|jpeg|svg|ico|webmanifest)$/;
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname)) return; // development: files change without a new stamp
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.searchParams.get('v') || !FILE.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(STATIC);
    const hit = await c.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      e.waitUntil((async () => {
        await c.put(r, copy);
        for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await c.delete(k); }
      })().catch(() => {}));
    }
    return res;
  })().catch(() => fetch(r))); // no Cache Storage: plain network
});
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
