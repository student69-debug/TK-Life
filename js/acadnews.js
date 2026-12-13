/* ข่าวสารและประกาศ of ฝ่ายวิชาการ (THK-Academic) as a slider on the student page (13 Dec 2026, request of ฝ่ายวิชาการ).
   Contract with THK-Academic (their objects, never edited here): table public.acad_news read under ITS RLS (a student sees only news for
   the grades of own linked children), files through their edge function acad-drive {action:'get', bucket:'acad-news', path}.
   The hub only shows what their database gives; no copy is kept. Every value goes through esc(). */
(function () {
  const BUCKET = 'acad-news';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n) => `<i data-lucide="${n}" class="i16"></i>`;
  const day = (at) => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' }); };
  const pics = (n) => (Array.isArray(n.files) ? n.files : []).filter((f) => f && f.type !== 'pdf' && f.path);
  const pdfs = (n) => (Array.isArray(n.files) ? n.files : []).filter((f) => f && f.type === 'pdf' && f.path);

  let sb = null, got = null, at = 0;
  // newest 5, pinned first; null when the table is missing / offline (then the slider is not drawn). Re-read at most every 2 minutes
  // (Student Life's page redraws itself every 100–160 s and calls dress again)
  const load = () => {
    if (got && Date.now() - at < 120e3) return got;
    at = Date.now();
    return (got = sb.from('acad_news').select('id,title,body,files,pinned,at,by_name').order('pinned', { ascending: false }).order('at', { ascending: false }).limit(5)
      .then(({ data, error }) => (error ? null : data || []), () => null));
  };
  const urls = new Map();
  async function file(path) {
    if (urls.has(path)) return urls.get(path);
    const p = (async () => {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch(SA_CONFIG.supabaseUrl + '/functions/v1/acad-drive', { method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SA_CONFIG.supabaseKey, Authorization: 'Bearer ' + (session ? session.access_token : '') },
        body: JSON.stringify({ action: 'get', bucket: BUCKET, path }) });
      if (!r.ok) throw new Error('เปิดไฟล์ไม่สำเร็จ (' + r.status + ')');
      return URL.createObjectURL(await r.blob());
    })();
    urls.set(path, p); p.catch(() => urls.delete(path));
    return p;
  }
  // each picture is asked for once, when its slide / dialog is shown (owner, 13 Dec 2026: only the slide on screen)
  const fill = (root) => root.querySelectorAll('img[data-an]:not([data-an-on])').forEach((im) => { im.dataset.anOn = '1'; file(im.dataset.an).then((u) => { im.src = u; }, () => im.remove()); });

  const slide = (n) => {
    const pic = pics(n)[0];
    return `<article class="hs-slide" aria-roledescription="slide"><div class="hs-text">
      <span class="hs-pill">${ic(n.pinned ? 'pin' : 'megaphone')}${n.pinned ? 'ประกาศสำคัญ' : 'ข่าวสารและประกาศ'} · ฝ่ายวิชาการ</span>
      <h2 class="hs-title">${esc(n.title)}</h2><p class="hs-sub">${esc(day(n.at))}${n.by_name ? ' · ' + esc(n.by_name) : ''}</p>
      <div class="hs-btns"><button type="button" class="hs-btn main" data-an-read="${esc(n.id)}">${ic('book-open')}อ่านข่าวนี้</button></div></div>
      ${pic ? `<div class="hs-bg"><img data-an="${esc(pic.path)}" alt=""></div>` : ''}</article>`;
  };
  const html = (list) => `<section class="hs an${list.length < 2 ? ' one' : ''}" aria-roledescription="carousel" aria-label="ข่าวสารและประกาศ ฝ่ายวิชาการ">
    <div class="hs-track">${list.map(slide).join('')}</div><div class="hs-dots"></div>
    <button type="button" class="hs-next" aria-label="ข่าวถัดไป">${ic('chevron-right')}</button></section>`;

  // one slide shown; dots / › / swipe; turns every 7 s unless pointed at, touched, the tab is hidden, or less motion was asked for
  function carousel(root) {
    const all = [...root.querySelectorAll('.hs-slide')], dots = root.querySelector('.hs-dots');
    let i = 0, hold = false;
    const show = (n) => {
      i = (n + all.length) % all.length;
      all.forEach((el, k) => { el.classList.toggle('on', k === i); el.setAttribute('aria-label', `${k + 1} จาก ${all.length}`); el.inert = k !== i; });
      fill(all[i]);
      dots.innerHTML = all.map((_, k) => `<button type="button" class="${k === i ? 'on' : ''}" aria-label="ข่าวที่ ${k + 1}"${k === i ? ' aria-current="true"' : ''}></button>`).join('');
    };
    dots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show([...dots.children].indexOf(b)); });
    root.querySelector('.hs-next').addEventListener('click', () => show(i + 1));
    ['mouseenter', 'focusin'].forEach((ev) => root.addEventListener(ev, () => { hold = true; }));
    ['mouseleave', 'focusout'].forEach((ev) => root.addEventListener(ev, () => { hold = false; }));
    let x0 = null;
    root.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; hold = true; }, { passive: true });
    root.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - (x0 ?? 0); if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); x0 = null; }, { passive: true });
    show(0);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!root.isConnected) return clearInterval(t); if (!hold && !document.hidden) show(i + 1); }, 7000);
  }

  function read(n) {
    const d = UI.dialog({ title: n.title, size: 'lg', footer: '<button type="button" class="btn ghost" data-close>ปิด</button>', body: `<div class="an-read">
      <p class="muted small">${esc(day(n.at))}${n.by_name ? ' · ' + esc(n.by_name) : ''} · ฝ่ายวิชาการ</p>
      ${n.body ? `<div class="an-body">${esc(n.body)}</div>` : ''}
      ${pics(n).map((f) => `<img class="an-pic" data-an="${esc(f.path)}" alt="${esc(f.name || 'รูปประกอบข่าว')}">`).join('')}
      ${pdfs(n).length ? `<div class="an-files">${pdfs(n).map((f) => `<button type="button" class="btn secondary" data-an-pdf="${esc(f.path)}">${ic('file-text')}${esc(f.name || 'ไฟล์ PDF')}</button>`).join('')}</div>` : ''}</div>` });
    const box = d.form || document.getElementById('dialog-root');
    fill(box);
    // the tab is made inside the click (pop-up blockers), then pointed at the file
    box.querySelectorAll('[data-an-pdf]').forEach((b) => b.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const u = await file(b.dataset.anPdf); if (w) w.location.href = u; else location.href = u; } catch (e) { if (w) w.close(); UI.toast(e.message, 'error'); }
    }));
    UI.refreshIcons();
  }

  // order (owner, 13 Dec 2026): name card → this slider → score card, i.e. right after the first child's name card (.pv-hero);
  // fallback first in the page body. Nothing when there is no news for this student
  async function mount(root, client) {
    sb = client;
    const list = await load(), hero = root.querySelector('.pv-child > .pv-hero'), main = root.querySelector('.pv-main');
    if (!list || !list.length || !(hero || main) || root.querySelector('.hs.an')) return;
    if (hero) hero.insertAdjacentHTML('afterend', html(list)); else main.insertAdjacentHTML('afterbegin', html(list));
    const el = root.querySelector('.hs.an');
    carousel(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-an-read]'); if (b) { const n = list.find((x) => String(x.id) === b.dataset.anRead); if (n) read(n); } });
    UI.refreshIcons();
  }
  window.AcadNews = { mount, _test: { html, esc } };
})();
