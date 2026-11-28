// ==========================================
// main.js - Live 3D Showroom Menu + Race Engine + Double Jump + Auto-Lock-On
// ==========================================

let scene, renderer, cameraMenu, cameraP1, cameraP2, dirLight;
let menuShowroomGroup = null;
let menuScooter = null;
let currentWorld = null;
let racers = [];
let projectiles = [];
let airRings = [];
let explosionParticles = [];
let lastTime = performance.now();

const keys = {};
const touchState = { left: false, right: false, gas: false, brake: false, joyX: 0, joyY: 0 };

const SABOTAGE_ITEMS = [
  { id: 'homing_ball', icon: '💣', nameKey: 'item_homing', isAttack: true },
  { id: 'shock_bolt', icon: '⚡', nameKey: 'item_shock', isAttack: true },
  { id: 'turbo', icon: '🚀', nameKey: 'item_turbo', isAttack: false }
];

function updateMoneyDisplays() {
  const m = GameState.save.money;
  document.getElementById('menu-money').textContent = m;
  document.getElementById('hud-money').textContent = m;
}

function showToast(text) {
  const el = document.getElementById('toast-msg');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2200);
}

// ==========================================
// Graphics Settings Applier
// ==========================================
function applyGraphicsSettings() {
  if (!renderer) return;
  const s = GameState.save.settings;

  const pixelRatioMap = { low: 0.85, medium: 1.25, high: Math.min(window.devicePixelRatio, 2) };
  renderer.setPixelRatio(pixelRatioMap[s.quality] || 1.5);
  renderer.shadowMap.enabled = !!s.shadows;
  if (dirLight) dirLight.castShadow = !!s.shadows;

  if (scene) {
    if (!s.fog) {
      scene.fog = null;
    } else if (GameState.screenMode === 'menu') {
      if (previewWorld) scene.fog = new THREE.Fog(previewWorld.config.fogColor, 70, 320);
      else scene.fog = new THREE.FogExp2(0x0b1120, 0.032);
    } else if (currentWorld) {
      scene.fog = new THREE.Fog(currentWorld.config.fogColor, 65, 290);
    }
  }
}

// ==========================================
// Initialize Three.js & Live 3D Showroom
// ==========================================
function initThree() {
  const container = document.getElementById('game-container');
  scene = new THREE.Scene();

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setScissorTest(true);
  container.appendChild(renderer.domElement);

  cameraMenu = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 200);
  cameraMenu.position.set(4.2, 2.2, 4.8);
  cameraMenu.lookAt(0.3, 1.0, 0);

  cameraP1 = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 420);
  cameraP2 = new THREE.PerspectiveCamera(62, (window.innerWidth / 2) / window.innerHeight, 0.1, 420);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.95);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(35, 65, 30);
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  const d = 70;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  buildMenuShowroom();
  applyGraphicsSettings();

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    cameraMenu.aspect = window.innerWidth / window.innerHeight;
    cameraMenu.updateProjectionMatrix();
  });
}

// สร้างฉากโชว์รูม 3D สดๆ ด้านหลังเมนูหลัก (ไม่ใช้ภาพนิ่ง!)
function buildMenuShowroom() {
  if (menuShowroomGroup) scene.remove(menuShowroomGroup);

  scene.background = new THREE.Color(0x0b1120);
  if (GameState.save.settings.fog) {
    scene.fog = new THREE.FogExp2(0x0b1120, 0.032);
  }

  menuShowroomGroup = new THREE.Group();
  scene.add(menuShowroomGroup);

  // พื้นโชว์รูมสะท้อนแสง + ตาราง Grid
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(28, 48),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.6 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  menuShowroomGroup.add(floor);

  const grid = new THREE.GridHelper(40, 40, 0x38bdf8, 0x1e293b);
  grid.position.y = 0.01;
  menuShowroomGroup.add(grid);

  // แท่นหมุนสกู๊ตเตอร์ (วางเยื้องขวาให้เห็นชัดข้างๆ เมนูด้านซ้าย)
  const turntable = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.4, 0.22, 36),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 })
  );
  turntable.position.set(1.4, 0.11, 0);
  turntable.receiveShadow = true;
  menuShowroomGroup.add(turntable);

  const neonRing = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.32, 36),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  neonRing.rotation.x = -Math.PI / 2;
  neonRing.position.set(1.4, 0.23, 0);
  menuShowroomGroup.add(neonRing);

  rebuildMenuScooter();
}


let previewWorld = null;
let previewStageIndex = -1;
let previewCamZ = -10;

function showLiveStagePreview(stageIdx) {
  if (GameState.screenMode !== 'menu') return;
  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (previewWorld && previewStageIndex === stageIdx) return;

  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
  }
  previewStageIndex = stageIdx;
  previewWorld = buildStageWorld(scene, stageIdx);
  previewCamZ = -12;
  applyGraphicsSettings();
}

function restoreMenuShowroom() {
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (!menuShowroomGroup) {
    buildMenuShowroom();
    applyGraphicsSettings();
  }
}

function rebuildMenuScooter() {
  if (!menuShowroomGroup) return;
  if (menuScooter) menuShowroomGroup.remove(menuScooter.root);

  menuScooter = createScooterRiderModel({
    bodyColor: GameState.save.color,
    vehicleType: GameState.save.selectedVehicle,
    upgrades: GameState.save.upgrades
  });
  const specs = GameState.getPlayerSpecs();
  rebuildCargoMeshes(menuScooter.cargoAnchor, Math.min(5, specs.maxCargo));
  menuScooter.root.position.set(1.4, 0.22, 0);
  menuShowroomGroup.add(menuScooter.root);
}


function renderVehicleShop() {
  const list = document.getElementById('garage-vehicle-list');
  if (!list) return;
  list.innerHTML = '';

  const isTh = getLang() !== 'en';
  VEHICLE_CATALOG.forEach(veh => {
    const isOwned = GameState.save.ownedVehicles.includes(veh.id);
    const isEquipped = GameState.save.selectedVehicle === veh.id;
    const canAfford = GameState.save.money >= veh.price;

    const row = document.createElement('div');
    row.className = 'upgrade-row';
    if (isEquipped) row.style.borderColor = '#22c55e';

    let btnClass = 'upg-btn buy';
    let btnLabel = `${t('buy_btn')} $${veh.price}`;
    let disabled = false;

    if (isEquipped) {
      btnClass = 'upg-btn equipped';
      btnLabel = t('equipped');
      disabled = true;
    } else if (isOwned) {
      btnClass = 'upg-btn';
      btnLabel = t('select_veh');
    } else if (!canAfford) {
      disabled = true;
    }

    const titleText = isTh ? `${veh.thName} (${veh.name})` : veh.name;
    const descText = isTh ? veh.descTh : veh.descEn;
    const skillN = isTh ? veh.skillNameTh : veh.skillNameEn;
    const skillD = isTh ? veh.skillDescTh : veh.skillDescEn;

    row.innerHTML = `
      <div>
        <h4>${titleText} ${isOwned ? `<span class="veh-badge-owned">${t('owned_badge')}</span>` : ''}</h4>
        <p>${descText} • ❤️ 1-HIT | Speed +${veh.speedBonus} | Cargo +${veh.cargoBonus}</p>
        <p style="color:#38bdf8;font-weight:700;margin-top:3px;">⚡ ${skillN} — ${skillD}</p>
      </div>
      <button class="${btnClass}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
    `;

    const btn = row.querySelector('button');
    btn.addEventListener('click', () => {
      if (isOwned) {
        GameState.save.selectedVehicle = veh.id;
        writeSaveData();
        SoundFX.pickup();
        rebuildMenuScooter();
        renderVehicleShop();
      } else if (canAfford) {
        GameState.save.money -= veh.price;
        GameState.save.ownedVehicles.push(veh.id);
        GameState.save.selectedVehicle = veh.id;
        writeSaveData();
        SoundFX.deliver(true);
        updateMoneyDisplays();
        rebuildMenuScooter();
        renderVehicleShop();
      }
    });

    list.appendChild(row);
  });
}

// ==========================================
// Garage Upgrade UI Rendering
// ==========================================
function renderGarageUpgrades() {
  const list = document.getElementById('garage-upgrade-list');
  list.innerHTML = '';

  const isTh = getLang() !== 'en';
  UPGRADE_DEFINITIONS.forEach(def => {
    const curLv = GameState.save.upgrades[def.key] || 1;
    const isMax = curLv >= def.maxLevel;
    const cost = isMax ? 0 : def.costs[curLv];
    const canAfford = GameState.save.money >= cost;

    const row = document.createElement('div');
    row.className = 'upgrade-row';
    row.innerHTML = `
      <div>
        <h4>${isTh ? def.nameTh : def.nameEn} <span style="color:#38bdf8">[LV.${curLv}/${def.maxLevel}]</span></h4>
        <p>${isTh ? def.descTh : def.descEn}</p>
      </div>
      <button class="upg-btn" ${isMax || !canAfford ? 'disabled' : ''}>
        ${isMax ? t('maxed') : `${t('upgrade_btn')} $${cost}`}
      </button>
    `;

    const btn = row.querySelector('button');
    if (!isMax && canAfford) {
      btn.addEventListener('click', () => {
        GameState.save.money -= cost;
        GameState.save.upgrades[def.key] = curLv + 1;
        writeSaveData();
        SoundFX.deliver(true);
        updateMoneyDisplays();
        rebuildMenuScooter();
        renderGarageUpgrades();
      });
    }
    list.appendChild(row);
  });
}

