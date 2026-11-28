// ==========================================
// state.js - รถ 10 คัน (รวมรถบินร่อนได้) + ระบบแต่งตัวละคร + เซฟข้อมูล
// ==========================================

const STORAGE_KEY = 'crazy_rider_3d_save_v8_pro';

const VEHICLE_CATALOG = [
  {
    id: 'scooter',
    icon: '🛵',
    cardBg: 'linear-gradient(135deg, #ef4444, #991b1b)',
    name: 'CLASSIC SCOOTER',
    thName: 'สกู๊ตเตอร์ส่งพัสดุ',
    price: 0,
    speedBonus: 0,
    accelBonus: 0,
    turnBonus: 0,
    cargoBonus: 0,
    canFly: false,
    skillNameTh: 'เร่งด่วนทะลวงฟัน',
    skillNameEn: 'DELIVERY RUSH',
    skillDescTh: 'เร่งสปีดเทอร์โบ + เกราะกันกระแทก 2.5 วิ',
    skillDescEn: 'Turbo speed + impact shield for 2.5s',
    skillCooldown: 7.0,
    descTh: 'คล่องตัว ขับง่าย เหมาะกับมือใหม่',
    descEn: 'Agile & easy to handle, great for beginners'
  },
  {
    id: 'dirtbike',
    icon: '🏍️',
    cardBg: 'linear-gradient(135deg, #f97316, #9a3412)',
    name: 'TRAIL DIRTBIKE',
    thName: 'มอเตอร์ไซค์วิบาก',
    price: 250,
    speedBonus: 10,
    accelBonus: 5,
    turnBonus: 0.45,
    cargoBonus: 0,
    canFly: false,
    skillNameTh: 'กระโดดแม่เหล็กดูดกล่อง',
    skillNameEn: 'SKY MAGNET JUMP',
    skillDescTh: 'ดีดตัวเหินฟ้าสูง + ดูดกล่องพัสดุรอบตัว!',
    skillDescEn: 'High sky jump + magnetic parcel pull!',
    skillCooldown: 6.5,
    descTh: 'ช่วงล่างยกสูง เลี้ยวคม ขึ้นเนินลอยตัวดี',
    descEn: 'High suspension, sharp turns, great air control'
  },
  {
    id: 'quad_atv',
    icon: '🚜',
    cardBg: 'linear-gradient(135deg, #84cc16, #3f6212)',
    name: 'DESERT QUAD ATV',
    thName: 'รถเอทีวี 4 ล้อลุยแหลก',
    price: 450,
    speedBonus: 14,
    accelBonus: 7,
    turnBonus: 0.5,
    cargoBonus: 2,
    canFly: false,
    skillNameTh: 'พุ่งชนสายฟ้าฟาด',
    skillNameEn: 'NITRO RAMMING',
    skillDescTh: 'พุ่งทะยานความเร็วสูงพร้อมเกราะกันชน 3 วิ',
    skillDescEn: 'High-speed ramming surge + shield 3s',
    skillCooldown: 7.0,
    descTh: '4 ล้อยึดเกาะถนนเยี่ยม ไม่ลื่นไถลง่าย',
    descEn: '4-wheel grip with high stability on curves'
  },
  {
    id: 'superbike',
    icon: '⚡',
    cardBg: 'linear-gradient(135deg, #3b82f6, #1e3a8a)',
    name: 'THUNDER SUPERBIKE',
    thName: 'สปอร์ตบิ๊กไบค์สายฟ้า',
    price: 680,
    speedBonus: 26,
    accelBonus: 8,
    turnBonus: 0.25,
    cargoBonus: 0,
    canFly: false,
    skillNameTh: 'วาร์ปทะลุมิติ',
    skillNameEn: 'PHASE WARP DASH',
    skillDescTh: 'วาร์ปความเร็วแสง ทะลุผ่านอุปสรรคไม่โดนชน!',
    skillDescEn: 'Light-speed warp dash through obstacles!',
    skillCooldown: 7.5,
    descTh: 'ท็อปสปีดพุ่งทะลุไมล์ แซงทุกทางตรง',
    descEn: 'Blistering top speed, dominates straightaways'
  },
  {
    id: 'aero_glider',
    icon: '🪂',
    cardBg: 'linear-gradient(135deg, #06b6d4, #155e75)',
    name: 'AERO WING BIKE',
    thName: 'มอเตอร์ไซค์ติดปีกร่อน',
    price: 920,
    speedBonus: 22,
    accelBonus: 9,
    turnBonus: 0.55,
    cargoBonus: 1,
    canFly: true,
    skillNameTh: 'ปีกร่อนเวหา (บินได้ 3 วิ)',
    skillNameEn: 'SKY GLIDER WINGS',
    skillDescTh: 'กดกระโดดค้างครั้งที่ 2 เพื่อกางปีกร่อนบินได้ 3 วิ!',
    skillDescEn: 'Hold 2nd jump to deploy wings & glide for 3s!',
    skillCooldown: 6.5,
    descTh: 'รถบินรุ่นเริ่มต้น กางปีกข้ามเหวและกับดักสบาย',
    descEn: 'Entry flying bike with deployable glider wings'
  },
  {
    id: 'hovertrike',
    icon: '🛸',
    cardBg: 'linear-gradient(135deg, #8b5cf6, #4c1d95)',
    name: 'CYBER HOVER-TRIKE',
    thName: 'ไซเบอร์สามล้อลอยฟ้า',
    price: 1200,
    speedBonus: 24,
    accelBonus: 10,
    turnBonus: 0.65,
    cargoBonus: 2,
    canFly: true,
    skillNameTh: 'คลื่นกระแทกเอจิส',
    skillNameEn: 'AEGIS SHOCKWAVE',
    skillDescTh: 'กางบาเรียอมตะ + ระเบิดคลื่นผลักศัตรู + บินร่อนได้!',
    skillDescEn: 'Invincible barrier + shockwave + 3s air glide!',
    skillCooldown: 8.0,
    descTh: 'ไอพ่นลอยตัว เสถียรสูงสุดและร่อนกลางอากาศได้',
    descEn: 'Hover thrusters with supreme balance & air glide'
  },
  {
    id: 'monster',
    icon: '🚛',
    cardBg: 'linear-gradient(135deg, #eab308, #854d0e)',
    name: 'HEAVY CARGO BUGGY',
    thName: 'รถบักกี้บรรทุกยักษ์',
    price: 1550,
    speedBonus: 20,
    accelBonus: 8,
    turnBonus: 0.35,
    cargoBonus: 5,
    canFly: false,
    skillNameTh: 'โหมดยักษ์บดขยี้',
    skillNameEn: 'JUGGERNAUT RAGE',
    skillDescTh: 'ขยายร่างยักษ์ ชนอุปสรรคพังกระจุย + ได้เงิน!',
    skillDescEn: 'Grow giant, smash obstacles for bonus cash!',
    skillCooldown: 8.5,
    descTh: 'ตัวถังแกร่ง บรรทุกพัสดุได้เยอะสุดๆ',
    descEn: 'Heavy chassis with massive cargo capacity'
  },
  {
    id: 'jet_interceptor',
    icon: '✈️',
    cardBg: 'linear-gradient(135deg, #ec4899, #831843)',
    name: 'JET INTERCEPTOR X',
    thName: 'เจ็ตไบค์ปีกเครื่องยนต์ไอพ่น',
    price: 1950,
    speedBonus: 32,
    accelBonus: 12,
    turnBonus: 0.6,
    cargoBonus: 2,
    canFly: true,
    skillNameTh: 'โซนิคบูมเจ็ต',
    skillNameEn: 'SONIC JET SURGE',
    skillDescTh: 'เร่งเครื่องเจ็ตความเร็วเสียง + กางปีกบินร่อน 3 วิ!',
    skillDescEn: 'Supersonic jet surge + 3s wing glide!',
    skillCooldown: 7.0,
    descTh: 'เครื่องยนต์เจ็ตคู่ บินร่อนได้เร็วและไกลสุดขีด',
    descEn: 'Twin jet engines for high-speed aerial gliding'
  },
  {
    id: 'mecha_dragon',
    icon: '🐉',
    cardBg: 'linear-gradient(135deg, #f43f5e, #4c0519)',
    name: 'MECHA DRAGON RIDER',
    thName: 'จักรกลมังกรเพลิงเวหา',
    price: 2500,
    speedBonus: 35,
    accelBonus: 13,
    turnBonus: 0.7,
    cargoBonus: 3,
    canFly: true,
    skillNameTh: 'ลมหายใจมังกรทะยานฟ้า',
    skillNameEn: 'DRAGON SKY FURY',
    skillDescTh: 'พุ่งทะยานพร้อมบาเรียเพลิง + กางปีกมังกรบิน 3 วิ!',
    skillDescEn: 'Fire shield dash + 3s dragon wing flight!',
    skillCooldown: 7.5,
    descTh: 'ปีกมังกรจักรกลสุดเท่ บินข้ามทุกสิ่งกีดขวาง',
    descEn: 'Mechanical dragon wings built to soar over traps'
  },
  {
    id: 'starship_omega',
    icon: '🚀',
    cardBg: 'linear-gradient(135deg, #14b8a6, #1e1b4b)',
    name: 'OMEGA STARSHIP BIKE',
    thName: 'ยานอวกาศโอเมก้าไร้เทียมทาน',
    price: 3200,
    speedBonus: 42,
    accelBonus: 15,
    turnBonus: 0.8,
    cargoBonus: 5,
    canFly: true,
    skillNameTh: 'ไฮเปอร์สเปซวาร์ป + บินร่อน',
    skillNameEn: 'HYPERSPACE FLIGHT',
    skillDescTh: 'วาร์ปทะลุมิติ + ดูดพัสดุ + กางปีกอวกาศบิน 3 วิ!',
    skillDescEn: 'Phase warp + parcel magnet + 3s space flight!',
    skillCooldown: 6.5,
    descTh: 'สุดยอดยานส่งพัสดุแห่งอนาคต ครบเครื่องทุกความสามารถ',
    descEn: 'Ultimate futuristic delivery craft with every perk'
  }
];

