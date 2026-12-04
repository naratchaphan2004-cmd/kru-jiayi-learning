Kru Jiayi Learning — Free Firebase Spark Edition

ใช้ Google Sites เป็นหน้าเว็บหลักได้ โดยนำ URL ของ index.html จาก GitHub Pages ไป Embed ใน Google Sites

ไฟล์สำคัญ:
- index.html: หน้ารวมนักเรียน
- admin.html / admin.js: หลังบ้านครู (Google Login, ส่งลิงก์เกมเข้าคิว, อนุมัติ/ไม่อนุมัติ)
- firebase-config.js: ใส่ Firebase Web config และ UID ผู้ดูแล
- firestore.rules: กฎฐานข้อมูล (ต้องใส่ UID ผู้ดูแลก่อน Publish)
- games/: เกม HTML ที่รวมไว้
- worksheets/: ใบงาน
- SETUP_FIREBASE_TH.txt: คู่มือติดตั้งทีละขั้น

ไม่ใช้ Firebase Storage และไม่มีการอัปโหลดไฟล์เกมจากหน้า Admin โดยตรง: โฮสต์ HTML บน GitHub Pages ก่อน แล้วจึงนำ URL มาเพิ่มใน Admin.
