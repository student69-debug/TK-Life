/* การเชื่อมต่อ Supabase — publishable key เปิดเผยได้ (สิทธิ์จริงคุมด้วย Row Level Security ในฐานข้อมูล) */
window.SA_CONFIG = {
  supabaseUrl: 'https://rkgieumuwmsfjczradir.supabase.co',
  supabaseKey: 'sb_publishable_5xC4tdFAKvUh8vCcfc_9RQ_pL0D2VXH',
};
/* หน้าเมนูใหม่ของ TK Life (Release Candidate 27 ธ.ค. 2569): ปิดทั้งหมดเป็นค่าเริ่มต้น เปิดเฉพาะเมื่อเจ้าของอนุมัติ
   ต้องเป็นค่า true เท่านั้น และ api / origin / base ต้องตรงกับเว็บจริง ไม่ตรงหรือขาด = ปิด ทุกตัวต้องเปิด home ด้วย
   เปิดที่นี่แล้วฐานข้อมูลยังตัดสินอีกชั้นว่าใครเข้าได้ (hub_rollout) · ขั้นตอน: TK_LIFE_GO_LIVE_CHECKLIST.md */
window.TK_RELEASE = {
  api: 'rkgieumuwmsfjczradir.supabase.co', origin: 'https://student69-debug.github.io', base: '/TK-Life/',
  home: false, admin: false, confirmation: false, writes: false, sync: false,
};
