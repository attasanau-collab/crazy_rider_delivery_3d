// ==========================================
// main.js - Interactive 360° Menu Showroom + 3s Hold-to-Glide + Race Engine (Bug-Free & Enhanced)
// ==========================================

let scene, renderer, cameraMenu, cameraP1, cameraP2, dirLight;
let menuShowroomGroup = null;
let menuScooter = null;
let menuTurntableRotY = 0.55;
let menuIsDragging = false;
let menuLastDragX = 0;

let currentWorld = null;
let racers = [];
let projectiles = [];
let airRings = [];
let explosionParticles = [];
let lastTime = performance.now();

let raceCountdownTimer = 0;
let lastCountdownInt = 0;
let cameraShakeTimer = 0;
let cameraShakeIntensity = 0;
let pickupComboCount = 0;
let pickupComboTimer = 0;

const keys = {};
const touchState = { left: false, right: false, gas: false, brake: false, joyX: 0, joyY: 0, jumpHeld: false };

const SABOTAGE_ITEMS = [
  { id: 'homing_ball', icon: '💣', nameKey: 'item_homing', isAttack: true },
  { id: 'shock_bolt', icon: '⚡', nameKey: 'item_shock', isAttack: true },
  { id: 'turbo', icon: '🚀', nameKey: 'item_turbo', isAttack: false }
];

function updateMoneyDisplays() {
  const m = GameState.save.money;
  document.getElementById('menu-money').textContent = m;
  document.getElementById('hud-money').textContent = m;
  const gm = document.getElementById('garage-money');
  if (gm) gm.textContent = m;
}

function showToast(text) {
  const el = document.getElementById('toast-msg');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function triggerCameraShake(intensity = 0.45, duration = 0.28) {
  cameraShakeIntensity = Math.max(cameraShakeIntensity, intensity);
  cameraShakeTimer = Math.max(cameraShakeTimer, duration);
}

function triggerHitFlash() {
  const flash = document.getElementById('screen-flash-fx');
  if (!flash) return;
  flash.classList.remove('hidden');
  clearTimeout(flash._timer);
  flash._timer = setTimeout(() => flash.classList.add('hidden'), 220);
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
// Initialize Three.js & Interactive 360° Menu Showroom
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

  const startMenuDrag = (clientX) => {
    if (GameState.screenMode !== 'menu' || previewWorld) return;
    menuIsDragging = true;
    menuLastDragX = clientX;
  };
  const moveMenuDrag = (clientX) => {
    if (!menuIsDragging || GameState.screenMode !== 'menu') return;
    const dx = clientX - menuLastDragX;
    menuLastDragX = clientX;
    menuTurntableRotY += dx * 0.013;
  };
  const endMenuDrag = () => {
    menuIsDragging = false;
  };

  container.addEventListener('mousedown', e => startMenuDrag(e.clientX));
  window.addEventListener('mousemove', e => moveMenuDrag(e.clientX));
  window.addEventListener('mouseup', endMenuDrag);

  container.addEventListener('touchstart', e => {
    if (e.touches.length > 0) startMenuDrag(e.touches[0].clientX);
  }, { passive: true });
  container.addEventListener('touchmove', e => {
    if (e.touches.length > 0) moveMenuDrag(e.touches[0].clientX);
  }, { passive: true });
  container.addEventListener('touchend', endMenuDrag);

  buildMenuShowroom();
  applyGraphicsSettings();

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    cameraMenu.aspect = window.innerWidth / window.innerHeight;
    cameraMenu.updateProjectionMatrix();
  });
}

function buildMenuShowroom() {
  if (menuShowroomGroup) scene.remove(menuShowroomGroup);

  scene.background = new THREE.Color(0x0b1120);
  if (GameState.save.settings.fog) {
    scene.fog = new THREE.FogExp2(0x0b1120, 0.032);
  }

  menuShowroomGroup = new THREE.Group();
  scene.add(menuShowroomGroup);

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
  if (previewStageIndex === stageIdx && previewWorld) return;

  previewStageIndex = stageIdx;
  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
  }

  previewWorld = buildStageWorld(scene, stageIdx);
  previewCamZ = 0;
  applyGraphicsSettings();
}

function exitLiveStagePreview() {
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
  }
  previewStageIndex = -1;
  buildMenuShowroom();
  applyGraphicsSettings();
}

function rebuildMenuScooter() {
  if (!menuShowroomGroup) return;
  if (menuScooter) menuShowroomGroup.remove(menuScooter.root);

  menuScooter = createScooterRiderModel({
    bodyColor: GameState.save.color,
    vehicleType: GameState.save.selectedVehicle,
    character: GameState.save.character,
    upgrades: GameState.save.upgrades
  });
  menuScooter.root.position.set(1.4, 0.22, 0);
  menuScooter.root.rotation.y = menuTurntableRotY;
  const specs = GameState.getPlayerSpecs();
  rebuildCargoMeshes(menuScooter.cargoAnchor, Math.min(5, specs.maxCargo));
  menuShowroomGroup.add(menuScooter.root);
}

