update public.help_faq set keywords = (select array(select distinct unnest(keywords || array['เชื่อมต่อระบบ','ระบบไม่สำเร็จ','มือถือร่วม','ใช้ร่วมกับเพื่อน','แจ้งเตือนเพื่อน','แจ้งเตือนคนอื่น'])))
where question = 'ออกจากระบบ TK Life แล้วทำไมการแจ้งเตือนหายไป';
