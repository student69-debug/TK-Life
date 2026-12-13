-- TK SchoolHub needs no admin of its own (owner, 13 Dec 2026: "เว็บนี้เป็นแค่ตัวเชื่อมกลาง"): it is only a front door; each department runs its own site.
-- The page stopped using these on 13 Dec 2026. Run by the owner in the SQL Editor 13 Dec 2026 (apply_migration had been declined).
drop function if exists public.hub_site_set(text, boolean);
drop function if exists private.hub_admin();
drop table if exists public.hub_sites;
