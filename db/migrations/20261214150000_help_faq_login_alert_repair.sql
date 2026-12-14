update public.help_faq set answer = replace(answer, '(Student Life, TK-Academic, TK Life ใช้บัญชีเดียวกัน)', '(Student Life, TK-Academic, THK-Repair และ TK Life ใช้บัญชีเดียวกัน เข้าเว็บไหนก็แจ้ง)'),
  keywords = (select array(select distinct unnest(keywords || array['THK-Repair','แจ้งซ่อม']))) where id = 382;
