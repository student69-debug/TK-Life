/* TK Life · the services of a student / parent account on the menu page (29 Dec 2026). Loaded only for role parent with TK_RELEASE.home on.
   Which services are shown: the menus the approver opened to students (hub_catalog, V3) AND what Student Life opens for a child of this account
   (parent_bundle). Nothing here gives a right: every form and every answer is Student Life's own module and its database checks it again.
   One read (parent_bundle) feeds the score, the permissions, the bell and the waiting list, and is handed to that module too.
   Contract with Student Life: window.Parent.render(gate) · #gate · data-pv-leave / score / care / pin / cert / lost / lf="found" · ids pv-lv- pv-nv- pv-iq- pv-pk pv-cert- pv-ct- pv-pl-
   · parent_bundle keys view leaves nurse pk04 inquiries lost polls seen home_pin apps cert _err · localStorage sa-pv-seen. วิชาการ: ol_my_class (https://line.me only, its own rule), AcadStudent.render, class acs-mx. */
(() => {
  const FRESH = 4 * 60e3, SEEN = 'sa-pv-seen', arr = (x) => (Array.isArray(x) ? x : []);
  // services that come with another menu, shown only when this account has something there
  const WITH = { leaves: 'leave', pk04: 'score', inq: 'score', found: 'lost' };
  const MORE = { leaves: ['สถานะคำขอออก', 'file-text', 'ใบอนุญาต ปค.22'], pk04: ['รายงานตัว / บำเพ็ญประโยชน์', 'calendar-check', 'ปค.04 ส่งรูป'], inq: ['บันทึกสอบสวน ปค.03', 'scroll', 'สอบสวนข้อเท็จจริง'], found: ['เก็บของได้', 'plus', 'แจ้งของที่เก็บได้ ของหาย'] };
  const TITLE = { leave: 'ขออนุญาตออกนอกโรงเรียน', leaves: 'คำขอออกนอกโรงเรียน', score: 'คะแนน / พฤติกรรม', care: 'ดูแลช่วยเหลือ', pin: 'พิกัดบ้าน', cert: 'ใบรับรองความประพฤติ (ปค.13)', lost: 'ของหายได้คืน', found: 'เก็บของได้', nurse: 'ห้องพยาบาล', pk04: 'รายงานตัว / บำเพ็ญประโยชน์ (ปค.04)', inq: 'บันทึกการสอบสวน (ปค.03)', poll: 'แบบสำรวจ', acad: 'ข่าวสารและประกาศ', mx: 'ศูนย์สอบจำลอง' };
  const PRESS = { leave: 'data-pv-leave', score: 'data-pv-score', care: 'data-pv-care', pin: 'data-pv-pin', cert: 'data-pv-cert', lost: 'data-pv-lost', found: 'data-pv-lf' };
  const PANEL = { leaves: '.pv-leave', nurse: '[id^="pv-nv-"]', pk04: '#pv-pk', inq: '[id^="pv-iq-"]', cert: '[id^="pv-cert-"],[id^="pv-ct-"]', poll: '[id^="pv-pl-"]' };
  const NONE = { leaves: 'ยังไม่มีคำขอ', nurse: 'ไม่มีรายการใน 60 วันที่ผ่านมา', pk04: 'ไม่มีรายการ', inq: 'ไม่มีรายการ', cert: 'ยังไม่มีคำร้อง', poll: 'ไม่มีแบบสำรวจที่เปิดอยู่' };
  const bkk = (ms = 0) => new Date(Date.now() + 7 * 36e5 + ms).toISOString().slice(0, 10);
  const kidsOf = (b) => arr(b?.view?.students), bad = (b, k) => !b || !!b._err?.[k];
  const answered = (p, sid) => arr(p.answers).some((a) => String(a.student_id) === String(sid));

  // may this account use a service? true / false · a part Student Life could not answer = true for the menu itself (its module decides), never a new tile
  function can(part, b) {
    if (!b) return true;
    const S = kidsOf(b), on = (k) => bad(b, 'apps') || !b.apps || S.some((c) => !b.apps[c.id] || b.apps[c.id][k] !== false), G = arr(b.home_pin?.grades).map(Number);
    switch (part) {
      case 'leave': return on('leave');
      case 'leaves': return arr(b.leaves).length > 0;
      case 'score': return S.some((c) => 'score' in c);
      case 'pk04': return arr(b.pk04).length > 0;
      case 'inq': return arr(b.inquiries).length > 0;
      case 'pin': return bad(b, 'home_pin') || (!!b.home_pin && b.home_pin.care !== false && S.some((c) => G.includes(Number(c.grade))));
      case 'nurse': return on('nurse');
      case 'lost': return bad(b, 'lost') || !!b.lost;
      case 'found': return !!b.lost;
      case 'cert': return bad(b, 'cert') || (!!b.cert && (arr(b.cert.me).length > 0 || arr(b.cert.list).length > 0));
      case 'poll': return bad(b, 'polls') || arr(b.polls).length > 0;
      default: return true;
    }
  }
  // what the bell counts: the rules of Student Life's own bell (pvBellItems); tools/rc/student.mjs compares both. part = where a tap goes
  function news(b, m) {
    const out = [], S = kidsOf(b), wk = bkk(-7 * 864e5), ago = new Date(Date.now() - 7 * 864e5).toISOString(), put = (key, val, part, text, id) => { if (m[key] !== val) out.push({ key, val, part, text, id }); };
    const who = (sid) => (S.length > 1 ? ' · ' + (S.find((c) => c.id === sid)?.first || '') : ''), d = (x) => { const t = /^(\d{4})-(\d\d)-(\d\d)/.exec(x || ''); return t ? `${+t[3]}/${+t[2]}/${+t[1] + 543}` : ''; };
    const LV = { advisor_ok: 'ครูที่ปรึกษาเห็นควรอนุญาตแล้ว · รอหัวหน้าระดับ', approved: 'อนุญาตให้ออกนอกโรงเรียนแล้ว · กดดูใบอนุญาต', rejected: 'ไม่อนุญาตให้ออกนอกโรงเรียน · ดูเหตุผล', out: 'บันทึกออกจากโรงเรียนแล้ว', returned: 'บันทึกกลับเข้าโรงเรียนแล้ว' };
    for (const x of arr(b.leaves)) if (LV[x.status] && x.leave_date >= wk) put('lv:' + x.id, x.status, 'leaves', LV[x.status] + ' · คำขอวันที่ ' + d(x.leave_date) + who(x.student_id), 'pv-lv-' + x.id);
    for (const x of arr(b.leaves)) if (x.photo_retake && /^(pending|advisor_ok)$/.test(x.status)) put('rt:' + x.id, x.photo_retake, 'leaves', 'ครูขอรูปผู้ปกครองที่มารับใหม่ · คำขอวันที่ ' + d(x.leave_date) + ' · กดเพื่อถ่ายรูปใหม่', 'pv-lv-' + x.id);
    for (const x of arr(b.nurse)) if (x.at >= ago && !m['nv:' + x.id]) put('nv:' + x.id, 1, 'nurse', 'ห้องพยาบาล: ' + (x.outcome === 'hospital' ? 'ส่งโรงพยาบาล' : 'ผู้ปกครองรับกลับบ้าน') + who(x.student_id), 'pv-nv-' + x.id);
    const L = b.lost || {}, LF = { stored: 'ครูรับของที่เก็บได้แล้ว ขอบคุณที่นำมาส่ง', cancelled: 'ครูยังไม่ได้รับของที่แจ้งเก็บได้ · ดูเหตุผล', returned: 'ครูบันทึกการคืนของให้แล้ว' }, own = new Set(arr(L.mine).map((x) => x.id));
    for (const x of arr(L.mine)) if ((x.role === 'finder' && (x.status === 'stored' || (x.status === 'cancelled' && x.cancel_note !== 'นักเรียนยกเลิกเอง'))) || (x.role === 'owner' && x.status === 'returned' && x.returned_at >= ago)) put('lf:' + x.id, x.status, 'lost', 'ของหายได้คืน: ' + LF[x.status]);
    for (const x of arr(L.gallery)) if (x.found_date >= wk && !own.has(x.id) && !m['lg:' + x.id]) put('lg:' + x.id, 1, 'lost', (x.category === 'cash' ? 'มีผู้เก็บเงินได้' : 'มีคนเก็บของได้') + ' · เป็นของคุณไหม? กดดู');
    for (const x of arr(b.pk04)) {
      if (!m['pko:' + x.id]) put('pko:' + x.id, 1, 'pk04', 'ต้อง' + [x.report_days ? 'รายงานตัว ' + x.report_days + ' วัน' : '', x.service_days ? 'บำเพ็ญประโยชน์ ' + x.service_days + ' วัน' : ''].filter(Boolean).join(' และ ') + ' (ปค.04)', 'pv-pko-' + x.id);
      for (const t of arr(x.tasks)) if (/^(approved|rejected)$/.test(t.status)) put('pk:' + t.id, t.status, 'pk04', (t.kind === 'service' ? 'บำเพ็ญประโยชน์' : 'รายงานตัว') + ' วันที่ ' + d(t.day) + (t.status === 'approved' ? ': อนุมัติแล้ว นับ 1 วัน' : ': ไม่อนุมัติ · ดูเหตุผลแล้วส่งใหม่'), 'pv-pk-' + t.id);
    }
    for (const p of arr(b.polls)) for (const c of S) if (!answered(p, c.id) && !m['pl:' + p.id + ':' + c.id]) put('pl:' + p.id + ':' + c.id, 1, 'poll', 'แบบสำรวจรอตอบ: ' + p.title + who(c.id), 'pv-pl-' + p.id);
    const CT = { accepted: 'ส่งคำร้องสำเร็จ · รอดำเนินการ', ready: 'หนังสือรับรองพร้อมแล้ว · มาติดต่อรับที่ห้องปกครอง', rejected: 'คำร้องไม่ผ่าน · ดูเหตุผล' };
    for (const x of arr(b.cert?.list)) if (CT[x.status]) put('ct:' + x.id, x.status, 'cert', 'ใบรับรองความประพฤติ: ' + CT[x.status], 'pv-ct-' + x.id);
    for (const x of arr(b.inquiries)) if (!m['iq:' + x.id]) put('iq:' + x.id, 1, 'inq', 'บันทึกการสอบสวน (ปค.03) เสร็จแล้ว · ' + (x.topic || ''), 'pv-iq-' + x.id);
    return out;
  }
  // work that waits for this person; it stays until it is done, read or not
  function todo(b) {
    const out = [], S = kidsOf(b), who = (sid) => (S.length > 1 ? S.find((c) => c.id === sid)?.first || '' : '');
    for (const x of arr(b?.leaves)) if (x.photo_retake && /^(pending|advisor_ok)$/.test(x.status)) out.push({ key: 'rt:' + x.id, part: 'leaves', text: 'ถ่ายรูปผู้ปกครองที่มารับใหม่', sub: 'ขออนุญาตออก · ' + x.photo_retake, id: 'pv-lv-' + x.id });
    for (const x of arr(b?.pk04)) for (const k of ['report', 'service']) { const n = x[k + '_days'] || 0, t = arr(x.tasks).filter((y) => y.kind === k), ok = t.filter((y) => y.status === 'approved').length;
      if (n > 0 && ok < n && !t.some((y) => y.day === bkk() && y.status !== 'rejected')) out.push({ key: 'td:' + x.id + ':' + k, part: 'pk04', text: 'ส่งรูป' + (k === 'report' ? 'รายงานตัว' : 'บำเพ็ญประโยชน์') + 'วันนี้', sub: ['ปค.04 · ได้แล้ว ' + ok + ' จาก ' + n + ' วัน', who(x.student_id)].filter(Boolean).join(' · '), id: 'pv-pko-' + x.id }); }
    for (const p of arr(b?.polls)) for (const c of S) if (!answered(p, c.id)) out.push({ key: 'pl:' + p.id + ':' + c.id, part: 'poll', text: 'ตอบแบบสำรวจ: ' + p.title, sub: who(c.id), id: 'pv-pl-' + p.id });
    return out;
  }
  const lv = (s, b) => (s > b ? 'ดีเยี่ยม' : s >= b ? 'ดีมาก' : s >= b * .8 ? 'ดี' : s >= b * .6 ? 'ควรดูแล' : 'ต้องติดตามใกล้ชิด'), txt = (x) => String(x ?? '').trim();   // words of Student Life's level()
  const kids = (b) => (b?.view?.enabled ? kidsOf(b).map((c) => { const base = Number(c.baseScore) || 100, ok = c.score != null && Number.isFinite(Number(c.score));
    return { id: txt(c.id), first: txt(c.first), name: `${txt(c.prefix)}${txt(c.first)} ${txt(c.last)}`, cls: `ม.${txt(c.grade)}/${txt(c.room)}${c.no ? ' เลขที่ ' + txt(c.no) : ''}`, advisor: txt(c.advisor), term: txt(c.term), base, score: ok ? Number(c.score) : null, level: ok ? lv(Number(c.score), base) : '' }; }) : null);

  // h: { rpc, whole() → is the page still this account + session (promise), loadSL, loadAC, sb, changed(), full(), fives: {team(), open()}, within }
  function create(h) {
    const { esc, icon } = UI, off = new AbortController(); let dead = false, B = null, at = 0, stale = false, asking = null, have = new Set(), five = false, tick = 0, cls = null, clsAt = 0, W = null, panel = null, drawn = false, turn = 0, reading = null, acad = null, acadAt = 0;
    const later = (f, ms) => setTimeout(() => { if (!dead) f(); }, ms), age = () => Date.now() - at, open = () => !!W && !W.hidden, talking = () => document.getElementById('dialog-root').children.length > 0 || !!document.querySelector('.cf-scrim');
    const keep = (d) => { if (dead || !d || typeof d !== 'object' || !d._err) return false; B = d; at = Date.now(); stale = false; later(() => { badge(); h.changed(); }, 0); return true; };   // after the module has drawn itself
    // one question at a time; an answer that belongs to another account or session is dropped
    const read = () => (asking ||= (async () => { try { if (!(await h.whole())) return false; const d = await h.within(h.rpc('parent_bundle'), 12000); return (await h.whole()) && keep(d); } catch (e) { return false; } })().finally(() => { asking = null; }));
    const seen = () => { let m = {}; try { m = JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) { /* none yet */ } return Object.assign(m, B?.seen && !Array.isArray(B.seen) ? B.seen : null); };
    function mark(list) { const p = Object.fromEntries(list.map((x) => [x.key, x.val])); if (!list.length) return; try { localStorage.setItem(SEEN, JSON.stringify(Object.assign(seen(), p))); } catch (e) { /* this visit */ } if (B) B.seen = Object.assign(B.seen || {}, p); h.rpc('pv_bell_mark', { p }).catch(() => {}); badge(); h.changed(); }
    // a service is open when its menu is open to this student, or the menu it comes with
    const isOpen = (part) => have.has(part) || have.has(WITH[part]);
    const items = () => (B ? news(B, seen()).filter((x) => isOpen(x.part)) : []), jobs = () => (B ? todo(B).filter((x) => isOpen(x.part)) : []);
    function badge() { if (!dead && window.Push) Push.badge(items().length); }

    /* ---- Student Life's module: loaded at the first tap that needs it, drawn in a layer over the menu page ---- */
    function layer() {
      if (W?.isConnected) return W;
      document.body.insertAdjacentHTML('beforeend', `<div id="hub-svc" class="hub-svc" role="dialog" aria-modal="true" aria-labelledby="hub-svc-t" tabindex="-1" hidden><div class="hub-svc-top"><button type="button" class="btn ghost" data-svc="close">${icon('arrow-left', 'i16')}กลับหน้าเมนู</button><b id="hub-svc-t"></b><span data-svc-side></span></div><div id="hub-svc-msg"></div><div id="hub-svc-acad" hidden></div><div id="gate"></div></div>`);
      W = document.getElementById('hub-svc'); UI.refreshIcons();
      W.addEventListener('click', (e) => { const b = e.target.closest('[data-svc]'); if (!b) return; if (b.dataset.svc === 'close') close(); else if (b.dataset.svc === 'retry') go(panel.part, panel.id); else if (b.dataset.svc === 'full') h.full(); else if (b.dataset.svc === 'new') press('leave'); });
      return W;
    }
    const msg = (t) => { layer().querySelector('#hub-svc-msg').innerHTML = t; UI.refreshIcons(); };
    function show(part, id) {
      layer(); panel = { part, id }; W.querySelector('#hub-svc-t').textContent = TITLE[part]; W.querySelector('[data-svc-side]').innerHTML = '';
      if (open()) return; W.hidden = false; document.getElementById('hub').inert = true; document.documentElement.classList.add('hub-svc-on'); W.scrollTop = 0; W.focus();
    }
    function hide() { if (!open()) return; W.hidden = true; panel = null; msg(''); document.getElementById('hub').inert = false; document.documentElement.classList.remove('hub-svc-on'); h.back?.(); }
    const close = () => { const back = history.state?.svc; hide(); if (back) history.back(); };
    // the phone's Back button closes the layer instead of leaving the page
    addEventListener('popstate', hide, { signal: off.signal });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open() && !talking()) close(); }, { signal: off.signal });
    const gate = () => document.getElementById('gate');
    // only the cards of this service; run again after every redraw of the module
    function only() {
      const g = gate(); if (!panel || !PANEL[panel.part] || !g?.querySelector('.pv-child')) return;   // not while the module is still loading
      for (const x of g.querySelectorAll('.svc-off')) x.classList.remove('svc-off');   // hidden for the service before this one
      const t = [...new Set([...g.querySelectorAll(PANEL[panel.part])].map((e) => e.closest('.card')).filter(Boolean))], stay = new Set(), all = [...t];
      if (g.querySelectorAll('.pv-child').length > 1) for (const c of t) { const n = c.closest('.pv-child')?.querySelector('.pv-hero'); if (n) all.push(n); }
      for (const e of all) for (let x = e; x && x !== g; x = x.parentElement) stay.add(x);
      if (!t.length) for (const x of g.children) x.classList.add('svc-off'); else for (const e of stay) for (const x of e.parentElement.children) if (!stay.has(x)) x.classList.add('svc-off');
      msg(t.length ? '' : `<div class="card"><p class="muted">${NONE[panel.part]}</p></div>`);
      W.querySelector('[data-svc-side]').innerHTML = panel.part === 'leaves' && isOpen('leave') && buttons('leave').length ? '<button type="button" class="btn primary" data-svc="new">ยื่นคำขอใหม่</button>' : '';
      if (panel.id && !g.classList.contains('svc-off')) { const el = document.getElementById(panel.id); panel.id = null; if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('pv-flash'); setTimeout(() => el.classList.remove('pv-flash'), 2000); } }
    }
    const draw = (html) => { const g = gate(); if (dead || !g || !W?.contains(g)) return; g.innerHTML = html; UI.refreshIcons(); only(); later(badge, 0); };
    function share() {   // the module's reads of the bundle use the answer the page has; a write makes it old at once
      const sb = window.Store?.sb; if (!sb || sb.rpc.tk) return; const rpc0 = sb.rpc.bind(sb);
      sb.rpc = (fn, a, o) => {
        if (fn === 'parent_bundle' && !current.dead()) return current.bundle(() => rpc0(fn, a, o));
        const r = rpc0(fn, a, o); if (/^(parent_\w+_(save|cancel|photo|set|answer)|lost_|pk04_|cert_)/.test(fn)) { const then = r.then.bind(r); r.then = (y, n) => then((x) => { current.old(); return x; }).then(y, n); } return r; };
      sb.rpc.tk = true;
    }
    const ready = () => (reading ||= load().finally(() => { reading = null; }));
    async function load() {
      if (!drawn) { await h.within(h.loadSL(), 20000); share(); await h.within(window.Parent.render(draw), 60000); drawn = !!gate()?.querySelector('.pv-child'); }
      else if (stale || age() > 60e3) { stale = true; await h.within(window.Parent.render(draw, true), 20000); }
      if (!gate()?.querySelector('.pv-child')) { drawn = false; throw Error('page'); }
    }
    // the module's own buttons of a service, one per child
    const buttons = (part) => { const m = new Map(); for (const b of gate()?.querySelectorAll(`[${PRESS[part]}]`) || []) { const v = b.getAttribute(PRESS[part]); if (part === 'found' ? v === 'found' : !m.has(v)) m.set(v, b); } return [...m]; };
    function press(part, sid) {
      const l = buttons(part).filter(([v]) => !sid || v === sid);
      if (!l.length) return UI.toast('บริการนี้ยังไม่เปิดให้ระดับชั้นนี้', 'info');
      if (l.length === 1) return l[0][1].click();
      const N = kids(B) || [], d = UI.dialog({ title: TITLE[part], footer: '<button type="button" class="btn ghost" data-close>ยกเลิก</button>', body: `<p>เลือกนักเรียน</p><div class="hub-svc-kids">${l.map(([v], i) => { const c = N.find((x) => x.id === v); return `<button type="button" class="btn" data-i="${i}">${esc(c ? c.name + ' · ' + c.cls : v)}</button>`; }).join('')}</div>` });
      d.form.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { d.close(); buttons(part).find(([v]) => v === l[b.dataset.i][0])?.[1].click(); }));
    }
    async function line(my) {
      if (!cls || Date.now() - clsAt > FRESH) { cls = arr(await h.within(h.rpc('ol_my_class'), 12000)).filter((x) => /^https:\/\/line\.me\/[A-Za-z0-9/_.~?=&%+-]+$/.test(x.url || '')); clsAt = Date.now(); }
      if (dead || my !== turn) return; if (!cls.length) return UI.toast('ห้องเรียนนี้ยังไม่มีกลุ่ม LINE', 'info');
      if (cls.length === 1) { const w = window.open(cls[0].url, '_blank'); if (w) { w.opener = null; return; } }   // refused by the browser = the link below
      UI.dialog({ title: 'กลุ่ม LINE ห้องเรียน', footer: '<button type="button" class="btn ghost" data-close>ปิด</button>', body: `<div class="hub-svc-kids">${cls.map((x) => `<a class="btn primary" target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">เปิดกลุ่ม LINE ม.${esc(x.g)}/${esc(x.r)}${cls.length > 1 ? ' · ' + esc(x.name) : ''}</a>`).join('')}</div>` });
    }
    // วิชาการ's own module: its news, or its mock-exam section (register / confirm / cancel / certificate; .acs-mx). Seats change, so the exam is read each time
    async function academic(my, part) {
      const mx = part === 'mx'; show(part); const g = W.querySelector('#hub-svc-acad'); gate().hidden = true; g.hidden = false; push();
      g.classList.toggle('mx', mx); g.replaceChildren(); msg('');
      if (!mx && acad && Date.now() - acadAt < 10 * 60e3) return g.replaceChildren(acad);
      msg(WAIT); await h.within(h.loadAC(), 20000); const el = document.createElement('div'); await h.within(Promise.resolve(window.AcadStudent.render(el, mx ? { sb: h.sb } : { sb: h.sb, shortcuts: false })), 20000);
      if (dead) return; if (!mx) { acad = el; acadAt = Date.now(); } if (my !== turn) return; msg(''); g.replaceChildren(el); if (mx ? !el.querySelector('.acs-mx') : !el.textContent.trim()) msg(`<div class="card"><p class="muted">${mx ? 'ยังไม่มีรอบสอบจำลองสำหรับระดับชั้นนี้' : 'ยังไม่มีข่าวจากฝ่ายวิชาการ'}</p></div>`);
    }
    const WAIT = '<div class="card" role="status"><p class="muted">กำลังเปิด…</p></div>', push = () => { if (!history.state?.svc) history.pushState({ svc: 1 }, ''); };
    // the one way in: a tile, a bell line, a waiting job. id = the line to show, sid = the child
    async function go(part, id, sid) {
      if (dead) return; const my = ++turn; if (navigator.onLine === false) return UI.toast('ออฟไลน์อยู่ เปิดไม่ได้', 'info');
      if (part === 'page') return h.full(); if (part === 'fives') return h.fives.open(); if (!Object.hasOwn(TITLE, part) && part !== 'line') return;
      try {
        if (part === 'line') return await line(my); if (part === 'acad' || part === 'mx') return await academic(my, part);
        const list = PANEL[part] && (part !== 'cert' || id || arr(B?.cert?.list).length > 0);
        show(part, id); W.querySelector('#hub-svc-acad').hidden = true; gate().hidden = false; gate().classList.add('svc-off'); msg(WAIT);
        await ready(); if (dead || my !== turn || !open()) return;   // closed while loading
        gate().classList.remove('svc-off'); if (list) { push(); only(); } else { hide(); press(part, sid); }
      } catch (e) {
        if (dead || my !== turn) return; if (part === 'line') UI.toast('เปิดกลุ่ม LINE ไม่สำเร็จ ลองใหม่อีกครั้ง', 'error');
        else if (open()) msg(`<div class="card" role="alert"><p><b>เปิดบริการนี้ไม่สำเร็จ</b></p><p class="muted">อินเทอร์เน็ตอาจช้าหรือระบบมีผู้ใช้มาก</p><p><button type="button" class="btn primary" data-svc="retry">ลองใหม่</button> <button type="button" class="btn ghost" data-svc="full">เปิดหน้านักเรียนเดิม</button></p></div>`);
      }
    }
    async function bell() {
      if (!B || stale || age() > 60e3) await read(); if (dead) return;
      const J = jobs(), N = items().filter((x) => !J.some((j) => j.key === x.key)), L = [...J, ...N];
      const row = (x, i) => `<button type="button" class="btn ghost hub-svc-row" data-i="${i}"><span><b>${esc(x.text)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></button>`;
      const d = UI.dialog({ title: 'การแจ้งเตือน', footer: `${items().length ? '<button type="button" class="btn ghost" data-clear>ล้างการแจ้งเตือน</button>' : ''}<button type="button" class="btn ghost" data-close>ปิด</button>`,
        body: !B ? '<p class="muted">โหลดการแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง</p>' : (J.length ? `<h3>งานที่รอคุณ (${J.length})</h3>${J.map(row).join('')}` : '') + (N.length ? `<h3>แจ้งเตือนใหม่ (${N.length})</h3>${N.map((x, i) => row(x, i + J.length)).join('')}` : '') || '<p class="muted">ไม่มีการแจ้งเตือนใหม่</p>' });
      d.form.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { const x = L[b.dataset.i]; d.close(); mark(items().filter((y) => y.key === x.key)); go(x.part, x.id); }));
      d.form.querySelector('[data-clear]')?.addEventListener('click', () => { mark(items()); d.close(); UI.toast('ล้างการแจ้งเตือนแล้ว', 'success'); });
    }
    /* ---- the cycle: one read every 4–5 minutes while the page is looked at (the module's own timer gets the same answer); nothing while hidden.
       Once the module runs, it asks (its own timer and tab return, through share()) and this page listens ---- */
    const ping = () => { if (!document.hidden && !drawn) h.rpc('presence_ping').catch(() => {}); };   // the module says it itself once it runs
    const cycle = () => { tick = later(() => { if (!document.hidden && !drawn && !talking() && age() > FRESH - 5000) read(); ping(); cycle(); }, 240e3 + Math.random() * 60e3); };
    document.addEventListener('visibilitychange', () => { if (!dead && !document.hidden && !drawn && !talking() && age() > FRESH) read(); }, { signal: off.signal });
    current = { dead: () => dead, old: () => { stale = true; }, bundle: (ask) => (B && !stale && age() < FRESH ? Promise.resolve({ data: B, error: null }) : ask().then((r) => { if (!r.error) keep(r.data); return r; })) };
    // the student's own facts come after the menus: at once on a calm day, at a moment of its own (h.late) in a crowd, asked again politely when the service is busy.
    // A tap on a service or the bell does not wait for this
    let soon = true; const settled = () => { if (!soon) return; soon = false; h.changed(); h.fives.team().then((x) => { if (!dead && x) { five = true; h.changed(); } }, () => {}); };
    const first = (n) => { if (B) return settled(); read().then((ok) => { if (dead) return; if (ok || n >= 9) return settled(); slow = true; h.changed(); later(() => first(n + 1), h.pause(n)); }); };
    let slow = h.late > 0; if (slow) later(() => first(0), h.late); else first(0);
    later(ping, 20e3 + (h.late || 0)); cycle();
    return {
      go, bell, mark, waiting: () => soon && slow && !B, kids: () => kids(B), count: () => items().length, jobs,
      // the menus of the catalog → which are shown, and what comes with them
      use(list) { have = new Set(list.map((a) => window.HUB_PART(a.dept, a.route)).filter(Boolean)); },
      shows: (a) => { const p = window.HUB_PART(a.dept, a.route); return p === undefined || (p !== null && can(p, B)); },
      part: (a) => window.HUB_PART(a.dept, a.route),
      more: (a) => { const p = window.HUB_PART(a.dept, a.route); return B ? Object.keys(MORE).filter((k) => WITH[k] === p && !have.has(k) && can(k, B)).map((k) => ({ part: k, label: MORE[k][0], icon: MORE[k][1], words: MORE[k][2] })) : []; },
      badge: (part) => new Set([...jobs(), ...items()].filter((x) => x.part === part).map((x) => x.key)).size,
      extra: () => (five ? [{ part: 'fives', dept: 'general', label: 'ตรวจ 5ส.', icon: 'clipboard-check' }] : []),
      stop() { if (dead) return; dead = true; off.abort(); clearTimeout(tick); document.documentElement.classList.remove('hub-svc-on'); W?.remove(); W = B = acad = cls = null; },
    };
  }
  let current = null;
  window.TKStudent = { create, _test: { can, news, todo, kids } };
})();
