/* TK SchoolHub: one front door. Students see what each department shows them; staff see the 4 departments with their
   unread counts and go to each department's own site (its own rights apply there). The database decides every right. */
(function () {
  const { esc, icon } = UI;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---- sign-in: the same auth storage as Student Life / THK-Academic (one github.io origin = one sign-in) ---- */
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
  const remembers = () => ls.get('sa-remember') !== '0';
  const authStorage = {
    getItem(k) { try { return (remembers() ? localStorage : sessionStorage).getItem(k); } catch (e) { return null; } },
    setItem(k, v) { try { (remembers() ? localStorage : sessionStorage).setItem(k, v); } catch (e) { /* */ } },
    removeItem(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } try { sessionStorage.removeItem(k); } catch (e) { /* */ } },
  };
  const sb = window.supabase.createClient(SA_CONFIG.supabaseUrl, SA_CONFIG.supabaseKey, { auth: { storage: authStorage } });
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; };

  // the 4 departments of the logo; sites are siblings on student69-debug.github.io
  const DEPTS = [
    { id: 'life', name: 'กิจการนักเรียน', site: 'Student Life', url: '../Student-Affairs---Thk/', ic: 'heart-handshake' },
    { id: 'academic', name: 'วิชาการ', site: 'THK-Academic', url: '../THK-Academic/', ic: 'book-open' },
    { id: 'general', name: 'บริหารทั่วไป', site: 'THK-Repair (แจ้งซ่อม)', url: '../THK-Repair/', ic: 'wrench' },
    { id: 'fourth', name: 'ฝ่ายที่ 4', site: 'เร็ว ๆ นี้', soon: true, ic: 'sparkles' },
  ];
  const dept = (id) => DEPTS.find((d) => d.id === id);
  // which department a notice belongs to (same split as public.hub_my_counts)
  const deptOf = (n) => (n.src === 'academic' ? 'academic' : /^#\/repair/.test(n.url || '') ? 'general' : 'life');
  // a notice link: only '#/…' routes of the department's site, never anything else from the data
  const noticeHref = (n) => { const d = dept(deptOf(n)); const u = n.url || ''; return d.id === 'general' || !/^#\/[\w\-/?=&.%]*$/.test(u) ? d.url : d.url + u; };
  const okLine = (u) => /^https:\/\/[^\s"'<>]+$/.test(u || '');

  /* ---- sign-in screen ---- */
  const GOOGLE_G = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const LOGO = '<img class="hub-logo" src="img/logo-full.png?v=20261213b" alt="TK SchoolHub" width="200" height="197">';

  function signInScreen(msg, stu) {
    stu = stu ?? ls.get('hub-si') !== 'staff';   // students are the majority: their tab first
    const field = (ic, inner, eye) => `<div class="input-ic">${icon(ic, 'i16')}${inner}${eye ? `<button type="button" class="eye" data-eye aria-label="แสดงรหัสผ่าน">${icon('eye', 'i16')}</button>` : ''}</div>`;
    $('#hub').innerHTML = `<div class="card hub-card">${LOGO}<div class="muted">ศูนย์รวมข่าวสารและงานของโรงเรียน ในที่เดียว</div>
      <div class="seg si-tabs" role="tablist"><button type="button" class="${stu ? 'on' : ''}" data-si="stu" role="tab" aria-selected="${stu}">${icon('graduation-cap', 'i16')}นักเรียน</button><button type="button" class="${stu ? '' : 'on'}" data-si="staff" role="tab" aria-selected="${!stu}">${icon('user-round', 'i16')}ครู / บุคลากร</button></div>
      ${msg ? `<div class="notice warn">${esc(msg)}</div>` : ''}
      <form class="login auth-form" id="si-s" novalidate${stu ? '' : ' hidden'}>
        <div class="field"><label>รหัสนักเรียน <span class="req">*</span></label>${field('id-card', `<input class="input" name="sid" required ${UI.numAttrs('sid')}>`)}</div>
        <div class="field"><label>เลขประจำตัวประชาชน <span class="req">*</span></label>${field('lock', `<input class="input" name="cid" required ${UI.numAttrs('cid')}>`)}</div>
        <button class="btn primary" type="submit">เข้าสู่ระบบ ${icon('arrow-right', 'i16')}</button>
        <p class="muted small">ใช้รหัสเดียวกับหน้านักเรียนของ Student Life</p></form>
      <form class="login auth-form" id="si" novalidate${stu ? ' hidden' : ''}>
        <div class="field"><label>อีเมล <span class="req">*</span></label>${field('mail', '<input class="input" type="email" name="email" required autocomplete="email" placeholder="name@thk.ac.th">')}</div>
        <div class="field"><div class="field-head"><label>รหัสผ่าน <span class="req">*</span></label><a href="../Student-Affairs---Thk/">ลืมรหัสผ่าน?</a></div>${field('lock', '<input class="input" type="password" name="password" required autocomplete="current-password" placeholder="••••••••">', true)}</div>
        <label class="auth-remember" title="ถ้าปิดไว้ จะออกจากระบบเมื่อปิดเบราว์เซอร์ (เหมาะกับเครื่องที่ใช้ร่วมกัน)"><input type="checkbox" name="remember" ${remembers() ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span>จดจำฉัน 30 วัน</span></label>
        <button class="btn primary" type="submit">เข้าสู่ระบบ ${icon('arrow-right', 'i16')}</button>
        <div class="auth-or"><span>หรือ</span></div>
        <button type="button" class="btn auth-google" id="si-g"><span class="g">${GOOGLE_G}</span><span>เข้าสู่ระบบด้วยบัญชี Google</span></button>
        <p class="muted small">ยังไม่มีบัญชี / ลืมรหัสผ่าน: ทำที่ <a href="../Student-Affairs---Thk/">Student Life</a> แล้วกลับมาที่หน้านี้</p></form></div>`;
    UI.refreshIcons();
    const g = $('#hub');
    g.querySelectorAll('[data-si]').forEach((b) => b.addEventListener('click', () => { ls.set('hub-si', b.dataset.si); signInScreen('', b.dataset.si === 'stu'); }));
    g.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      b.innerHTML = icon(show ? 'eye-off' : 'eye', 'i16'); UI.refreshIcons();
    }));
    $('#si').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button[type=submit]');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      b.disabled = true; ls.set('sa-remember', f.remember.checked ? '1' : '0');
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      b.disabled = false;
      if (error) return UI.toast('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'error');
      ls.set('sa-login-at', String(Date.now())); boot();
    });
    $('#si-s').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button[type=submit]');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      b.disabled = true; b.textContent = 'กำลังเข้าสู่ระบบ…';
      try { await studentSignIn(f.sid.value.trim(), f.cid.value.trim().toUpperCase()); ls.set('sa-login-at', String(Date.now())); boot(); }
      catch (err) { b.disabled = false; b.innerHTML = 'เข้าสู่ระบบ ' + icon('arrow-right', 'i16'); UI.refreshIcons(); UI.toast(err.message, 'error'); }
    });
    $('#si-g').addEventListener('click', () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }));
  }
  // students: the hidden account of Student Life's นักเรียน tab (edge function parent-activate checks student id + national id)
  async function studentSignIn(studentId, cid) {
    let last;
    for (let n = 0; n < 3; n++) {
      try {
        const res = await fetch(SA_CONFIG.supabaseUrl + '/functions/v1/parent-activate', { method: 'POST', headers: { apikey: SA_CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId, cid }) });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.token) {
          ls.set('sa-remember', '1');
          const r = await sb.auth.verifyOtp({ token_hash: body.token, type: 'email' });
          if (!r.error) return;
          last = new Error('เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง');
        } else if (res.status === 429) throw Object.assign(new Error('ใส่ผิดหลายครั้ง ระบบล็อกไว้ชั่วคราว ลองใหม่ภายหลัง'), { final: true });
        else if (res.status === 403) throw Object.assign(new Error('บัญชีนี้ใช้ไม่ได้ (ไม่ได้อยู่ในสถานะกำลังศึกษา)'), { final: true });
        else if (res.status < 500) throw Object.assign(new Error('รหัสนักเรียนหรือเลขประจำตัวประชาชนไม่ถูกต้อง'), { final: true });
        else last = new Error('ระบบไม่ว่าง ลองอีกครั้ง');
      } catch (e) { if (e.final) throw e; last = last || new Error('เชื่อมต่อไม่ได้ ลองอีกครั้ง'); }
      await new Promise((r) => setTimeout(r, 1500 + Math.random() * 2500));
    }
    throw last;
  }

  /* ---- pages ---- */
  const head = (name, sub) => `<header class="hub-top"><img src="img/logo.png?v=20261213b" alt="" width="40" height="40"><div class="grow"><b>TK SchoolHub</b><span class="muted small">${esc(sub)}</span></div>
    <span class="hub-me">${esc(name)}</span><button type="button" class="icon-btn" data-out title="ออกจากระบบ" aria-label="ออกจากระบบ">${icon('log-out')}</button></header>`;
  const hello = () => { const h = new Date(Date.now() + 7 * 36e5).getUTCHours(); return h < 12 ? 'สวัสดีตอนเช้า' : h < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น'; };
  const noticeRow = (n) => { const d = dept(deptOf(n)); return `<a class="hub-n" href="${esc(noticeHref(n))}"><span class="badge hub-b-${d.id}">${esc(d.name)}</span><span class="grow"><b>${esc(n.title)}</b>${n.body ? ` · ${esc(n.body)}` : ''}<span class="muted small"> · ${UI.fmtDate(n.at, true)}</span></span></a>`; };

  function tile(d, n) {
    const inner = `<span class="hub-ic">${icon(d.ic)}</span><b>${esc(d.name)}</b><span class="muted small">${esc(d.site)}</span>${n ? `<span class="hub-count" aria-label="แจ้งเตือนใหม่ ${n}">${n > 99 ? '99+' : n}</span>` : ''}`;
    return d.soon ? `<div class="hub-tile soon hub-t-${d.id}" aria-disabled="true">${inner}</div>` : `<a class="hub-tile hub-t-${d.id}" href="${esc(d.url)}">${inner}</a>`;
  }

  async function staffPage(p) {
    const [counts, ln, an, sites] = await Promise.all([
      rpc('hub_my_counts').catch(() => null),
      sb.from('notices').select('id,title,body,url,at').order('at', { ascending: false }).limit(10),
      sb.from('acad_notices').select('id,title,body,url,at').order('at', { ascending: false }).limit(10),
      sb.from('hub_sites').select('site,name,enabled,by_name,updated_at').order('site'),
    ]);
    const c = counts || {};
    const list = [...(ln.data || []), ...(an.data || []).map((n) => ({ ...n, src: 'academic' }))].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 10);
    const admin = !!(p.app_access && p.app_access.hub_admin === true);
    $('#hub').innerHTML = `${head(p.name || p.email, 'ครู / บุคลากร')}<div class="hub-main">
      <h2 class="hub-hello">${hello()} ${esc(p.name || '')}</h2>
      <div class="hub-tiles">${DEPTS.map((d) => tile(d, c[d.id] || 0)).join('')}</div>
      <p class="muted small">ตัวเลข = แจ้งเตือนที่ยังไม่อ่านใน 14 วัน · กดเพื่อเข้าเว็บของฝ่ายนั้น (ใช้สิทธิ์ตามที่ฝ่ายนั้นตั้งไว้) · ตัวเลขหายเมื่อเปิดกระดิ่งในเว็บของฝ่าย</p>
      <section class="card"><div class="card-head"><h3>แจ้งเตือนล่าสุด</h3></div><div class="card-body hub-list">${list.length ? list.map(noticeRow).join('') : UI.empty('ยังไม่มีแจ้งเตือน', 'bell')}</div></section>
      ${admin ? adminHtml(sites.data || []) : ''}</div>`;
    UI.refreshIcons();
    if (admin) bindAdmin();
  }
  // TK SchoolHub admins (profiles.app_access.hub_admin, set by SQL on the owner's request): which departments students see
  const adminHtml = (sites) => `<section class="card"><div class="card-head"><h3>ผู้ดูแล TK SchoolHub · ฝ่ายที่นักเรียนเห็น</h3></div><div class="card-body">
    ${sites.map((s) => `<label class="hub-sw"><input type="checkbox" data-site="${esc(s.site)}" ${s.enabled ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span><b>${esc(s.name)}</b>${s.by_name ? `<span class="muted small"> · เปลี่ยนล่าสุดโดย ${esc(s.by_name)}</span>` : ''}</span></label>`).join('')}
    <p class="muted small">ปิดแล้วนักเรียนไม่เห็นส่วนของฝ่ายนั้นในหน้านักเรียน · ไม่กระทบเว็บของฝ่าย</p></div></section>`;
  function bindAdmin() {
    document.querySelectorAll('[data-site]').forEach((i) => i.addEventListener('change', async () => {
      i.disabled = true;
      try { await rpc('hub_site_set', { p_site: i.dataset.site, p_on: i.checked }); UI.toast('บันทึกแล้ว', 'success'); }
      catch (e) { i.checked = !i.checked; UI.toast(e.message, 'error'); }
      i.disabled = false;
    }));
  }

  async function studentPage(p) {
    const [cls, sites, ln] = await Promise.all([
      rpc('ol_my_class').catch(() => []),
      sb.from('hub_sites').select('site,enabled'),
      sb.from('notices').select('id,title,body,url,at').order('at', { ascending: false }).limit(5),
    ]);
    const on = (id) => !(sites.data || []).some((s) => s.site === id && !s.enabled);
    const kids = cls || [], news = (ln.data || []).filter((n) => deptOf(n) === 'life');
    const who = kids.length === 1 ? `${kids[0].name} · ม.${kids[0].g}/${kids[0].r}` : kids.length ? kids.map((k) => `${k.name} ม.${k.g}/${k.r}`).join(' · ') : '';
    const sec = (d, body) => `<section class="card hub-sec hub-t-${d.id}"><div class="card-head"><h3><span class="hub-ic">${icon(d.ic)}</span>ฝ่าย${esc(d.name)}</h3></div><div class="card-body">${body}</div></section>`;
    const life = sec(dept('life'), `<a class="btn primary hub-go" href="../Student-Affairs---Thk/#/parent">${icon('arrow-right', 'i16')}หน้านักเรียน: คะแนนความประพฤติ ขออนุญาตออก ของหายได้คืน และอื่น ๆ</a>
      ${news.length ? `<div class="hub-list">${news.map(noticeRow).join('')}</div>` : ''}`);
    const academic = sec(dept('academic'), kids.length ? kids.map((k) => `<div class="hub-line"><b>กลุ่ม LINE ห้องเรียน ม.${esc(k.g)}/${esc(k.r)}</b>${kids.length > 1 ? ` <span class="muted small">${esc(k.name)}</span>` : ''}
        ${okLine(k.url) ? `<a class="btn green hub-go" href="${esc(k.url)}" target="_blank" rel="noopener noreferrer">${icon('message-circle', 'i16')}เข้ากลุ่ม LINE ห้องเรียน</a>` : '<div class="muted small">ครูที่ปรึกษายังไม่ได้ใส่ลิงก์กลุ่ม LINE ของห้อง</div>'}</div>`).join('')
      : UI.empty('ไม่พบห้องเรียนของบัญชีนี้', 'school'));
    $('#hub').innerHTML = `${head(who || 'นักเรียน', 'นักเรียน / ผู้ปกครอง')}<div class="hub-main">
      <h2 class="hub-hello">${hello()}${kids.length === 1 ? ' ' + esc(kids[0].name) : ''}</h2>
      ${on('life') ? life : ''}${on('academic') ? academic : ''}
      ${!on('life') && !on('academic') ? UI.empty('ยังไม่มีข่าวสารสำหรับนักเรียน', 'inbox') : ''}</div>`;
    UI.refreshIcons();
  }

  /* ---- start ---- */
  let current = null;
  async function boot() {
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return signInScreen();
      const { data: p, error } = await sb.from('profiles').select('id,name,email,role,app_access').eq('id', session.user.id).maybeSingle();
      if (error) throw error;
      if (!p) return signInScreen();
      if (p.role === 'pending') return signInScreen('บัญชีนี้รอผู้ดูแลอนุมัติที่ Student Life', false);
      if (p.role === 'security') return signInScreen('บัญชีจอทีวีป้อมยามใช้หน้านี้ไม่ได้', false);
      current = p;
      await (p.role === 'parent' ? studentPage(p) : staffPage(p));
    } catch (e) { signInScreen('เชื่อมต่อฐานข้อมูลไม่ได้: ' + (e.message || e)); }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-out]')) sb.auth.signOut().then(() => location.reload()); });
  // counts / news: again on return to the tab and every 2 minutes while shown (no dialog here, so redrawing is safe)
  let last = Date.now();
  const again = () => { if (current && !document.hidden && Date.now() - last > 60e3) { last = Date.now(); boot(); } };
  document.addEventListener('visibilitychange', again);
  setInterval(again, 120e3);
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.reload(); });
  window.Hub = { _test: { deptOf, noticeHref, okLine } };
  boot();
})();