// ==========================================
// UI Drawer Navigation & Garage Wiring
// ==========================================
function setupMenuUI() {
  const navItems = document.querySelectorAll('.nav-item');
  const panels = {
    play: document.getElementById('panel-play'),
    multiplayer: document.getElementById('panel-multiplayer'),
    options: document.getElementById('panel-options')
  };

  function openPanel(key) {
    if (key === 'garage') {
      exitLiveStagePreview();
      GarageSystem.open();
      return;
    }

    const targetPanel = key === 'singleplayer' ? panels.play : panels[key];
    const clickedBtn = document.querySelector(`.nav-item[data-panel="${key}"]`);
    const isAlreadyOpen = targetPanel && !targetPanel.classList.contains('hidden') && clickedBtn?.classList.contains('active');

    navItems.forEach(n => n.classList.remove('active'));
    Object.values(panels).forEach(p => { if (p) p.classList.add('hidden'); });

    if (isAlreadyOpen) {
      exitLiveStagePreview();
      return;
    }

    if (clickedBtn) clickedBtn.classList.add('active');

    if (key === 'singleplayer') {
      GameState.playMode = '1p';
      panels.play.classList.remove('hidden');
      showLiveStagePreview(GameState.stageIndex);
    } else if (key === 'multiplayer') {
      panels.multiplayer.classList.remove('hidden');
      NetLobby.initDiscovery();
      NetLobby.renderRoomList();
      showLiveStagePreview(GameState.stageIndex);
    } else if (key === 'options') {
      exitLiveStagePreview();
      panels.options.classList.remove('hidden');
    }
  }

  navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      SoundFX.pickup();
      openPanel(btn.dataset.panel);
    });
  });

  document.querySelectorAll('.panel-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      SoundFX.pickup();
      navItems.forEach(n => n.classList.remove('active'));
      Object.values(panels).forEach(p => { if (p) p.classList.add('hidden'); });
      exitLiveStagePreview();
    });
  });

  // Dedicated Garage Page Wiring
  document.getElementById('btn-garage-back')?.addEventListener('click', () => {
    SoundFX.pickup();
    GarageSystem.close();
  });

  const gTabs = {
    vehicles: { btn: document.getElementById('garage-tab-vehicles'), view: document.getElementById('garage-view-vehicles') },
    character: { btn: document.getElementById('garage-tab-character'), view: document.getElementById('garage-view-character') },
    upgrades: { btn: document.getElementById('garage-tab-upgrades'), view: document.getElementById('garage-view-upgrades') }
  };

  Object.keys(gTabs).forEach(tabKey => {
    gTabs[tabKey].btn?.addEventListener('click', () => {
      SoundFX.pickup();
      Object.values(gTabs).forEach(tObj => {
        tObj.btn?.classList.remove('active');
        tObj.view?.classList.add('hidden');
      });
      gTabs[tabKey].btn?.classList.add('active');
      gTabs[tabKey].view?.classList.remove('hidden');
    });
  });

  // Stage cards (Singleplayer)
  document.querySelectorAll('#panel-play .track-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#panel-play .track-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      GameState.stageIndex = parseInt(card.dataset.stage, 10);
      SoundFX.pickup();
      showLiveStagePreview(GameState.stageIndex);
    });
  });

  // Stage cards (Multiplayer Create Room)
  let mpSelectedStage = 0;
  document.querySelectorAll('.mp-track-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.mp-track-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      mpSelectedStage = parseInt(card.dataset.stage, 10);
      SoundFX.pickup();
      showLiveStagePreview(mpSelectedStage);
    });
  });

  // Multiplayer Tabs & Room Actions
  const tabBrowse = document.getElementById('mp-tab-browse');
  const tabCreate = document.getElementById('mp-tab-create');
  const viewBrowse = document.getElementById('mp-view-browse');
  const viewCreate = document.getElementById('mp-view-create');

  tabBrowse.addEventListener('click', () => {
    tabBrowse.classList.add('active');
    tabCreate.classList.remove('active');
    viewBrowse.classList.remove('hidden');
    viewCreate.classList.add('hidden');
    NetLobby.renderRoomList();
  });

  tabCreate.addEventListener('click', () => {
    tabCreate.classList.add('active');
    tabBrowse.classList.remove('active');
    viewCreate.classList.remove('hidden');
    viewBrowse.classList.add('hidden');
    showLiveStagePreview(mpSelectedStage);
  });

  document.getElementById('btn-mp-refresh').addEventListener('click', () => {
    NetLobby.initDiscovery();
    if (NetLobby.bc) NetLobby.bc.postMessage({ type: 'WHO_IS_THERE' });
    NetLobby.renderRoomList();
    showToast('🔄 รีเฟรชรายชื่อห้องแล้ว');
  });

  document.getElementById('btn-mp-direct-join').addEventListener('click', () => {
    const code = document.getElementById('mp-join-code-input').value;
    const pass = document.getElementById('mp-join-pass-input').value;
    NetLobby.joinRoom(code, pass);
  });

  document.getElementById('btn-mp-create-confirm').addEventListener('click', () => {
    const rName = document.getElementById('mp-create-name').value;
    const rPass = document.getElementById('mp-create-pass').value;
    const rDiff = document.getElementById('mp-create-diff').value || 'normal';
    NetLobby.createRoom({ name: rName, password: rPass, stageIndex: mpSelectedStage, difficulty: rDiff });
    SoundFX.deliver(true);
  });

  document.getElementById('btn-copy-room-id').addEventListener('click', () => {
    const code = document.getElementById('lobby-room-id').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(code);
    showToast(`📋 คัดลอกรหัสห้อง ${code} แล้ว! ส่งให้เพื่อนได้เลย`);
  });

  document.getElementById('btn-lobby-leave').addEventListener('click', () => {
    NetLobby.leaveRoom();
  });

  document.getElementById('btn-lobby-start').addEventListener('click', () => {
    NetLobby.hostStartRace();
  });

  // Difficulty buttons
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      GameState.difficulty = btn.dataset.diff;
      SoundFX.pickup();
    });
  });

  // Color swatches
  document.querySelectorAll('#garage-view-upgrades .swatch').forEach(sw => {
    if (sw.dataset.color === GameState.save.color) sw.classList.add('active');
    sw.addEventListener('click', () => {
      document.querySelectorAll('#garage-view-upgrades .swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      GameState.save.color = sw.dataset.color;
      writeSaveData();
      GarageSystem.rebuildPreviewModel();
      rebuildMenuScooter();
      SoundFX.pickup();
    });
  });

  // Options bindings
  const s = GameState.save.settings;
  const optLang = document.getElementById('opt-language');
  const optTouch = document.getElementById('opt-touch-mode');
  const optQual = document.getElementById('opt-quality');
  const optShad = document.getElementById('opt-shadows');
  const optFog = document.getElementById('opt-fog');
  const optFov = document.getElementById('opt-fov');
  const optSound = document.getElementById('opt-sound');

  if (optLang) optLang.value = s.language || 'th';
  if (optTouch) optTouch.value = s.touchMode || 'auto';
  optQual.value = s.quality;
  optShad.checked = s.shadows;
  optFog.checked = s.fog;
  optFov.checked = s.dynamicFov;
  optSound.checked = s.sound;

  if (optLang) {
    optLang.addEventListener('change', () => {
      s.language = optLang.value;
      writeSaveData();
      applyLanguageUI();
      SoundFX.pickup();
    });
  }

  if (optTouch) {
    optTouch.addEventListener('change', () => {
      s.touchMode = optTouch.value;
      writeSaveData();
      MobilePadManager.syncVisibility();
      SoundFX.pickup();
    });
  }

  [optQual, optShad, optFog, optFov, optSound].forEach(el => {
    el.addEventListener('change', () => {
      s.quality = optQual.value;
      s.shadows = optShad.checked;
      s.fog = optFog.checked;
      s.dynamicFov = optFov.checked;
      s.sound = optSound.checked;
      writeSaveData();
      applyGraphicsSettings();
      SoundFX.pickup();
    });
  });

  document.getElementById('btn-launch-race').addEventListener('click', () => {
    MobilePadManager.enterFullscreenAndLandscape();
    startRace(GameState.stageIndex);
  });

  document.getElementById('btn-pause-hud').addEventListener('click', returnToMainMenu);
  document.getElementById('btn-result-menu').addEventListener('click', returnToMainMenu);
  document.getElementById('btn-next-stage').addEventListener('click', () => {
    const nextIdx = (GameState.stageIndex + 1) % STAGE_CONFIGS.length;
    startRace(nextIdx);
  });

  updateMoneyDisplays();
  applyLanguageUI();
}

function returnToMainMenu() {
  GameState.screenMode = 'menu';
  clearRaceObjects();
  document.getElementById('hud-layer').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('garage-page').classList.add('hidden');
  document.getElementById('speed-lines-fx')?.classList.add('hidden');
  document.getElementById('countdown-banner')?.classList.add('hidden');
  document.getElementById('split-divider').style.display = 'none';
  document.getElementById('lock-reticle-p1').style.display = 'none';
  document.getElementById('lock-reticle-p2').style.display = 'none';
  document.getElementById('main-menu-shell').classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.glass-panel').forEach(p => p.classList.add('hidden'));

  exitLiveStagePreview();
  MobilePadManager.syncVisibility();
  updateMoneyDisplays();
}

// ==========================================
// Racer Class (Double Jump + Hold 2nd Jump to Glide 3s + Bike Skills)
// ==========================================
class Racer {
  constructor(opts) {
    this.id = opts.id;
    this.name = opts.name;
    this.isPlayer = opts.isPlayer;
    this.playerIndex = opts.playerIndex || 0;
    this.isRemote = !!opts.isRemote;
    this.remotePeerId = opts.remotePeerId || null;
    this.specs = opts.specs;

    this.x = opts.startX;
    this.y = 0;
    this.z = 8;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.grounded = true;
    this.jumpCount = 0;
    this.maxJumps = 2;

    this.canFly = !!opts.specs.canFly;
    this.maxGlideTime = 3.0;
    this.glideFuel = this.canFly ? 3.0 : 0;
    this.isGliding = false;
    this.isHoldingJump = false;

    this.hp = 1;
    this.maxHp = 1;
    this.deadTimer = 0;
    this.invulnTimer = 0;

    this.cargo = 2;
    this.stackTiltX = 0;
    this.stackTiltZ = 0;
    this.targetHouse = HOUSE_TYPES[Math.floor(Math.random() * HOUSE_TYPES.length)];

    this.items = [];
    this.lockedTarget = null;
    this.boostTimer = 0;
    this.stunTimer = 0;
    this.finished = false;
    this.finishOrder = 99;
    this.deliveredCorrectly = false;
    this.rewardEarned = 0;

    this.skillCooldown = opts.specs.skillCooldown || 7.0;
    this.skillTimer = 0;
    this.skillActiveTimer = 0;
    this.activeSkillMode = null;
    this.giantScale = 1.0;

    this.aiTargetLane = opts.startX;
    this.aiDecisionTimer = 0;

    this.model = createScooterRiderModel({
      bodyColor: opts.color,
      vehicleType: opts.specs.vehicleType || 'scooter',
      character: opts.character,
      upgrades: opts.upgrades
    });
    this.model.root.position.set(this.x, this.y, this.z);
    scene.add(this.model.root);
    rebuildCargoMeshes(this.model.cargoAnchor, this.cargo);
  }

  releaseJumpHold() {
    this.isHoldingJump = false;
    if (this.isGliding) {
      this.isGliding = false;
    }
  }

  jump(holdPressed = false) {
    if (this.stunTimer > 0 || this.finished || this.deadTimer > 0) return;

    if (holdPressed) {
      this.isHoldingJump = true;
    }

    if (this.grounded) {
      this.vy = 13.0;
      this.grounded = false;
      this.jumpCount = 1;
      if (this.isPlayer) SoundFX.jump(false);
    } else if (this.jumpCount < this.maxJumps) {
      this.vy = 13.5;
      this.jumpCount = 2;
      spawnAirRing(this.x, this.y + 0.2, this.z);
      if (this.isPlayer) {
        SoundFX.jump(true);
        if (this.canFly && this.glideFuel > 0.1) {
          showToast(getLang() !== 'en' ? '🪂 กดค้างเพื่อกางปีกร่อนบิน 3 วิ!' : '🪂 HOLD JUMP TO GLIDE (3s)!');
        }
      }
    }
  }

