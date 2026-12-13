-- TK SchoolHub: student functions open inside the hub (13 Dec 2026)
insert into public.help_faq (question, answer, keywords, active)
values (
  'กดคะแนน / ขอออก / ของหาย ใน TK SchoolHub แล้วต้องไปเว็บ Student Life ไหม',
  'ไม่ต้อง หน้านักเรียนใน TK SchoolHub เปิดทุกอย่างของฝ่ายกิจการนักเรียนในหน้าเดียวกันเลย: คะแนนความประพฤติ ยื่นขออนุญาตออก (เซ็นชื่อ ถ่ายรูปผู้มารับ) ของหายได้คืน การดูแลช่วยเหลือ และปุ่มกลุ่ม LINE ห้องเรียนของฝ่ายวิชาการ ข้อมูลเป็นชุดเดียวกับ Student Life',
  array['schoolhub','เว็บรวม','ขอออก','คะแนน','ของหาย','เด้ง','ไปเว็บ','student life','หน้านักเรียน'],
  true);
update public.help_faq set keywords = keywords || array['ยื่นขออนุญาต','tk schoolhub','ดูคะแนน']
where question = 'กดคะแนน / ขอออก / ของหาย ใน TK SchoolHub แล้วต้องไปเว็บ Student Life ไหม';
