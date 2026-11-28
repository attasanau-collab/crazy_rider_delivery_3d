// ข้อมูลรถทั้ง 10 คัน และไอเทมแต่งตัวละคร
const BIKES_DATA = [
    {
        id: 0,
        name: "สกู๊ตเตอร์ส่งแกง",
        badge: "เริ่มต้น",
        price: 0,
        speedMult: 1.0,
        color: 0xef4444,
        accentColor: 0xffffff,
        type: "scooter",
        wingColor: 0x38bdf8,
        desc: "รถคู่ใจไรเดอร์มือใหม่ คล่องตัว ซอกแซกง่าย"
    },
    {
        id: 1,
        name: "วินซิ่งสายฟ้า",
        badge: "ยอดนิยม",
        price: 150,
        speedMult: 1.08,
        color: 0xf97316,
        accentColor: 0x1e293b,
        type: "moped",
        wingColor: 0xfbbf24,
        desc: "แต่งท่อซิ่งพร้อมลุยทุกซอย ส่งไวทันใจ"
    },
    {
        id: 2,
        name: "เวสป้าวินเทจ",
        badge: "คลาสสิก",
        price: 300,
        speedMult: 1.12,
        color: 0x14b8a6,
        accentColor: 0xfef3c7,
        type: "vespa",
        wingColor: 0x2dd4bf,
        desc: "หล่อเท่มีสไตล์ ขี่นุ่มนวล บินร่อนนิ่งสุดๆ"
    },
    {
        id: 3,
        name: "วิบากลุยโคลน",
        badge: "สายลุย",
        price: 500,
        speedMult: 1.18,
        color: 0x84cc16,
        accentColor: 0x111827,
        type: "dirt",
        wingColor: 0xa3e635,
        desc: "โช้คสูง กระโดดเด่น ปีกเครื่องร่อนขนาดใหญ่"
    },
    {
        id: 4,
        name: "ชอปเปอร์คัสตอม",
        badge: "สายเก๋า",
        price: 750,
        speedMult: 1.22,
        color: 0x6366f1,
        accentColor: 0xe2e8f0,
        type: "chopper",
        wingColor: 0x818cf8,
        desc: "แฮนด์สูง เสียงคำรามดุดัน เท่ทุกสายตา"
    },
    {
        id: 5,
        name: "สปอร์ตไบค์ R-300",
        badge: "ความเร็วสูง",
        price: 1000,
        speedMult: 1.28,
        color: 0x2563eb,
        accentColor: 0x38bdf8,
        type: "sport",
        wingColor: 0x60a5fa,
        desc: "ทรงลู่ลม แอโรไดนามิกเยี่ยม ร่อนกลางอากาศได้ไกล"
    },
    {
        id: 6,
        name: "ไซเบอร์นีออน X",
        badge: "อนาคต",
        price: 1400,
        speedMult: 1.34,
        color: 0xd946ef,
        accentColor: 0x22d3ee,
        type: "cyber",
        wingColor: 0xf472b6,
        desc: "เทคโนโลยีปีกพลังงานแสงนีออน ล้ำยุคเกินใคร"
    },
    {
        id: 7,
        name: "ซูเปอร์ไบค์กระทิงดุ",
        badge: "ระดับโปร",
        price: 1800,
        speedMult: 1.40,
        color: 0xeab308,
        accentColor: 0x09090b,
        type: "superbike",
        wingColor: 0xfde047,
        desc: "เครื่องยนต์พลังเทอร์โบ ส่งอาหารระดับ VIP"
    },
    {
        id: 8,
        name: "โฮเวอร์ไบค์ไร้ล้อ",
        badge: "ไซไฟ",
        price: 2300,
        speedMult: 1.46,
        color: 0x06b6d4,
        accentColor: 0xffffff,
        type: "hover",
        wingColor: 0x67e8f9,
        desc: "ลอยเหนือพื้นด้วยแม่เหล็กไฟฟ้า กางปีกเจ็ทสุดเท่"
    },
    {
        id: 9,
        name: "มังกรทองคำเจ็ท",
        badge: "ตำนาน",
        price: 3000,
        speedMult: 1.55,
        color: 0xfbbf24,
        accentColor: 0xdc2626,
        type: "dragon",
        wingColor: 0xfef08a,
        desc: "สุดยอดยานพาหนะในตำนาน ปีกทองคำเปล่งประกาย!"
    }
];

