# Teacher page: one section per department with its menu icons (approved 17 Dec 2026)

Owner: "อยากได้แบบรูปที่ 1 … แยกว่ากิจการ หรือวิชาการ หรือบุคคล แทนรูปที่ 2 โดยแต่ละฝ่ายจะให้ครูเห็นการ์ดอะไรบ้างนั้นขึ้นอยู่กับฝ่ายนั้น หรือจะไปที่แอปเข้าเลยก็ได้" → chose "ไฟล์ hub-menu.json".

## Intent
The teacher page replaces the 4 big department tiles with 4 sections. Each section = department logo, name, site, unread count,
"เข้าแอป ›" (department home) and a grid of round icons (like Student Life's student shortcuts). Each department decides its own icons.

## Approaches
- **ก (chosen): `hub-menu.json` in each department's site**, read live by TK Life. No database, department edits a file.
  Limit: icons are the same for every teacher (rights still enforced by the department's site).
- ข: a database function per department returning icons per user's rights. Hides icons, but every department needs DB + security work.
- ค: TK Life picks icons from its own list. Fast, but not the department's choice.

## Contract (`<department url>/hub-menu.json`)
```json
[{ "label": "ขออนุญาตออก", "icon": "door-open", "route": "apps/leave", "words": "ออกนอกโรงเรียน" }]
```
label 1–40 chars, icon = lucide name `^[a-z0-9-]+$`, route = path after `#/` `^[\w\-/?=&.%]*$` (empty = skipped), words optional.
At most 24 items read. Invalid items are dropped; an invalid / missing file = TK Life's own list (js/menus.js) for that department.

## Rules
- First 8 icons shown, "ดูทั้งหมด (n)" shows the rest.
- Page draws at once from the cached / fallback list; files are fetched once per page life (5 s cap) and the sections redraw.
- Menu search uses the same lists. The round เมนู button shows the same sections.
- Everything escaped; links only `<dept url>#/<route>`.
- Student Life and THK-Academic get their own hub-menu.json (owner: "ทำให้ทั้งหมดเลย"); TK ONE SERVICES and TK HR get a prompt to paste.
