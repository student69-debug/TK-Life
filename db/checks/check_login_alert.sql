-- Rolled-back check of migration login_alert_staff (run in the SQL Editor AFTER the migration).
-- Ends with an error "ROLLED BACK …" on purpose: nothing is saved, the message shows PASS / FAIL lines.
do $$
declare r text := ''; v_staff uuid; v_parent uuid; v_n int; v_body text; v_ok boolean;
begin
  select id into v_staff from public.profiles where role in ('teacher','admin','grade_head') limit 1;
  select id into v_parent from public.profiles where role = 'parent' limit 1;

  -- 1 catalog: definer, search_path '', no user execute, trigger on auth.sessions
  select p.prosecdef and 'search_path=""' = any(p.proconfig) into v_ok from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname = 'login_alert';
  r := r || case when v_ok then 'PASS' else 'FAIL' end || ' 1 login_alert definer + search_path' || chr(10);
  v_ok := not has_function_privilege('anon', 'private.login_alert()', 'execute') and not has_function_privilege('authenticated', 'private.login_alert()', 'execute');
  r := r || case when v_ok then 'PASS' else 'FAIL' end || ' 2 anon / authenticated cannot call it' || chr(10);
  v_ok := exists (select 1 from pg_trigger where tgname = 'zz_login_alert' and tgrelid = 'auth.sessions'::regclass and tgenabled <> 'D');
  r := r || case when v_ok then 'PASS' else 'FAIL' end || ' 3 trigger on auth.sessions' || chr(10);

  -- 4 device names
  v_ok := private.login_device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36') = 'Windows · Chrome'
      and private.login_device('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1') = 'iPhone · Safari'
      and private.login_device('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0') = 'Windows · Edge';
  r := r || case when v_ok then 'PASS' else 'FAIL' end || ' 4 device names' || chr(10);

  -- 5 a staff sign-in leaves one notice with time + device
  begin
    insert into auth.sessions (id, user_id, created_at, updated_at, user_agent) values (gen_random_uuid(), v_staff, now(), now(), 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36');
    select count(*), max(body) into v_n, v_body from public.notices where user_id = v_staff and tag = 'login-alert' and at > now() - interval '1 minute';
    r := r || case when v_n = 1 and v_body like '%เวลา%น.%อุปกรณ์: Windows · Chrome%' then 'PASS' else 'FAIL' end || ' 5 staff sign-in → 1 notice (' || v_n || ')' || chr(10);
  exception when others then r := r || 'FAIL 5 insert into auth.sessions: ' || sqlerrm || chr(10); end;

  -- 6 a parent (student) sign-in leaves none
  begin
    insert into auth.sessions (id, user_id, created_at, updated_at, user_agent) values (gen_random_uuid(), v_parent, now(), now(), 'x');
    select count(*) into v_n from public.notices where user_id = v_parent and tag = 'login-alert';
    r := r || case when v_n = 0 then 'PASS' else 'FAIL' end || ' 6 parent sign-in → no notice' || chr(10);
  exception when others then r := r || 'FAIL 6 insert into auth.sessions: ' || sqlerrm || chr(10); end;

  -- 7 a refresh (update) sends nothing new
  begin
    update auth.sessions set updated_at = now() where user_id = v_staff and created_at < now() - interval '1 minute';
    select count(*) into v_n from public.notices where user_id = v_staff and tag = 'login-alert' and at > now() - interval '1 minute';
    r := r || case when v_n = 1 then 'PASS' else 'FAIL' end || ' 7 session refresh → no extra notice' || chr(10);
  exception when others then r := r || 'FAIL 7 ' || sqlerrm || chr(10); end;

  raise exception 'ROLLED BACK (nothing saved)%', chr(10) || r;
end $$;
