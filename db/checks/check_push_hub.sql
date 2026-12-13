-- TK SchoolHub push routing check: paste into the Supabase SQL Editor and run.
-- Ends with an error 'ROLLED BACK …' on purpose: nothing is kept, and the error text is the result.
-- push_notify calls private.push_kick() (an HTTP call through pg_net); it is rolled back with everything else.
do $$
declare u uuid; r text := ''; n int;
begin
  select p.id into u from public.profiles p where p.role = 'parent' limit 1;
  delete from public.push_subs where user_id = u;
  insert into public.push_subs (user_id, endpoint, p256dh, auth, ua, app) values
   (u, 'https://fcm.googleapis.com/fcm/send/testhub1234567', repeat('A',87), repeat('B',22), 't', 'hub'),
   (u, 'https://fcm.googleapis.com/fcm/send/testlife123456', repeat('A',87), repeat('B',22), 't', 'life');
  n := private.push_notify(array[u], 'x', 'y', '#/', 'tst');
  r := r || case when (select string_agg(app, ',' order by app) from private.push_queue where user_id = u and tag = 'tst') = 'hub,life' then 'PASS' else 'FAIL' end || ' life notice -> hub + life; ';
  n := private.push_notify(array[u], 'x', 'y', '#/sv/1', 'tst2');
  r := r || case when (select string_agg(app, ',' order by app) from private.push_queue where user_id = u and tag = 'tst2') = 'hub' then 'PASS' else 'FAIL' end || ' academic notice -> hub only (no academic device); ';
  begin
    insert into public.push_subs (user_id, endpoint, p256dh, auth, ua, app) values (u, 'https://fcm.googleapis.com/fcm/send/bad1234567890', repeat('A',87), repeat('B',22), 't', 'other');
    r := r || 'FAIL other app allowed; ';
  exception when check_violation then r := r || 'PASS other app refused; '; end;
  raise exception 'ROLLED BACK %', r;
end $$;
