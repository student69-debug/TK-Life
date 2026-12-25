// node tests/run.mjs — pure helpers of js/app.js (no browser, no database)
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const never = new Promise(() => {});
const ctx = {
  console, setInterval: () => 0, setTimeout, clearTimeout, URLSearchParams,
  location: { search: '', pathname: '/' }, history: { replaceState() {} },
  document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} },
  SA_CONFIG: { supabaseUrl: 'x', supabaseKey: 'y' },
  UI: { esc: (s) => String(s), icon: () => '' },
};
ctx.window = ctx;
ctx.window.supabase = { createClient: () => ({ auth: { getSession: () => never, onAuthStateChange() {} } }) };
ctx.window.Push = undefined;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../js/menus.js', import.meta.url), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), ctx);
const { deptOf, noticeHref, findIn, menuHref, acFiles, okHref, scFor, cleanMenu, deptMenus } = ctx.Hub._test;
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('deptOf: academic inbox, repair urls, the rest = student affairs', () => {
  assert.equal(deptOf({ src: 'academic', url: '#/sv/1' }), 'academic');
  assert.equal(deptOf({ url: '#/repair' }), 'general');
  assert.equal(deptOf({ url: '#/apps/leave?tab=list' }), 'life');
  assert.equal(deptOf({ url: null }), 'life');
  assert.equal(deptOf({ url: '#/me', tag: 'hr-leave-new' }), 'hr');
  assert.equal(noticeHref({ url: '#/people', tag: 'hr-x' }), '../TK-HR/#/people');
  assert.equal(menuHref(['hr', 'x', 'people']), '../TK-HR/#/people');
  // a tapped notification carries only its url: THK-Academic routes as in private.push_notify
  assert.equal(deptOf({ url: '#/sv/1' }), 'academic');
  assert.equal(deptOf({ url: '#/sub?x=1' }), 'academic');
  assert.equal(deptOf({ url: '#/svx' }), 'life');
  assert.equal(noticeHref({ url: '#/tt' }), '../THK-Academic/#/tt');
});
t('noticeHref: only #/ routes, always inside the department site', () => {
  assert.equal(noticeHref({ url: '#/apps/nurse?tab=ack' }), '../Student-Affairs---Thk/#/apps/nurse?tab=ack');
  assert.equal(noticeHref({ src: 'academic', url: '#/sv/abc-1' }), '../THK-Academic/#/sv/abc-1');
  assert.equal(noticeHref({ url: '#/repair' }), '../TK-ONE_SERVICE/');
  assert.equal(noticeHref({ url: 'javascript:alert(1)' }), '../Student-Affairs---Thk/');
  assert.equal(noticeHref({ url: '#/x"><script>' }), '../Student-Affairs---Thk/');
  assert.equal(noticeHref({ url: 'https://evil.example/' }), '../Student-Affairs---Thk/');
});
t('hub-menu.json: only safe items, department list replaces the fallback in search', () => {
  const l = cleanMenu('life', [
    { label: 'ขออนุญาตออก', icon: 'door-open', route: 'apps/leave', words: 'ปค.22' },
    { label: 'x', icon: 'bad icon"><script>', route: 'search' },
    { label: 'bad route', icon: 'x', route: 'javascript:alert(1)' },
    { label: 'no route', icon: 'x', route: '' },
    { label: '', route: 'a' }, null, 'str', { label: 'ก'.repeat(41), route: 'a' },
  ]);
  assert.deepEqual(l.map((m) => m[1]), ['ขออนุญาตออก', 'x']);
  assert.equal(l[1][4], '', 'bad icon name dropped');
  assert.equal(menuHref(l[0]), '../Student-Affairs---Thk/#/apps/leave');
  assert.equal(cleanMenu('life', { not: 'a list' }).length, 0);
  assert.equal(cleanMenu('life', Array(30).fill({ label: 'a', route: 'b' })).length, 24);
  deptMenus.life = l;
  assert.ok(findIn('ปค.22').some((m) => m[1] === 'ขออนุญาตออก'), 'search uses the department file');
  assert.ok(!findIn('ทะเบียนครู').length, 'fallback lines of that department are gone');
  delete deptMenus.life;
});
t('menu search: every department, Thai letters, safe links', () => {
  const all = findIn('');
  assert.equal(all.length, ctx.HUB_MENUS.length);
  for (const m of ctx.HUB_MENUS) { assert.ok(['life', 'academic', 'general', 'hr'].includes(m[0]), m[1]); assert.match(m[2], /^[\w\-/?=&.%]*$/, m[1]); }
  const ko = findIn('ก'); assert.ok(new Set(ko.map((m) => m[0])).size >= 2, 'ก hits several departments');
  assert.ok(findIn('ซ่อม').every((m) => m[0] === 'general'));
  assert.ok(findIn('นิเทศ').some((m) => m[0] === 'academic'));
  assert.ok(findIn('วิชาการ').length >= 5, 'department name finds its menus');
  assert.equal(menuHref(['academic', 'x', 'sv/new']), '../THK-Academic/#/sv/new');
  assert.equal(menuHref(['life', 'x', 'apps/leave?tab=list']), '../Student-Affairs---Thk/#/apps/leave?tab=list');
  assert.equal(menuHref(['life', 'x', 'javascript:alert(1)']), '../Student-Affairs---Thk/');
  assert.equal(menuHref(['academic', 'หน้าแรก THK-Academic', '']), './', 'a department home comes back to the hub');
});

