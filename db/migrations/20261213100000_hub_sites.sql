-- TK SchoolHub round 1 (13 Dec 2026): department switches for the student page + unread counts per department for staff.
-- Owner's decisions: THK-Student/CLAUDE.md "Owner's scope". Rollback: drop function public.hub_my_counts(); drop function public.hub_site_set(text, boolean); drop function private.hub_admin(); drop table public.hub_sites;

create table public.hub_sites (
  site text primary key check (site in ('life', 'academic', 'general')),
  name text not null,
  enabled boolean not null default true,   -- shown on the student page
  by_user uuid,
  by_name text,
  updated_at timestamptz not null default now()
);
insert into public.hub_sites (site, name) values ('life', 'กิจการนักเรียน'), ('academic', 'วิชาการ'), ('general', 'บริหารทั่วไป');
alter table public.hub_sites enable row level security;
-- names + on / off only, no personal data: every signed-in account (students too) reads it
create policy "signed in read hub sites" on public.hub_sites for select to authenticated using (true);
revoke all on public.hub_sites from anon, authenticated;
grant select on public.hub_sites to authenticated;
create trigger zz_readonly_guard before insert or update or delete on public.hub_sites for each statement execute function private.readonly_guard();

-- TK SchoolHub's own admins: profiles.app_access.hub_admin = true (never Student Life role admin or acad_admin)
create or replace function private.hub_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.app_access ->> 'hub_admin' = 'true' and p.role not in ('pending', 'parent', 'security')
    from public.profiles p where p.id = auth.uid()), false);
$$;
revoke all on function private.hub_admin() from public, anon;
grant execute on function private.hub_admin() to authenticated;

create or replace function public.hub_site_set(p_site text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.hub_admin() then raise exception 'เฉพาะผู้ดูแล TK SchoolHub' using errcode = '42501'; end if;
  update public.hub_sites set enabled = coalesce(p_on, true), by_user = auth.uid(),
    by_name = (select coalesce(p.name, p.email) from public.profiles p where p.id = auth.uid()), updated_at = now()
  where site = p_site;
  if not found then raise exception 'ไม่พบฝ่ายนี้' using errcode = '22023'; end if;
end $$;
revoke all on function public.hub_site_set(text, boolean) from public, anon;
grant execute on function public.hub_site_set(text, boolean) to authenticated;

-- staff: own unread notices of the last 14 days per department; others get null.
-- academic = THK-Academic's own inbox (acad_notices); repair urls = บริหารทั่วไป; the rest of notices = กิจการนักเรียน.
-- shortcut: "unread" = read_at null; a site that keeps its own read marks (THK-Academic's bell marks) may still count here.
create or replace function public.hub_my_counts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); since timestamptz := now() - interval '14 days';
begin
  if not coalesce(private.is_staff(), false) then return null; end if;
  return jsonb_build_object(
    'life', (select count(*) from public.notices n where n.user_id = me and n.read_at is null and n.at > since and coalesce(n.url, '') not like '#/repair%'),
    'general', (select count(*) from public.notices n where n.user_id = me and n.read_at is null and n.at > since and n.url like '#/repair%'),
    'academic', (select count(*) from public.acad_notices a where a.user_id = me and a.read_at is null and a.at > since));
end $$;
revoke all on function public.hub_my_counts() from public, anon;
grant execute on function public.hub_my_counts() to authenticated;