// ==========================================
// Racer Factory & Stage Launch
// ==========================================
function createRacer(config) {
  const model = createScooterRiderModel({
    bodyColor: config.bodyColor,
    scarfColor: config.scarfColor,
    vehicleType: config.vehicleType || 'scooter',
    upgrades: config.upgrades
  });
  model.root.position.set(config.startX, 0, 5);
  scene.add(model.root);

  const targetHouse = HOUSE_TYPES[Math.floor(Math.random() * HOUSE_TYPES.length)];
  const vehMeta = VEHICLE_CATALOG.find(v => v.id === (config.vehicleType || 'scooter')) || VEHICLE_CATALOG[0];
  const racer = {
    ...config,
    vehicleType: vehMeta.id,
    maxHp: 1,
    hp: 1,
    skillName: config.skillName || vehMeta.skillName,
    skillCooldown: config.skillCooldown || vehMeta.skillCooldown || 7.0,
    skillTimer: 0,
    shieldTimer: 0,
    phaseTimer: 0,
    magnetTimer: 0,
    giantTimer: 0,
    deadTimer: 0,
    deathCount: 0,
    model,
    x: config.startX,
    y: 0,
    z: 5,
    vx: 0,
    vy: 0,
    speed: 0,
    cargoCount: 2,
    items: [],
    jumpCount: 0,
    grounded: true,
    safeX: config.startX,
    safeZ: 5,
    turboTimer: 0,
    stunTimer: 0,
    targetHouse,
    lockedTarget: null,
    finished: false,
    finishRank: 0,
    earnedMoney: 0,
    aiShootCooldown: 3 + Math.random() * 3.5,
    aiSkillCooldown: 5 + Math.random() * 4
  };

  rebuildCargoMeshes(model.cargoAnchor, racer.cargoCount);
  return racer;
}

function startStage(stageIdx) {
  GameState.stageIndex = stageIdx;
  GameState.screenMode = 'race';

  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (currentWorld) scene.remove(currentWorld.worldGroup);
  racers.forEach(r => scene.remove(r.model.root));
  projectiles.forEach(p => scene.remove(p.mesh));
  airRings.forEach(a => scene.remove(a.mesh));
  explosionParticles.forEach(ep => scene.remove(ep.mesh));

  racers = [];
  projectiles = [];
  airRings = [];
  explosionParticles = [];
  document.getElementById('wasted-banner')?.classList.add('hidden');

  currentWorld = buildStageWorld(scene, stageIdx);
  applyGraphicsSettings();

  const specs = GameState.getPlayerSpecs();
  const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty];

  const p1 = createRacer({
    id: 'p1',
    name: 'RIDER 01',
    isAI: false,
    startX: -4,
    bodyColor: GameState.save.color,
    scarfColor: '#facc15',
    upgrades: GameState.save.upgrades,
    ...specs
  });
  racers.push(p1);

  if (GameState.playMode === '2p') {
    const p2 = createRacer({
      id: 'p2',
      name: 'RIDER 02',
      isAI: false,
      startX: 4,
      bodyColor: '#007aff',
      scarfColor: '#ffffff',
      upgrades: GameState.save.upgrades,
      ...specs
    });
    racers.push(p2);
    document.getElementById('hud-p2').classList.remove('hidden');
    document.getElementById('split-divider').style.display = 'block';
    document.getElementById('mobile-controls').classList.add('hidden');
  } else {
    document.getElementById('hud-p2').classList.add('hidden');
    document.getElementById('split-divider').style.display = 'none';
    MobilePadManager.syncVisibility();
  }

  // บอท AI ตามระดับความยาก (EASY / NORMAL / EXTREME)
  const botVehicles = ['scooter', 'dirtbike', 'superbike'];
  const aiColors = ['#34c759', '#af52de', '#f97316'];
  const botCount = diffCfg.botCount || 3;
  for (let i = 0; i < botCount; i++) {
    racers.push(createRacer({
      id: `ai_${i}`,
      name: `AI BOT #${i + 1}`,
      isAI: true,
      startX: -2.5 + i * 2.6,
      bodyColor: aiColors[i % aiColors.length],
      scarfColor: '#ff3b30',
      vehicleType: botVehicles[i % botVehicles.length],
      upgrades: { engine: 1, accel: 1, handling: 1, rack: 1 },
      maxSpeedKmh: diffCfg.aiTopSpeedBase + i * 6,
      accelRate: 24 * diffCfg.aiSpeedMult,
      boostMult: 1.3,
      turnSpeed: 2.2,
      stackStability: 1.0,
      maxCargo: 10
    }));
  }

  const isTh = getLang() !== 'en';
  document.getElementById('hud-stage-title').textContent = isTh ? currentWorld.config.name : currentWorld.config.nameEn;
  document.getElementById('hud-diff-badge').textContent = `${isTh ? diffCfg.labelTh : diffCfg.labelEn} • VS AI`;
  document.getElementById('main-menu-shell').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');

  lastTime = performance.now();
}

function returnToMainMenu() {
  GameState.screenMode = 'menu';
  if (currentWorld) {
    scene.remove(currentWorld.worldGroup);
    currentWorld = null;
  }
  racers.forEach(r => scene.remove(r.model.root));
  projectiles.forEach(p => scene.remove(p.mesh));
  airRings.forEach(a => scene.remove(a.mesh));
  explosionParticles.forEach(ep => scene.remove(ep.mesh));
  racers = [];
  document.getElementById('wasted-banner')?.classList.add('hidden');

  document.getElementById('hud-layer').classList.add('hidden');
  MobilePadManager.syncVisibility();
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('split-divider').style.display = 'none';
  document.getElementById('lock-reticle-p1').style.display = 'none';
  document.getElementById('lock-reticle-p2').style.display = 'none';
  document.getElementById('main-menu-shell').classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('panel-play').classList.add('hidden');
  document.getElementById('panel-garage').classList.add('hidden');
  document.getElementById('panel-options').classList.add('hidden');
  document.getElementById('panel-multiplayer').classList.add('hidden');

  buildMenuShowroom();
  applyGraphicsSettings();
}


// ==========================================
// Online Multiplayer Race Launcher & State Sync
// ==========================================
function launchOnlineMultiplayerRace(roomMeta, localPlayerId) {
  SoundFX.init();
  GameState.playMode = 'online';
  GameState.difficulty = roomMeta.difficulty || 'normal';
  GameState.stageIndex = roomMeta.stageIndex || 0;
  GameState.screenMode = 'race';

  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (currentWorld) scene.remove(currentWorld.worldGroup);
  racers.forEach(r => scene.remove(r.model.root));
  projectiles.forEach(p => scene.remove(p.mesh));
  airRings.forEach(a => scene.remove(a.mesh));
  explosionParticles.forEach(ep => scene.remove(ep.mesh));

  racers = [];
  projectiles = [];
  airRings = [];
  explosionParticles = [];
  document.getElementById('wasted-banner')?.classList.add('hidden');

  currentWorld = buildStageWorld(scene, GameState.stageIndex);
  applyGraphicsSettings();

  const specs = GameState.getPlayerSpecs();
  const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty];

  // Put local player at racers[0] so camera & HUD follow smoothly
  const meMeta = roomMeta.players.find(p => p.id === localPlayerId) || roomMeta.players[0];
  const myIndex = roomMeta.players.indexOf(meMeta);

  const localRacer = createRacer({
    id: meMeta.id,
    name: meMeta.name,
    isAI: false,
    isRemote: false,
    startX: -4.5 + myIndex * 3,
    bodyColor: GameState.save.color,
    scarfColor: '#facc15',
    upgrades: GameState.save.upgrades,
    ...specs
  });
  racers.push(localRacer);

  // Spawn connected friends as remote racers
  roomMeta.players.forEach((p, idx) => {
    if (p.id === meMeta.id) return;
    const remoteRacer = createRacer({
      id: p.id,
      name: p.name,
      isAI: false,
      isRemote: true,
      startX: -4.5 + idx * 3,
      bodyColor: p.color || '#007aff',
      scarfColor: '#38bdf8',
      vehicleType: p.vehicleType || 'scooter',
      upgrades: p.upgrades || { engine: 1, accel: 1, handling: 1, rack: 1 },
      ...specs
    });
    racers.push(remoteRacer);
  });

  // บอท AI ร่วมแข่งตามระดับความยากของห้อง
  const botVehicles = ['scooter', 'dirtbike', 'superbike'];
  const aiColors = ['#34c759', '#af52de', '#f97316'];
  const botCount = diffCfg.botCount || 2;
  for (let i = 0; i < botCount; i++) {
    racers.push(createRacer({
      id: `ai_${i}`,
      name: `AI BOT #${i + 1}`,
      isAI: true,
      isRemote: false,
      startX: 4.2 + i * 2.2,
      bodyColor: aiColors[i % aiColors.length],
      scarfColor: '#ff3b30',
      vehicleType: botVehicles[i % botVehicles.length],
      upgrades: { engine: 1, accel: 1, handling: 1, rack: 1 },
      maxSpeedKmh: diffCfg.aiTopSpeedBase + i * 6,
      accelRate: 24 * diffCfg.aiSpeedMult,
      boostMult: 1.3,
      turnSpeed: 2.2,
      stackStability: 1.0,
      maxCargo: 10
    }));
  }

  document.getElementById('hud-p2').classList.add('hidden');
  document.getElementById('split-divider').style.display = 'none';
  document.getElementById('hud-stage-title').textContent = `${currentWorld.config.name} • ROOM ${roomMeta.code}`;
  document.getElementById('hud-diff-badge').textContent = `${diffCfg.label} • VS AI`;
  document.getElementById('main-menu-shell').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');

  MobilePadManager.syncVisibility();

  lastTime = performance.now();
}

