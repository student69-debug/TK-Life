// node tests/run.mjs — pure helpers of js/app.js (no browser, no database)
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const never = new Promise(() => {});
const ctx = {
  console, setInterval: () => 0, setTimeout, URLSearchParams,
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
const { deptOf, noticeHref, findIn, menuHref, acFiles, okHref, scFor } = ctx.Hub._test;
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
  assert.equal(noticeHref({ url: '#/repair' }), '../THK-Repair/');
  assert.equal(noticeHref({ url: 'javascript:alert(1)' }), '../Student-Affairs---Thk/');
  assert.equal(noticeHref({ url: '#/x"><script>' }), '../Student-Affairs---Thk/');
  assert.equal(noticeHref({ url: 'https://evil.example/' }), '../Student-Affairs---Thk/');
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
console.log(`\n${n} passed`);
