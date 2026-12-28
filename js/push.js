/* TK SchoolHub notifications (13 Dec 2026, owner: "ทำแจ้งเตือนและเลขแดงบนไอคอนแอปเลย"), copied from THK-Academic js/push.js.
   Devices are saved with p_app 'hub': private.push_notify sends EVERY department's notifications to them too.
   Same API as Student Life's Push (register / slot / fill / fillAll / badge), so Student Life's student page, which the hub
   loads, shows the "turn on" line and sets the icon number through this file. Calls the database through window.Hub.rpc. */
(function () {
  const { icon, esc } = UI;
  const MAIN = 'https://student69-debug.github.io/TK-Life/';
  const framed = () => { try { return window.top !== window.self; } catch (e) { return true; } };
  const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const able = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let reg = null, listening = false;
  const BRAVE = 'brave-push-off';
  const BRAVE_HTML = '<b>เบราว์เซอร์ Brave ปิดบริการแจ้งเตือนไว้</b> · พิมพ์ <code>brave://settings/privacy</code> ในช่องที่อยู่เว็บ → เปิด <b>"Use Google services for push messaging"</b> → ปิดแล้วเปิด Brave ใหม่ แล้วกดเปิดการแจ้งเตือนอีกครั้ง (หรือใช้ Chrome / Edge)';
  const rpc = (fn, args) => window.Hub.rpc(fn, args);

  async function register() {
    if (!('serviceWorker' in navigator) || framed() || location.protocol !== 'https:') return null;
    try { reg = await navigator.serviceWorker.register('sw.js'); } catch (e) { reg = null; }
    if (!listening) {
      listening = true;
      navigator.serviceWorker.addEventListener('message', (e) => { const go = e.data && e.data.go; if (typeof go === 'string' && window.Hub) Hub.go(go, e.data.tag); });
    }
    return reg;
  }
  async function sub() {
    const r = reg || (await navigator.serviceWorker.getRegistration());
    return r ? r.pushManager.getSubscription() : null;
  }
  let checked, confirmation;
  // a device saved for this account is not saved again on every page load (push_subscribe is a database write): 12 h per
  // account + device, kept on this device only, removed by off() at sign-out. Rights stay in the database (push_subscribe / RLS).
  const OK_KEY = 'tklife-push-ok', OK_TTL = 12 * 36e5;
  const uid = () => (window.Hub && Hub.uid && Hub.uid()) || '';
  const okGet = (ep) => { try { const o = JSON.parse(localStorage.getItem(OK_KEY)); return !!(o && uid() && o.u === uid() && o.e === ep && Date.now() - o.t < OK_TTL); } catch (e) { return false; } };
  const okSet = (ep) => { try { if (uid()) localStorage.setItem(OK_KEY, JSON.stringify({ u: uid(), e: ep, t: Date.now() })); } catch (e) { /* storage blocked */ } };
  const okDrop = () => { try { localStorage.removeItem(OK_KEY); } catch (e) { /* */ } };
  async function confirmDevice(s) {
    const j = s.toJSON();
    await rpc('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent, p_app: 'hub' });
    okSet(j.endpoint);
  }
  async function state() {
    if (framed()) return 'framed';
    if (ios() && !standalone()) return 'ios';
    if (!able()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    const s = Notification.permission === 'granted' && await sub();
    if (!s) return 'off';
    if (checked !== s.endpoint) {
      checked = s.endpoint;
      confirmation = okGet(s.endpoint) ? Promise.resolve('on') : confirmDevice(s).then(() => 'on', () => 'off');
    }
    return confirmation;
  }
  const bytes = (b64) => { const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
  async function enable() {
    const r = reg || (await register());
    if (!r) throw new Error('เบราว์เซอร์นี้ใช้การแจ้งเตือนไม่ได้');
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('ยังไม่ได้อนุญาตการแจ้งเตือน');
    const key = await rpc('push_public_key');
    if (!key) throw new Error('ระบบแจ้งเตือนยังไม่พร้อม ลองใหม่ภายหลัง');
    await navigator.serviceWorker.ready;
    let s = await r.pushManager.getSubscription();
    const created = !s;
    if (!s) {
      try { s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); } catch (e) {
        if (navigator.brave || /push service error/i.test(e.message || '')) throw new Error(BRAVE);
        throw e;
      }
    }
    checked = s.endpoint;
    confirmation = confirmDevice(s).then(() => 'on', () => 'off');
    if (await confirmation === 'off') {
      if (created) { try { await s.unsubscribe(); } catch { /* still offer retry */ } }
      throw new Error('บันทึกเครื่องไม่สำเร็จ ลองอีกครั้ง');
    }
  }

  const slot = () => '<div class="push-slot" data-push-slot></div>';
  async function fill(box) {
    if (!box) return;
    const st = await state().catch(() => 'unsupported');
    const line = (ic, tone, html, btns = '') => `<div class="notice ${tone} push-line">${icon(ic, 'i16')}<span>${html}</span>${btns ? `<span class="push-btns">${btns}</span>` : ''}</div>`;
    const btn = (k, label, cls = 'secondary') => `<button type="button" class="btn ${cls} sm" data-push="${k}">${label}</button>`;
    // turned on = nothing shown; the line stays until the person allows notifications (same as the other sites)
    if (st === 'unsupported' || st === 'on') { box.innerHTML = ''; return; }
    box.innerHTML = st === 'off' ? line('bell', 'info', `<b>รับการแจ้งเตือนบนเครื่องนี้</b> · ${esc('แจ้งเรื่องจากทุกฝ่ายในแอปเดียว')} แม้ไม่ได้เปิดแอป และมีตัวเลขสีแดงบนไอคอน`, btn('on', 'เปิดการแจ้งเตือน', 'primary'))
      : st === 'framed' ? line('bell', 'info', '<b>การแจ้งเตือน</b> เปิดได้เมื่อเข้าจากลิงก์หลัก', `<a class="btn primary sm" href="${MAIN}" target="_blank" rel="noopener">เปิดลิงก์หลัก</a>`)
      : st === 'ios' ? line('smartphone', 'info', `<b>iPhone / iPad:</b> กดปุ่มแชร์ ${icon('share', 'i16')} → <b>เพิ่มไปยังหน้าจอโฮม</b> แล้วเปิดจากไอคอนนั้น จึงเปิดการแจ้งเตือนได้ (iOS 16.4 ขึ้นไป)`)
      : line('bell-off', 'warn', '<b>เครื่องนี้บล็อกการแจ้งเตือนไว้</b> · เปิดได้ที่การตั้งค่าเว็บไซต์ / การตั้งค่าแอป → การแจ้งเตือน → อนุญาต แล้วเปิดแอปใหม่');
    UI.refreshIcons();
    box.querySelectorAll('[data-push]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await enable();
        UI.toast('เปิดการแจ้งเตือนแล้ว · ระบบส่งการแจ้งเตือนทดสอบให้ 1 ครั้ง', 'success');
        rpc('push_test', { p_app: 'hub' }).catch(() => {});
      } catch (e) {
        if (e.message === BRAVE) { box.innerHTML = line('bell-off', 'warn', BRAVE_HTML, btn('on', 'ลองอีกครั้ง', 'primary')); UI.refreshIcons(); box.querySelector('[data-push]').addEventListener('click', () => fill(box)); return; }
        UI.toast(e.message || String(e), 'error');
      }
      fill(box);
    }));
  }
  const fillAll = (root) => (root || document).querySelectorAll('[data-push-slot]').forEach(fill);

  // red number on the installed app's icon: the page sets it to its own count; the worker adds 1 per notification while closed
  function badge(n) {
    n = Math.max(0, Number(n) || 0);
    try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) { /* not supported */ }
    try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ badge: n }); } catch (e) { /* no worker */ }
  }
  // sign-out on a shared phone: the next person must not get this account's notifications (row removed while still signed in)
  // db = also delete the device row (only possible while this account is still signed in). The two results are told apart:
  // 'ok' | 'fail' | 'timeout' | 'skip' (not asked) | 'none' (this device had no notifications)
  async function off({ db = true, ms = 4000 } = {}) {
    okDrop(); checked = confirmation = undefined;
    const cap = (p) => { let t; return Promise.race([Promise.resolve(p).then((r) => (r === false ? 'fail' : 'ok'), () => 'fail'), new Promise((ok) => { t = setTimeout(() => ok('timeout'), ms); })]).finally(() => clearTimeout(t)); };
    let s = null; if (able()) await cap(sub().then((x) => { s = x; }));
    if (!s) return { db: 'none', browser: 'none' };
    // both at once: a slow database must not stop the browser side (the browser unsubscribe alone already stops delivery)
    const [d, b] = await Promise.all([db ? cap(rpc('push_unsubscribe', { p_endpoint: s.endpoint })) : 'skip', cap(s.unsubscribe())]);
    return { db: d, browser: b };
  }
  window.Push = { register, state, enable, slot, fill, fillAll, badge, off };
})();
