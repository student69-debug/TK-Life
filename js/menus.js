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

// names TK Life shows instead of the department's own (owner, 29 Dec 2026). By department + address, so a new file from the department changes neither;
// words = the old name, still found by search. Address and rights stay the department's. In the central menus the name is set on the management page.
window.HUB_NAMES = { 'academic/ol': { label: 'กลุ่ม LINE ห้องเรียน', icon: 'line', words: 'TK Online Classroom' } };
// the LINE bubble, in its own green (not in the lucide set)
window.HUB_LINE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#06C755" stroke="none" d="M12 2.2C6.2 2.2 1.5 6 1.5 10.7c0 4.2 3.7 7.7 8.7 8.4 1.3.3.9 1 .6 3-.1.6.4.8 1 .4 3.5-1.9 6.700-4.300 8.700-6.500 1.300-1.500 2-3.200 2-5.300C22.500 6 17.800 2.200 12 2.200z"/><path fill="none" stroke="#fff" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" d="M5.600 8.700v4h2M9.500 8.700v4M11.400 12.700v-4l2.700 4v-4M18.300 8.700h-2.200v4h2.200M16.100 10.700h2"/></svg>';

// which service of the student page a menu is for a student / parent account. By department + address. A menu of กิจการนักเรียน that is not here has
// nothing for students (its page is for the staff side only): it is never shown to them, and the management page says so. undefined = the department's own page
window.HUB_PARTS = { 'life/apps/leave': 'leave', 'life/apps/behavior': 'score', 'life/apps/behavior?tab=inquiry': 'inq', 'life/apps/behavior?tab=pk04': 'pk04', 'life/apps/care': 'care', 'life/apps/care?tab=visit': 'pin',
  'life/apps/nurse': 'nurse', 'life/apps/lost': 'lost', 'life/apps/cert': 'cert', 'life/apps/poll': 'poll', 'life/parent': 'page', 'academic/ol': 'line', 'academic/news': 'acad', 'academic/mx': 'mx' };
window.HUB_PART = (dept, route) => { if (/^https:/.test(route || '')) return undefined;   // a full address the owner set: opened as it is
  const r = route || '', o = /^parent\?open=(leave|score|care|cert|lost|line)$/.exec(r), at = (k) => (Object.hasOwn(window.HUB_PARTS, k) ? window.HUB_PARTS[k] : null);
  if (o) return (o[1] === 'line') === (dept === 'academic') ? o[1] : null;
  return at(dept + '/' + r) || (dept === 'life' ? at('life/' + r.split('?')[0]) : undefined); };
