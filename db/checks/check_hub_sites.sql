-- TK SchoolHub hub_sites check — paste into the Supabase SQL Editor and Run.
-- Everything is undone: the block always ends with an error 'ROLLED BACK …' that lists PASS / FAIL.
do $$
declare t uuid; pa uuid; ad uuid; r text := ''; v jsonb;
  ok boolean;
begin
  select n.user_id into t from public.notices n join public.profiles p on p.id = n.user_id
   where p.role = 'teacher' and coalesce(p.app_access ->> 'hub_admin', '') <> 'true' limit 1;
  select id into pa from public.profiles where role = 'parent' limit 1;
  select id into ad from public.profiles where role = 'admin' and coalesce(app_access ->> 'hub_admin', '') <> 'true' limit 1;

  -- 1 teacher: counts object with 3 keys
  perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
  set local role authenticated;
  v := public.hub_my_counts();
  r := r || E'\n1 teacher counts: ' || case when v ? 'life' and v ? 'academic' and v ? 'general' then 'PASS ' || v::text else 'FAIL ' || coalesce(v::text, 'null') end;
  -- 2 teacher reads the 3 departments
  r := r || E'\n2 teacher reads sites: ' || case when (select count(*) from public.hub_sites) = 3 then 'PASS' else 'FAIL' end;
  -- 3 teacher without the tick cannot switch
  begin perform public.hub_site_set('life', false); r := r || E'\n3 teacher switch: FAIL allowed';
  exception when others then r := r || E'\n3 teacher switch: PASS refused ' || sqlstate; end;
  -- 4 no direct writes
  begin update public.hub_sites set enabled = false; r := r || E'\n4 direct update: FAIL ran';
  exception when others then r := r || E'\n4 direct update: PASS refused ' || sqlstate; end;
  reset role;

  -- 5 parent: no counts, reads sites
  perform set_config('request.jwt.claims', json_build_object('sub', pa, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := r || E'\n5 parent counts null + reads sites: ' || case when public.hub_my_counts() is null and (select count(*) from public.hub_sites) = 3 then 'PASS' else 'FAIL' end;
  reset role;

  -- 6 Student Life admin without the tick cannot switch
  perform set_config('request.jwt.claims', json_build_object('sub', ad, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.hub_site_set('life', false); r := r || E'\n6 SL admin switch: FAIL allowed';
  exception when others then r := r || E'\n6 SL admin switch: PASS refused ' || sqlstate; end;
  reset role;

  -- 7 ticked teacher switches
  update public.profiles set app_access = coalesce(app_access, '{}'::jsonb) || '{"hub_admin": true}' where id = t;
  perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.hub_site_set('general', false);
  r := r || E'\n7 ticked switch: ' || case when not (select enabled from public.hub_sites where site = 'general') then 'PASS' else 'FAIL' end;
  reset role;

  -- 8 catalog: anon nothing, definer + search_path ''
  ok := not has_function_privilege('anon', 'public.hub_my_counts()', 'execute')
    and not has_function_privilege('anon', 'public.hub_site_set(text,boolean)', 'execute')
    and not has_table_privilege('anon', 'public.hub_sites', 'select')
    and (select bool_and(prosecdef and 'search_path=""' = any(proconfig)) from pg_proc where proname in ('hub_my_counts', 'hub_site_set', 'hub_admin'));
  r := r || E'\n8 catalog: ' || case when ok then 'PASS' else 'FAIL' end;

  raise exception 'ROLLED BACK (nothing saved)%', r;
end $$;
