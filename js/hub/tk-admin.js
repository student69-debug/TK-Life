/* TK Life · the ONE menu management page (RC, 27 Dec 2026). Loaded only when a manager opens it from "ฉัน" on the menu page.
   A department admin sees and changes only their own department. With B2 (hub_b2_v160.sql) switched on a central admin acts for a department only
   with a live delegation for that work, always with a reason; without B2 the rules of v1.4.1 hold. All of that is decided in the database
   (hub_who / hub_need) on every read and write: this page only shows it and works with a database that has neither v1.5.0 nor B2.
   v1.8.0 (acc.single): one named approver; the page opens on simple on / off switches, appointed people send requests, the detailed table stays for the rest.
   Saving = draft → preview → publish by hand. Nothing here lifts a Hold without evidence, publishes by itself or answers for a
   department. A write is sent once; when it fails the person looks again and decides (never re-sent). */
(() => {
  const GR = ['student', 'teacher', 'executive', 'staff'], GN = { student: 'นักเรียน', teacher: 'ครู', executive: 'ผู้บริหาร', staff: 'เจ้าหน้าที่' };
  const LV = { FEATURED: 'หน้าแรก', HOME_ONLY: 'หน้าแรกเท่านั้น', ALL_APPS: 'แอปทั้งหมด', DEPARTMENT_ONLY: 'ไม่แสดง' }, POS = { FEATURED: 'หน้าแรกและแอปทั้งหมด', HOME_ONLY: 'หน้าแรกเท่านั้น', ALL_APPS: 'แอปทั้งหมดเท่านั้น', DEPARTMENT_ONLY: 'ไม่แสดง' }, NONE = 'DEPARTMENT_ONLY', DN = { academic: 'วิชาการ', life: 'กิจการนักเรียน', hr: 'บริหารงานบุคคล', general: 'บริหารทั่วไป' };
  const ST = { new: 'ใหม่', draft: 'มีร่างรอเผยแพร่', published: 'เผยแพร่อยู่', unpublished: 'หยุดแสดง', suspended: 'ถูกระงับ', hold: 'รอยืนยัน (Hold)', gone: 'ฝ่ายยกเลิกแล้ว' };
  const ACTN = { src: 'รับรายการจากเว็บฝ่าย', src_undo: 'ย้อนกลับรายการ', sync_new: 'เมนูใหม่จากฝ่าย', sync_update: 'ฝ่ายแก้ข้อมูล', sync_missing: 'ฝ่ายยกเลิก', sync_back: 'กลับมาอีกครั้ง', draft: 'บันทึกร่าง', publish: 'เผยแพร่', unpublish: 'หยุดแสดง', suspend: 'ระงับ', unsuspend: 'ยกเลิกระงับ', restore: 'คืนค่าเป็นร่าง', legacy: 'นำเข้า', confirm: 'ยืนยัน', delegate: 'มอบหมายผู้ดูแล', dept: 'ข้อมูลฝ่าย', hold: 'พักรอยืนยัน', unhold: 'ปลด Hold', return: 'ส่งกลับ', change: 'เปลี่ยนคำตอบ', changed: 'ข้อมูลใหม่ ต้องตรวจอีกครั้ง' };
  const E = (t, x, c, a) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; for (const k in a || {}) a[k] === true ? e.setAttribute(k, '') : a[k] != null && a[k] !== false && e.setAttribute(k, a[k]); return e; };
  const B = (t, act, c = 'btn', a) => E('button', t, c, { type: 'button', 'data-adm': act, ...a });
  const when = (t) => (t ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t)) : '');
  // v1.9.0: roles the approver's own confirmation lets in (icon only) · roles that wait until the menu is opened again. A Hold stops a menu only while nothing is confirmed
  const ownR = (a) => a.own_roles || [], held = (a) => !!a.hold && !ownR(a).length;
  const status = (a) => (a.state === 'suspended' ? 'suspended' : a.src_missing_at ? 'gone' : held(a) ? 'hold' : a.state === 'new' ? 'new' : a.draft ? 'draft' : a.state);
  const MODE = { CENTRAL: ['ส่วนกลางบริหารแทน', 'ผู้ดูแลกลางที่ได้รับมอบหมายเป็นผู้ทำ ผู้ดูแลฝ่ายดูได้อย่างเดียว'], SHARED: ['บริหารร่วมกัน', 'ผู้ดูแลฝ่ายและผู้ดูแลกลางที่ได้รับมอบหมายทำได้ทั้งคู่'], DEPARTMENT: ['ฝ่ายบริหารเอง', 'ผู้ดูแลฝ่ายเป็นผู้ทำ ส่วนกลางดูได้อย่างเดียว'] };
  const WORK = { menu: 'เมนูและการเผยแพร่', sync: 'รับรายการจากเว็บฝ่าย', hold: 'ยืนยันเมนู Hold' }, SIDE = { central: 'ส่วนกลาง', department: 'ของฝ่าย' };
  const dayOf = (t) => (t ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium' }).format(new Date(t)) : '');
  // datetime-local is the school's clock (Bangkok, no daylight saving) whatever the device says
  const toLocal = (t) => (t ? new Date(new Date(t).getTime() + 7 * 3600e3).toISOString().slice(0, 16) : ''), toZone = (v) => (v ? v + ':00+07:00' : null);

  function mount(box, o) {
    const TK = o.tk, rel = o.rel, acc = o.access, off = new AbortController(), aud = acc.audience || {};
    const canAdmin = rel.admin && acc.admin, canConfirm = rel.confirmation && acc.confirmation && acc.depts.length > 0, canWrite = rel.writes && acc.writes;
    const depts = canAdmin && acc.platform ? Object.keys(DN) : acc.depts;
    // b2: undefined = the database has no B2 · false = installed, switched off · true = delegations decide
    const b2 = acc.b2 === true, has2 = typeof acc.b2 === 'boolean', many = depts.length > 1, single = acc.single === true, chief = single && acc.approver === true, asks = single ? acc.propose || [] : [];
    const TABS = canAdmin && single ? [['sw', 'เปิด–ปิดเมนู'], chief && acc.watch != null && ['watch', 'เฝ้าระวัง'], ['req', 'คำขอ'], acc.platform && ['hold', 'ติด Hold'], b2 && ['who', 'ผู้เสนอคำขอ'], ['log', 'ประวัติ'], acc.platform && ['preall', 'ตัวอย่าง'], acc.platform && ['over', 'รับไฟล์ / ปิดฉุกเฉิน'], canConfirm && ['topic', 'ยืนยันข้อมูลฝ่าย'], acc.platform && ['menu', 'ตั้งค่าละเอียด']].filter(Boolean) : [canAdmin && has2 && many && ['all', depts.length + ' ฝ่าย'], canAdmin && ['over', 'ภาพรวมฝ่าย'], canAdmin && ['menu', 'เมนู'], canAdmin && ['hold', 'รอยืนยัน (Hold)'], canConfirm && ['topic', 'ยืนยันข้อมูลฝ่าย'], canAdmin && b2 && ['who', 'ผู้รับผิดชอบ'], canAdmin && ['pre', 'ตัวอย่าง'], canAdmin && has2 && ['preall', 'ตัวอย่างรวม'], ['log', 'ประวัติ']].filter(Boolean);
    let dead = false, dept = depts.includes(acc.depts[0]) ? acc.depts[0] : depts[0], tab = o.first && TABS.some(([k]) => k === o.first) ? o.first : TABS[0][0], watchT = 0, adv = false, fm = null, v22 = null, L = null, R = null, pn = null, reqN = acc.req || 0, edits = {}, picked = new Set(), find = '', stF = '', group = 'teacher', busy = false, gen = 0, reason = '', extra = null, opened = new Set(), pv = { group: 'teacher', role: null, size: 'm', view: 'home', draft: true }, sb = null;
    const body = E('div', null, 'adm-body'), err = E('p', null, 'err', { role: 'alert', hidden: true }), own = () => acc.depts.includes(dept);
    // who this account is for one kind of work here: 'own' · 'central' (acts for the department, reason needed) · null. From the last read of the department
    const can = (k) => (L && L.can ? L.can[k] : own() ? 'own' : acc.platform && k !== 'sync' ? 'central' : null), mayW = (k) => canWrite && !!can(k);
    const say = (t) => { err.hidden = !t; err.textContent = t || ''; if (t) err.scrollIntoView({ block: 'nearest' }); };
    const why = (r) => r.j?.message || 'ทำรายการไม่สำเร็จ (' + r.status + ')';
    // reads: an answer for another department / tab, or after leaving, is dropped
    async function read(name, args) {
      const g = gen; let r; try { r = await TK.read(name, args, off.signal); } catch (e) { r = null; }
      if (dead || g !== gen) return new Promise(() => {});
      if (r && (r.status === 401 || (r.status === 409 && /^(session|owner)$/.test(r.j?.reason)))) { o.lost(); return new Promise(() => {}); }
      if (!r || !r.ok) { say(r ? why(r) : 'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง'); return null; }
      return r.j ?? {};
    }
    // writes: one at a time, sent once, buttons locked meanwhile. No answer = unknown: read again and let the person decide
    async function write(name, args) {
      if (busy) return null; busy = true; lock(); say('');
      let r; try { r = await TK.write(name, args, { sid: o.S.sid, epoch: o.epoch() }, off.signal); } catch (e) { r = null; }
      busy = false; if (dead) return new Promise(() => {}); lock();
      if (r && (r.status === 401 || (r.status === 409 && /^(session|owner)$/.test(r.j?.reason)))) { o.lost(); return new Promise(() => {}); }
      if (r && r.ok) { o.changed(); return r.j || {}; }
      if (r && r.status === 403) L = null;   // rights changed meanwhile: the next look reads them again
      say(!r ? 'ไม่ได้รับคำตอบจากระบบ ยังไม่ทราบว่าบันทึกแล้วหรือไม่ กรุณาดูข้อมูลล่าสุดก่อนทำซ้ำ' : why(r) + (r.status === 409 ? ' · ยังไม่ได้บันทึก' : '')); return null;
    }
    const lock = () => box.querySelectorAll('[data-w]').forEach((b) => { b.disabled = busy || b.dataset.w === 'off'; });
    // acting for a department must say why (the database refuses otherwise)
    const needReason = (k = 'menu') => can(k) === 'central';
    const okReason = (k) => { if (!needReason(k) || reason.trim().length >= 5) return true; say('ทำแทนฝ่ายต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); const i = box.querySelector('[data-f=reason]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } return false; };
    const why2 = (k) => (needReason(k) ? reason.trim() : null);
    const reasonBox = () => { const l = E('label', null, 'fld why'); l.append(E('span', (needReason() || needReason('sync') || needReason('hold') ? 'ทำแทนฝ่าย' + DN[dept] + ' · ' : '') + 'เหตุผล (บังคับ บันทึกในประวัติ)')); const i = E('input', null, 'inp', { 'data-f': 'reason', maxlength: 200 }); i.value = reason; l.append(i); return l; };
    // why this account can only look here
    const onlyLook = (k) => (!canWrite || can(k) ? null : E('p', single ? 'ดูได้อย่างเดียว · เปลี่ยนเมนูได้เฉพาะผู้อนุมัติหลัก' : acc.platform ? (b2 ? 'ดูได้อย่างเดียว · คุณยังไม่ได้รับมอบหมายงาน "' + WORK[k] + '" ของฝ่ายนี้ ให้ผู้ดูแลกลางอีกคนมอบหมายที่แท็บ ผู้รับผิดชอบ' : 'ดูได้อย่างเดียว · ต้องเป็นผู้ดูแลของฝ่ายนี้') : 'ดูได้อย่างเดียว · ตอนนี้ส่วนกลางบริหารแทน หรือคุณไม่ได้รับมอบหมายงาน "' + WORK[k] + '"', 'note look'));

    const base = (a) => { const { src_fp, ...b } = a.draft || a.pub || { label: a.src_label, icon: a.src_icon, sort: 9999, vis: Object.fromEntries(GR.map((g) => [g, 'DEPARTMENT_ONLY'])) }; return { ...b, route: a.src_route }; };
    const letIn = (a, x, r) => ownR(a).includes(x) || (!a.hold && (!a.src_roles || a.src_roles.includes(x)) && (!Array.isArray(r) || r.includes(x)));
    const open = (a, g) => (aud[g] || []).some((x) => letIn(a, x, base(a).roles));
    const now = (a) => { const b = base(a), e = edits[a.id] || {}; return { ...b, ...(e.sort != null ? { sort: e.sort } : {}), vis: { ...b.vis, ...e.vis } }; };
    const locked = (a) => held(a) || a.state === 'suspended' || a.src_missing_at;
    const nEdit = () => Object.keys(edits).length;
    function edit(a, f, v) { const b = base(a), e = { ...edits[a.id], vis: { ...(edits[a.id] || {}).vis } }; if (f === 'sort') { e.sort = v; if (v === b.sort) delete e.sort; } else { e.vis[f] = v; if (v === b.vis[f]) delete e.vis[f]; } if (e.sort == null && !Object.keys(e.vis).length) delete edits[a.id]; else edits[a.id] = e; }

    async function apps() { const j = await read('apps', { p_dept: dept }); if (j) { const f = !!j.apps[0] && 'own_menu' in j.apps[0]; if (f !== v22) { v22 = f; if (!f) shell(); } L = j; picked = new Set([...picked].filter((id) => j.apps.some((a) => a.id === id))); } return j; }
    function shell() {
      const h = E('div', null, 'adm-h'), s = E('select', null, 'inp', { 'data-f': 'dept', 'aria-label': 'ฝ่าย' }), t = E('div', null, 'fl', { role: 'tablist', 'aria-label': 'ส่วนของหน้าจัดการ' });
      for (const d of depts) s.append(E('option', DN[d] + (single || acc.depts.includes(d) ? '' : ' (ทำแทน)'), null, { value: d })); s.value = dept; s.hidden = tab === 'watch';
      h.append(E('h1', 'จัดการเมนู', 'vt'), s); const simple = chief && canWrite && v22 !== false; for (const [k, n] of TABS) if (!simple || adv || k === 'sw' || k === 'watch' || k === 'log') t.append(B(k === 'req' && reqN ? n + ' (' + reqN + ')' : k === 'sw' && simple ? 'เมนู' : n, 'tab', 'd-all', { role: 'tab', 'data-k': k, 'aria-pressed': String(k === tab), 'aria-selected': String(k === tab) })); if (simple) t.append(B(adv ? 'ซ่อนตั้งค่าขั้นสูง' : 'ตั้งค่าขั้นสูง' + (reqN ? ' (' + reqN + ')' : ''), 'adv', 'd-all', { 'aria-expanded': String(adv) }));
      box.replaceChildren(h, t, err, body); const at = t.querySelector('[aria-pressed=true]'); if (at) t.scrollLeft = at.offsetLeft - t.offsetLeft - (t.clientWidth - at.offsetWidth) / 2; if (single && acc.approver_ok === false) body.before(E('p', 'ระงับการเปลี่ยนเมนูไว้ก่อน เพราะบัญชีผู้อนุมัติหลักใช้งานไม่ได้ · เมนูที่เปิดอยู่ยังใช้ได้ตามเดิม', 'note look')); if (!canWrite) body.before(E('p', 'ตอนนี้เปิดให้ดูอย่างเดียว ยังไม่เปิดให้บันทึก', 'note'));
    }
    async function show() {
      gen++; extra = null; clearTimeout(watchT); say(''); shell(); body.replaceChildren(E('p', 'กำลังโหลด…', 'loading'));
      unbar(); const f = { sw, watch, req, all, over, menu, hold, topic, who, pre, preall, log }[tab]; const kids = await f(); body.replaceChildren(...(kids || [])); lock();
    }
    const card = (t, side, ...k) => { const c = E('section', null, 'card'), h = E('h2', t); if (side) h.append(typeof side === 'string' ? E('small', side) : side); c.append(h, ...k); return c; };
    const acts = (...k) => { const d = E('div', null, 'acts'); d.append(...k.filter(Boolean)); return d; };
    const W = (t, act, c, a) => B(t, act, c, { 'data-w': canWrite ? 'on' : 'off', ...a });

    async function over() {
      if (!(await apps())) return null;
      const n = {}; for (const a of L.apps) { const s = status(a); n[s] = (n[s] || 0) + 1; }
      const g = E('div', null, 'nums'); for (const [k, v] of [['', L.apps.length], ...Object.keys(ST).filter((s) => n[s]).map((s) => [s, n[s]])]) { const b = B(null, 'st', 'num', { 'data-k': k }); b.append(E('b', String(v)), E('span', k ? ST[k] : 'เมนูทั้งหมด')); g.append(b); }
      const out = [card('เมนูของฝ่าย' + DN[dept], L.mode ? MODE[L.mode][0] : null, g, E('p', 'เมนูแสดงบนหน้าแรกเมื่อเผยแพร่แล้วเท่านั้น และผู้ใช้ต้องมีสิทธิ์ในเว็บของฝ่ายอยู่แล้ว การตั้งค่าที่นี่ไม่เพิ่มสิทธิ์ให้ใคร', 'note'))];
      if (rel.sync && acc.sync) { const d = await read('diff', { p_dept: dept }), m = d && d.snapshot && (await read('meta', { p_dept: dept })), h = d && (await read('past', { p_dept: dept })); if (d && h) out.push(syncCard(d, m, h)); }
      if (acc.platform) out.push(card('หยุดหน้าเมนูใหม่ทั้งโรงเรียน (Kill Switch)', null, E('p', 'ทุกคนกลับไปใช้หน้าเดิมเมื่อหน้านี้ตรวจข้อมูลครั้งถัดไป ข้อมูลเมนูไม่หาย เปิดกลับได้โดยผู้ดูแลฐานข้อมูลเท่านั้น', 'note'), acts(W('หยุดหน้าเมนูใหม่', 'kill', 'btn dng'))));
      return out;
    }
    /* ---- B2 · the four departments at a glance: ONE read; a department's menus are read only when it is opened ---- */
    const until = (p) => (p.state === 'coming' ? 'เริ่ม ' + dayOf(p.starts_at) + ' · ' : '') + (p.ends_at ? 'ถึง ' + dayOf(p.ends_at) : 'ไม่กำหนดวันสิ้นสุด');
    async function all() {
      const j = await read('summary', {}); if (!j) return null; const w = E('div', null, 'four');
      for (const d of j.depts) {
        const c = card(DN[d.id], d.mode ? E('span', MODE[d.mode][0], 'bdg m-' + d.mode) : null), g = E('div', null, 'nums six');
        for (const [n, t, tb, st] of [[d.total, 'ทั้งหมด', 'menu', ''], [d.published, 'เผยแพร่', 'menu', 'published'], [d.draft, 'ร่าง', 'menu', 'draft'], [d.hold, 'Hold', 'hold', ''], [d.changed, 'ต้นทางเปลี่ยน', 'over', ''], [d.review, 'ต้องตรวจ', 'menu', 'review']]) { const b = B(null, 'godept', 'num' + (n && /over|review/.test(tb + st) ? ' hot' : ''), { 'data-d': d.id, 'data-k': tb, 'data-s': st, 'aria-label': DN[d.id] + ' ' + t + ' ' + n + ' เมนู' }); b.append(E('b', String(n)), E('span', t)); g.append(b); }
        c.append(g); const kv = (k, v) => { const r = E('div', null, 'kv'); r.append(E('span', k), E('p', v)); c.append(r); };
        kv('ผู้รับผิดชอบ', [...d.people.map((p) => p.name + ' (' + SIDE[p.side] + ' · ' + p.scopes.map((x) => WORK[x]).join(', ') + ' · ' + until(p) + ')'), d.rule ? 'ผู้ดูแลตามกฎของฝ่าย' : null, d.direct ? 'ผู้ดูแลฝ่ายที่แต่งตั้งไว้ ' + d.direct + ' คน' : null].filter(Boolean).join('\n') || 'ยังไม่มีผู้รับผิดชอบ');
        kv('ตรวจต้นทางล่าสุด', d.checked_at ? when(d.checked_at) : d.received_at ? 'ยังไม่เคยตรวจจากเว็บฝ่าย (รายการที่มีได้รับเมื่อ ' + when(d.received_at) + ')' : 'ยังไม่เคยตรวจ'); if (d.last) kv('ทำรายการล่าสุด', when(d.last.at) + ' · ' + (d.last.by_name || '-'));
        if (d.problems) c.append(E('p', 'รายการจากฝ่ายรับไม่ได้ ' + d.problems + ' จุด', 'note')); const mine = Object.keys(WORK).filter((k) => d.can[k]); c.append(E('p', mine.length ? 'คุณทำได้: ' + mine.map((k) => WORK[k]).join(', ') : 'คุณดูได้อย่างเดียว', 'note'), acts(B('เปิดฝ่ายนี้', 'godept', 'btn pri', { 'data-d': d.id, 'data-k': 'menu' }), b2 ? B('ผู้รับผิดชอบ', 'godept', 'btn', { 'data-d': d.id, 'data-k': 'who' }) : null)); w.append(c);
      }
      return [w, E('p', 'ต้นทางเปลี่ยน = รายการล่าสุดที่ได้รับจากเว็บฝ่ายต่างจากทะเบียน · ต้องตรวจ = ยังไม่เคยตั้งค่า หรือสิทธิ์จากฝ่ายเปลี่ยนหลังบันทึก' + (j.b2 ? '' : ' · ระบบมอบหมายยังปิดอยู่ ใช้กฎเดิม'), 'note')];
    }

    /* ---- v1.8.0 · one line per menu: a switch for the approver, "ask" for appointed people, "suspend" for the other central admin. Nothing is
       written before the panel under the line is confirmed; the database checks Hold, the source's groups and the revision again ---- */
    const has9 = () => !!L?.apps[0] && 'own_roles' in L.apps[0], wait = (a) => a.own_wait || [], real = (g) => (aud[g] || []).filter((x) => x !== 'security' && x !== 'intern');
    const seers = (a, g) => (aud[g] || []).filter((x) => letIn(a, x, a.pub.roles) && !wait(a).includes(x));
    const seen = (a) => (a.state === 'published' && !a.src_missing_at && a.pub.route === a.src_route ? GR.filter((g) => a.pub.vis[g] !== 'DEPARTMENT_ONLY' && seers(a, g).length) : []);
    // open groups that lost people after a change: they wait for the approver
    const review = (a) => ((a.state === 'published' || (a.state === 'unpublished' && a.hold)) && !a.src_missing_at && a.pub ? GR.filter((g) => a.pub.vis[g] !== 'DEPARTMENT_ONLY' && (aud[g] || []).some((x) => wait(a).includes(x))) : []);
    // a confirmation that still holds · groups open only because of it
    const conf = (a, g) => !!a.own?.[g] && real(g).every((x) => ownR(a).includes(x)), srcIn = (a, g) => (a.hold ? [] : real(g).filter((x) => !a.src_roles || a.src_roles.includes(x))), beyond = (a) => seen(a).filter((g) => conf(a, g) && srcIn(a, g).length < real(g).length), names = (l) => l.map((g) => GN[g]).join(', ');
    const star = (a) => { const s = seen(a); return s.length > 0 && s.every((g) => /^(FEATURED|HOME_ONLY)$/.test(a.pub.vis[g])); }, mayAsk = () => canWrite && asks.includes(dept), waits = (id) => R?.items.find((r) => r.app === id && r.status === 'pending');
    async function requests() { const j = await read('requests', {}); if (!j) return null; R = j; if (chief) { reqN = j.items.filter((r) => r.status === 'pending').length + (j.review?.length || 0); o.count?.(reqN); const t = box.querySelector('[data-adm=tab][data-k=req]'); if (t) t.textContent = 'คำขอ' + (reqN ? ' (' + reqN + ')' : ''); } return j; }
    /* ---- v1.9.0 · many menus at once: tick menus, tick groups, one place, look at every change, then save. Groups that are not ticked are not sent at all ---- */
    let sel = new Set(), bk = { g: new Set(), to: 'FEATURED' }, rv = null; const canForm = () => chief && canWrite && !!L?.apps[0] && 'own_menu' in L.apps[0], canBulk = () => chief && canWrite && has9() && (adv || !canForm()), canEdit = (a) => a.state !== 'suspended' && !a.src_missing_at;
    const cur = (a, g) => (seen(a).includes(g) ? a.pub.vis[g] : NONE), posSel = (v, x) => { const s = E('select', null, 'inp', x); for (const [k, n] of Object.entries(POS)) s.append(E('option', n, null, { value: k })); s.value = v; return s; };
    function bulkCard() {
      const c = E('section', null, 'card bk', { 'aria-label': 'แก้ไขหลายเมนู' }), h = E('div', null, 'bkh'), t = E('div'), f = E('div', null, 'bkg', { role: 'group', 'aria-label': 'กลุ่มผู้ใช้' }), h2 = E('div', null, 'bkh'), a = E('div', null, 'bka'), l = E('label', null, 'fld');
      t.append(E('h2', 'แก้ไขหลายเมนู'), E('p', 'ติ๊กเมนูด้านล่าง แล้วเลือกว่าต้องการให้ใครเห็นที่ไหน', 'note')); h.append(t, E('b', '', null, { 'data-bkn': '', role: 'status' })); h2.append(E('span', 'กลุ่มผู้ใช้ (เลือกได้หลายกลุ่ม)'), B('เลือกทุกกลุ่ม', 'bkall', 'btn'));
      for (const g of GR) { const p = E('label', null, 'pick box'), i = E('input', null, null, { type: 'checkbox', 'data-f': 'bkg', 'data-v': g }); i.checked = bk.g.has(g); p.append(i, E('span', GN[g])); f.append(p); }
      l.append(E('span', 'แสดงที่'), posSel(bk.to, { 'data-f': 'bkto' })); a.append(l, W('ตรวจสอบก่อนบันทึก', 'bkgo', 'btn pri')); c.append(h, h2, f, E('p', 'กลุ่มที่ไม่ได้ติ๊กจะคงค่าเดิม', 'note'), a); return c;
    }
    const shownSw = () => { const t = find.trim().toLowerCase(), isOn = (a) => seen(a).length > 0; return L.apps.filter((a) => (!stF || (stF === 'stop' ? locked(a) : stF === 'diff' ? beyond(a).length : stF === 'rev' ? review(a).length : stF === 'on' ? isOn(a) : !isOn(a) && !locked(a))) && (!t || (base(a).label + ' ' + a.app_key).toLowerCase().includes(t))).sort(byOrder); };
    function countBk() {
      const n = box.querySelector('[data-bkn]'); if (!n) return; const v = shownSw().filter(canEdit), on = v.filter((a) => sel.has(a.id)).length, all = box.querySelector('[data-f=bkm]'); n.textContent = sel.size + ' เมนู · ' + bk.g.size + ' กลุ่ม' + (sel.size > on ? ' (' + (sel.size - on) + ' เมนูอยู่นอกตัวกรอง)' : '');
      box.querySelector('[data-adm=bkall]').textContent = bk.g.size === GR.length ? 'ล้างกลุ่ม' : 'เลือกทุกกลุ่ม'; if (all) { all.checked = v.length > 0 && on === v.length; all.indeterminate = on > 0 && on < v.length; all.disabled = !v.length; box.querySelector('[data-bkall]').textContent = 'เลือกทั้ง ' + v.length + ' เมนูที่แก้ได้'; } const x = box.querySelector('[data-adm=bkclear]'); if (x) x.hidden = !sel.size;
    }
    // what would change, one line per menu and group; "need" = the approver has not confirmed this group for this menu
    function plan(list) { const rows = []; let same = 0; for (const { a, vis } of list) for (const [g, to] of Object.entries(vis)) { const from = cur(a, g); if (from === to && !(to !== NONE && review(a).includes(g))) { same++; continue; } rows.push({ a, g, from, to, need: to !== NONE && !(aud[g] || []).some((x) => letIn(a, x, a.state === 'published' ? a.pub.roles : base(a).roles)) }); } return { rows, same }; }
    function look(list) { const p = plan(list); if (!p.rows.length) return say('ไม่มีอะไรเปลี่ยน ทุกเมนูที่เลือกแสดงแบบนี้อยู่แล้ว'); rv = p; pn = null; say(''); show().then(() => { const h = box.querySelector('.rvw h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center' }); } }); }
    function reviewCard() {
      const by = new Map(); for (const r of rv.rows) by.set(r.a.id, [...(by.get(r.a.id) || []), r]); const need = rv.rows.filter((r) => r.need), news = [...by.values()].filter((l) => !seen(l[0].a).length && l.some((r) => r.to !== NONE)).length, off = [...by.values()].filter((l) => seen(l[0].a).length && seen(l[0].a).every((g) => l.some((r) => r.g === g && r.to === NONE)) && !l.some((r) => r.to !== NONE)).length;
      const c = card('ตรวจสอบก่อนบันทึก', by.size + ' เมนู'); c.classList.add('rvw'); c.append(E('p', ['ยังไม่ได้บันทึก', news && 'เปิดเมนูที่ปิดอยู่ ' + news + ' เมนู', off && 'ปิดทั้งเมนู ' + off + ' เมนู', rv.same && 'ไม่เปลี่ยน ' + rv.same + ' รายการ'].filter(Boolean).join(' · '), 'note'));
      for (const l of by.values()) { const k = E('div', null, 'rq'), ic = E('span', null, 'ic d-' + dept), m = E('div', null, 'mn'); ic.append(o.svg(base(l[0].a).icon)); m.append(E('b', base(l[0].a).label));
        for (const r of l) { const part = r.to !== NONE && !r.need ? (aud[r.g] || []).filter((x) => letIn(r.a, x, r.a.state === 'published' ? r.a.pub.roles : base(r.a).roles)) : null; m.append(E('small', GN[r.g] + ' · ' + POS[r.from] + ' → ' + POS[r.to] + (part && real(r.g).some((x) => !part.includes(x)) ? ' (เฉพาะ ' + rn(part) + ')' : ''), 'want')); if (r.need) m.append(E('small', r.a.hold ? 'ติด Hold: ต้องยืนยันกลุ่มนี้' : 'ต้นทางไม่ได้อนุญาตกลุ่มนี้: ต้องยืนยัน', 'wait')); } k.append(ic, m); c.append(k); }
      const p = E('div', null, 'pn'); if (need.length) { const q = E('label', null, 'pick'); q.append(E('input', null, null, { type: 'checkbox', 'data-cf': '' }), E('span', 'ยืนยันกลุ่มผู้มองเห็น ' + need.length + ' รายการที่ต้นทางไม่ได้อนุญาตหรือติด Hold')); p.append(q, E('p', 'ไม่ติ๊ก = ข้ามรายการเหล่านั้น รายการอื่นบันทึกตามปกติ · มีผลกับการเห็นไอคอนเท่านั้น ไม่เพิ่มสิทธิ์เข้าถึงข้อมูล คนในกลุ่มอาจกดแล้วเข้าไม่ได้', 'note')); }
      p.append(reasonIn('place'), acts(W('บันทึก ' + by.size + ' เมนู', 'rvok', 'btn pri'), B('กลับไปแก้', 'rvno'))); c.append(p); return c;
    }
    // ───── one form, one save (v2.2.0): add or change a menu, live at once ─────
    const FROM = { FEATURED: 'หน้าแรกและแอปทั้งหมด', HOME_ONLY: 'หน้าแรกเท่านั้น', ALL_APPS: 'แอปทั้งหมดเท่านั้น' }, full = (d, r) => (/^https:/.test(r || '') ? r : o.site(d) + (r ? '#/' + r : ''));
    // an address inside a department's own site is kept as its page, so services that open in place go on doing so
    const short = (d, u) => { const s = o.site(d); if (u.replace(/index\.html$/, '') === s || u === s + '#/') return ''; return u.startsWith(s + '#/') && /^[A-Za-z0-9/_?=&.%-]{1,200}$/.test(u.slice(s.length + 2)) && !u.slice(s.length).includes('//') ? u.slice(s.length + 2) : u; };
    function formCard() {
      const a = fm.id && L.apps.find((x) => x.id === fm.id), n = a ? base(a) : { label: '', icon: 'grid', vis: {} }, see = a ? seen(a) : [], lv = [...new Set(see.map((g) => cur(a, g)))], mixed = lv.length > 1, c = card(a ? 'แก้ไขเมนู' : 'เพิ่มเมนู'), F = (t, k, v, x) => { const l = E('label', null, 'fld'), i = E('input', null, 'inp', { 'data-m': k, ...x }); i.value = v; l.append(E('span', t), i); return l; };
      const dl = E('label', null, 'fld'), ds = E('select', null, 'inp', { 'data-m': 'dept', disabled: !!a && !a.own_menu }); for (const d of depts) ds.append(E('option', DN[d], null, { value: d })); ds.value = a ? a.dept : dept; dl.append(E('span', 'ฝ่าย' + (a && !a.own_menu ? ' (เมนูจากเว็บของฝ่าย เปลี่ยนไม่ได้)' : '')), ds);
      const ic = E('div', null, 'icp', { role: 'radiogroup', 'aria-label': 'ไอคอน' }), names2 = o.svg.all.includes(n.icon) ? o.svg.all : [n.icon, ...o.svg.all]; for (const k of names2) { const b = B(null, 'fic', 'ici', { role: 'radio', 'data-k': k, 'aria-checked': String(k === n.icon), 'aria-label': 'ไอคอน ' + k }); b.append(o.svg(k)); ic.append(b); }
      const g1 = E('div', null, 'scopes', { role: 'group', 'aria-label': 'ใครใช้เมนูนี้' }); for (const g of GR) { const l = E('label', null, 'pick'), i = E('input', null, null, { type: 'checkbox', 'data-mg': g }); i.checked = see.includes(g); l.append(i, E('span', GN[g])); g1.append(l); }
      const g2 = E('div', null, 'scopes', { role: 'radiogroup', 'aria-label': 'แสดงที่' }); for (const [k, t] of [...(mixed ? [['', 'ตามเดิมของแต่ละกลุ่ม']] : []), ...Object.entries(FROM)]) { const l = E('label', null, 'pick'), i = E('input', null, null, { type: 'radio', name: 'mp', value: k }); i.checked = mixed ? k === '' : k === (lv[0] || 'FEATURED'); l.append(i, E('span', t)); g2.append(l); }
      c.classList.add('mform'); c.append(F('ชื่อเมนู', 'label', n.label, { maxlength: 40 }), dl, F('URL (คัดลอกจากแถบที่อยู่เว็บได้เลย)', 'url', a ? full(a.dept, a.src_route) : '', { type: 'url', inputmode: 'url', maxlength: 520, placeholder: 'https://' }), E('p', 'ไอคอน', 'sub'), ic, E('p', 'ใครใช้เมนูนี้ (เลือกได้หลายกลุ่ม)', 'sub'), g1, E('p', 'แสดงที่', 'sub'), g2);
      if (a?.hold) c.append(E('p', 'หมายเหตุจากฝ่าย: ' + a.hold, 'note')); c.append(E('p', 'บันทึกแล้วมีผลทันที · มีผลกับการเห็นเมนูเท่านั้น เว็บของฝ่ายยังตรวจสิทธิ์เข้าถึงข้อมูลเองเหมือนเดิม' + (a ? ' · ไม่ติ๊กกลุ่มใดเลย = ปิดเมนู' : ''), 'note'), acts(W('บันทึก', 'fsave', 'btn pri'), B('ยกเลิก', 'fno'))); return c;
    }
    async function saveForm() {
      const a = fm.id && L.apps.find((x) => x.id === fm.id), v = (k) => box.querySelector(`[data-m=${k}]`).value.trim(), d = v('dept'), to = box.querySelector('[name=mp]:checked')?.value ?? 'FEATURED', on = GR.filter((g) => box.querySelector(`[data-mg=${g}]`).checked), u = v('url');
      if (!v('label')) return say('กรุณาใส่ชื่อเมนู'); if (!/^https:\/\//.test(u) && !u.startsWith(o.site(d)) && !(a && u === full(a.dept, a.src_route))) return say('URL ต้องขึ้นต้นด้วย https://'); if (!a && !on.length) return say('เลือกผู้ใช้งานอย่างน้อย 1 กลุ่ม');
      if (a && !on.length && seen(a).length && !(await UI.confirm('ไม่ได้ติ๊กกลุ่มใดเลย เมนูนี้จะถูกปิดกับทุกคน', { title: 'ปิดเมนู ' + v('label'), ok: 'ปิดเมนู', cancel: 'กลับไปแก้', tone: 'warn' }))) return; if (dead) return;
      const p = { dept: d, label: v('label'), icon: box.querySelector('.ici[aria-checked=true]')?.dataset.k || 'grid', route: a && d === a.dept && u === full(a.dept, a.src_route) ? a.src_route : short(d, u), vis: Object.fromEntries(GR.map((g) => [g, on.includes(g) ? to || (seen(a).includes(g) ? cur(a, g) : 'FEATURED') : NONE])) };
      await put(a, p, on.length ? 'บันทึกแล้ว มีผลทันที' : 'ปิดเมนูแล้ว');
    }
    async function put(a, p, t) { if (!(await write('menu', { p_id: a ? a.id : null, p_expected: a ? a.revision : null, p, p_reason: null }))) return; fm = null; dept = p.dept; L = null; o.toast(t); await show(); }
    const formDo = {
      adv: () => { adv = !adv; if (!adv && tab !== 'sw' && tab !== 'watch' && tab !== 'log') tab = 'sw'; pn = null; rv = null; fm = null; show(); }, fnew: () => { fm = { id: null }; show(); }, fedit: (b) => { fm = { id: b.closest('[data-id]').dataset.id }; show(); }, fno: () => { fm = null; show(); }, fsave: saveForm,
      fic: (b) => { for (const x of b.parentNode.children) x.setAttribute('aria-checked', String(x === b)); },
      foff: async (b) => { const a = L.apps.find((x) => x.id === b.closest('[data-id]').dataset.id), n = base(a); if (!(await UI.confirm('ทุกกลุ่มจะไม่เห็นเมนูนี้ทันที เปิดใหม่ได้ทุกเมื่อ', { title: 'ปิดเมนู ' + n.label, ok: 'ปิดเมนู', cancel: 'ยกเลิก', tone: 'warn' })) || dead) return; await put(a, { dept: a.dept, label: n.label, icon: n.icon, route: a.src_route, vis: Object.fromEntries(GR.map((g) => [g, NONE])) }, 'ปิดเมนูแล้ว'); },
    };
    async function sw() {
      if (!(await apps())) { rv = null; return null; } L.dept = dept; if (!(await requests())) { rv = null; return null; } sel = new Set([...sel].filter((id) => L.apps.some((a) => a.id === id && canEdit(a))));
      if (rv) { rv.rows = rv.rows.map((r) => ({ ...r, a: L.apps.find((x) => x.id === r.a.id) })).filter((r) => r.a); const m = new Map(); for (const r of rv.rows) m.set(r.a.id, { a: r.a, vis: { ...m.get(r.a.id)?.vis, [r.g]: r.to } }); rv = { ...plan([...m.values()]), same: rv.same }; if (rv.rows.length) return [reviewCard()]; rv = null; }
      if (fm && canForm()) { if (!fm.id || L.apps.some((a) => a.id === fm.id)) return [formCard()]; fm = null; }
      const t = E('div', null, 'tools'), i = E('input', null, 'inp', { type: 'search', 'data-f': 'find', placeholder: 'ค้นหาชื่อเมนู', 'aria-label': 'ค้นหาชื่อเมนู' }), s = E('select', null, 'inp', { 'data-f': 'st', 'aria-label': 'สถานะ' }); i.value = find; if (!/^(on|off|stop|diff|rev|)$/.test(stF)) stF = ''; for (const [k, n] of [['', 'ทุกเมนู'], ['on', 'เปิดอยู่'], ['off', 'ปิดอยู่'], ['stop', 'ติด Hold / ถูกระงับ'], ...(has9() ? [['diff', 'สิทธิ์ต้นทางไม่ตรง'], ['rev', 'ต้องตรวจใหม่']] : [])]) s.append(E('option', n, null, { value: k })); s.value = stF; t.append(i, s);
      if (canForm() && !adv) { s.replaceChildren(...[['', 'ทุกเมนู'], ['on', 'เปิดอยู่'], ['off', 'ปิดอยู่']].map(([k, n]) => E('option', n, null, { value: k }))); if (!/^(on|off|)$/.test(stF)) stF = ''; s.value = stF; setTimeout(paintSw); return [acts(W('+ เพิ่มเมนู', 'fnew', 'btn pri')), E('p', 'เลือกฝ่ายมุมขวาบน แล้วกดแก้ไขหรือสวิตช์ของเมนูที่ต้องการ', 'note'), t, E('p', '', 'note', { 'data-sum': '', role: 'status' }), E('div', null, 'swl', { id: 'swl' })]; }
      setTimeout(paintSw); if (canBulk()) { const hd = E('div', null, 'bkh all'), q = E('label', null, 'pick'); q.append(E('input', null, null, { type: 'checkbox', 'data-f': 'bkm' }), E('span', '', null, { 'data-bkall': '' })); hd.append(q, B('ล้างที่เลือก', 'bkclear', 'btn')); return [bulkCard(), t, E('p', '', 'note', { 'data-sum': '', role: 'status' }), hd, E('div', null, 'swl', { id: 'swl' })]; }
      return [E('p', chief ? 'กดสวิตช์เพื่อเปิดหรือปิดเมนู มีผลทันทีหลังยืนยัน · ★ = แสดงบนหน้าแรก' : mayAsk() ? 'คุณเสนอขอเปิดหรือปิดเมนูของฝ่ายนี้ได้ ผู้อนุมัติหลักเป็นผู้ตัดสิน' : acc.platform ? 'ดูได้ทุกฝ่าย · กรณีฉุกเฉินระงับเมนูได้ การเปิดกลับเป็นหน้าที่ของผู้อนุมัติหลัก' : 'ดูได้อย่างเดียว · ต้องได้รับแต่งตั้งจากผู้อนุมัติหลักก่อนจึงเสนอคำขอได้', 'note'), t, E('p', '', 'note', { 'data-sum': '', role: 'status' }), E('div', null, 'swl', { id: 'swl' })];
    }
    const later = (a) => { const p = a.pub || {}; return p.ends_at && new Date(p.ends_at) <= new Date() ? 'หมดช่วงวันแสดงแล้ว' : p.starts_at && new Date(p.starts_at) > new Date() ? 'เริ่มแสดง ' + when(p.starts_at) : ''; };
    function swRow(a) {
      const n = base(a), see = seen(a), on = see.length > 0, sus = a.state === 'suspended', dead1 = !!locked(a), w = waits(a.id), r = E('div', null, 'swr' + (pn?.id === a.id ? ' up' : '') + (sel.has(a.id) ? ' on' : '') + (canBulk() ? ' b' : ''), { 'data-id': a.id, role: 'group', 'aria-label': n.label }), ic = E('span', null, 'ic d-' + dept), m = E('div', null, 'mn'), side = E('div', null, 'sws'); ic.append(o.svg(n.icon));
      m.append(E('b', n.label)); if (dead1) m.append(E('span', held(a) && !sus ? 'ติด Hold' : ST[status(a)], 'bdg s-' + status(a)));
      m.append(E('small', sus ? 'ระงับอยู่ · ' + (a.suspended_reason || '') : a.src_missing_at ? 'เว็บของฝ่ายไม่มีเมนูนี้แล้ว' : held(a) ? a.hold : canBulk() ? later(a) : on ? 'เห็นโดย ' + names(see) + (later(a) ? ' · ' + later(a) : '') : 'ปิดอยู่')); if (canBulk() && canEdit(a)) for (const g of GR) m.append(E('small', GN[g] + ' · ' + POS[cur(a, g)], cur(a, g) === NONE ? 'pos no' : 'pos'));
      if (a.state === 'published' && !a.src_missing_at && a.pub.route !== a.src_route) m.append(E('small', 'เว็บของฝ่ายเปลี่ยนเส้นทาง เมนูถูกซ่อนไว้ ตรวจแล้วเปิดใหม่', 'wait'));
      const rv = review(a), bd = beyond(a); if (rv.length) m.append(E('small', 'สิทธิ์หรือสถานะจากฝ่ายเปลี่ยน · ซ่อนจาก ' + rn(wait(a)) + ' ไว้ก่อน' + (chief ? ' ตรวจแล้วกด "ยืนยันกลุ่ม" หรือ "กลุ่ม"' : ' รอผู้อนุมัติหลักตรวจ'), 'wait')); if (bd.length) m.append(E('small', 'เปิดตามคำยืนยันของผู้อนุมัติ: ' + names(bd) + ' · ต้นทางไม่ได้ระบุสิทธิ์นี้', 'own'));
      if (dept === 'life' && window.HUB_PART && window.HUB_PART(dept, n.route ?? a.src_route) === null) m.append(E('small', 'ใช้ได้เฉพาะฝั่งครู · หน้านักเรียนไม่มีบริการนี้ ถึงเปิดให้นักเรียนก็จะไม่แสดง'));
      if (w) m.append(E('small', 'มีคำขอ' + (w.want === 'on' ? 'เปิด' : 'ปิด') + 'รอพิจารณา', 'wait'));
      if (canForm() && !adv && !sus && !a.src_missing_at) {
        for (const x of [...m.querySelectorAll('.bdg,small')]) x.remove(); m.append(E('small', on ? names(see) + ' · ' + [...new Set(see.map((g) => FROM[cur(a, g)]))].join(' / ') + (later(a) ? ' · ' + later(a) : '') : 'ปิดอยู่')); if (rv.length) m.append(E('small', 'ฝ่ายเปลี่ยนสิทธิ์ ซ่อนจาก ' + rn(wait(a)) + ' ไว้ก่อน · กดแก้ไขแล้วบันทึกเพื่อเปิดใหม่', 'wait'));
        side.append(W('แก้ไข', 'fedit', 'btn', { 'aria-label': 'แก้ไข ' + n.label }), W(null, on ? 'foff' : 'fedit', 'swi', { role: 'switch', 'aria-checked': String(on), 'aria-label': (on ? 'เปิดอยู่ ' : 'ปิดอยู่ ') + n.label })); r.append(ic, m, side); return r; }
      if (chief) {
        if (sus) { if (a.prev_state === 'published') side.append(W('ปิดเมนู', 'pn', 'btn', { 'data-k': 'off' })); side.append(W('ยกเลิกระงับ', 'pn', 'btn', { 'data-k': 'unsusp' })); } else {
          if (has9() && !a.src_missing_at && (dead1 || rv.length)) side.append(W('ยืนยันกลุ่ม', 'pn', 'btn', { 'data-k': 'own', 'aria-label': 'ยืนยันกลุ่มผู้มองเห็น ' + n.label }));
          if (rv.length && a.state !== 'published') side.append(W('ปิดไว้', 'pn', 'btn', { 'data-k': 'off', 'aria-label': 'รับทราบและปิดไว้ ' + n.label }));
          if (canBulk()) { if (canEdit(a)) side.append(W('แก้ไข', 'pn', 'btn', { 'data-k': 'edit', 'aria-label': 'แก้ไข ' + n.label })); } else if (on) side.append(W('กลุ่ม', 'pn', 'btn', { 'data-k': 'on', 'aria-label': 'เปลี่ยนกลุ่มที่เห็น ' + n.label })); const st = star(a);
          if (on) side.append(W(st ? '★' : '☆', 'star', 'ib st', { 'aria-pressed': String(st), 'aria-label': (st ? 'เอาออกจากหน้าแรก ' : 'ขึ้นหน้าแรก ') + n.label, 'data-w': canWrite ? 'on' : 'off' })); side.append(W(null, 'pn', 'swi', { role: 'switch', 'aria-checked': String(on), 'aria-label': (on ? 'เปิดอยู่ ' : 'ปิดอยู่ ') + n.label, 'data-k': on ? 'off' : 'on', 'data-w': canWrite && !dead1 ? 'on' : 'off' })); }
      } else {
        side.append(E('span', on ? 'เปิด' : 'ปิด', 'bdg' + (on ? ' s-published' : '')));
        if (mayAsk() && !dead1 && !w) { if (on) side.append(W('ขอเปลี่ยนกลุ่ม', 'pn', 'btn', { 'data-k': 'on' })); side.append(W(on ? 'ขอปิด' : 'ขอเปิด', 'pn', 'btn', { 'data-k': on ? 'off' : 'on' })); }
        if (acc.platform && !sus && !a.src_missing_at) side.append(W('ระงับ', 'pn', 'btn dng', { 'data-k': 'susp' }));
      }
      if (canBulk()) { const q = E('label', null, 'pick ck'), i = E('input', null, null, { type: 'checkbox', 'data-f': 'bks', 'aria-label': 'เลือก ' + n.label, disabled: !canEdit(a) }); i.checked = sel.has(a.id); q.append(i); r.append(q); }
      r.append(ic, m, side); if (pn?.id === a.id) r.append(panel(a, pn.k)); return r;
    }
    const PRESET = { place: ['ปรับตำแหน่งแสดงเมนู', 'ฝ่ายแจ้งขอปรับการแสดงเมนู', 'เปิดใช้งานเมนู'], own: ['ฝ่ายแจ้งให้แสดงกับกลุ่มนี้', 'ตรวจกับฝ่ายแล้ว ให้แสดงกับกลุ่มนี้'], on: ['เปิดใช้งานเมนู', 'ฝ่ายแจ้งขอเปิดใช้งาน'], group: ['ปรับกลุ่มผู้เห็นให้ตรงกับการใช้งาน', 'ฝ่ายแจ้งขอปรับกลุ่ม'], off: ['ปิดเมนูที่ยังไม่พร้อมใช้', 'ฝ่ายแจ้งขอปิด', 'เลิกใช้งานเมนูนี้'] };
    // the reason is always stored; the approver may take a ready one instead of typing
    function reasonIn(k) {
      const w = E('div', null, 'rs'), l = E('label', null, 'fld'), i = E('input', null, 'inp', { 'data-pr': '', maxlength: 200, placeholder: 'อย่างน้อย 5 ตัวอักษร' }), list = chief && PRESET[k]; l.append(E('span', 'เหตุผล (บันทึกในประวัติ)'));
      if (!list) { l.append(i); w.append(l); return w; } const s = E('select', null, 'inp', { 'data-f': 'preset' }); for (const x of list) s.append(E('option', x, null, { value: x })); s.append(E('option', 'พิมพ์เอง', null, { value: '' })); l.append(s); const q = E('label', null, 'fld', { 'data-other': '', hidden: true }); q.append(E('span', 'พิมพ์เหตุผล'), i); w.append(l, q); return w;
    }
    const reasonOf = () => { const s = box.querySelector('.pn [data-f=preset]'), v = (s && s.value) || box.querySelector('.pn [data-pr]').value.trim(); if ([...v].length >= 5) return v; say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); return null; };
    function panel(a, k) {
      const p = E('div', null, 'pn'), see = seen(a), n = base(a);
      if (k === 'edit') {
        const f = E('div', null, 'two'); p.append(E('b', 'แต่ละกลุ่มเห็นเมนูนี้ที่ไหน'), f); for (const g of GR) { const l = E('label', null, 'fld'), c = cur(a, g); l.append(E('span', GN[g] + (review(a).includes(g) ? ' · ซ่อนไว้ รอตรวจ' : !open(a, g) ? ' · ยังไม่ได้ยืนยัน' : '')), posSel(pn.pre?.includes(g) && c === NONE ? 'ALL_APPS' : c, { 'data-g': g })); f.append(l); }
        p.append(E('p', 'กลุ่มที่ไม่ได้เปลี่ยนจะคงค่าเดิม', 'note'), acts(W('ตรวจสอบก่อนบันทึก', 'pnok', 'btn pri'), Object.keys(a.own || {}).length ? W('จัดการคำยืนยัน', 'pn', 'btn', { 'data-k': 'own' }) : null, B('ยกเลิก', 'pnno'))); return p;
      }
      if (k === 'own') {
        const f = E('div', null, 'scopes own', { role: 'group', 'aria-label': 'กลุ่มที่ยืนยันให้เห็น' }); p.append(E('b', 'ยืนยันกลุ่มผู้มองเห็น'), E('p', 'ยืนยันแล้วเมนูยังไม่เปิด ต้องกดเปิดในขั้นต่อไป · มีผลกับการเห็นไอคอนเท่านั้น ไม่เพิ่มสิทธิ์เข้าถึงข้อมูลในเว็บของฝ่าย', 'note'), f);
        for (const g of GR) {
          const c = conf(a, g), s = srcIn(a, g), full = !c && !a.hold && real(g).every((x) => letIn(a, x, base(a).roles)), l = E('label', null, 'pick'), i = E('input', null, null, { type: 'checkbox', 'data-g': g, disabled: full }); i.checked = c || full;
          l.append(i, E('span', GN[g]), E('small', c ? 'ยืนยันแล้ว ' + when(a.own[g].at) : a.own?.[g] ? 'ฝ่ายลดสิทธิ์หลังยืนยัน ต้องยืนยันใหม่' : full ? 'ต้นทางอนุญาตอยู่แล้ว' : a.hold ? 'ติด Hold ต้องยืนยันเอง' : s.length === real(g).length ? 'ต้นทางอนุญาต แต่การตั้งค่าเดิมจำกัดบทบาทไว้' : s.length ? 'ต้นทางอนุญาตเฉพาะ ' + rn(s) : 'ต้นทางไม่ได้อนุญาตกลุ่มนี้', c || full ? '' : 'warnt')); f.append(l); }
        p.append(E('p', 'คนในกลุ่มที่ต้นทางไม่ได้อนุญาตจะเห็นไอคอน แต่อาจกดแล้วเข้าไม่ได้ · เจ้าหน้าที่ = ' + rn(real('staff')), 'note'));
      } else if (k === 'on') {
        const pre = pn.pre || (see.length ? see : GR.filter((g) => open(a, g) && n.vis[g] !== 'DEPARTMENT_ONLY')), f = E('div', null, 'scopes', { role: 'group', 'aria-label': 'ใครจะเห็นเมนูนี้' }); p.append(E('b', chief ? 'ใครจะเห็นเมนูนี้' : 'ขอให้ใครเห็นเมนูนี้'), f);
        for (const g of GR) { const yes = open(a, g), l = E('label', null, 'pick'), i = E('input', null, null, { type: 'checkbox', 'data-g': g, disabled: !yes }); i.checked = yes && pre.includes(g); l.append(i, E('span', GN[g] + (yes ? '' : has9() && chief ? ' (ยังไม่ได้ยืนยัน)' : ' (เว็บฝ่ายไม่อนุญาต)'))); if (yes && has9()) { const w1 = (aud[g] || []).filter((x) => letIn(a, x, n.roles)), r1 = real(g); if (r1.some((x) => !w1.includes(x))) l.append(E('small', 'เฉพาะ ' + rn(w1))); } f.append(l); }
        if (chief && has9() && GR.some((g) => real(g).some((x) => !letIn(a, x, n.roles)))) p.append(acts(W('ยืนยันกลุ่มเพิ่ม', 'pn', 'btn', { 'data-k': 'own' })));
        if (chief) { const l = E('label', null, 'pick'), i = E('input', null, null, { type: 'checkbox', 'data-home': '' }); i.checked = pn.pre ? false : see.length ? star(a) : pre.length > 0 && pre.every((g) => /^(FEATURED|HOME_ONLY)$/.test(n.vis[g])); l.append(i, E('span', '★ แสดงบนหน้าแรกด้วย')); p.append(l); if (a.draft) p.append(E('p', 'เมนูนี้มีร่างที่ยังไม่เผยแพร่ ชื่อ ไอคอน ลำดับ และวันแสดงจะใช้ตามร่างนั้น' + (a.pub && !sameR(a.pub.roles, a.draft.roles) ? ' · บทบาทที่เห็นจะเปลี่ยนจาก ' + (a.pub.roles ? rn(a.pub.roles) : 'ตามเว็บฝ่าย') + ' เป็น ' + (a.draft.roles ? rn(a.draft.roles) : 'ตามเว็บฝ่าย') : ''), 'note')); }
      } else p.append(E('b', { off: chief ? 'ปิดเมนูนี้' : 'ขอปิดเมนูนี้', susp: 'ระงับเมนูนี้ทันที', unsusp: 'ยกเลิกการระงับ' }[k]), E('p', { off: a.state === 'suspended' ? 'เมนูจะยังปิดอยู่แม้ยกเลิกการระงับแล้ว การตั้งค่ายังเก็บไว้ เปิดกลับได้' : !see.length ? 'รับทราบแล้วปิดไว้ตามเดิม การแจ้งเตือนจะหายไป' : names(see) + ' จะไม่เห็นเมนูนี้' + (chief ? 'ทันที' : 'เมื่อได้รับอนุมัติ') + ' การตั้งค่ายังเก็บไว้ เปิดกลับได้', susp: 'ใช้เมื่อเมนูมีปัญหาเร่งด่วน ทุกคนจะไม่เห็นเมนูนี้ · เปิดกลับได้โดยผู้อนุมัติหลักเท่านั้น', unsusp: a.prev_state === 'published' ? 'เมนูจะกลับมาแสดงแบบเดิมทันที' : 'เมนูยังปิดอยู่ ต้องกดเปิดเอง' }[k], 'note'));
      p.append(reasonIn(k === 'on' && see.length ? 'group' : k), acts(W({ own: 'ยืนยันกลุ่ม (ยังไม่เปิด)', on: chief ? (see.length ? 'บันทึกกลุ่ม' : 'เปิดเมนู') : 'ส่งคำขอ', off: chief ? 'ปิดเมนู' : 'ส่งคำขอ', susp: 'ระงับทันที', unsusp: 'ยกเลิกระงับ' }[k], 'pnok', 'btn ' + (k === 'susp' ? 'dng' : 'pri')), B('ยกเลิก', 'pnno'))); return p;
    }
    function paintSw() {
      const l = box.querySelector('#swl'); if (!l || dead || !L) return; const isOn = (a) => seen(a).length > 0;
      const all = shownSw(); l.replaceChildren(...(all.length ? all.map(swRow) : [E('p', 'ไม่พบเมนู', 'empty')]));
      box.querySelector('[data-sum]').textContent = 'เปิดอยู่ ' + L.apps.filter(isOn).length + ' จาก ' + L.apps.length + ' เมนู' + (canForm() && !adv ? '' : ' · ติด Hold ' + L.apps.filter(held).length) + (L.apps.some((a) => review(a).length) ? ' · ต้องตรวจใหม่ ' + L.apps.filter((a) => review(a).length).length : ''); countBk(); lock();
    }
    const put1 = (a) => { const i = L.apps.findIndex((x) => x.id === a?.id); if (i >= 0) L.apps[i] = a; }, focusRow = (id, s) => box.querySelector(`[data-id="${id}"] ${s}`)?.focus({ preventScroll: true });
    // refused or unanswered: show what the database has now, keep the message
    async function again() { const m = err.textContent; pn = null; if (tab === 'sw') { if (await apps()) { L.dept = dept; await requests(); } paintSw(); } else await show(); say(m); }
    async function req() {
      const j = await requests(); if (!j) return null; const wait = j.items.filter((r) => r.status === 'pending'), old = j.items.filter((r) => r.status !== 'pending'), out = [], what = (r) => (r.want === 'on' ? 'ขอเปิดให้ ' + names(GR.filter((g) => r.groups.includes(g))) : 'ขอปิด'), D1 = { approved: 'อนุมัติแล้ว', rejected: 'ไม่อนุมัติ', withdrawn: 'ถอนคำขอ' };
      const c = card(chief ? 'รอคุณพิจารณา' : 'รอผู้อนุมัติหลักพิจารณา', wait.length + ' คำขอ');
      for (const r of wait) {
        const k = E('div', null, 'rq', { 'data-r': r.id }), ic = E('span', null, 'ic d-' + r.dept), m = E('div', null, 'mn'), warn = []; ic.append(o.svg(r.icon)); m.append(E('b', r.label), E('span', DN[r.dept], 'bdg'), E('small', what(r), 'want'), E('small', 'ตอนนี้: ' + (r.now.length ? 'เห็นโดย ' + names(GR.filter((g) => r.now.includes(g))) : 'ปิดอยู่')), E('small', 'เหตุผล: ' + r.reason), E('small', r.by_name + ' · ' + when(r.at)));
        if (r.changed) warn.push('เมนูนี้เปลี่ยนหลังส่งคำขอ ตรวจสถานะปัจจุบันก่อนตัดสิน'); if (!r.live) warn.push('ผู้เสนอพ้นจากการแต่งตั้งแล้ว'); if (r.hold) warn.push('เมนูติด Hold แล้ว อนุมัติเปิดไม่ได้'); else if (r.state === 'suspended') warn.push('เมนูถูกระงับอยู่' + (r.want === 'on' ? ' ต้องยกเลิกการระงับก่อนจึงอนุมัติได้' : '')); const cut = (r.groups || []).filter((g) => !r.open.includes(g)); if (cut.length) warn.push('เว็บฝ่ายไม่อนุญาตกลุ่ม ' + names(cut) + ' แล้ว อนุมัติไม่ได้'); if (r.roles) warn.push('บทบาทที่เห็นจะเปลี่ยนตามร่าง: ' + (r.roles.from ? rn(r.roles.from) : 'ตามเว็บฝ่าย') + ' → ' + (r.roles.to ? rn(r.roles.to) : 'ตามเว็บฝ่าย')); if (r.draft && r.want === 'on') warn.push('ชื่อ ลำดับ และวันแสดงจะใช้ตามร่างล่าสุดของเมนู'); for (const x of warn) m.append(E('small', x, 'wait')); k.append(ic, m);
        if (pn?.r === r.id) { const p = E('div', null, 'pn'), i = E('input', null, 'inp', { 'data-pr': '', maxlength: 200 }), l = E('label', null, 'fld'); l.append(E('span', pn.ok ? 'หมายเหตุ (ไม่บังคับ)' : 'เหตุผลที่ไม่อนุมัติ (บังคับ)'), i); p.append(E('b', pn.ok ? 'อนุมัติ · ' + (r.want === 'on' ? 'เปิดให้ ' + names(GR.filter((g) => r.groups.includes(g))) + ' ทันที' : 'ปิดเมนูทันที') : 'ไม่อนุมัติคำขอนี้'), l, acts(W(pn.ok ? 'ยืนยันอนุมัติ' : 'ยืนยันไม่อนุมัติ', 'rqok', 'btn ' + (pn.ok ? 'pri' : 'dng')), B('ยกเลิก', 'rqno'))); k.append(p); }
        else if (chief) k.append(acts(W('อนุมัติ', 'rq', 'btn pri', { 'data-k': '1', 'data-w': canWrite && !(r.want === 'on' && (r.hold || cut.length || r.gone || r.state === 'suspended')) ? 'on' : 'off' }), W('ไม่อนุมัติ', 'rq', 'btn', { 'data-k': '0' }))); else if (r.mine) k.append(acts(W('ถอนคำขอ', 'rqout', 'btn', { 'data-w': canWrite && r.live ? 'on' : 'off' })));
        c.append(k);
      }
      if (!wait.length) c.append(E('p', 'ไม่มีคำขอที่รอพิจารณา', 'empty')); out.push(c);
      if (j.review?.length) { const v = card('สิทธิ์จากฝ่ายเปลี่ยน ต้องตรวจใหม่', j.review.length + ' เมนู', E('p', 'ระบบซ่อนเมนูจากกลุ่มที่ได้รับผลกระทบไว้ก่อน กลุ่มอื่นยังเห็นตามเดิม', 'note')); for (const x of j.review) { const k = E('div', null, 'rq'), ic = E('span', null, 'ic d-' + x.dept), m = E('div', null, 'mn'); ic.append(o.svg(x.icon)); m.append(E('b', x.label), E('span', DN[x.dept], 'bdg'), E('small', 'กลุ่ม ' + names(GR.filter((g) => x.groups.includes(g))) + ' · ซ่อนจาก ' + rn(x.roles), 'wait')); k.append(ic, m, acts(B('ไปตรวจ', 'gorev', 'btn pri', { 'data-d': x.dept }))); v.append(k); } out.unshift(v); }
      if (old.length) { const h = card('พิจารณาแล้ว', 'ล่าสุด ' + old.length + ' รายการ'); for (const r of old) { const x = E('div', null, 'logr'), d = E('div'); d.append(E('b', D1[r.status] + ' · ' + r.label), E('small', DN[r.dept] + ' · ' + what(r) + ' · โดย ' + r.by_name), E('small', (r.decided_name || '-') + ' · ' + when(r.decided_at) + (r.decided_reason ? ' · ' + r.decided_reason : ''))); x.append(d); h.append(x); } out.push(h); }
      return out;
    }
    const swDo = {
      pn: (b) => { const id = b.closest('[data-id]').dataset.id, k = b.dataset.k; pn = pn?.id === id && pn.k === k ? null : { id, k }; say(''); paintSw(); if (pn) focusRow(id, '.pn input:not([disabled]),.pn select'); else focusRow(id, `[data-adm=pn][data-k=${k}]`); },
      pnno: () => { const { id, k } = pn; pn = null; say(''); paintSw(); focusRow(id, `[data-adm=pn][data-k=${k}]`); },
      pnok: async () => {
        if (pn.k === 'edit') { const b = L.apps.find((x) => x.id === pn.id), vis = {}; for (const i of box.querySelectorAll('.pn select[data-g]')) if (i.value !== cur(b, i.dataset.g) || (i.value !== NONE && review(b).includes(i.dataset.g))) vis[i.dataset.g] = i.value; return look([{ a: b, vis }]); }
        const a = L.apps.find((x) => x.id === pn.id), k = pn.k, y = reasonOf(); if (!y) return; const gr = k === 'on' ? [...box.querySelectorAll('.pn [data-g]:checked')].map((i) => i.dataset.g) : null; if (gr && !gr.length) return say('เลือกอย่างน้อย 1 กลุ่มที่จะเห็นเมนูนี้'); let j;
        if (k === 'susp' || k === 'unsusp') { j = await write('suspend', { p_id: a.id, p_on: k === 'susp', p_reason: y, p_expected: a.revision }); if (j) { pn = null; await again(); o.toast(k === 'susp' ? 'ระงับแล้ว ผู้ใช้จะไม่เห็นเมนูนี้' : 'ยกเลิกการระงับแล้ว'); return; } return again(); }
        if (k === 'own') {   // the whole list of confirmed groups; opening stays a second press, with these groups ticked
          const gs = [...box.querySelectorAll('.pn [data-g]:checked:not([disabled])')].map((i) => i.dataset.g), before = seen(a); j = await write('own', { p_id: a.id, p_groups: gs, p_reason: y, p_expected: a.revision }); if (!j) return again();
          put1(j.app); const b = L.apps.find((x) => x.id === a.id); pn = gs.length ? { id: a.id, k: 'edit', pre: gs.filter((g) => open(b, g) && !before.includes(g)) } : null; paintSw(); await requests(); focusRow(a.id, pn ? '.pn [data-adm=pnok]' : '[data-adm=pn]'); o.toast(j.result === 'same' ? 'ไม่มีอะไรเปลี่ยน' : gs.length ? 'ยืนยันแล้ว เมนูยังไม่เปิดให้กลุ่มใหม่ เลือกตำแหน่งแล้วกดตรวจสอบก่อนบันทึก' : 'ถอนคำยืนยันแล้ว'); return; }
        if (chief) { j = await write('switch', { p_id: a.id, p_on: k === 'on', p_groups: gr, p_home: k === 'on' ? box.querySelector('.pn [data-home]').checked : null, p_reason: y, p_expected: a.revision }); if (!j) return again(); const rv = review(a).length; pn = null; put1(j.app); paintSw(); focusRow(a.id, '.swi'); if (rv) requests(); o.toast(k === 'on' ? 'เปิดแล้ว ผู้ใช้จะเห็นภายในประมาณ 4 นาที' : 'ปิดแล้ว ผู้ใช้จะไม่เห็นภายในประมาณ 4 นาที'); return; }
        j = await write('request', { p_id: a.id, p_on: k === 'on', p_groups: gr, p_reason: y, p_expected: a.revision }); if (!j) return again(); await again(); o.toast('ส่งคำขอแล้ว รอผู้อนุมัติหลักพิจารณา');
      },
      star: async (b) => { const a = L.apps.find((x) => x.id === b.closest('[data-id]').dataset.id), up = !star(a); if (a.draft || review(a).length) { pn = { id: a.id, k: 'on' }; paintSw(); box.querySelector('.pn [data-home]').checked = up; focusRow(a.id, '.pn [data-home]'); return; } const j = await write('switch', { p_id: a.id, p_on: true, p_groups: seen(a), p_home: up, p_reason: up ? 'ย้ายขึ้นหน้าแรก' : 'ย้ายออกจากหน้าแรก', p_expected: a.revision }); if (!j) return again(); put1(j.app); paintSw(); focusRow(a.id, '.st'); o.toast(up ? 'ขึ้นหน้าแรกแล้ว' : 'ย้ายไปแอปทั้งหมดแล้ว'); },
      bkall: () => { const all = bk.g.size === GR.length; bk.g = new Set(all ? [] : GR); for (const i of box.querySelectorAll('[data-f=bkg]')) i.checked = !all; countBk(); }, bkclear: () => { sel.clear(); paintSw(); box.querySelector('[data-f=bkm]').focus(); },
      bkgo: () => { if (!sel.size) return say('ติ๊กเมนูด้านล่างก่อนอย่างน้อย 1 เมนู'); if (!bk.g.size) return say('เลือกกลุ่มผู้ใช้อย่างน้อย 1 กลุ่ม'); look(L.apps.filter((a) => sel.has(a.id)).sort(byOrder).map((a) => ({ a, vis: Object.fromEntries([...bk.g].map((g) => [g, bk.to])) }))); },
      rvno: async () => { rv = null; say(''); await show(); box.querySelector('[data-adm=bkgo]')?.focus({ preventScroll: true }); },
      rvok: async () => {
        const y = reasonOf(); if (!y) return; const yes = box.querySelector('[data-cf]')?.checked, m = new Map(); for (const r of rv.rows) { if (r.need && !yes) continue; const i = m.get(r.a.id) || { id: r.a.id, expected: Number(r.a.revision), vis: {} }; i.vis[r.g] = r.to; if (r.need) i.confirm = [...(i.confirm || []), r.g]; m.set(r.a.id, i); }
        if (!m.size) return say('ทุกรายการต้องยืนยันกลุ่มก่อน ติ๊กยืนยัน หรือกลับไปแก้'); const skip = rv.rows.filter((r) => r.need && !yes).length, nm = new Map(L.apps.map((a) => [a.id, base(a).label])), j = await write('place', { p_items: [...m.values()], p_reason: y }); rv = null; if (!j) return again();
        const bad = j.results.filter((r) => !r.ok), good = j.results.length - bad.length; for (const r of j.results) if (r.ok) sel.delete(r.id); await show(); if (good) o.toast('บันทึกแล้ว ' + good + ' เมนู' + (skip ? ' · ข้าม ' + skip + ' รายการที่ยังไม่ยืนยัน' : '') + ' · ผู้ใช้เห็นภายในประมาณ 4 นาที'); if (bad.length) say('ไม่ได้บันทึก ' + bad.length + ' เมนู: ' + bad.map((r) => (nm.get(r.id) || r.id) + ' (' + r.message + ')').join(' · '));
      },
      gorev: (b) => { if (b.dataset.d !== dept) pick(b.dataset.d); tab = 'sw'; stF = 'rev'; show(); },
      rq: (b) => { pn = { r: b.closest('[data-r]').dataset.r, ok: b.dataset.k === '1' }; show().then(() => box.querySelector('.pn [data-pr]')?.focus()); }, rqno: () => { pn = null; show(); },
      rqok: async () => { const r = R.items.find((x) => x.id === pn.r), ok = pn.ok, y = box.querySelector('.pn [data-pr]').value.trim(); if (!ok && [...y].length < 5) return say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); const j = await write('decide', { p_id: r.id, p_ok: ok, p_reason: y || null, p_expected: r.revision }); if (!j) return again(); pn = null; L = null; await show(); o.toast(ok ? 'อนุมัติแล้ว มีผลทันที' : 'บันทึกว่าไม่อนุมัติแล้ว'); },
      rqout: async (b) => { if (!(await UI.confirm('ถอนคำขอนี้หรือไม่?', { ok: 'ถอนคำขอ', cancel: 'ไม่ถอน' })) || dead) return; const j = await write('withdraw', { p_id: b.closest('[data-r]').dataset.r }); if (!j) return again(); await show(); o.toast('ถอนคำขอแล้ว'); },
      logback: async (b) => { const a = L.apps.find((x) => x.id === b.dataset.a), y = await ask('ย้อน ' + base(a).label, 'เมนูจะกลับไปเหมือนรายการนั้นทันที', 'ย้อนกลับ'); if (!y || dead) return; const j = await write('back', { p_log_id: Number(b.dataset.k), p_reason: y, p_expected: a.revision }), m = err.textContent; L = null; await show(); if (j) o.toast('ย้อนกลับแล้ว'); else say(m); },
    };

    /* ---- B2 · who is responsible: mode, people, start and end. The database refuses giving a right to oneself ---- */
    let form = null;
    const canGive = () => canWrite && (single ? chief : acc.platform);
    async function who() {
      const j = await read('people', { p_dept: dept }); if (!j) return null; extra = { j }; const w = canGive() ? 'on' : 'off', out = [];
      if (single) out.push(E('p', 'คนที่แต่งตั้งไว้เสนอขอเปิด–ปิดเมนูของฝ่าย' + DN[dept] + 'ได้ แต่เปลี่ยนเมนูเองไม่ได้ · ผู้อนุมัติหลักเป็นผู้ตัดสินทุกคำขอ', 'note'));
      const m = card('ใครบริหารเมนูของฝ่าย' + DN[dept], MODE[j.mode][0]); for (const k in MODE) { const l = E('label', null, 'logr'), i = E('input', null, null, { type: 'radio', name: 'mode', value: k }), t = E('div'); i.checked = k === j.mode; i.disabled = !canGive(); t.append(E('b', MODE[k][0]), E('small', MODE[k][1])); l.append(i, t); m.append(l); }
      if (canGive()) m.append(fld('เหตุผลที่เปลี่ยน (บังคับ)', 'why-mode'), acts(W('ใช้โหมดนี้', 'setmode', 'btn pri', { 'data-w': w }))); if (!single) out.push(m);
      const live = j.people.filter((p) => p.state !== 'ended'), old = j.people.filter((p) => p.state === 'ended'), c = card(single ? 'ผู้เสนอคำขอ' : 'การมอบหมายที่ใช้อยู่', live.length + ' คน');
      for (const p of live) { const r = E('div', null, 'logr'), t = E('div'); t.append(E('b', p.name + (p.me ? ' (คุณ)' : '')), E('span', p.state === 'coming' ? 'ยังไม่ถึงวันเริ่ม' : single ? (p.side === 'central' ? 'ไม่มีผลตอนนี้' : 'เสนอได้') : SIDE[p.side], 'bdg' + (p.state === 'live' && !(single && p.side === 'central') ? ' s-published' : '')), single ? '' : E('small', p.scopes.map((x) => WORK[x]).join(' · ')), E('small', dayOf(p.starts_at) + ' – ' + (p.ends_at ? dayOf(p.ends_at) : 'ไม่กำหนด')), E('small', 'มอบหมายโดย ' + p.by_name + ' · ' + p.reason)); if (p.closed) t.append(E('small', 'บัญชีนี้ยังเข้าหน้าจัดการไม่ครบทุกส่วน ให้เจ้าของระบบเปิดก่อน')); r.append(t); if (canGive()) r.append(W('เพิกถอน', 'endone', 'lk', { 'data-k': p.id, 'data-w': w })); c.append(r); }
      if (!live.length) c.append(E('p', single ? 'ยังไม่ได้แต่งตั้งใคร' : 'ยังไม่มีการมอบหมาย', 'empty')); if (!single && (j.rule || j.direct.length)) c.append(E('p', 'ผู้ดูแลของฝ่ายเอง: ' + [j.rule ? 'ตามกฎของเว็บฝ่าย' : null, ...j.direct].filter(Boolean).join(', '), 'note')); out.push(c);
      if (canGive()) { form = { side: single || j.mode === 'DEPARTMENT' ? 'department' : 'central', user: null, name: '' }; const f = card(single ? 'แต่งตั้งผู้เสนอคำขอ' : 'มอบหมายเพิ่ม'); f.dataset.new = ''; out.push(f); fill(f); }
      if (old.length) { const h = card('การมอบหมายที่สิ้นสุดแล้ว', old.length + ' รายการ'); for (const p of old) { const r = E('div', null, 'logr'), t = E('div'); t.append(E('b', p.name), E('small', SIDE[p.side] + ' · ' + dayOf(p.starts_at) + ' – ' + (p.ends_at ? dayOf(p.ends_at) : 'ไม่กำหนด')), E('small', p.ended)); r.append(t); h.append(r); } out.push(h); }
      return out;
    }
    const fld = (t, k, x = {}, tag = 'input') => { const l = E('label', null, 'fld'); l.append(E('span', t), E(tag, null, 'inp', { 'data-n': k, maxlength: 300, ...x })); return l; }, nv = (k) => box.querySelector(`[data-n="${k}"]`)?.value.trim() || '';
    function fill(f) {
      const cen = form.side === 'central', no = cen && extra.j.mode === 'DEPARTMENT', side = E('div', null, 'fl', { role: 'group', 'aria-label': 'ประเภท' }); for (const k in SIDE) side.append(B(k === 'central' ? 'ผู้ดูแลกลาง ทำแทนฝ่าย' : 'บุคลากร เป็นผู้ดูแลของฝ่าย', 'side', 'd-all', { 'data-k': k, 'aria-pressed': String(form.side === k) }));
      const kids = single ? [] : [side]; if (no) kids.push(E('p', 'ฝ่ายนี้บริหารเองอยู่ เปลี่ยนโหมดเป็น "' + MODE.CENTRAL[0] + '" หรือ "' + MODE.SHARED[0] + '" ก่อนจึงมอบหมายส่วนกลางได้', 'note'));
      else {
        const s = E('div', null, 'tools'), q = E('input', null, 'inp', { 'data-n': 'q', type: 'search', maxlength: 60, placeholder: cen ? 'ชื่อผู้ดูแลกลาง (เว้นว่าง = แสดงทุกคน)' : 'พิมพ์ชื่ออย่างน้อย 2 ตัวอักษร', 'aria-label': 'ค้นหาบุคลากร' }); s.append(q, B('ค้นหา', 'seek'));
        const work = E('div', null, 'scopes', { role: 'group', 'aria-label': 'ขอบเขตงาน' }); for (const k in WORK) { const l = E('label', null, 'pick'), i = E('input', null, null, { type: 'checkbox', 'data-scope': k }); i.checked = k === 'menu'; l.append(i, WORK[k]); work.append(l); }
        const today = toLocal(Date.now()).slice(0, 10), dates = E('div', null, 'two'); dates.append(fld('วันเริ่ม', 'from', { type: 'date', min: today, value: today }), fld(cen ? 'วันสิ้นสุด (บังคับ ไม่เกิน 1 ปี)' : 'วันสิ้นสุด (ไม่บังคับ)', 'to', { type: 'date', min: today }));
        kids.push(s, E('div', null, 'found', { 'data-found': '' }), E('p', 'ยังไม่ได้เลือกคน', 'note', { 'data-who': '' }), single ? '' : work, dates, fld('เหตุผลหรืออ้างอิงคำสั่ง (บังคับ)', 'why-give'), acts(W(single ? 'แต่งตั้ง' : 'มอบหมาย', 'give', 'btn pri', { 'data-w': 'on' })), E('p', single ? 'เสนอได้เฉพาะเมนูของฝ่ายนี้ และหมดเองเมื่อถึงวันสิ้นสุด · คนที่แต่งตั้งต้องได้รับเปิดหน้าจัดการจากเจ้าของระบบก่อนจึงเข้าใช้ได้' : 'มอบหมายให้ตัวเองไม่ได้ · มีผลเฉพาะงานที่ติ๊กของฝ่ายนี้ และหมดเองเมื่อถึงวันสิ้นสุด', 'note'));
      }
      f.querySelectorAll(':scope>:not(h2)').forEach((x) => x.remove()); f.append(...kids);
    }
    const whoDo = {
      side: (b) => { form = { side: b.dataset.k, user: null, name: '' }; fill(box.querySelector('[data-new]')); lock(); },
      seek: async () => { const t = nv('q'); if (form.side !== 'central' && [...t].length < 2) return say('พิมพ์ชื่ออย่างน้อย 2 ตัวอักษร'); say(''); const l = await read('staff', { p_text: t, p_central: form.side === 'central' }); if (!l) return; const f = box.querySelector('[data-found]'); f.replaceChildren(...l.map((p) => { const b = B(null, 'choose', 'site', { 'data-k': p.id, 'data-name': p.name }); b.append(E('span', p.name + ' · ' + (RN[p.role] || p.role) + (p.mail ? ' · ' + p.mail : ''), 'lb')); return b; })); if (!l.length) f.append(E('p', form.side === 'central' ? 'ไม่พบผู้ดูแลกลางคนอื่น' : 'ไม่พบบุคลากรชื่อนี้', 'empty')); },
      choose: (b) => { form.user = b.dataset.k; form.name = b.dataset.name; box.querySelector('[data-found]').replaceChildren(); box.querySelector('[data-who]').textContent = 'เลือก: ' + form.name; },
      give: async () => {
        const sc = single ? ['menu'] : [...box.querySelectorAll('[data-scope]:checked')].map((i) => i.dataset.scope), from = nv('from'), to = nv('to'), y = nv('why-give'); if (!form.user) return say('เลือกคนที่จะมอบหมายก่อน'); if (!sc.length) return say('ติ๊กขอบเขตงานอย่างน้อย 1 อย่าง'); if (form.side === 'central' && !to) return say('การมอบหมายส่วนกลางต้องมีวันสิ้นสุด'); if ([...y].length < 5) return say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร');
        if (!(await UI.confirm('มอบหมายให้ ' + form.name + '\nฝ่าย' + DN[dept] + ' · ' + (single ? 'เสนอขอเปิด–ปิดเมนู' : sc.map((k) => WORK[k]).join(', ')) + '\n' + (to ? 'ถึง ' + dayOf(to + 'T12:00:00+07:00') : 'ไม่กำหนดวันสิ้นสุด'), { title: single ? 'ยืนยันการแต่งตั้ง' : 'ยืนยันการมอบหมาย', ok: single ? 'แต่งตั้ง' : 'มอบหมาย', cancel: 'ยกเลิก' })) || dead) return;
        if (await write('delegate', { p_dept: dept, p_user: form.user, p_side: form.side, p_scopes: sc, p_starts: from && from > toLocal(Date.now()).slice(0, 10) ? from + 'T00:00:00+07:00' : null, p_ends: to ? to + 'T23:59:59+07:00' : null, p_reason: y })) { L = null; await show(); o.toast(single ? 'แต่งตั้งแล้ว' : 'มอบหมายแล้ว'); } },
      endone: async (b) => { const p = extra.j.people.find((x) => x.id === b.dataset.k), y = await ask('เพิกถอน ' + p.name, 'มีผลทันที คนนี้จะทำงานของฝ่ายนี้ต่อไม่ได้', 'เพิกถอน'); if (!y || dead) return; if (await write('delegate_end', { p_id: p.id, p_reason: y })) { L = null; await show(); o.toast('เพิกถอนแล้ว มีผลทันที'); } },
      setmode: async () => { const m = box.querySelector('[name=mode]:checked').value, y = nv('why-mode'); if (m === extra.j.mode) return say('เป็นโหมดนี้อยู่แล้ว'); if ([...y].length < 5) return say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); if (!(await UI.confirm(MODE[m][1] + (m === 'DEPARTMENT' ? '\nการมอบหมายส่วนกลางของฝ่ายนี้จะสิ้นสุดทั้งหมด' : m === 'CENTRAL' ? '\nถ้ายังไม่มีผู้ดูแลกลางได้รับมอบหมาย จะไม่มีใครแก้เมนูของฝ่ายนี้ได้' : ''), { title: 'เปลี่ยนเป็น "' + MODE[m][0] + '"', ok: 'เปลี่ยนโหมด', cancel: 'ยกเลิก', tone: 'warn' })) || dead) return; if (await write('mode', { p_dept: dept, p_mode: m, p_reason: y })) { L = null; await show(); o.toast('เปลี่ยนโหมดแล้ว'); } },
    };
    // a question with a reason; resolves to the text, or null
    async function ask(title, text, okText) { let y = ''; const take = (e) => { if (e.target.id === 'adm-why') y = e.target.value; }; document.addEventListener('input', take, true); const yes = await UI.confirm(UI.esc(text) + '<br><label style="display:block;margin-top:10px;text-align:left">เหตุผล (อย่างน้อย 5 ตัวอักษร)<input id="adm-why" maxlength="300" style="width:100%;min-height:44px;font-size:16px;padding:6px 10px;border:1px solid #b9c3d9;border-radius:10px;margin-top:4px"></label>', { title, html: true, ok: okText, cancel: 'ยกเลิก', tone: 'warn' }); document.removeEventListener('input', take, true); if (!yes) return null; if ([...y.trim()].length < 5) { say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); return null; } return y.trim(); }

    /* ---- B2 · preview of all departments: the catalog rule of the database for a stand-in of the group, drawn with the real page's CSS and order ---- */
    const SIZE = { m: ['มือถือ', 390], t: ['แท็บเล็ต', 820], d: ['คอมพิวเตอร์', 1280] };
    async function preall() {
      const j = await read('preview_all', { p_group: pv.group, ...(pv.role ? { p_role: pv.role } : {}) }); if (!j) return null; extra = { j }; pv.role = j.role;
      const G = (l, act, on, name) => { const d = E('div', null, 'fl', { role: 'group', 'aria-label': name }); for (const [k, t] of l) d.append(B(t, act, 'd-all', { 'data-k': k, 'aria-pressed': String(k === on) })); return d; };
      const key = (a) => a.dept + '.' + a.id, A = new Map(j.live.map((a) => [key(a), a])), Z = new Map(j.draft.map((a) => [key(a), a])), diff = [], nm = (a) => DN[a.dept] + ' · ' + a.label;
      for (const [k, z] of Z) { const a = A.get(k); if (!a) diff.push(['จะแสดงเพิ่ม', nm(z), LV[z.level]]); else { const x = []; if (a.level !== z.level) x.push(LV[a.level] + ' → ' + LV[z.level]); if (a.label !== z.label) x.push('ชื่อ: ' + a.label + ' → ' + z.label); if (a.icon !== z.icon) x.push('ไอคอนเปลี่ยน'); if (a.sort !== z.sort) x.push('ลำดับ ' + a.sort + ' → ' + z.sort); if (x.length) diff.push(['จะเปลี่ยน', nm(z), x.join(' · ')]); } } for (const [k, a] of A) if (!Z.has(k)) diff.push(['จะไม่แสดง', nm(a), 'ตอนนี้ ' + LV[a.level]]);
      const c = card('จำนวนเมนู', (RN[j.role] || j.role) + ' เห็น ' + Z.size + ' เมนูถ้าเผยแพร่ร่าง · ตอนนี้ ' + A.size), t = E('table', null, 'cnts'), row = (...x) => { const r = E('tr'); x.forEach((v, i) => r.append(E(i ? 'td' : 'th', String(v), null, i ? {} : { scope: 'row' }))); t.append(r); }, H = E('tr'); for (const x of ['ฝ่าย', 'หน้าแรก', 'ทั้งหมด', 'ตอนนี้']) H.append(E('th', x, null, { scope: 'col' })); t.append(H); for (const d in DN) row(DN[d], j.draft.filter((a) => a.dept === d && a.level === 'FEATURED').length, j.draft.filter((a) => a.dept === d).length, j.live.filter((a) => a.dept === d).length); c.append(t);
      const f = card('ต่างจากที่เผยแพร่อยู่', diff.length + ' เมนู'); for (const [x, n, y] of diff.slice(0, 60)) { const r = E('div', null, 'logr'), b = E('div'); b.append(E('b', x + ' · ' + n), E('small', y)); r.append(b); f.append(r); } if (!diff.length) f.append(E('p', 'ร่างกับที่เผยแพร่อยู่เหมือนกันสำหรับกลุ่มนี้', 'empty')); if (diff.length > 60) f.append(E('p', 'และอีก ' + (diff.length - 60) + ' เมนู', 'note')); if (j.skipped) f.append(E('p', 'ร่าง ' + j.skipped + ' เมนูยังเผยแพร่ไม่ได้ (Hold ระงับ หรือสิทธิ์จากฝ่ายเปลี่ยน) จึงไม่รวมในตัวอย่าง', 'note'));
      const v = card('หน้าจอตัวอย่าง', null, G([['1', 'ถ้าเผยแพร่ร่าง'], ['0', 'ที่เผยแพร่อยู่']], 'pvd', pv.draft ? '1' : '0', 'ข้อมูลที่แสดง'), G(Object.entries(SIZE).map(([k, x]) => [k, x[0]]), 'pvs', pv.size, 'ขนาดหน้าจอ'), G([['home', 'หน้าแรก'], ['all', 'แอปทั้งหมด'], ['dept', 'แยกตามฝ่าย']], 'pvv', pv.view, 'หน้าที่แสดง'), E('div', null, 'stage', { 'data-stage': '' })); setTimeout(frame);
      return [E('p', 'ข้อมูลจำลอง ไม่ได้ใช้บัญชีของใคร · ใช้กฎเดียวกับหน้าจริง แต่ผู้ใช้แต่ละคนอาจเห็นน้อยกว่านี้' + (j.limits.includes('app_access') ? ' เพราะฝ่ายปิดบางแอปเป็นรายบุคคลได้' : '') + (j.limits.includes('perm_fn') ? ' และฝ่ายมีสิทธิ์รายบุคคลของตัวเอง' : '') + ' · เมนูโปรดและเมนูที่ใช้ล่าสุดของแต่ละคนไม่อยู่ในตัวอย่าง', 'note'), G(GR.map((g) => [g, g === 'student' ? 'นักเรียน / ผู้ปกครอง' : GN[g]]), 'pvg', pv.group, 'กลุ่มผู้ใช้'), j.roles.length > 1 ? G(j.roles.map((r) => [r, RN[r] || r]), 'pvr', j.role, 'บทบาทในกลุ่ม') : '', v, c, f];
    }
    // an own small document: its width decides the columns exactly as a real screen does
    function frame() {
      const st = box.querySelector('[data-stage]'); if (!st || dead) return; const W0 = SIZE[pv.size][1], css = (box.getRootNode().querySelector('style')?.textContent || '').replaceAll(':host([data-theme=dark])', ':root[data-theme=dark]').replaceAll(':host', ':root'), list = extra.j[pv.draft ? 'draft' : 'live'], i = E('iframe', null, null, { title: 'หน้าจอตัวอย่าง ' + SIZE[pv.size][0], tabindex: '-1', sandbox: 'allow-same-origin' });
      i.style.width = W0 + 'px'; st.replaceChildren(i); const d = i.contentDocument, sty = d.createElement('style'); sty.textContent = css + 'body{margin:0;pointer-events:none}.app{padding-bottom:12px!important;min-height:0!important}'; for (const l of document.querySelectorAll('link[rel=stylesheet][href*="fonts.g"]')) d.head.append(d.importNode(l)); d.head.append(sty); if (box.getRootNode().host?.dataset.theme === 'dark') d.documentElement.dataset.theme = 'dark';
      const tile = (a) => { const t = E('div', null, 'tile d-' + a.dept), ic = E('span', null, 'ic'); ic.append(o.svg(a.icon)); t.append(ic, E('span', a.label, 'lb'), E('span', DN[a.dept], 'dp')); return t; }, grid = (l, asIs) => { if (!l.length) return E('p', 'ยังไม่มีเมนู', 'empty'); const g = E('div', null, 'grid'); g.append(...(asIs ? l : TKGrid.robin(l)).map(tile)); return g; }, home = list.filter((a) => a.level === 'FEATURED'), app = E('div', null, 'app'), m = E('main'), N = pv.size === 'd' ? 16 : 12;
      const top = TKGrid.robin(home).slice(0, N);   // the real page shows two or three rows first, the rest behind a button
      if (pv.view === 'home') { const c = card('เมนูของฉัน', home.length + ' เมนู', grid(top, true)); if (home.length > N) { const w = E('div', null, 'more'); w.append(E('span', 'แสดงเพิ่มเติม (' + (home.length - N) + ')', 'btn')); c.append(w); } m.append(c); }
      else if (pv.view === 'all') m.append(card('แอปทั้งหมด', list.length + ' เมนู', grid(list)));
      else { for (const x in DN) { const l = list.filter((a) => a.dept === x); m.append(card(DN[x], l.length + ' เมนู', grid(l))); } } app.append(m); d.body.append(app);
      const fit = () => { if (!i.isConnected) return; const k = Math.min(1, st.clientWidth / W0), h = app.scrollHeight; i.style.height = h + 'px'; i.style.transform = `scale(${k})`; st.style.height = Math.ceil(h * k) + 'px'; }; fit(); setTimeout(fit, 400);
    }

    // what the department's own site says now against the registry. Reading and comparing change nothing; accepting is one press by the
    // department's own admin, and new or returning menus still wait to be published
    const RN = { teacher: 'ครู', admin: 'ผู้ดูแลระบบ', grade_head: 'หัวหน้าระดับ', executive: 'ผู้บริหาร', parent: 'นักเรียน / ผู้ปกครอง', inspector: 'สารวัตร', intern: 'ฝึกประสบการณ์', security: 'รปภ.', counselor: 'แนะแนว' }, rn = (l) => (l ? l.map((r) => RN[r] || r).join(', ') || '-' : 'ไม่ได้ระบุ'), sameR = (x, y) => JSON.stringify(x || null) === JSON.stringify(y || null);
    function changes(a, i) {
      const out = [], f = (t, x, y) => { if ((x ?? '') !== (y ?? '')) out.push(t + ': ' + (x || '-') + ' → ' + (y || '-')); }, x = a.src_roles, y = i.roles || null;
      f('ชื่อ', a.src_label, i.label); f('ไอคอน', a.src_icon, i.icon); f('เส้นทาง', '#/' + a.src_route, '#/' + i.route); f('สวิตช์แอป', a.src_app, i.app); f('คำค้น', a.src_words, (i.words || '').slice(0, 200)); if (a.src_missing_at) out.push('กลับมาอีกครั้ง ต้องเผยแพร่ใหม่');
      if (!x || !y) { if (x || y) out.push('สิทธิ์: ' + rn(x) + ' → ' + rn(y)); } else { const add = y.filter((r) => !x.includes(r)), cut = x.filter((r) => !y.includes(r)); if (add.length) out.push('เพิ่มสิทธิ์: ' + rn(add) + ' (ยังไม่เปิดให้จนกว่าจะบันทึกร่างและเผยแพร่)'); if (cut.length) out.push('ลดสิทธิ์: ' + rn(cut) + ' (มีผลทันทีที่รับ)'); }
      return out;
    }
    function syncCard(d, m, past) {
      const n = d.snapshot ? d.new.length + d.changed.length + d.roles_changed.length + d.missing.length : 0, c = card('รายการจากเว็บฝ่าย', d.snapshot ? (m.channel === 'undo' ? 'ชุดก่อนหน้า (ย้อนกลับ) · ' : 'ได้รับเมื่อ ') + when(d.snapshot.received_at) : null), w = (x) => (mayW('sync') && x ? 'on' : 'off'); extra = { d, m, past }; if (d.snapshot && d.snapshot.origin) c.append(E('p', 'แหล่งที่อนุมัติ: เว็บของฝ่าย ' + d.snapshot.origin, 'note')); if (needReason('sync')) c.append(reasonBox());
      const line2 = (t, s, l, k) => { const r = E('label', null, 'logr'), x = E('div'); if (k) r.append(E('input', null, null, { type: 'checkbox', 'data-gone': k })); x.append(E('b', t + ' · ' + s)); for (const v of l) x.append(E('small', v)); r.append(x); c.append(r); }, by = new Map((d.items || []).map((i) => [i.id, i])), of = (k) => L.apps.find((a) => a.app_key === k);
      if (n) {
        c.append(E('p', 'เพิ่มใหม่ ' + d.new.length + ' · แก้ไข ' + (d.changed.length + d.roles_changed.length) + ' · ยกเลิก ' + d.missing.length + ' · เหมือนเดิม ' + d.unchanged.length + ' เมนู', 'note'));
        for (const k of d.new) { const i = by.get(k); line2('เพิ่มใหม่', i.label, ['#/' + i.route, 'สิทธิ์: ' + rn(i.roles)]); }
        for (const k of d.roles_changed) line2('สิทธิ์เปลี่ยน', by.get(k).label, changes(of(k), by.get(k)));
        for (const k of d.changed) line2('แก้ไข', by.get(k).label, changes(of(k), by.get(k)));
        for (const k of d.missing) line2('ยกเลิก', of(k).src_label, ['ติ๊กเพื่อซ่อนเมนูนี้ ไม่ติ๊ก = ยังแสดงตามเดิม'], k);
      } else if (d.snapshot && !d.problems.length) c.append(E('p', 'ตรงกับทะเบียนแล้ว ไม่มีรายการที่ต้องรับ', 'empty'));
      for (const p of d.problems || []) c.append(E('p', 'รับไม่ได้ ให้ฝ่ายแก้ไฟล์ก่อน · ' + p.id + ': ' + p.why, 'note'));
      c.append(can('sync') ? E('p', 'รับแล้วเมนูใหม่ยังไม่เผยแพร่ และเมนูที่รอยืนยันยังรออยู่', 'note') : onlyLook('sync') || '', acts(W('ตรวจไฟล์จากเว็บฝ่าย', 'ask', 'btn', { 'data-w': w(true) }), n ? W('รับรายการนี้', 'sync', 'btn pri', { 'data-w': w(!d.problems.length) }) : null));
      for (const [i, h] of (past || []).slice(0, 5).entries()) { const r = h.result; c.append(line({ action: h.channel === 'undo' ? 'src_undo' : 'src', at: h.at, by_name: h.by_name + (r.as === 'central' ? ' (ทำแทนฝ่าย)' : ''), reason: r.reason, label: `เพิ่ม ${r.added} แก้ ${r.updated} ยกเลิก ${r.missing} กลับมา ${r.back}` }, i || !can('sync') ? null : W('ย้อนกลับ', 'src_undo', 'lk', { 'data-k': String(h.id), 'data-w': w(true) }))); }
      return c;
    }
    // the database asks the site; the answer takes a moment. The page only waits for it, it never sends menu data
    async function askFile() {
      if (!(await write('ask', { p_dept: dept }))) return;
      const b = box.querySelector('[data-adm=ask]'), g = gen; if (b) b.textContent = 'กำลังอ่านไฟล์จากเว็บฝ่าย…';
      for (let i = 0; i < 25; i++) {
        busy = true; lock(); await new Promise((r) => setTimeout(r, i < 5 ? 700 : 2000)); busy = false; if (dead) return; lock(); if (g !== gen) return;
        const j = await write('take', { p_dept: dept }); if (!j) break; if (j.state === 'wait') continue;
        L = null; await show(); if (j.state === 'error') say(j.why); else o.toast(j.state === 'same' ? 'ไฟล์ไม่เปลี่ยนจากครั้งก่อน' : 'อ่านไฟล์แล้ว ตรวจความแตกต่างก่อนรับ'); return;
      }
      if (b) b.textContent = 'ตรวจไฟล์จากเว็บฝ่าย';
    }

    const shown = () => { const t = find.trim().toLowerCase(); return L.apps.filter((a) => (!stF || (stF === 'review' ? !locked(a) && (a.stale || !(a.draft || a.pub)) : status(a) === stF)) && (!t || (now(a).label + ' ' + a.app_key + ' ' + a.src_route).toLowerCase().includes(t))).sort(byOrder); };
    // one row = one line of a table on computers, a card that opens on phones and tablets
    function row(a) {
      const n = now(a), lk = !!locked(a) || !mayW('menu'), s = status(a), up = opened.has(a.id), r = E('div', null, 'mrow' + (edits[a.id] ? ' ed' : '') + (up ? ' up' : ''), { 'data-id': a.id, role: 'group', 'aria-label': n.label }), p = E('label', null, 'pick'), c = E('input', null, null, { type: 'checkbox', 'data-f': 'pick', 'aria-label': 'เลือก ' + n.label }); c.checked = picked.has(a.id); c.disabled = lk; p.append(c);
      const ic = E('span', null, 'ic d-' + dept); ic.append(o.svg(n.icon));
      const nm = E('div', null, 'mn'); nm.append(E('b', n.label), E('span', ST[s], 'bdg s-' + s), E('small', dept + '.' + a.app_key)); if (a.hold) nm.append(E('small', a.hold)); if (a.stale) nm.append(E('small', 'สิทธิ์จากฝ่ายเปลี่ยนแล้ว ต้องบันทึกร่างใหม่ก่อนเผยแพร่')); if (a.state === 'suspended') nm.append(E('small', a.suspended_reason || ''));
      const sum = GR.filter((g) => open(a, g) && n.vis[g] !== 'DEPARTMENT_ONLY').map((g) => GN[g] + ' ' + LV[n.vis[g]]).join(' · '); nm.append(E('small', sum ? 'แสดง: ' + sum : 'ยังไม่แสดงกับกลุ่มใด', 'sum'));
      const f = E('div', null, 'mg', { id: 'mg-' + a.id }), so = E('div', null, 'fld ord'), si = E('input', null, 'inp', { type: 'number', min: 0, max: 9999, inputmode: 'numeric', 'data-f': 'sort', 'aria-label': 'ลำดับ ' + n.label }); si.value = n.sort ?? 9999; si.disabled = lk;
      const mv = (t, d, w) => { const b = B(t, 'mv', 'ib', { 'data-k': d, 'aria-label': w + ' ' + n.label, title: w + ' (Alt + ลูกศร)' }); b.disabled = lk; return b; }, ob = E('div', null, 'ow'); ob.append(mv('↑', '-1', 'เลื่อนขึ้น'), si, mv('↓', '1', 'เลื่อนลง')); so.append(E('span', 'ลำดับ'), ob); f.append(so);
      for (const g of GR) { const l = E('label', null, 'fld'), i = E('select', null, 'inp', { 'data-f': g, 'aria-label': GN[g] + ' · ' + n.label }), ok = open(a, g); l.append(E('span', GN[g])); for (const v in LV) i.append(E('option', LV[v], null, { value: v })); i.value = ok ? n.vis[g] : 'DEPARTMENT_ONLY'; i.disabled = lk || !ok; if (!ok) l.title = i.title = 'ฝ่ายไม่ได้เปิดเมนูนี้ให้กลุ่มนี้'; l.append(i); f.append(l); }
      f.append(B('แก้ไข', 'one', 'lk', { 'data-id': a.id, 'aria-label': 'แก้ไข ' + n.label }));
      r.append(p, ic, nm, B(up ? '▴' : '▾', 'exp', 'ib tg', { 'aria-expanded': String(up), 'aria-controls': 'mg-' + a.id, 'aria-label': 'ตั้งค่า ' + n.label }), f); return r;
    }
    const byOrder = (x, y) => (now(x).sort ?? 9999) - (now(y).sort ?? 9999) || x.app_key.localeCompare(y.app_key);
    // swap with the menu above / below on the screen; menus that share one number are numbered 10, 20, 30 … first (only those already set up)
    function move(a, dir, sel) {
      const l = shown().filter((x) => !locked(x)), b = l[l.indexOf(a) + dir]; if (!b || locked(a) || !mayW('menu')) return; const x = now(a).sort ?? 9999, y = now(b).sort ?? 9999;
      if (x !== y) { edit(a, 'sort', y); edit(b, 'sort', x); } else { const all = L.apps.filter((m) => !locked(m) && (m.draft || m.pub || m === a || m === b)).sort(byOrder), i = all.indexOf(a), j = all.indexOf(b); [all[i], all[j]] = [b, a]; all.forEach((m, k) => edit(m, 'sort', (k + 1) * 10)); }
      paint(true); const r = box.querySelector(`[data-id="${a.id}"]`), f = r && (r.querySelector(sel + ':not([disabled])') || r.querySelector('[data-f=sort]')); if (f) { f.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); }
    }
    async function menu() {
      if (extra?.one) return one(extra.one);
      if (!L || L.dept !== dept) { if (!(await apps())) return null; L.dept = dept; }
      const t = E('div', null, 'tools'), i = E('input', null, 'inp', { type: 'search', 'data-f': 'find', placeholder: 'ค้นหาชื่อเมนู', 'aria-label': 'ค้นหาชื่อเมนู' }), s = E('select', null, 'inp', { 'data-f': 'st', 'aria-label': 'สถานะ' }); i.value = find; s.append(E('option', 'ทุกสถานะ', null, { value: '' })); for (const k in ST) s.append(E('option', ST[k], null, { value: k })); s.append(E('option', 'ต้องตรวจ', null, { value: 'review' })); s.value = stF; t.append(i, s, B('เลือกทั้งหมดที่แสดง', 'pickall'));
      const m = E('div', null, 'tools bulk', { 'data-bulk': '' }), g = E('select', null, 'inp', { 'data-b': 'g', 'aria-label': 'กลุ่ม' }), v = E('select', null, 'inp', { 'data-b': 'v', 'aria-label': 'การแสดงผล' }); for (const k of GR) g.append(E('option', GN[k], null, { value: k })); for (const k in LV) v.append(E('option', LV[k], null, { value: k })); m.append(E('span', '', null, { 'data-n': '' }), g, v, B('ใช้กับที่เลือก', 'apply'));
      const hd = E('div', null, 'mhead', { 'aria-hidden': 'true' }); for (const x of ['', '', 'เมนู', 'ลำดับ', ...GR.map((g) => GN[g]), '']) hd.append(E('span', x));
      const list = E('div', null, 'mlist', { id: 'mlist' }), bar = E('div', null, 'sbar', { hidden: true }); t.append(W('', 'renew', 'btn', { hidden: true }));
      // one line above the bottom menu, only while there is something to save or publish; the page keeps room for it, so it never lies on the last menu
      bar.append(E('span', '', null, { 'data-state': '', role: 'status' }), B('ยกเลิก', 'undo', 'btn', { 'data-w': 'on' }), W('บันทึกร่าง', 'save', 'btn pri'), W('เผยแพร่', 'publish', 'btn pri')); const out = [onlyLook('menu') || '', needReason() ? reasonBox() : '', t, m, hd, list]; box.append(bar); body.classList.add('bar'); sb = new ResizeObserver(() => box.style.setProperty('--sb', (bar.hidden ? 0 : bar.offsetHeight) + 'px')); sb.observe(bar); setTimeout(() => paint(true)); return out;
    }
    function unbar() { if (sb) { sb.disconnect(); sb = null; } box.style.setProperty('--sb', '0px'); body.classList.remove('bar'); }
    const ready = () => L.apps.filter((a) => !locked(a) && !edits[a.id] && a.draft && !a.stale && (!picked.size || picked.has(a.id)));
    // drafts saved before the department changed its rights: saved again together, after the person has seen who will get each menu
    const old = () => L.apps.filter((a) => a.stale && !edits[a.id] && (!picked.size || picked.has(a.id)));
    function paint(rows) {
      const l = box.querySelector('#mlist'); if (!l || dead || !L) return;
      if (rows) { const s = shown(); l.replaceChildren(...(s.length ? s.map(row) : [E('p', 'ไม่พบเมนู', 'empty')])); }
      const n = nEdit(), r = ready().length; box.querySelector('[data-state]').textContent = n ? 'แก้ไข ' + n + ' เมนู ยังไม่บันทึก' : r ? 'มีร่างพร้อมเผยแพร่ ' + r + ' เมนู' + (picked.size ? ' (จากที่เลือก)' : '') : 'ไม่มีการแก้ไข';
      const b = box.querySelector('[data-bulk]'); b.hidden = !picked.size; b.querySelector('[data-n]').textContent = 'เลือก ' + picked.size + ' เมนู'; if (!busy) lock();
      const sv = box.querySelector('[data-adm=save]'), pb = box.querySelector('[data-adm=publish]'); sv.disabled ||= !n; pb.disabled ||= !!n || !r; const rb = box.querySelector('[data-adm=renew]'), ol = old().length; rb.hidden = !ol; rb.textContent = 'บันทึกร่างที่หมดอายุ (' + ol + ')'; rb.disabled ||= !!n || !can('menu'); box.querySelector('[data-adm=undo]').disabled ||= !n; sv.hidden = box.querySelector('[data-adm=undo]').hidden = !n; pb.hidden = !!n || !r; box.querySelector('.sbar').hidden = !n && !r;
    }
    // each menu answers for itself: saved rows are updated, refused ones keep the edit and are named
    function results(res) { const bad = []; if (!Array.isArray(res)) res = []; for (const x of res) { const i = L.apps.findIndex((a) => a.id === x.id); if (x.ok && i >= 0) { L.apps[i] = x.app; delete edits[x.id]; picked.delete(x.id); } else bad.push(x.message); } if (bad.length) say('ไม่สำเร็จ ' + bad.length + ' เมนู · ' + bad.slice(0, 5).join(' · ') + (bad.length > 5 ? ' …' : '')); return res.length - bad.length; }
    async function save() {
      if (!nEdit() || !okReason()) return; const items = Object.entries(edits).map(([id, e]) => ({ id, expected: L.apps.find((a) => a.id === id).revision, ...(e.sort != null ? { sort: e.sort } : {}), ...(Object.keys(e.vis).length ? { vis: e.vis } : {}) }));
      const j = await write('bulk', { p_action: 'draft', p_items: items, p_reason: why2() }); if (!j) return after(); const n = results(j.results); if (n === items.length) picked.clear();   // ticks left over from "apply to all" would hide what was just saved from the publish button
      if (n) o.toast('บันทึกร่างแล้ว ' + n + ' เมนู ยังไม่แสดงจนกว่าจะเผยแพร่'); paint(true);
    }
    // the answer never came: show what the database has now (the edits stay on the page until the person decides)
    async function after() { if (tab === 'menu' && !extra?.one) { const m = err.textContent, c0 = JSON.stringify(L && L.can); if (!(await apps())) { edits = {}; unbar(); box.querySelector('.sbar')?.remove(); body.replaceChildren(E('p', 'บัญชีนี้ดูฝ่ายนี้ไม่ได้แล้ว', 'empty')); return; } L.dept = dept; if (JSON.stringify(L.can) !== c0) { if (!can('menu')) edits = {}; await show(); say(m); } else { say(m); paint(true); } } }
    async function publish() {
      const l = ready(); if (!l.length || !okReason()) return;
      const d = E('div'); d.append(E('p', 'ผู้ใช้จะเห็นการเปลี่ยนแปลงนี้ ' + l.length + ' เมนู')); const u = E('ul'); for (const a of l.slice(0, 12)) { const v = now(a).vis; u.append(E('li', now(a).label + ': ' + (GR.filter((g) => open(a, g) && v[g] !== 'DEPARTMENT_ONLY').map((g) => GN[g] + ' = ' + LV[v[g]]).join(', ') || 'ไม่แสดงกับกลุ่มใด'))); } if (l.length > 12) u.append(E('li', 'และอีก ' + (l.length - 12) + ' เมนู')); d.append(u);
      if (!(await UI.confirm(d.innerHTML, { title: 'เผยแพร่เมนูฝ่าย' + DN[dept], html: true, ok: 'เผยแพร่', cancel: 'ยังก่อน' })) || dead) return;
      const j = await write('bulk', { p_action: 'publish', p_items: l.map((a) => ({ id: a.id, expected: a.revision })), p_reason: why2() }); if (!j) return after(); const n = results(j.results); if (n) o.toast('เผยแพร่แล้ว ' + n + ' เมนู'); paint(true);
    }

    async function renew() {
      const l = old(); if (!l.length || !okReason()) return;
      const d = E('div'), u = E('ul', null, null, { style: 'max-height:42vh;overflow:auto;text-align:left' }), follow = new Set(); d.append(E('p', 'สิทธิ์จากฝ่ายเปลี่ยนหลังบันทึกร่างเดิม ตรวจว่าใครจะเห็นแล้วบันทึกเป็นร่างใหม่ ยังไม่เผยแพร่'));
      for (const a of l) { const b = base(a), can = GR.filter((g) => b.vis[g] !== 'DEPARTMENT_ONLY' && (aud[g] || []).some((r) => (!a.src_roles || a.src_roles.includes(r)) && (!Array.isArray(b.roles) || b.roles.includes(r)))), li = E('li', b.label + ': ' + (can.map((g) => GN[g] + ' = ' + LV[b.vis[g]]).join(', ') || 'ไม่แสดงกับกลุ่มใด')); if (Array.isArray(b.roles) && (!a.src_roles || a.src_roles.some((r) => !b.roles.includes(r)) || !b.roles.some((r) => a.src_roles.includes(r)))) { const q = E('label', null, null, { style: 'display:flex;gap:8px;align-items:center;min-height:44px' }); q.append(E('input', null, null, { type: 'checkbox', 'data-follow': a.id, style: 'width:22px;height:22px;flex:none' }), 'ใช้สิทธิ์ตามฝ่าย: ' + rn(a.src_roles)); li.append(q); } u.append(li); }
      d.append(u); const pick = (e) => { const k = e.target.dataset?.follow; if (k) e.target.checked ? follow.add(k) : follow.delete(k); }; document.addEventListener('change', pick, true);
      const yes = await UI.confirm(d.innerHTML, { title: 'บันทึกร่างใหม่ ' + l.length + ' เมนู', html: true, ok: 'บันทึกร่าง', cancel: 'ยังก่อน' }); document.removeEventListener('change', pick, true); if (!yes || dead) return;
      const j = await write('renew', { p_items: l.map((a) => ({ id: a.id, expected: a.revision, ...(follow.has(a.id) ? { follow: true } : {}) })), p_reason: why2() }); if (!j) return after(); const n = results(j.results); if (n) o.toast('บันทึกร่างใหม่แล้ว ' + n + ' เมนู ยังไม่เผยแพร่'); paint(true);
    }

    /* one menu: name, icon, dates, stop / suspend, history */
    async function one(id) {
      const a = await read('app', { p_id: id }), lg = a && (await read('log', { p_dept: dept, p_app: id, p_limit: 20 })); if (!a || !lg) return null; extra = { one: id, a };
      const n = base(a), c = card(n.label, dept + '.' + a.app_key), F = (t, k, v, x) => { const l = E('label', null, 'fld'), i = E('input', null, 'inp', { 'data-o': k, ...x }); i.value = v ?? ''; i.disabled = !!locked(a) || !mayW('menu'); l.append(E('span', t), i); return l; };
      c.append(E('p', (a.state === 'published' ? 'กำลังแสดงกับผู้ใช้' : 'ไม่แสดงกับผู้ใช้') + ' · ' + ST[status(a)] + (a.hold ? ' · ' + a.hold : '') + ' · เส้นทาง #/' + a.src_route + ' (แก้ที่เว็บของฝ่าย)', 'note'), F('ชื่อที่แสดง (ไม่เกิน 40 ตัวอักษร)', 'label', n.label, { maxlength: 40 }), F('ชื่อไอคอน (lucide)', 'icon', n.icon, { maxlength: 40 }), F('เริ่มแสดง (ไม่บังคับ)', 'starts_at', toLocal(n.starts_at), { type: 'datetime-local' }), F('สิ้นสุด (ไม่บังคับ)', 'ends_at', toLocal(n.ends_at), { type: 'datetime-local' }));
      c.append(onlyLook('menu') || ''); if (needReason() || (acc.platform && canWrite)) c.append(reasonBox());
      const w = (x) => (mayW('menu') && x ? 'on' : 'off'); c.append(acts(B('กลับ', 'back'), W('บันทึกร่าง', 'osave', 'btn pri', { 'data-w': w(!locked(a)) }), W('หยุดแสดง', 'ostop', 'btn', { 'data-w': w(a.state === 'published') }), acc.platform && W(a.state === 'suspended' ? 'ยกเลิกระงับ' : 'ระงับเมนูนี้', 'osusp', 'btn dng', { 'data-w': canWrite && !(single && !chief && a.state === 'suspended') ? 'on' : 'off' })));
      const h = card('ประวัติของเมนูนี้', 'คืนค่า = ใส่กลับเป็นร่าง ยังไม่เผยแพร่'); for (const x of lg) h.append(line(x, ['publish', 'draft'].includes(x.action) && x.new && !locked(a) && can('menu') ? W('คืนค่านี้', 'restore', 'lk', { 'data-k': String(x.id) }) : null)); if (!lg.length) h.append(E('p', 'ยังไม่มีประวัติ', 'empty')); return [c, h];
    }
    const KIND = { group: (v, l) => (Object.keys(v.own).length ? 'ยืนยันกลุ่มผู้มองเห็น ' + (l || '') + ': ' + names(GR.filter((g) => v.own[g])) : 'ถอนคำยืนยันกลุ่มผู้มองเห็น ' + (l || '')), mode: (v) => 'เปลี่ยนโหมด: ' + MODE[v.mode][0], source: (v) => (v.step === 'undo' ? 'เตรียมรายการชุดก่อนหน้า' : 'อ่านไฟล์จากเว็บฝ่าย') + ' (' + v.count + ' เมนู)', delegation: (v) => (v.on ? 'มอบหมาย ' : 'สิ้นสุดการมอบหมาย ') + v.name + ' (' + SIDE[v.side] + (v.on ? ' · ' + v.scopes.map((k) => WORK[k]).join(', ') + (v.ends_at ? ' · ถึง ' + dayOf(v.ends_at) : '') : '') + ')' };
    const line = (x, b) => { const r = E('div', null, 'logr'), t = E('div'), k = x.new && KIND[x.new.kind]; t.append(E('b', k ? k(x.new, x.label) : (ACTN[x.action] || x.action) + (x.label ? ' · ' + x.label : '')), E('small', when(x.at) + ' · ' + (x.by_name || 'เจ้าของระบบ') + (x.reason ? ' · ' + x.reason : ''))); r.append(t); if (b) r.append(b); return r; };

    async function hold() {
      if (has2 && (!L || L.dept !== dept)) { if (!(await apps())) return null; L.dept = dept; } const j = await read('holds', { p_dept: dept }); if (!j) return null; const c = card('เมนูที่รอยืนยัน', j.items.length + ' เมนู', E('p', 'เมนูที่ฝ่ายแจ้งว่ายังไม่พร้อม เผยแพร่ไม่ได้จนกว่าหลักฐานจะมาถึงทะเบียน · ผู้ยืนยันได้: ' + j.who + ' · ปลดแล้วต้องกดเผยแพร่เอง' + (chief && has9() ? ' · ไม่ต้องรอหลักฐานก็ให้เห็นไอคอนได้: แท็บ เปิด–ปิดเมนู กด "ยืนยันกลุ่ม"' : ''), 'note'));
      for (const a of j.items) { const l = E('label', null, 'logr'), i = E('input', null, null, { type: 'checkbox', 'data-h': a.id, disabled: !a.evidence.ok }), t = E('div'); t.append(E('b', a.label), E('small', a.hold), E('small', (a.evidence.ok ? 'พร้อมยืนยัน: ' : 'ยังยืนยันไม่ได้: ') + a.evidence.why)); l.append(i, t); c.append(l); }
      if (!j.items.length) c.append(E('p', 'ไม่มีเมนูที่รอยืนยัน', 'empty')); else c.append(onlyLook('hold') || '', b2 && needReason('hold') ? reasonBox() : '', acts(W('ยืนยันและปลดที่เลือก', 'unhold', 'btn pri', { 'data-w': mayW('hold') && j.items.some((a) => a.evidence.ok) ? 'on' : 'off' }))); return [c];
    }

    // ───── v2.3.0 · the system watches itself: who is here, the numbers of R-03, the students' opening, the emergency buttons, what happened. Counts only.
    // Read again every minute while this tab is looked at; the database itself looks every 2 minutes whether or not anybody does
    const LV = { ok: 'ปกติ', watch: 'เฝ้าดู', stop: 'ผิดปกติ' }, clock = (t) => new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
    async function watch() {
      clearTimeout(watchT); const j = await read('watch', {}); next(); if (!j) return null; return watchCards(j);
    }
    const next = () => { clearTimeout(watchT); watchT = setTimeout(async () => { if (dead || tab !== 'watch') return; if (document.hidden || busy || document.querySelector('.cf-scrim')) return next(); say(''); const k = await watch(); if (k && tab === 'watch') { body.replaceChildren(...k); lock(); } }, 60e3); };
    function watchCards(j) {
      const bad = j.items.filter((i) => i.s === 'stop'), soso = j.items.filter((i) => i.s === 'watch'), late = !j.checked_at || new Date(j.now) - new Date(j.checked_at) > 6 * 60e3, lv = bad.length ? 'stop' : soso.length || late ? 'watch' : 'ok', out = [], r = j.roll, all = [1, 2, 3, 4, 5, 6].every((g) => j.open.includes('student-' + g));
      o.watch?.(j.log.filter((l) => l.kind === 'issue' && !l.ended_at).length);
      const top = card(j.kill ? 'ปิดฉุกเฉินอยู่ ทุกคนใช้หน้าเดิม' : lv === 'ok' ? 'ระบบปกติทุกค่า' : bad.length ? 'พบความผิดปกติ ' + bad.length + ' เรื่อง' : 'มีเรื่องต้องเฝ้าดู', 'ล่าสุด ' + clock(j.now) + ' น.'); top.classList.add('wt-' + (j.kill ? 'stop' : lv));
      top.append(E('p', late ? (j.checked_at ? 'ตัวตรวจอัตโนมัติไม่ได้ทำงานมา ' + Math.round((new Date(j.now) - new Date(j.checked_at)) / 60e3) + ' นาที ฐานข้อมูลอาจแน่นเกินไป' : 'ตัวตรวจอัตโนมัติยังไม่เคยทำงาน เพิ่งติดตั้งให้รอ 2 นาที') + ' · ค่าด้านล่างอ่านเมื่อครู่' : 'ระบบตรวจเองทุก 2 นาที ปิดหน้านี้ได้ · หน้านี้อัปเดตทุก 1 นาที', late ? 'note look' : 'note'));
      if (!j.devices) top.append(E('p', 'ยังไม่ได้เปิดการแจ้งเตือนบนเครื่องใด กด "เปิดการแจ้งเตือน" ที่หน้าแรก จึงจะเด้งเตือนเมื่อมีปัญหา', 'note look')); out.push(top);
      const n = E('div', null, 'nums'), num = (v, t, c) => { const d = E('div', null, 'num' + (c || '')); d.append(E('b', String(v)), E('span', t)); return d; }; n.append(num(j.online.teacher, 'ครู'), num(j.online.executive, 'ผู้บริหาร'), num(j.online.staff, 'เจ้าหน้าที่'), num(j.online.student, 'นักเรียน'));
      const gr = E('div', null, 'nums six'); for (const g of [1, 2, 3, 4, 5, 6]) gr.append(num(j.online.grades[g] || 0, 'ม.' + g + (j.open.includes('student-' + g) ? ' · เปิดแล้ว' : ' · ยังไม่เปิด'), j.open.includes('student-' + g) ? ' on' : '')); out.push(card('ใช้งานใน 10 นาทีล่าสุด', 'นับเป็นจำนวน ไม่มีรายชื่อ', n, gr));
      const st = { idle: all ? 'เปิดครบ 6 ระดับแล้ว' : 'ยังไม่ได้เริ่ม', running: 'กำลังทยอยเปิด' + (r.at ? ' · ' + (all ? 'ตรวจรอบสุดท้าย ' : 'ระดับถัดไปประมาณ ') + clock(r.at) + ' น.' : ''), paused: 'หยุดอยู่', done: 'เปิดครบ 6 ระดับแล้ว' }[all && r.state === 'paused' ? 'done' : !all && r.state === 'done' ? 'idle' : r.state];
      out.push(card('เปิดนักเรียนทีละระดับ', st, r.note ? E('p', r.note, 'note look') : '', E('p', 'กดครั้งเดียว ระบบเปิด ม.1 ถึง ม.6 เอง ห่างกันอย่างน้อย 10 นาที ตรวจทุกค่าก่อนเปิดระดับถัดไป ถ้าผิดปกติจะหยุดและแจ้งเตือน', 'note'), acts(r.state === 'running' ? W('หยุดไว้ก่อน', 'wt', 'btn', { 'data-k': 'pause' }) : all ? null : !j.open.includes('teacher') ? W('เปิดครูและบุคลากร', 'wt', 'btn pri', { 'data-k': 'staff_on' }) : W(j.open.some((v) => /^student-/.test(v)) ? 'ทำต่อระดับที่เหลือ' : 'เริ่มเปิดนักเรียนทั้ง 6 ระดับ', 'wt', 'btn pri', { 'data-k': 'start' }))));
      const it = card('สถานะระบบ', bad.length + soso.length ? '' : 'ปกติทั้งหมด'); for (const i of j.items) { const q = E('div', null, 'kv wt'); q.append(E('span', i.n), E('p', i.v), E('span', LV[i.s], 'bdg w-' + i.s)); it.append(q); } out.push(it);
      out.push(card('ป้องกันและฉุกเฉิน', j.guard ? 'กำลังชะลอถึง ' + clock(j.guard) + ' น.' : null, E('p', 'เมื่อฐานข้อมูลใกล้เต็ม ระบบชะลอนักเรียนที่เพิ่งเข้าให้รอคิวเอง คนที่ใช้อยู่ไม่กระทบ · ปุ่มกลับหน้าเดิมมีผลเมื่อหน้าของแต่ละคนตรวจข้อมูลครั้งถัดไป เมนูและสิทธิ์ไม่เปลี่ยน · หน้าเดิมใช้ฐานข้อมูลมากกว่าหน้าใหม่ ถ้าระบบช้าให้ชะลอก่อน', 'note'),
        acts(W(j.guard ? 'เลิกชะลอ' : 'ชะลอคนเข้าใหม่ 30 นาที', 'wt', 'btn', { 'data-k': j.guard ? 'guard_off' : 'guard_on' }), j.open.some((v) => /^student/.test(v)) ? W('นักเรียนกลับหน้าเดิม', 'wt', 'btn dng', { 'data-k': 'students_off' }) : null, j.open.length ? W('ฉุกเฉิน: ทุกคนกลับหน้าเดิม', 'wt', 'btn dng', { 'data-k': 'all_off' }) : null)));
      const h = card('ประวัติ', 'เก็บ 90 วัน'); for (const l of j.log) { const q = E('div', null, 'kv wt'); q.append(E('span', when(l.at) + (l.kind === 'issue' ? l.ended_at ? ' · หายแล้ว ' + clock(l.ended_at) + ' น.' : ' · ยังเป็นอยู่' : l.kind === 'cmd' ? ' · คุณสั่ง' : ' · ระบบทำเอง')), E('p', l.what), l.kind === 'issue' ? E('span', LV[l.level], 'bdg w-' + l.level) : ''); h.append(q); } if (!j.log.length) h.append(E('p', 'ยังไม่มีเหตุการณ์', 'empty')); out.push(h); return out;
    }
    const ASK = { start: ['เปิดนักเรียนทั้ง 6 ระดับ', 'ระบบจะเปิดทีละระดับ ห่างกันอย่างน้อย 10 นาที ใช้เวลาประมาณ 1 ชั่วโมง และหยุดเองถ้าพบความผิดปกติ', 'เริ่มเปิด', 'info'], pause: ['หยุดไว้ก่อน', 'ระดับที่เปิดแล้วยังใช้ได้ตามปกติ ระดับที่เหลือยังไม่เปิด', 'หยุดไว้ก่อน', 'warn'], staff_on: ['เปิดครูและบุคลากร', 'ครู ผู้บริหาร และเจ้าหน้าที่จะเห็นหน้าใหม่', 'เปิด', 'info'], students_off: ['นักเรียนกลับหน้าเดิม', 'นักเรียนทุกระดับกลับไปใช้หน้าเดิม ครูไม่กระทบ เปิดใหม่ได้จากหน้านี้', 'ปิดนักเรียน', 'danger'], all_off: ['ทุกคนกลับหน้าเดิม', 'ครูและนักเรียนทุกคนกลับไปใช้หน้าเดิม บัญชีของคุณยังใช้หน้านี้ได้ เปิดใหม่ได้จากหน้านี้', 'กลับหน้าเดิมทั้งหมด', 'danger'], guard_on: ['ชะลอคนเข้าใหม่', 'นักเรียนที่เพิ่งเข้าจะรอคิวสั้น ๆ เป็นเวลา 30 นาที คนที่ใช้อยู่ไม่กระทบ', 'ชะลอ', 'warn'], guard_off: ['เลิกชะลอ', 'นักเรียนเข้าได้ตามปกติทันที', 'เลิกชะลอ', 'info'] };
    async function press2(k) { const a = ASK[k]; if (!(await UI.confirm(a[1], { title: a[0], ok: a[2], cancel: 'ยกเลิก', tone: a[3] })) || dead) return; const j = await write('watch_act', { p_action: k }); if (!j || dead || tab !== 'watch') return; o.toast('ทำแล้ว: ' + a[0]); body.replaceChildren(...watchCards(j)); lock(); }

    async function topic() {
      const j = await read('topics', {}); if (!j) return null; const T = j.topics.filter((t) => t.dept === dept); extra = { T };
      if (!T.length) return [E('p', own() ? 'ไม่มีเรื่องที่ต้องยืนยัน' : 'ยืนยันแทนฝ่ายไม่ได้ ต้องเป็นผู้ดูแลของฝ่ายนี้', 'empty')];
      const S = { waiting: 'รอตรวจ', confirmed: 'ยืนยันแล้ว', returned: 'ส่งกลับแล้ว' }, done = T.filter((t) => t.status !== 'waiting').length;
      return [E('p', 'ตอบแล้ว ' + done + ' จาก ' + T.length + ' เรื่อง · คำตอบเป็นบันทึกของฝ่าย ไม่ปลด Hold ไม่เผยแพร่เมนู และไม่เปลี่ยนสิทธิ์ใคร', 'note'), ...T.map((t) => {
        const c = card(t.title, E('span', S[t.status], 'bdg s-' + { waiting: 'hold', confirmed: 'published', returned: 'suspended' }[t.status])); c.dataset.id = t.id;
        for (const [k, v] of [['คำถาม', t.why], ['มีอยู่ตอนนี้', t.old], ['ข้อมูลที่ฝ่ายส่งมา', t.new], ['หลักฐาน', t.evidence], ['ผลต่อเมนู', t.impact], ['หมายเหตุ', t.policy], ['ตอบล่าสุด', t.by ? t.by + ' · ' + when(t.at) : null]]) if (v) { const r = E('div', null, 'kv'); r.append(E('span', k), E('p', v)); c.append(r); }
        const l = E('label', null, 'fld'); l.append(E('span', t.status === 'waiting' ? 'เหตุผล (บังคับเมื่อส่งกลับ)' : 'เหตุผลที่เปลี่ยนคำตอบ (บังคับ)'), E('textarea', null, 'inp', { 'data-r': t.id, maxlength: 500, rows: 2 })); c.append(l, acts(W('ยืนยันว่าถูกต้อง', 'yes', 'btn pri', { 'data-k': t.id, 'data-w': canWrite && t.status !== 'confirmed' ? 'on' : 'off' }), W('ส่งกลับให้แก้', 'no', 'btn', { 'data-k': t.id, 'data-w': canWrite && t.status !== 'returned' ? 'on' : 'off' }))); return c; })];
    }
    async function answer(id, action) {
      const t = extra.T.find((x) => x.id === id), r = box.querySelector(`[data-r="${id}"]`).value.trim();
      if ((action === 'return' || t.status !== 'waiting') && [...r].length < 5) { say('กรุณาระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); return box.querySelector(`[data-r="${id}"]`).focus(); }
      const j = await write('topic', { p_id: t.id, p_rev: t.rev, p_digest: t.digest, p_srev: t.srev, p_key: crypto.randomUUID(), p_action: action, p_reason: r || null }), m = err.textContent; if (j) o.toast('บันทึกคำตอบแล้ว'); await show(); if (!j) say(m);
    }

    async function pre() {
      if (!L || L.dept !== dept) { if (!(await apps())) return null; L.dept = dept; }
      const many = {}; for (const a of L.apps) if (!locked(a) && (edits[a.id] || a.draft)) many[a.id] = now(a);
      const j = await read('preview', { p_dept: dept, p_group: group, p_many: many }); if (!j) return null;
      const fl = E('div', null, 'fl', { role: 'group', 'aria-label': 'กลุ่มผู้ใช้' }); for (const g of GR) fl.append(B(GN[g], 'grp', 'd-all', { 'data-k': g, 'aria-pressed': String(g === group) }));
      const G = (l) => { if (!l.length) return E('p', 'ไม่มีเมนู', 'empty'); const g = E('div', null, 'grid'); for (const a of l) { const t = E('div', null, 'tile d-' + dept), i = E('span', null, 'ic'); i.append(o.svg(a.icon)); t.append(i, E('span', a.label, 'lb')); g.append(t); } return g; };
      return [fl, E('p', 'ตัวอย่างของฝ่าย' + DN[dept] + ' ตามร่างล่าสุดและที่กำลังแก้ไข (ยังไม่เผยแพร่) · ผู้ใช้จริงอาจเห็นน้อยกว่านี้ตามสิทธิ์รายคน · เมนูที่รอยืนยันไม่แสดง', 'note'), card('หน้าแรก', j.home.length + ' เมนู', G(j.home)), card('แอปทั้งหมด', j.apps.length + ' เมนู', G(j.apps))];
    }
    async function log(before) {
      const out = []; if (canAdmin) { if (!L || L.dept !== dept) { if (!(await apps())) return null; L.dept = dept; } const l = await read('log', { p_dept: dept, p_limit: 50, ...(before ? { p_before: before } : {}) }); if (!l) return null; const nm = new Map(L.apps.map((a) => [a.id, a.src_label])), c = card('ประวัติเมนู'); const now = new Map(); if (chief && !before) for (const x of l) if (/^(publish|unpublish)$/.test(x.action) && !now.has(x.app_id)) now.set(x.app_id, x.id); if (chief) c.append(E('p', 'ย้อนไปสถานะนี้ = เมนูกลับไปเปิดหรือปิดแบบรายการนั้นทันที โดยยังตรวจ Hold และสิทธิ์จากฝ่ายเหมือนเดิม', 'note')); for (const x of l) c.append(line({ ...x, label: nm.get(x.app_id) }, chief && /^(publish|unpublish)$/.test(x.action) && now.get(x.app_id) !== x.id && nm.has(x.app_id) ? W('ย้อนไปสถานะนี้', 'logback', 'lk', { 'data-k': String(x.id), 'data-a': x.app_id }) : null)); if (!l.length) c.append(E('p', 'ไม่มีรายการ', 'empty')); if (l.length === 50) c.append(acts(B('ก่อนหน้านี้', 'older', 'btn', { 'data-k': String(l[49].id) }))); out.push(c); }
      if (canConfirm && own()) { const l = await read('topic_log', { p_dept: dept }); if (!l) return null; const c = card('ประวัติการยืนยันข้อมูลฝ่าย'); for (const x of l) c.append(line({ ...x, label: x.topic })); if (!l.length) c.append(E('p', 'ไม่มีรายการ', 'empty')); out.push(c); } return out;
    }

    const press = (b) => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); }, pick = (d) => { dept = d; L = null; pn = null; fm = null; edits = {}; picked.clear(); sel.clear(); rv = null; opened.clear(); reason = ''; stF = ''; };
    const leave = async () => !nEdit() || (await UI.confirm('มีการแก้ไขที่ยังไม่บันทึก ' + nEdit() + ' เมนู ทิ้งการแก้ไขหรือไม่?', { ok: 'ทิ้งการแก้ไข', cancel: 'อยู่ต่อ', tone: 'warn' }));
    const DO = {
      tab: (b) => { tab = b.dataset.k; pn = null; rv = null; fm = null; show(); }, ...swDo, ...formDo, mv: (b) => move(L.apps.find((a) => a.id === b.closest('[data-id]').dataset.id), Number(b.dataset.k), `[data-adm=mv][data-k="${b.dataset.k}"]`),
      exp: (b) => { const id = b.closest('[data-id]').dataset.id, on = !opened.has(id); on ? opened.add(id) : opened.delete(id); b.closest('.mrow').classList.toggle('up', on); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? '▴' : '▾'; },
      godept: async (b) => { if (b.dataset.d !== dept) { if (!(await leave())) return; pick(b.dataset.d); } tab = b.dataset.k; stF = b.dataset.s || ''; show(); }, ...whoDo,
      pvg: (b) => { pv.group = b.dataset.k; pv.role = null; show(); }, pvr: (b) => { pv.role = b.dataset.k; show(); }, pvs: (b) => { pv.size = b.dataset.k; press(b); frame(); }, pvv: (b) => { pv.view = b.dataset.k; press(b); frame(); }, pvd: (b) => { pv.draft = b.dataset.k === '1'; press(b); frame(); }, st: (b) => { stF = b.dataset.k; tab = 'menu'; show(); }, grp: (b) => { group = b.dataset.k; show(); }, save, publish, renew, ask: askFile,
      older: async (b) => { const k = await log(b.dataset.k); if (k) body.replaceChildren(...k); }, undo: () => { edits = {}; say(''); paint(true); }, one: (b) => { gen++; extra = { one: b.dataset.id }; say(''); one(b.dataset.id).then((k) => { if (k) { body.replaceChildren(...k); lock(); } }); }, back: () => { L = null; show(); },
      pickall: () => { const l = shown().filter((a) => !locked(a)); const all = l.every((a) => picked.has(a.id)); for (const a of l) all ? picked.delete(a.id) : picked.add(a.id); paint(true); },
      apply: () => { const g = box.querySelector('[data-b=g]').value, v = box.querySelector('[data-b=v]').value; let skip = 0; for (const a of L.apps) if (picked.has(a.id)) open(a, g) ? edit(a, g, v) : skip++; say(skip ? skip + ' เมนูไม่ได้เปิดให้กลุ่ม' + GN[g] + ' จึงไม่เปลี่ยน' : ''); paint(true); },
      osave: async () => { if (!okReason()) return; const a = extra.a, v = (k) => box.querySelector(`[data-o=${k}]`).value.trim(), s = { ...base(a), label: v('label'), icon: v('icon'), starts_at: toZone(v('starts_at')), ends_at: toZone(v('ends_at')) }; if (await write('draft', { p_id: a.id, p_settings: s, p_reason: why2(), p_expected: a.revision, p_audience: false })) { o.toast('บันทึกร่างแล้ว ยังไม่แสดงจนกว่าจะเผยแพร่'); L = null; DO.one({ dataset: { id: a.id } }); } },
      ostop: async () => { if (!okReason() || !(await UI.confirm('หยุดแสดงเมนูนี้กับทุกคนทันที? (การตั้งค่ายังอยู่)', { ok: 'หยุดแสดง', cancel: 'ยกเลิก', tone: 'warn' })) || dead) return; const a = extra.a; if (await write('unpublish', { p_id: a.id, p_reason: why2(), p_expected: a.revision })) { o.toast('หยุดแสดงแล้ว'); L = null; DO.one({ dataset: { id: a.id } }); } },
      osusp: async () => { const a = extra.a; if (reason.trim().length < 5) { say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); return; } if (await write('suspend', { p_id: a.id, p_on: a.state !== 'suspended', p_reason: reason.trim(), p_expected: a.revision })) { o.toast('บันทึกแล้ว'); L = null; DO.one({ dataset: { id: a.id } }); } },
      restore: async (b) => { if (!okReason()) return; const a = extra.a; if (await write('restore', { p_log_id: Number(b.dataset.k), p_reason: why2(), p_expected: a.revision })) { o.toast('ใส่กลับเป็นร่างแล้ว ยังไม่เผยแพร่'); L = null; DO.one({ dataset: { id: a.id } }); } },
      unhold: async () => { const ids = [...box.querySelectorAll('[data-h]:checked')].map((i) => i.dataset.h); if (!ids.length) return say('เลือกเมนูที่จะยืนยัน'); if (b2 && !okReason('hold')) return; const j = await write('hold_confirm', { p_ids: ids, p_note: b2 ? why2('hold') : null }); if (j) o.toast('ปลดแล้ว ' + j.confirmed.length + ' เมนู ยังไม่เผยแพร่'); L = null; const m = err.textContent; await show(); if (!j) say(m); },
      wt: (b) => press2(b.dataset.k), yes: (b) => answer(b.dataset.k, 'confirm'), no: (b) => answer(b.dataset.k, 'return'),
      src_undo: async (b) => { if (!okReason('sync')) return; if (!(await UI.confirm('เตรียมรายการชุดก่อนการรับครั้งล่าสุดมาให้ตรวจ ยังไม่เปลี่ยนเมนูจนกว่าจะกดรับ · สิทธิ์จะไม่กว้างกว่าที่ฝ่ายกำหนดตอนนี้', { title: 'ย้อนกลับรายการ', ok: 'เตรียมรายการ', cancel: 'ยกเลิก' })) || dead) return; if (await write('source_undo', { p_dept: dept, p_last: Number(b.dataset.k), ...(has2 ? { p_reason: why2('sync') } : {}) })) { L = null; await show(); o.toast('เตรียมชุดก่อนหน้าแล้ว ตรวจแล้วกดรับ'); } },
      sync: async () => { const { d, m } = extra; if (!d.new.length && !d.changed.length && !d.roles_changed.length && !box.querySelector('[data-gone]:checked')) return say('ติ๊กเมนูที่จะซ่อนก่อน'); if (!okReason('sync')) return; if (await write('sync', { p_dept: dept, p_snapshot: m.rev, p_digest: m.digest, p_channel: m.channel, p_expected: d.source_revision, p_remove: [...box.querySelectorAll('[data-gone]:checked')].map((i) => i.dataset.gone), ...(has2 ? { p_reason: why2('sync') } : {}) })) { o.toast('รับรายการแล้ว'); L = null; show(); } },
      kill: async () => { if (!(await UI.confirm('หยุดหน้าเมนูใหม่ของทั้งโรงเรียน ทุกคนจะกลับไปใช้หน้าเดิม และเปิดกลับจากหน้านี้ไม่ได้', { title: 'หยุดหน้าเมนูใหม่', ok: 'หยุดทันที', cancel: 'ยกเลิก', tone: 'danger' })) || dead) return; if (await write('kill', {})) o.today(); },
    };
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-adm]'); if (b && !b.disabled && !busy) DO[b.dataset.adm](b); }, { signal: off.signal });
    box.addEventListener('input', (e) => { const f = e.target.dataset.f; if (f === 'find') { find = e.target.value; tab === 'sw' ? paintSw() : paint(true); } else if (f === 'reason') reason = e.target.value; }, { signal: off.signal });
    box.addEventListener('change', async (e) => {
      const i = e.target, f = i.dataset.f, id = i.closest('[data-id]')?.dataset.id, a = L?.apps.find((x) => x.id === id);
      if (f === 'dept') { const d = i.value; if (await leave()) { pick(d); if (tab === 'all' || tab === 'preall') tab = 'over'; show(); } else i.value = dept; } else if (f === 'st') { stF = e.target.value; tab === 'sw' ? paintSw() : paint(true); }
      else if (f === 'bks') { i.checked ? sel.add(id) : sel.delete(id); i.closest('.swr').classList.toggle('on', i.checked); countBk(); } else if (f === 'bkm') { for (const x of shownSw().filter(canEdit)) i.checked ? sel.add(x.id) : sel.delete(x.id); paintSw(); } else if (f === 'bkg') { i.checked ? bk.g.add(i.dataset.v) : bk.g.delete(i.dataset.v); countBk(); } else if (f === 'bkto') bk.to = i.value;
      else if (f === 'preset') box.querySelector('[data-other]').hidden = i.value !== '';
      else if (f === 'pick') { e.target.checked ? picked.add(id) : picked.delete(id); paint(); }
      else if (a && (f === 'sort' || GR.includes(f))) { if (f === 'sort') { const n = Math.floor(Number(e.target.value)); if (!(n >= 0 && n <= 9999) || e.target.value === '') { e.target.value = now(a).sort ?? 9999; return say('ลำดับต้องเป็น 0–9999'); } edit(a, f, n); } else edit(a, f, e.target.value); e.target.closest('.mrow').classList.toggle('ed', !!edits[a.id]); paint(); }
    }, { signal: off.signal });
    box.addEventListener('keydown', (e) => { const r = e.altKey && /^Arrow(Up|Down)$/.test(e.key) && e.target.closest('.mrow'); if (!r || busy) return; e.preventDefault(); const t = e.target.dataset, sel = t.f ? `[data-f=${t.f}]` : `[data-adm=${t.adm}]` + (t.adm === 'mv' ? `[data-k="${t.k}"]` : ''); move(L.apps.find((a) => a.id === r.dataset.id), e.key === 'ArrowUp' ? -1 : 1, sel); }, { signal: off.signal });
    window.addEventListener('beforeunload', (e) => { if (nEdit()) e.preventDefault(); }, { signal: off.signal });
    show();
    return Object.assign(() => { dead = true; clearTimeout(watchT); gen++; off.abort(); unbar(); L = null; edits = {}; extra = null; box.replaceChildren(); }, { dirty: () => nEdit() > 0 });
  }
  window.TKAdmin = { mount };
})();
