update public.help_faq set answer = replace(answer, '(กิจการนักเรียน วิชาการ บริหารทั่วไป และฝ่ายที่ 4 เร็ว ๆ นี้)', '(กิจการนักเรียน = Student Life, วิชาการ = THK-Academic, บริหารทั่วไป = THK-Repair, บริหารงานบุคคล = TK HR)'),
  keywords = (select array(select distinct unnest(keywords || array['TK HR','ฝ่ายบุคคล','บริหารงานบุคคล']))) where id = 360;
