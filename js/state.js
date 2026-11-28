// ==========================================
// state.js - สถานะเกม ไรเดอร์ซิ่งสงครามส่งด่วน (รองรับภาษาไทย/อังกฤษ + ตั้งค่าปุ่มมือถือ)
// ==========================================

const STORAGE_KEY = 'crazy_rider_3d_save_v5';

const VEHICLE_CATALOG = [
  {
    id: 'scooter',
    name: 'CLASSIC SCOOTER',
    thName: 'สกู๊ตเตอร์ส่งพัสดุ',
    price: 0,
    speedBonus: 0,
    accelBonus: 0,
    turnBonus: 0,
    cargoBonus: 0,
    maxHp: 1,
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
    name: 'TRAIL DIRTBIKE',
    thName: 'มอเตอร์ไซค์วิบาก',
    price: 280,
    speedBonus: 10,
    accelBonus: 5,
    turnBonus: 0.45,
    cargoBonus: 0,
    maxHp: 1,
    skillNameTh: 'กระโดดแม่เหล็กดูดกล่อง',
    skillNameEn: 'SKY MAGNET JUMP',
    skillDescTh: 'ดีดตัวเหินฟ้าสูง + ดูดกล่องพัสดุรอบตัว!',
    skillDescEn: 'High sky jump + magnetic parcel pull!',
    skillCooldown: 6.5,
    descTh: 'ช่วงล่างยกสูง เลี้ยวคม ขึ้นเนินลอยตัวดี',
    descEn: 'High suspension, sharp turns, great air control'
  },
  {
    id: 'superbike',
    name: 'THUNDER SUPERBIKE',
    thName: 'สปอร์ตบิ๊กไบค์สายฟ้า',
    price: 620,
    speedBonus: 26,
    accelBonus: 8,
    turnBonus: 0.25,
    cargoBonus: 0,
    maxHp: 1,
    skillNameTh: 'วาร์ปทะลุมิติ',
    skillNameEn: 'PHASE WARP DASH',
    skillDescTh: 'วาร์ปความเร็วแสง ทะลุผ่านอุปสรรคไม่โดนชน!',
    skillDescEn: 'Light-speed warp dash through obstacles!',
    skillCooldown: 7.5,
    descTh: 'ท็อปสปีดพุ่งทะลุไมล์ แซงทุกทางตรง',
    descEn: 'Blistering top speed, dominates straightaways'
  },
  {
    id: 'hovertrike',
    name: 'CYBER HOVER-TRIKE',
    thName: 'ไซเบอร์สามล้อลอยฟ้า',
    price: 1050,
    speedBonus: 22,
    accelBonus: 10,
    turnBonus: 0.65,
    cargoBonus: 2,
    maxHp: 1,
    skillNameTh: 'คลื่นกระแทกเอจิส',
    skillNameEn: 'AEGIS SHOCKWAVE',
    skillDescTh: 'กางบาเรียอมตะ + ระเบิดคลื่นผลักศัตรูกระเด็น!',
    skillDescEn: 'Invincible barrier + shockwave knockback!',
    skillCooldown: 8.0,
    descTh: 'เสถียรภาพสูงสุด พัสดุไม่ร่วงง่าย',
    descEn: 'Maximum stability, cargo stays secure'
  },
  {
    id: 'monster',
    name: 'HEAVY CARGO BUGGY',
    thName: 'รถบักกี้บรรทุกยักษ์',
    price: 1650,
    speedBonus: 18,
    accelBonus: 7,
    turnBonus: 0.35,
    cargoBonus: 5,
    maxHp: 1,
    skillNameTh: 'โหมดยักษ์บดขยี้',
    skillNameEn: 'JUGGERNAUT RAGE',
    skillDescTh: 'ขยายร่างยักษ์ ชนอุปสรรคพังกระจุย + ได้เงิน!',
    skillDescEn: 'Grow giant, smash obstacles for bonus cash!',
    skillCooldown: 8.5,
    descTh: 'ตัวถังแกร่ง บรรทุกพัสดุได้เยอะสุดๆ',
    descEn: 'Heavy chassis with massive cargo capacity'
  }
];

const DEFAULT_TOUCH_LAYOUT = {
  scale: 1.0,
  buttons: {
    left:  { leftPct: 3.5,  bottomPx: 145 },
    right: { leftPct: 14.5, bottomPx: 145 },
    brake: { leftPct: 8.5,  bottomPx: 72 },
    skill: { leftPct: 72.0, bottomPx: 158 },
    item:  { leftPct: 83.5, bottomPx: 158 },
    jump:  { leftPct: 72.0, bottomPx: 76 },
    gas:   { leftPct: 83.5, bottomPx: 76 }
  }
};

const DEFAULT_SAVE = {
  money: 250,
  color: '#ff3b30',
  selectedVehicle: 'scooter',
  ownedVehicles: ['scooter'],
  upgrades: {
    engine: 1,
    accel: 1,
    handling: 1,
    rack: 1
  },
  settings: {
    language: 'th',    // ค่าเริ่มต้น: ภาษาไทย ('th' | 'en')
    touchMode: 'auto', // 'auto' | 'on' | 'off'
    quality: 'high',   // 'low' | 'medium' | 'high'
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
  screenMode: 'menu',  // 'menu' | 'race' | 'result'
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
