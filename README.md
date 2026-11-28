# 🛵 CRAZY RIDER 3D • ULTIMATE DELIVERY

โปรเจกต์เกมแข่งส่งพัสดุ 3D (HTML5 / CSS3 / JavaScript / Three.js) มาพร้อมหน้าเมนูสไตล์เกมคอนโซล/PC (Left-Aligned Sidebar + Live 3D Showroom), ระบบแต่งรถ, ตั้งค่ากราฟิก (Options) และด่านอุปสรรค 3 รูปแบบ

## 📁 โครงสร้างโปรเจกต์สำหรับ VS Code
```text
crazy_rider_delivery_3d_v2/
├── index.html        # หน้าหลัก, แถบเมนูด้านซ้าย (Singleplayer, Multiplayer, แต่งรถ, Options) และ HUD
├── css/
│   └── style.css     # ดีไซน์ UI โปร่งแสงสไตล์เกม PC/Console, เป้าล็อคเป้า และ Split-Screen
├── js/
│   ├── state.js      # ระบบเซฟเงิน/ของแต่ง/การตั้งค่ากราฟิก (LocalStorage)
│   ├── audio.js      # ระบบเสียงสังเคราะห์ Web Audio API
│   ├── models.js     # โมเดล 3D สกู๊ตเตอร์ ไรเดอร์ ของแต่งรถ กองพัสดุ และบ้านเป้าหมาย
│   ├── stages.js     # ด่าน 3 รูปแบบ (ทางแยกสะพานไม้, แท่นเลื่อนลอยฟ้า, Boost Pad, ทางลัดชั้นสูง)
│   └── main.js       # Live 3D Showroom, การตั้งค่ากราฟิก, ฟิสิกส์ Double Jump และ Auto-Lock-On
└── README.md
```

## 🚀 วิธีเปิดเล่นใน VS Code
1. แตกไฟล์ `crazy_rider_delivery_3d_v2.zip` และเปิดโฟลเดอร์ใน **VS Code**
2. คลิกขวาที่ไฟล์ `index.html` แล้วเลือก **Open with Live Server**