function applyRemoteRacerState(playerId, st) {
  if (GameState.screenMode !== 'race' || !st) return;
  const r = racers.find(item => item.id === playerId);
  if (!r) return;
  r.x = st.x;
  r.y = st.y;
  r.z = st.z;
  r.speed = st.speed;
  r.finished = st.finished;
  r.finishRank = st.finishRank;
  r.earnedMoney = st.earnedMoney;
  if (r.cargoCount !== st.cargoCount) {
    r.cargoCount = st.cargoCount;
    rebuildCargoMeshes(r.model.cargoAnchor, r.cargoCount);
  }
  r.model.root.position.set(r.x, r.y, r.z);
  r.model.root.rotation.z = st.rotZ || 0;
  r.model.root.rotation.x = st.rotX || 0;
  if (st.finished) checkStageComplete();
}


function spawnExplosionEffect(x, y, z, colorHex = 0xf97316, count = 26) {
  for (let i = 0; i < count; i++) {
    const size = 0.25 + Math.random() * 0.45;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfacc15 : (i % 3 === 1 ? colorHex : 0xef4444)
    });
    const part = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
    part.position.set(x, y + 0.8, z);
    scene.add(part);

    const angle = Math.random() * Math.PI * 2;
    const spd = 6 + Math.random() * 16;
    explosionParticles.push({
      mesh: part,
      vx: Math.cos(angle) * spd,
      vy: 7 + Math.random() * 14,
      vz: Math.sin(angle) * spd,
      life: 0.9 + Math.random() * 0.45
    });
  }
}

function triggerVehicleSkill(racer) {
  if (GameState.screenMode !== 'race' || racer.finished || racer.deadTimer > 0) return;
  if (racer.skillTimer > 0) return;

  racer.skillTimer = racer.skillCooldown;
  if (!racer.isAI) SoundFX.skill();

  const type = racer.vehicleType || 'scooter';

  if (type === 'dirtbike') {
    // SKY MAGNET JUMP: ดีดตัวขึ้นฟ้าสูง + ดูดพัสดุรอบตัว 4.5 วิ
    racer.vy = 16.5;
    racer.grounded = false;
    racer.jumpCount = 1;
    racer.magnetTimer = 4.5;
    racer.shieldTimer = 2.0;
    if (!racer.isAI) showToast(`🏍️ ${racer.name} ใช้สกิล SKY MAGNET JUMP! ดูดพัสดุรอบตัว!`);
  } else if (type === 'superbike') {
    // PHASE WARP DASH: พุ่งวาร์ปไปข้างหน้า + ทะลุผ่านอุปสรรค 2.8 วิ
    racer.z -= 16;
    racer.turboTimer = 2.8;
    racer.phaseTimer = 2.8;
    if (!racer.isAI) showToast(`⚡ ${racer.name} ใช้สกิล PHASE WARP DASH! ทะลุสิ่งกีดขวาง!`);
  } else if (type === 'hovertrike') {
    // AEGIS SHOCKWAVE: บาเรียอมตะ 3.5 วิ + ระเบิดคลื่นผลักคู่แข่งรอบข้างกระเด็น!
    racer.shieldTimer = 3.5;
    racer.turboTimer = 2.0;
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 2.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(racer.x, racer.y + 0.3, racer.z);
    scene.add(wave);
    airRings.push({ mesh: wave, life: 0.65 });

    racers.forEach(other => {
      if (other.id === racer.id || other.finished || other.deadTimer > 0) return;
      const dist = Math.hypot(other.x - racer.x, other.z - racer.z);
      if (dist < 18) {
        const pushDir = other.x >= racer.x ? 1 : -1;
        other.vx = pushDir * 24;
        other.vy = 7.5;
        other.stunTimer = 1.1;
      }
    });
    if (!racer.isAI) showToast(`🛸 ${racer.name} ปล่อยคลื่น AEGIS SHOCKWAVE ระเบิดคู่แข่ง!`);
  } else if (type === 'monster') {
    // JUGGERNAUT RAGE: ขยายร่างยักษ์ 4.0 วิ ชนอุปสรรคพังกระจุยได้เงิน!
    racer.giantTimer = 4.0;
    racer.shieldTimer = 4.0;
    racer.turboTimer = 3.0;
    if (!racer.isAI) showToast(`🚛 ${racer.name} เปิดโหมด JUGGERNAUT RAGE! บดขยี้ทุกสิ่ง!`);
  } else {
    // CLASSIC SCOOTER: DELIVERY RUSH (เทอร์โบ + บาเรียกันชน 2.5 วิ)
    racer.turboTimer = 2.6;
    racer.shieldTimer = 2.5;
    if (!racer.isAI) showToast(`🛵 ${racer.name} ใช้สกิล DELIVERY RUSH! เร่งด่วนพร้อมบาเรีย!`);
  }
}

function damageOrKillRacer(racer, reasonText, knockDir = 1, isInstantLethal = false) {
  if (racer.deadTimer > 0 || racer.finished) return;

  // ถ้ามีบาเรีย หรืออยู่ในโหมดวาร์ปทะลุสิ่งกีดขวาง จะไม่เสียเลือด!
  if (!isInstantLethal && (racer.shieldTimer > 0 || racer.phaseTimer > 0)) {
    return;
  }

  racer.hp = isInstantLethal ? 0 : Math.max(0, racer.hp - 1);

  if (racer.hp <= 0) {
    // ตาย / รถระเบิด! (WASTED / KO)
    racer.deadTimer = 2.5;
    racer.deathCount++;
    racer.speed = 0;
    racer.vx = knockDir * 12;
    racer.vy = 11;
    racer.cargoCount = 1;
    rebuildCargoMeshes(racer.model.cargoAnchor, racer.cargoCount);
    spawnExplosionEffect(racer.x, racer.y, racer.z, 0xf97316, 32);

    if (!racer.isAI) {
      SoundFX.explosion();
      const banner = document.getElementById('wasted-banner');
      const sub = document.getElementById('wasted-sub');
      if (banner && sub) {
        sub.textContent = `${reasonText} • พัสดุร่วงหมด! กำลังกู้ซากรถใน 2.5 วิ...`;
        banner.classList.remove('hidden');
      }
    }
  } else {
    // ยังไม่ตาย แต่เสียหัวใจ 1 ดวง + กระเด็นออกข้าง
    racer.stunTimer = 0.85;
    racer.speed *= 0.45;
    racer.vx = knockDir * 19.5;
    racer.vy = Math.max(racer.vy, 5.5);
    racer.grounded = false;

    if (racer.cargoCount > 1) {
      racer.cargoCount = Math.max(1, racer.cargoCount - 2);
      rebuildCargoMeshes(racer.model.cargoAnchor, racer.cargoCount);
    }
    if (!racer.isAI) {
      SoundFX.hit();
      showToast(`💔 ${reasonText} (เหลือ ${racer.hp}/${racer.maxHp} HP)`);
    }
  }
}

// ==========================================
// Double Jump & Auto-Lock-On Items
// ==========================================
function triggerJump(racer) {
  if (GameState.screenMode !== 'race' || racer.finished || racer.stunTimer > 0) return;

  if (racer.grounded) {
    racer.vy = 11.4;
    racer.grounded = false;
    racer.jumpCount = 1;
    if (!racer.isAI) SoundFX.jump(false);
  } else if (racer.jumpCount < 2) {
    racer.vy = 10.8;
    racer.jumpCount = 2;
    if (!racer.isAI) SoundFX.jump(true);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(racer.x, racer.y + 0.1, racer.z);
    scene.add(ring);
    airRings.push({ mesh: ring, life: 0.45 });
  }
}

function findNearestTarget(shooter) {
  let best = null;
  let bestScore = Infinity;

  racers.forEach(other => {
    if (other.id === shooter.id || other.finished) return;
    const dz = shooter.z - other.z;
    const dist = Math.hypot(other.x - shooter.x, dz);
    if (dist < 78 && dz > -15) {
      const score = dist - (dz > 0 ? 15 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = other;
      }
    }
  });
  return best;
}

