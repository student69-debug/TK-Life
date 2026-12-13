# TK SchoolHub — round 1 design (13 Dec 2026)

Owner's decisions are in CLAUDE.md ("Owner's scope"). This is the smallest version that does the job.

## Sign-in page
- Logo + two tabs: **นักเรียน** (student id + national id → parent-activate, same as Student Life) and **ครู / บุคลากร** (e-mail + password, and Google — same Supabase auth). One github.io origin = signed in on every site.
- After sign-in the role decides the page: `parent` → student page; staff roles → teacher page; `pending` → "รอผู้ดูแลอนุมัติที่ Student Life" + link.

## Teacher page
- 4 department tiles (logo colours): กิจการนักเรียน, วิชาการ, บริหารทั่วไป, ฝ่ายที่ 4 ("เร็ว ๆ นี้", greyed).
- Each tile: red count = own unread `notices` of that department (url split as in CLAUDE.md), tap = open that site (same tab).
- Under the tiles: the 10 newest notices (title, time, department badge, escaped), tap = open the site at that url.
- Count refreshed on load, on return to the tab, and every 2 minutes while visible.
- No marking read here: each site marks its own notices read when its bell is opened (a shortcut; may change later).

## Student page
- Greeting + child name / class (from `hub_my_cards()` child fields, or `ol_my_class()` until the hub tables exist).
- Department sections; each shows its cards and a button to that department's student page:
  - กิจการนักเรียน: button "หน้านักเรียน (คะแนน ขอออก ของหาย …)" → Student Life `#/parent`.
  - วิชาการ: card "กลุ่ม LINE ห้องเรียน" (button opens the LINE link) + button to THK-Academic.
  - บริหารทั่วไป: hidden until it has student content.
- Unread count for students: own unread notices (Student Life's parent notices) on the กิจการนักเรียน section.

## Database (one migration, owner runs it if apply_migration is declined)
- `hub_sites`, `hub_kinds`, `hub_cards`, `hub_my_cards()`, `hub_site_set`, `hub_kind_set` as in CLAUDE.md; `hub_admin()` = `profiles.app_access.hub_admin`.
- `hub_my_counts()` (definer, search_path '', authenticated only): own unread notices counted per department — one call instead of reading `notices` rows in the page.
- Round 1 card source for LINE: the page calls `ol_my_class()` (exists). Trigger on `ol_rooms` → later, with THK-Academic's OK.

## Admin page (hub_admin)
- Switch each department on / off for students; preview a room's student page.

## Not in round 1
Push from the hub (each site still pushes), mark-read in the hub, writing announcements, the 4th department's content.

## Checks
- Security: RLS / no anon / definer + search_path '' / zz_readonly_guard; rolled-back run per role (parent, teacher, admin, pending).
- Responsive 375 / 768 / 1280, tests (`tests/run.mjs`), help_faq answers, ?v= stamp.
