-- "ตรวจพบการเข้าสู่ระบบ" (owner, 14 Dec 2026: "ทำเลย เฉพาะครูและบุคลากร"): every new auth session of a staff account
-- (role not parent / pending / security) sends one notice (bell + push on every device) through private.push_notify.
-- Shared by every site (one account / one database). Token refreshes update the session and never fire this.
-- A failure here never blocks the sign-in. Run in the SQL Editor, then db/checks/check_login_alert.sql.
create or replace function private.login_device(ua text)
returns text language sql immutable set search_path = '' as $$
  select concat_ws(' · ',
    case when ua ~* 'iphone' then 'iPhone' when ua ~* 'ipad' then 'iPad' when ua ~* 'android' then 'Android'
         when ua ~* 'windows' then 'Windows' when ua ~* 'mac os' then 'Mac' when ua ~* 'cros' then 'Chromebook' when ua ~* 'linux' then 'Linux' end,
    case when ua ~* 'line/' then 'LINE' when ua ~* 'fban|fbav' then 'Facebook' when ua ~* 'edg' then 'Edge' when ua ~* 'opr/|opera' then 'Opera'
         when ua ~* 'samsungbrowser' then 'Samsung Internet' when ua ~* 'firefox|fxios' then 'Firefox' when ua ~* 'brave' then 'Brave'
         when ua ~* 'chrome|crios' then 'Chrome' when ua ~* 'safari' then 'Safari' end)
$$;

create or replace function private.login_alert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_at timestamp := (coalesce(new.created_at, now()) at time zone 'Asia/Bangkok');
  v_dev text := nullif(private.login_device(coalesce(new.user_agent, '')), '');
  v_m text[] := array['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
begin
  if exists (select 1 from public.profiles p where p.id = new.user_id and p.role not in ('parent', 'pending', 'security')) then
    perform private.push_notify(array[new.user_id], 'ตรวจพบการเข้าสู่ระบบ',
      'มีการเข้าสู่ระบบบัญชีของคุณ ' || extract(day from v_at)::int || ' ' || v_m[extract(month from v_at)::int] || ' '
        || (extract(year from v_at)::int + 543) || ' เวลา ' || to_char(v_at, 'HH24:MI') || ' น.'
        || coalesce(' · อุปกรณ์: ' || v_dev, '') || ' · หากไม่ใช่คุณ กรุณาเปลี่ยนรหัสผ่านทันที',
      '#/', 'login-alert');
  end if;
  return null;
exception when others then
  return null;   -- never stop a sign-in
end $$;

revoke all on function private.login_alert() from public, anon, authenticated;
revoke all on function private.login_device(text) from public, anon, authenticated;

drop trigger if exists zz_login_alert on auth.sessions;
create trigger zz_login_alert after insert on auth.sessions for each row execute function private.login_alert();

-- help bot (help_faq_login_alert)
insert into public.help_faq (question, answer, keywords) values
('ได้แจ้งเตือน "ตรวจพบการเข้าสู่ระบบ" คืออะไร',
 'ทุกครั้งที่บัญชีครู / บุคลากรเข้าสู่ระบบใหม่ (Student Life, TK-Academic, TK Life ใช้บัญชีเดียวกัน) ระบบจะส่งแจ้งเตือน "ตรวจพบการเข้าสู่ระบบ" บอกวัน เวลา และอุปกรณ์ (เช่น Windows · Chrome) ไปทุกเครื่องที่เปิดการแจ้งเตือนไว้ และลงในกระดิ่ง · ถ้าเป็นคุณเองก็ไม่ต้องทำอะไร · ถ้าไม่ใช่คุณ ให้เปลี่ยนรหัสผ่านทันที (ออกจากระบบแล้วกด "ลืมรหัสผ่าน?" หรือแจ้งผู้ดูแลระบบ) · เครื่องที่เพิ่งเข้าระบบก็ได้แจ้งเตือนนี้ด้วย · นักเรียน / ผู้ปกครองไม่ได้แจ้งเตือนนี้',
 array['ตรวจพบการเข้าสู่ระบบ','เข้าสู่ระบบ','แจ้งเตือนเข้าระบบ','มีคนเข้าบัญชี','บัญชีถูกเข้า','ไม่ใช่ฉัน','อุปกรณ์','ล็อกอิน','login']);