t('TK-Academic student module: css + js with their ?v= read from its index.html', () => {
  const [c, j] = acFiles('<link rel="stylesheet" href="css/student-module.css?v=20261214h">\n<script src="js/app.js?v=1"></script><script src="js/student-module.js?v=20261214h"></script>');
  assert.equal(c, 'css/student-module.css?v=20261214h');
  assert.equal(j, 'js/student-module.js?v=20261214h');
  assert.deepEqual([...acFiles('<script src="js/app.js"></script>')], [undefined, undefined]);
});
t('TK-Academic shortcuts: only https / line links become icons', () => {
  assert.ok(okHref('https://line.me/R/ti/g/abc') && okHref('line://ti/g/abc'));
  for (const u of ['javascript:alert(1)', 'http://line.me/x', 'https://a" onclick="x', '', null]) assert.ok(!okHref(u), String(u));
});
t('TK-Academic shortcuts go to the matching child only', () => {
  const list = [{ id: 'line-2-9' }, { id: 'line-1-1' }, { id: 'line-2-19' }, { id: 'tt', g: 1, r: 1 }, { id: 'all' }];
  const ids = (c) => [...scFor(list, c)].map((x) => x.id).join(',');
  assert.equal(ids('ม.2/9 เลขที่ 1 12345'), 'line-2-9,all');
  assert.equal(ids('ม.1/1 เลขที่ 3'), 'line-1-1,tt,all');
  assert.equal(ids(''), 'all');
});
const check = async (name, fn) => { await fn(); n++; console.log('ok', name); };
const { within, studentSignIn, loadSL } = ctx.Hub._test;
await check('push save failure, cleanup, retry and identical badge updates', async () => {
  let active, removed = 0, fail = true;
  const messages = [];
  const sub = { endpoint: 'mock', toJSON: () => ({ endpoint: 'mock', keys: {} }),
    unsubscribe: async () => { removed++; active = null; } };
  const reg = { pushManager: { getSubscription: async () => active, subscribe: async () => active = sub } };
  const env = { UI: ctx.UI, atob, PushManager: {}, location: { protocol: 'https:' },
    Notification: { permission: 'granted', requestPermission: async () => 'granted' },
    navigator: { serviceWorker: { register: async () => reg, getRegistration: async () => reg,
      addEventListener() {}, controller: { postMessage: m => messages.push(m.badge) } } },
    Hub: { rpc: async fn => { if (fn === 'push_public_key') return 'AA'; if (fail) throw Error('offline'); } } };
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/push.js', import.meta.url), 'utf8'), env);
  await assert.rejects(env.Push.enable(), /บันทึกเครื่องไม่สำเร็จ/);
  assert.equal(removed, 1);
  assert.equal(await env.Push.state(), 'off');
  fail = false;
  await env.Push.enable();
  assert.equal(await env.Push.state(), 'on');
  env.Push.badge(2); env.Push.badge(2);
  assert.deepEqual(messages, [2, 2]);
  const calls = [];
  env.Hub.rpc = async (fn, a) => { calls.push(fn + ':' + a.p_endpoint); };
  await env.Push.off(); // sign-out: device row removed, then the browser subscription
  assert.deepEqual(calls, ['push_unsubscribe:mock']);
  assert.equal(removed, 2);
  await env.Push.off(); // nothing left: no call
  assert.equal(calls.length, 1);
  // a database that never answers must not stop the browser side
  active = sub;
  env.Hub.rpc = () => never;
  const done = env.Push.off();
  await new Promise(r => setImmediate(r));
  assert.equal(removed, 3);
  void done;
});
await check('retry only failed Student Life script', async () => {
  const seen = [];
  ctx.fetch = async () => ({ text: async () => '<script src="js/a.js"></script><script src="js/b.js"></script>' });
  ctx.document.createElement = () => ({ remove() {} });
  ctx.document.body = { appendChild(e) {
    seen.push(e.src.split('/').pop());
    queueMicrotask(seen.length === 2 ? e.onerror : e.onload);
  } };
  await assert.rejects(loadSL());
  ctx.Parent = { render() {} };
  await loadSL();
  assert.deepEqual(seen, ['a.js', 'b.js', 'b.js']);
});
await check('optional module timeout', async () => {
  await assert.rejects(within(never, 5), /timeout/);
  assert.equal(await within(Promise.resolve(1), 100), 1);
});
t('consistent local asset versions', () => {
  const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const versions = ['index.html', 'sw.js', 'manifest.webmanifest'].flatMap(p => {
    const stamps = read(p).match(/\?v=\w+/g);
    assert.ok(stamps?.length);
    return stamps;
  });
  assert.equal(new Set(versions).size, 1);
  assert.doesNotMatch(read('js/app.js'), /\?v=\d{8}/);
});
await check('missing token retries, wrong credentials stop immediately', async () => {
  ctx.setTimeout = fn => fn();
  for (const status of [200, 401]) {
    let calls = 0;
    ctx.fetch = async () => { calls++; return { status, ok: status === 200, json: async () => ({}) }; };
    await assert.rejects(studentSignIn('', ''), status === 200 ? /ระบบไม่ว่าง/ : /ไม่ถูกต้อง/);
    assert.equal(calls, status === 200 ? 3 : 1);
  }
});
await check('counts survive refresh failure only for the same account, no false zero badge', async () => {
  const hub = {}, badges = [];
  let data = { life: 7 };
  const env = { ...ctx, document: { ...ctx.document, querySelector: () => hub },
    UI: { ...ctx.UI, refreshIcons() {} }, Push: { register() {}, slot: () => '', fillAll() {}, badge: n => badges.push(n) },
    supabase: { createClient: () => ({ auth: { getSession: () => never, onAuthStateChange() {} },
      rpc: async () => ({ data, error: !data }) }) } };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout; // the counts call is capped by a real timer
  env.window = env;
  const source = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  vm.runInNewContext(source.replace('_test: {', '_test: { staffPage, studentPage, findMenu,'), env);
  const { staffPage, studentPage, findMenu } = env.Hub._test;
  await staffPage({ id: 'a' });
  data = null;
  await staffPage({ id: 'a' });
  assert.match(hub.innerHTML, /แสดงค่าล่าสุด/);
  assert.match(hub.innerHTML, /แจ้งเตือนใหม่ 7/);
  await staffPage({ id: 'b' });
  assert.doesNotMatch(hub.innerHTML, /แสดงค่าล่าสุด|แจ้งเตือนใหม่ 7/);
  assert.deepEqual(badges, [7]);
  const retry = {};
  hub.querySelector = () => retry;
  env.fetch = async () => { throw Error('offline'); };
  await studentPage();
  assert.match(hub.innerHTML, /data-out/);
  assert.match(hub.innerHTML, /ลองใหม่/);
  assert.equal(typeof retry.onclick, 'function');
  let submit, clicked = false;
  const field = { focus() {}, value: '', addEventListener() {}, querySelector: () => ({ click() { clicked = true; } }) };
  env.UI.dialog = options => { submit = options.onSubmit; return { form: { querySelector: () => field } }; };
  findMenu();
  assert.equal(submit(), false);
  assert.ok(clicked);  // a notification tapped while the sign-in page is open: kept for after sign-in, not lost
  const kept = {};
  env.sessionStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: k => { delete kept[k]; } };
  env.Hub.go('#/sv/1', 'sv-issue');
  assert.deepEqual(JSON.parse(kept['tklife-go']).slice(0, 2), ['#/sv/1', 'sv-issue']);
  assert.ok(Date.now() - JSON.parse(kept['tklife-go'])[2] < 5000);
});
await check('department icons: only apps this teacher may use (school switch, own app_access, roles); admins skip own switches', async () => {
  const hub = {};
  const env = { ...ctx, document: { ...ctx.document, querySelector: () => hub }, UI: { ...ctx.UI, refreshIcons() {} },
    supabase: { createClient: () => ({ auth: { getSession: () => never, onAuthStateChange() {} },
      from: (t) => ({ select: () => ({ limit: () => ({ maybeSingle: async () => ({ data: t === 'app_settings' ? { apps: { cctv: false } } : null, error: null }) }) }) }),
      rpc: async () => ({ data: {}, error: null }) }) } };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout; env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8').replace('_test: {', '_test: { staffPage,'), env);
  const { staffPage, findIn, cleanMenu, deptMenus } = env.Hub._test;
  deptMenus.life = cleanMenu('life', [{ label: 'ค้นหา', route: 'search' }, { label: 'ของหาย', route: 'apps/lost', app: 'lost' },
    { label: 'วงจรปิด', route: 'apps/cctv', app: 'cctv' }, { label: 'ทะเบียน', route: 'registry', roles: ['admin', 'grade_head'] }, { label: 'แปลก', route: 'x', app: 'Bad!', roles: 'admin' }]);
  const labels = () => findIn('').filter((m) => m[0] === 'life').map((m) => m[1]).join();
  assert.equal(labels(), 'ค้นหา,ของหาย,วงจรปิด,ทะเบียน,แปลก', 'before sign-in nothing is hidden');
  await staffPage({ id: 't', role: 'teacher', app_access: { lost: false } });
  assert.equal(labels(), 'ค้นหา,แปลก', 'own app off, school app off and role-limited items hidden; bad app / roles values ignored');
  await staffPage({ id: 'h', role: 'grade_head', app_access: {} });
  assert.equal(labels(), 'ค้นหา,ของหาย,ทะเบียน,แปลก');
  await staffPage({ id: 'a', role: 'admin', app_access: { lost: false } });
  assert.equal(labels(), 'ค้นหา,ของหาย,ทะเบียน,แปลก', 'admins ignore own switches, not the school switch');
});
await check('an older boot never paints over a newer one', async () => {
  const answers = [];
  let draws = 0;
  const env = { ...ctx, document: { ...ctx.document, querySelector: () => ({}) }, UI: { ...ctx.UI, refreshIcons() {} },
    supabase: { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'a' } } } }), onAuthStateChange() {} },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => new Promise(r => answers.push(r)) }) }) }),
      rpc: async () => { draws++; return { data: {}, error: null }; } }) } };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout;
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  const { boot } = env.Hub._test;
  await new Promise(r => setTimeout(r, 0));   // the boot app.js starts by itself
  const second = boot();
  await new Promise(r => setTimeout(r, 0));
  answers[0]({ data: { id: 'a', role: 'teacher' }, error: null });   // the older answer arrives late
  await new Promise(r => setTimeout(r, 0));
  assert.equal(draws, 0);
  answers[1]({ data: { id: 'a', role: 'teacher' }, error: null });
  await second;
  assert.equal(draws, 1);
});
await check('student teacher account (role intern): one card to TK HR, no department tiles, no counts asked', async () => {
  const hub = {};
  let counts = 0;
  const env = { ...ctx, document: { ...ctx.document, hidden: false, querySelector: (q) => (q === '#hub' ? hub : {}) }, UI: { ...ctx.UI, refreshIcons() {} },
    supabase: { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'i' } } } }), onAuthStateChange() {} },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'i', role: 'intern' }, error: null }) }) }) }),
      rpc: async () => { counts++; return { data: {}, error: null }; } }) } };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout;
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
  assert.match(hub.innerHTML, /ใช้ได้เฉพาะเว็บ TK HR/);
  assert.match(hub.innerHTML, /href="\.\.\/TK-HR\/"/);
  assert.match(hub.innerHTML, /data-out/);
  assert.equal(counts, 0, 'no department counts for a student teacher');
});
await check('database busy while signed in: plain Thai busy card, session kept, retries by itself with a growing wait', async () => {
  const hub = { querySelector: () => btn }, btn = {}, waits = [];
  let profiles = 0;
  const env = { ...ctx, document: { ...ctx.document, hidden: false, querySelector: (q) => (q === '#hub' ? hub : {}) }, UI: { ...ctx.UI, refreshIcons() {} },
    supabase: { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'a' } } } }), onAuthStateChange() {} },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { profiles++; return { data: null, error: { message: 'remaining connection slots are reserved (53300)' } }; } }) }) }) }) } };
  env.setTimeout = (fn, ms) => { waits.push(ms); return 0; }; env.clearTimeout = () => {};
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(profiles, 1);
  assert.match(hub.innerHTML, /ระบบมีผู้ใช้งานมาก/);
  assert.match(hub.innerHTML, /ไม่ต้องเข้าสู่ระบบใหม่/);
  assert.doesNotMatch(hub.innerHTML, /53300|connection|si-s|password/, 'no technical text, no sign-in form');
  const first = waits.at(-1);
  assert.ok(first >= 15000 && first <= 30000, 'first automatic retry after 15–30 s');
  btn.onclick(); await new Promise(r => setTimeout(r, 0));
  assert.equal(profiles, 2, 'ลองใหม่ = one new try');
  assert.ok(waits.at(-1) >= 30000 && waits.at(-1) <= 60000, 'the next wait doubles');
});
await check('refresh asks only for counts, once, and only when due and shown', async () => {
  let profiles = 0, counts = 0, release;
  const env = { ...ctx, document: { ...ctx.document, hidden: false, querySelector: (q) => (q === '#dialog-root' ? { children: [] } : {}) },
    UI: { ...ctx.UI, refreshIcons() {} },
    supabase: { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'a' } } } }), onAuthStateChange() {} },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { profiles++; return { data: { id: 'a', role: 'teacher' }, error: null }; } }) }) }),
      rpc: async () => { counts++; await new Promise(r => { release = r; }); return { data: { life: counts }, error: null }; } }) } };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout; env.setInterval = () => 0;
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  const { refresh } = env.Hub._test;
  await new Promise(r => setTimeout(r, 0));
  release(); await new Promise(r => setTimeout(r, 0));   // the start-up page
  assert.equal(profiles, 1); assert.equal(counts, 1);
  await refresh();                                       // counts just loaded: not due
  assert.equal(counts, 1);
  const a = refresh(0), b = refresh(0);                  // two triggers together share one request
  await new Promise(r => setTimeout(r, 0)); release(); await Promise.all([a, b]);
  assert.equal(counts, 2); assert.equal(profiles, 1);    // never the profile again
  env.document.hidden = true; await refresh(0);
  assert.equal(counts, 2);                               // nothing while the tab is hidden
});
await check('push device saved once per account + device for 12 h, again for another account, forgotten at sign-out', async () => {
  const store = {}, calls = [];
  const sub = { endpoint: 'ep1', toJSON: () => ({ endpoint: 'ep1', keys: {} }), unsubscribe: async () => {} };
  const reg = { pushManager: { getSubscription: async () => sub } };
  let user = 'a';
  const page = () => {
    const env = { UI: ctx.UI, atob, PushManager: {}, location: { protocol: 'https:' }, Notification: { permission: 'granted' },
      localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      navigator: { serviceWorker: { register: async () => reg, getRegistration: async () => reg, addEventListener() {} } },
      Hub: { uid: () => user, rpc: async (fn) => { calls.push(fn); } } };
    env.window = env;
    vm.runInNewContext(fs.readFileSync(new URL('../js/push.js', import.meta.url), 'utf8'), env);
    return env.Push;
  };
  assert.equal(await page().state(), 'on'); assert.deepEqual(calls, ['push_subscribe']);   // first load saves the device
  assert.equal(await page().state(), 'on'); assert.equal(calls.length, 1);                // reload: no database write
  user = 'b'; assert.equal(await page().state(), 'on'); assert.equal(calls.length, 2);    // another account on this device: saved again
  await page().off(); assert.equal(store['tklife-push-ok'], undefined);                    // sign-out forgets it
  assert.equal(await page().state(), 'on'); assert.equal(calls.filter(c => c === 'push_subscribe').length, 3);
});
await check('menu lists: a fresh copy kept on this device is used without asking the sites', async () => {
  let fetches = 0;
  const kept = JSON.stringify({ t: Date.now(), d: { life: [{ label: 'ขออนุญาตออก', route: 'apps/leave', icon: 'door-open' }] } });
  const env = { ...ctx, fetch: async () => { fetches++; return { ok: false }; },
    localStorage: { getItem: k => (k === 'tklife-menus2' ? kept : null), setItem() {} } };
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  await env.Hub._test.loadMenus();
  assert.equal(fetches, 0);
  assert.equal(env.Hub._test.deptMenus.life[0][1], 'ขออนุญาตออก');
});
await check('student page redraws reuse the TK-Academic section for 10 min instead of running it again', async () => {
  let renders = 0, now = Date.now();
  const env = { ...ctx, Date: { now: () => now }, document: { ...ctx.document, createElement: () => ({}) },
    AcadStudent: { render: async () => { renders++; } } };
  env.window = env;
  vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env);
  const { mountAcad } = env.Hub._test;
  const placed = [];
  const root = () => ({ querySelector: (q) => (q === '.pv-child > .pv-hero' ? { after: (el) => placed.push(el) } : null), querySelectorAll: () => [] });
  mountAcad(root()); await new Promise(r => setTimeout(r, 0));
  mountAcad(root()); await new Promise(r => setTimeout(r, 0));   // Student Life redrew 2 min later
  assert.equal(renders, 1); assert.equal(placed[0], placed[1]);    // the same section put back, no new reads
  now += 11 * 60e3;
  mountAcad(root()); await new Promise(r => setTimeout(r, 0));
  assert.equal(renders, 2); assert.notEqual(placed[2], placed[0]); // after 10 min: drawn fresh
});
await check('ตรวจ 5ส.: only for the 5S team, once per redraw, one read per page', async () => {
  let reads = 0, me = null;
  const env = { ...ctx, UI: { ...ctx.UI, refreshIcons() {} }, supabase: { createClient: () => ({ rpc: async (f) => { if (f === 'fs_me') reads++; return { data: me, error: null }; }, auth: { getSession: () => new Promise(() => {}), onAuthStateChange() {} } }) } };
  env.window = env;
  const load = () => { vm.runInNewContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), env); return env.Hub._test; };
  const page = () => { const q = { html: '', querySelector: () => (q.html ? {} : null), insertAdjacentHTML: (_, h) => { q.html += h; } }; return { q, querySelector: () => q }; };
  const run = async (T, p) => { T.mountFives(p); await new Promise((r) => setTimeout(r, 0)); };
  const team = { on: true, term: { id: 't' }, roles: [{ role: 'inspector', kind: 'area', grp: 'A' }] };
  for (const no of [null, { on: false, admin: false }, { ...team, roles: [] }, { ...team, term: null }]) { me = no; const p = page(); await run(load(), p); assert.equal(p.q.html, ''); }
  me = team; reads = 0; const T = load(), a = page(), b = page();
  await run(T, a); await run(T, a); await run(T, b);
  assert.equal(a.q.html.match(/data-hub-5s/g).length, 1); assert.ok(b.q.html.includes('ตรวจ 5ส.')); assert.equal(reads, 1);
});
const { validShot } = await import('../tools/shot-result.mjs');
t('screen checker rejects missing results, overflow and JavaScript errors', () => {
  for (const w of [375, 768, 1280]) {
    const line = `staff w=${w} scroll=${w} over=0 wins=0 errs=0 small=0`;
    assert.ok(validShot(line, w));
    for (const bad of ['', line.replace('over=0', 'over=1'), line.replace('errs=0', 'errs=broken'),
      line.replace('scroll=' + w, 'scroll=' + (w + 1)), line.replace('wins=0', 'wins= WIDE'),
      line.replace('wins=0', 'wins=menu:NO WINDOW'), line.replace('wins=0', 'wins=score:x LEFT'), line.replace('wins=0', 'wins=order:WRONG')]) {
      assert.equal(validShot(bad, w), false);
    }
  }
  // phones: a button under 44 px fails, except Student Life's own bell
  assert.equal(validShot('staff w=375 scroll=375 over=0 wins=0 errs=0 small=btn sm:32', 375), false);
  assert.ok(validShot('staff w=375 scroll=375 over=0 wins=0 errs=0 small=icon-btn bell-btn:36', 375));
  assert.equal(validShot('staff w=375 scroll=375 over=0 wins=0 errs=0 small=icon-btn bell-btn:20', 375), false);
  assert.ok(validShot('staff w=375 scroll=375 over=0 wins=0 errs=0 small=0', 375));
});
console.log(`\n${n} passed`);
