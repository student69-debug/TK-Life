/* TK Life · the ONE menu management page (RC, 27 Dec 2026). Loaded only when a manager opens it from "ฉัน" on the menu page.
   A department admin sees and changes only their own department; a platform admin may act for a department with a reason. All of
   that is decided in the database (hub_own_dept / hub_admin / hub_dept_right) on every read and write: this page only shows it.
   Saving = draft → preview → publish by hand. Nothing here lifts a Hold without evidence, publishes by itself or answers for a
   department. A write is sent once; when it fails the person looks again and decides (never re-sent). */
(() => {
  const GR = ['student', 'teacher', 'executive', 'staff'], GN = { student: 'นักเรียน', teacher: 'ครู', executive: 'ผู้บริหาร', staff: 'เจ้าหน้าที่' };
  const LV = { FEATURED: 'หน้าแรก', ALL_APPS: 'แอปทั้งหมด', DEPARTMENT_ONLY: 'ไม่แสดง' }, DN = { academic: 'วิชาการ', life: 'กิจการนักเรียน', hr: 'บริหารงานบุคคล', general: 'บริหารทั่วไป' };
  const ST = { new: 'ใหม่', draft: 'มีร่างรอเผยแพร่', published: 'เผยแพร่อยู่', unpublished: 'หยุดแสดง', suspended: 'ถูกระงับ', hold: 'รอยืนยัน (Hold)', gone: 'ฝ่ายยกเลิกแล้ว' };
  const ACTN = { src: 'รับรายการจากเว็บฝ่าย', src_undo: 'ย้อนกลับรายการ', sync_new: 'เมนูใหม่จากฝ่าย', sync_update: 'ฝ่ายแก้ข้อมูล', sync_missing: 'ฝ่ายยกเลิก', sync_back: 'กลับมาอีกครั้ง', draft: 'บันทึกร่าง', publish: 'เผยแพร่', unpublish: 'หยุดแสดง', suspend: 'ระงับ', unsuspend: 'ยกเลิกระงับ', restore: 'คืนค่าเป็นร่าง', legacy: 'นำเข้า', confirm: 'ยืนยัน', delegate: 'มอบหมายผู้ดูแล', dept: 'ข้อมูลฝ่าย', hold: 'พักรอยืนยัน', unhold: 'ปลด Hold', return: 'ส่งกลับ', change: 'เปลี่ยนคำตอบ', changed: 'ข้อมูลใหม่ ต้องตรวจอีกครั้ง' };
  const E = (t, x, c, a) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; for (const k in a || {}) a[k] === true ? e.setAttribute(k, '') : a[k] != null && a[k] !== false && e.setAttribute(k, a[k]); return e; };
  const B = (t, act, c = 'btn', a) => E('button', t, c, { type: 'button', 'data-adm': act, ...a });
  const when = (t) => (t ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t)) : '');
  const status = (a) => (a.state === 'suspended' ? 'suspended' : a.src_missing_at ? 'gone' : a.hold ? 'hold' : a.state === 'new' ? 'new' : a.draft ? 'draft' : a.state);
  // datetime-local is the school's clock (Bangkok, no daylight saving) whatever the device says
  const toLocal = (t) => (t ? new Date(new Date(t).getTime() + 7 * 3600e3).toISOString().slice(0, 16) : ''), toZone = (v) => (v ? v + ':00+07:00' : null);

  function mount(box, o) {
    const TK = o.tk, rel = o.rel, acc = o.access, off = new AbortController(), aud = acc.audience || {};
    const canAdmin = rel.admin && acc.admin, canConfirm = rel.confirmation && acc.confirmation && acc.depts.length > 0, canWrite = rel.writes && acc.writes;
    const depts = canAdmin && acc.platform ? Object.keys(DN) : acc.depts;
    const TABS = [canAdmin && ['over', 'ภาพรวม'], canAdmin && ['menu', 'เมนู'], canAdmin && ['hold', 'รอยืนยัน (Hold)'], canConfirm && ['topic', 'ยืนยันข้อมูลฝ่าย'], canAdmin && ['pre', 'ตัวอย่าง'], ['log', 'ประวัติ']].filter(Boolean);
    let dead = false, dept = depts.includes(acc.depts[0]) ? acc.depts[0] : depts[0], tab = TABS[0][0], L = null, edits = {}, picked = new Set(), find = '', stF = '', group = 'teacher', busy = false, gen = 0, reason = '', extra = null;
    const body = E('div', null, 'adm-body'), err = E('p', null, 'err', { role: 'alert', hidden: true }), own = () => acc.depts.includes(dept);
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
      say(!r ? 'ไม่ได้รับคำตอบจากระบบ ยังไม่ทราบว่าบันทึกแล้วหรือไม่ กรุณาดูข้อมูลล่าสุดก่อนทำซ้ำ' : why(r) + (r.status === 409 ? ' · ยังไม่ได้บันทึก' : '')); return null;
    }
    const lock = () => box.querySelectorAll('[data-w]').forEach((b) => { b.disabled = busy || b.dataset.w === 'off'; });
    // a platform admin acting for another department must say why (the database refuses otherwise)
    const needReason = () => !own();
    const okReason = () => { if (!needReason() || reason.trim().length >= 5) return true; say('ทำแทนฝ่ายต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); box.querySelector('[data-f=reason]')?.focus(); return false; };
    const why2 = () => (needReason() ? reason.trim() : null);
    const reasonBox = () => { const l = E('label', null, 'fld'); l.append(E('span', 'ทำแทนฝ่าย' + DN[dept] + ' · เหตุผล (บังคับ บันทึกในประวัติ)')); const i = E('input', null, 'inp', { 'data-f': 'reason', maxlength: 200 }); i.value = reason; l.append(i); return l; };

    const base = (a) => { const { src_fp, ...b } = a.draft || a.pub || { label: a.src_label, icon: a.src_icon, sort: 9999, vis: Object.fromEntries(GR.map((g) => [g, 'DEPARTMENT_ONLY'])) }; return { ...b, route: a.src_route }; };
    const open = (a, g) => { const r = Array.isArray(base(a).roles) ? base(a).roles : a.src_roles; return !r || (aud[g] || []).some((x) => r.includes(x)); };
    const now = (a) => { const b = base(a), e = edits[a.id] || {}; return { ...b, ...(e.sort != null ? { sort: e.sort } : {}), vis: { ...b.vis, ...e.vis } }; };
    const locked = (a) => a.hold || a.state === 'suspended' || a.src_missing_at;
    const nEdit = () => Object.keys(edits).length;
    function edit(a, f, v) { const b = base(a), e = { ...edits[a.id], vis: { ...(edits[a.id] || {}).vis } }; if (f === 'sort') { e.sort = v; if (v === b.sort) delete e.sort; } else { e.vis[f] = v; if (v === b.vis[f]) delete e.vis[f]; } if (e.sort == null && !Object.keys(e.vis).length) delete edits[a.id]; else edits[a.id] = e; }

    async function apps() { const j = await read('apps', { p_dept: dept }); if (j) { L = j; picked = new Set([...picked].filter((id) => j.apps.some((a) => a.id === id))); } return j; }
    function shell() {
      const h = E('div', null, 'adm-h'), s = E('select', null, 'inp', { 'data-f': 'dept', 'aria-label': 'ฝ่าย' }), t = E('div', null, 'fl', { role: 'tablist', 'aria-label': 'ส่วนของหน้าจัดการ' });
      for (const d of depts) s.append(E('option', DN[d] + (acc.depts.includes(d) ? '' : ' (ทำแทน)'), null, { value: d })); s.value = dept;
      h.append(E('h1', 'จัดการเมนู', 'vt'), s); for (const [k, n] of TABS) t.append(B(n, 'tab', 'd-all', { role: 'tab', 'data-k': k, 'aria-pressed': String(k === tab), 'aria-selected': String(k === tab) }));
      box.replaceChildren(h, t, err, body); if (!canWrite) body.before(E('p', 'ตอนนี้เปิดให้ดูอย่างเดียว ยังไม่เปิดให้บันทึก', 'note'));
    }
    async function show() {
      gen++; extra = null; say(''); shell(); body.replaceChildren(E('p', 'กำลังโหลด…', 'loading'));
      const f = { over, menu, hold, topic, pre, log }[tab]; const kids = await f(); body.replaceChildren(...(kids || [])); lock();
    }
    const card = (t, side, ...k) => { const c = E('section', null, 'card'), h = E('h2', t); if (side) h.append(typeof side === 'string' ? E('small', side) : side); c.append(h, ...k); return c; };
    const acts = (...k) => { const d = E('div', null, 'acts'); d.append(...k.filter(Boolean)); return d; };
    const W = (t, act, c, a) => B(t, act, c, { 'data-w': canWrite ? 'on' : 'off', ...a });

    async function over() {
      if (!(await apps())) return null;
      const n = {}; for (const a of L.apps) { const s = status(a); n[s] = (n[s] || 0) + 1; }
      const g = E('div', null, 'nums'); for (const [k, v] of [['', L.apps.length], ...Object.keys(ST).filter((s) => n[s]).map((s) => [s, n[s]])]) { const b = B(null, 'st', 'num', { 'data-k': k }); b.append(E('b', String(v)), E('span', k ? ST[k] : 'เมนูทั้งหมด')); g.append(b); }
      const out = [card('เมนูของฝ่าย' + DN[dept], null, g, E('p', 'เมนูแสดงบนหน้าแรกเมื่อเผยแพร่แล้วเท่านั้น และผู้ใช้ต้องมีสิทธิ์ในเว็บของฝ่ายอยู่แล้ว การตั้งค่าที่นี่ไม่เพิ่มสิทธิ์ให้ใคร', 'note'))];
      if (rel.sync && acc.sync) { const d = await read('diff', { p_dept: dept }), m = d && d.snapshot && (await read('meta', { p_dept: dept })), h = d && (await read('past', { p_dept: dept })); if (d && h) out.push(syncCard(d, m, h)); }
      if (acc.platform) out.push(card('หยุดหน้าเมนูใหม่ทั้งโรงเรียน (Kill Switch)', null, E('p', 'ทุกคนกลับไปใช้หน้าเดิมเมื่อหน้านี้ตรวจข้อมูลครั้งถัดไป ข้อมูลเมนูไม่หาย เปิดกลับได้โดยผู้ดูแลฐานข้อมูลเท่านั้น', 'note'), acts(W('หยุดหน้าเมนูใหม่', 'kill', 'btn dng'))));
      return out;
    }
    // what the department's own site says now against the registry. Reading and comparing change nothing; accepting is one press by the
    // department's own admin, and new or returning menus still wait to be published
    const RN = { teacher: 'ครู', admin: 'ผู้ดูแลระบบ', grade_head: 'หัวหน้าระดับ', executive: 'ผู้บริหาร', parent: 'นักเรียน / ผู้ปกครอง', inspector: 'สารวัตร', intern: 'ฝึกประสบการณ์', security: 'รปภ.', counselor: 'แนะแนว' }, rn = (l) => (l ? l.map((r) => RN[r] || r).join(', ') || '-' : 'ไม่ได้ระบุ');
    function changes(a, i) {
      const out = [], f = (t, x, y) => { if ((x ?? '') !== (y ?? '')) out.push(t + ': ' + (x || '-') + ' → ' + (y || '-')); }, x = a.src_roles, y = i.roles || null;
      f('ชื่อ', a.src_label, i.label); f('ไอคอน', a.src_icon, i.icon); f('เส้นทาง', '#/' + a.src_route, '#/' + i.route); f('สวิตช์แอป', a.src_app, i.app); f('คำค้น', a.src_words, (i.words || '').slice(0, 200)); if (a.src_missing_at) out.push('กลับมาอีกครั้ง ต้องเผยแพร่ใหม่');
      if (!x || !y) { if (x || y) out.push('สิทธิ์: ' + rn(x) + ' → ' + rn(y)); } else { const add = y.filter((r) => !x.includes(r)), cut = x.filter((r) => !y.includes(r)); if (add.length) out.push('เพิ่มสิทธิ์: ' + rn(add) + ' (ยังไม่เปิดให้จนกว่าจะบันทึกร่างและเผยแพร่)'); if (cut.length) out.push('ลดสิทธิ์: ' + rn(cut) + ' (มีผลทันทีที่รับ)'); }
      return out;
    }
    function syncCard(d, m, past) {
      const n = d.snapshot ? d.new.length + d.changed.length + d.roles_changed.length + d.missing.length : 0, c = card('รายการจากเว็บฝ่าย', d.snapshot ? (m.channel === 'undo' ? 'ชุดก่อนหน้า (ย้อนกลับ) · ' : 'ได้รับเมื่อ ') + when(d.snapshot.received_at) : null), w = (x) => (canWrite && own() && x ? 'on' : 'off'); extra = { d, m, past };
      const line2 = (t, s, l, k) => { const r = E('label', null, 'logr'), x = E('div'); if (k) r.append(E('input', null, null, { type: 'checkbox', 'data-gone': k })); x.append(E('b', t + ' · ' + s)); for (const v of l) x.append(E('small', v)); r.append(x); c.append(r); }, by = new Map((d.items || []).map((i) => [i.id, i])), of = (k) => L.apps.find((a) => a.app_key === k);
      if (n) {
        c.append(E('p', 'เพิ่มใหม่ ' + d.new.length + ' · แก้ไข ' + (d.changed.length + d.roles_changed.length) + ' · ยกเลิก ' + d.missing.length + ' · เหมือนเดิม ' + d.unchanged.length + ' เมนู', 'note'));
        for (const k of d.new) { const i = by.get(k); line2('เพิ่มใหม่', i.label, ['#/' + i.route, 'สิทธิ์: ' + rn(i.roles)]); }
        for (const k of [...d.roles_changed, ...d.changed]) line2('แก้ไข', by.get(k).label, changes(of(k), by.get(k)));
        for (const k of d.missing) line2('ยกเลิก', of(k).src_label, ['ติ๊กเพื่อซ่อนเมนูนี้ ไม่ติ๊ก = ยังแสดงตามเดิม'], k);
      } else if (d.snapshot && !d.problems.length) c.append(E('p', 'ตรงกับทะเบียนแล้ว ไม่มีรายการที่ต้องรับ', 'empty'));
      for (const p of d.problems || []) c.append(E('p', 'รับไม่ได้ ให้ฝ่ายแก้ไฟล์ก่อน · ' + p.id + ': ' + p.why, 'note'));
      c.append(E('p', own() ? 'รับแล้วเมนูใหม่ยังไม่เผยแพร่ และเมนูที่รอยืนยันยังรออยู่' : 'รับรายการแทนฝ่ายไม่ได้ ต้องเป็นผู้ดูแลของฝ่ายนี้', 'note'), acts(W('ตรวจไฟล์จากเว็บฝ่าย', 'ask', 'btn', { 'data-w': w(true) }), n ? W('รับรายการนี้', 'sync', 'btn pri', { 'data-w': w(!d.problems.length) }) : null));
      for (const [i, h] of (past || []).slice(0, 5).entries()) { const r = h.result; c.append(line({ action: h.channel === 'undo' ? 'src_undo' : 'src', at: h.at, by_name: h.by_name, label: `เพิ่ม ${r.added} แก้ ${r.updated} ยกเลิก ${r.missing} กลับมา ${r.back}` }, i || !own() ? null : W('ย้อนกลับ', 'src_undo', 'lk', { 'data-k': String(h.id), 'data-w': w(true) }))); }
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

    const shown = () => { const t = find.trim().toLowerCase(); return L.apps.filter((a) => (!stF || status(a) === stF) && (!t || (now(a).label + ' ' + a.app_key + ' ' + a.src_route).toLowerCase().includes(t))).sort((x, y) => (now(x).sort ?? 9999) - (now(y).sort ?? 9999) || x.app_key.localeCompare(y.app_key)); };
    function row(a) {
      const r = E('div', null, 'mrow' + (edits[a.id] ? ' ed' : ''), { 'data-id': a.id }), n = now(a), lk = !!locked(a) || !canWrite, s = status(a), hd = E('div', null, 'mh'), p = E('label', null, 'pick'), c = E('input', null, null, { type: 'checkbox', 'data-f': 'pick', 'aria-label': 'เลือก ' + n.label }); c.checked = picked.has(a.id); c.disabled = lk; p.append(c);
      const nm = E('div', null, 'mn'); nm.append(E('b', n.label), E('small', dept + '.' + a.app_key), E('span', ST[s], 'bdg s-' + s)); if (a.hold) nm.append(E('small', a.hold)); if (a.stale) nm.append(E('small', 'สิทธิ์จากฝ่ายเปลี่ยนแล้ว ต้องบันทึกร่างใหม่ก่อนเผยแพร่')); if (a.state === 'suspended') nm.append(E('small', a.suspended_reason || ''));
      hd.append(p, nm, B('แก้ไข', 'one', 'lk', { 'data-id': a.id })); r.append(hd); const f = E('div', null, 'mg');
      const so = E('label', null, 'fld'); so.append(E('span', 'ลำดับ')); const si = E('input', null, 'inp', { type: 'number', min: 0, max: 9999, inputmode: 'numeric', 'data-f': 'sort' }); si.value = n.sort ?? 9999; si.disabled = lk; so.append(si); f.append(so);
      for (const g of GR) { const l = E('label', null, 'fld'), i = E('select', null, 'inp', { 'data-f': g }), ok = open(a, g); l.append(E('span', GN[g])); for (const v in LV) i.append(E('option', LV[v], null, { value: v })); i.value = ok ? n.vis[g] : 'DEPARTMENT_ONLY'; i.disabled = lk || !ok; if (!ok) l.title = i.title = 'ฝ่ายไม่ได้เปิดเมนูนี้ให้กลุ่มนี้'; l.append(i); f.append(l); }
      r.append(f); return r;
    }
    async function menu() {
      if (extra?.one) return one(extra.one);
      if (!L || L.dept !== dept) { if (!(await apps())) return null; L.dept = dept; }
      const t = E('div', null, 'tools'), i = E('input', null, 'inp', { type: 'search', 'data-f': 'find', placeholder: 'ค้นหาชื่อเมนู', 'aria-label': 'ค้นหาชื่อเมนู' }), s = E('select', null, 'inp', { 'data-f': 'st', 'aria-label': 'สถานะ' }); i.value = find; s.append(E('option', 'ทุกสถานะ', null, { value: '' })); for (const k in ST) s.append(E('option', ST[k], null, { value: k })); s.value = stF; t.append(i, s, B('เลือกทั้งหมดที่แสดง', 'pickall'));
      const m = E('div', null, 'tools bulk', { 'data-bulk': '' }), g = E('select', null, 'inp', { 'data-b': 'g', 'aria-label': 'กลุ่ม' }), v = E('select', null, 'inp', { 'data-b': 'v', 'aria-label': 'การแสดงผล' }); for (const k of GR) g.append(E('option', GN[k], null, { value: k })); for (const k in LV) v.append(E('option', LV[k], null, { value: k })); m.append(E('span', '', null, { 'data-n': '' }), g, v, B('ใช้กับที่เลือก', 'apply'));
      const list = E('div', null, 'mlist', { id: 'mlist' }), bar = E('div', null, 'sbar'); bar.append(E('span', '', null, { 'data-state': '', role: 'status' })); if (needReason()) bar.append(reasonBox());
      bar.append(acts(B('ยกเลิกการแก้', 'undo', 'btn', { 'data-w': 'on' }), W('', 'renew', 'btn', { hidden: true }), W('บันทึกร่าง', 'save', 'btn'), W('เผยแพร่', 'publish', 'btn pri'))); const out = [t, m, list, bar]; setTimeout(() => paint(true)); return out;
    }
    const ready = () => L.apps.filter((a) => !locked(a) && !edits[a.id] && a.draft && !a.stale && (!picked.size || picked.has(a.id)));
    // drafts saved before the department changed its rights: saved again together, after the person has seen who will get each menu
    const old = () => L.apps.filter((a) => a.stale && !edits[a.id] && (!picked.size || picked.has(a.id)));
    function paint(rows) {
      const l = box.querySelector('#mlist'); if (!l || dead) return;
      if (rows) { const s = shown(); l.replaceChildren(...(s.length ? s.map(row) : [E('p', 'ไม่พบเมนู', 'empty')])); }
      const n = nEdit(), r = ready().length; box.querySelector('[data-state]').textContent = n ? 'แก้ไข ' + n + ' เมนู ยังไม่บันทึก' : r ? 'มีร่างพร้อมเผยแพร่ ' + r + ' เมนู' + (picked.size ? ' (จากที่เลือก)' : '') : 'ไม่มีการแก้ไข';
      const b = box.querySelector('[data-bulk]'); b.hidden = !picked.size; b.querySelector('[data-n]').textContent = 'เลือก ' + picked.size + ' เมนู'; if (!busy) lock();
      const sv = box.querySelector('[data-adm=save]'), pb = box.querySelector('[data-adm=publish]'); sv.disabled ||= !n; pb.disabled ||= !!n || !r; const rb = box.querySelector('[data-adm=renew]'), ol = old().length; rb.hidden = !ol; rb.textContent = 'บันทึกร่างที่หมดอายุ (' + ol + ')'; rb.disabled ||= !!n; box.querySelector('[data-adm=undo]').disabled ||= !n;
    }
    // each menu answers for itself: saved rows are updated, refused ones keep the edit and are named
    function results(res) { const bad = []; if (!Array.isArray(res)) res = []; for (const x of res) { const i = L.apps.findIndex((a) => a.id === x.id); if (x.ok && i >= 0) { L.apps[i] = x.app; delete edits[x.id]; picked.delete(x.id); } else bad.push(x.message); } if (bad.length) say('ไม่สำเร็จ ' + bad.length + ' เมนู · ' + bad.slice(0, 5).join(' · ') + (bad.length > 5 ? ' …' : '')); return res.length - bad.length; }
    async function save() {
      if (!nEdit() || !okReason()) return; const items = Object.entries(edits).map(([id, e]) => ({ id, expected: L.apps.find((a) => a.id === id).revision, ...(e.sort != null ? { sort: e.sort } : {}), ...(Object.keys(e.vis).length ? { vis: e.vis } : {}) }));
      const j = await write('bulk', { p_action: 'draft', p_items: items, p_reason: why2() }); if (!j) return after(); const n = results(j.results); if (n) o.toast('บันทึกร่างแล้ว ' + n + ' เมนู ยังไม่แสดงจนกว่าจะเผยแพร่'); paint(true);
    }
    // the answer never came: show what the database has now (the edits stay on the page until the person decides)
    async function after() { if (tab === 'menu' && !extra?.one) { const m = err.textContent; await apps(); L.dept = dept; say(m); paint(true); } }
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
      const n = base(a), c = card(n.label, dept + '.' + a.app_key), F = (t, k, v, x) => { const l = E('label', null, 'fld'), i = E('input', null, 'inp', { 'data-o': k, ...x }); i.value = v ?? ''; i.disabled = !!locked(a) || !canWrite; l.append(E('span', t), i); return l; };
      c.append(E('p', (a.state === 'published' ? 'กำลังแสดงกับผู้ใช้' : 'ไม่แสดงกับผู้ใช้') + ' · ' + ST[status(a)] + (a.hold ? ' · ' + a.hold : '') + ' · เส้นทาง #/' + a.src_route + ' (แก้ที่เว็บของฝ่าย)', 'note'), F('ชื่อที่แสดง (ไม่เกิน 40 ตัวอักษร)', 'label', n.label, { maxlength: 40 }), F('ชื่อไอคอน (lucide)', 'icon', n.icon, { maxlength: 40 }), F('เริ่มแสดง (ไม่บังคับ)', 'starts_at', toLocal(n.starts_at), { type: 'datetime-local' }), F('สิ้นสุด (ไม่บังคับ)', 'ends_at', toLocal(n.ends_at), { type: 'datetime-local' }));
      if (needReason() || acc.platform) c.append(reasonBox());
      const w = (x) => (canWrite && x ? 'on' : 'off'); c.append(acts(B('กลับ', 'back'), W('บันทึกร่าง', 'osave', 'btn pri', { 'data-w': w(!locked(a)) }), W('หยุดแสดง', 'ostop', 'btn', { 'data-w': w(a.state === 'published') }), acc.platform && W(a.state === 'suspended' ? 'ยกเลิกระงับ' : 'ระงับเมนูนี้', 'osusp', 'btn dng')));
      const h = card('ประวัติของเมนูนี้', 'คืนค่า = ใส่กลับเป็นร่าง ยังไม่เผยแพร่'); for (const x of lg) h.append(line(x, ['publish', 'draft'].includes(x.action) && x.new && !locked(a) ? W('คืนค่านี้', 'restore', 'lk', { 'data-k': String(x.id) }) : null)); if (!lg.length) h.append(E('p', 'ยังไม่มีประวัติ', 'empty')); return [c, h];
    }
    const line = (x, b) => { const r = E('div', null, 'logr'), t = E('div'); t.append(E('b', (ACTN[x.action] || x.action) + (x.label ? ' · ' + x.label : '')), E('small', when(x.at) + ' · ' + (x.by_name || 'ระบบ') + (x.reason ? ' · ' + x.reason : ''))); r.append(t); if (b) r.append(b); return r; };

    async function hold() {
      const j = await read('holds', { p_dept: dept }); if (!j) return null; const c = card('เมนูที่รอยืนยัน', j.items.length + ' เมนู', E('p', 'เมนูที่ฝ่ายแจ้งว่ายังไม่พร้อม เผยแพร่ไม่ได้จนกว่าหลักฐานจะมาถึงทะเบียน · ผู้ยืนยันได้: ' + j.who + ' · ปลดแล้วต้องกดเผยแพร่เอง', 'note'));
      for (const a of j.items) { const l = E('label', null, 'logr'), i = E('input', null, null, { type: 'checkbox', 'data-h': a.id, disabled: !a.evidence.ok }), t = E('div'); t.append(E('b', a.label), E('small', a.hold), E('small', (a.evidence.ok ? 'พร้อมยืนยัน: ' : 'ยังยืนยันไม่ได้: ') + a.evidence.why)); l.append(i, t); c.append(l); }
      if (!j.items.length) c.append(E('p', 'ไม่มีเมนูที่รอยืนยัน', 'empty')); else c.append(acts(W('ยืนยันและปลดที่เลือก', 'unhold', 'btn pri', { 'data-w': canWrite && j.items.some((a) => a.evidence.ok) ? 'on' : 'off' }))); return [c];
    }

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
      const out = []; if (canAdmin) { if (!L || L.dept !== dept) { if (!(await apps())) return null; L.dept = dept; } const l = await read('log', { p_dept: dept, p_limit: 50, ...(before ? { p_before: before } : {}) }); if (!l) return null; const nm = new Map(L.apps.map((a) => [a.id, a.src_label])), c = card('ประวัติเมนู'); for (const x of l) c.append(line({ ...x, label: nm.get(x.app_id) })); if (!l.length) c.append(E('p', 'ไม่มีรายการ', 'empty')); if (l.length === 50) c.append(acts(B('ก่อนหน้านี้', 'older', 'btn', { 'data-k': String(l[49].id) }))); out.push(c); }
      if (canConfirm && own()) { const l = await read('topic_log', { p_dept: dept }); if (!l) return null; const c = card('ประวัติการยืนยันข้อมูลฝ่าย'); for (const x of l) c.append(line({ ...x, label: x.topic })); if (!l.length) c.append(E('p', 'ไม่มีรายการ', 'empty')); out.push(c); } return out;
    }

    const leave = async () => !nEdit() || (await UI.confirm('มีการแก้ไขที่ยังไม่บันทึก ' + nEdit() + ' เมนู ทิ้งการแก้ไขหรือไม่?', { ok: 'ทิ้งการแก้ไข', cancel: 'อยู่ต่อ', tone: 'warn' }));
    const DO = {
      tab: (b) => { tab = b.dataset.k; show(); }, st: (b) => { stF = b.dataset.k; tab = 'menu'; show(); }, grp: (b) => { group = b.dataset.k; show(); }, save, publish, renew, ask: askFile,
      older: async (b) => { const k = await log(b.dataset.k); if (k) body.replaceChildren(...k); }, undo: () => { edits = {}; say(''); paint(true); }, one: (b) => { gen++; extra = { one: b.dataset.id }; say(''); one(b.dataset.id).then((k) => { if (k) { body.replaceChildren(...k); lock(); } }); }, back: () => { L = null; show(); },
      pickall: () => { const l = shown().filter((a) => !locked(a)); const all = l.every((a) => picked.has(a.id)); for (const a of l) all ? picked.delete(a.id) : picked.add(a.id); paint(true); },
      apply: () => { const g = box.querySelector('[data-b=g]').value, v = box.querySelector('[data-b=v]').value; let skip = 0; for (const a of L.apps) if (picked.has(a.id)) open(a, g) ? edit(a, g, v) : skip++; say(skip ? skip + ' เมนูไม่ได้เปิดให้กลุ่ม' + GN[g] + ' จึงไม่เปลี่ยน' : ''); paint(true); },
      osave: async () => { if (!okReason()) return; const a = extra.a, v = (k) => box.querySelector(`[data-o=${k}]`).value.trim(), s = { ...base(a), label: v('label'), icon: v('icon'), starts_at: toZone(v('starts_at')), ends_at: toZone(v('ends_at')) }; if (await write('draft', { p_id: a.id, p_settings: s, p_reason: why2(), p_expected: a.revision, p_audience: false })) { o.toast('บันทึกร่างแล้ว ยังไม่แสดงจนกว่าจะเผยแพร่'); L = null; DO.one({ dataset: { id: a.id } }); } },
      ostop: async () => { if (!okReason() || !(await UI.confirm('หยุดแสดงเมนูนี้กับทุกคนทันที? (การตั้งค่ายังอยู่)', { ok: 'หยุดแสดง', cancel: 'ยกเลิก', tone: 'warn' })) || dead) return; const a = extra.a; if (await write('unpublish', { p_id: a.id, p_reason: why2(), p_expected: a.revision })) { o.toast('หยุดแสดงแล้ว'); L = null; DO.one({ dataset: { id: a.id } }); } },
      osusp: async () => { const a = extra.a; if (reason.trim().length < 5) { say('ต้องระบุเหตุผลอย่างน้อย 5 ตัวอักษร'); return; } if (await write('suspend', { p_id: a.id, p_on: a.state !== 'suspended', p_reason: reason.trim(), p_expected: a.revision })) { o.toast('บันทึกแล้ว'); L = null; DO.one({ dataset: { id: a.id } }); } },
      restore: async (b) => { if (!okReason()) return; const a = extra.a; if (await write('restore', { p_log_id: Number(b.dataset.k), p_reason: why2(), p_expected: a.revision })) { o.toast('ใส่กลับเป็นร่างแล้ว ยังไม่เผยแพร่'); L = null; DO.one({ dataset: { id: a.id } }); } },
      unhold: async () => { const ids = [...box.querySelectorAll('[data-h]:checked')].map((i) => i.dataset.h); if (!ids.length) return say('เลือกเมนูที่จะยืนยัน'); const j = await write('hold_confirm', { p_ids: ids, p_note: null }); if (j) o.toast('ปลดแล้ว ' + j.confirmed.length + ' เมนู ยังไม่เผยแพร่'); L = null; const m = err.textContent; await show(); if (!j) say(m); },
      yes: (b) => answer(b.dataset.k, 'confirm'), no: (b) => answer(b.dataset.k, 'return'),
      src_undo: async (b) => { if (!(await UI.confirm('เตรียมรายการชุดก่อนการรับครั้งล่าสุดมาให้ตรวจ ยังไม่เปลี่ยนเมนูจนกว่าจะกดรับ · สิทธิ์จะไม่กว้างกว่าที่ฝ่ายกำหนดตอนนี้', { title: 'ย้อนกลับรายการ', ok: 'เตรียมรายการ', cancel: 'ยกเลิก' })) || dead) return; if (await write('source_undo', { p_dept: dept, p_last: Number(b.dataset.k) })) { L = null; await show(); o.toast('เตรียมชุดก่อนหน้าแล้ว ตรวจแล้วกดรับ'); } },
      sync: async () => { const { d, m } = extra; if (!d.new.length && !d.changed.length && !d.roles_changed.length && !box.querySelector('[data-gone]:checked')) return say('ติ๊กเมนูที่จะซ่อนก่อน'); if (await write('sync', { p_dept: dept, p_snapshot: m.rev, p_digest: m.digest, p_channel: m.channel, p_expected: d.source_revision, p_remove: [...box.querySelectorAll('[data-gone]:checked')].map((i) => i.dataset.gone) })) { o.toast('รับรายการแล้ว'); L = null; show(); } },
      kill: async () => { if (!(await UI.confirm('หยุดหน้าเมนูใหม่ของทั้งโรงเรียน ทุกคนจะกลับไปใช้หน้าเดิม และเปิดกลับจากหน้านี้ไม่ได้', { title: 'หยุดหน้าเมนูใหม่', ok: 'หยุดทันที', cancel: 'ยกเลิก', tone: 'danger' })) || dead) return; if (await write('kill', {})) o.today(); },
    };
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-adm]'); if (b && !b.disabled && !busy) DO[b.dataset.adm](b); }, { signal: off.signal });
    box.addEventListener('input', (e) => { const f = e.target.dataset.f; if (f === 'find') { find = e.target.value; paint(true); } else if (f === 'reason') reason = e.target.value; }, { signal: off.signal });
    box.addEventListener('change', async (e) => {
      const i = e.target, f = i.dataset.f, id = i.closest('[data-id]')?.dataset.id, a = L?.apps.find((x) => x.id === id);
      if (f === 'dept') { const d = i.value; if (await leave()) { dept = d; L = null; edits = {}; picked.clear(); reason = ''; stF = ''; show(); } else i.value = dept; } else if (f === 'st') { stF = e.target.value; paint(true); }
      else if (f === 'pick') { e.target.checked ? picked.add(id) : picked.delete(id); paint(); }
      else if (a && (f === 'sort' || GR.includes(f))) { if (f === 'sort') { const n = Math.floor(Number(e.target.value)); if (!(n >= 0 && n <= 9999) || e.target.value === '') { e.target.value = now(a).sort ?? 9999; return say('ลำดับต้องเป็น 0–9999'); } edit(a, f, n); } else edit(a, f, e.target.value); e.target.closest('.mrow').classList.toggle('ed', !!edits[a.id]); paint(); }
    }, { signal: off.signal });
    window.addEventListener('beforeunload', (e) => { if (nEdit()) e.preventDefault(); }, { signal: off.signal });
    show();
    return Object.assign(() => { dead = true; gen++; off.abort(); box.replaceChildren(); }, { dirty: () => nEdit() > 0 });
  }
  window.TKAdmin = { mount };
})();