  activateSkill() {
    if (this.finished || this.deadTimer > 0 || this.stunTimer > 0 || this.skillTimer > 0) return;

    const vType = this.specs.vehicleType || 'scooter';
    this.skillTimer = this.skillCooldown;

    if (this.isPlayer) {
      SoundFX.skill();
      triggerCameraShake(0.35, 0.22);
      showToast(`⚡ ${this.specs.skillName}!`);
    }

    if (vType === 'dirtbike') {
      this.vy = 16.5;
      this.grounded = false;
      this.jumpCount = 2;
      this.skillActiveTimer = 2.6;
      this.activeSkillMode = 'magnet';
      spawnAirRing(this.x, this.y + 0.3, this.z);
    } else if (vType === 'superbike' || vType === 'starship_omega') {
      this.skillActiveTimer = 2.4;
      this.activeSkillMode = 'warp';
      this.boostTimer = Math.max(this.boostTimer, 2.4);
      if (vType === 'starship_omega') {
        this.glideFuel = this.maxGlideTime;
      }
    } else if (vType === 'hovertrike') {
      this.skillActiveTimer = 3.0;
      this.activeSkillMode = 'aegis';
      this.glideFuel = this.maxGlideTime;
      spawnAirRing(this.x, this.y + 0.5, this.z);
      racers.forEach(other => {
        if (other !== this && !other.finished && other.deadTimer <= 0) {
          if (Math.hypot(other.x - this.x, other.z - this.z) < 15) {
            other.stunTimer = 1.2;
            other.speed *= 0.45;
          }
        }
      });
    } else if (vType === 'monster') {
      this.skillActiveTimer = 3.5;
      this.activeSkillMode = 'giant';
      this.boostTimer = Math.max(this.boostTimer, 3.0);
    } else if (vType === 'aero_glider' || vType === 'jet_interceptor' || vType === 'mecha_dragon') {
      this.skillActiveTimer = 3.0;
      this.activeSkillMode = 'rush';
      this.boostTimer = Math.max(this.boostTimer, 2.8);
      this.glideFuel = this.maxGlideTime;
      this.vy = Math.max(this.vy, 11.0);
      this.grounded = false;
      this.jumpCount = 2;
      this.isHoldingJump = true;
    } else {
      this.skillActiveTimer = 2.5;
      this.activeSkillMode = 'rush';
      this.boostTimer = Math.max(this.boostTimer, 2.5);
    }
  }

  addCargo(amount = 1) {
    const prev = this.cargo;
    this.cargo = Math.min(this.specs.maxCargo, this.cargo + amount);
    if (this.cargo !== prev) {
      rebuildCargoMeshes(this.model.cargoAnchor, this.cargo);
    }
  }

  dropCargo(amount = 1) {
    if (this.cargo <= 0) return;
    this.cargo = Math.max(0, this.cargo - amount);
    rebuildCargoMeshes(this.model.cargoAnchor, this.cargo);
  }

  addItem(item) {
    if (this.items.length < 3) {
      this.items.push(item);
      if (this.isPlayer) SoundFX.pickup();
    }
  }

  useItem() {
    if (this.items.length === 0 || this.finished || this.deadTimer > 0) return;
    const item = this.items.shift();

    if (item.id === 'turbo') {
      this.boostTimer = 2.4;
      if (this.isPlayer) {
        SoundFX.boost();
        triggerCameraShake(0.35, 0.2);
        showToast(getLang() !== 'en' ? '🚀 ไนตรัสเทอร์โบทำงาน!' : '🚀 NITRO TURBO ACTIVATED!');
      }
      return;
    }

    const target = this.lockedTarget || findBestTargetFor(this);
    if (this.isPlayer) SoundFX.shoot();
    spawnProjectile(this, target, item.id);
    if (this.isPlayer) {
      showToast(target
        ? (getLang() !== 'en' ? `🎯 ยิง ${t(item.nameKey)} ใส่ ${target.name}!` : `🎯 Fired ${t(item.nameKey)} at ${target.name}!`)
        : (getLang() !== 'en' ? `🔥 ยิง ${t(item.nameKey)} ไปข้างหน้า!` : `🔥 Fired ${t(item.nameKey)} ahead!`));
    }
  }

  takeDamage(reason = '💥 ชนสิ่งกีดขวาง!') {
    if (this.invulnTimer > 0 || this.deadTimer > 0 || this.finished) return;

    if (this.activeSkillMode === 'warp' || this.activeSkillMode === 'aegis' || this.activeSkillMode === 'rush') {
      if (this.isPlayer) showToast('🛡️ เกราะสกิลป้องกันการชนไว้ได้!');
      this.invulnTimer = 0.5;
      return;
    }

    this.hp = 0;
    this.deadTimer = 2.0;
    this.isGliding = false;
    this.isHoldingJump = false;
    this.speed = 0;
    this.vx = 0;
    this.dropCargo(2);
    spawnExplosion(this.x, this.y + 1.0, this.z);

    if (this.isPlayer) {
      SoundFX.explosion();
      triggerCameraShake(0.85, 0.45);
      triggerHitFlash();
      const banner = document.getElementById('wasted-banner');
      document.getElementById('wasted-sub').textContent = `${reason} กำลังกู้ซากรถใน 2 วินาที...`;
      banner.classList.remove('hidden');
    }
  }

  respawnAtSafeTrack() {
    this.hp = 1;
    this.deadTimer = 0;
    this.invulnTimer = 2.4;
    this.isGliding = false;
    this.isHoldingJump = false;
    if (this.canFly) this.glideFuel = this.maxGlideTime;
    this.vy = 0;
    this.vx = 0;
    this.speed = 14;
    this.stunTimer = 0;

    let bestPlat = currentWorld.platforms[0];
    for (const p of currentWorld.platforms) {
      if (this.z <= p.zStart + 2 && this.z >= p.zEnd - 2) {
        bestPlat = p;
        break;
      }
    }
    this.x = bestPlat.x;
    this.y = bestPlat.yStart + 1.8;
    if (this.z < bestPlat.zEnd + 4) this.z = bestPlat.zStart - 3;

    if (this.isPlayer) {
      document.getElementById('wasted-banner').classList.add('hidden');
      showToast('🔧 กู้ซากรถเรียบร้อย! ซิ่งต่อเลย!');
    }
  }