function useRacerItem(racer) {
  if (GameState.screenMode !== 'race' || racer.finished || racer.items.length === 0) return;
  const item = racer.items.shift();

  if (item.id === 'turbo') {
    racer.turboTimer = 2.5;
    if (!racer.isAI) {
      SoundFX.boost();
      showToast(`${racer.name} เปิดไนตรัสเทอร์โบ! 🚀`);
    }
    return;
  }

  const target = racer.lockedTarget || findNearestTarget(racer);
  if (!racer.isAI) SoundFX.shoot();

  const projColor = item.id === 'shock_bolt' ? 0x38bdf8 : 0xff2d55;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 12),
    new THREE.MeshBasicMaterial({ color: projColor })
  );
  mesh.position.set(racer.x, racer.y + 1.3, racer.z - 1.4);
  scene.add(mesh);

  projectiles.push({
    mesh,
    ownerId: racer.id,
    target,
    speed: 60,
    life: 3.5
  });

  if (!racer.isAI && target) {
    showToast(getLang()==='en' ? `${racer.name} fired ${t(item.nameKey)} at ${target.name}! 🎯` : `${racer.name} ยิง ${t(item.nameKey)} ใส่ ${target.name}! 🎯`);
  }
}

// ==========================================
// Physics Update
// ==========================================
function updateRacer(racer, dt) {
  if (racer.isRemote) return;
  if (racer.finished) {
    racer.speed *= 0.92;
    racer.z -= racer.speed * dt;
    racer.model.root.position.set(racer.x, racer.y, racer.z);
    return;
  }

  if (racer.skillTimer > 0) racer.skillTimer = Math.max(0, racer.skillTimer - dt);
  if (racer.shieldTimer > 0) racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
  if (racer.phaseTimer > 0) racer.phaseTimer = Math.max(0, racer.phaseTimer - dt);
  if (racer.magnetTimer > 0) racer.magnetTimer = Math.max(0, racer.magnetTimer - dt);
  if (racer.giantTimer > 0) racer.giantTimer = Math.max(0, racer.giantTimer - dt);

  // อัปเดตเอฟเฟกต์ 3D ของสกิลรถ (บาเรีย / ขยายร่างยักษ์ / วาร์ปโปร่งแสง)
  if (racer.model.shieldBubble) {
    racer.model.shieldBubble.visible = racer.shieldTimer > 0 || racer.phaseTimer > 0;
    if (racer.model.shieldBubble.visible) {
      racer.model.shieldBubble.rotation.y += dt * 3.5;
      racer.model.shieldBubble.material.color.setHex(racer.phaseTimer > 0 ? 0xfacc15 : 0x38bdf8);
    }
  }
  const targetScale = racer.giantTimer > 0 ? 1.48 : 1.0;
  const curScale = racer.model.root.scale.x;
  const nextScale = curScale + (targetScale - curScale) * 0.2;
  racer.model.root.scale.set(nextScale, nextScale, nextScale);

  // หากกำลังตาย (WASTED) ให้ซากรถหมุนคว้างกลางอากาศจนครบเวลาแล้วเกิดใหม่พร้อมเลือดเต็ม!
  if (racer.deadTimer > 0) {
    racer.deadTimer -= dt;
    racer.vy -= 24 * dt;
    racer.x += racer.vx * dt;
    racer.y += racer.vy * dt;
    racer.model.root.position.set(racer.x, racer.y, racer.z);
    racer.model.root.rotation.z += dt * 9.0;
    racer.model.root.rotation.x += dt * 6.5;

    if (racer.deadTimer <= 0) {
      racer.deadTimer = 0;
      racer.hp = racer.maxHp;
      racer.x = racer.safeX;
      racer.y = racer.safeY || 1.8;
      racer.z = racer.safeZ;
      racer.vx = 0;
      racer.vy = 0;
      racer.shieldTimer = 2.2; // อมตะชั่วคราวหลังเกิดใหม่
      racer.model.root.rotation.set(0, 0, 0);
      if (!racer.isAI) {
        document.getElementById('wasted-banner')?.classList.add('hidden');
        showToast(`✨ ${racer.name} เกิดใหม่แล้ว! เกราะป้องกันชั่วคราว 2.2 วิ`);
      }
    }
    return;
  }

  if (racer.stunTimer > 0) racer.stunTimer -= dt;
  if (racer.turboTimer > 0) racer.turboTimer -= dt;

  let throttle = 0;
  let steer = 0;

  if (!racer.isAI) {
    if (GameState.playMode === 'online' || racer.id === 'p1') {
      if (keys['KeyW'] || keys['ArrowUp'] || touchState.gas) throttle = 1;
      if (keys['KeyS'] || keys['ArrowDown'] || touchState.brake) throttle = -0.6;
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      if (Math.abs(touchState.joyX) > 0.01) {
        steer = Math.max(-1, Math.min(1, steer + touchState.joyX));
      } else {
        if (touchState.left) steer -= 1;
        if (touchState.right) steer += 1;
      }
    } else if (racer.id === 'never_used') {
      if (keys['KeyW'] || touchState.gas) throttle = 1;
      if (keys['KeyS']) throttle = -0.5;
      if (keys['KeyA'] || touchState.left) steer -= 1;
      if (keys['KeyD'] || touchState.right) steer += 1;
    } else if (racer.id === 'p2') {
      if (keys['ArrowUp']) throttle = 1;
      if (keys['ArrowDown']) throttle = -0.5;
      if (keys['ArrowLeft']) steer -= 1;
      if (keys['ArrowRight']) steer += 1;
    }
  } else {
    const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty];
    throttle = 1;

    let desiredX = 0;
    if (racer.z < currentWorld.finishZ + 38) {
      desiredX = racer.targetHouse.x;
    } else {
      const lookAheadZ = racer.z - 7.5;
      const groundPlat = currentWorld.platforms.find(
        p => lookAheadZ >= p.zEnd && lookAheadZ <= p.zStart
      );
      let platCenterX = 0;
      if (groundPlat) {
        const ratio = Math.max(0, Math.min(1, (groundPlat.zStart - lookAheadZ) / Math.max(0.001, groundPlat.zStart - groundPlat.zEnd)));
        platCenterX = groundPlat.movingAmp > 0
          ? groundPlat.x
          : (groundPlat.xStart + (groundPlat.xEnd - groundPlat.xStart) * ratio);
      }
      if ((!groundPlat || Math.abs(racer.x - platCenterX) > groundPlat.w * 0.46) && racer.grounded) {
        triggerJump(racer);
      }
      desiredX = groundPlat ? platCenterX : Math.sin(racer.z * 0.04) * 3.0;
    }

    steer = Math.max(-1, Math.min(1, (desiredX - racer.x) * 0.36));

    racer.aiSkillCooldown -= dt;
    if (racer.aiSkillCooldown <= 0 && racer.skillTimer <= 0 && Math.random() < diffCfg.aiAggro) {
      triggerVehicleSkill(racer);
      racer.aiSkillCooldown = 7.5 / diffCfg.aiAggro;
    }

    if (racer.items.length > 0) {
      racer.aiShootCooldown -= dt;
      if (racer.aiShootCooldown <= 0 && Math.random() < diffCfg.aiAggro) {
        racer.lockedTarget = findNearestTarget(racer);
        useRacerItem(racer);
        racer.aiShootCooldown = 4.5 / diffCfg.aiAggro;
      }
    }
  }

  const baseMaxSpeedUnits = racer.maxSpeedKmh / 3.4;
  // ทางดิ่งลง (downhill) ช่วยปลดล็อกความเร็วสูงสุดเพิ่มอีก +32%!
  const slopeSpeedBonus = (racer.currentSlope && racer.currentSlope < -0.05) ? 1.32 : 1.0;
  const currentMaxSpeed = (racer.turboTimer > 0 ? baseMaxSpeedUnits * racer.boostMult : baseMaxSpeedUnits) * slopeSpeedBonus;

  if (racer.stunTimer <= 0) {
    if (throttle > 0) racer.speed += racer.accelRate * throttle * dt;
    else if (throttle < 0) racer.speed += racer.accelRate * 1.4 * throttle * dt;
    else racer.speed *= Math.pow(0.45, dt);

    // แรงโน้มถ่วงช่วยเร่งความเร็วตอนลงทางดิ่ง และหน่วงเล็กน้อยตอนขึ้นทางชัน
    if (racer.grounded && racer.currentSlope) {
      racer.speed -= racer.currentSlope * 28.0 * dt;
    }
  } else {
    racer.speed *= 0.90;
  }

  racer.speed = Math.max(0, Math.min(currentMaxSpeed, racer.speed));

  // แรงกระเด็นออกด้านข้าง (Lateral Knockback Velocity)
  racer.x += (steer * racer.turnSpeed * 5.2 + racer.vx) * dt;
  racer.vx *= Math.pow(0.06, dt); // ค่อยๆ ลดแรงกระเด็นด้านข้างลง

  const prevZ = racer.z;
  racer.z -= racer.speed * dt;

  racer.vy -= 26.5 * dt;
  racer.y += racer.vy * dt;

  // Platform collision (รองรับทั้งทางเรียบ ทางชันขึ้น ทางดิ่งลง และแท่นเลื่อน)
  let landedPlat = null;
  let landedSurfaceY = -999;
  const wasGrounded = racer.grounded;
  const prevSlope = racer.currentSlope || 0;

  let landedCenterX = 0;
  for (const p of currentWorld.platforms) {
    if (racer.z >= p.zEnd - 0.6 && racer.z <= p.zStart + 0.6) {
      const t = Math.max(0, Math.min(1, (p.zStart - racer.z) / Math.max(0.001, p.zStart - p.zEnd)));
      const roadCenterX = p.movingAmp > 0 ? p.x : (p.xStart + (p.xEnd - p.xStart) * t);

      if (racer.x >= roadCenterX - p.w / 2 - 0.45 && racer.x <= roadCenterX + p.w / 2 + 0.45) {
        const surfaceY = p.yStart + (p.yEnd - p.yStart) * t;
        const snapDownTolerance = wasGrounded ? 1.35 : 0.75;
        if (racer.vy <= 2.5 && racer.y >= surfaceY - snapDownTolerance && racer.y <= surfaceY + 0.85) {
          if (!landedPlat || surfaceY > landedSurfaceY) {
            landedPlat = p;
            landedSurfaceY = surfaceY;
            landedCenterX = roadCenterX;
          }
        }
      }
    }
  }

  if (landedPlat) {
    racer.y = landedSurfaceY;
    racer.vy = 0;
    racer.grounded = true;
    racer.jumpCount = 0;
    racer.currentSlope = landedPlat.slope;
    if (landedPlat.deltaX) racer.x += landedPlat.deltaX;

    // บันทึกจุดรีสปาวน์ปลอดภัยบนทางเรียบ (อิงตามกึ่งกลางโค้งจริง)
    if (Math.abs(landedPlat.slope) < 0.05) {
      racer.safeX = landedCenterX;
      racer.safeY = landedSurfaceY + 1.8;
      racer.safeZ = racer.z + 2;
    }
  } else {
    // หากเพิ่งพ้นยอดเนินทางชันขึ้น (Ramp Launch!) ให้ส่งแรงดีดเหินเวหาอัตโนมัติ
    if (wasGrounded && prevSlope > 0.08 && racer.vy <= 0) {
      racer.vy = Math.min(13.5, racer.speed * prevSlope * 1.15);
      if (!racer.isAI) SoundFX.jump(true);
    }
    racer.grounded = false;
    racer.currentSlope = 0;
  }

  // Boost Pads
  currentWorld.boostPads.forEach(pad => {
    if (Math.hypot(racer.x - pad.x, racer.z - pad.z) < pad.radius && Math.abs(racer.y - pad.y) < 1.6) {
      if (racer.turboTimer < 1.2) {
        racer.turboTimer = 1.5;
        if (!racer.isAI) SoundFX.boost();
      }
    }
  });

  // Bounce Pads (แท่นเด้งสปริงขึ้นทางลัดชั้นสูง)
  currentWorld.bouncePads.forEach(pad => {
    if (Math.hypot(racer.x - pad.x, racer.z - pad.z) < pad.radius && Math.abs(racer.y - pad.y) < 1.6) {
      racer.vy = 16.5;
      racer.grounded = false;
      racer.jumpCount = 1;
      if (!racer.isAI) {
        SoundFX.bounce();
        showToast(`🟡 ${racer.name} เหยียบแท่นสปริงเหินฟ้า!`);
      }
    }
  });

  // Crosswind Fan Zones (ลมพัดขวางทางให้รถเซออกข้าง ต้องฝืนพวงมาลัยสู้!)
  if (currentWorld.windZones && racer.shieldTimer <= 0 && racer.phaseTimer <= 0) {
    currentWorld.windZones.forEach(wz => {
      if (racer.z <= wz.zStart && racer.z >= wz.zEnd && Math.abs(racer.y - wz.y) < 3.5) {
        racer.x += wz.dirX * wz.force * dt;
      }
    });
  }

  // Fall into water/lava -> ตายทันที!
  if (racer.y < -10.0) {
    damageOrKillRacer(racer, 'ตกเหวลาวา/น้ำลึก!', 0, true);
    return;
  }

  // Pickups (รองรับสกิลแม่เหล็กดูดพัสดุระยะไกล!)
  const pickupRadius = racer.magnetTimer > 0 ? 16.0 : 2.3;
  const pickupHeight = racer.magnetTimer > 0 ? 12.0 : 2.5;
  currentWorld.cargoPickups.forEach(c => {
    if (!c.active) return;
    if (Math.hypot(racer.x - c.mesh.position.x, racer.z - c.mesh.position.z) < pickupRadius && Math.abs(racer.y - c.mesh.position.y) < pickupHeight) {
      c.active = false;
      c.mesh.visible = false;
      c.respawnTimer = 6;
      if (racer.cargoCount < racer.maxCargo) {
        racer.cargoCount++;
        rebuildCargoMeshes(racer.model.cargoAnchor, racer.cargoCount);
        if (!racer.isAI) SoundFX.pickup();
      }
    }
  });

  currentWorld.itemBoxes.forEach(b => {
    if (!b.active) return;
    if (Math.hypot(racer.x - b.mesh.position.x, racer.z - b.mesh.position.z) < 2.2 && Math.abs(racer.y - b.mesh.position.y) < 2.4) {
      b.active = false;
      b.mesh.visible = false;
      b.respawnTimer = 5;
      if (racer.items.length < 3) {
        const rnd = SABOTAGE_ITEMS[Math.floor(Math.random() * SABOTAGE_ITEMS.length)];
        racer.items.push(rnd);
        if (!racer.isAI) {
          SoundFX.pickup();
          showToast(getLang()==='en' ? `${racer.name} got ${rnd.icon} ${t(rnd.nameKey)}` : `${racer.name} ได้รับ ${rnd.icon} ${t(rnd.nameKey)}`);
        }
      }
    }
  });

  // Obstacles + Lateral Knockback (โดนชนแล้วกระเด็นออกด้านข้าง!)
  currentWorld.obstacles.forEach(obs => {
    if (racer.stunTimer > 0) return;
    let hit = false;
    let knockDir = 0;

    if (obs.type === 'boulder') {
      const dx = racer.x - obs.mesh.position.x;
      if (Math.hypot(dx, racer.z - obs.z) < 2.0 && Math.abs(racer.y - obs.baseY) < 2.5) {
        hit = true;
        knockDir = dx >= 0 ? 1 : -1;
      }
    } else if (obs.type === 'bumper') {
      const dx = racer.x - obs.baseX;
      if (Math.hypot(dx, racer.z - obs.z) < 2.2 && Math.abs(racer.y - obs.baseY) < 2.5) {
        hit = true;
        knockDir = dx >= 0 ? 1.45 : -1.45; // เด้งออกข้างแรงพิเศษ!
      }
    } else if (obs.type === 'sweeper' && obs.bar) {
      const barX = obs.mesh.position.x;
      const dx = racer.x - barX;
      if (Math.abs(racer.z - obs.z) < 1.1 && Math.abs(dx) < 3.3 && racer.y < obs.baseY + 1.35 && racer.y > obs.baseY - 0.5) {
        hit = true;
        knockDir = dx >= 0 ? 1.2 : -1.2;
      }
    } else if (obs.type === 'hammer') {
      const dx = racer.x - obs.baseX;
      if (Math.abs(racer.z - obs.z) < 1.7 && Math.abs(dx) < 5.5 && Math.abs(racer.y - obs.baseY) < 2.0) {
        hit = true;
        knockDir = dx >= 0 ? 1.15 : -1.15;
      }
    } else if (obs.type === 'pendulum' && obs.fireBall) {
      const wp = new THREE.Vector3();
      obs.fireBall.getWorldPosition(wp);
      const dx = racer.x - wp.x;
      if (Math.hypot(dx, racer.z - wp.z) < 1.9 && Math.abs(racer.y - wp.y) < 2.2) {
        hit = true;
        knockDir = dx >= 0 ? 1.25 : -1.25;
      }
    }

    if (hit) {
      if (racer.giantTimer > 0) {
        // รถยักษ์บดขยี้สิ่งกีดขวางพังกระจุย + ได้เงินโบนัส!
        spawnExplosionEffect(obs.mesh.position.x, obs.baseY, obs.z, 0xfacc15, 18);
        obs.z += 9999; // ย้ายหลบชั่วคราว
        obs.mesh.visible = false;
        if (!racer.isAI) {
          GameState.save.money += 40;
          writeSaveData();
          updateMoneyDisplays();
          SoundFX.deliver(true);
          showToast(`💥 บดขยี้อุปสรรคกระจุย! รับโบนัส +$40`);
        }
      } else if (racer.phaseTimer > 0 || racer.shieldTimer > 0) {
        // บาเรีย / วาร์ป ป้องกันการชนได้สมบูรณ์
      } else {
        damageOrKillRacer(racer, 'ชนกับดักอุปสรรค!', knockDir, true);
      }
    }
  });

  // Auto-Lock-On
  if (racer.items.length > 0 && racer.items[0].isAttack) {
    racer.lockedTarget = findNearestTarget(racer);
  } else {
    racer.lockedTarget = null;
  }

  // Finish Delivery
  if (racer.z <= currentWorld.finishZ - 5) {
    let delivered = null;
    for (const h of currentWorld.finishHouses) {
      if (Math.hypot(racer.x - h.x, racer.z - h.z) < 4.6) {
        delivered = h;
        break;
      }
    }

    if (delivered) {
      if (delivered.key === racer.targetHouse.key) {
        racer.finished = true;
        const rank = racers.filter(r => r.finished).length;
        racer.finishRank = rank;

        const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty];
        const rankBonus = rank === 1 ? 85 : (rank === 2 ? 45 : 25);
        racer.earnedMoney = Math.round((racer.cargoCount * 24 + rankBonus) * diffCfg.rewardMult);

        if (!racer.isAI) {
          GameState.save.money += racer.earnedMoney;
          writeSaveData();
          updateMoneyDisplays();
          SoundFX.deliver(true);
        }
        checkStageComplete();
      } else {
        racer.z = currentWorld.finishZ - 2;
        racer.speed = 0;
        if (racer.cargoCount > 1) {
          racer.cargoCount--;
          rebuildCargoMeshes(racer.model.cargoAnchor, racer.cargoCount);
        }
        if (!racer.isAI) {
          SoundFX.deliver(false);
          const hLbl = getLang() !== 'en' ? racer.targetHouse.labelTh : racer.targetHouse.labelEn; showToast(getLang() !== 'en' ? `❌ ส่งผิดบ้าน! เป้าหมายคือ ${hLbl}` : `❌ Wrong house! Target is ${hLbl}`);
        }
      }
    } else if (racer.z < currentWorld.finishZ - 28) {
      racer.z = currentWorld.finishZ - 4;
    }
  }

  // Model Transform
  racer.model.root.position.set(racer.x, racer.y, racer.z);
  racer.model.root.rotation.z = -steer * 0.16;
  const targetPitch = racer.grounded ? Math.atan(racer.currentSlope || 0) : Math.max(-0.4, Math.min(0.4, racer.vy * 0.03));
  racer.model.root.rotation.x += (targetPitch - racer.model.root.rotation.x) * 0.25;
  racer.model.frontWheel.rotation.x -= racer.speed * dt * 1.8;
  racer.model.rearWheel.rotation.x -= racer.speed * dt * 1.8;
  racer.model.scarf.rotation.y = Math.sin(performance.now() * 0.015) * 0.35;
  racer.model.cargoAnchor.rotation.z = steer * 0.14 * racer.stackStability;
}

