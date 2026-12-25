# TK Life — การเรียกข้อมูลทั้งหมด (18 ธ.ค. 2569)

เอกสารนี้แบ่งการเรียกข้อมูลเป็น 2 กลุ่ม:
- **DB** = คำขอที่ถึงฐานข้อมูล Supabase (PostgREST / RPC / edge function)
- **Pages** = ไฟล์จาก GitHub Pages ไม่แตะฐานข้อมูล

## ของ TK Life เอง

| คำขอ | ชนิด | เมื่อไร | แคช / กันซ้ำ | ที่ |
|---|---|---|---|---|
| `rpc login_stats` | DB (anon) | เปิดหน้าเข้าสู่ระบบ | sessionStorage 20 นาที + ใช้ promise ร่วมกัน | app.js `signInScreen` |
| `functions/v1/parent-activate` | edge | นักเรียนกดเข้าสู่ระบบ | retry ≤ 3 ครั้งเฉพาะ 5xx / เน็ตหลุด, timeout 15 วิ; 401 / 403 / 429 ไม่ retry | app.js `studentSignIn` |
| `auth.verifyOtp` / `signInWithPassword` / `signInWithOAuth` | auth | เข้าสู่ระบบ | ทำได้ทีละอย่าง (`hold`) | app.js |
| `auth.getSession` | ในเครื่อง | ตอน boot | – | app.js `boot` |
| `profiles` (`id,name,email,role,app_access`, 1 แถว) | DB | 1 ครั้งต่อการโหลดหน้า | ไม่เรียกซ้ำระหว่างเปิดหน้า | app.js `boot` |
| `rpc hub_my_counts` | DB | หน้าครู: ตอนเปิด, ทุก 3–4 นาที (สุ่ม), กลับมาที่แท็บเมื่อถึงเวลา, ปุ่มหน้าแรก (เมื่อเก่ากว่า 30 วิ) | ใช้ promise ร่วมกัน, ไม่เรียกตอนแท็บซ่อน / dialog เปิด, error → backoff 1, 2, 4 … ≤ 30 นาที | app.js `fetchCounts` / `refresh` |
| `app_settings` select `apps` (1 แถว) | DB | หน้าครู: ครั้งเดียวต่อการโหลดหน้า พร้อมกับ hub_my_counts (ลองใหม่เฉพาะเมื่อครั้งก่อนล้มเหลว) | promise ร่วมกัน, หมดเวลา 8 วิ, ล้มเหลว = แสดงไอคอนทั้งหมด (สิทธิ์ยังตรวจที่เว็บของฝ่าย) | app.js `loadSchoolApps` — ซ่อนไอคอนแอปที่ปิดทั้งโรงเรียน (18 ธ.ค. 2569) |
| `<ฝ่าย>/hub-menu.json` × 4 | Pages | หน้าครู | localStorage 6 ชม. (เก็บเฉพาะเมื่อได้ครบ 4 ไฟล์) | app.js `loadMenus` |
| `rpc push_public_key` | DB | กดเปิดแจ้งเตือน | – | push.js `enable` |
| `rpc push_subscribe` (เขียน) | DB | เครื่องที่เปิดแจ้งเตือนไว้ | 1 ครั้งต่อบัญชี + เครื่อง ต่อ 12 ชม. (localStorage `tklife-push-ok`) | push.js `state` |
| `rpc push_test` | DB | หลังเปิดแจ้งเตือนสำเร็จ | 1 ครั้ง | push.js |
| `rpc push_unsubscribe` | DB | ออกจากระบบ | 1 ครั้ง | push.js `off` |
| `index.html` (ตรวจเวอร์ชัน) | Pages | เปิดหน้า, ทุก 5 นาทีขณะแสดง, กลับมาที่แท็บ (> 5 นาที) | ≥ 60 วิ ระหว่างการตรวจ | version.js |

## โหลดมาจากเว็บอื่น (เฉพาะหน้านักเรียน)

| คำขอ | ชนิด | ของใคร | หมายเหตุ |
|---|---|---|---|
| `../Student-Affairs---Thk/` index + ~22 ไฟล์ js / css | Pages | Student Life | 1 ครั้งต่อการโหลดหน้า ดาวน์โหลดพร้อมกัน ไฟล์ที่มี `?v=` ถูกแคชโดย sw.js |
| `rpc parent_bundle` + `presence_ping` | DB | Student Life (parent.js) | ตอนเปิด และ**ทุก 100–160 วินาที**ขณะเปิดหน้า เป็นภาระหลักของหน้านักเรียน (ดู PERFORMANCE_REPORT นอกขอบเขต ข้อ E1) |
| `../THK-Academic/` index + `student-module.js` / `.css` | Pages | TK-Academic | 1 ครั้งต่อการโหลดหน้า |
| `acad_news`, `ol_my_class`, `mx_student_view` และอื่น ๆ | DB | TK-Academic (โมดูล) | ตอนเปิดหน้า และแชร์กันภายในโมดูล 5 วิ |
| `rpc fs_me` | DB | TK ONE SERVICES (5ส.) | 1 ครั้งต่อการโหลดหน้านักเรียน (≈ 13 ms) ใช้ตัดสินว่าจะแสดงปุ่ม ตรวจ 5ส. ไหม · app.js `mountFives` |
| `../TK-ONE_SERVICE/#/5s/check` ใน iframe | Pages + DB | TK ONE SERVICES | เฉพาะเมื่อนักเรียนทีมงานกดปุ่ม |

## กติกาเมื่อเพิ่มคำขอใหม่

1. เพิ่มแถวในตารางนี้
2. ตอบคำถามบังคับใน `docs/PERFORMANCE_RULES.md` ข้อ 12 ให้ครบ