  update(dt) {
    if (this.deadTimer > 0) {
      this.deadTimer -= dt;
      this.model.root.visible = Math.floor(this.deadTimer * 12) % 2 === 0;
      if (this.deadTimer <= 0) {
        this.model.root.visible = true;
        this.respawnAtSafeTrack();
      }
      return;
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer -= dt;
      this.model.root.visible = Math.floor(this.invulnTimer * 16) % 2 === 0;
      if (this.invulnTimer <= 0) this.model.root.visible = true;
    }

    if (this.skillTimer > 0) this.skillTimer = Math.max(0, this.skillTimer - dt);
    if (this.skillActiveTimer > 0) {
      this.skillActiveTimer -= dt;
      if (this.skillActiveTimer <= 0) this.activeSkillMode = null;
    }

    const targetGiant = this.activeSkillMode === 'giant' ? 1.55 : 1.0;
    this.giantScale += (targetGiant - this.giantScale) * Math.min(1, dt * 8);
    this.model.root.scale.setScalar(this.giantScale);
    this.model.shieldBubble.visible =
      this.activeSkillMode === 'aegis' || this.activeSkillMode === 'rush' || this.activeSkillMode === 'warp';
    if (this.model.shieldBubble.visible) {
      this.model.shieldBubble.rotation.y += dt * 3.5;
    }

    if (this.activeSkillMode === 'magnet') {
      currentWorld.cargoPickups.forEach(cp => {
        if (cp.active && Math.hypot(cp.mesh.position.x - this.x, cp.mesh.position.z - this.z) < 16) {
          cp.mesh.position.x += (this.x - cp.mesh.position.x) * dt * 7;
          cp.mesh.position.z += (this.z - cp.mesh.position.z) * dt * 7;
        }
      });
    }

    if (this.isRemote) {
      this.model.root.position.set(this.x, this.y, this.z);
      if (this.model.frontWheel) this.model.frontWheel.rotation.x -= this.speed * dt * 0.4;
      if (this.model.rearWheel) this.model.rearWheel.rotation.x -= this.speed * dt * 0.4;
      return;
    }

    if (this.boostTimer > 0) this.boostTimer -= dt;
    if (this.stunTimer > 0) this.stunTimer -= dt;

    // เปลวไฟเทอร์โบท้ายรถ
    if (this.model.turboFlame) {
      const showFlame = this.boostTimer > 0 || this.activeSkillMode === 'rush' || this.activeSkillMode === 'warp';
      this.model.turboFlame.visible = showFlame;
      if (showFlame) {
        this.model.turboFlame.scale.set(1, 0.8 + Math.random() * 0.65, 1);
      }
    }

    let throttle = 0;
    let steer = 0;

    if (this.finished) {
      throttle = 0;
      this.speed *= 0.94;
    } else if (this.isPlayer) {
      if (this.playerIndex === 0) {
        const joyThrottle = touchState.joyY < -0.15 ? Math.min(1, Math.abs(touchState.joyY) * 1.25) : 0;
        const joyBrake = touchState.joyY > 0.35 ? -0.6 : 0;

        if (keys['KeyW'] || touchState.gas) throttle = 1;
        else if (joyThrottle > 0) throttle = joyThrottle;
        else if (keys['KeyS'] || touchState.brake) throttle = -0.6;
        else if (joyBrake < 0) throttle = joyBrake;

        if (Math.abs(touchState.joyX) > 0.14) {
          steer = Math.max(-1, Math.min(1, touchState.joyX * 1.2));
        } else {
          if (keys['KeyA'] || touchState.left) steer -= 1;
          if (keys['KeyD'] || touchState.right) steer += 1;
        }
      } else {
        if (keys['ArrowUp']) throttle = 1;
        if (keys['ArrowDown']) throttle = -0.6;
        if (keys['ArrowLeft']) steer -= 1;
        if (keys['ArrowRight']) steer += 1;
      }
    } else {
      const aiCtrl = this.computeAIControls(dt);
      throttle = aiCtrl.throttle;
      steer = aiCtrl.steer;
    }

    const maxBaseUnits = this.specs.maxSpeedKmh / 3.2;
    const activeMult = this.boostTimer > 0 ? this.specs.boostMult : 1.0;
    const stunMult = this.stunTimer > 0 ? 0.45 : 1.0;
    const targetMaxSpeed = maxBaseUnits * activeMult * stunMult;

    if (throttle > 0) {
      this.speed += this.specs.accelRate * throttle * dt;
    } else if (throttle < 0) {
      this.speed += this.specs.accelRate * 1.35 * throttle * dt;
    } else {
      this.speed -= 14 * dt;
    }
    this.speed = Math.max(0, Math.min(targetMaxSpeed, this.speed));

    const steerForce = steer * this.specs.turnSpeed * 5.2;
    this.vx += (steerForce - this.vx) * Math.min(1, dt * 10);

    for (const wz of currentWorld.windZones) {
      if (this.z <= wz.zStart && this.z >= wz.zEnd && Math.abs(this.y - wz.y) < 5) {
        this.vx += wz.dirX * wz.force * dt * 1.8;
      }
    }

    this.x += this.vx * dt;
    this.z -= this.speed * dt;

    // 3-Second Hold-to-Glide Flight System
    const wantsToGlide =
      this.canFly &&
      !this.grounded &&
      this.jumpCount >= 2 &&
      this.isHoldingJump &&
      this.glideFuel > 0 &&
      this.vy <= 1.5;

    if (wantsToGlide) {
      this.isGliding = true;
      this.glideFuel = Math.max(0, this.glideFuel - dt);
      this.vy = Math.max(this.vy, -1.6);
      if (this.glideFuel <= 0) {
        this.isGliding = false;
      }
    } else {
      this.isGliding = false;
      this.vy -= 30 * dt;
    }

    if (this.model.gliderWings) {
      const targetWingX = this.isGliding ? 1.0 : 0.25;
      const targetWingZ = this.isGliding ? 1.0 : 0.4;
      this.model.gliderWings.scale.x += (targetWingX - this.model.gliderWings.scale.x) * Math.min(1, dt * 14);
      this.model.gliderWings.scale.z += (targetWingZ - this.model.gliderWings.scale.z) * Math.min(1, dt * 14);
    }

    this.y += this.vy * dt;

    this.resolvePlatformCollision(dt);

    if (this.y < -9.5) {
      this.takeDamage('🌊 ตกเหวลงน้ำ!');
      return;
    }

    const swayFactor = this.specs.stackStability * 0.032;
    this.stackTiltX += (-this.vx * swayFactor - this.stackTiltX) * Math.min(1, dt * 8);
    this.stackTiltZ += (this.speed * 0.004 - this.stackTiltZ) * Math.min(1, dt * 6);
    this.model.cargoAnchor.rotation.z = this.stackTiltX;
    this.model.cargoAnchor.rotation.x = this.stackTiltZ;

    if (Math.abs(this.stackTiltX) > 0.52 && this.cargo > 0) {
      this.dropCargo(1);
      this.stackTiltX *= 0.35;
      if (this.isPlayer) showToast(getLang() !== 'en' ? '⚠️ เลี้ยวแรงเกินไป พัสดุร่วง 1 กล่อง!' : '⚠️ Sharp turn! Dropped 1 parcel!');
    }

    this.model.root.position.set(this.x, this.y, this.z);
    this.model.root.rotation.z = -this.vx * 0.035;
    this.model.root.rotation.y = -this.vx * 0.015;
    this.model.root.rotation.x = this.isGliding ? 0.08 : 0;

    const wheelSpin = this.speed * dt * 2.2;
    if (this.model.frontWheel) this.model.frontWheel.rotation.x -= wheelSpin;
    if (this.model.rearWheel) this.model.rearWheel.rotation.x -= wheelSpin;
    this.model.scarf.rotation.y = Math.sin(performance.now() * 0.018) * 0.28;

    this.checkEnvironmentInteractions();

    if (!this.finished && this.z <= currentWorld.finishZ) {
      this.completeDelivery();
    }
  }

  resolvePlatformCollision(dt) {
    let landed = false;

    for (const plat of currentWorld.platforms) {
      if (this.z <= plat.zStart + 0.6 && this.z >= plat.zEnd - 0.6) {
        const ratio = Math.max(0, Math.min(1, (plat.zStart - this.z) / (plat.zStart - plat.zEnd)));
        const surfaceY = plat.yStart + (plat.yEnd - plat.yStart) * ratio;
        const centerX = plat.xStart + (plat.xEnd - plat.xStart) * ratio + (plat.x - plat.baseX);
        const halfW = plat.w / 2;

        if (Math.abs(this.x - centerX) <= halfW + 0.35) {
          if (this.y <= surfaceY + 0.35 && this.y >= surfaceY - 1.6 && this.vy <= 2.5) {
            this.y = surfaceY;
            this.vy = 0;
            this.grounded = true;
            this.jumpCount = 0;
            this.isGliding = false;
            if (this.canFly) {
              this.glideFuel = Math.min(this.maxGlideTime, this.glideFuel + dt * 2.5);
            }
            if (plat.deltaX) this.x += plat.deltaX;
            landed = true;
            break;
          }
        }
      }
    }

    if (!landed && this.vy < -1.0) {
      this.grounded = false;
    }
  }

