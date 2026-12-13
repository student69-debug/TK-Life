-- TK SchoolHub needs no admin of its own (owner, 13 Dec 2026: "เว็บนี้เป็นแค่ตัวเชื่อมกลาง"): it is only a front door; each department runs its own site.
-- The page stopped using these on 13 Dec 2026. NOT applied yet (apply_migration declined): optional, run in the SQL Editor to tidy up.
drop function if exists public.hub_site_set(text, boolean);
drop function if exists private.hub_admin();
drop table if exists public.hub_sites;