const CHARACTER_CUSTOM_OPTIONS = {
  helmets: [
    { id: 'sport', icon: '🪖', th: 'หมวกเรซซิ่ง', en: 'Racing Helmet' },
    { id: 'cat', icon: '🐱', th: 'หมวกหูแมว', en: 'Neko Ears' },
    { id: 'crown', icon: '👑', th: 'มงกุฎราชาซิ่ง', en: 'Speed Crown' },
    { id: 'visor_pro', icon: '🥽', th: 'หมวกไซเบอร์', en: 'Cyber Visor' },
    { id: 'viking', icon: '😈', iconEmoji: '😈', th: 'หมวกเขาปีศาจ', en: 'Demon Horns' },
    { id: 'cap', icon: '🧢', th: 'หมวกแก๊ปส่งด่วน', en: 'Express Cap' }
  ],
  outfits: [
    { id: 'jacket_dark', icon: '🧥', th: 'แจ็คเก็ตดำเท่', en: 'Stealth Jacket', color: 0x334155 },
    { id: 'express_red', icon: '🟥', th: 'ชุดส่งด่วนแดง', en: 'Express Red', color: 0xdc2626 },
    { id: 'cyber_blue', icon: '🟦', th: 'ชุดไซเบอร์ฟ้า', en: 'Cyber Blue', color: 0x0284c7 },
    { id: 'gold_champ', icon: '🟨', th: 'ชุดแชมป์ทองคำ', en: 'Champion Gold', color: 0xd97706 },
    { id: 'neon_green', icon: '🟩', th: 'ชุดนีออนเขียว', en: 'Neon Green', color: 0x16a34a },
    { id: 'royal_purple', icon: '🟪', th: 'ชุดอัศวินม่วง', en: 'Royal Purple', color: 0x7e22ce }
  ],
  scarfColors: ['#ffd60a', '#ff3b30', '#38bdf8', '#22c55e', '#f472b6', '#ffffff', '#a855f7'],
  visorColors: ['#0f172a', '#38bdf8', '#facc15', '#f43f5e', '#22c55e', '#e879f9']
};