  checkEnvironmentInteractions() {
    for (const bp of currentWorld.boostPads) {
      if (Math.hypot(this.x - bp.x, this.z - bp.z) < bp.radius && Math.abs(this.y - bp.y) < 2.2) {
        if (this.boostTimer < 1.2) {
          this.boostTimer = 1.8;
          if (this.isPlayer) {
            SoundFX.boost();
            triggerCameraShake(0.25, 0.15);
          }
        }
      }
    }

    for (const sp of currentWorld.bouncePads) {
      if (Math.hypot(this.x - sp.x, this.z - sp.z) < sp.radius && Math.abs(this.y - sp.y) < 2.0) {
        if (this.vy < 12) {
          this.vy = 22.5;
          this.grounded = false;
          this.jumpCount = 1;
          spawnAirRing(sp.x, sp.y + 0.4, sp.z);
          if (this.isPlayer) {
            SoundFX.bounce();
            showToast('🟡 แท่นสปริงดีดทะยานฟ้า!');
          }
        }
      }
    }

    for (const cp of currentWorld.cargoPickups) {
      if (cp.active && Math.hypot(this.x - cp.mesh.position.x, this.z - cp.mesh.position.z) < 2.2 && Math.abs(this.y - cp.mesh.position.y) < 2.4) {
        cp.active = false;
        cp.respawnTimer = 6.5;
        cp.mesh.visible = false;
        this.addCargo(1);
        if (this.isPlayer) {
          SoundFX.pickup();
          pickupComboCount += 1;
          pickupComboTimer = 4.5;
          if (pickupComboCount >= 2) {
            showToast(`🔥 เก็บพัสดุต่อเนื่อง x${pickupComboCount}!`);
          }
        }
      }
    }

    for (const ib of currentWorld.itemBoxes) {
      if (ib.active && Math.hypot(this.x - ib.mesh.position.x, this.z - ib.mesh.position.z) < 2.3 && Math.abs(this.y - ib.mesh.position.y) < 2.4) {
        ib.active = false;
        ib.respawnTimer = 6.0;
        ib.mesh.visible = false;
        const randItem = SABOTAGE_ITEMS[Math.floor(Math.random() * SABOTAGE_ITEMS.length)];
        this.addItem(randItem);
      }
    }

    for (const obs of currentWorld.obstacles) {
      let hit = false;
      let label = '💥 ชนสิ่งกีดขวาง!';

      if (obs.type === 'boulder') {
        const d = Math.hypot(this.x - obs.mesh.position.x, this.z - obs.z);
        if (d < 2.0 && Math.abs(this.y - obs.baseY) < 2.2) {
          hit = true;
          label = '🪨 โดนลูกหินยักษ์ทับ!';
        }
      } else if (obs.type === 'sweeper') {
        if (Math.abs(this.z - obs.z) < 1.2 && Math.abs(this.y - obs.baseY) < 1.6) {
          const angle = obs.mesh.rotation.y;
          const localX = Math.cos(angle) * (this.x - obs.baseX) - Math.sin(angle) * (this.z - obs.z);
          if (Math.abs(localX) < 3.4) {
            hit = true;
            label = '🚧 โดนไม้กั้นหมุนฟาด!';
          }
        }
      } else if (obs.type === 'bumper') {
        if (Math.hypot(this.x - obs.baseX, this.z - obs.z) < 2.1 && Math.abs(this.y - obs.baseY) < 2.3) {
          hit = true;
          label = '⚡ ชนเสาไฟฟ้าช็อต!';
        }
      } else if (obs.type === 'hammer') {
        if (Math.abs(this.z - obs.z) < 1.3 && Math.abs(this.y - obs.baseY) < 2.0) {
          const angle = obs.mesh.rotation.y;
          const localX = Math.cos(angle) * (this.x - obs.baseX) - Math.sin(angle) * (this.z - obs.z);
          if (Math.abs(localX) < 5.3) {
            hit = true;
            label = '🔨 โดนค้อนยักษ์เหวี่ยงฟาด!';
          }
        }
      } else if (obs.type === 'pendulum' && obs.fireBall) {
        const ballWorldPos = new THREE.Vector3();
        obs.fireBall.getWorldPosition(ballWorldPos);
        if (Math.hypot(this.x - ballWorldPos.x, this.z - ballWorldPos.z) < 1.9 && Math.abs(this.y - ballWorldPos.y) < 2.2) {
          hit = true;
          label = '🔥 โดนลูกตุ้มเพลิงกระแทก!';
        }
      }

      if (hit) {
        if (this.activeSkillMode === 'giant') {
          obs.mesh.visible = false;
          obs.z = 99999;
          if (this.isPlayer) {
            GameState.save.money += 30;
            updateMoneyDisplays();
            triggerCameraShake(0.4, 0.25);
            showToast('🦖 ชนสิ่งกีดขวางพังกระจุย +$30!');
          }
        } else {
          this.takeDamage(label);
          break;
        }
      }
    }
  }

  computeAIControls(dt) {
    this.aiDecisionTimer -= dt;
    const diff = DIFFICULTY_CONFIG[GameState.difficulty] || DIFFICULTY_CONFIG.normal;

    if (this.aiDecisionTimer <= 0) {
      this.aiDecisionTimer = 0.22;

      if (this.z < currentWorld.finishZ + 55) {
        this.aiTargetLane = currentWorld.finishX + this.targetHouse.x;
      } else {
        let currentPlat = null;
        for (const p of currentWorld.platforms) {
          if (this.z <= p.zStart + 5 && this.z >= p.zEnd - 5) {
            currentPlat = p;
            break;
          }
        }
        const safeCenter = currentPlat ? currentPlat.x : 0;
        const safeHalfW = currentPlat ? Math.max(2.0, currentPlat.w / 2 - 1.8) : 4.2;

        let desiredX = safeCenter + (Math.random() - 0.5) * safeHalfW * 1.4;

        for (const obs of currentWorld.obstacles) {
          if (obs.z < this.z && obs.z > this.z - 28) {
            if (Math.abs(obs.baseX - desiredX) < 3.5) {
              desiredX = obs.baseX > safeCenter ? safeCenter - safeHalfW * 0.75 : safeCenter + safeHalfW * 0.75;
              if (this.grounded && Math.random() < 0.75) this.jump(true);
            }
          }
        }
        this.aiTargetLane = Math.max(safeCenter - safeHalfW, Math.min(safeCenter + safeHalfW, desiredX));
      }

      if (this.items.length > 0 && Math.random() < diff.aiAggro * 0.4) {
        this.useItem();
      }
      if (this.skillTimer <= 0 && Math.random() < diff.aiAggro * 0.22) {
        this.activateSkill();
      }
    }

    for (const p of currentWorld.platforms) {
      if (this.z <= p.zEnd + 4.8 && this.z >= p.zEnd - 1.5 && this.grounded) {
        this.jump(true);
      }
    }

    const dx = this.aiTargetLane - this.x;
    const steer = Math.max(-1, Math.min(1, dx * 0.45));
    return { throttle: 1, steer };
  }

  completeDelivery() {
    this.finished = true;
    const finishedCount = racers.filter(r => r.finished).length;
    this.finishOrder = finishedCount;

    let closestHouse = currentWorld.finishHouses[0];
    let bestDist = Infinity;
    for (const h of currentWorld.finishHouses) {
      const d = Math.abs(this.x - h.x);
      if (d < bestDist) {
        bestDist = d;
        closestHouse = h;
      }
    }

    this.deliveredCorrectly = (closestHouse.key === this.targetHouse.key) && this.cargo > 0;

    if (this.isPlayer) {
      const diffMult = DIFFICULTY_CONFIG[GameState.difficulty].rewardMult;
      const placeBonus = this.finishOrder === 1 ? 120 : (this.finishOrder === 2 ? 60 : 25);
      const cargoBonus = this.cargo * 35;

      const stageMult = 1 + (GameState.stageIndex || 0) * 0.15;
      if (this.deliveredCorrectly) {
        this.rewardEarned = Math.round((placeBonus + cargoBonus) * diffMult * stageMult);
        SoundFX.deliver(true);
      } else {
        this.rewardEarned = Math.round(placeBonus * 0.35 * stageMult);
        SoundFX.deliver(false);
      }

      if (this.playerIndex === 0) {
        GameState.save.money += this.rewardEarned;
        writeSaveData();
        updateMoneyDisplays();
      }

      const humanPlayers = racers.filter(r => r.isPlayer && !r.isRemote);
      if (humanPlayers.every(p => p.finished)) {
        setTimeout(showStageResultModal, 900);
      }
    }
  }
}

function findBestTargetFor(shooter) {
  let best = null;
  let bestScore = Infinity;

  for (const r of racers) {
    if (r === shooter || r.finished || r.deadTimer > 0) continue;
    const dz = shooter.z - r.z;
    if (dz > 2 && dz < 75) {
      const lateral = Math.abs(r.x - shooter.x);
      const score = dz + lateral * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }
  }
  return best;
}

function spawnProjectile(owner, target, itemType) {
  const color = itemType === 'shock_bolt' ? 0x38bdf8 : 0xff2d55;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color })
  );
  mesh.position.set(owner.x, owner.y + 1.2, owner.z - 1.4);
  scene.add(mesh);

  projectiles.push({
    mesh,
    owner,
    target,
    itemType,
    x: owner.x,
    y: owner.y + 1.2,
    z: owner.z - 1.4,
    life: 3.2
  });
}

function spawnAirRing(x, y, z) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, y, z);
  scene.add(ring);
  airRings.push({ mesh: ring, life: 0.45 });
}

function spawnExplosion(x, y, z) {
  const colors = [0xff3b30, 0xfacc15, 0xf97316, 0xffffff];
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.38),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
    );
    p.position.set(x, y, z);
    scene.add(p);
    explosionParticles.push({
      mesh: p,
      vx: (Math.random() - 0.5) * 18,
      vy: Math.random() * 14 + 4,
      vz: (Math.random() - 0.5) * 18,
      life: 0.85
    });
  }
}

