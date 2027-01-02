/* TK Life · the menu page of every department (RC, 27 Dec 2026). Loaded only when TK_RELEASE.home is on and the database lets this
   account in. Look = UI v3.3 (owner, 27 Dec 2026): one centred column, the navy card and score card of the student page, one grid of all departments.
   Every menu comes from hub_catalog() of the signed-in account; this file only picks from that list and never adds or widens one.
   It lives in a shadow root (its CSS and the page's never meet); unmount() ends every request, timer and listener.
   Who is signed in, signing out, counts, dialogs and links belong to js/app.js (the "host"). Data text goes in through textContent. */
(() => {
  const ORDER = ['academic', 'life', 'hr', 'general'];
  const DNAME = { academic: 'TK Academic', life: 'TK Student Affairs', hr: 'TK HR', general: 'TK One Services' };
  const DTH = { academic: 'วิชาการ', life: 'กิจการนักเรียน', hr: 'บริหารงานบุคคล', general: 'บริหารทั่วไป' };
  const GROUP = { student: 'นักเรียน / ผู้ปกครอง', teacher: 'ครู', executive: 'ผู้บริหาร', staff: 'เจ้าหน้าที่' };
  const PIN_MAX = 8, RECENT_MAX = 4, STORE_PINS = 20, STORE_RECENT = 12, CHECK_MS = 60e3, MAX_WAIT = 15 * 60e3, TIMEOUT = 15000;
  // a small icon set (lucide-like paths, no request); a name without a match gets the grid icon
  const P = { clip: 'M8 4H5v17h14V4h-3M8 2h8v4H8zM8 11h8m-8 4h8', cal: 'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4', doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6m-6 4h6', chart: 'M4 20V4m0 16h17M9 16v-5m5 5V5m5 11V9',
    cap: 'M2 9l10-5 10 5-10 5zM6 11v5q6 4 12 0v-5', award: 'M12 15a6 6 0 1 0 0-12 6 6 0 1 0 0 12M8.5 14 7 22l5-3 5 3-1.5-8',
    mega: 'M3 11v2l13 5V6zM16 9a3 3 0 0 1 0 6M6 13l1 6h3l-1-5', msg: 'M4 5h16v11H9l-5 4z', user: 'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 7 0 0 1 16 0',
    users: 'M5 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M14 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20a6 5 0 0 1 12 0M13 15a6 5 0 0 1 9 5',
    tool: 'M3 19l10-10a6 6 0 0 1 7-7l-4 4 2 2 4-4a6 6 0 0 1-7 7L5 21z', shield: 'M12 3l8 3v6q0 6-8 9-8-3-8-9V6z', car: 'M3 13l2-6h14l2 6v5H3zM3 13h18M7 18v2m10-2v2',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 7v5l3 2', news: 'M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h5m-5 4h5m-5 4h3',
    box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', heart: 'M12 21S2 15 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1q0 6-10 13', scale: 'M12 3v18M5 21h14M4 8h16M7 8l-3 7h6zM17 8l-3 7h6z',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', home: 'M3 11l9-8 9 8v10h-7v-7h-4v7H3z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 1 0 0 14M20 20l-4-4', check: 'M9 4h6v4H9zM9 6H5v15h14V6h-4M9 14l2 2 4-4',
    door: 'M3 21h18M6 21V4l10-2v19M16 5h3v16M12 12v1', swap: 'M3 7h17l-4-4M21 17H4l4 4', cog: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0', bell: 'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 3 4 0',
    book: 'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15', map: 'M12 21s-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12M12 12a3 3 0 1 0 0-6 3 3 0 1 0 0 6', gift: 'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9S6 9 7 5q3-2 5 4 2-6 5-4 1 4-5 4', cam: 'M3 7h13v11H3zM16 11l5-3v9l-5-3', flag: 'M5 21V4h14l-3 4 3 4H5', plus: 'M12 5v14M5 12h14',
    out: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9', moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 1 0 0 8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5' };
  const KIND = [[/calendar/, 'cal'], [/door|log-out|exit/, 'door'], [/repeat|arrow|refresh|swap/, 'swap'], [/setting|slider|cog/, 'cog'], [/gift/, 'gift'], [/video|cctv|camera/, 'cam'], [/flag/, 'flag'], [/map|pin/, 'map'], [/book/, 'book'], [/bell/, 'bell'],
    [/clipboard-check|check|stamp/, 'check'], [/file|folder|clipboard|list|receipt|scroll/, 'doc'], [/chart|bar|trend|gauge/, 'chart'], [/graduation|school|presentation/, 'cap'], [/award|medal|trophy|badge|star/, 'award'], [/megaphone/, 'mega'], [/newspaper/, 'news'], [/message/, 'msg'], [/users|network|contact/, 'users'],
    [/user|id-card|shirt/, 'user'], [/wrench|tool|hammer/, 'tool'], [/shield|siren|scan|cigarette/, 'shield'], [/car|truck/, 'car'], [/history|clock|timer/, 'clock'], [/package|box|archive|briefcase/, 'box'], [/heart|hand|stetho/, 'heart'], [/scale/, 'scale'], [/plus/, 'plus'], [/home|house|building/, 'home'], [/search/, 'search']];
  const node = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  function svg(name) {
    if (name === 'line' && window.HUB_LINE) { const t = document.createElement('template'); t.innerHTML = window.HUB_LINE; return t.content.firstChild; }   // our own fixed text
    const k = P[name] ? name : (KIND.find(([r]) => r.test(name || '')) || [])[1] || 'grid', s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[k]); s.append(p); return s;
  }
  svg.all = ['line', ...Object.keys(P).filter((k) => !/^(out|moon|sun|plus)$/.test(k))];   // what the menu form offers
  const btn = (t, act, c = 'btn', k) => { const b = node('button', t, c); b.type = 'button'; b.dataset.act = act; if (k != null) b.dataset.k = k; return b; };
  const key = (a) => a.dept + '.' + a.id, newer = (a, b) => BigInt(a || '0') > BigInt(b || '0');
  const ss = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* this visit only */ } } };

  // departments take turns, each in its own order
  function robin(list) { const by = ORDER.map((d) => list.filter((a) => a.dept === d).sort((x, y) => (x.sort ?? 9999) - (y.sort ?? 9999) || x.id.localeCompare(y.id))), out = []; for (let i = 0; by.some((l) => i < l.length); i++) for (const l of by) if (i < l.length) out.push(l[i]); return out; }
  function mount(box, host) {
    const TK = host.tk, off = new AbortController(), on = (t, ev, f, o) => t.addEventListener(ev, f, { ...o, signal: off.signal });
    const root = box.attachShadow({ mode: 'open' }), $ = (q) => root.querySelector(q);
    root.innerHTML = `<style></style><div class="app"><header class="hd"><div class="brand"><img class="mark" alt="" width="44" height="44"><span><b>ศูนย์รวมทุกฝ่าย</b><small>โรงเรียนธรรมศาสตร์คลองหลวงวิทยาคม</small></span></div>
<button class="ib" type="button" data-act="theme"></button><button class="ib bell" type="button" data-act="bell"></button><button class="ib out" type="button" data-act="signout" aria-label="ออกจากระบบ"><span>ออกจากระบบ</span></button></header>
<slot name="push"></slot><main id="main" tabindex="-1"><p id="err" class="err" role="alert" hidden></p><div id="views"></div></main>
<nav class="nav" aria-label="เมนูหลัก">${[['home', 'home', 'หน้าแรก'], ['search', 'search', 'ค้นหา'], ['menu', 'grid', 'เมนู'], host.central ? ['tasks', 'clip', 'งานของฉัน'] : ['bell', 'bell', 'แจ้งเตือน'], ['me', 'user', 'ฉัน']].map(([g, i, t]) => `<button type="button" ${g === 'bell' ? 'data-act="bell"' : `data-go="${g}"`} class="${g === 'menu' ? 'mid' : g === 'bell' ? 'bell' : ''}" data-i="${i}"><span>${t}</span></button>`).join('')}</nav>
<p id="toast" class="toast" role="status" aria-live="polite"></p></div>`;
    $('style').textContent = host.css;
    for (const b of root.querySelectorAll('.nav button')) b.prepend(svg(b.dataset.i));
    $('.hd .bell').append(svg('bell')); $('.hd .out').prepend(svg('out')); $('.mark').src = host.logo;

    /* ---- state of ONE session. Whoever signs in next gets a new mount (js/app.js), so nothing here is ever handed over ---- */
    let watchN = 0, reqN = 0, dead = false, D = null, S = null, view = 'home', showAll = false, deptF = '', q = '', editPins = false, state = 'ready', netMsg = '', adminOff = null,
      jobs = null,   // งานของฉัน: null = being read
      links = [], showOld = false;   // shortcuts of the page of today (host.legacy), see legacy()
    const stu = host.stu || null;   // a student / parent account: what each menu opens, what comes with it, the bell (js/hub/tk-student.js)
    const kidsNow = () => stu?.kids() || null;   // null = not known: only the way to the student page is shown
    // freshness: cv = {ver, perm} on screen. Checked on a view switch / tab return, at most once a minute, longer after failures;
    // nothing while hidden or offline, no polling. minVer = newest version known; catGen makes earlier reads useless
    let cv = null, nextCheck = 0, fails = 0, checking = null, flight = null, catGen = 0, minVer = null, minSeq = 0, seq = 0, epoch = null, denied = new Set(), want = false;
    // favourites / recent: base = last confirmed by the server, queue = changes of this tab. One save at a time, never sent again
    let base = { pins: [], recent: [], rev: '0' }, queue = [], sending = null, saveT = 0, waiting = false, stored = { pins: [], recent: [] };
    let bc = null; try { bc = new BroadcastChannel('tklife-cat'); } catch (e) { /* one tab only */ }
    const tell = (m) => bc && bc.postMessage({ ...m, sid: S.sid, epoch });
    const STALE = Symbol('stale'), live = () => !document.hidden && navigator.onLine !== false;
    async function req(name, body) {
      const my = ++seq; let r;
      const c = new AbortController(), t = setTimeout(() => c.abort(), TIMEOUT), stop = () => c.abort(); off.signal.addEventListener('abort', stop, { once: true });
      try { r = await TK.call(name, body, c.signal); } catch (e) { if (dead) throw STALE; throw Object.assign(Error('เชื่อมต่อไม่ได้'), { net: true }); } finally { clearTimeout(t); off.signal.removeEventListener('abort', stop); }
      if (dead) throw STALE;
      if (r.status === 401 || (r.status === 409 && /^(session|owner)$/.test(r.j?.reason))) { host.lost(); throw STALE; }
      r.seq = my; return r;
    }
    function take(j, my) {   // a good answer of hub_home, first or later
      const v = j.catalog.ver ?? null;
      if (epoch && j.epoch && j.epoch !== epoch) restarted(j.epoch);
      if (minVer != null && v != null && v < minVer) { if (my > minSeq) old(); throw STALE; }   // older than what was shown: a contradiction = hide; just late = drop
      S = { id: j.me.id, sid: j.me.sid }; D = j; reqN = j.access?.req || 0; watchN = j.access?.watch || 0; epoch = j.epoch || epoch; cv = { ver: v, perm: j.catalog.perm ?? null }; minVer = v; minSeq = seq; denied = new Set();
      if (newer(j.prefs.rev, base.rev) || base.rev === '0') base = j.prefs;
      state = 'ready'; fails = 0; nextCheck = Date.now() + CHECK_MS; netMsg = ''; recompute();
    }
    function load() {
      if (flight) return flight;
      const g = catGen, f = flight = req('data').then((r) => {
        if (r.status === 403 && r.j?.reason === 'closed') { host.today(); throw STALE; }   // switched off (kill switch / no longer in the trial)
        if (!r.ok) throw Error('โหลดเมนูไม่ได้ (' + r.status + ')');
        if (g !== catGen) throw STALE;
        take(r.j, r.seq);
      }).finally(() => { if (flight === f) flight = null; });
      return f;
    }
    // re-read after a known change; when that fails the old list is not left in use
    function reload() {
      if (!live()) { want = true; return Promise.resolve(); }
      return load().then(() => draw(), (e) => { if (e === STALE) return; state = 'blocked'; netMsg = e.message; draw(); });
    }
    const invalidate = (ver) => { catGen++; flight = null; if (ver != null && (minVer == null || ver > minVer)) { minVer = ver; minSeq = seq; } };
    // the registry was restored (new epoch): start over on it; changes not saved belong to the old one and are dropped, and said
    function restarted(e) {
      epoch = e; minVer = null; minSeq = 0; catGen++; flight = null; base = { pins: [], recent: [], rev: '0' };
      const n = queue.length + (sending ? sending.length : 0); queue = []; sending = null; waiting = false; clearTimeout(saveT);
      if (n) toast('ระบบถูกกู้คืนข้อมูล การเปลี่ยนเมนูโปรดที่ยังไม่บันทึกถูกยกเลิก กรุณาทำใหม่');
    }
    function old() { D = null; cv = null; queue = []; sending = null; clearTimeout(saveT); flight = null; catGen++; state = 'stale'; draw(); }
    const same = (v) => !!cv && !!v && v.ver === cv.ver && v.perm === cv.perm;
    // force = the person pressed "ตรวจอีกครั้ง"
    function check(force) {
      if (!live()) { want = true; return Promise.resolve(); }
      if (state !== 'ready' || (!force && Date.now() < nextCheck)) return Promise.resolve();
      return checking ??= req('ver').then(async (r) => {
        const j = r.j;
        if (r.status === 403) { invalidate(); await reload(); return; }   // no version for this account any more: read once, which says why
        if (!r.ok) throw Error();
        if (j.epoch && epoch && j.epoch !== epoch) { restarted(j.epoch); await reload(); return; }
        if (minVer != null && j.ver != null && j.ver < minVer) { if (r.seq > minSeq) old(); return; }
        fails = 0; nextCheck = Date.now() + CHECK_MS; if (netMsg) { netMsg = ''; draw(); } if ((j.req || 0) !== reqN || (j.watch || 0) !== watchN) { reqN = j.req || 0; watchN = j.watch || 0; if (view === 'me') draw(); else setCounts(); }
        if (!same(j)) { tell({ t: 'ver', ver: j.ver, perm: j.perm }); invalidate(j.ver); await reload(); } else if (newer(j.rev, base.rev) && !sending) await reload();
        if (waiting) { waiting = false; flush(); }
      }).catch((e) => { if (e === STALE) return; fails++; nextCheck = Date.now() + Math.min(CHECK_MS * 2 ** (fails - 1), MAX_WAIT) * (0.8 + Math.random() * 0.4);
        netMsg = 'ยังตรวจสอบเมนูล่าสุดไม่ได้ · การเปิดเมนูยังตรวจสิทธิ์ทุกครั้ง'; draw(); }).finally(() => { checking = null; });
    }
    function recompute() {
      const pins = [...base.pins]; let recent = [...base.recent];
      for (const o of [...(sending || []), ...queue]) {
        const i = pins.indexOf(o.k);
        if (o.op === 'pin') { if (i < 0) pins.push(o.k); } else if (o.op === 'unpin') { if (i >= 0) pins.splice(i, 1); }
        else if (o.op === 'move') { if (i >= 0) { pins.splice(i, 1); const j = o.before == null ? -1 : pins.indexOf(o.before); pins.splice(j < 0 ? pins.length : j, 0, o.k); } }
        else recent = [{ a: o.k, t: o.t }, ...recent.filter((x) => x.a !== o.k)].slice(0, STORE_RECENT);
      }
      stored = { pins, recent };
    }
    /* ---- what this account may use: FEATURED + ALL_APPS of the four departments, once per <dept>.<id>, refused ones hidden ---- */
    function apps() { const m = new Map(); for (const a of D?.catalog?.apps || []) if (/^(FEATURED|HOME_ONLY|ALL_APPS)$/.test(a.level) && ORDER.includes(a.dept) && !m.has(key(a)) && !denied.has(key(a))) m.set(key(a), a); if (stu) { stu.use([...m.values()]); for (const [k, a] of m) if (!stu.shows(a)) m.delete(k); } return m; }
    // a student's menu and the services that come with it, side by side
    const withMore = (l) => (stu ? l.flatMap((a) => [a, ...stu.more(a).map((x) => ({ ...a, ...x }))]) : l), kOf = (a) => key(a) + (a.part ? '~' + a.part : '');
    const access = () => D?.access || {}, canSave = () => access().writes === true && D.me.role !== 'executive';   // looks only: the database checks each save
    const manages = () => !!host.admin && ((access().admin && (access().platform || access().depts?.length)) || (access().confirmation && access().depts?.length));
    const visPins = (m) => stored.pins.filter((k) => m.has(k)).slice(0, PIN_MAX), visRecent = (m, skip) => stored.recent.map((r) => r.a).filter((k) => m.has(k) && !skip.has(k)).slice(0, RECENT_MAX);

    /* ---- the person's picture over the initial (host.photo; staff only). A file that is gone or does not open = the initial again ---- */
    let pic = null, picT = 0, picTry = 0;
    function face(name) { const av = node('div', bare(name || '').charAt(0) || '?', 'av'); av.setAttribute('aria-hidden', 'true'); if (pic) { const i = node('img'); i.alt = ''; i.onerror = () => { i.remove(); if (pic && !picTry++) loadPic(true); else pic = null; }; i.onload = () => { picTry = 0; }; i.src = pic; av.append(i); } return av; }
    function loadPic(fresh) { if (!host.photo) return; picT = Date.now(); host.photo(fresh).then((u) => { if (dead) return; const now = u && !fresh ? u : u ? u + (u.includes('?') ? '&' : '?') + 'r=' + picT : null; if (now === pic) return; pic = now; for (const a of root.querySelectorAll('.av')) a.replaceWith(face(D?.me.name || host.name)); }); }
    /* ---- drawing ---- */
    function tile(a) { const b = btn(null, a.part === 'fives' ? 'fives' : 'open', 'tile d-' + a.dept, kOf(a)), n = stu ? stu.badge(a.part || stu.part(a)) : 0, ic = node('span', null, 'ic'); b.setAttribute('aria-label', a.label + ' · ' + DNAME[a.dept] + (n ? ' · ' + n + ' รายการใหม่' : '')); b.title = a.label + ' · ' + DNAME[a.dept]; ic.append(svg(a.icon)); if (n) ic.append(node('span', n > 99 ? '99+' : String(n), 'cnt')); b.append(ic, node('span', a.label, 'lb'), node('span', DTH[a.dept], 'dp')); return b; }
    const grid = (l, wide) => { const g = node('div', null, wide ? 'grid wide' : 'grid'); g.append(...l.map(tile)); return g; };
    function card(title, side, ...kids) { const c = node('section', null, 'card'), h = node('h2', title); if (side) h.append(typeof side === 'string' ? node('small', side) : side); c.append(h, ...kids); return c; }
    const TH = (o) => new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', ...o }).format(new Date());
    const bare = (n) => n.replace(/^(นางสาว|นาย|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง)\s*/, '').trim();
    function profile(m) {
      const kids = kidsNow(), kid = kids && kids.length === 1 ? kids[0] : null, nm = kid ? kid.name : D.me.name || host.name, pf = node('section', null, 'pf'), av = face(nm), tx = node('div', null, 'tx'), chips = node('div', null, 'chips');
      pf.setAttribute('aria-label', 'ข้อมูลของฉัน');
      if (!kid) tx.append(node('div', TH({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'ln'));
      tx.append(node('div', nm, 'nm'));
      if (kid) { chips.append(node('span', kid.cls), node('span', 'รหัส ' + kid.id)); tx.append(chips); if (kid.advisor) tx.append(node('div', 'ครูที่ปรึกษา: ' + kid.advisor, 'ln')); }
      else { tx.append(node('div', host.title || GROUP[D.catalog.groups?.[0]] || '', 'ln')); if (kids && kids.length) { chips.append(...kids.map((c) => node('span', c.first + ' · ' + c.cls))); tx.append(chips); } }
      pf.append(av, tx);
      if (host.staff) { const st = node('div', null, 'stats'), stat = (v, t) => { const d = node('div'); d.append(node('b', String(v)), t); st.append(d); return d; };
        stat(m.size, 'เมนู'); if (canSave()) stat(visPins(m).length, 'โปรด'); stat(host.total(), 'แจ้งเตือน').dataset.count = ''; pf.append(st); }
      return pf;
    }
    // behaviour score of each child (the numbers and words of the student page) and the way to that page, which always stays
    function studentCards() {
      const w = node('div', null, 'kids'), kids = kidsNow();
      for (const c of kids || []) if (c.score != null) {
        const b = btn(null, 'score', 'score', c.id), ring = node('span', null, 'ring'), t = node('span', null, 'lb'), n = node('span', null, 'num1'); ring.style.setProperty('--p', Math.max(0, Math.min(100, c.score / c.base * 100)) + '%'); ring.append(node('b', String(c.score)));
        n.append(node('b', c.level)); n.append(' · ' + c.score + ' / ' + c.base + ' คะแนน'); t.append(node('small', 'คะแนนความประพฤติ' + (c.term ? ' · ภาคเรียนที่ ' + c.term : '')), n, node('small', (kids.length > 1 ? c.first + ' · ' + c.cls + ' · ' : '') + 'แตะเพื่อดูรายละเอียด')); b.append(ring, t, node('span', '›', 'arr')); w.append(b);
      }
      if (stu.waiting()) { const h = node('section', null, 'card soon'); h.setAttribute('role', 'status'); h.append(node('p', 'กำลังทยอยโหลดคะแนน งานค้าง และแจ้งเตือน · เมนูใช้ได้ตามปกติ')); w.append(h); }
      const c = node('section', null, 'card stu'), b = btn(null, 'full', 'go'), ic = node('span', null, 'ic'), t = node('span', null, 'lb'); ic.append(svg('user')); t.append(node('b', 'หน้านักเรียนเดิม'), node('small', 'ทางสำรอง · เปิดหน้าเดิมแบบเต็มได้ทุกเมื่อ')); b.append(ic, t, node('span', '›', 'arr')); c.append(b); w.append(c); return w;
    }
    // what waits for the student: stays until it is done
    function jobsCard() {
      const l = stu.jobs(); if (!l.length) return null; const g = node('div', null, 'jobs');
      l.forEach((x, i) => { const b = btn(null, 'job', 'go', i), ic = node('span', null, 'ic'), t = node('span', null, 'lb'); ic.append(svg('bell')); t.append(node('b', x.text)); if (x.sub) t.append(node('small', x.sub)); b.append(ic, t, node('span', '›', 'arr')); g.append(b); });
      return card('งานที่รอคุณ', l.length + ' รายการ', g);
    }
    function finder() { const f = node('label', null, 'finder'), i = node('input'); f.append(svg('search')); i.type = 'search'; i.id = 'q'; i.placeholder = 'ค้นหาเมนูทุกฝ่าย เช่น ปฏิทิน, ลา, ซ่อม'; i.value = q; i.maxLength = 60; i.setAttribute('aria-label', 'ค้นหาเมนูทุกฝ่าย'); i.autocomplete = 'off'; f.append(i); return f; }
    function favCard(m) {
      const ks = visPins(m), t = btn(editPins ? 'เสร็จ' : 'จัดเรียง', 'edit-pins', 'lk');
      if (!editPins) return card('เมนูโปรด', t, grid(ks.map((k) => m.get(k))));
      const ul = node('ul', null, 'fav');
      ks.forEach((k, i) => { const a = m.get(k), li = node('li'); li.append(node('span', a.label + ' · ' + DTH[a.dept], 'lb'));
        for (const [s, act, dis, lab] of [['↑', 'up', !i, 'เลื่อนขึ้น'], ['↓', 'down', i === ks.length - 1, 'เลื่อนลง'], ['✕', 'pin', false, 'เอาออกจากเมนูโปรด']]) { const b = btn(s, act, 'ib', k); b.disabled = dis; b.setAttribute('aria-label', lab + ' ' + a.label); li.append(b); }
        ul.append(li); });
      return card('จัดเรียงเมนูโปรด', t, ul);
    }
    // one column, top to bottom = reading order: who I am, the student's score and page, search, favourites, menus, last used
    function homeView(m) {
      const pins = new Set(visPins(m)), rec = visRecent(m, pins), feat = [...withMore(robin([...m.values()].filter((a) => a.level !== 'ALL_APPS'))), ...(stu ? stu.extra() : [])], w = node('div', null, 'home'), N = stu ? 24 : matchMedia('(min-width:1024px)').matches ? 16 : 12;   // a student sees every service at once · staff: two rows of 8, or of 6 / three of 4
      const put = (c, o) => { c.classList.add('o' + o); w.append(c); };
      put(profile(m), 1); if (stu) { const j = jobsCard(); if (j) put(j, 6); put(studentCards(), 6); }
      put(finder(), 2); if (pins.size) put(favCard(m), 4);
      const all = btn('ดูทั้งหมด ›', 'all', 'lk'), fc = card('เมนูของฉัน', all, feat.length ? grid(showAll ? feat : feat.slice(0, N)) : node('p', 'ยังไม่มีเมนูที่ฝ่ายต่าง ๆ เผยแพร่ไว้ที่หน้าแรกสำหรับบัญชีนี้', 'empty'));
      if (feat.length > N) { const d = node('div', null, 'more'), b = btn(showAll ? 'แสดงน้อยลง' : 'แสดงเพิ่มเติม (' + (feat.length - N) + ')', 'more'); b.setAttribute('aria-expanded', String(showAll)); d.append(b); fc.append(d); }
      const l = legacy(m); if (m.size || !l.length) put(fc, 3); if (l.length) put(legacyCard(l), 3); if (rec.length) put(card('ใช้งานล่าสุด', null, grid(rec.map((k) => m.get(k)), true)), 5);
      if (!host.central) { const back = node('div', null, 'more'); back.append(btn('ใช้หน้าเดิม', 'today', 'btn')); w.append(back); }   // stays on the page of before until the person chooses again
      return w;
    }
    function menuView(all) {
      // teachers (owner, 2 Jan 2027): only the four departments, 2 × 2; their menus are on the first page and, all of them, under search
      if (host.central) { const t = node('div'); t.append(node('h1', 'เมนู', 'vt'), sitesCard()); return t; }
      const m = new Map([...all].filter(([, a]) => a.level !== 'HOME_ONLY'));   // first page only: not in this list, still found by search
      const every = [...withMore(robin([...m.values()])), ...(stu ? stu.extra() : [])], list = every.filter((a) => !deptF || a.dept === deptF), fl = node('div', null, 'fl'), w = node('div'); fl.setAttribute('role', 'group'); fl.setAttribute('aria-label', 'กรองตามฝ่าย');
      for (const d of ['', ...ORDER]) { const n = every.filter((a) => !d || a.dept === d).length; if (d && !n) continue; const b = btn((d ? DTH[d] : 'ทุกฝ่าย') + ' (' + n + ')', 'dept', d ? 'd-' + d : 'd-all', d); b.setAttribute('aria-pressed', String(deptF === d)); fl.append(b); }
      w.append(node('h1', 'แอปทั้งหมด', 'vt'), fl, card(deptF ? DNAME[deptF] : 'ทุกฝ่าย', list.length + ' เมนู', list.length ? grid(list) : node('p', 'ยังไม่มีเมนู', 'empty')));
      if (host.staff && !host.central) w.append(sitesCard());
      return w;
    }
    // งานของฉัน (owner, 2 Jan 2027): only what a department's own function says is waiting for this account; a department without one says so
    function tasksView() {
      const w = node('div'), again = btn('โหลดใหม่', 'tasks', 'lk'), all = jobs ? host.depts.flatMap((d) => jobs[d.id].items) : [];
      w.append(node('h1', 'งานของฉัน', 'vt'));
      if (!jobs) { w.append(node('p', 'กำลังรวมงานจากทุกฝ่าย…', 'loading')); return w; }
      const g = node('div', null, 'jobs');
      for (const d of host.depts) jobs[d.id].items.forEach((x, i) => { const b = btn(null, 'task', 'go', d.id + '/' + i), ic = node('span', null, 'ic'), t = node('span', null, 'lb'); ic.append(svg('clip')); t.append(node('b', x.text), node('small', d.name)); b.append(ic, t, node('span', x.n > 99 ? '99+' : String(x.n), 'cnt'), node('span', '›', 'arr')); g.append(b); });
      const bad = host.depts.filter((d) => jobs[d.id].bad), part = host.depts.filter((d) => jobs[d.id].note);
      w.append(card('รอคุณดำเนินการ', again, all.length ? g : node('p', bad.length ? 'ยังอ่านงานได้ไม่ครบ' : 'ยังไม่มีรายการจากส่วนที่เชื่อมต่อแล้ว · อาจมีงานจากส่วนที่อยู่ระหว่างเชื่อมต่อข้อมูลด้านล่าง', 'empty')));
      if (bad.length) { const e = node('p', 'โหลดงานไม่สำเร็จ: ' + bad.map((d) => d.name).join(' · ') + ' · กด "โหลดใหม่" หรือเปิดดูที่เว็บของฝ่าย', 'err'); e.setAttribute('role', 'alert'); w.append(e); }
      if (part.length) { const l = node('div', null, 'jobs'); for (const d of part) { const b = btn(null, 'site', 'go', d.id), i = node('img'), t = node('span', null, 'lb'); i.src = d.logo; i.alt = ''; i.width = i.height = 36; t.append(node('b', d.name), node('small', 'อยู่ระหว่างเชื่อมต่อข้อมูล', 'wait'), node('small', jobs[d.id].note)); b.append(i, t, node('span', '›', 'arr')); l.append(b); } w.append(card('อยู่ระหว่างเชื่อมต่อข้อมูล', null, l)); }
      return w;
    }
    function loadTasks(fresh) { jobs = null; host.tasks(fresh).then((r) => { if (dead) return; jobs = r; if (view === 'tasks' && state === 'ready') draw(); }); }
    // the way into each department's own site: same sign-in, its own rights and menus there
    function sitesCard() {
      const g = node('div', null, host.central ? 'sites two2' : 'sites');
      for (const d of host.depts) { const b = btn(null, 'site', 'site d-' + d.id, d.id), i = node('img'), n = host.count(d.id), lb = node('span', host.central ? null : d.name + ' · ' + d.site, 'lb'); i.src = d.logo; i.alt = ''; i.width = i.height = host.central ? 64 : 36;
        b.append(i, lb); if (!host.central) { if (n) b.append(node('span', n > 99 ? '99+' : String(n), 'cnt')); g.append(b); continue; }
        lb.append(node('b', d.name), node('small', d.site)); const c = node('div', null, 'site2'); c.dataset.k = d.id; c.append(b); g.append(c); }
      return card('เข้าเว็บของฝ่าย', null, g);
    }
    // the shortcuts of the page of today that the central menus do not have yet: same list, same filter, same addresses (host.legacy). Nobody loses a service;
    // a menu that gets published takes its place here by itself. Not from the registry: a Hold there stays a Hold
    const legacy = (m) => { const have = new Set([...m.values()].map((a) => a.dept + '/' + (a.route || ''))); return links.filter((o) => ORDER.includes(o.dept) && !have.has(o.dept + '/' + o.route)); };
    const oldTile = (o) => { const b = tile(o); b.dataset.act = 'oldopen'; b.dataset.k = String(links.indexOf(o)); return b; };
    function legacyCard(l) {
      const N = matchMedia('(min-width:1024px)').matches ? 16 : 12, g = node('div', null, 'grid'), c = card('ทางลัดเดิมของฝ่าย', l.length + ' รายการ', g); g.append(...(showOld ? l : l.slice(0, N)).map(oldTile));
      if (l.length > N) { const d = node('div', null, 'more'), b = btn(showOld ? 'แสดงน้อยลง' : 'แสดงเพิ่มเติม (' + (l.length - N) + ')', 'moreold'); b.setAttribute('aria-expanded', String(showOld)); d.append(b); c.append(d); }
      return c;
    }
    function hits(m) {
      const t = q.trim().toLowerCase(), list = t ? withMore(robin([...m.values()])).filter((a) => (a.label + ' ' + (a.words || '') + ' ' + (window.HUB_NAMES?.[a.dept + '/' + a.route]?.words || '') + ' ' + DNAME[a.dept] + ' ' + DTH[a.dept] + ' ' + a.route).toLowerCase().includes(t)) : withMore(robin([...m.values()])), b = node('div', null, 'hits'), more = legacy(m).filter((o) => !t || (o.label + ' ' + (o.words || '') + ' ' + DNAME[o.dept] + ' ' + DTH[o.dept]).toLowerCase().includes(t)); b.id = 'hits';
      if (!list.length && !more.length) b.append(node('p', 'ไม่พบเมนูที่ตรงกับคำค้น', 'empty'));
      for (const a of list) { const r = node('div', null, 'row d-' + a.dept), g = btn(null, 'open', 'go', kOf(a)), ic = node('span', null, 'ic'), p = stored.pins.includes(key(a)); g.setAttribute('aria-label', a.label + ' · ' + DNAME[a.dept]); ic.append(svg(a.icon)); g.append(ic, node('span', a.label, 'lb'), node('small', DTH[a.dept])); r.append(g);
        if (canSave() && !a.part) { const s = btn(p ? '★' : '☆', 'pin', 'ib', key(a)); s.setAttribute('aria-pressed', String(p)); s.setAttribute('aria-label', (p ? 'เอาออกจากเมนูโปรด ' : 'เพิ่มเป็นเมนูโปรด ') + a.label); r.append(s); } b.append(r); }
      for (const o of more) { const r = node('div', null, 'row d-' + o.dept), g = btn(null, 'oldopen', 'go', String(links.indexOf(o))), ic = node('span', null, 'ic'); g.setAttribute('aria-label', o.label + ' · ' + DNAME[o.dept]); ic.append(svg(o.icon)); g.append(ic, node('span', o.label, 'lb'), node('small', DTH[o.dept])); r.append(g); b.append(r); }
      return b;
    }
    function searchView(m) { const w = node('div'); w.append(node('h1', 'ค้นหาเมนู', 'vt'), finder(), hits(m), node('p', 'ค้นจากเมนูที่บัญชีนี้ใช้ได้เท่านั้น' + (canSave() ? ' · แตะ ☆ เพื่อเพิ่มเป็นเมนูโปรด (สูงสุด ' + PIN_MAX + ')' : ''), 'note')); return w; }
    const toOld = () => (host.central ? [] : [btn('ใช้หน้าเดิม', 'today')]);   // teachers: the central menus are the only page (owner, 2 Jan 2027)
    let src = null, srcAsked = false;   // {position, dept}; null inside = could not be read
    function meView(m) {
      if (host.photo && !srcAsked) { srcAsked = true; host.source().then((r) => { if (dead) return; src = r; if (view === 'me' && state === 'ready') draw(); if (r.position === null || r.dept === null) srcAsked = false; }); }
      const said = (v) => (!src ? 'กำลังโหลด…' : v === null ? 'โหลดไม่สำเร็จ' : v || 'ยังไม่มีข้อมูล');
      const w = node('div'), c = card('บัญชีนี้'), a = node('div', null, 'acts');
      if (host.photo) { const f = node('div', null, 'mepic'); f.append(face(D.me.name || host.name), node('small', 'รูปเดียวกับ Student Life, TK-Academic และ TK HR · เปลี่ยนหรือลบได้ที่ Student Life หรือ TK-Academic (กดรูปของคุณ)')); c.append(f); }
      for (const [k, v] of [['ชื่อ', D.me.name || host.name], ...(host.photo ? [['ตำแหน่ง (TK HR)', said(src?.position)], ['กลุ่มสาระ (TK-Academic)', said(src?.dept)]] : []), ['กลุ่มผู้ใช้', GROUP[D.catalog.groups?.[0]] || '-'], ['เมนูที่ใช้ได้', m.size + ' เมนู']]) { const r = node('div', null, 'req'); r.append(node('span', k), node('span', v)); c.append(r); }
      if (access().watch != null && manages()) a.append(btn('เฝ้าระวังระบบ' + (watchN ? ' · ผิดปกติ ' + watchN : ''), 'watch', watchN ? 'btn dng' : 'btn pri'));
      if (manages()) a.append(btn(access().approver ? 'จัดการเมนู' + (reqN ? ' · มีคำขอ ' + reqN : '') : 'จัดการเมนูของฝ่าย', 'admin', 'btn pri'));
      a.append(btn('มีอะไรใหม่', 'news'), ...toOld(), btn('ออกจากระบบ', 'signout')); c.append(a); w.append(node('h1', 'ฉัน', 'vt'), c); return w;
    }
    function notice() {
      const c = card(state === 'stale' ? 'เมนูบนหน้านี้อาจไม่เป็นปัจจุบัน' : 'โหลดเมนูไม่สำเร็จ', null, node('p', state === 'stale' ? 'ระบบตอบข้อมูลรุ่นเก่ากว่าที่เคยแสดง (อาจมีการกู้คืนระบบ) จึงซ่อนเมนูไว้ก่อน' : netMsg + ' · ไม่แสดงเมนูเดิมเพราะสิทธิ์อาจเปลี่ยนแล้ว', 'empty')), a = node('div', null, 'acts');
      c.setAttribute('role', 'alert'); a.append(btn(state === 'stale' ? 'โหลดเมนูใหม่' : 'ลองใหม่', 'retry', 'btn pri'), ...toOld(), btn('ออกจากระบบ', 'signout')); c.append(a); return c;
    }
    function setCounts() {
      // teachers: every number = the sum of the four departments; what the watch page found is counted at ฉัน
      const wn = host.central ? watchN : 0, n = host.total() + watchN - wn, s = $('[data-count] b'); if (s) s.textContent = String(n);
      for (const b of root.querySelectorAll(host.central ? '.bell,.nav .mid' : '.bell')) { b.querySelector('.cnt')?.remove(); if (n) b.append(node('span', n > 99 ? '99+' : String(n), 'cnt')); b.setAttribute('aria-label', (b.classList.contains('mid') ? 'เมนู' : 'แจ้งเตือน') + (n ? ' ' + (b.classList.contains('mid') ? 'แจ้งเตือน ' : '') + n + ' รายการใหม่' : '')); }
      for (const b of root.querySelectorAll('.site2')) { const c = host.count(b.dataset.k); b.querySelector('.cntb')?.remove(); if (c) { const x = btn(null, 'notices', 'cntb', b.dataset.k); x.append(node('span', c > 99 ? '99+' : String(c), 'cnt')); x.setAttribute('aria-label', 'ดูแจ้งเตือน' + DNAME[b.dataset.k] + ' ' + c + ' รายการใหม่'); b.append(x); } }
      const me = $('.nav [data-go=me]'); me.querySelector('.cnt')?.remove(); if (reqN + wn) me.append(node('span', reqN + wn > 99 ? '99+' : String(reqN + wn), 'cnt')); reqN ? me.setAttribute('aria-label', 'ฉัน มีคำขอเมนูรอพิจารณา ' + reqN + ' รายการ') : me.removeAttribute('aria-label');
    }
    function draw(focusQ) {
      if (dead) return;
      const v = $('#views'), err = $('#err');
      for (const b of root.querySelectorAll('.nav [data-go]')) b.dataset.go === view && state === 'ready' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
      if (state !== 'ready' || !D) { closeAdmin(); if (view === 'admin') view = 'home'; err.hidden = true; v.replaceChildren(notice()); return; }
      err.hidden = !netMsg; if (netMsg) err.replaceChildren(node('span', netMsg + ' '), btn('ตรวจอีกครั้ง', 'recheck'));
      if (view === 'admin') return;   // the manager page draws itself
      const m = apps(), ae = root.activeElement, at = ae?.dataset?.k ? [ae.dataset.act, ae.dataset.k] : null;
      v.replaceChildren(({ home: homeView, menu: menuView, tasks: tasksView, search: searchView, me: meView }[view] || homeView)(m)); setCounts();
      if (focusQ) { const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
      else if (at) { const k = CSS.escape(at[1]); (v.querySelector(`[data-act="${at[0]}"][data-k="${k}"]:not([disabled])`) || v.querySelector(`[data-k="${k}"]:not([disabled])`) || v.querySelector('[data-act=edit-pins]'))?.focus(); }
    }
    let toastT = 0; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4000); }

    /* ---- saving favourites / recent ---- */
    function change(op) { if (!canSave()) return; queue.push(op); recompute(); draw(); clearTimeout(saveT); saveT = setTimeout(flush, 800); }
    async function flush() {
      if (dead || !queue.length || sending) return;
      if (!live() || fails || state !== 'ready') { waiting = true; return; }   // goes after the next check that succeeds
      const ops = queue.slice(0, 50), e0 = epoch; queue = queue.slice(50); sending = ops;
      try {
        const { ok, status, j } = await req('prefs', { sid: S.sid, ops, base: base.rev, epoch: e0 });
        if (sending !== ops) return;   // the registry started over meanwhile
        if (ok) { if (newer(j.rev, base.rev)) base = { pins: j.pins, recent: j.recent, rev: j.rev }; tell({ t: 'prefs', pins: j.pins, recent: j.recent, rev: j.rev }); }
        else if (status === 409 && j?.reason === 'base_ahead') return old();
        else if (status === 409 && j?.reason === 'epoch') { restarted(j.epoch || epoch); return reload(); }
        else toast(j?.reason === 'paused' ? 'ระบบกำลังกู้คืนข้อมูล เมนูโปรดไม่ได้บันทึก กรุณาทำใหม่ภายหลัง' : 'บันทึกเมนูโปรดไม่สำเร็จ กรุณาทำใหม่ (' + status + ')');
      } catch (e) { if (e === STALE || sending !== ops) return; toast('บันทึกเมนูโปรดไม่สำเร็จ (' + e.message + ') กรุณาทำใหม่'); nextCheck = 0; }   // the server may have it: read at the next check
      sending = null; recompute(); draw(); if (queue.length) { clearTimeout(saveT); saveT = setTimeout(flush, 800); }
    }
    const RECENT = () => 'tklife-recent:' + S.id;
    // opening a menu leaves this page: the server checks it is still in this account's catalog, "recent" goes with the next visit's save
    async function open(k0) {
      const [k, part] = k0.split('~'), a = apps().get(k); if (!a) return;
      if (navigator.onLine === false) return toast('ออฟไลน์อยู่ เปิดเมนูไม่ได้');
      let r; try { r = await req('open', { sid: S.sid, k }); } catch (e) { if (e !== STALE) toast(a.label + ': ตรวจสิทธิ์ไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
      if (r.status === 403) { denied.add(k); invalidate(r.j.ver); toast(a.label + ': เมนูนี้ไม่พร้อมใช้งานแล้ว'); draw(); tell({ t: 'ver', ver: r.j.ver, perm: r.j.perm }); cv = null; return reload(); }
      if (!r.ok) return toast(a.label + ': ' + (r.status === 429 ? 'มีผู้ใช้งานมาก ลองใหม่ในอีกสักครู่' : 'ยังเปิดไม่ได้ ลองใหม่อีกครั้ง'));
      if (canSave()) ss.set(RECENT(), [{ k, t: Math.floor(Date.now() / 1000) }, ...(ss.get(RECENT()) || []).filter((x) => x.k !== k)].slice(0, RECENT_MAX));
      host.open(part ? { ...a, part } : a);
    }
    function pin(k) { const isOn = stored.pins.includes(k); if (!isOn && visPins(apps()).length >= PIN_MAX) return toast('เมนูโปรดได้สูงสุด ' + PIN_MAX + ' เมนู'); if (!isOn && stored.pins.length >= STORE_PINS) return toast('เมนูโปรดที่เก็บไว้เต็มแล้ว'); change({ op: isOn ? 'unpin' : 'pin', k }); }
    function move(k, dir) { const v = visPins(apps()), i = v.indexOf(k), j = i + dir; if (i < 0 || j < 0 || j >= v.length) return; change({ op: 'move', k, before: dir < 0 ? v[j] : v[j + 1] ?? null }); }

    /* ---- the manager page (js/hub/tk-admin.js), loaded only when opened ---- */
    function closeAdmin() { if (adminOff) { adminOff(); adminOff = null; } }
    async function openAdmin(first) {
      view = 'admin'; const v = $('#views'); v.replaceChildren(node('p', 'กำลังโหลดหน้าจัดการ…', 'loading'));
      for (const b of root.querySelectorAll('.nav [data-go]')) b.removeAttribute('aria-current');
      try { const b = node('div'), stop = await host.admin(b, { S, access: access(), epoch: () => epoch, svg, toast, req: null, lost: host.lost, today: host.today, changed: () => { nextCheck = 0; }, count: (n) => { reqN = n; setCounts(); }, first, watch: (n) => { if (n !== watchN) { watchN = n; setCounts(); } } }); if (dead || view !== 'admin') return stop(); adminOff = stop; v.replaceChildren(b); }
      catch (e) { if (!dead) { view = 'me'; draw(); toast('โหลดหน้าจัดการไม่สำเร็จ ลองใหม่อีกครั้ง'); } }
    }
    async function go(v) {
      if (state !== 'ready') return;
      if (adminOff && adminOff.dirty && adminOff.dirty() && !(await UI.confirm('มีการแก้ไขที่ยังไม่บันทึก ออกจากหน้าจัดการหรือไม่?', { ok: 'ออก', cancel: 'อยู่ต่อ', tone: 'warn' }))) return;
      closeAdmin(); if (v !== view || v === 'search') { view = v; showAll = editPins = false; if (v === 'tasks') loadTasks(); draw(v === 'search'); if (v !== 'search') $('#main').focus({ preventScroll: true }); }
      window.scrollTo(0, 0); check(); host.refresh();
    }
    const theme = (t) => { t === 'dark' ? box.setAttribute('data-theme', 'dark') : box.removeAttribute('data-theme'); const b = $('[data-act=theme]'); b.replaceChildren(svg(t === 'dark' ? 'sun' : 'moon')); b.setAttribute('aria-label', t === 'dark' ? 'ใช้พื้นสว่าง' : 'ใช้พื้นมืด'); };
    const ACT = { notices: (k) => host.bell(0, k), tasks: () => { loadTasks(true); draw(); }, task: (k) => { const [d, i] = k.split('/'), x = jobs?.[d]?.items[i]; if (x) host.open({ dept: d, route: x.route }); }, open: (k) => open(k), site: (k) => host.open({ dept: k, route: '' }), full: () => host.full(), score: (k) => stu?.go('score', null, k), job: (k) => { const x = stu?.jobs()[Number(k)]; if (x) stu.go(x.part, x.id); }, fives: () => stu?.go('fives'), bell: () => host.bell(watchN), watch: () => openAdmin('watch'), news: () => host.news(), signout: () => host.signOut(), today: () => host.today(true), oldopen: (k) => { const o = links[Number(k)]; if (o) host.open({ dept: o.dept, route: o.route }); }, moreold: () => { showOld = !showOld; draw(); }, admin: () => openAdmin(), recheck: () => check(true),
      theme: () => { const t = box.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('tklife-theme', t); } catch (e) { /* this visit */ } theme(t); },
      retry: () => { state = 'ready'; minVer = null; minSeq = 0; $('#views').replaceChildren(node('p', 'กำลังโหลดเมนู…', 'loading')); reload(); },
      all: () => go(host.central ? 'search' : 'menu'), more: () => { showAll = !showAll; draw(); }, dept: (k) => { deptF = k; draw(); }, 'edit-pins': () => { editPins = !editPins; draw(); }, pin, up: (k) => move(k, -1), down: (k) => move(k, 1) };
    on(root, 'click', (e) => { const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go); const x = e.target.closest('[data-act]'); if (x && !x.disabled && Object.hasOwn(ACT, x.dataset.act)) ACT[x.dataset.act](x.dataset.k); });
    on(root, 'input', (e) => { if (e.target.id !== 'q') return; q = e.target.value; if (view === 'search') $('#hits').replaceWith(hits(apps())); else { view = 'search'; draw(true); } });
    const wake = () => { if (!live() || state !== 'ready') return; if (want) { want = false; if (!cv) return reload(); nextCheck = fails ? nextCheck : 0; } check(); };
    on(document, 'visibilitychange', wake); let wakeT = 0; on(window, 'online', () => { clearTimeout(wakeT); wakeT = setTimeout(wake, Math.random() * 2000); });
    if (bc) bc.onmessage = (e) => { const m = e.data || {}; if (dead || !S || m.sid !== S.sid || m.epoch !== epoch) return;
      if (m.t === 'prefs' && newer(m.rev, base.rev)) { base = { pins: m.pins, recent: m.recent, rev: m.rev }; recompute(); draw(); } else if (m.t === 'ver' && !same(m)) { invalidate(m.ver); reload(); } };

    let t0 = null; try { t0 = localStorage.getItem('tklife-theme'); } catch (e) { /* */ }
    theme(t0); take(host.first.j, 0); draw(); loadPic();
    on(document, 'visibilitychange', () => { if (!document.hidden && Date.now() - picT > 3e5) loadPic(true); });   // back after five minutes: changed elsewhere meanwhile?
    if (host.legacy) host.legacy().then((l) => { if (dead || !Array.isArray(l) || !l.length) return; links = l; if (state === 'ready' && (view === 'home' || view === 'search')) draw(view === 'search'); }, () => { /* the central menus alone */ });
    const r0 = ss.get(RECENT()); if (Array.isArray(r0) && r0.length && canSave()) { ss.set(RECENT(), null); for (const x of r0.reverse()) if (apps().has(x.k)) queue.push({ op: 'recent', k: x.k, t: Number(x.t) || 0 }); if (queue.length) { recompute(); draw(); saveT = setTimeout(flush, 800); } }
    // new facts about the student (js/hub/tk-student.js): drawn again, except while typing in the search box
    return { setCounts, watch() { if (state === 'ready' && access().watch != null && manages() && !(adminOff && adminOff.dirty && adminOff.dirty())) { closeAdmin(); openAdmin('watch'); } }, update() { if (dead || state !== 'ready' || !D) return; if (view === 'home' || view === 'menu') draw(); else setCounts(); }, unmount() { if (dead) return; dead = true; closeAdmin(); off.abort(); if (bc) bc.close(); clearTimeout(saveT); clearTimeout(toastT); clearTimeout(wakeT); D = S = null; queue = []; root.replaceChildren(); } };
  }
  window.TKGrid = { mount, robin };
})();