function updateWorldAndProjectiles(dt, elapsed) {
  if (currentWorld.liquidPlane) {
    currentWorld.liquidPlane.position.y = -10.5 + Math.sin(elapsed * 2.5) * 0.18;
  }

  // Moving platforms
  currentWorld.platforms.forEach(p => {
    if (p.movingAmp > 0) {
      const prevX = p.x;
      p.x = p.baseX + Math.sin(elapsed * p.movingSpeed + p.phase) * p.movingAmp;
      p.deltaX = p.x - prevX;
      p.mesh.position.x = p.x;
    }
  });

  if (currentWorld.windZones) {
    currentWorld.windZones.forEach(wz => {
      if (wz.blade) wz.blade.rotation.x += dt * 14;
    });
  }

  currentWorld.obstacles.forEach(obs => {
    const sm = obs.speedMult || 1;
    if (obs.type === 'boulder') {
      obs.mesh.position.x = obs.baseX + Math.sin(elapsed * 2.1 * sm + obs.phase) * 6.5;
      obs.mesh.rotation.z -= dt * 3.5 * sm;
    } else if (obs.type === 'sweeper') {
      obs.mesh.position.x = obs.baseX + Math.sin(elapsed * 2.4 * sm + obs.phase) * 5.2;
    } else if (obs.type === 'hammer') {
      obs.arm.rotation.y += dt * (2.2 + GameState.stageIndex * 0.55);
    } else if (obs.type === 'pendulum' && obs.pivot) {
      obs.pivot.rotation.z = Math.sin(elapsed * 2.6 * sm + obs.phase) * 0.75;
    }
  });

  currentWorld.cargoPickups.forEach(c => {
    if (c.active) c.mesh.rotation.y += dt * 2.2;
    else {
      c.respawnTimer -= dt;
      if (c.respawnTimer <= 0) { c.active = true; c.mesh.visible = true; }
    }
  });

  currentWorld.itemBoxes.forEach(b => {
    if (b.active) { b.mesh.rotation.y += dt * 3.0; b.mesh.rotation.x += dt * 1.5; }
    else {
      b.respawnTimer -= dt;
      if (b.respawnTimer <= 0) { b.active = true; b.mesh.visible = true; }
    }
  });

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      continue;
    }
    if (p.target && !p.target.finished) {
      const targetPos = new THREE.Vector3(p.target.x, p.target.y + 1.1, p.target.z);
      const dir = targetPos.clone().sub(p.mesh.position).normalize();
      p.mesh.position.addScaledVector(dir, p.speed * dt);
      if (p.mesh.position.distanceTo(targetPos) < 1.6) {
        p.target.stunTimer = 1.0;
        p.target.speed *= 0.35;
        p.target.vx = (Math.random() < 0.5 ? -1 : 1) * 16.0;
        p.target.vy = 4.8;
        if (p.target.cargoCount > 1) {
          p.target.cargoCount = Math.max(1, p.target.cargoCount - 2);
          rebuildCargoMeshes(p.target.model.cargoAnchor, p.target.cargoCount);
        }
        if (!p.target.isAI) {
          SoundFX.hit();
          showToast(`⚡ ${p.target.name} โดนไอเทมแกล้งเต็มๆ!`);
        }
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    } else {
      p.mesh.position.z -= p.speed * dt;
    }
  }

  for (let i = airRings.length - 1; i >= 0; i--) {
    const a = airRings[i];
    a.life -= dt;
    a.mesh.scale.addScalar(dt * 4.5);
    a.mesh.material.opacity = Math.max(0, a.life * 2);
    if (a.life <= 0) {
      scene.remove(a.mesh);
      airRings.splice(i, 1);
    }
  }

  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    const ep = explosionParticles[i];
    ep.life -= dt;
    ep.vy -= 26 * dt;
    ep.mesh.position.x += ep.vx * dt;
    ep.mesh.position.y += ep.vy * dt;
    ep.mesh.position.z += ep.vz * dt;
    ep.mesh.rotation.x += dt * 8;
    ep.mesh.rotation.y += dt * 8;
    if (ep.life <= 0) {
      scene.remove(ep.mesh);
      explosionParticles.splice(i, 1);
    }
  }
}

