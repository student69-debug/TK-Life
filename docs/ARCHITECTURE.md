# TK Life — โครงสร้างระบบ

TK Life เป็นเว็บกลางของโรงเรียน ทำด้วย HTML / CSS / JS ล้วน ไม่มีขั้นตอน build และขึ้นเว็บผ่าน GitHub Pages (`/TK-Life/`)
เว็บนี้อยู่ origin เดียวกับเว็บของทุกฝ่ายบน `student69-debug.github.io` จึงใช้การเข้าสู่ระบบร่วมกันได้ (single sign-on ผ่าน auth storage `sa-remember`)
ฐานข้อมูลคือ Supabase `rkgieumuwmsfjczradir` ซึ่งใช้ร่วมกับทุกเว็บ

## ลำดับโหลดใน `index.html`

ทุกไฟล์มี `?v=` เดียวกัน

1. lucide (CDN) และ supabase-js 2.45.4 (CDN)
2. `js/version.js`: ตรวจเวอร์ชันใหม่ โหลด index.html จาก GitHub ไม่แตะฐานข้อมูล
3. `js/config.js`: URL + publishable key เท่านั้น
4. `js/ui.js`: `UI.esc`, `UI.dialog`, `UI.toast` …
5. `js/push.js`: `window.Push`
6. `js/menus.js`: `window.HUB_MENUS` = รายการเมนูสำรอง
7. `js/app.js`: ทุกอย่างที่เหลือ
8. `sw.js`: service worker แคชไฟล์ที่มี `?v=` แจ้งเตือน และตัวเลขบนไอคอน ไม่แคชหน้าเว็บหรือข้อมูล

## `js/app.js`

### ทางเข้า

`boot()`: อ่าน session (ในเครื่อง) → อ่าน `profiles` 1 ครั้ง → เลือกหน้าตาม role
- ครู / บุคลากร → `staffPage`
- นักเรียน / ผู้ปกครอง (role parent) → `studentPage`

### หน้าเข้าสู่ระบบ (`signInScreen`)

- ใช้ `login_stats` (แคช 20 นาที)
- ครูเข้าด้วยรหัสผ่านหรือ Google
- นักเรียนเข้าผ่าน edge function `parent-activate` แล้ว `verifyOtp`

### หน้าครู (`staffPage`)

- จำนวนแจ้งเตือนจาก `fetchCounts` = `hub_my_counts`
- เมนูของแต่ละฝ่ายจาก `loadMenus` = `<ฝ่าย>/hub-menu.json` (แคช 6 ชม.)
- `refresh()` รีเฟรชเฉพาะตัวเลขแจ้งเตือน

### หน้านักเรียน (`studentPage`)

โหลดโมดูลของฝ่ายอื่นมาวาดในหน้า โดยไม่แก้โค้ดของเขา:
- `loadSL()`: อ่าน index.html ของ Student Life แล้วโหลด js / css ของเขา → `Parent.render(gate)`
- `loadAC()`: โมดูลนักเรียนของ TK-Academic → `AcadStudent.render(el, { sb, shortcuts: false })` + `AcadStudent.shortcuts(sb)`

### ส่วนอื่นใน `app.js`

| ส่วน | ทำอะไร |
|---|---|
| ค้นหาเมนูทุกฝ่าย | `findMenu` / `findIn` |
| แถบล่าง | `tabBar` / `tbOpen` |
| มีอะไรใหม่ | `CHANGES` / `whatsNew` |
| ออกจากระบบ | `signOut` → `Push.off` (ล้างแคช `tklife-push-ok`) → ออกทั้ง global และ local → ลบ token → reload |
| แตะแจ้งเตือน | `Hub.go` |

### กันคำตอบเก่าเขียนทับคำตอบใหม่

ใช้ตัวนับรุ่น `bootGen` และ `pageGen` ส่วนงานเข้าสู่ระบบใช้ `hold` / `signing` ให้ทำได้ทีละอย่าง

### สิ่งที่สร้างครั้งเดียวต่อหน้า

listener ระดับ document 6 ตัว, `setInterval(refresh, 60 s)` 1 ตัว และ `onAuthStateChange` 1 ตัว
timer ของสไลด์หน้าเข้าสู่ระบบจะถูกเคลียร์ทุกครั้งที่วาดใหม่และเมื่อเข้าสู่ระบบแล้ว

## สัญญากับเว็บอื่น (เปลี่ยนชื่อแล้วต้องแจ้งกัน)

**Student Life**
- `window.Parent.render(gate)`, `#gate`
- `.pv-top .brand-row`, `.pv-child > .pv-hero`, `.pv-chips`, `.pv-quick`, `#pv-out`

**TK-Academic**
- ไฟล์ `js/student-module.js` และ `css/student-module.css`
- `AcadStudent.render` / `AcadStudent.shortcuts`
- id ของทางลัดรูปแบบ `line-<g>-<r>`

**ทุกฝ่าย**
- ไฟล์ `hub-menu.json` และ `img/logo.*`
- sessionStorage `tklife-from` (ปุ่มหน้าแรกของฝ่ายพากลับมาที่นี่)

**ฐานข้อมูล** (เป็นของระบบอื่น ห้ามแก้เอง)
- `login_stats`, `hub_my_counts`, `profiles`, `ol_my_class`, `push_subscribe`, `push_unsubscribe`, `push_public_key`, `push_test`

## เพิ่มฟีเจอร์ใหม่ตรงไหน

- **ฟีเจอร์ของฝ่าย:** ให้ฝ่ายนั้นเพิ่มในโมดูล / `hub-menu.json` ของตัวเอง TK Life จะแสดงเองโดยไม่ต้องแก้
- **ฟีเจอร์ของ TK Life เอง:** ทำเป็นฟังก์ชันหรือไฟล์แยก โหลดเมื่อเปิดใช้ ใช้ `Hub.rpc` และรูปแบบแคชตาม `docs/PERFORMANCE_RULES.md`