const DEFAULT_TOUCH_LAYOUT = {
  scale: 1.0,
  buttons: {
    joystick: { leftPct: 4.5,  bottomPx: 22 },
    jump:     { leftPct: 82.0, bottomPx: 24 },
    skill:    { leftPct: 70.0, bottomPx: 38 },
    item:     { leftPct: 84.5, bottomPx: 118 }
  }
};

const DEFAULT_SAVE = {
  money: 9999999999,
  color: '#ff3b30',
  selectedVehicle: 'scooter',
  ownedVehicles: ['scooter'],
  character: {
    helmet: 'sport',
    outfit: 'jacket_dark',
    scarfColor: '#ffd60a',
    visorColor: '#0f172a'
  },
  upgrades: {
    engine: 1,
    accel: 1,
    handling: 1,
    rack: 1
  },
  settings: {
    language: 'th',
    touchMode: 'auto',
    quality: 'high',
    shadows: true,
    fog: true,
    dynamicFov: true,
    sound: true
  },
  touchLayout: JSON.parse(JSON.stringify(DEFAULT_TOUCH_LAYOUT))
};

function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    const parsed = JSON.parse(raw);
    const mergedTouch = {
      scale: parsed.touchLayout?.scale || DEFAULT_TOUCH_LAYOUT.scale,
      buttons: {
        ...DEFAULT_TOUCH_LAYOUT.buttons,
        ...(parsed.touchLayout?.buttons || {})
      }
    };
    return {
      money: typeof parsed.money === 'number' ? parsed.money : DEFAULT_SAVE.money,
      color: parsed.color || DEFAULT_SAVE.color,
      selectedVehicle: parsed.selectedVehicle || 'scooter',
      ownedVehicles: Array.isArray(parsed.ownedVehicles) && parsed.ownedVehicles.length > 0
        ? parsed.ownedVehicles
        : ['scooter'],
      character: { ...DEFAULT_SAVE.character, ...(parsed.character || {}) },
      upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
      touchLayout: mergedTouch
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }
}

function writeSaveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(GameState.save));
  } catch (e) {}
}

const DIFFICULTY_CONFIG = {
  easy: {
    labelTh: 'ง่าย',
    labelEn: 'EASY',
    rewardMult: 1.0,
    aiSpeedMult: 0.85,
    aiAggro: 0.25,
    aiTopSpeedBase: 92,
    botCount: 2
  },
  normal: {
    labelTh: 'ปานกลาง',
    labelEn: 'NORMAL',
    rewardMult: 1.5,
    aiSpeedMult: 1.05,
    aiAggro: 0.55,
    aiTopSpeedBase: 118,
    botCount: 3
  },
  hard: {
    labelTh: 'โหดนรก',
    labelEn: 'EXTREME',
    rewardMult: 2.2,
    aiSpeedMult: 1.25,
    aiAggro: 0.9,
    aiTopSpeedBase: 146,
    botCount: 3
  }
};

const UPGRADE_DEFINITIONS = [
  {
    key: 'engine',
    nameTh: 'เครื่องยนต์ (ความเร็วสูงสุด)',
    nameEn: 'ENGINE (TOP SPEED)',
    descTh: 'เพิ่มความเร็วสูงสุด (+20 กม./ชม. ต่อเลเวล)',
    descEn: 'Increases top speed (+20 km/h per level)',
    maxLevel: 5,
    costs: [0, 100, 220, 400, 650]
  },
  {
    key: 'accel',
    nameTh: 'ท่อแต่ง & เทอร์โบ (อัตราเร่ง)',
    nameEn: 'EXHAUST & TURBO (ACCEL)',
    descTh: 'ออกตัวไว ไต่รอบเร็ว และเพิ่มความแรงบูสต์',
    descEn: 'Faster launch, quicker acceleration & boost power',
    maxLevel: 5,
    costs: [0, 90, 200, 360, 580]
  },
  {
    key: 'handling',
    nameTh: 'ยางซิ่ง & ช่วงล่าง (การควบคุม)',
    nameEn: 'RACING TIRES & SUSPENSION',
    descTh: 'เลี้ยวคมขึ้น ลดแรงเหวี่ยงกองพัสดุไม่ร่วงง่าย',
    descEn: 'Sharper cornering and better cargo stability',
    maxLevel: 5,
    costs: [0, 80, 180, 320, 520]
  },
  {
    key: 'rack',
    nameTh: 'ตะแกรงบรรทุก (ความจุพัสดุ)',
    nameEn: 'CARGO RACK (CAPACITY)',
    descTh: 'ขยายความจุซ้อนพัสดุสูงสุด (+2.5 ชั้นต่อเลเวล)',
    descEn: 'Expands maximum cargo stack capacity',
    maxLevel: 5,
    costs: [0, 110, 240, 420, 700]
  }
];

const GameState = {
  save: loadSaveData(),
  screenMode: 'menu',  // 'menu' | 'race' | 'result' | 'garage'
  playMode: '1p',      // '1p' | 'online'
  difficulty: 'normal',
  stageIndex: 0,

  getVehicleMeta(id = this.save.selectedVehicle) {
    return VEHICLE_CATALOG.find(v => v.id === id) || VEHICLE_CATALOG[0];
  },

  getPlayerSpecs() {
    const u = this.save.upgrades;
    const veh = this.getVehicleMeta();
    const isTh = this.save.settings.language !== 'en';
    return {
      vehicleType: veh.id,
      canFly: !!veh.canFly,
      maxHp: 1,
      skillName: isTh ? veh.skillNameTh : veh.skillNameEn,
      skillCooldown: veh.skillCooldown,
      maxSpeedKmh: 95 + (u.engine - 1) * 20 + veh.speedBonus,
      accelRate: 26 + (u.accel - 1) * 6.5 + veh.accelBonus,
      boostMult: 1.32 + (u.accel - 1) * 0.05,
      turnSpeed: 2.3 + (u.handling - 1) * 0.35 + veh.turnBonus,
      stackStability: Math.max(0.25, 1.0 - (u.handling - 1) * 0.14 - (veh.id === 'hovertrike' ? 0.2 : 0)),
      maxCargo: 8 + Math.floor((u.rack - 1) * 2.5) + veh.cargoBonus
    };
  }
};
