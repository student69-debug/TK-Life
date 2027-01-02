/* TK Life (named TK SchoolHub until 13 Dec 2026): one front door. Students see what each department shows them; staff see the 4 departments with their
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
  // the database library comes from a CDN: if it did not load, say so instead of a blank page
  if (!window.supabase || !window.supabase.createClient) {
    $('#hub').innerHTML = '<div class="card hub-card" role="alert"><p><b>เชื่อมต่อระบบไม่สำเร็จ</b></p><p class="muted">อินเทอร์เน็ตอาจช้าหรือหลุด ตรวจการเชื่อมต่อแล้วกดลองใหม่</p><button type="button" class="btn primary" style="min-height:44px" onclick="location.reload()">ลองใหม่</button></div>';
    return;
  }
  const sb = window.supabase.createClient(SA_CONFIG.supabaseUrl, SA_CONFIG.supabaseKey, { auth: { storage: authStorage } });
  const stamp = document.currentScript?.src.match(/\?v=[a-z0-9]+/i)?.[0] || '';
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; };

  /* ---- RC (27 Dec 2026): release switches (js/config.js TK_RELEASE), every one off unless it is exactly true AND the file belongs to this
     database, address and folder. Off = the pages below work as before and nothing new is loaded or asked. They only open the
     page's side: the database has its own switches (kill, allow-list) and decides every read and write again. ---- */
  const REL = (() => {
    const r = window.TK_RELEASE, api = String(SA_CONFIG.supabaseUrl).replace(/^https?:\/\//, '').split('/')[0];
    const fits = !!r && typeof r === 'object' && r.api === api && r.origin === location.origin && typeof r.base === 'string' && r.base.length > 1 && location.pathname.startsWith(r.base);
    return Object.fromEntries(['home', 'admin', 'confirmation', 'writes', 'sync'].map((k) => [k, fits && r.home === true && r[k] === true]));
  })();

  /* ---- who is on this page: account + session of the access token (never shown, never sent; the server decides rights) ---- */
  const idOf = (s) => { if (!s || !s.user) return ''; let c = null; try { c = JSON.parse(atob(String(s.access_token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { /* unreadable token: account only */ } return s.user.id + ' ' + ((c && c.session_id) || ''); };
  const uidOf = (id) => String(id || '').split(' ')[0];
  let live = null, shown = '';   // live = what the client last said (null = not asked yet, '' = nobody) · shown = whose data is on screen
  // every news about the session goes through here: another account = the page is emptied at once and starts over
  function seen(id) {
    live = id;
    if (!shown || !id || id === shown) return;
    if (uidOf(id) !== uidOf(shown) || grid) switched(); else shown = id;   // same person signed in again: the page stays, older requests are dropped
  }
  const ident = async () => { const r = await within(sb.auth.getSession(), 8000); if (!r || r.error || !r.data) throw new Error('session'); const id = idOf(r.data.session); seen(id); return id; };
  // nothing of the person on screen may stay: name, numbers, dialogs, children's data, kept modules, running draws
  function clearPage(text) {
    pageGen++; bootGen++; current = null; shown = ''; me = null; counts = {}; countWarning = '';
    countsReq = null; countsAt = countsNext = countsFails = 0; acKeep = acSc = null;
    dropStudent(); if (grid) { grid.unmount(); grid = null; } try { sessionStorage.removeItem('tklife-pic'); } catch (e) { /* */ }
    const d = $('#dialog-root'), hub = $('#hub');
    if (d) d.innerHTML = '';
    document.querySelectorAll('.cf-scrim').forEach((x) => x.remove());
    fivesMe = null; $('#hub-5s')?.remove(); hub.inert = false; document.body.classList.remove('modal-open');   // the 5S window sits outside #hub and is that person's
    hub.className = 'hub'; hub.innerHTML = `<div class="card hub-card" role="status"><p class="muted">${text}</p></div>`;
    if (window.Push && Push.badge) Push.badge(0);
  }
  function switched() { clearPage('บัญชีในเบราว์เซอร์นี้เปลี่ยนแล้ว กำลังเปิดหน้าใหม่…'); location.reload(); }

  // the 4 departments of the logo; sites are siblings on student69-debug.github.io
  const DEPTS = [
    { id: 'life', name: 'กิจการนักเรียน', site: 'Student Life', url: '../Student-Affairs---Thk/', ic: 'heart-handshake', logo: '../Student-Affairs---Thk/img/brand.webp' },
    { id: 'academic', name: 'วิชาการ', site: 'THK-Academic', url: '../THK-Academic/', ic: 'book-open', logo: '../THK-Academic/img/logo.png' },
    { id: 'general', name: 'บริหารทั่วไป', site: 'TK ONE SERVICES', url: '../TK-ONE_SERVICE/', ic: 'wrench', logo: '../TK-ONE_SERVICE/img/logo.webp' },
    // ฝ่ายบุคคล (owner, 14 Dec 2026): TK HR, its own developer; counts = public.hr_notices via hub_my_counts 'hr'; pushes tagged hr-…
    { id: 'hr', name: 'บริหารงานบุคคล', site: 'TK HR', url: '../TK-HR/', ic: 'users', logo: '../TK-HR/img/logo.png' },
  ];
  const dept = (id) => DEPTS.find((d) => d.id === id);
  // which department a notice belongs to (same split as public.hub_my_counts)
  // a notification's url alone (tapped push) names THK-Academic by its routes (none of them exists at Student Life)
  const ACAD = /^#\/(sv|tt|sub|lp|admins|academic|news|cal|mx|ol|fu|ns|rs|ev)([/?]|$)/;
  // TK ONE SERVICES is told by its sender tag, not by the link alone: some of its notices forgot the '#/repair/' of their link (2 Jan 2027).
  // Same list as file F-1 (hub_my_counts, rule 2); change both together
  const ONE = /^(nt-answer|nt-improve|nt-report|nt-team|tk-fb|tk-fb-answer|mail-new|mail-claim|mail-remind|mail-round|mail-expect|mail-expect-arrived|news-pr|news-pr-accept|news-pr-post|news-pr-reject|svc-after-hours)$/; // the same names as in hub_my_counts(): a new one is added to both
  const deptOf = (n) => (ONE.test(n.tag || '') ? 'general' : n.src === 'hr' || /^hr-/.test(n.tag || '') ? 'hr' : n.src === 'academic' || ACAD.test(n.url || '') ? 'academic' : /^#\/repair/.test(n.url || '') ? 'general' : 'life');
  // a notice link: only '#/…' routes of the department's site, never anything else from the data
  const noticeHref = (n) => { const d = dept(deptOf(n)); const u = n.url || ''; return d.id === 'general' || !/^#\/[\w\-/?=&.%]*$/.test(u) ? d.url : d.url + u; };

  /* ---- sign-in screen ---- */
  const GOOGLE_G = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const HERO_ART = [
    // school building
    `<svg viewBox="0 0 600 520" fill="none"><circle cx="460" cy="90" r="58" fill="#fff" opacity=".14"/><path d="M300 112V32" stroke="#fff" stroke-opacity=".55" stroke-width="4"/><path d="M302 32h52l-12 15 12 15h-52z" fill="#C70E14" opacity=".9"/>
      <path d="M110 220 300 112l190 108z" fill="#fff" opacity=".16"/><rect x="130" y="218" width="340" height="250" rx="6" fill="#fff" opacity=".10"/><rect x="20" y="300" width="110" height="168" rx="6" fill="#fff" opacity=".07"/><rect x="470" y="280" width="120" height="188" rx="6" fill="#fff" opacity=".07"/>
      <circle cx="300" cy="182" r="24" fill="#fff" opacity=".3"/><path d="M300 168v15l10 7" stroke="#111770" stroke-width="4" stroke-linecap="round"/>
      ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5].map((c) => `<rect x="${150 + c * 52}" y="${238 + r * 46}" width="34" height="28" rx="3" fill="#fff" opacity="${(r * 6 + c) % 5 === 1 ? '.45' : '.2'}"/>`).join('')).join('')}
      <rect x="276" y="424" width="48" height="44" rx="4" fill="#fff" opacity=".3"/><path d="M0 468h600" stroke="#fff" stroke-opacity=".25" stroke-width="3"/></svg>`,
    // dashboard
    `<svg viewBox="0 0 600 520" fill="none"><rect x="70" y="120" width="420" height="270" rx="18" fill="#fff" opacity=".13"/><rect x="100" y="150" width="170" height="14" rx="7" fill="#fff" opacity=".35"/>
      ${[90, 150, 120, 200, 165].map((h, i) => `<rect x="${110 + i * 50}" y="${360 - h}" width="32" height="${h}" rx="6" fill="#fff" opacity="${i === 3 ? '.6' : '.3'}"/>`).join('')}
      <circle cx="420" cy="260" r="48" stroke="#fff" stroke-opacity=".2" stroke-width="16"/><path d="M420 212a48 48 0 0 1 45 64" stroke="#C70E14" stroke-width="16" stroke-linecap="round" opacity=".9"/>
      <rect x="360" y="40" width="210" height="64" rx="14" fill="#fff" opacity=".2"/><circle cx="394" cy="72" r="16" fill="#fff" opacity=".55"/><path d="m386 72 6 6 11-12" stroke="#111770" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="422" y="64" width="120" height="14" rx="7" fill="#fff" opacity=".4"/>
      <rect x="40" y="340" width="190" height="120" rx="16" fill="#fff" opacity=".16"/><path d="M62 425c30-28 50 8 80-14s40-26 66-6" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/></svg>`,
    // parents on the phone
    `<svg viewBox="0 0 600 520" fill="none"><rect x="330" y="60" width="190" height="370" rx="30" fill="#fff" opacity=".14"/><rect x="350" y="96" width="150" height="90" rx="14" fill="#fff" opacity=".22"/><circle cx="425" cy="141" r="26" fill="#fff" opacity=".45"/>
      ${[0, 1, 2].map((i) => `<rect x="350" y="${206 + i * 52}" width="150" height="38" rx="10" fill="#fff" opacity=".18"/><rect x="364" y="${219 + i * 52}" width="${[90, 70, 105][i]}" height="12" rx="6" fill="#fff" opacity=".45"/>`).join('')}
      <path d="M190 150 270 180v70c0 52-36 86-80 100-44-14-80-48-80-100v-70z" fill="#fff" opacity=".16"/><path d="m158 248 22 22 44-48" stroke="#fff" stroke-opacity=".75" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  ];
  // sign-in page = Student Life's split screen (css .auth / .auth-hero / .auth-side, already in styles.css); its 3 hero pictures copied below
  const HERO_ICONS = [['heart-handshake', 'กิจการนักเรียน'], ['book-open', 'วิชาการ'], ['wrench', 'บริหารทั่วไป'], ['users', 'บริหารงานบุคคล'], ['bell', 'แจ้งเตือนทุกฝ่าย']];
  let heroTimer = null, statsReq = null;

  function signInScreen(msg, stu) {
    stu = stu ?? ls.get('hub-si') !== 'staff';   // students are the majority: their tab first
    current = null; pageGen++; bootGen++;
    const field = (ic, inner, eye) => `<div class="input-ic">${icon(ic, 'i16')}${inner}${eye ? `<button type="button" class="eye" data-eye aria-label="แสดงรหัสผ่าน">${icon('eye', 'i16')}</button>` : ''}</div>`;
    if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
    const hub = $('#hub');
    hub.className = 'hub gate auth-mode';
    hub.innerHTML = `<div class="auth">
      <aside class="auth-hero">
        <div class="auth-art" aria-hidden="true">${HERO_ART.map((a, i) => `<div class="auth-slide${i ? '' : ' on'}">${a}</div>`).join('')}</div>
        <div class="auth-hero-top"><div class="brand-mark hub-mark-clear"><img src="img/hub-mark-clear.png${stamp}" alt=""></div><div><b>โรงเรียนธรรมศาสตร์คลองหลวงวิทยาคม</b><span>ศูนย์รวมทุกฝ่าย</span></div></div>
        <div class="auth-hero-body">
          <span class="auth-pill">${icon('sparkles', 'i16')} ศูนย์รวมทุกฝ่าย</span>
          <div class="auth-title">ทุกฝ่ายของโรงเรียน<br><em>ครบในที่เดียว</em></div>
          <p class="auth-lead">นักเรียนรับข่าวสารและเมนูของทุกฝ่ายในหน้าเดียว · ครูเข้าเว็บของแต่ละฝ่าย พร้อมแจ้งเตือนของทุกฝ่าย ด้วยบัญชีเดียวกับ Student Life</p>
          <div class="auth-chips">${HERO_ICONS.map(([ic, t]) => `<span>${icon(ic, 'i16')}${t}</span>`).join('')}</div>
          <div class="auth-stats" id="auth-stats">${[['graduation-cap', 'students', 'นักเรียน'], ['school', 'rooms', 'ห้องเรียน'], ['users', 'staff', 'บุคลากร']].map(([ic, k, t]) => `<div class="auth-stat">${icon(ic, 'i16')}<b data-k="${k}">–</b><span>${t}</span></div>`).join('')}</div>
        </div>
        <div class="auth-dots" role="group" aria-label="ภาพประกอบ">${HERO_ART.map((_, i) => `<button type="button" class="${i ? '' : 'on'}" data-slide="${i}" aria-label="ภาพที่ ${i + 1}"></button>`).join('')}</div>
      </aside>
      <section class="auth-side">
        <div class="auth-side-top">${icon('shield-check', 'i16')}<span>ข้อมูลเข้ารหัส · เห็นเฉพาะส่วนที่มีสิทธิ์</span></div>
        <div class="auth-form-wrap"><div class="auth-form hub-box">
          <div class="auth-welcome"><div class="auth-logo"><img src="img/logo-full.png${stamp}" alt="ศูนย์รวมทุกฝ่าย"></div><h2>ยินดีต้อนรับ</h2><p class="muted">เข้าสู่ศูนย์รวมทุกฝ่าย · โรงเรียนธรรมศาสตร์คลองหลวงวิทยาคม</p></div>
          <div class="login-tabs" role="tablist"><button type="button" class="${stu ? 'on' : ''}" data-si="stu" role="tab" aria-selected="${stu}">${icon('graduation-cap', 'i16')}นักเรียน</button><button type="button" class="${stu ? '' : 'on'}" data-si="staff" role="tab" aria-selected="${!stu}">${icon('briefcase', 'i16')}ครู / บุคลากร</button></div>
          ${msg ? `<div class="notice warn">${esc(msg)}</div>` : ''}
          <form class="hub-f" id="si-s" novalidate${stu ? '' : ' hidden'}>
            <div class="field"><label>รหัสนักเรียน <span class="req">*</span></label>${field('hash', `<input class="input mono" name="sid" required ${UI.numAttrs('sid')}>`)}</div>
            <div class="field"><label>เลขประจำตัวประชาชน <span class="req">*</span></label>${field('id-card', `<input class="input mono" name="cid" required ${UI.numAttrs('cid').replace(/type="[^"]*"/, 'type="password"')}>`, true)}</div>
            <button class="btn primary" type="submit">เข้าสู่ระบบ ${icon('arrow-right', 'i16')}</button>
            <p class="muted small">ใช้รหัสเดียวกับหน้านักเรียนของ Student Life</p></form>
          <form class="hub-f" id="si" novalidate${stu ? ' hidden' : ''}>
            <div class="field"><label>อีเมล <span class="req">*</span></label>${field('mail', '<input class="input" type="email" name="email" required autocomplete="email" placeholder="name@thk.ac.th">')}</div>
            <div class="field"><div class="field-head"><label>รหัสผ่าน <span class="req">*</span></label><a href="../Student-Affairs---Thk/">ลืมรหัสผ่าน?</a></div>${field('lock', '<input class="input" type="password" name="password" required autocomplete="current-password" placeholder="••••••••">', true)}</div>
            <label class="auth-remember" title="ถ้าปิดไว้ จะออกจากระบบเมื่อปิดเบราว์เซอร์ (เหมาะกับเครื่องที่ใช้ร่วมกัน)"><input type="checkbox" name="remember" ${remembers() ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span>จดจำฉัน 30 วัน</span></label>
            <button class="btn primary" type="submit">เข้าสู่ระบบ ${icon('arrow-right', 'i16')}</button>
            <div class="auth-or"><span>หรือ</span></div>
            <button type="button" class="btn auth-google" id="si-g"><span class="g">${GOOGLE_G}</span><span>เข้าสู่ระบบด้วยบัญชี Google</span></button>
            <p class="muted small">ยังไม่มีบัญชี / ลืมรหัสผ่าน: ทำที่ <a href="../Student-Affairs---Thk/">Student Life</a> แล้วกลับมาที่หน้านี้</p></form>
        </div></div>
        <div class="auth-foot">© 2569 โรงเรียนธรรมศาสตร์คลองหลวงวิทยาคม</div>
      </section></div>`;
    UI.refreshIcons();
    // slides change every 6 s (not with reduced motion); dots switch them
    const slides = hub.querySelectorAll('.auth-slide'), dots = hub.querySelectorAll('.auth-dots button');
    let cur = 0;
    const show = (n) => { cur = (n + slides.length) % slides.length; slides.forEach((x, i) => x.classList.toggle('on', i === cur)); dots.forEach((x, i) => x.classList.toggle('on', i === cur)); };
    dots.forEach((d) => d.addEventListener('click', () => show(+d.dataset.slide)));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) heroTimer = setInterval(() => { if (!document.hidden) show(cur + 1); }, 6000);
    // counts only (login_stats is the anon function Student Life's sign-in page uses; no personal data)
    // public counts, kept 20 min in this tab (was asked again on every tab switch of this screen)
    const box = hub.querySelector('#auth-stats');
    const showStats = (data) => box.querySelectorAll('[data-k]').forEach((b) => { b.textContent = Number(data[b.dataset.k] || 0).toLocaleString('th-TH'); });
    let kept = null; try { kept = JSON.parse(sessionStorage.getItem('tklife-stats')); } catch (x) { /* */ }
    if (kept && kept.d && Date.now() - kept.t < 20 * 60e3) showStats(kept.d);
    else (statsReq ||= sb.rpc('login_stats')).then(({ data, error }) => {
      statsReq = null;
      if (error || !data) { box.hidden = true; return; }
      try { sessionStorage.setItem('tklife-stats', JSON.stringify({ t: Date.now(), d: data })); } catch (x) { /* */ }
      showStats(data);
    }, () => { statsReq = null; box.hidden = true; });
    const g = $('#hub');
    g.querySelectorAll('[data-si]').forEach((b) => b.addEventListener('click', () => { if (signing) return UI.toast(BUSY, 'error'); ls.set('hub-si', b.dataset.si); signInScreen('', b.dataset.si === 'stu'); }));
    g.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      b.innerHTML = icon(show ? 'eye-off' : 'eye', 'i16'); UI.refreshIcons();
    }));
    $('#si').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button[type=submit]');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      if (signing) return UI.toast(BUSY, 'error');
      b.disabled = true; ls.set('sa-remember', f.remember.checked ? '1' : '0');
      let error;
      try { ({ error } = await within(hold(sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value })), 20000)); }
      catch (x) { b.disabled = false; return UI.toast('เชื่อมต่อไม่ได้ ลองอีกครั้ง', 'error'); }
      b.disabled = false;
      if (error) return UI.toast('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'error');
      ls.set('sa-login-at', String(Date.now())); boot();
    });
    $('#si-s').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button[type=submit]');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      if (signing) return UI.toast(BUSY, 'error');
      b.disabled = true; b.textContent = 'กำลังเข้าสู่ระบบ…';
      try { await hold(studentSignIn(f.sid.value.trim(), f.cid.value.trim().toUpperCase(), () => { if ($('#si-wait')) return; f.insertAdjacentHTML('beforeend', '<div class="notice warn" id="si-wait" role="status"><span><b>ขณะนี้มีผู้เข้าสู่ระบบพร้อมกันจำนวนมาก</b><br>ระบบจะเข้าให้อัตโนมัติ อาจใช้เวลาหลายนาที กรุณาเปิดหน้านี้ไว้ ไม่ต้องกดซ้ำ</span></div>'); })); ls.set('sa-login-at', String(Date.now())); boot(); }
      catch (err) { $('#si-wait')?.remove(); b.disabled = false; b.innerHTML = 'เข้าสู่ระบบ ' + icon('arrow-right', 'i16'); UI.refreshIcons(); UI.toast(err.message, 'error'); }
    });
    $('#si-g').addEventListener('click', () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }));
  }
  // one sign-in at a time: both forms share sa-remember and one session, and a request cut by within() still runs on
  let signing = 0;
  const BUSY = 'กำลังเข้าสู่ระบบอยู่ รอสักครู่';
  const hold = (p) => { signing++; Promise.resolve(p).catch(() => {}).finally(() => { signing--; }); return p; };
  // students: the hidden account of Student Life's นักเรียน tab (edge function parent-activate checks student id + national id)
  async function studentSignIn(studentId, cid, onWait) {
    let last;
    // the first sign-in makes an account: about 330 ms of the database, 5,500 of them = 15 minutes of work. Asking again quickly throws away work already done and nobody
    // gets in (tools/rc/loadmodel.mjs), so in a crowd each person comes back at a moment of their own: within 1, 2, 4, 8, 10 minutes. One quick failure = one quick try
    for (let n = 0; n < 12; n++) {
      const t0 = Date.now();
      try {
        const res = await fetch(SA_CONFIG.supabaseUrl + '/functions/v1/parent-activate', { method: 'POST', headers: { apikey: SA_CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId, cid }), signal: limitSignal(60000) });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body?.token) {
          ls.set('sa-remember', '1');
          const r = await within(hold(sb.auth.verifyOtp({ token_hash: body.token, type: 'email' })), 15000);
          if (!r.error) return;
          last = new Error('เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง');
        } else if (res.status === 429) throw Object.assign(new Error('ใส่ผิดหลายครั้ง ระบบล็อกไว้ชั่วคราว ลองใหม่ภายหลัง'), { final: true });
        else if (res.status === 403) throw Object.assign(new Error('บัญชีนี้ใช้ไม่ได้ (ไม่ได้อยู่ในสถานะกำลังศึกษา)'), { final: true });
        else if (!res.ok && res.status < 500) throw Object.assign(new Error('รหัสนักเรียนหรือเลขประจำตัวประชาชนไม่ถูกต้อง'), { final: true });
        else last = new Error('ระบบไม่ว่าง ลองอีกครั้ง');
      } catch (e) { if (e.final) throw e; last = last || new Error('เชื่อมต่อไม่ได้ ลองอีกครั้ง'); }
      if (n === 11) break;
      const quick = n === 0 && Date.now() - t0 < 8000;
      if (!quick && onWait) onWait();
      await new Promise((r) => setTimeout(r, quick ? 1500 + Math.random() * 2500 : 5000 + Math.random() * Math.min(600e3, 60e3 * 2 ** n)));
    }
    throw last;
  }

  /* ---- pages ---- */
  const head = (name, sub) => `<header class="hub-top"><img src="img/hub-mark.png${stamp}" alt="" width="40" height="40"><div class="grow"><b>ศูนย์รวมทุกฝ่าย</b><span class="muted small">${esc(sub)}</span></div>
    <span class="hub-me">${esc(name)}</span><button type="button" class="icon-btn" data-out title="ออกจากระบบ" aria-label="ออกจากระบบ">${icon('log-out')}</button></header>`;
  const hello = () => { const h = new Date(Date.now() + 7 * 36e5).getUTCHours(); return h < 12 ? 'สวัสดีตอนเช้า' : h < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น'; };

  function tile(d, n) {
    const inner = `${d.logo ? `<img class="hub-dlogo" src="${esc(d.logo)}" alt="" width="72" height="72" loading="lazy">` : `<span class="hub-ic">${icon(d.ic)}</span>`}<b>${esc(d.name)}</b><span class="muted small">${esc(d.site)}</span>${n ? `<span class="hub-count" aria-label="แจ้งเตือนใหม่ ${n}">${n > 99 ? '99+' : n}</span>` : ''}`;
    return d.soon ? `<div class="hub-tile soon hub-t-${d.id}" aria-disabled="true">${inner}</div>` : `<a class="hub-tile hub-t-${d.id}" href="${esc(d.url)}">${inner}</a>`;
  }

  /* bottom bar on phones / tablets (owner, 13 Dec 2026, Student Life's bar as the example: "อยากได้เหมือนรูปที่ 1 เมื่อกดหน้าแรกให้มาในรูปที่ 2"):
     หน้าแรก = this page · ค้นหา = Student Life's student search · round เมนู = the 4 departments · แจ้งเตือน = counts per department · ฉัน = account.
     Shown by the same CSS as Student Life's bar (.tabbar: phones ≤ 820 px and touch tablets); computers keep the page as it is. */
  let counts = {}, me = null, countWarning = '';
  const num = (v) => Math.max(0, Math.floor(Number(v)) || 0);
  const total = () => DEPTS.reduce((t, d) => t + (num(counts[d.id])), 0);
  const tabBar = () => `<nav class="tabbar hub-tabbar" aria-label="เมนูลัด">
    <a href="#" class="on" aria-current="page" data-hub-tb="home">${icon('house')}<span>หน้าแรก</span></a>
    ${onlyCentral(me) ? '' : `<button type="button" data-hub-tb="search">${icon('search')}<span>ค้นหา</span></button>`}
    <button type="button" class="tb-main" data-hub-tb="menu" aria-label="เปิดเมนูทุกฝ่าย">${icon('layout-grid')}<span>เมนู</span></button>
    <button type="button" class="tb-bell" data-hub-tb="bell" aria-label="การแจ้งเตือน">${icon('bell')}<span>แจ้งเตือน</span><b class="bell-n">${total() ? (total() > 99 ? '99+' : total()) : ''}</b></button>
    <button type="button" data-hub-tb="me" aria-label="บัญชีของฉัน">${icon('circle-user-round')}<span>ฉัน</span></button></nav>`;
  /* ---- notices of every department in one list, and งานของฉัน (teachers; owner, 2 Jan 2027) ----
     Only what already exists: each inbox is read with the person's own rights (own rows only), "new" follows the rule of hub_my_counts, so a list and its
     number agree. Nothing is marked as read here: each department's own bell does that, as before. */
  const INBOX = 100;
  async function readInbox() {
    const id = live, get = (t, src) => within(sb.from(t).select('id,title,body,url,tag,at,read_at').order('at', { ascending: false }).limit(INBOX), 10000).then(({ data, error }) => { if (error) throw error; return (data || []).map((x) => ({ ...x, src })); });
    const [a, b, c, m] = await Promise.allSettled([get('notices', 'life'), get('acad_notices', 'academic'), get('hr_notices', 'hr'), within(rpc('acad_bell_marks'), 10000)]);
    if (live !== id) return null;
    const mk = m.status === 'fulfilled' && m.value ? m.value : {}, seen = Math.max(0, ...[mk.at, mk.cleared].map((x) => Date.parse(x) || 0)), since = Date.now() - 14 * 864e5;
    const list = [a, b, c].flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).map((x) => { const at = Date.parse(x.at) || 0;
      return { ...x, t: at, dept: x.src === 'life' && (/^#\/repair/.test(x.url || '') || (counts.rule === 2 && ONE.test(x.tag || ''))) ? 'general' : x.src, fresh: !x.read_at && at > since && (x.src !== 'academic' || at > seen) }; });
    return { list: list.sort((x, y) => y.t - x.t), bad: [[a, 'กิจการนักเรียน · บริหารทั่วไป'], [b, 'วิชาการ'], [c, 'บริหารงานบุคคล']].filter(([r]) => r.status !== 'fulfilled').map((x) => x[1]) };
  }
  // the page of a notice: TK ONE SERVICES writes '#/repair/…' for its own '#/…' (nt- / tk-fb without it)
  const inboxHref = (x) => { const u = String(x.url || ''), one = ONE.test(x.tag || '') || x.dept === 'general', d = dept(one ? 'general' : x.dept), r = one ? u.replace(/^#\/repair\/?/, '#/') : u; return /^#\/[\w\-/?=&.%]*$/.test(r) ? d.url + r : d.url; };
  const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'เมื่อสักครู่' : m < 60 ? m + ' นาทีที่แล้ว' : m < 1440 ? Math.floor(m / 60) + ' ชั่วโมงที่แล้ว' : new Date(t).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: '2-digit' }); };
  function openInbox(sick, first) {
    let pick = dept(first) ? first : '', box = null;
    const d = UI.dialog({ title: 'การแจ้งเตือน', footer: '<button type="button" class="btn ghost" style="min-height:44px" data-close>ปิด</button>', body: '<div id="hub-inbox"></div>' }), el = d.form.querySelector('#hub-inbox');
    const draw = () => { if (!el.isConnected) return; const all = box ? box.list.filter((x) => !pick || x.dept === pick) : [];
      el.innerHTML = `${num(sick) ? `<button type="button" class="hub-bell-row" data-hub-watch style="width:100%;text-align:left"><span class="grow"><b>เฝ้าระวังระบบ</b><span class="muted small"> · พบความผิดปกติ</span></span><span class="hub-count">${num(sick)}</span></button>` : ''}
        <div class="hub-ib-f" role="group" aria-label="เลือกฝ่าย">${[['', 'ทุกฝ่าย', total()], ...DEPTS.map((x) => [x.id, x.name, num(counts[x.id])])].map(([k, t, n]) => `<button type="button" data-ib="${k}" aria-pressed="${pick === k}">${esc(t)}${n ? ` <b class="hub-count">${n > 99 ? '99+' : n}</b>` : ''}</button>`).join('')}</div>
        ${!box ? '<p class="muted" role="status">กำลังโหลด…</p>' : `${box.bad.length ? `<div class="notice warn" role="alert">โหลดไม่สำเร็จ: ${esc(box.bad.join(' · '))}</div>` : ''}<div class="hub-bell">${all.map((x) => `<a class="hub-bell-row${x.fresh ? ' new' : ''}" href="${esc(inboxHref(x))}"><span class="grow"><b>${esc(x.title)}</b>${x.body ? `<br><span class="small">${esc(x.body)}</span>` : ''}<br><span class="muted small">${esc(dept(x.dept).name)} · ${esc(ago(x.t))}${x.fresh ? ' · ใหม่' : ''}</span></span>${icon('chevron-right', 'i16')}</a>`).join('') || '<p class="muted">ยังไม่มีแจ้งเตือน</p>'}</div>
        <p class="muted small">ตัวเลขสีแดง = ยังไม่ได้อ่านใน 14 วัน · หายเมื่อเปิดกระดิ่งในเว็บของฝ่ายนั้น (ของบริหารทั่วไปหายเมื่อเปิดกระดิ่งใน Student Life)</p>`}`; UI.refreshIcons(); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-ib]'); if (b) { pick = b.dataset.ib; draw(); el.querySelector(`[data-ib="${pick}"]`)?.focus(); } });
    draw(); const p = current; readCounts().then(async (c) => { if (current !== p) return; showCounts(p, c); const r = await readInbox(); if (!r || current !== p) return; box = r; draw(); });   // numbers first: the list follows the rule they were counted with
  }
  // a department is listed here when it has a function that says what waits for the signed-in account (its own rights). note = what that function does not cover.
  // To add one: a row with the function's name; request text for the departments: TK_LIFE_MY_TASKS_REQUEST.md
  const TASKS = [
    ['academic', 'acad_todo', (r) => [['ev', 'แบบประเมินการจัดสอบรอคุณตอบ', 'ev'], ['ns', 'คำขอ / นัดนิเทศรอคุณตอบ', 'ns?tab=plan&who=me'], ['fu', 'TK Follow Up: รายงานรอคุณตรวจ', 'fu?tab=status&s=check'], ['back', 'TK Follow Up: รายงานของคุณถูกส่งกลับให้แก้', 'fu'], ['fug', 'TK Follow Up: รายงานกลุ่มสาระรอรับ', 'fu?tab=school'], ['fugb', 'TK Follow Up: รายงานกลุ่มถูกส่งกลับ', 'fu?tab=group']].map(([k, text, route]) => ({ n: num(r[k]), text, route }))],
    ['academic', 'lp_inbox', (r) => [{ n: num(r.wait), text: 'แผนการสอนรอคุณตรวจ', route: 'lp?tab=check' }, { n: r.returned === true ? 1 : 0, text: 'แผนการสอนของคุณถูกส่งกลับให้แก้', route: 'lp' }]],
    ['academic', 'ss_sign_todo', (r) => [{ n: Array.isArray(r) ? r.length : 0, text: 'รอคุณลงลายมือชื่อแบบจัดสอนแทน / แลกคาบ', route: /^[0-9a-f-]{36}$/.test(r[0]?.leave_id || '') ? 'sub/form/' + r[0].leave_id : 'sub' }]],
    ['general', 'sb_me', (r) => [{ n: r.on === true ? num(r.waiting) : 0, text: 'งานสารบรรณ: เรื่องรอคุณดำเนินการ', route: 'sb/queue' }]],
  ];
  const TASK_NOTE = { life: 'ทุกงานของฝ่ายนี้ · แตะเพื่อดูที่เว็บของฝ่าย', academic: 'เฉพาะคาบสอนแทนวันนี้ และผลนิเทศห้องเรียน', general: 'เฉพาะแจ้งซ่อม ห้องประชุม ขอใช้รถ ความปลอดภัย และพัสดุ', hr: 'ทุกงานของฝ่ายนี้ · แตะเพื่อดูที่เว็บของฝ่าย' };
  let tasksKept = null;
  function readTasks(fresh) {   // kept one minute, asked only when the page is opened
    const id = live; if (!fresh && tasksKept && tasksKept.id === id && Date.now() - tasksKept.t < 60e3) return tasksKept.p;
    const p = Promise.allSettled(TASKS.map(([, fn]) => within(rpc(fn), 10000))).then((a) => { const out = Object.fromEntries(DEPTS.map((d) => [d.id, { items: [], bad: false, note: TASK_NOTE[d.id] }]));
      a.forEach((r, i) => { const [d, , f] = TASKS[i]; if (r.status !== 'fulfilled') { out[d].bad = true; return; } if (r.value) out[d].items.push(...f(r.value).filter((x) => x.n > 0)); });
      if (Object.values(out).some((x) => x.bad)) tasksKept = null; return out; });
    tasksKept = { id, t: Date.now(), p }; return p;
  }
  function tbOpen(k, sick) {
    if (k === 'home') { window.scrollTo({ top: 0, behavior: 'smooth' }); return refresh(30e3); }
    const close = '<button type="button" class="btn ghost" data-close>ปิด</button>';
    if (k === 'search') return findMenu();
    if (k === 'menu') UI.dialog({ title: 'ทุกฝ่าย', footer: close, body: `<div class="hub-tiles">${DEPTS.map((d) => tile(d, num(counts[d.id]))).join('')}</div>` });
    if (k === 'bell') UI.dialog({ title: 'แจ้งเตือนของฉัน', footer: close, body: `${countWarning}<div class="hub-bell">${num(sick) ? `<button type="button" class="hub-bell-row" data-hub-watch style="width:100%;text-align:left"><span class="grow"><b>เฝ้าระวังระบบ</b><span class="muted small"> · พบความผิดปกติ</span></span><span class="hub-count">${num(sick)}</span>${icon('chevron-right', 'i16')}</button>` : ''}${DEPTS.filter((d) => !d.soon).map((d) => { const n = num(counts[d.id]);
      return `<a class="hub-bell-row" href="${esc(d.url)}"><span class="grow"><b>${esc(d.name)}</b><span class="muted small"> · ${esc(d.site)}</span></span>${n ? `<span class="hub-count">${n > 99 ? '99+' : n}</span>` : countWarning ? '—' : '<span class="muted small">ไม่มีใหม่</span>'}${icon('chevron-right', 'i16')}</a>`; }).join('')}</div>
      <p class="muted small">แจ้งเตือนที่ยังไม่ได้อ่านใน 14 วันล่าสุด · กดเพื่อเปิดกระดิ่งในเว็บของฝ่ายนั้น</p>` });
    if (k === 'me' && me) UI.dialog({ title: 'บัญชีของฉัน', body: `<p><b>${esc(me.name || '')}</b><br><span class="muted">${esc(me.email || '')}</span></p>`,
      footer: `${close}<button type="button" class="btn ghost" data-hub-new>${icon('sparkles', 'i16')}มีอะไรใหม่</button><button type="button" class="btn accent" data-out>${icon('log-out', 'i16')}ออกจากระบบ</button>` });
    UI.refreshIcons();
  }
  /* ---- มีอะไรใหม่ (CLAUDE.md rule: a changelog for every user-visible change; owner, 15 Dec 2026: "แก้ให้มันจบๆ"): add a line here with each change ---- */
  const CHANGES = [
    ['2 ม.ค. 2570', 'แสดงรูปโปรไฟล์ของคุณที่หน้าแรกและหน้า "ฉัน" · ใช้รูปเดียวกับ Student Life และ TK-Academic เปลี่ยนที่เว็บใดเว็บหนึ่งแล้วเห็นเหมือนกัน'],
    ['2 ม.ค. 2570', 'หน้าครู: ตัวเลขแจ้งเตือนรวมอยู่ที่ปุ่มเมนู · กดตัวเลขสีแดงบนการ์ดฝ่ายเพื่อดูแจ้งเตือนของฝ่ายนั้น · ปุ่ม "งานของฉัน" รวมงานที่รอคุณ · กระดิ่งด้านบนเป็นประวัติแจ้งเตือนรวมทุกฝ่าย'],
    ['2 ม.ค. 2570', 'หน้าครู: ปุ่มเมนูตรงกลางด้านล่างแสดงทางเข้าเว็บไซต์ทั้ง 4 ฝ่ายพร้อมโลโก้ กดแล้วเข้าเว็บของฝ่ายได้ทันที'],
    ['2 ม.ค. 2570', 'หน้าครู: แสดงเฉพาะเมนูที่ผู้ดูแลเปิดให้ครู ทั้งหน้าแรก หน้าเมนู และหน้าค้นหา · ไม่มีทางลัดเดิมและปุ่ม "ใช้หน้าเดิม" แล้ว · แจ้งเตือนของทุกฝ่ายเหมือนเดิม'],
    ['1 ม.ค. 2570', 'หน้าเฝ้าระวังระบบ (เจ้าของระบบ): จำนวนผู้ใช้ สถานะระบบ ทยอยเปิดนักเรียนอัตโนมัติ แจ้งเตือนเมื่อผิดปกติ และปุ่มกลับหน้าเดิม'],
    ['31 ธ.ค. 2569', 'หน้าจัดการเมนูแบบง่าย (ผู้ดูแลส่วนกลาง): เพิ่ม แก้ไข ปิดเมนู เลือกผู้ใช้และตำแหน่งในหน้าเดียว บันทึกแล้วมีผลทันที'],
    ['31 ธ.ค. 2569', 'ช่วงที่มีผู้ใช้พร้อมกันจำนวนมาก: เมนูขึ้นก่อน คะแนนและงานค้างทยอยตามมา · ระบบเข้าให้อัตโนมัติ ไม่ต้องรีเฟรช'],
['31 ธ.ค. 2569', 'หน้าเมนูของนักเรียน: แตะเมนูแล้วเปิดบริการนั้นทันที ปิดแล้วกลับมาหน้าเมนูเดิม · การ์ด "งานที่รอคุณ" และตัวเลขบนกระดิ่ง · สถานะคำขอออก ห้องพยาบาล ปค.03 / ปค.04 เก็บของได้ และกลุ่ม LINE อยู่ในหน้าเมนู'],
    ['31 ธ.ค. 2569', 'เมนู TK Online Classroom ของฝ่ายวิชาการ เปลี่ยนชื่อที่แสดงเป็น "กลุ่ม LINE ห้องเรียน" · ค้นหาด้วยชื่อเดิมได้'],
    ['31 ธ.ค. 2569', 'หน้าจัดการเมนู (ผู้อนุมัติหลัก): แก้หลายเมนูพร้อมกัน เลือกตำแหน่งแสดงได้ 4 แบบ · ยืนยันกลุ่มผู้มองเห็นเองได้ทุกเมนู รวมเมนูที่ติด Hold · เตือนเมื่อสิทธิ์จากฝ่ายเปลี่ยน'],
    ['31 ธ.ค. 2569', 'หน้าจัดการเมนูแบบใหม่ (ผู้ดูแล): สวิตช์เปิด–ปิดรายเมนู เลือกกลุ่มที่เห็น ปุ่มดาวขึ้นหน้าแรก คำขอจากฝ่ายพร้อมตัวเลขแจ้งเตือน และย้อนกลับจากประวัติ'],
    ['29 ธ.ค. 2569', 'หน้าเมนูใหม่: มีทางลัดเดิมของทุกฝ่ายครบ · ปุ่ม "ใช้หน้าเดิม" อยู่ท้ายหน้าแรก และเครื่องนี้จะจำไว้จนกว่าจะกด "ใช้หน้าใหม่"'],
    ['27 ธ.ค. 2569', 'ออกจากระบบแล้วซ่อนข้อมูลทันที และบอกถ้าระบบยังไม่ยืนยันการออก · ถ้ามีคนเข้าบัญชีอื่นในเบราว์เซอร์เดียวกัน หน้านี้ล้างข้อมูลเดิมแล้วเปิดใหม่เอง · แตะแจ้งเตือนข่าว ปฏิทิน และงานอื่นของฝ่ายวิชาการแล้วเปิดเว็บวิชาการถูกหน้า'],
    ['25 ธ.ค. 2569', 'หน้านักเรียน: นักเรียนทีมงาน 5ส. มีปุ่ม "ตรวจ 5ส." เปิดหน้าตรวจเขตพื้นที่ของฝ่ายบริหารทั่วไปได้ในหน้านี้เลย'],
    ['19 ธ.ค. 2569', 'บัญชีนักศึกษาฝึกประสบการณ์ไม่เห็นหน้ารวมทุกฝ่ายแล้ว ขึ้นข้อความว่าใช้ได้เฉพาะ TK HR พร้อมปุ่มไปที่ TK HR'],
    ['18 ธ.ค. 2569', 'หน้ารวมทุกฝ่าย (ครู): ไอคอนของฝ่ายกิจการนักเรียนแสดงเฉพาะแอปที่ผู้ดูแลเปิดให้คุณใช้ · แอปอื่นกด "เข้าแอป" เพื่อดูทั้งหมด'],
    ['18 ธ.ค. 2569', 'ถ้าฐานข้อมูลมีผู้ใช้มากหรือเชื่อมต่อขัดข้องชั่วคราว จะขึ้นข้อความภาษาไทยและลองใหม่ให้เอง ไม่เด้งกลับหน้าเข้าสู่ระบบ'],
    ['18 ธ.ค. 2569', 'หน้าครูอัปเดตเฉพาะตัวเลขแจ้งเตือน ไม่โหลดทั้งหน้าใหม่ · เปิดหน้าซ้ำเร็วขึ้นและใช้อินเทอร์เน็ตน้อยลง'],
    ['17 ธ.ค. 2569', 'ใช้ชื่อชั่วคราว "ศูนย์รวมทุกฝ่าย" ระหว่างรอผู้บริหารพิจารณาชื่อ'],
    ['17 ธ.ค. 2569', 'โลโก้ใหม่ (ไอคอนแอป แท็บเบราว์เซอร์ หน้าเข้าสู่ระบบ และหัวหน้า) · ยังไม่ใส่ข้อความใต้โลโก้'],
    ['17 ธ.ค. 2569', 'หน้าครูแบ่งเป็นหมวดตามฝ่าย (กิจการนักเรียน วิชาการ บริหารทั่วไป บริหารงานบุคคล) แต่ละหมวดมีไอคอนเมนูให้กดเข้าหน้านั้นได้ทันที ฝ่ายเป็นคนเลือกไอคอนเอง · ปุ่ม "เข้าแอป" ไปหน้าแรกของฝ่าย'],
    ['15 ธ.ค. 2569', 'ออกจากระบบแล้วปิดการแจ้งเตือนของเครื่องนั้นด้วย (รวมออกจากระบบที่เว็บฝ่ายอื่นบนเครื่องเดียวกัน) · กดแจ้งเตือนก่อนเข้าสู่ระบบ เข้าเสร็จแล้วพาไปหน้านั้นให้ · เน็ตช้าหรือเว็บฝ่ายอื่นล่ม หน้าไม่ค้าง มีปุ่มลองใหม่'],
    ['15 ธ.ค. 2569', 'กดเข้าเว็บของฝ่ายจากหน้าเลือกฝ่ายแล้ว ปุ่มหน้าแรกของฝ่ายพากลับมาหน้าเลือกฝ่าย (เมื่อฝ่ายนั้นรองรับ) · ตัวเลขแจ้งเตือนฝ่ายวิชาการหายเมื่อเปิดกระดิ่งของวิชาการแล้ว'],
    ['14 ธ.ค. 2569', 'เพิ่มฝ่ายบริหารงานบุคคล (TK HR) พร้อมตัวเลขแจ้งเตือนและเมนูในช่องค้นหา · แจ้งเตือนเมื่อมีการเข้าสู่ระบบบัญชีครู / บุคลากร · หน้านักเรียนเปิดเร็วขึ้น'],
    ['14 ธ.ค. 2569', 'หน้านักเรียนมีข่าวสารฝ่ายวิชาการแบบสไลด์ และไอคอนกลุ่ม LINE ห้องเรียนแยกตามบุตรหลานแต่ละคน'],
    ['13 ธ.ค. 2569', 'ชื่อและโลโก้ใหม่ · ติดตั้งเป็นแอปได้ มีการแจ้งเตือนและตัวเลขแดงบนไอคอน · ค้นหาเมนูของทุกฝ่าย · แถบเมนูด้านล่างสำหรับครู'],
  ];
  function whatsNew() {
    UI.dialog({ title: 'มีอะไรใหม่', footer: '<button type="button" class="btn ghost" style="min-height:44px" data-close>ปิด</button>',
      body: `<ul class="hub-news">${CHANGES.map(([d, t]) => `<li><b>${esc(d)}</b><br>${esc(t)}</li>`).join('')}</ul>` });
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-hub-new]')) { e.preventDefault(); whatsNew(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-hub-tb]'); if (b) { e.preventDefault(); tbOpen(b.dataset.hubTb); } });

  /* menu search (owner, 13 Dec 2026): type a few letters, see every department's menus that contain them, with the department's name;
     tap = open that page on the department's own site (its own rights apply). Catalogue: js/menus.js. */
  // owner, 13 Dec 2026 (option ข): a department's "หน้าแรก" (empty route) comes back to this page, where the departments are chosen
  const menuHref = (m) => { const d = dept(m[0]); return !m[2] ? './' : d.url + (/^[\w\-/?=&.%]*$/.test(m[2]) ? '#/' + m[2] : ''); };
  const findIn = (q) => { const k = q.trim().toLowerCase().replace(/\s+/g, ' '); return DEPTS.flatMap((d) => menusOf(d.id)).filter((m) => (!k || (m[1] + ' ' + (m[3] || '')).toLowerCase().includes(k)
    // a department's name finds all its menus, but only from 3 letters (else "ก" would list every กิจการนักเรียน menu)
    || (k.length >= 3 && (dept(m[0]).name + ' ' + dept(m[0]).site).toLowerCase().includes(k)))); };
  /* one section per department with its menu icons (owner, 17 Dec 2026, spec docs/specs/2026-12-17-dept-menu-sections-design.md):
     each department lists its icons in <its url>hub-menu.json [{label, icon, route, words}]; TK Life's own list (js/menus.js) until it does */
  const cleanMenu = (id, list) => (Array.isArray(list) ? list : []).slice(0, 24).filter((x) => x && typeof x.label === 'string' && x.label.trim() && x.label.length <= 40
    && typeof x.route === 'string' && x.route && /^[\w\-/?=&.%]*$/.test(x.route))
    .map((x) => [id, x.label.trim(), x.route, typeof x.words === 'string' ? x.words.slice(0, 200) : '', /^[a-z0-9-]{1,40}$/.test(x.icon || '') ? x.icon : '',
      /^[a-z]{1,20}$/.test(x.app || '') ? x.app : '', Array.isArray(x.roles) ? x.roles.filter((r) => /^[a-z_]{1,20}$/.test(r)).slice(0, 10) : null]);
  const deptMenus = {};
  // only the menus this teacher may use (owner, 18 Dec 2026: "ต้องเป็นแอปที่ผู้ดูแลให้ใช้งาน ถ้านอกเหนือก็แค่กดเข้าแอป"): an item with `app`
  // hides when that app is off for the school (app_settings.apps) or for this person (profiles.app_access, admins exempt); `roles` = only those
  // roles. Looks only: each site still checks rights itself. Unknown (not loaded yet / failed) = shown.
  let schoolApps = {}, appsAsked = null;
  const usable = (m) => { const p = me; if (!p) return true;
    if (Array.isArray(m[6]) && m[6].length && !m[6].includes(p.role)) return false;
    const a = m[5]; if (!a) return true;
    return schoolApps[a] !== false && (p.role === 'admin' || !(p.app_access && p.app_access[a] === false)); };
  // the school's app switches (no personal data): kept 1 h on this device, so coming back from a department asks nothing. Looks only: the department's site refuses at once
  const loadSchoolApps = () => { let k = null; try { k = JSON.parse(ls.get('tklife-apps')); } catch (x) { /* */ }
    const age = k && k.a && typeof k.a === 'object' ? Date.now() - k.t : -1; if (age >= 0 && age < 36e5) { schoolApps = k.a; return appsAsked ||= Promise.resolve(); }
    return appsAsked ||= (async () => within(sb.from('app_settings').select('apps').limit(1).maybeSingle(), 8000))()
    .then(({ data, error }) => { const ok = !error && data && data.apps && typeof data.apps === 'object'; schoolApps = ok ? data.apps : {}; if (ok) ls.set('tklife-apps', JSON.stringify({ t: Date.now(), a: schoolApps })); }, () => { appsAsked = null; }); };
  const named = (m) => { const x = window.HUB_NAMES?.[m[0] + '/' + m[2]]; return x ? [m[0], x.label, m[2], [m[1], x.words, m[3]].filter(Boolean).join(' '), x.icon, ...m.slice(5)] : m; };
  // owner, 2 Jan 2027: a teacher sees only the menus of the central list. Nothing of the departments' old lists, on any page, also while the
  // menus cannot be loaded or are switched off. Executives, other staff and students as before. Looks only: no right changes
  // shortcut: same roles as group "teacher" of hub_settings.audience_map; change both if that ever changes
  const onlyCentral = (p) => !!p && ['teacher', 'grade_head', 'admin'].includes(p.role);
  const menusOf = (id) => onlyCentral(me) ? [] : (deptMenus[id] || (window.HUB_MENUS || []).filter((m) => m[0] === id)).filter(usable).map(named);
  let menusAsked = null;
  // public menu lists (no personal data): kept 6 h on this device, then asked again; always cleaned by cleanMenu
  const MENU_KEY = 'tklife-menus2', MENU_TTL = 6 * 36e5;
  const loadMenus = () => menusAsked ||= (async () => {
    let kept = null; try { kept = JSON.parse(ls.get(MENU_KEY)); } catch (x) { /* */ }
    if (kept && kept.d && Date.now() - kept.t < MENU_TTL) { for (const d of DEPTS) { const l = cleanMenu(d.id, kept.d[d.id]); if (l.length) deptMenus[d.id] = l; } return; }
    const raw = {};
    await Promise.all(DEPTS.map(async (d) => {
      try { const r = await fetch(d.url + 'hub-menu.json', { cache: 'no-cache', signal: limitSignal(5000) }); if (r.ok) { raw[d.id] = await r.json(); const l = cleanMenu(d.id, raw[d.id]); if (l.length) deptMenus[d.id] = l; } } catch (e) { /* the fallback list stays */ }
    }));
    if (Object.keys(raw).length === DEPTS.length) ls.set(MENU_KEY, JSON.stringify({ t: Date.now(), d: raw }));   // only a complete answer is kept
  })();
  const SHOW = 8;
  function section(d, n) {
    const items = menusOf(d.id).filter((m) => m[2]);
    return `<section class="hub-dsec hub-t-${d.id}"><div class="hub-dsec-h">${d.logo ? `<img src="${esc(d.logo)}" alt="" width="44" height="44" loading="lazy">` : `<span class="hub-ic">${icon(d.ic)}</span>`}
      <span class="grow"><b>${esc(d.name)}</b><span class="muted small">${esc(d.site)}</span></span>${n ? `<span class="hub-count" aria-label="แจ้งเตือนใหม่ ${n}">${n > 99 ? '99+' : n}</span>` : ''}
      <a class="btn ghost hub-enter" href="${esc(d.url)}">เข้าแอป${icon('chevron-right', 'i16')}</a></div>
      <div class="hub-q">${items.map((m, i) => `<a href="${esc(menuHref(m))}"${i >= SHOW ? ' hidden' : ''}><span class="hub-q-ic">${m[4] === 'line' ? window.HUB_LINE : icon(m[4] || d.ic)}</span><span>${esc(m[1])}</span></a>`).join('')}</div>
      ${items.length > SHOW ? `<button type="button" class="hub-linkbtn" data-hub-all>ดูทั้งหมด (${items.length})</button>` : ''}</section>`;
  }
  const sections = () => DEPTS.map((d) => section(d, num(counts[d.id]))).join('');
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-hub-all]'); if (b) { b.closest('.hub-dsec').querySelectorAll('.hub-q a[hidden]').forEach((a) => { a.hidden = false; }); b.remove(); } });
  const menuRows = (list) => list.length ? list.map((m) => { const d = dept(m[0]);
    return `<a class="hub-find-row" href="${esc(menuHref(m))}"><span class="grow"><b>${esc(m[1])}</b></span><span class="badge hub-b-${d.id}">${esc(d.name)}</span>${icon('chevron-right', 'i16')}</a>`; }).join('')
    : UI.empty('ไม่พบเมนูที่ตรงกับคำค้น', 'search');
  function findMenu(start = '') {
    const d = UI.dialog({ title: 'ค้นหาเมนูของทุกฝ่าย', onSubmit: () => {
      out.querySelector('a')?.click();
      return false; // keep the result attached until the document click handler marks the department link
    }, footer: '<button type="button" class="btn ghost" data-close>ปิด</button>',
      body: `<div class="field"><input class="input" id="hub-q" type="search" autocomplete="off" placeholder="พิมพ์ชื่องาน เช่น ซ่อม, นิเทศ, ขออนุญาต" aria-label="ค้นหาเมนู" value="${esc(start)}"></div>
        <p class="muted small" style="margin:6px 0">เมนูจะเปิดในเว็บของฝ่ายนั้น · ใช้ได้ตามสิทธิ์ที่ฝ่ายตั้งไว้</p><div class="hub-find" id="hub-find" role="list"></div>` });
    const inp = d.form.querySelector('#hub-q'), out = d.form.querySelector('#hub-find');
    // owner, 13 Dec 2026: nothing listed until something is typed
    const draw = () => { out.innerHTML = inp.value.trim() ? menuRows(findIn(inp.value)) : ''; UI.refreshIcons(); };
    inp.addEventListener('input', draw);
    draw(); setTimeout(() => inp.focus(), 50);
  }

  // counts: one request at a time (shared), next one after 3–4 min (jitter so 1,000 open pages don't ask together), backoff on errors.
  // Each request belongs to the account + session it was started in (RC): asked again for another one, and an answer that comes
  // after the session changed is dropped before anything is drawn or scheduled.
  // st: 'ok' (c = numbers) · 'net' could not read · 'denied' refused · 'gone' that session ended · 'owner' another account's answer
  let countsReq = null, countsAt = 0, countsNext = 0, countsFails = 0;
  function readCounts() {
    const id = live;
    if (countsReq && countsReq.id === id) return countsReq.p;
    const r = { id }, mine = async () => { if (id === null) return ''; try { return (await ident()) === id ? '' : 'gone'; } catch (e) { return 'net'; } };
    const later = (st) => { if (countsReq === r) countsNext = Date.now() + Math.min(60e3 * 2 ** countsFails++, 30 * 60e3); return { id, st }; };
    countsReq = r;
    r.p = (async () => {
      let no = await mine(), c;
      if (no) return no === 'gone' ? { id, st: no } : later(no);
      try { c = await within(rpc('hub_my_counts'), 10000); } catch (e) { c = undefined; no = e && (e.code === '42501' || e.code === 'PGRST301') ? 'denied' : 'net'; }
      const after = await mine();
      if (after === 'gone' || countsReq !== r) return { id, st: 'gone' };
      if (no || after) return later(no || after);
      if (c === null) return later('denied');   // null = this account is not staff (any more)
      if (c && c.hub && c.hub.uid && id && c.hub.uid !== uidOf(id)) return later('owner');
      countsAt = Date.now(); countsFails = 0; countsNext = countsAt + 180e3 + Math.random() * 60e3;
      return { id, st: 'ok', c };
    })().finally(() => { if (countsReq === r) countsReq = null; });
    return r.p;
  }
  const fetchCounts = () => readCounts().then((r) => (r.st === 'ok' ? r.c : null));
  // new numbers on the page that is open now (menu page or the page of today); refused = the old numbers go away
  function showCounts(p, r) {
    if (current !== p || (r.st !== 'ok' && r.st !== 'denied')) return;
    if (r.st === 'ok' && JSON.stringify(r.c) === JSON.stringify(counts)) return;
    if (!grid) { staffPage(p, r); return; }
    counts = r.st === 'ok' ? r.c : {}; grid.setCounts(); if (window.Push) Push.badge(total());
  }
  async function staffPage(p, pre) {
    // owner, 13 Dec 2026: no notice list on the teacher page, only each department's count of this person's unread notices
    const g = ++pageGen;
    const [r] = await Promise.all([pre !== undefined ? pre : readCounts(), loadSchoolApps()]);   // app switches with the counts: no flash of hidden icons
    if (g !== pageGen || r.st === 'gone' || r.st === 'owner') return;   // the account changed while waiting: never drawn
    const fresh = r.st === 'ok';
    if (me?.id !== p.id || r.st === 'denied') counts = {};
    if (fresh) counts = r.c;
    countWarning = fresh ? '' : r.st === 'denied' ? '<div class="notice warn" role="status">บัญชีนี้ไม่มีสิทธิ์อ่านจำนวนแจ้งเตือนแล้ว</div>' : '<div class="notice warn" role="status">โหลดจำนวนแจ้งเตือนไม่สำเร็จ' +
      (Object.keys(counts).length ? ' · แสดงค่าล่าสุด' : '') + '</div>';
    me = p;
    $('#hub').innerHTML = `${head(p.name || p.email, 'ครู / บุคลากร')}<div class="hub-main">${toNew()}
      <h2 class="hub-hello">${hello()} ${esc(p.name || '')}</h2>
      ${onlyCentral(p) ? '<div class="notice" role="status">เมนูปิดใช้งานชั่วคราว · เข้าเว็บของแต่ละฝ่ายและดูแจ้งเตือนได้ตามปกติ</div>' : `<button type="button" class="hub-search" data-hub-tb="search">${icon('search', 'i16')}<span>ค้นหาเมนูของทุกฝ่าย เช่น ซ่อม, นิเทศ, ขออนุญาต</span></button>`}
      ${window.Push ? Push.slot() : ''}${countWarning}<div class="hub-dsecs">${sections()}</div>
      <p class="muted small">ตัวเลขสีแดง = แจ้งเตือนของคุณที่ยังไม่ได้อ่านจากฝ่ายนั้น (14 วันล่าสุด) · กด${onlyCentral(p) ? '' : 'ไอคอนหรือ'} "เข้าแอป" เพื่อเข้าเว็บของฝ่าย (ใช้สิทธิ์ตามที่ฝ่ายนั้นตั้งไว้) · ตัวเลขหายเมื่อเปิดกระดิ่งในเว็บของฝ่าย · <button type="button" class="hub-linkbtn" data-hub-new>มีอะไรใหม่</button></p></div>${tabBar()}`;
    UI.refreshIcons();
    if (window.Push) { Push.fillAll($('#hub')); if (fresh) Push.badge(total()); }
    if (!onlyCentral(p)) Promise.all([loadMenus(), loadSchoolApps()]).then(() => { const box = $('.hub-dsecs'); if (g === pageGen && box) { box.innerHTML = sections(); UI.refreshIcons(); } });
  }
  /* ---- student page (owner, 13 Dec 2026: "ไม่อยากให้ไปเด้งที่ Student Life … เป็นศูนย์กลางให้ดึงฟังก์ชั่นของแต่ละฝ่าย"; "ให้ผู้ใช้งานและผู้พัฒนาระบบใช้งานได้ง่าย"):
     the hub loads Student Life's OWN student-page module (window.Parent, the one behind its #/parent) and shows it here, so every student function
     (score, leave form with signature + camera, lost & found, care, nurse, ปค.03 / ปค.04, surveys, home pin, bell) works in place and follows Student Life's
     changes with no copy to keep in step. Script list + ?v= are read from Student Life's live index.html. Student Life's code is never edited. ---- */
  const SLB = window.HUB_SL || '../Student-Affairs---Thk/';
  // not needed for the student page: version bar, staff boot, staff-only apps, push (its service worker lives on Student Life's own path)
  const SL_SKIP = /\/(version|main|apikeys|help|feedback|gate|push)\.js/;
  const scripts = new Map();
  function loadScript(src) {
    if (!scripts.has(src)) scripts.set(src, new Promise((ok, bad) => {
      const e = document.createElement('script');
      e.async = false;
      e.src = src;
      e.onload = ok;
      e.onerror = () => { scripts.delete(src); e.remove(); bad(new Error('โหลดสคริปต์ไม่สำเร็จ')); };
      document.body.appendChild(e);
    }));
    return scripts.get(src);
  }
  let slReady = null;
  const limitSignal = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
  const loadSL = () => slReady || (slReady = (async () => {
    const html = await (await fetch(SLB, { cache: 'no-cache', signal: limitSignal(15000) })).text();
    const css = (html.match(/href="(css\/styles\.css[^"]*)"/) || [])[1];
    if (css && ![...document.querySelectorAll('link')].some(l => l.getAttribute('href') === SLB + css)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SLB + css; document.head.insertBefore(l, document.querySelector('link[href^="css/hub.css"]')); }
    // all files download at once; async = false keeps them running in the page's order (was one after another: 28 round trips)
    await Promise.all([...html.matchAll(/<script[^>]+src="(js\/[^"]+)"/g)].map((m) => m[1]).filter((s) => !SL_SKIP.test(s)).map((s) => loadScript(SLB + s)));
    if (!window.Parent || !window.Parent.render) throw new Error('ไม่พบหน้านักเรียนของ Student Life');
  })().catch((e) => { slReady = null; throw e; }));

  // the hub's name / logo on top
  function dress(root) {
    const top = root.querySelector('.pv-top .brand-row');
    if (top) { const im = top.querySelector('img'), b = top.querySelector('b'), sp = top.querySelector('span'); if (im) im.src = 'img/hub-mark.png' + stamp; if (b) b.textContent = 'ศูนย์รวมทุกฝ่าย'; if (sp) sp.textContent = 'นักเรียน / ผู้ปกครอง · ศูนย์รวมทุกฝ่าย'; }
    // footer: the hub gathers every department, not only Student Life (owner, 13 Dec 2026)
    const foot = root.querySelector('.pv-foot');
    if (fromGrid && !root.querySelector('[data-hub-home]')) root.insertAdjacentHTML('afterbegin', `<button type="button" class="btn ghost hub-back" data-hub-home>${icon('arrow-left', 'i16')}กลับหน้าเมนู</button>`);
    if (choseOld() && !fromGrid && !root.querySelector('[data-hub-tonew]')) root.insertAdjacentHTML('afterbegin', toNew());
    if (foot) foot.innerHTML = `${icon('info', 'i16')}ข้อมูลจากทุกฝ่ายของโรงเรียน (กิจการนักเรียน · วิชาการ · บริหารทั่วไป · บริหารงานบุคคล) รวมไว้ในที่เดียว · หากข้อมูลไม่ถูกต้องหรือมีข้อสงสัย กรุณาติดต่อครูที่ปรึกษา · <button type="button" class="hub-linkbtn" data-hub-new>มีอะไรใหม่</button>`;
  }
  /* ---- ฝ่ายวิชาการ (owner, 14 Dec 2026): TK-Academic's own student module (window.AcadStudent.render, js/student-module.js +
     css/student-module.css, ?v= read from its live index.html). Whatever TK-Academic adds there shows here with no change in the hub. ---- */
  const ACB = window.HUB_AC || '../THK-Academic/';
  const acFiles = (html) => [(html.match(/href="(css\/student-module\.css[^"]*)"/) || [])[1], (html.match(/src="(js\/student-module\.js[^"]*)"/) || [])[1]];
  let acReady = null;
  const loadAC = () => acReady || (acReady = (async () => {
    const [css, js] = acFiles(await (await fetch(ACB, { cache: 'no-cache', signal: limitSignal(15000) })).text());
    if (!js) throw new Error('ไม่พบโมดูลนักเรียนของ TK-Academic');
    if (css && ![...document.querySelectorAll('link')].some((l) => l.getAttribute('href') === ACB + css)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ACB + css; document.head.appendChild(l); }
    await loadScript(ACB + js);
  })().catch((e) => { acReady = null; throw e; }));
  // right after the first child's name card (owner, 13 Dec 2026); shortcuts (class LINE group…) go in the icon row instead (owner, 14 Dec 2026)
  const okHref = (u) => /^(https:\/\/|line:\/\/)[^\s"'<>]+$/.test(u || '');
  // shortcuts of one child (owner, 14 Dec 2026: "แยกตามบุตรหลานแต่ละคน"): class = x.g / x.r, else TK-Academic's documented id line-<g>-<r>;
  // a shortcut without a class belongs to every child. chips = the child's ".pv-chips" text ("ม.2/9 เลขที่ 1 …")
  const scFor = (list, chips) => {
    const m = /ม\.(\d+)\/(\d+)(?!\d)/.exec(chips || '');
    return (list || []).filter((x) => {
      const c = x.g != null ? [x.g, x.r] : (/^line-(\d+)-(\d+)$/.exec(String(x.id)) || []).slice(1);
      return !c.length || (m && Number(c[0]) === Number(m[1]) && Number(c[1]) === Number(m[2]));
    });
  };
  let acSc = null;   // shortcuts of this page's life (links change rarely; a sign-out reloads the page)
  // Student Life redraws its page every 100–160 s; the drawn TK-Academic section is put back for 10 min (news TTL) instead of
  // running the module again (3 database reads each time). A sign-out reloads the page, so it never crosses accounts.
  let acKeep = null;
  function mountAcad(root) {
    if (!window.AcadStudent?.render) return;
    const h = root.querySelector('.pv-child > .pv-hero'), main = root.querySelector('.pv-main');
    if (!h && !main) return;
    const fresh = acKeep && Date.now() - acKeep.t < 10 * 60e3;
    const el = fresh ? acKeep.el : document.createElement('div'); el.id = 'hub-acad';
    if (h) h.after(el); else main.prepend(el);
    if (!fresh) { const k = acKeep = { el, t: Date.now() }; Promise.resolve().then(() => AcadStudent.render(el, { sb, shortcuts: false })).catch(() => { if (acKeep === k) acKeep = null; }); }
    if (!AcadStudent.shortcuts) return;
    (acSc || (acSc = Promise.resolve().then(() => AcadStudent.shortcuts(sb)).catch(() => { acSc = null; return []; }))).then((list) => {
      root.querySelectorAll('.pv-child').forEach((sec) => {
        const q = sec.querySelector('.pv-quick');
        if (!q || !q.isConnected) return;
        for (const x of scFor(list, (sec.querySelector('.pv-chips') || {}).textContent)) {
          if (!okHref(x.href) || q.querySelector(`[data-hub-sc="${CSS.escape(String(x.id))}"]`)) continue;
          const ext = x.href.startsWith('https://');
          // x.svg is TK-Academic's own icon markup (its code already runs on this page)
          q.insertAdjacentHTML('beforeend', `<a data-hub-sc="${esc(x.id)}" href="${esc(x.href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="m-q-ic">${x.svg || icon('link')}</span><span>${esc(x.label)}</span></a>`);
        }
      });
    });
  }
  /* ---- ตรวจ 5ส. (owner, 25 Dec 2026): TK ONE SERVICES' own check page, opened over this page. Contract: rpc fs_me() → { on, term, roles }
     and the route #/5s/check. The icon is only for students in the 5S team; TK ONE SERVICES' database decides what they may do. ---- */
  const FIVES_URL = '../TK-ONE_SERVICE/#/5s/check';
  const fivesTeam = (m) => !!(m && m.on && m.term && Array.isArray(m.roles) && m.roles.length);
  let fivesMe = null;   // one read per page life (Student Life redraws its page every 100–160 s)
  function mountFives(root) {
    (fivesMe || (fivesMe = rpc('fs_me').catch(() => { fivesMe = null; return null; }))).then((m) => {
      const q = root.querySelector('.pv-child .pv-quick');
      if (!fivesTeam(m) || !q || q.querySelector('[data-hub-5s]')) return;
      q.insertAdjacentHTML('beforeend', `<button type="button" data-hub-5s><span class="m-q-ic">${icon('clipboard-check')}</span><span>ตรวจ 5ส.</span></button>`);
      UI.refreshIcons();
    });
  }
  // Closing only hides the window: that page keeps results not sent yet in memory, so removing the frame would lose them.
  // shortcut: a hidden frame keeps its own timers until the page is reloaded; remove it on close if TK ONE SERVICES ever saves drafts.
  function openFives() {
    let w = $('#hub-5s');
    if (!w) {
      document.body.insertAdjacentHTML('beforeend', `<div id="hub-5s" class="hub-frame" role="dialog" aria-modal="true" aria-label="ตรวจ 5ส." hidden><div class="hub-frame-top"><b>ตรวจ 5ส.</b><button type="button" class="icon-btn" aria-label="ปิด">${icon('x')}</button></div><iframe src="${FIVES_URL}" title="ตรวจ 5ส. · TK ONE SERVICES"></iframe></div>`);
      w = $('#hub-5s');
      const close = () => { w.hidden = true; $('#hub').inert = false; document.body.classList.remove('modal-open'); document.querySelector('[data-hub-5s]')?.focus(); };
      w.querySelector('button').onclick = close;
      w.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      UI.refreshIcons();
    }
    w.hidden = false; $('#hub').inert = true; document.body.classList.add('modal-open'); w.querySelector('button').focus();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-hub-5s]')) openFives(); });
  let pageGen = 0;   // each student-page draw gets a number; a late answer of an older one is dropped
  async function studentPage() {
    const hub = $('#hub'), g = ++pageGen;
    const ac = loadAC();
    const academic = within(ac, 8000).catch(() => null);
    // a slow TK-Academic: show it when it arrives, if this student page is still on screen
    ac.then(() => { if (g === pageGen && hub.querySelector('#gate .pv-main') && !hub.querySelector('#hub-acad')) mountAcad(hub); }).catch(() => {});
    try {
      await within(loadSL(), 20000);
      await within(Parent.render((html) => { if (g !== pageGen) return; hub.className = 'hub'; hub.innerHTML = `<div id="gate">${html}</div>`; dress(hub); UI.refreshIcons(); mountAcad(hub); mountFives(hub); }), 60000);   // Student Life retries a busy server itself (4 × 2–8 s), with its own loader
    } catch {
      if (g !== pageGen) return;
      pageGen++; slReady = null;   // a late answer of this try is dropped; ลองใหม่ starts a fresh load
      hub.innerHTML = head('', 'นักเรียน / ผู้ปกครอง') + '<div class="card hub-card" role="alert"><p>โหลดหน้านักเรียนไม่สำเร็จ</p><button type="button" class="btn primary" style="min-height:44px" data-retry>ลองใหม่</button></div>';
      UI.refreshIcons();
      hub.querySelector('[data-retry]').onclick = (e) => { e.currentTarget.disabled = true; location.reload(); };
      return;
    }
    await academic;
    if (g === pageGen && !hub.querySelector('#hub-acad')) mountAcad(hub);
  }
  function within(p, ms) {
    let timer;
    const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); });
    return Promise.race([p, limit]).finally(() => clearTimeout(timer));
  }

  /* ---- RC · the menu page of every department (js/hub/tk-grid.js, look = TK-Life-BC-v3.2), only with TK_RELEASE.home on.
     Same client, same session, same counts cycle; its files are loaded only for it. The database says who is in the trial
     (hub_home refuses with reason 'closed'): those people get the page of today. ---- */
  const HOME_KEY = 'tklife-home', CLOSED_TTL = 10 * 60e3;   // {u, v: 'new' | 'old', t}: which page this account had here (never a right)
  let grid = null;
  const homeMark = () => { try { const m = JSON.parse(localStorage.getItem(HOME_KEY)); return m && m.u === uidOf(shown) ? m : null; } catch (e) { return null; } };
  const setMark = (v, keep) => ls.set(HOME_KEY, JSON.stringify({ u: uidOf(shown), v, t: Date.now(), ...(keep ? { keep: 1 } : {}) }));
  // the person chose the page of before: it stays until they choose the new one again (this device, this account; no request is sent meanwhile)
  const choseOld = () => { const m = homeMark(); return !!(REL.home && m && m.v === 'old' && m.keep && !onlyCentral(current)); };
  const toNew = () => (choseOld() ? `<button type="button" class="btn ghost hub-back" data-hub-tonew>${icon('sparkles', 'i16')}ใช้หน้าใหม่</button>` : '');
  document.addEventListener('click', (e) => { if (e.target.closest('[data-hub-tonew]')) { setMark('new'); location.reload(); } });
  // the page's own counts request for the menu version check: shared, and only when its cycle is due (never for students)
  const hubCounts = async (s) => { const p = current, r = await readCounts(); if (r.id !== s.uid + ' ' + s.sid) return { st: 'gone' }; if (p) showCounts(p, r); return r; };
  hubCounts.due = () => !!current && current.role !== 'parent' && !document.hidden && ((!!countsReq && countsReq.id === live) || Date.now() >= countsNext);
  const connect = () => { window.TK ||= TKSupabase(sb, { counts: hubCounts, leave: signOut, writes: REL.writes }); };
  const addCss = (href) => fetch(href).then((r) => { if (!r.ok) throw new Error('css'); return r.text(); });   // for the page's own shadow root
  let newFiles = null;
  const loadNew = () => (newFiles ||= Promise.all([window.TKSupabase || loadScript('js/hub/tk-supabase.js' + stamp), window.TKGrid || loadScript('js/hub/tk-grid.js' + stamp), addCss('css/hub-app.css' + stamp), current?.role !== 'parent' || window.TKStudent || loadScript('js/hub/tk-student.js' + stamp)])
    .then(([, , css]) => { connect(); return css; }).catch((e) => { newFiles = null; throw e; }));
  // true = this account's page was drawn here (menu page, or a card that says what is wrong) · false = the page of today
  async function newHome(p, g) {
    const m = homeMark();
    if (m && m.v === 'old' && (m.keep ? !onlyCentral(p) : Date.now() - m.t < CLOSED_TTL)) return false;
    let css, r = null, tries = 0, t0;
    try { css = await within(loadNew(), 12000); } catch (e) { css = null; }
    // the menus are asked first and alone. Busy (no answer, or 429 / 502–504 / 52x) = wait a little longer each time and ask again: sending everybody to the page of
    // before would only ask the same database for more. Someone who never had the menu page waits about a minute, then gets their page of before
    while (css !== null) {
      t0 = performance.now();
      try { r = await within(TK.call('data', null, limitSignal(12000)), 13000); } catch (e) { r = null; }
      if (g !== bootGen) return true;
      if ((r && !(r.status === 429 || (r.status >= 502 && r.status < 600))) || tries >= (m && m.v === 'new' ? 9 : 6)) break;
      const go = await waitCard(pause(tries++), !(m && m.v === 'new') && !onlyCentral(p));
      if (g !== bootGen) return true;
      if (go === 'old') return false;
    }
    if (g !== bootGen) return true;
    late = tries || (r && performance.now() - t0 > 1000) ? Math.random() * Math.min(300e3, 30e3 + (performance.now() - t0) * 60 + tries * 30e3) : 0;   // a crowd: the students' own facts follow at different moments
    if (r && r.ok && p.role === 'parent' && !r.j?.catalog?.apps?.length) return false;   // no menu published for students yet: their own page, never an empty one
    if (r && r.ok) { setMark('new'); mountGrid(p, r, css); const ms = Math.round(performance.now() - t0); if (r.j?.access && 'watch' in r.j.access) { says = true; if (tries || ms > 5000 || Math.random() < .1) say({ ms, busy: tries }); } return true; }
    if (r && (r.status === 401 || r.status === 409)) { switched(); return true; }
    // not in the trial, switched off, or not installed: today's page. Any other refusal is about rights: say it, no old menus
    if (r && (r.status === 404 || (r.status === 403 && r.j && r.j.reason === 'closed'))) { setMark('old'); return false; }
    if (r && r.status !== 403) r = null;   // busy / fault / other answer = could not load
    if (!r && !(m && m.v === 'new') && !onlyCentral(p)) return false;   // never had the menu page here: a fault of it must not hold up anyone's page
    $('#hub').innerHTML = `${head(p.name || p.email, 'ศูนย์รวมทุกฝ่าย')}<div class="card hub-card" role="alert"><p><b>${r && r.status === 403 ? 'บัญชีนี้ไม่มีสิทธิ์ใช้หน้าเมนู' : 'โหลดเมนูไม่สำเร็จ'}</b></p><p class="muted">${r && r.status === 403 ? 'ถ้าคิดว่าไม่ถูกต้อง กรุณาติดต่อผู้ดูแลระบบ' : 'ระบบอาจมีผู้ใช้มากหรืออินเทอร์เน็ตช้า ยังอยู่ในระบบ ไม่ต้องเข้าสู่ระบบใหม่'}</p><button type="button" class="btn primary" style="min-height:44px" data-home-retry>ลองใหม่</button></div>`;
    UI.refreshIcons();
    $('#hub').querySelector('[data-home-retry]').onclick = (e) => { e.currentTarget.disabled = true; location.reload(); };
    return true;
  }
  let late = 0;
  // to the owner's watch page, numbers only: one opening in ten, every slow or refused one, and at most one error of this page's own scripts. A little later, sent once, never waited for
  let says = false; const say = (p) => setTimeout(() => rpc('hub_report', { p }).catch(() => { /* never mind */ }), 5e3 + Math.random() * 25e3);
  window.addEventListener('error', (e) => { if (says && grid && String(e.filename || '').startsWith(new URL('js/', location.href.split(/[?#]/)[0]).href)) { says = false; say({ script: 1 }); } });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-hub-watch]')) { document.querySelector('#dialog-root [data-close]')?.click(); grid?.watch(); } });
  // 2, 4, 8 … 30 s, each time somewhere in the upper half: a school that was refused together does not come back together
  const pause = (n) => Math.min(30e3, 2000 * 2 ** n) * (.5 + Math.random() * .5);
  // resolves after ms (while the page is looked at), at once when the person presses, 'old' = wants the page of before
  function waitCard(ms, old) {
    const hub = $('#hub'); hub.className = 'hub';
    hub.innerHTML = `<div class="card hub-card" role="status"><p><b>ขณะนี้มีผู้ใช้งานพร้อมกันจำนวนมาก</b></p><p class="muted">กำลังเข้าให้อัตโนมัติ ไม่ต้องรีเฟรชหน้า · ยังอยู่ในระบบ ไม่ต้องเข้าสู่ระบบใหม่</p>${old ? '<button type="button" class="btn ghost" style="min-height:44px" data-wait-old>ใช้หน้าเดิม</button>' : ''}</div>`;
    return new Promise((done) => { const b = hub.querySelector('[data-wait-old]'); if (b) b.onclick = () => done('old');
      setTimeout(() => { if (!document.hidden) return done(); document.addEventListener('visibilitychange', () => done(), { once: true }); }, ms); });
  }
  const TITLE = { admin: 'ผู้ดูแลระบบ', counselor: 'ครูแนะแนว', grade_head: 'หัวหน้า / รองหัวหน้าระดับ', inspector: 'สารวัตรนักเรียน', executive: 'ผู้บริหาร', teacher: 'ครู' };   // the account's role in Student Life
  /* the person's own picture: staff-photos/<account id>.jpg, the one file Student Life and TK-Academic write (private bucket; the file's own rules decide).
     Only this account's picture is asked for: one signed link, used again for 50 minutes in this tab. "No picture" is never remembered, so a new one shows at the
     next visit. A replaced file keeps its link; its browser cache is one minute. */
  const PIC = 'tklife-pic';
  async function myPhoto(p, fresh) {
    const id = live; if (p.role === 'parent' || uidOf(id) !== p.id) return null;
    if (!fresh) try { const k = JSON.parse(sessionStorage.getItem(PIC)); if (k && k.id === p.id && Date.now() - k.t < 50 * 6e4 && Date.now() >= k.t) return k.u; } catch (e) { /* */ }
    let u = null; try { const { data, error } = await within(sb.storage.from('staff-photos').createSignedUrl(p.id + '.jpg', 3600), 10000); u = !error && data && data.signedUrl || null; } catch (e) { /* the initial stays */ }
    if (live !== id || current !== p) return null;   // another account meanwhile
    try { u ? sessionStorage.setItem(PIC, JSON.stringify({ id: p.id, u, t: Date.now() })) : sessionStorage.removeItem(PIC); } catch (e) { /* this page only */ }
    return u;
  }
  // ฉัน: position from TK HR, learning area from TK-Academic (their main sources, owner 2 Jan 2027); own row only, read when the page is opened
  const mySource = (p) => Promise.all([['hr_people', 'position'], ['ss_people', 'dept']].map(([t, c]) => within(sb.from(t).select(c).eq('user_id', p.id).limit(1).maybeSingle(), 8000).then(({ data, error }) => (error ? null : String((data && data[c]) || '').trim()), () => null))).then(([position, dept]) => ({ position, dept }));
  function mountGrid(p, first, css) {
    me = p; pageGen++;
    const hub = $('#hub'), box = document.createElement('div');
    hub.className = 'hub hub-new'; hub.innerHTML = ''; hub.appendChild(box);
    if (window.Push) { const s = document.createElement('div'); s.slot = 'push'; s.innerHTML = Push.slot(); box.appendChild(s); Push.fillAll(s); UI.refreshIcons(); }
    const id = shown;
    if (p.role === 'parent') stu = TKStudent.create({ rpc, sb, within, loadSL, loadAC, whole: async () => { try { return !!id && live === id && (await ident()) === id; } catch (e) { return false; } }, late, pause, changed: () => grid?.update(), full: () => openStudent(), fives: { team: fivesYes, open: openFives } });
    grid = TKGrid.mount(box, { tk: TK, css, first, name: p.name || p.email || '', email: p.email || '', title: TITLE[p.role] || '', logo: 'img/hub-mark-clear.png' + stamp, stu, staff: p.role !== 'parent', total: stu ? () => stu.count() : total, count: (d) => num(counts[d]), photo: stu ? null : (fresh) => myPhoto(p, fresh), source: () => mySource(p), central: onlyCentral(p), depts: DEPTS.map(({ id, name, site, url, logo }) => ({ id, name, site, url, logo })),
      // a menu of a department: its own site (its rights apply there); Student Life's student page opens here, in place
      open: (a) => { const d = dept(a.dept); if (!d) return; if (/^https:\/\/[^\s"'<>\\]+$/.test(a.route || '')) { markFrom(); location.href = a.route; return; } if (stu && (a.part || stu.part(a))) return stu.go(a.part || stu.part(a)); if (stu && d.id === 'life') return; markFrom(); location.href = d.url + (a.route && /^[\w\-/?=&.%]*$/.test(a.route) ? '#/' + a.route : ''); },
      bell: (n, d) => (stu ? stu.bell() : onlyCentral(p) ? openInbox(n, d) : tbOpen('bell', n)), tasks: readTasks, full: () => openStudent(), news: whatsNew, signOut,
      legacy: stu || onlyCentral(p) ? null : () => Promise.all([loadMenus(), loadSchoolApps()]).then(() => DEPTS.flatMap((d) => menusOf(d.id)).filter((x) => x[2]).map((x) => ({ dept: x[0], label: x[1], route: x[2], words: x[3], icon: x[4] || 'layout-grid' }))),
      today: (keep) => { setMark('old', keep === true); location.reload(); }, lost: () => switched(), refresh: () => refresh(30e3),
      admin: REL.admin || REL.confirmation ? (box2, o) => loadScript('js/hub/tk-admin.js' + stamp).then(() => TKAdmin.mount(box2, { ...o, tk: TK, rel: REL, site: (id) => new URL(dept(id).url, location.href).href })) : null });
    if (p.role !== 'parent') readCounts().then((r) => showCounts(p, r));
  }
  // the student page of today, with a way back to the menus. Going back reloads: Student Life's module keeps its own timers and
  // the children's data in memory, and a reload is the one sure way to end both
  function openStudent() {
    dropStudent();
    if (grid) { grid.unmount(); grid = null; }
    window.scrollTo(0, 0);
    $('#hub').className = 'hub'; $('#hub').innerHTML = '<div class="card hub-card"><p class="muted">กำลังเปิดหน้านักเรียน…</p></div>';
    fromGrid = true; return studentPage();
  }
  // role parent: every service opens over the menu page (js/hub/tk-student.js); the page of before stays as the way back when something fails
  let stu = null;
  const dropStudent = () => { if (stu) { stu.stop(); stu = null; } };
  // the 5S team (TK ONE SERVICES): asked once in 6 hours on this device, only yes / no is kept
  async function fivesYes() {
    const u = uidOf(shown); let k = null; try { k = JSON.parse(ls.get('tklife-5s')); } catch (e) { /* */ }
    if (k && k.u === u && Date.now() - k.t < 6 * 36e5) return k.v === true;
    const v = fivesTeam(await within(rpc('fs_me'), 10000)); if (u && u === uidOf(shown)) ls.set('tklife-5s', JSON.stringify({ u, v, t: Date.now() })); return v;
  }
  let fromGrid = false;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-hub-home]')) location.reload(); });

  /* ---- start ---- */
  let current = null, bootGen = 0;
  async function boot() {
    const g = ++bootGen;  // a slower, older boot (profile answer after a newer sign-in screen) must not paint over it
    try {
      const { data: { session }, error: sessionError } = await sb.auth.getSession();
      if (g !== bootGen) return;
      const id = live = idOf(session);
      // signed out on another department's site while TK Life was closed: stop this device too. Only with "remember me" on: without it the
      // session lives in the tab and is gone after closing the app on purpose, and that person still wants their notifications
      if (!session) { if (remembers() && !sessionError && navigator.onLine !== false) pushOff(); return signInScreen(outNote()); }
      const { data: p, error } = await within(sb.from('profiles').select('id,name,email,role,app_access').eq('id', session.user.id).maybeSingle(), 15000);
      if (g !== bootGen) return;
      if (live !== id) return live ? boot() : undefined;   // another account signed in while the profile was on its way
      if (error) throw error;
      if (!p) return signInScreen();
      if (p.role === 'pending') return signInScreen('บัญชีนี้รอผู้ดูแลอนุมัติที่ Student Life', false);
      if (p.role === 'security') return signInScreen('บัญชีจอทีวีป้อมยามใช้หน้านี้ไม่ได้', false);
      shown = id;
      if (p.role === 'intern') return internScreen();
      current = p; busyTries = 0;
      if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
      $('#hub').className = 'hub';
      if (!(REL.home && await newHome(p, g))) { if (g !== bootGen) return; await (p.role === 'parent' ? studentPage() : staffPage(p)); }
      if (g !== bootGen) return;
      // a tapped notification opened TK Life signed out: follow it once the person is in
      let pend = null; try { pend = JSON.parse(sessionStorage.getItem('tklife-go')); sessionStorage.removeItem('tklife-go'); } catch (x) { /* */ }
      if (Array.isArray(pend) && Date.now() - (Number(pend[2]) || 0) < 15 * 60e3) { if (p.role !== 'parent' || grid) go(pend[0], pend[1]); else window.scrollTo(0, 0); }
    } catch (e) { if (g === bootGen) busyScreen(g); }
  }
  // student teachers (Student Life role intern, TK HR's ฝึกประสบการณ์วิชาชีพ; owner, 19 Dec 2026: "น้องใช้ไม่ได้ ใช้ได้แค่ TK-HR"):
  // no department tiles — one card that sends them to TK HR (the other sites refuse these accounts anyway)
  function internScreen() {
    current = null; pageGen++;
    if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
    const hub = $('#hub');
    hub.className = 'hub';
    hub.innerHTML = `<div class="card hub-card hub-intern" role="status">
      <p><b>บัญชีนักศึกษาฝึกประสบการณ์ใช้ได้เฉพาะเว็บ TK HR</b></p>
      <p class="muted">ลงเวลา ปฏิทิน ใบลา ตารางสอน และเอกสารของนักศึกษาฝึกประสบการณ์อยู่ที่ TK HR · เว็บของฝ่ายอื่นยังใช้บัญชีนี้ไม่ได้</p>
      <p><a class="btn primary" style="min-height:44px" href="../TK-HR/">${icon('arrow-right', 'i16')} ไปที่ TK HR</a></p>
      <p><button type="button" class="btn ghost" style="min-height:44px" data-out>${icon('log-out', 'i16')} ออกจากระบบ</button></p></div>`;
    if (UI.refreshIcons) UI.refreshIcons();
  }
  // signed in but the database did not answer (busy / 53300 / timeout / offline): keep the session (never send people back to the
  // sign-in form — a second sign-in only adds load), say it in plain Thai, retry by itself with growing random waits
  let busyTries = 0;
  function busyScreen(g) {
    const wait = busyTries < 9 ? Math.max(1, Math.round(pause(busyTries++) / 1000)) : 0;   // 1–2 s, 2–4 s … 15–30 s, nine times, then by hand
    const hub = $('#hub');
    hub.className = 'hub';
    hub.innerHTML = '<div class="card hub-card" role="alert"><p><b>ระบบมีผู้ใช้งานมาก หรือการเชื่อมต่อขัดข้องชั่วคราว</b></p><p class="muted">' +
      (wait ? `ระบบจะลองใหม่ให้เองใน ${wait} วินาที` : 'กดลองใหม่อีกครั้งในอีกสักครู่') + ' · ยังอยู่ในระบบ ไม่ต้องเข้าสู่ระบบใหม่</p>' +
      '<button type="button" class="btn primary" style="min-height:44px" data-busy-retry>ลองใหม่</button></div>';
    const again = () => { if (g === bootGen) boot(); };
    hub.querySelector('[data-busy-retry]').onclick = again;
    if (wait) setTimeout(() => { if (!document.hidden) again(); else document.addEventListener('visibilitychange', again, { once: true }); }, wait * 1000);
  }
  // sign out: the server may already have ended this session (logout answers 403 and supabase-js then keeps the local copy, owner's recording
  // 13 Dec 2026: the page reloaded still signed in), so the local session is always cleared too
  const TOKEN_KEY = 'sb-' + (SA_CONFIG.supabaseUrl.match(/^https?:\/\/([^.]+)\./) || [])[1] + '-auth-token';  // this project's key only
  // RC: the ONE way out for every button (this page, the student page, the menu page). Order: hide everything → remove this device
  // from notifications while the account still has rights → sign out (same scope as before: supabase-js default) → look whether
  // this browser really has no session → reload. Another person who signed in meanwhile is never signed out and keeps their token.
  // Owner's choice before go-live (local / global): TK_LIFE_GO_LIVE_CHECKLIST.md.
  let leaving = null;
  const signOut = () => (leaving ||= leave().finally(() => { leaving = null; }));
  const stored = () => { for (const st of [localStorage, sessionStorage]) { try { const v = st.getItem(TOKEN_KEY); if (v) return idOf(JSON.parse(v)); } catch (e) { /* unreadable */ } } return ''; };
  async function leave() {
    const uid = uidOf(shown || live), now = () => ident().catch(() => null);   // null = cannot tell
    const other = (id) => !!id && !!uid && uidOf(id) !== uid;
    const anew = () => { location.reload(); return { ok: true }; };
    clearPage('กำลังออกจากระบบ…');
    let id = await now();
    if (other(id)) return anew();
    let dev = { db: 'none', browser: 'none' }, server = 'ok';
    if (window.Push && Push.off) { try { dev = await within(Push.off({ db: id !== '' }), 6000); } catch (e) { dev = { db: 'timeout', browser: 'timeout' }; } }
    id = await now();
    if (other(id)) return anew();
    if (id !== '') { try { const r = await within(sb.auth.signOut(), 5000); if (r && r.error) server = 'fail'; } catch (e) { server = 'fail'; } id = await now(); }
    if (other(id)) return anew();
    // still here (server unreachable, or it no longer knows the session): this browser's own copy goes, and only this person's
    if (id !== '') {
      try { await within(sb.auth.signOut({ scope: 'local' }), 3000); } catch (e) { /* checked below */ }
      const s = stored();
      if (other(s)) return anew();
      for (const st of [localStorage, sessionStorage]) { try { Object.keys(st).filter((k) => k.startsWith(TOKEN_KEY)).forEach((k) => st.removeItem(k)); } catch (e) { /* checked below */ } }
      if (stored()) {
        $('#hub').innerHTML = '<div class="card hub-card" role="alert"><p><b>ออกจากระบบไม่สำเร็จ</b></p><p class="muted">ซ่อนข้อมูลแล้ว แต่บัญชียังอยู่ในเบราว์เซอร์นี้ กรุณากดอีกครั้งก่อนลุกจากเครื่อง</p><button type="button" class="btn primary" style="min-height:44px" data-out>ออกจากระบบอีกครั้ง</button></div>';
        return { ok: false, error: 'บัญชียังอยู่ในเบราว์เซอร์นี้' };
      }
    }
    const said = [server === 'ok' ? '' : 'ออกจากระบบในเครื่องนี้แล้ว แต่ระบบยังไม่ตอบยืนยัน (เครื่องอื่นอาจยังเข้าอยู่)',
      [dev.db, dev.browser].some((x) => x === 'fail' || x === 'timeout') ? 'ยังยืนยันการปิดแจ้งเตือนของเครื่องนี้ไม่ครบ ถ้ายังมีแจ้งเตือนเข้า ให้ปิดที่การตั้งค่าเบราว์เซอร์' : ''].filter(Boolean).join(' · ');
    try { if (said) sessionStorage.setItem('tklife-out', said); localStorage.removeItem(HOME_KEY); localStorage.removeItem('tklife-5s'); } catch (e) { /* */ }
    return anew();
  }
  const outNote = () => { try { const t = sessionStorage.getItem('tklife-out'); sessionStorage.removeItem('tklife-out'); return t || ''; } catch (e) { return ''; } };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-out]')) signOut(); });
  // "came from TK Life" (owner, 15 Dec 2026: a department's bottom-bar หน้าแรก should come back here): one sessionStorage key for this
  // tab (same github.io origin = every department site reads it); each department decides itself to send หน้าแรก to ../TK-Life/
  const DEPT_URL = /^\.\.\/(Student-Affairs---Thk|THK-Academic|TK-ONE_SERVICE|THK-Repair|TK-HR)\//;
  const markFrom = () => { try { sessionStorage.setItem('tklife-from', '1'); } catch (x) { /* private mode: departments keep their own home */ } };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a && DEPT_URL.test(a.getAttribute('href'))) markFrom(); }, true);
  // the student page (Student Life's module) has its own sign-out button #pv-out with the same problem: take it over before it fires
  document.addEventListener('click', (e) => { if (e.target.closest('#pv-out')) { e.preventDefault(); e.stopImmediatePropagation(); signOut(); } }, true);
  // counts only (was the whole boot(): session + profiles + counts + redraw every 2 min): when due, on return to the tab and while shown;
  // not while a dialog (menu, bell, search…) is open; the page is redrawn only if a number changed; a failed try keeps the old numbers
  async function refresh(minAge) {
    const p = current;
    if (!p || p.role === 'parent' || document.hidden || $('#dialog-root').children.length) return;
    if (minAge != null ? Date.now() - countsAt < minAge : Date.now() < countsNext) return;
    showCounts(p, await readCounts());
  }
  // staff page only: the student page has Student Life's own refresh timer
  document.addEventListener('visibilitychange', () => refresh());
  setInterval(() => refresh(), 60e3);
  // signed out somewhere else: only the browser side can still be stopped (the row needs a session; push-send drops it later),
  // and not when the next person is already signed in here
  const pushOff = async () => { if (!window.Push || !Push.off) return; try { if (await ident()) return; } catch (e) { /* cannot tell: stop */ } await within(Push.off({ db: false }), 3000).catch(() => {}); };
  sb.auth.onAuthStateChange((ev, s) => {
    if (ev === 'SIGNED_OUT') { live = ''; if (leaving) return; if (shown) clearPage('ออกจากระบบแล้ว…'); pushOff().finally(() => location.reload()); return; }
    if (s) seen(idOf(s));   // another tab / department site signed someone in, or a new token of the same session
  });
  // the client's own message between tabs can be lost (the tab that signed in may leave its page at once): the browser's storage
  // event and coming back to this tab look at the session again. Nothing is asked from the server.
  const recheck = async () => {
    if (!shown || leaving) return;
    let id; try { id = await ident(); } catch (e) { return; }   // cannot tell: the next look decides
    if (id === '' && shown && !leaving) { clearPage('ออกจากระบบแล้ว…'); pushOff().finally(() => location.reload()); }
  };
  window.addEventListener('storage', (e) => { if (e.key === TOKEN_KEY || e.key === null) recheck(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  // a tapped notification (sw.js): staff go to the department's page of that notice; students stay here (their page shows it)
  const go = (url, tag) => { if (typeof url !== 'string' || !/^#\//.test(url)) return;
    if (!current) { try { sessionStorage.setItem('tklife-go', JSON.stringify([url, tag || '', Date.now()])); } catch (x) { /* */ } return; }
    if (tag === 'hub-watch') { window.scrollTo(0, 0); grid?.watch(); return; }
    if (current.role === 'parent') { window.scrollTo(0, 0); if (stu) stu.bell(); else boot(); } else { markFrom(); location.href = noticeHref({ url, tag }); } };
  window.Hub = { rpc, go, uid: () => current?.id || '', _test: { mountAcad, mountFives, fivesTeam, boot, refresh, fetchCounts, loadMenus, hold, within, studentSignIn, loadSL, deptOf, noticeHref, findIn, menuHref, cleanMenu, deptMenus, acFiles, okHref, scFor } };
  if (REL.home && window.TKSupabase) connect();
  const sp = new URLSearchParams(location.search), startGo = sp.get('go'), startTag = sp.get('tag');
  if (startGo) { history.replaceState(null, '', location.pathname); try { sessionStorage.setItem('tklife-go', JSON.stringify([startGo, startTag, Date.now()])); } catch (x) { /* */ } }
  boot();
  // installable app + notifications (13 Dec 2026): own worker at /TK-Life/, never touches Student Life's or THK-Academic's workers
  if (window.Push) Push.register();
})();