function checkStageComplete() {
  const humanPlayers = racers.filter(r => !r.isAI);
  if (humanPlayers.every(p => p.finished)) {
    GameState.screenMode = 'result';
    document.getElementById('lock-reticle-p1').style.display = 'none';
    document.getElementById('lock-reticle-p2').style.display = 'none';

    const details = document.getElementById('result-details');
    details.innerHTML = humanPlayers.map(p => `
      <div>
        <b>${p.name}</b> — อันดับ <b>#${p.finishRank}</b> |
        ส่งพัสดุ <b>${p.cargoCount} ชั้น</b> |
        รับเงิน <span style="color:#facc15;font-weight:900">+$${p.earnedMoney}</span>
      </div>
    `).join('');

    document.getElementById('result-overlay').classList.remove('hidden');
  }
}

function updatePlayerHUD(racer, prefix) {
  const kmh = Math.round(racer.speed * 3.4);
  document.getElementById(`${prefix}-speed`).textContent = kmh;
  const pct = Math.min(100, Math.round((kmh / racer.maxSpeedKmh) * 100));
  document.getElementById(`${prefix}-throttle-fill`).style.width = `${pct}%`;

  const hpEl = document.getElementById(`${prefix}-hp`);
  if (hpEl) {
    hpEl.textContent = racer.hp > 0 ? '❤️ 1-HIT' : '💀 DEAD';
  }

  const skillNameEl = document.getElementById(`${prefix}-skill-name`);
  const skillStatusEl = document.getElementById(`${prefix}-skill-status`);
  const skillFillEl = document.getElementById(`${prefix}-skill-fill`);
  if (skillNameEl && skillStatusEl && skillFillEl) {
    skillNameEl.textContent = `⚡ ${racer.skillName} [Q]`;
    if (racer.skillTimer <= 0) {
      skillStatusEl.textContent = 'READY!';
      skillStatusEl.className = 'skill-ready';
      skillFillEl.style.width = '100%';
    } else {
      skillStatusEl.textContent = `${racer.skillTimer.toFixed(1)}s`;
      skillStatusEl.className = '';
      const pctSkill = Math.max(0, Math.min(100, ((racer.skillCooldown - racer.skillTimer) / racer.skillCooldown) * 100));
      skillFillEl.style.width = `${pctSkill}%`;
    }
  }

  document.getElementById(`${prefix}-cargo`).textContent = racer.cargoCount;
  document.getElementById(`${prefix}-max-cargo`).textContent = racer.maxCargo;

  const progress = Math.max(0, Math.min(100, Math.round(((5 - racer.z) / (5 - currentWorld.finishZ)) * 100)));
  document.getElementById(`${prefix}-dist`).textContent = progress;

  const badge = document.getElementById(`${prefix}-target-house`);
  badge.textContent = getLang() !== 'en' ? racer.targetHouse.labelTh : racer.targetHouse.labelEn;
  badge.className = `target-badge ${racer.targetHouse.badgeClass}`;

  const slotEls = document.getElementById(`${prefix}-items`).children;
  for (let i = 0; i < 3; i++) {
    const item = racer.items[i];
    slotEls[i].textContent = item ? item.icon : (i + 1);
    slotEls[i].className = item ? (i === 0 ? 'slot active' : 'slot') : 'slot empty';
  }
}

