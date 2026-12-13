-- TK SchoolHub notifications + app-icon number (owner, 13 Dec 2026: "ทำแจ้งเตือนและเลขแดงบนไอคอนแอปเลย")
-- Devices of the hub app are saved with app 'hub'. Every notification of every department ALSO goes to the person's hub
-- devices (the hub is the one app for everything); life / academic devices keep getting theirs as before.
-- Functions are patched in place (keeps security definer, search_path, grants); each patch must change the text.
alter table public.push_subs drop constraint push_subs_app_check;
alter table public.push_subs add constraint push_subs_app_check check (app = any (array['life', 'academic', 'hub']));

do $$
declare f text; g text;
begin
  -- 1) hub devices may subscribe (any approved account incl. students / parents)
  f := pg_get_functiondef('public.push_subscribe(text,text,text,text,text)'::regprocedure);
  g := replace(f, $a$not in ('life', 'academic')$a$, $a$not in ('life', 'academic', 'hub')$a$);
  if g = f then raise exception 'push_subscribe patch did not apply'; end if;
  execute g;

  -- 2) every notification also goes to the person's hub devices
  f := pg_get_functiondef('private.push_notify(uuid[],text,text,text,text)'::regprocedure);
  g := replace(f, $a$select distinct s.user_id, p_title, p_body, p_url, p_tag, case when v_acad then 'academic' else 'life' end$a$,
                  $a$select distinct s.user_id, p_title, p_body, p_url, p_tag, s.app$a$);
  g := replace(g, $a$and s.app = case when v_acad then 'academic' else 'life' end;$a$,
                  $a$and (s.app = case when v_acad then 'academic' else 'life' end or s.app = 'hub');$a$);
  if g = f or g not like '%or s.app = ''hub''%' or g not like '%p_tag, s.app%' then raise exception 'push_notify patch did not apply'; end if;
  execute g;

  -- 3) test notification for the hub goes to hub devices only
  f := pg_get_functiondef('public.push_test(text)'::regprocedure);
  g := replace(f, $a$if p_app = 'academic' then$a$,
    $a$if p_app = 'hub' then
    insert into private.push_queue (user_id, title, body, url, tag, app)
    select auth.uid(), 'ทดสอบการแจ้งเตือน', 'การแจ้งเตือนของ TK SchoolHub ใช้งานได้แล้ว', '#/', 'test', 'hub'
     where exists (select 1 from public.push_subs s where s.user_id = auth.uid() and s.app = 'hub');
    if found then perform private.push_kick(); return 1; end if;
    return 0;
  end if;
  if p_app = 'academic' then$a$);
  if g = f then raise exception 'push_test patch did not apply'; end if;
  execute g;
end $$;
