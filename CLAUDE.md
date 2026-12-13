# THK-Student — เว็บนักเรียน (กระดานกลางของนักเรียน) · handoff notes

Copy this file as `CLAUDE.md` into the new folder `D:\Ai\claude\THK-Student`. Read it first; it says what the owner asked for, what is decided, what is still open and what to build first.
Written 13 Dec 2026 by the THK-Academic session. UI text is Thai; notes are English. **Reply to the owner in Thai, always.**

## What it is and why (owner, 12–13 Dec 2026)

- One website for **students** of โรงเรียนธรรมศาสตร์คลองหลวงวิทยาคม. Owner's words: "นักเรียนเป็นศูนย์กลางในการรับข่าวสาร หรือฝั่งไหนอยากให้นักเรียนทำอะไร อยากให้จบแค่แอปเดียวในฝั่งนักเรียน" and "ติ๊กได้ว่าจะให้เว็บไหนไปแสดงที่หน้านักเรียน".
- The school has separate sites by separate developers: **Student Life** (student affairs: behaviour score, leave pass, lost & found, nurse…; https://student69-debug.github.io/Student-Affairs---Thk/) and **THK-Academic** (academic: supervision, timetable, substitute teaching, lesson plans, TK Online Classroom; https://student69-debug.github.io/THK-Academic/). Later maybe more (THK-Repair exists for staff).
- THK-Student is the **neutral hub**: every site puts "cards" for students on a shared board in the shared database; THK-Student draws them. Nobody edits another site's code.
- **Owner's iron rule:** "เว็บคนพัฒนาคนละคน จะต้องไม่ไปยุ่งเกี่ยวกับเว็บของคนนั้นๆ". This folder = THK-Student only. Never edit Student Life / THK-Academic code. Talk to them only through database contracts (tables / functions) and links.

## Owner's scope (13 Dec 2026, changes the plan below)

"ถ้าล็อกอินในนามนักเรียน … จะเห็นเมนูของแต่ละฝั่งว่าฝ่ายแต่ละฝ่ายอยากให้เห็นอะไร และทำอะไรได้บ้าง ส่วนถ้าล็อกอินของครูให้เข้าไปให้ทั้ง 4 ฝ่ายตามโลโก้แต่จะมีการแจ้งเตือนของละฝ่ายอยู่แล้ว ครูสามารถเข้าไปใช้งานตามสิทธิ์ของแต่ละฝ่ายที่ตั้งไว้ได้ตามปกติ"
- **Students** (role parent): one page with each department's menu / cards (what that department wants students to see and do).
- **Teachers / staff**: the hub is the front door to the **4 departments** (4 people in the logo), each tile shows that department's notification count; tapping opens that department's own site, where its own permissions apply as before (TK SchoolHub grants no rights of its own).
- So staff sign-in is accepted too (the old "parent only" line below is replaced).
- **Decided 13 Dec 2026 (owner: "1 ใช่ตามนั้น 2 ได้ 3 เอาข้อ ก"):**
  1. 4 departments = กิจการนักเรียน → Student Life · วิชาการ → THK-Academic · บริหารทั่วไป → THK-Repair · the 4th (งบประมาณ / บุคคล, not named yet) = "เร็ว ๆ นี้" tile, no site.
  2. Staff tile counts = unread rows of the shared inbox `public.notices` (own rows, RLS "own"), split by url: `#/repair…` → บริหารทั่วไป; `#/sv…`, `#/tt…`, `#/sub…`, `#/admins`, `#/academic…` (same regex as push_notify's academic routing) → วิชาการ; everything else → กิจการนักเรียน. Accepted limit: waiting items a site computes in its own page (Student Life "รอคุณดำเนินการ") are not counted. Checked 13 Dec: notices has `repair` urls (112) and Student Life urls; no academic-url rows yet.
  3. Student pages of each site stay where they are; the hub links to them (Student Life student page = `…/Student-Affairs---Thk/#/parent`) + shows hub cards. No copying of other sites' pages.

## Still open — ask the owner before building

1. **Name — DECIDED 13 Dec 2026: "TK SchoolHub"** (owner sent the logo: blue people around a house, yellow shield + star, word mark "TK School" navy + "Hub" blue; original = `TK SchoolHub logo update.png` in this folder, 1.1 MB — make small icons / webp from it, don't ship the original). Colours from the logo: navy ≈ #0B2A6B, blue ≈ #1A6FD8, yellow ≈ #F5B301, red accent ≈ #E8392F (picked by eye, not measured). Still open: repo / address name (proposed `TK-SchoolHub` → student69-debug.github.io/TK-SchoolHub/); the local folder stays THK-Student unless the owner says otherwise.
2. **Round 1 list** — proposed below. Not confirmed.
3. **Who are THK-Student's admins** (who ticks sites / card kinds on). Proposal: its own flag `profiles.app_access.hub_admin` set on its own admin page (each site has its own admins — never reuse Student Life role admin or THK-Academic `acad_admin`). The first admin must be set once by SQL on the owner's request.
4. Whether Student Life's own student page stays the main student page or THK-Student replaces it for students (the school decides and announces).
5. **The GitHub repo**: `gh` is not installed on this PC — the owner creates an empty PUBLIC repo `student69-debug/THK-Student`, then Claude adds the remote, pushes, and the owner turns on Pages (branch main, folder root). **Must be under student69-debug** so it shares the github.io origin (= shared sign-in, below).

## Proposed round 1

- Student sign-in (รหัสนักเรียน + เลขประจำตัวประชาชน), same account as Student Life.
- The board: cards for the signed-in student (own room / grade / whole school / just them), grouped per site, newest / pinned first.
- First card kind: **กลุ่ม LINE ห้องเรียน** (THK-Academic, from TK Online Classroom).
- Tiles to each site's own student page (Student Life student page; THK-Academic) — no new sign-in needed.
- Admin page (THK-Student admins): tick each site on / off, preview what a room sees.
- Not in round 1: read / unread, push for new cards, a page to write announcements, forms inside cards.

## Design already approved in principle (spec: THK-Academic/docs/superpowers/specs/2026-12-12-student-hub-design.md)

The spec was written when the board was going to live inside Student Life's student page; the owner then chose a separate site. Changes: the renderer and the site on / off switch live in THK-Student; site switch belongs to THK-Student admins.

### Database (shared Supabase project `rkgieumuwmsfjczradir`, Postgres 17)
- `public.hub_sites` (site pk: `life`, `academic`, …; name; enabled default true). Switch: THK-Student admins.
- `public.hub_kinds` (site, kind, label, enabled, by_*; pk site + kind). Switch: that site's own admins (THK-Academic: `private.acad_admin()`; Student Life: its role admin) and THK-Student admins.
- `public.hub_cards` (id, site, kind, key — unique site + kind + key so a site updates instead of duplicating; audience `all|grade|room|student` + grade / room / student_id; title ≤ 80; body ≤ 500; buttons jsonb ≤ 3 `{label ≤ 30, url ^https://}`; starts_at / ends_at; sort; by_*).
- `public.hub_my_cards()` (SECURITY DEFINER, `set search_path = ''`, role `parent` only) → cards for each linked studying child (`public.parent_links` → `public.students` status 'studying') where site and kind are enabled and now is inside starts / ends. Return only card fields + which child (first name, grade, room). Nothing else about the student.
- `public.hub_preview(grade, room)` (staff) · `public.hub_site_set(site, on)` · `public.hub_kind_set(site, kind, on)`.
- Cards are written only by each site's own database code (its triggers / definer functions). **First card source** (needs the THK-Academic side's OK because `ol_rooms` is their table — ask the owner, who also owns THK-Academic): a trigger on `public.ol_rooms` upserts `hub_cards (site 'academic', kind 'line_group', key 'g/r', audience room, button "เข้ากลุ่ม LINE ห้องเรียน")`, delete → delete. Until then THK-Student can call the existing `public.ol_my_class()` (role parent; returns [{name, g, r, url}] for own linked children only) as a stopgap.

## How it works (copy THK-Academic's set-up)

- Plain HTML / CSS / JS, no build, GitHub Pages; a push to `main` = the deploy.
- Copy from THK-Academic (read its CLAUDE.md for details): `css/styles.css` + `js/ui.js` (originally Student Life's), `js/version.js` (new-version bar; change sessionStorage key to `stu-reloaded-for`, window name `StuVersion`), `js/config.js` (Supabase URL + **publishable key only**), the sign-in code in THK-Academic `js/app.js` (`studentSignIn` + `studentScreen`), `tools/crawl.sh` / `tools/crawl.html` (layout crawl with a fake database), `tests/run.mjs` style.
- **Sign-in:** POST `<supabaseUrl>/functions/v1/parent-activate` with `{studentId, cid}` + header apikey → `{token}` → `sb.auth.verifyOtp({ token_hash, type: 'email' })`. 401 = wrong id / number, 429 = locked (5 wrong per student), 403 = not studying; retry only on 5xx / network. Set localStorage `sa-remember` = '1' (shared auth storage logic: keep identical to Student Life's / THK-Academic's custom storage). Account = hidden `p<id>@parents.thk-student-affairs.invalid`, profiles.role `parent`, linked by `parent_links`. One github.io origin = one session for all three sites: signing out anywhere signs out everywhere.
- Accept only role `parent` (students / parents); staff go to their own sites (show a link).
- Push later: `push_subs.app` today allows `life | academic`; THK-Student would need `student` + routing in `private.push_notify` (both THK-Academic-owned objects → ask first). Its service worker must use its OWN Cache Storage names (e.g. `thk-stu-badge`, `thk-stu-static`), never `sa-*` / `thk-acad-*`.

## Rules (shared with the other sites — all apply)

- **Security:** RLS on every new table, policies `to authenticated` only, RESTRICTIVE policy, `zz_readonly_guard` trigger (`create trigger zz_readonly_guard before insert or update or delete on public.<t> for each statement execute function private.readonly_guard();`), select grants only, writes through SECURITY DEFINER RPCs with `search_path = ''` that check the role themselves, **anon gets nothing**. Test each role in a rolled-back transaction; when execute_sql / apply_migration is declined, don't retry — write the SQL file + a one-block check (`do $$ … raise exception 'ROLLED BACK%', r; end $$;`) for the owner's SQL Editor. Check `'search_path=""' = any(proconfig)`, never text LIKE. Run Supabase advisors (accepted kind: "authenticated can call a definer function"; the anon list must not grow).
- **Never** put student data, national ids, LINE invite links, secrets or spreadsheets in git (the repo is public) or in chat. Match names by md5 hash computed on the PC if a file must be matched.
- **Responsive every change:** 375 / 768 / 1280 px, nothing wider than the screen, buttons ≥ 44 px on phones, dialogs = full-screen sheet on phones closed only by ✕ / ยกเลิก, no browser confirm / alert / prompt (use UI.confirm). Name the widths in the reply.
- **Every css / js / img link carries the same `?v=` stamp, bumped on every deploy (version.js too).**
- **Changelog / history tab** on every user-visible change; **help bot**: add Thai Q&A to `public.help_faq` (migration help_faq_<topic>) and test samples with `private.help_find` (score ≥ 0.4).
- Migrations: save as `db/migrations/<version>_<name>.sql` here AND in `D:\Ai\claude\db\migrations\` (local private git; commit there too).
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. After push, wait ~1 min and check the live site.
- Keep this CLAUDE.md updated with every change (what exists, decisions, what is not tested).

## What to do first in this folder

1. Ask the owner the 5 open questions above (one message, short).
2. After answers: write the round-1 design (adjust the spec above), get "อนุมัติ", then a plan, then build: repo skeleton → sign-in → board with the LINE card (via `ol_my_class` stopgap or the hub tables) → admin ticks → tests / crawl / help / deploy.

## What exists (round 1, built 13 Dec 2026 — owner: "อนุมัติ ใช้ชื่อ TK-SchoolHub")

- Repo name **TK-SchoolHub** (→ student69-debug.github.io/TK-SchoolHub/). Local git initialised here; **not pushed: the owner creates the empty public repo, then `git remote add origin https://github.com/student69-debug/TK-SchoolHub.git && git push -u origin main`, then Pages = main / root.** Spec: docs/specs/2026-12-13-tk-schoolhub-round1.md.
- Files: index.html (no shell / sidebar: one `#hub` main), css/styles.css + js/ui.js copied from THK-Academic 166acf1, js/version.js (key hub-reloaded-for, window.HubVersion), js/config.js (publishable key only), css/hub.css (logo colours), js/app.js (everything), img/favicon / apple-touch-icon / logo (emblem) / logo-full (with word mark) cut from the owner's logo with PowerShell System.Drawing. The 1.1 MB original is git-ignored. No service worker / push / manifest yet.
- Sign-in: tabs นักเรียน (default; parent-activate) / ครู (password + Google), same auth storage as the other sites. **Layout = Student Life's split screen** (owner, 13 Dec 2026: "อยากได้หน้าแรกเหมือน student Life"): `.auth` / `.auth-hero` / `.auth-side` CSS already in the copied styles.css, Student Life's 3 hero SVGs copied into app.js (HERO_ART), rotating every 6 s, counts from anon `login_stats()` (counts only), `#hub` gets class `gate auth-mode` while signing in (reset in boot). Welcome + tabs + both forms in one `.login.auth-form` box (forms `.hub-f`). No TH/EN switch. pending / security → message on the sign-in card.
- Staff page: 4 tiles (life → ../Student-Affairs---Thk/, academic → ../THK-Academic/, general → ../THK-Repair/, fourth = "เร็ว ๆ นี้"), red count from `hub_my_counts()`; "แจ้งเตือนล่าสุด" = 10 newest of own `notices` + `acad_notices`, each link only `<site>/#/…` (`noticeHref`, repair → site root); hub admins get the department switches. Refresh on tab return / every 2 min.
- Student page: per enabled department a card — กิจการนักเรียน (button → Student Life `#/parent` + 5 newest own notices of that department), วิชาการ (LINE link per child from `ol_my_class()`, https only). บริหารทั่วไป has no student content (not drawn).
- DB (migration hub_sites, applied 13 Dec 2026): `public.hub_sites` (life / academic / general, enabled, by_*; read = every signed-in account, select only, zz_readonly_guard), `private.hub_admin()` (profiles.app_access.hub_admin = true, not pending / parent / security), `public.hub_site_set(site, on)` (hub admin only, 42501), `public.hub_my_counts()` (staff only, null otherwise; unread read_at null in 14 days; academic = acad_notices, `#/repair%` = general, rest = life). All definer + search_path '' + no anon. **Nobody has hub_admin yet** — set by SQL on the owner's request. hub_kinds / hub_cards from the old spec NOT built (no card writer yet).
- Findings that shaped it: parents' `notices` are never marked read (21k unread) → students get no count, only the newest list; THK-Academic marks its bell with its own marks, so its tile count may not drop when read there (shortcut noted in hub_my_counts).
- Checks: tests/run.mjs (3: deptOf, noticeHref incl. javascript: / quote / outside url, okLine); `sh tools/shot.sh` (fake database, frame of 375 / 768 / 1280, sign-in / staff / student: nothing wider, no button < 44 px; screenshots in tools/shots/, git-ignored); read-only catalog (RLS, guard, no anon, definer + search_path, no direct update); advisors = accepted kind only. **The rolled-back role run was declined (my first try had no rollback) → db/checks/check_hub_sites.sql (8 checks, one do-block, ends 'ROLLED BACK') for the owner's SQL Editor — **run by the owner 13 Dec 2026: 8 PASS 0 FAIL.** Help +3 (5 samples 0.40–1.40; "เว็บกลางของโรงเรียนคืออะไร" 0.35 → right answer, under 0.4).
- Live 13 Dec 2026 (Pages on, commit after b8e1167): every file 200, sign-in page renders headless at 500 / 1280 against the real database, signed-out REST calls to hub_sites / hub_my_counts / hub_site_set = 401 42501. Logo-full gets mix-blend-mode:multiply (the original's background is off-white). Not tried: a real sign-in, the real Student Life / THK-Repair link landing.

- **No TK SchoolHub admin (owner, 13 Dec 2026: "จำเป็นต้องผู้ดูแลด้วยหรือ … เว็บนี้เป็นแค่ตัวเชื่อมกลาง"):** the department switches were removed from the page (?v=20261213e); students always see กิจการนักเรียน + วิชาการ. Never add an admin / settings role to this site unless the owner asks. The DB objects hub_sites / hub_site_set / private.hub_admin are unused now; **dropped by the owner in the SQL Editor 13 Dec 2026** (db/migrations/20261213120000_hub_sites_drop.sql; checked: table and both functions gone). `hub_my_counts()` stays (teacher tile counts). Open question 3 (first admin) is closed: no admin.
- Bug fixed 13 Dec 2026 (owner's screenshot: typed e-mail invisible, grey notes almost white; ?v=20261213f): the sign-in wrapper was `<div class="login auth-form">`, and styles.css has `div.login:not(.card){color:white}` (Student Life's dark loading screen) — now `.auth-form.hub-box`. **Lesson: never give a div the class `login` on a light background; Student Life uses a <form>.** tools/shot.html now prints the input / note text colours.
- National ID hidden (owner's screenshot 13 Dec 2026, "เห็นรหัสผ่าน"; ?v=20261213g): the cid input is type=password (numAttrs type replaced) with the eye button; eye buttons 44 px. tools/shot.html prints cid type + eye.
- **Student page = Student Life's student page look** (owner, 13 Dec 2026, screenshot of Student Life's phone student page: "อยากได้หน้าของนักเรียนแบบนี้เลย"; ?v=20261213h): css/styles.css is now copied from **Student Life** (student-affairs-web 29b35fb; the THK-Academic copy lacked the .pv / .m-hero / .pv-quick / .tabbar app look). studentPage = `.pv` > `.pv-top` (logo, TK SCHOOLHUB, ออกจากระบบ) > per child `.pv-hero` (photo via student-photos signed link — a parent reads only linked children —, name, ม.x/y เลขที่, id, advisor) + `.m-hero` score card (from Student Life's `parent_view()`; level labels copied from parent.js) + `.pv-quick` icons (ขอออก, คะแนน, ดูแลช่วยเหลือ, + first child เก็บของได้ / ของหายได้คืน, + กลุ่ม LINE ห้องเรียน from ol_my_class) + news of กิจการนักเรียน, phone / tablet `.tabbar.pv-tabbar` (หน้าแรก, คะแนน, round ขอออก, ของหาย, กลุ่ม LINE). **Every Student Life shortcut opens `../Student-Affairs---Thk/#/parent`** (its page; it cannot open the leave form / score window directly without changing Student Life — not done, iron rule). parent_view keys checked in the DB.
- Student page has NO news / notices list (owner, 13 Dec 2026, screenshot of "ข่าวจากฝ่ายกิจการนักเรียน": "เอาส่วนนี้ออกไม่ต้องเอามาแสดง"; ?v=20261213i); the student page no longer reads `notices`. Do not add it back unless asked.
- Department tiles show each site's own logo (owner, 13 Dec 2026: "ดึงเอาโลโก้ที่เขามีมาใส่ให้หน่อย"; ?v=20261213j): `logo` in DEPTS = `../Student-Affairs---Thk/img/brand.webp`, `../THK-Academic/img/logo.png`, `../THK-Repair/img/logo.png`, loaded live from those sites (not copied: a new logo there shows here; if a site renames the file the tile shows a broken image — then update the path). ฝ่ายที่ 4 keeps the icon. Local tools/shot.sh cannot load them (other sites are not on the test server). Owner confirmed on the live site 13 Dec 2026: all 3 logos show.
