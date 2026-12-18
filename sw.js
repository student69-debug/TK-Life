/* TK Life (was TK SchoolHub) service worker (13 Dec 2026, owner: "ทำให้ติดตั้งเป็นแอปได้เลย"): makes the site installable and keeps
   program files that carry a ?v= stamp (js / css / pictures, this site's and the Student Life files the student page loads)
   in Cache Storage 'tklife-static'. Never pages (index.html), never Supabase, never data. Own cache name: never sa-* / thk-acad-*.
   Push (13 Dec 2026): devices saved with app 'hub' get every department's notification; tap = open the hub with ?go=<#/route>
   (staff go on to that department's page). App-icon number kept as ONE number in Cache Storage 'tklife-badge' (no data). */
const STATIC = 'tklife-static'; // own names: Cache Storage is shared by the whole github.io origin (the old /TK-SchoolHub/ worker used hub-*)
const BADGE = 'tklife-badge';
async function getBadge() { try { const r = await (await caches.open(BADGE)).match('/n'); return r ? Number(await r.text()) || 0 : 0; } catch (x) { return 0; } }
async function setBadge(n) {
  n = Math.max(0, Math.min(999, Number(n) || 0));
  try { await (await caches.open(BADGE)).put('/n', new Response(String(n))); } catch (x) { /* number only */ }
  try { if (self.navigator.setAppBadge) { if (n) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge(); } } catch (x) { /* not supported */ }
}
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
// one badge change at a time: two pushes arriving together would both read n and both write n + 1
let badgeQ = Promise.resolve();
const queueBadge = (f) => (badgeQ = badgeQ.then(f, f));
self.addEventListener('message', (e) => { if (e.data && typeof e.data.badge === 'number') e.waitUntil(queueBadge(() => setBadge(e.data.badge))); });
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  const url = typeof d.url === 'string' && /^#\//.test(d.url) ? d.url : '#/';
  e.waitUntil(Promise.all([self.registration.showNotification(d.title || 'ศูนย์รวมทุกฝ่าย', {
    body: d.body || '', icon: 'img/icon-192.png?v=20261218c', badge: 'img/favicon.png?v=20261218c', lang: 'th',
    tag: d.tag || undefined, renotify: !!d.tag, data: { url, tag: typeof d.tag === 'string' ? d.tag : '' },
  }), queueBadge(() => getBadge().then((n) => setBadge(n + 1)))]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '#/', tag = (e.notification.data && e.notification.data.tag) || '';   // tag 'hr-…' = TK HR
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((c) => c.url.startsWith(self.registration.scope));
    if (open) { open.postMessage({ go: url, tag }); return open.focus(); }
    return self.clients.openWindow(self.registration.scope + '?go=' + encodeURIComponent(url) + (tag ? '&tag=' + encodeURIComponent(tag) : ''));
  })());
});
