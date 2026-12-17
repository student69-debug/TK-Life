/* Menu catalogue for the teacher search (owner, 13 Dec 2026: "ค้นหาเมนูย่อยๆ ของแต่ละฝ่ายได้ … พิมพ์ ก จะขึ้นเมนูที่มี ก ของแต่ละฝ่ายพร้อมชื่อฝ่าย").
   One line per menu: [department id, label, route inside that site (after #/), extra words to find it by, optional lucide icon].
   Since 17 Dec 2026 a department's own <url>hub-menu.json replaces its lines here (teacher page icons + search).
   The department's own site decides who may open each page (a teacher without the right sees that site's lock).
   shortcut: written by hand from each site's menus on 13 Dec 2026; when a department adds / renames a menu, add / fix the line here. */
window.HUB_MENUS = [
  // กิจการนักเรียน · Student Life
  ['life', 'หน้าแรก Student Life', '', 'ภาพรวม ห้องที่ปรึกษา'],
  ['life', 'ค้นหานักเรียน', 'search', 'รายชื่อ นักเรียน ห้อง'],
  ['life', 'ทะเบียนนักเรียน', 'registry', 'นำเข้า เลื่อนชั้น'],
  ['life', 'ทะเบียนครู', 'teachers', 'อนุมัติครู สิทธิ์'],
  ['life', 'พฤติกรรม / ตัดคะแนน', 'apps/behavior', 'คะแนนความประพฤติ'],
  ['life', 'สอบสวนข้อเท็จจริง (ปค.03)', 'apps/behavior', 'ปค03 สอบสวน'],
  ['life', 'แบบบันทึกพฤติกรรม (ปค.04)', 'apps/behavior', 'ปค04 รายงานตัว บำเพ็ญประโยชน์ ทัณฑ์บน'],
  ['life', 'ดูแลช่วยเหลือนักเรียน', 'apps/care', 'คัดกรอง ส่งต่อ ความต้องการพิเศษ'],
  ['life', 'เยี่ยมบ้าน · แผนที่บ้านนักเรียน', 'apps/care?tab=visit', 'บ้าน พิกัด แผนเยี่ยม'],
  ['life', 'รายงานเยี่ยมบ้าน', 'apps/care?tab=vreport', 'บ้าน'],
  ['life', 'คลังรูปภาพเยี่ยมบ้าน', 'apps/care?tab=vgallery', 'รูป บ้าน'],
  ['life', 'ให้คำปรึกษา', 'apps/counsel', 'เคส นัดหมาย แนะแนว'],
  ['life', 'บุหรี่ / สารเสพติด', 'apps/drugs', 'ยาเสพติด'],
  ['life', 'ห้องพยาบาล', 'apps/nurse', 'ป่วย พักห้องพยาบาล'],
  ['life', 'ประกันอุบัติเหตุ', 'apps/nurse?tab=insurance', 'ห้องพยาบาล'],
  ['life', 'รับทราบห้องพยาบาล (กลับบ้าน / ส่ง รพ.)', 'apps/nurse?tab=ack', 'ห้องพยาบาล ครูที่ปรึกษา'],
  ['life', 'ขออนุญาตออกนอกโรงเรียน', 'apps/leave?tab=list', 'ใบอนุญาต ปค.22 อนุมัติ'],
  ['life', 'ขออนุญาตออก · เสร็จสิ้นแล้ว', 'apps/leave?tab=done', 'ปค.22'],
  ['life', 'ตรวจระเบียบวินัย', 'apps/discipline', 'แต่งกาย ทรงผม'],
  ['life', 'ของหายได้คืน', 'apps/lost', 'เก็บของได้'],
  ['life', 'คำร้องขอภาพวงจรปิด', 'apps/cctv', 'กล้อง สแกนหน้า'],
  ['life', 'กิจกรรมหน้าเสาธง', 'apps/flag', 'เช็คชื่อครู เข้าแถว'],
  ['life', 'สำรวจ', 'apps/poll', 'แบบสำรวจ'],
  ['life', 'รายงานสารสนเทศ', 'reports', 'รายงาน สรุป'],
  ['life', 'ตั้งค่า Student Life', 'settings', 'ผู้ดูแล'],
  // วิชาการ · THK-Academic
  ['academic', 'หน้าแรก THK-Academic', '', 'ภาพรวม'],
  ['academic', 'นิเทศบรรยากาศห้องเรียน', 'sv/new', 'นิเทศ ห้องเรียน'],
  ['academic', 'ผลการนิเทศ', 'sv/results', 'นิเทศ'],
  ['academic', 'แผนการสอน', 'lp', 'ส่งแผน'],
  ['academic', 'TK Online Classroom', 'ol', 'กลุ่ม LINE ห้องเรียน ออนไลน์'],
  ['academic', 'ตารางสอน', 'tt', 'คาบ'],
  ['academic', 'จัดสอนแทน', 'sub', 'ครูลา ไปราชการ'],
  ['academic', 'สอนแทนของฉัน', 'sub/mine', 'สอนแทน'],
  ['academic', 'ตั้งค่านิเทศ', 'sv/settings', 'ผู้ดูแล'],
  ['academic', 'ผู้ดูแลเว็บ THK-Academic', 'admins', 'สิทธิ์'],
  // บริหารทั่วไป · TK ONE SERVICES (was THK-Repair, renamed 16 Dec 2026)
  ['general', 'หน้าแรก TK ONE SERVICES', '', 'ภาพรวม แจ้งซ่อม THK-Repair'],
  ['general', 'แจ้งซ่อม', 'new', 'ซ่อม ไฟฟ้า แอร์ ประปา', 'wrench'],
  ['general', 'คำร้องแจ้งซ่อมของฉัน', 'mine', 'ซ่อม', 'clipboard-list'],
  ['general', 'รออนุมัติแจ้งซ่อม', 'approve', 'ซ่อม อนุมัติ', 'clipboard-check'],
  ['general', 'งานของช่าง', 'work', 'ซ่อม ช่าง', 'hammer'],
  ['general', 'ทุกรายการแจ้งซ่อม', 'all', 'ซ่อม', 'list'],
  ['general', 'ผู้ใช้และสิทธิ์ TK ONE SERVICES', 'roles', 'สิทธิ์ ผู้ดูแล', 'shield-check'],
  // บริหารงานบุคคล · TK HR (14 Dec 2026)
  ['hr', 'หน้าแรก TK HR', '', 'ฝ่ายบุคคล งานบุคคล HR'],
  ['hr', 'ข้อมูลของฉัน', 'me', 'ประวัติ ข้อมูลส่วนตัว บุคคล HR', 'id-card'],
  ['hr', 'ทะเบียนบุคลากร / รายชื่อบุคลากร', 'people', 'ครู บุคลากร รายชื่อ HR', 'users'],
  ['hr', 'ตั้งสิทธิ์ TK HR', 'admin', 'สิทธิ์ ผู้ดูแล HR', 'shield-check'],
];
