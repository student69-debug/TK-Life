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
vm.runInContext(fs.readFileSync(new URL('../js/acadnews.js', import.meta.url), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), ctx);
const { deptOf, noticeHref, okLine, findIn, menuHref } = ctx.Hub._test;
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('deptOf: academic inbox, repair urls, the rest = student affairs', () => {
  assert.equal(deptOf({ src: 'academic', url: '#/sv/1' }), 'academic');
  assert.equal(deptOf({ url: '#/repair' }), 'general');
  assert.equal(deptOf({ url: '#/apps/leave?tab=list' }), 'life');
  assert.equal(deptOf({ url: null }), 'life');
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
t('okLine: https only, no quotes / spaces', () => {
  assert.ok(okLine('https://line.me/R/ti/g/abc'));
  assert.ok(!okLine('javascript:alert(1)'));
  assert.ok(!okLine('http://line.me/x'));
  assert.ok(!okLine('https://a" onclick="x'));
  assert.ok(!okLine(null));
});
t('menu search: every department, Thai letters, safe links', () => {
  const all = findIn('');
  assert.equal(all.length, ctx.HUB_MENUS.length);
  for (const m of ctx.HUB_MENUS) { assert.ok(['life', 'academic', 'general'].includes(m[0]), m[1]); assert.match(m[2], /^[\w\-/?=&.%]*$/, m[1]); }
  const ko = findIn('ก'); assert.ok(new Set(ko.map((m) => m[0])).size >= 2, 'ก hits several departments');
  assert.ok(findIn('ซ่อม').every((m) => m[0] === 'general'));
  assert.ok(findIn('นิเทศ').some((m) => m[0] === 'academic'));
  assert.ok(findIn('วิชาการ').length >= 5, 'department name finds its menus');
  assert.equal(menuHref(['academic', 'x', 'sv/new']), '../THK-Academic/#/sv/new');
  assert.equal(menuHref(['life', 'x', 'apps/leave?tab=list']), '../Student-Affairs---Thk/#/apps/leave?tab=list');
  assert.equal(menuHref(['life', 'x', 'javascript:alert(1)']), '../Student-Affairs---Thk/');
  assert.equal(menuHref(['academic', 'หน้าแรก THK-Academic', '']), './', 'a department home comes back to the hub');
});

t('academic news slider: escaped, one slide per news, pinned label', () => {
  const h = ctx.AcadNews._test.html([{ id: 'a"1', title: '<b>x</b>', pinned: true, at: '2026-12-13T01:00:00Z', by_name: 'ครู<script>', files: [{ path: 'a/1.jpg', type: 'jpg' }] }, { id: 'b', title: 'y', at: 'x', files: null }]);
  assert.ok(!h.includes('<b>x</b>') && !h.includes('<script>') && !h.includes('a"1'));
  assert.equal((h.match(/class="hs-slide"/g) || []).length, 2);
  assert.ok(h.includes('ประกาศสำคัญ') && h.includes('data-an="a/1.jpg"') && !h.includes(' one"'));
});
t('academic news: a picture is fetched only when its slide is shown, once', () => {
  const src = fs.readFileSync(new URL('../js/acadnews.js', import.meta.url), 'utf8');
  assert.match(src, /fill\(all\[i\]\)/);
  assert.ok(!/carousel\(el\); fill\(el\)/.test(src));
  assert.match(src, /:not\(\[data-an-on\]\)/);
});
console.log(`\n${n} passed`);
