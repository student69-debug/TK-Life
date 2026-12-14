-- TK Life: TK-Academic shortcuts per child (14 Dec 2026)
update public.help_faq set answer = replace(answer, 'ไอคอน "กลุ่ม LINE ห้องเรียน" อยู่ในแถวไอคอนใต้การ์ดคะแนน', 'ไอคอน "กลุ่ม LINE ห้องเรียน" อยู่ในแถวไอคอนใต้การ์ดคะแนน (ผู้ปกครองที่มีบุตรหลานหลายคน แต่ละคนมีไอคอนของห้องตัวเอง)'),
  keywords = (select array(select distinct unnest(keywords || array['บุตรหลานหลายคน','ลูกหลายคน']))) where id = 373;