function updateLockReticle(racer, camera, elId, viewportX, viewportW) {
  const el = document.getElementById(elId);
  if (GameState.screenMode !== 'race' || !racer || !racer.lockedTarget || racer.finished) {
    el.style.display = 'none';
    return;
  }
  const pos = new THREE.Vector3(racer.lockedTarget.x, racer.lockedTarget.y + 1.4, racer.lockedTarget.z);
  pos.project(camera);
  if (pos.z > 1) {
    el.style.display = 'none';
    return;
  }
  el.style.left = `${viewportX + ((pos.x + 1) / 2) * viewportW}px`;
  el.style.top = `${((-pos.y + 1) / 2) * window.innerHeight}px`;
  el.style.display = 'flex';
}

// ==========================================
// Main Render Loop (Menu Showroom OR Race)
// ==========================================
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const w = window.innerWidth;
  const h = window.innerHeight;

  if (GameState.screenMode === 'menu') {
    if (previewWorld) {
      // เล่นภาพฉาก 3D ของด่านที่เลือกแบบสดๆ (กล้องบินสำรวจ + อุปสรรคเคลื่อนไหวจริง)
      previewCamZ -= dt * 26;
      if (previewCamZ < previewWorld.finishZ + 40) previewCamZ = -12;

      const t = now / 1000;
      if (previewWorld.liquidPlane) {
        previewWorld.liquidPlane.position.y = -10.5 + Math.sin(t * 2.5) * 0.18;
      }
      previewWorld.platforms.forEach(p => {
        if (p.movingAmp > 0) {
          p.x = p.baseX + Math.sin(t * p.movingSpeed + p.phase) * p.movingAmp;
          p.mesh.position.x = p.x;
        }
      });
      previewWorld.obstacles.forEach(obs => {
        if (obs.type === 'boulder') {
          obs.mesh.position.x = obs.baseX + Math.sin(t * 2.1 + obs.phase) * 6.5;
          obs.mesh.rotation.z -= dt * 3.5;
        } else if (obs.type === 'hammer') {
          obs.arm.rotation.y += dt * 2.4;
        } else if (obs.type === 'pendulum' && obs.pivot) {
          obs.pivot.rotation.z = Math.sin(t * 2.6 + obs.phase) * 0.72;
        }
      });
      previewWorld.cargoPickups.forEach(c => { c.mesh.rotation.y += dt * 2.2; });
      previewWorld.itemBoxes.forEach(b => { b.mesh.rotation.y += dt * 3.0; });

      // หาความสูงพื้นใต้กล้องเพื่อให้กล้องบินตามทางชันและทางดิ่งได้พอดี
      let groundY = 0;
      let roadX = 0;
      for (const p of previewWorld.platforms) {
        if (previewCamZ >= p.zEnd && previewCamZ <= p.zStart) {
          const ratio = (p.zStart - previewCamZ) / Math.max(0.001, p.zStart - p.zEnd);
          groundY = p.yStart + (p.yEnd - p.yStart) * ratio;
          roadX = p.movingAmp > 0 ? p.x : (p.xStart + (p.xEnd - p.xStart) * ratio);
          break;
        }
      }
      cameraMenu.position.set(roadX + Math.sin(t * 0.45) * 4.5, groundY + 9.5, previewCamZ + 16);
      cameraMenu.lookAt(roadX, groundY + 1.5, previewCamZ - 26);
    } else {
      cameraMenu.position.set(4.2, 2.2, 4.8);
      cameraMenu.lookAt(0.3, 1.0, 0);
      if (menuScooter) {
        menuScooter.root.rotation.y += dt * 0.65;
        menuScooter.scarf.rotation.y = Math.sin(now * 0.008) * 0.25;
      }
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(scene, cameraMenu);
    return;
  }

  if (GameState.screenMode !== 'race' || !currentWorld) return;

  racers.forEach(r => updateRacer(r, dt));
  updateWorldAndProjectiles(dt, now / 1000);

  const p1 = racers[0];
  const useFov = GameState.save.settings.dynamicFov;

  if (GameState.playMode === 'online' && p1) {
    NetLobby.sendLocalState({
      x: p1.x, y: p1.y, z: p1.z, speed: p1.speed,
      cargoCount: p1.cargoCount, finished: p1.finished,
      finishRank: p1.finishRank, earnedMoney: p1.earnedMoney,
      rotZ: p1.model.root.rotation.z, rotX: p1.model.root.rotation.x
    });
  }

  if (GameState.playMode === '1p' || GameState.playMode === 'online') {
    updatePlayerHUD(p1, 'p1');
    MobilePadManager.updateActionSlotsHUD(p1);
    cameraP1.aspect = w / h;
    cameraP1.fov = useFov ? 62 + Math.min(18, p1.speed * 0.32) : 62;
    cameraP1.updateProjectionMatrix();
    cameraP1.position.lerp(new THREE.Vector3(p1.x * 0.75, p1.y + 6.2, p1.z + 11.5), 0.14);
    cameraP1.lookAt(p1.x, p1.y + 1.4, p1.z - 8);

    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(scene, cameraP1);
    updateLockReticle(p1, cameraP1, 'lock-reticle-p1', 0, w);
  } else {
    const p2 = racers[1];
    updatePlayerHUD(p1, 'p1');
    updatePlayerHUD(p2, 'p2');
    const halfW = Math.floor(w / 2);

    cameraP1.aspect = halfW / h;
    cameraP1.fov = useFov ? 62 + Math.min(16, p1.speed * 0.28) : 62;
    cameraP1.updateProjectionMatrix();
    cameraP1.position.lerp(new THREE.Vector3(p1.x * 0.75, p1.y + 6.2, p1.z + 11.5), 0.14);
    cameraP1.lookAt(p1.x, p1.y + 1.4, p1.z - 8);
    renderer.setViewport(0, 0, halfW, h);
    renderer.setScissor(0, 0, halfW, h);
    renderer.render(scene, cameraP1);
    updateLockReticle(p1, cameraP1, 'lock-reticle-p1', 0, halfW);

    cameraP2.aspect = halfW / h;
    cameraP2.fov = useFov ? 62 + Math.min(16, p2.speed * 0.28) : 62;
    cameraP2.updateProjectionMatrix();
    cameraP2.position.lerp(new THREE.Vector3(p2.x * 0.75, p2.y + 6.2, p2.z + 11.5), 0.14);
    cameraP2.lookAt(p2.x, p2.y + 1.4, p2.z - 8);
    renderer.setViewport(halfW, 0, halfW, h);
    renderer.setScissor(halfW, 0, halfW, h);
    renderer.render(scene, cameraP2);
    updateLockReticle(p2, cameraP2, 'lock-reticle-p2', halfW, halfW);
  }
}