function updateProjectilesAndFX(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;

    if (p.target && !p.target.finished && p.target.deadTimer <= 0) {
      const dx = p.target.x - p.x;
      const dy = (p.target.y + 1.0) - p.y;
      const dz = p.target.z - p.z;
      const dist = Math.max(0.1, Math.hypot(dx, dy, dz));
      const speed = 58;
      p.x += (dx / dist) * speed * dt;
      p.y += (dy / dist) * speed * dt;
      p.z += (dz / dist) * speed * dt;
    } else {
      p.z -= 62 * dt;
    }

    p.mesh.position.set(p.x, p.y, p.z);

    let hitRacer = null;
    for (const r of racers) {
      if (r === p.owner || r.finished || r.deadTimer > 0) continue;
      if (Math.hypot(r.x - p.x, r.z - p.z) < 1.8 && Math.abs((r.y + 1) - p.y) < 2.0) {
        hitRacer = r;
        break;
      }
    }

    if (hitRacer) {
      hitRacer.takeDamage(p.itemType === 'shock_bolt' ? '⚡ โดนสายฟ้าช็อตระเบิด!' : '💣 โดนระเบิดติดตามเต็มๆ!');
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      continue;
    }

    if (p.life <= 0) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  for (let i = airRings.length - 1; i >= 0; i--) {
    const r = airRings[i];
    r.life -= dt;
    r.mesh.scale.addScalar(dt * 5.5);
    r.mesh.material.opacity = Math.max(0, r.life * 2);
    if (r.life <= 0) {
      scene.remove(r.mesh);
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

// ==========================================
// Start Race & Online Multiplayer Sync
// ==========================================
function clearRaceObjects() {
  if (currentWorld) {
    scene.remove(currentWorld.worldGroup);
    currentWorld = null;
  }
  racers.forEach(r => scene.remove(r.model.root));
  racers = [];
  projectiles.forEach(p => scene.remove(p.mesh));
  projectiles = [];
  airRings.forEach(r => scene.remove(r.mesh));
  airRings = [];
  explosionParticles.forEach(ep => scene.remove(ep.mesh));
  explosionParticles = [];
}

function triggerRaceCountdown() {
  raceCountdownTimer = 2.6;
  lastCountdownInt = 4;
  const cdEl = document.getElementById('countdown-banner');
  if (cdEl) {
    cdEl.classList.remove('hidden');
    cdEl.textContent = '3';
  }
}

function startRace(stageIndex) {
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  clearRaceObjects();

  GameState.stageIndex = stageIndex;
  GameState.screenMode = 'race';
  pickupComboCount = 0;
  pickupComboTimer = 0;

  document.getElementById('main-menu-shell').classList.add('hidden');
  document.getElementById('garage-page').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('wasted-banner').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');
  MobilePadManager.syncVisibility();

  currentWorld = buildStageWorld(scene, stageIndex);
  applyGraphicsSettings();

  const isTh = getLang() !== 'en';
  document.getElementById('hud-stage-title').textContent = isTh
    ? currentWorld.config.name
    : currentWorld.config.nameEn;
  const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty] || DIFFICULTY_CONFIG.normal;
  document.getElementById('hud-diff-badge').textContent = isTh ? diffCfg.labelTh : diffCfg.labelEn;

  const is2P = GameState.playMode === '2p';
  document.getElementById('hud-p2').classList.toggle('hidden', !is2P);
  document.getElementById('split-divider').style.display = is2P ? 'block' : 'none';

  const p1Specs = GameState.getPlayerSpecs();
  const p1 = new Racer({
    id: 'p1',
    name: isTh ? 'ไรเดอร์ 01' : 'RIDER 01',
    isPlayer: true,
    playerIndex: 0,
    startX: is2P ? -3.0 : -3.2,
    color: GameState.save.color,
    character: GameState.save.character,
    upgrades: GameState.save.upgrades,
    specs: p1Specs
  });
  racers.push(p1);

  const botColors = ['#007aff', '#34c759', '#af52de', '#f97316'];
  const botVehicles = ['dirtbike', 'superbike', 'aero_glider', 'hovertrike'];
  const botNames = ['บอทสายฟ้า', 'บอทนักบิด', 'บอทเทอร์โบ'];
  const botCount = diffCfg.botCount || 3;
  const laneOffsets = [-1.0, 1.4, 3.6];

  for (let i = 0; i < botCount; i++) {
    const bVehId = botVehicles[i % botVehicles.length];
    const bVehMeta = VEHICLE_CATALOG.find(v => v.id === bVehId) || VEHICLE_CATALOG[0];
    racers.push(new Racer({
      id: `bot_${i}`,
      name: isTh ? (botNames[i] || `บอท 0${i + 1}`) : `BOT 0${i + 1}`,
      isPlayer: false,
      startX: laneOffsets[i % laneOffsets.length],
      color: botColors[i % botColors.length],
      upgrades: { engine: 2, accel: 2, handling: 2, rack: 2 },
      specs: {
        vehicleType: bVehId,
        canFly: !!bVehMeta.canFly,
        skillCooldown: 8.5,
        maxSpeedKmh: diffCfg.aiTopSpeedBase + i * 5,
        accelRate: 25 * diffCfg.aiSpeedMult,
        boostMult: 1.24,
        turnSpeed: 2.3,
        stackStability: 0.45,
        maxCargo: 8
      }
    }));
  }

  setupPlayerHUDStatic();
  triggerRaceCountdown();
}

function launchOnlineMultiplayerRace(roomData, myPeerId) {
  if (previewWorld) {
    scene.remove(previewWorld.worldGroup);
    previewWorld = null;
    previewStageIndex = -1;
  }
  if (menuShowroomGroup) {
    scene.remove(menuShowroomGroup);
    menuShowroomGroup = null;
  }
  clearRaceObjects();

  GameState.playMode = 'online';
  GameState.stageIndex = roomData.stageIndex || 0;
  GameState.difficulty = roomData.difficulty || 'normal';
  GameState.screenMode = 'race';
  pickupComboCount = 0;
  pickupComboTimer = 0;

  document.getElementById('main-menu-shell').classList.add('hidden');
  document.getElementById('garage-page').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('wasted-banner').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');
  document.getElementById('hud-p2').classList.add('hidden');
  document.getElementById('split-divider').style.display = 'none';
  MobilePadManager.syncVisibility();

  currentWorld = buildStageWorld(scene, GameState.stageIndex);
  applyGraphicsSettings();

  const isTh = getLang() !== 'en';
  const diffCfg = DIFFICULTY_CONFIG[GameState.difficulty] || DIFFICULTY_CONFIG.normal;
  document.getElementById('hud-stage-title').textContent = `${isTh ? currentWorld.config.name : currentWorld.config.nameEn} (ONLINE)`;
  document.getElementById('hud-diff-badge').textContent = `${roomData.players.length}P + ${diffCfg.botCount} AI`;

  const lanes = [-3.6, -1.2, 1.2, 3.6];
  roomData.players.forEach((pInfo, idx) => {
    const isMe = pInfo.id === myPeerId;
    const vehMeta = VEHICLE_CATALOG.find(v => v.id === pInfo.vehicleType) || VEHICLE_CATALOG[0];
    const specs = isMe ? GameState.getPlayerSpecs() : {
      vehicleType: vehMeta.id,
      canFly: !!vehMeta.canFly,
      skillCooldown: vehMeta.skillCooldown,
      maxSpeedKmh: 115,
      accelRate: 28,
      boostMult: 1.3,
      turnSpeed: 2.5,
      stackStability: 0.6,
      maxCargo: 10
    };

    racers.push(new Racer({
      id: pInfo.id,
      name: pInfo.name,
      isPlayer: isMe,
      isRemote: !isMe,
      remotePeerId: pInfo.id,
      playerIndex: 0,
      startX: lanes[idx % lanes.length],
      color: pInfo.color,
      character: pInfo.character,
      upgrades: pInfo.upgrades,
      specs
    }));
  });

  const botColors = ['#007aff', '#34c759', '#af52de'];
  const botVehicles = ['dirtbike', 'superbike', 'aero_glider'];
  const botNames = ['บอทสายฟ้า', 'บอทนักบิด', 'บอทเทอร์โบ'];
  for (let i = 0; i < diffCfg.botCount; i++) {
    const bVehId = botVehicles[i % botVehicles.length];
    const bVehMeta = VEHICLE_CATALOG.find(v => v.id === bVehId) || VEHICLE_CATALOG[0];
    racers.push(new Racer({
      id: `online_bot_${i}`,
      name: isTh ? botNames[i] : `AI BOT 0${i + 1}`,
      isPlayer: false,
      startX: lanes[(roomData.players.length + i) % lanes.length],
      color: botColors[i % botColors.length],
      upgrades: { engine: 2, accel: 2, handling: 2, rack: 2 },
      specs: {
        vehicleType: bVehId,
        canFly: !!bVehMeta.canFly,
        skillCooldown: 8.5,
        maxSpeedKmh: diffCfg.aiTopSpeedBase + i * 5,
        accelRate: 25 * diffCfg.aiSpeedMult,
        boostMult: 1.24,
        turnSpeed: 2.3,
        stackStability: 0.45,
        maxCargo: 8
      }
    }));
  }

  setupPlayerHUDStatic();
  triggerRaceCountdown();
}

function applyRemoteRacerState(peerId, st) {
  if (GameState.screenMode !== 'race') return;
  const r = racers.find(item => item.remotePeerId === peerId);
  if (!r || !st) return;
  r.x = st.x;
  r.y = st.y;
  r.z = st.z;
  r.speed = st.speed || 0;
  if (typeof st.cargo === 'number' && st.cargo !== r.cargo) {
    r.cargo = st.cargo;
    rebuildCargoMeshes(r.model.cargoAnchor, r.cargo);
  }
}

function setupPlayerHUDStatic() {
  const isTh = getLang() !== 'en';
  const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
  if (p1) {
    const badge = document.getElementById('p1-target-house');
    badge.textContent = isTh ? p1.targetHouse.labelTh : p1.targetHouse.labelEn;
    badge.className = `target-badge ${p1.targetHouse.badgeClass}`;
    document.getElementById('p1-max-cargo').textContent = p1.specs.maxCargo;
    document.getElementById('p1-skill-name').textContent = `⚡ ${p1.specs.skillName} [Q]`;
    document.getElementById('p1-glide-wrap').classList.toggle('hidden', !p1.canFly);
  }
}

function updateHUD() {
  if (GameState.screenMode !== 'race') return;
  const isTh = getLang() !== 'en';

  const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
  if (p1) {
    const kmh = Math.round(p1.speed * 3.2);
    document.getElementById('p1-speed').textContent = kmh;
    document.getElementById('p1-cargo').textContent = p1.cargo;
    const pct = Math.min(100, Math.max(0, Math.round(((8 - p1.z) / (8 - currentWorld.finishZ)) * 100)));
    document.getElementById('p1-dist').textContent = pct;
    document.getElementById('p1-throttle-fill').style.width = `${Math.min(100, Math.round((kmh / p1.specs.maxSpeedKmh) * 100))}%`;

    // Speed Lines FX เมื่อวิ่งเร็วจัดหรือติดเทอร์โบ
    const speedLinesEl = document.getElementById('speed-lines-fx');
    if (speedLinesEl) {
      const isHighSpeed = kmh >= p1.specs.maxSpeedKmh * 0.94 || p1.boostTimer > 0 || p1.activeSkillMode === 'warp';
      speedLinesEl.classList.toggle('hidden', !isHighSpeed);
    }

    // Rank Badge
    const sorted = [...racers].sort((a, b) => a.z - b.z);
    const rank = sorted.indexOf(p1) + 1;
    const rankEl = document.getElementById('hud-rank-badge');
    if (rankEl) {
      rankEl.textContent = isTh ? `อันดับ #${rank}/${racers.length}` : `RANK #${rank}/${racers.length}`;
    }

    // Combo Badge
    const comboEl = document.getElementById('hud-combo-badge');
    if (comboEl) {
      if (pickupComboCount >= 2 && pickupComboTimer > 0) {
        comboEl.classList.remove('hidden');
        comboEl.textContent = `🔥 COMBO x${pickupComboCount}`;
      } else {
        comboEl.classList.add('hidden');
      }
    }

    // Minimap Dots
    const dotsBox = document.getElementById('minimap-dots');
    if (dotsBox && currentWorld) {
      dotsBox.innerHTML = '';
      racers.forEach(r => {
        const rPct = Math.min(100, Math.max(0, ((8 - r.z) / (8 - currentWorld.finishZ)) * 100));
        const dot = document.createElement('div');
        dot.className = `minimap-dot ${r === p1 ? 'player' : ''}`;
        dot.style.left = `${rPct}%`;
        if (r !== p1) dot.style.background = '#38bdf8';
        dotsBox.appendChild(dot);
      });
    }

    if (p1.canFly) {
      const gPct = Math.round((p1.glideFuel / p1.maxGlideTime) * 100);
      document.getElementById('p1-glide-fill').style.width = `${gPct}%`;
      document.getElementById('p1-glide-status').textContent = `${p1.glideFuel.toFixed(1)}s`;
      const jumpBtn = document.getElementById('touch-jump');
      if (jumpBtn) jumpBtn.classList.toggle('gliding-active', p1.isGliding);
    }

    const skillFill = document.getElementById('p1-skill-fill');
    const skillStatus = document.getElementById('p1-skill-status');
    if (p1.skillTimer <= 0) {
      skillFill.style.width = '100%';
      skillStatus.textContent = t('ready');
      skillStatus.className = 'skill-ready';
    } else {
      const readyPct = Math.round(((p1.skillCooldown - p1.skillTimer) / p1.skillCooldown) * 100);
      skillFill.style.width = `${readyPct}%`;
      skillStatus.textContent = `${p1.skillTimer.toFixed(1)}s`;
      skillStatus.className = '';
    }

    renderItemSlots('p1-items', p1.items);
    updateLockReticle('lock-reticle-p1', p1, cameraP1, 0, window.innerWidth);
    MobilePadManager.updateActionSlotsHUD(p1);
  }
}

function renderItemSlots(containerId, items) {
  const box = document.getElementById(containerId);
  box.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const slot = document.createElement('div');
    if (items[i]) {
      slot.className = 'slot active';
      slot.textContent = items[i].icon;
    } else {
      slot.className = 'slot empty';
      slot.textContent = i + 1;
    }
    box.appendChild(slot);
  }
}

function updateLockReticle(elId, racer, cam, viewX, viewW) {
  const el = document.getElementById(elId);
  if (!racer || racer.finished || racer.deadTimer > 0) {
    el.style.display = 'none';
    return;
  }

  const hasAttackItem = racer.items.some(it => it.isAttack);
  if (!hasAttackItem) {
    racer.lockedTarget = null;
    el.style.display = 'none';
    return;
  }

  const target = findBestTargetFor(racer);
  racer.lockedTarget = target;
  if (!target) {
    el.style.display = 'none';
    return;
  }

  const pos = new THREE.Vector3(target.x, target.y + 1.4, target.z);
  pos.project(cam);

  if (pos.z > 1) {
    el.style.display = 'none';
    return;
  }

  const screenX = viewX + (pos.x * 0.5 + 0.5) * viewW;
  const screenY = (-pos.y * 0.5 + 0.5) * window.innerHeight;
  el.style.display = 'flex';
  el.style.left = `${screenX}px`;
  el.style.top = `${screenY}px`;
}

function showStageResultModal() {
  if (GameState.screenMode === 'result') return;
  GameState.screenMode = 'result';
  MobilePadManager.syncVisibility();
  document.getElementById('speed-lines-fx')?.classList.add('hidden');
  document.getElementById('hud-layer').classList.add('hidden');
  document.getElementById('result-overlay').classList.remove('hidden');

  const isTh = getLang() !== 'en';
  const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
  const titleEl = document.getElementById('result-title');
  const detailsEl = document.getElementById('result-details');

  if (p1.deliveredCorrectly) {
    titleEl.textContent = isTh
      ? `🎉 ส่งสำเร็จที่ ${p1.targetHouse.labelTh}!`
      : `🎉 DELIVERED TO ${p1.targetHouse.labelEn}!`;
  } else {
    titleEl.textContent = isTh
      ? `❌ ส่งผิดหลัง! (เป้าหมายคือ ${p1.targetHouse.labelTh})`
      : `❌ WRONG HOUSE! (TARGET: ${p1.targetHouse.labelEn})`;
  }

  detailsEl.innerHTML = `
    <div>${isTh ? 'อันดับที่เข้าเส้นชัย' : 'Finish Rank'}: <b>#${p1.finishOrder}</b></div>
    <div>${isTh ? 'พัสดุที่เหลือรอด' : 'Parcels Surviving'}: <b>${p1.cargo} ${isTh ? 'กล่อง' : 'boxes'}</b></div>
    <div>${isTh ? 'เงินรางวัลที่ได้รับ' : 'Cash Earned'}: <b style="color:#facc15">+$${p1.rewardEarned}</b></div>
  `;
}

// ==========================================
// Input Handling
// ==========================================
function setupInputs() {
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (GameState.screenMode !== 'race' || raceCountdownTimer > 0) return;

    const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
    if (!p1) return;

    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      p1.jump(true);
    }
    if (e.code === 'KeyE' && !e.repeat) p1.useItem();
    if (e.code === 'KeyQ' && !e.repeat) p1.activateSkill();
    if (e.code === 'Escape') returnToMainMenu();
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'Space') {
      const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
      if (p1) p1.releaseJumpHold();
    }
  });

  const bindTap = (id, onDown, onUp = null) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', e => {
      e.preventDefault();
      el.classList.add('pressed');
      if (raceCountdownTimer <= 0) onDown();
    }, { passive: false });
    el.addEventListener('touchend', e => {
      e.preventDefault();
      el.classList.remove('pressed');
      if (onUp) onUp();
    }, { passive: false });
    el.addEventListener('mousedown', e => {
      e.preventDefault();
      el.classList.add('pressed');
      if (raceCountdownTimer <= 0) onDown();
    });
    el.addEventListener('mouseup', () => {
      el.classList.remove('pressed');
      if (onUp) onUp();
    });
    el.addEventListener('mouseleave', () => {
      el.classList.remove('pressed');
      if (onUp) onUp();
    });
  };

  bindTap(
    'touch-jump',
    () => {
      const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
      if (p1) p1.jump(true);
    },
    () => {
      const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
      if (p1) p1.releaseJumpHold();
    }
  );
  bindTap('touch-item', () => {
    const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
    if (p1) p1.useItem();
  });
  bindTap('touch-skill', () => {
    const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
    if (p1) p1.activateSkill();
  });
}