const CHAR_OPTIONS = {
    helmets: [
        { id: "classic", name: "หมวกกันน็อคขาว", color: 0xffffff, visor: 0x1e293b },
        { id: "racing", name: "หมวกซิ่งแดง", color: 0xef4444, visor: 0xfbbf24 },
        { id: "panda", name: "หมวกหูแพนด้า", color: 0xf8fafc, visor: 0x0f172a, ears: true },
        { id: "cyber", name: "หมวกไซเบอร์", color: 0x3b82f6, visor: 0x22d3ee },
        { id: "gold", name: "หมวกแชมเปี้ยน", color: 0xfbbf24, visor: 0x111827 }
    ],
    jackets: [
        { id: "green", name: "เสื้อไรเดอร์เขียว", color: 0x22c55e },
        { id: "orange", name: "เสื้อวินส้ม", color: 0xf97316 },
        { id: "blue", name: "แจ็คเก็ตยีนส์", color: 0x2563eb },
        { id: "black", name: "ชุดหนังดำเท่", color: 0x1e293b },
        { id: "pink", name: "เสื้อชมพูพาสเทล", color: 0xec4899 }
    ],
    bags: [
        { id: "box_green", name: "กล่องส่งอาหารเขียว", color: 0x16a34a },
        { id: "box_orange", name: "กล่องส่งอาหารส้ม", color: 0xea580c },
        { id: "box_pink", name: "กล่องชมพูหวาน", color: 0xdb2777 },
        { id: "box_gold", name: "กล่องพัสดุ VIP", color: 0xeab308 }
    ],
    skins: [
        { id: "light", name: "ผิวขาว", color: 0xffdbac },
        { id: "tan", name: "ผิวสองสี", color: 0xd2996c },
        { id: "dark", name: "ผิวเข้ม", color: 0x8d5524 }
    ]
};

// สร้าง SVG รูปภาพรถจำลองแต่ละคันสำหรับแสดงในการ์ดร้านค้า
function generateBikePreviewSVG(bike) {
    const hexColor = "#" + bike.color.toString(16).padStart(6, "0");
    const accentHex = "#" + bike.accentColor.toString(16).padStart(6, "0");
    const wingHex = "#" + bike.wingColor.toString(16).padStart(6, "0");

    let wheelHTML = `
        <circle cx="42" cy="48" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="3"/>
        <circle cx="108" cy="48" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="3"/>
    `;
    if (bike.type === "hover" || bike.type === "dragon") {
        wheelHTML = `
            <ellipse cx="42" cy="50" rx="12" ry="4" fill="#38bdf8"/>
            <ellipse cx="108" cy="50" rx="12" ry="4" fill="#38bdf8"/>
        `;
    }

    return `
        <svg viewBox="0 0 150 64" width="130" height="58">
            <!-- Glider Wing Icon in background -->
            <path d="M55 24 L25 10 L75 18 Z" fill="${wingHex}" opacity="0.75"/>
            ${wheelHTML}
            <!-- Body -->
            <path d="M38 44 L55 26 L95 26 L112 42 L95 46 L48 46 Z" fill="${hexColor}" stroke="#fff" stroke-width="1.5"/>
            <!-- Accent Stripe -->
            <rect x="58" y="31" width="32" height="6" rx="3" fill="${accentHex}"/>
            <!-- Handlebar & Headlight -->
            <line x1="92" y1="26" x2="100" y2="14" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
            <circle cx="105" cy="24" r="4" fill="#fef08a"/>
        </svg>
    `;
}
