-- TK SchoolHub renamed TK Life (owner, 13 Dec 2026): answers use the new name and address; old words still find them.
update public.help_faq
   set question = replace(question, 'TK SchoolHub', 'TK Life'),
       answer = replace(replace(answer, 'student69-debug.github.io/TK-SchoolHub', 'student69-debug.github.io/TK-Life'), 'TK SchoolHub', 'TK Life'),
       keywords = keywords || array['tk life', 'tklife', 'tk-life']
 where question ilike '%schoolhub%' or answer ilike '%schoolhub%';
update public.help_faq
   set answer = answer || ' (เดิมชื่อ TK SchoolHub · เปลี่ยนชื่อเป็น TK Life เมื่อ 13 ธ.ค. 2569 ลิงก์เก่าพาไปที่อยู่ใหม่ให้เอง แอปที่ติดตั้งไว้ต้องลบแล้วติดตั้งใหม่ และเปิดการแจ้งเตือนอีกครั้ง)'
 where question = 'TK Life คืออะไร';
update public.help_faq set keywords = keywords || array['schoolhub เปลี่ยนชื่อ','ชื่อเดิม','ชื่อใหม่','ลิงก์เก่า','ที่อยู่ใหม่']
 where question = 'TK Life คืออะไร';