// ==========================================
// Main Animation Loop
// ==========================================
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (pickupComboTimer > 0) {
    pickupComboTimer -= dt;
    if (pickupComboTimer <= 0) pickupComboCount = 0;
  }

  if (GameState.screenMode === 'garage') {
    return;
  }

  if (GameState.screenMode === 'menu') {
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.setScissor(0, 0, window.innerWidth, window.innerHeight);

    if (previewWorld) {
      previewCamZ -= dt * 22;
      if (previewCamZ < previewWorld.finishZ + 25) previewCamZ = 0;
      let trackCenterX = 0;
      let trackCenterY = 0;
      for (const p of previewWorld.platforms) {
        if (previewCamZ <= p.zStart + 5 && previewCamZ >= p.zEnd - 5) {
          trackCenterX = p.x;
          trackCenterY = (p.yStart + p.yEnd) * 0.5;
          break;
        }
      }
      cameraMenu.position.set(trackCenterX + Math.sin(now * 0.0008) * 6, trackCenterY + 8.5, previewCamZ + 14);
      cameraMenu.lookAt(trackCenterX, trackCenterY + 1.5, previewCamZ - 18);
      if (previewWorld.rotors) {
        previewWorld.rotors.forEach(r => { r.rotation.z += dt * 1.4; });
      }
      renderer.render(scene, cameraMenu);
      return;
    }

    if (menuScooter) {
      if (!menuIsDragging) {
        menuTurntableRotY += dt * 0.32;
      }
      menuScooter.root.rotation.y = menuTurntableRotY;
    }
    cameraMenu.position.set(4.2, 2.2, 4.8);
    cameraMenu.lookAt(0.3, 1.0, 0);
    renderer.render(scene, cameraMenu);
    return;
  }

  if (!currentWorld) return;

  // Countdown 3-2-1-GO Handler
  if (raceCountdownTimer > 0) {
    raceCountdownTimer -= dt;
    const cdEl = document.getElementById('countdown-banner');
    const secLeft = Math.ceil(raceCountdownTimer);
    if (secLeft !== lastCountdownInt && secLeft > 0) {
      lastCountdownInt = secLeft;
      SoundFX.countdown(false);
      if (cdEl) cdEl.textContent = String(secLeft);
    } else if (raceCountdownTimer <= 0.45 && lastCountdownInt !== 0) {
      lastCountdownInt = 0;
      SoundFX.countdown(true);
      if (cdEl) cdEl.textContent = getLang() !== 'en' ? 'ซิ่งเลย! 🚀' : 'GO! 🚀';
    }
    if (raceCountdownTimer <= 0 && cdEl) {
      cdEl.classList.add('hidden');
    }
  }

  const tSec = now * 0.001;
  currentWorld.platforms.forEach(p => {
    if (p.movingAmp > 0) {
      const prevX = p.x;
      p.x = p.baseX + Math.sin(tSec * p.movingSpeed + p.phase) * p.movingAmp;
      p.deltaX = p.x - prevX;
      p.mesh.position.x = p.x;
    }
  });

  if (currentWorld.rotors) {
    currentWorld.rotors.forEach(r => { r.rotation.z += dt * 1.5; });
  }

  currentWorld.windZones.forEach(wz => {
    if (wz.blade) wz.blade.rotation.x += dt * 18;
  });

  currentWorld.obstacles.forEach(obs => {
    if (obs.type === 'boulder') {
      const spd = 2.6 * (obs.speedMult || 1);
      obs.mesh.position.x = obs.baseX + Math.sin(tSec * spd + obs.phase) * 3.8;
      obs.mesh.rotation.z -= dt * 4 * (obs.speedMult || 1);
    } else if (obs.type === 'sweeper') {
      obs.mesh.rotation.y = tSec * 2.4 * (obs.speedMult || 1) + obs.phase;
    } else if (obs.type === 'hammer') {
      obs.mesh.rotation.y += dt * 2.8 * (obs.speedMult || 1);
    } else if (obs.type === 'pendulum' && obs.pivot) {
      obs.pivot.rotation.z = Math.sin(tSec * 2.5 * (obs.speedMult || 1) + obs.phase) * 0.85;
    }
  });

  currentWorld.cargoPickups.forEach(cp => {
    if (cp.active) {
      cp.mesh.rotation.y += dt * 2.2;
      cp.mesh.position.y = cp.baseY + Math.sin(tSec * 4 + cp.mesh.position.z) * 0.14;
    } else {
      cp.respawnTimer -= dt;
      if (cp.respawnTimer <= 0) {
        cp.active = true;
        cp.mesh.visible = true;
      }
    }
  });

  currentWorld.itemBoxes.forEach(ib => {
    if (ib.active) {
      ib.mesh.rotation.x += dt * 1.8;
      ib.mesh.rotation.y += dt * 2.5;
      ib.mesh.position.y = ib.baseY + Math.cos(tSec * 4 + ib.mesh.position.z) * 0.14;
    } else {
      ib.respawnTimer -= dt;
      if (ib.respawnTimer <= 0) {
        ib.active = true;
        ib.mesh.visible = true;
      }
    }
  });

  // อัปเดตผู้เล่นเมื่อหมดเวลา 3-2-1 แล้วเท่านั้น
  if (raceCountdownTimer <= 0) {
    racers.forEach(r => r.update(dt));
  }

  if (GameState.playMode === 'online') {
    const me = racers.find(r => r.isPlayer && !r.isRemote);
    if (me) {
      NetLobby.sendLocalState({
        x: me.x,
        y: me.y,
        z: me.z,
        speed: me.speed,
        cargo: me.cargo
      });
    }
  }

  updateProjectilesAndFX(dt);
  updateHUD();

  const p1 = racers.find(r => r.isPlayer && r.playerIndex === 0);
  const useDynFov = GameState.save.settings.dynamicFov;

  let shakeX = 0, shakeY = 0;
  if (cameraShakeTimer > 0) {
    cameraShakeTimer -= dt;
    shakeX = (Math.random() - 0.5) * cameraShakeIntensity;
    shakeY = (Math.random() - 0.5) * cameraShakeIntensity;
    if (cameraShakeTimer <= 0) cameraShakeIntensity = 0;
  }

  if (p1) {
    const targetFov1 = useDynFov ? (62 + (p1.speed / 45) * 14 + (p1.isGliding ? 5 : 0)) : 62;
    cameraP1.fov += (targetFov1 - cameraP1.fov) * Math.min(1, dt * 8);
    cameraP1.aspect = window.innerWidth / window.innerHeight;
    cameraP1.updateProjectionMatrix();

    cameraP1.position.x += (p1.x * 0.65 - cameraP1.position.x) * Math.min(1, dt * 7);
    cameraP1.position.y += (p1.y + (p1.isGliding ? 6.4 : 5.4) - cameraP1.position.y) * Math.min(1, dt * 6);
    cameraP1.position.z = p1.z + (p1.isGliding ? 11.2 : 9.6);
    cameraP1.position.x += shakeX;
    cameraP1.position.y += shakeY;
    cameraP1.lookAt(p1.x * 0.5, p1.y + 1.3, p1.z - 12);

    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.setScissor(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(scene, cameraP1);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initThree();
  MobilePadManager.init();
  setupMenuUI();
  setupInputs();
  requestAnimationFrame(animate);
});