// ==========================================
// UI Event Bindings
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  initThree();
  MobilePadManager.init();
  applyLanguageUI();
  updateMoneyDisplays();
  renderVehicleShop();
  renderGarageUpgrades();

  // Left Sidebar Navigation Switching (Pop-out on click, toggleable & closable)
  const navItems = document.querySelectorAll('.nav-item');
  const panelPlay = document.getElementById('panel-play');
  const panelMultiplayer = document.getElementById('panel-multiplayer');
  const panelGarage = document.getElementById('panel-garage');
  const panelOptions = document.getElementById('panel-options');
  let activeMenuKey = null;

  function closeAllMenuPanels() {
    activeMenuKey = null;
    navItems.forEach(n => n.classList.remove('active'));
    panelPlay.classList.add('hidden');
    panelMultiplayer.classList.add('hidden');
    panelGarage.classList.add('hidden');
    panelOptions.classList.add('hidden');
    restoreMenuShowroom();
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const target = item.dataset.panel;

      // กดซ้ำปุ่มเดิม = พับหน้าต่างเก็บ
      if (activeMenuKey === target) {
        closeAllMenuPanels();
        return;
      }

      activeMenuKey = target;
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      panelPlay.classList.add('hidden');
      panelMultiplayer.classList.add('hidden');
      panelGarage.classList.add('hidden');
      panelOptions.classList.add('hidden');

      if (target === 'singleplayer') {
        GameState.playMode = '1p';
        panelPlay.classList.remove('hidden');
        showLiveStagePreview(GameState.stageIndex);
      } else if (target === 'multiplayer') {
        GameState.playMode = 'online';
        NetLobby.initDiscovery();
        NetLobby.renderRoomList();
        panelMultiplayer.classList.remove('hidden');
        restoreMenuShowroom();
      } else if (target === 'garage') {
        restoreMenuShowroom();
        renderVehicleShop();
        renderGarageUpgrades();
        panelGarage.classList.remove('hidden');
      } else if (target === 'options') {
        restoreMenuShowroom();
        panelOptions.classList.remove('hidden');
      }
    });
  });

  document.querySelectorAll('.panel-close-btn').forEach(btn => {
    btn.addEventListener('click', closeAllMenuPanels);
  });



  // Garage Sub-Tabs (Vehicle Shop vs Upgrades)
  document.getElementById('garage-tab-vehicles').addEventListener('click', () => {
    document.getElementById('garage-tab-vehicles').classList.add('active');
    document.getElementById('garage-tab-upgrades').classList.remove('active');
    document.getElementById('garage-view-vehicles').classList.remove('hidden');
    document.getElementById('garage-view-upgrades').classList.add('hidden');
    renderVehicleShop();
  });

  document.getElementById('garage-tab-upgrades').addEventListener('click', () => {
    document.getElementById('garage-tab-upgrades').classList.add('active');
    document.getElementById('garage-tab-vehicles').classList.remove('active');
    document.getElementById('garage-view-upgrades').classList.remove('hidden');
    document.getElementById('garage-view-vehicles').classList.add('hidden');
    renderGarageUpgrades();
  });

  // Multiplayer Lobby UI Bindings
  let mpSelectedStage = 0;
  document.querySelectorAll('.mp-track-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.mp-track-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      mpSelectedStage = parseInt(card.dataset.stage, 10);
      showLiveStagePreview(mpSelectedStage);
    });
  });

  document.getElementById('mp-tab-browse').addEventListener('click', () => {
    document.getElementById('mp-tab-browse').classList.add('active');
    document.getElementById('mp-tab-create').classList.remove('active');
    document.getElementById('mp-view-browse').classList.remove('hidden');
    document.getElementById('mp-view-create').classList.add('hidden');
    document.getElementById('mp-view-lobby').classList.add('hidden');
    NetLobby.renderRoomList();
  });

  document.getElementById('mp-tab-create').addEventListener('click', () => {
    document.getElementById('mp-tab-create').classList.add('active');
    document.getElementById('mp-tab-browse').classList.remove('active');
    document.getElementById('mp-view-create').classList.remove('hidden');
    document.getElementById('mp-view-browse').classList.add('hidden');
    document.getElementById('mp-view-lobby').classList.add('hidden');
    showLiveStagePreview(mpSelectedStage);
  });

  document.getElementById('btn-mp-refresh').addEventListener('click', () => {
    if (NetLobby.bc) NetLobby.bc.postMessage({ type: 'WHO_IS_THERE' });
    NetLobby.renderRoomList();
  });

  document.getElementById('btn-mp-create-confirm').addEventListener('click', () => {
    SoundFX.init();
    NetLobby.createRoom({
      name: document.getElementById('mp-create-name').value,
      password: document.getElementById('mp-create-pass').value,
      stageIndex: mpSelectedStage,
      difficulty: document.getElementById('mp-create-diff')?.value || 'normal'
    });
  });

  document.getElementById('btn-mp-direct-join').addEventListener('click', () => {
    SoundFX.init();
    NetLobby.joinRoom(
      document.getElementById('mp-join-code-input').value,
      document.getElementById('mp-join-pass-input').value
    );
  });

  document.getElementById('btn-copy-room-id').addEventListener('click', () => {
    const code = document.getElementById('lobby-room-id').textContent;
    navigator.clipboard?.writeText(code);
    const btn = document.getElementById('btn-copy-room-id');
    btn.textContent = 'คัดลอกแล้ว!';
    setTimeout(() => (btn.textContent = 'คัดลอก'), 1500);
  });

  document.getElementById('btn-lobby-leave').addEventListener('click', () => {
    NetLobby.leaveRoom();
  });

  document.getElementById('btn-lobby-start').addEventListener('click', () => {
    NetLobby.hostStartRace();
  });

  // Track & Difficulty Cards
  document.querySelectorAll('#panel-play .track-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#panel-play .track-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      GameState.stageIndex = parseInt(card.dataset.stage, 10);
      showLiveStagePreview(GameState.stageIndex);
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      GameState.difficulty = btn.dataset.diff;
    });
  });

  // Launch & Return Buttons
  document.getElementById('btn-launch-race').addEventListener('click', () => {
    SoundFX.init();
    startStage(GameState.stageIndex);
  });

  document.getElementById('btn-pause-hud').addEventListener('click', returnToMainMenu);
  document.getElementById('btn-result-menu').addEventListener('click', returnToMainMenu);
  document.getElementById('btn-next-stage').addEventListener('click', () => {
    startStage((GameState.stageIndex + 1) % STAGE_CONFIGS.length);
  });

  // Color Swatches
  document.querySelectorAll('.swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      GameState.save.color = sw.dataset.color;
      writeSaveData();
      rebuildMenuScooter();
    });
  });

  // Options Controls Sync
  const optLanguage = document.getElementById('opt-language');
  const optTouchMode = document.getElementById('opt-touch-mode');
  const optQuality = document.getElementById('opt-quality');
  const optShadows = document.getElementById('opt-shadows');
  const optFog = document.getElementById('opt-fog');
  const optFov = document.getElementById('opt-fov');
  const optSound = document.getElementById('opt-sound');

  if (optLanguage) {
    optLanguage.value = GameState.save.settings.language || 'th';
    optLanguage.addEventListener('change', () => {
      GameState.save.settings.language = optLanguage.value;
      writeSaveData();
      applyLanguageUI();
    });
  }
  if (optTouchMode) {
    optTouchMode.value = GameState.save.settings.touchMode || 'auto';
    optTouchMode.addEventListener('change', () => {
      GameState.save.settings.touchMode = optTouchMode.value;
      writeSaveData();
      MobilePadManager.syncVisibility();
    });
  }

  optQuality.value = GameState.save.settings.quality;
  optShadows.checked = GameState.save.settings.shadows;
  optFog.checked = GameState.save.settings.fog;
  optFov.checked = GameState.save.settings.dynamicFov;
  optSound.checked = GameState.save.settings.sound;

  optQuality.addEventListener('change', () => {
    GameState.save.settings.quality = optQuality.value;
    writeSaveData();
    applyGraphicsSettings();
  });
  optShadows.addEventListener('change', () => {
    GameState.save.settings.shadows = optShadows.checked;
    writeSaveData();
    applyGraphicsSettings();
  });
  optFog.addEventListener('change', () => {
    GameState.save.settings.fog = optFog.checked;
    writeSaveData();
    applyGraphicsSettings();
  });
  optFov.addEventListener('change', () => {
    GameState.save.settings.dynamicFov = optFov.checked;
    writeSaveData();
  });
  optSound.addEventListener('change', () => {
    GameState.save.settings.sound = optSound.checked;
    writeSaveData();
  });

  // Keyboard Controls
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Escape' && GameState.screenMode === 'race') {
      returnToMainMenu();
      return;
    }
    if (GameState.screenMode !== 'race') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (racers[0]) triggerJump(racers[0]);
    }
    if (e.code === 'KeyQ' || e.code === 'ShiftLeft') {
      if (racers[0]) triggerVehicleSkill(racers[0]);
    }
    if (e.code === 'KeyE' || e.code === 'KeyF') {
      if (racers[0]) useRacerItem(racers[0]);
    }
    if (GameState.playMode === '2p' && racers[1]) {
      if (e.code === 'ShiftRight' || e.code === 'Enter') {
        e.preventDefault();
        triggerJump(racers[1]);
      }
      if (e.code === 'KeyM' || e.code === 'Slash') {
        useRacerItem(racers[1]);
      }
    }
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
  });

  // Mobile Right Action Buttons (Jump, Skill Slot, Item Slot)
  const bindActionTap = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    const trigger = e => {
      e.preventDefault();
      el.classList.add('pressed');
      fn();
    };
    const release = e => {
      e.preventDefault();
      el.classList.remove('pressed');
    };
    el.addEventListener('touchstart', trigger, { passive: false });
    el.addEventListener('touchend', release);
    el.addEventListener('touchcancel', release);
    el.addEventListener('mousedown', trigger);
    el.addEventListener('mouseup', release);
  };

  bindActionTap('touch-jump', () => { if (racers[0]) triggerJump(racers[0]); });
  bindActionTap('touch-skill', () => { if (racers[0]) triggerVehicleSkill(racers[0]); });
  bindActionTap('touch-item', () => { if (racers[0]) useRacerItem(racers[0]); });

  requestAnimationFrame(animate);
});
