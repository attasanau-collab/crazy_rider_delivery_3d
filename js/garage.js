// ==========================================
// garage.js - หน้าโชว์รูมรถ 10 คัน + สตูดิโอแต่งตัวละคร + หมุนดู 360 องศา
// ==========================================

const GarageSystem = {
  scene: null,
  camera: null,
  renderer: null,
  previewModel: null,
  animId: null,
  rotY: 0.65,
  isDragging: false,
  lastPointerX: 0,

  init() {
    const container = document.getElementById('garage-3d-canvas');
    if (!container || this.renderer) return;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), 0.1, 100);
    this.camera.position.set(3.6, 2.35, 4.1);
    this.camera.lookAt(0, 0.95, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.15);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.25);
    dir.position.set(5, 8, 5);
    this.scene.add(dir);

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.4, 0.24, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 })
    );
    platform.position.y = -0.12;
    this.scene.add(platform);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.34, 36),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    const startDrag = (x) => {
      this.isDragging = true;
      this.lastPointerX = x;
    };
    const moveDrag = (x) => {
      if (!this.isDragging) return;
      const dx = x - this.lastPointerX;
      this.lastPointerX = x;
      this.rotY += dx * 0.014;
    };
    const endDrag = () => {
      this.isDragging = false;
    };

    container.addEventListener('mousedown', e => startDrag(e.clientX));
    window.addEventListener('mousemove', e => moveDrag(e.clientX));
    window.addEventListener('mouseup', endDrag);

    container.addEventListener('touchstart', e => {
      if (e.touches.length > 0) startDrag(e.touches[0].clientX);
    }, { passive: true });
    container.addEventListener('touchmove', e => {
      if (e.touches.length > 0) moveDrag(e.touches[0].clientX);
    }, { passive: true });
    container.addEventListener('touchend', endDrag);

    window.addEventListener('resize', () => this.resizeCanvas());
  },

  resizeCanvas() {
    const container = document.getElementById('garage-3d-canvas');
    if (this.renderer && container && container.clientWidth > 0 && container.clientHeight > 0) {
      this.renderer.setSize(container.clientWidth, container.clientHeight);
      this.camera.aspect = container.clientWidth / container.clientHeight;
      this.camera.updateProjectionMatrix();
    }
  },

  rebuildPreviewModel() {
    if (!this.scene) return;
    if (this.previewModel) {
      this.scene.remove(this.previewModel.root);
    }
    this.previewModel = createScooterRiderModel({
      bodyColor: GameState.save.color,
      vehicleType: GameState.save.selectedVehicle,
      character: GameState.save.character,
      upgrades: GameState.save.upgrades
    });
    const specs = GameState.getPlayerSpecs();
    rebuildCargoMeshes(this.previewModel.cargoAnchor, Math.min(5, specs.maxCargo));
    if (this.previewModel.gliderWings) {
      this.previewModel.gliderWings.scale.set(1, 1, 1);
    }
    this.scene.add(this.previewModel.root);
  },

  open() {
    GameState.screenMode = 'garage';
    document.getElementById('main-menu-shell').classList.add('hidden');
    document.getElementById('result-overlay').classList.add('hidden');
    document.getElementById('garage-page').classList.remove('hidden');

    this.init();
    setTimeout(() => {
      this.resizeCanvas();
      this.rebuildPreviewModel();
    }, 30);

    this.renderAll();
    this.startLoop();
  },

  close() {
    document.getElementById('garage-page').classList.add('hidden');
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (typeof returnToMainMenu === 'function') {
      returnToMainMenu();
    }
  },

  startLoop() {
    if (this.animId) cancelAnimationFrame(this.animId);
    const animate = () => {
      this.animId = requestAnimationFrame(animate);
      if (this.previewModel) {
        if (!this.isDragging) {
          this.rotY += 0.006;
        }
        this.previewModel.root.rotation.y = this.rotY;
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    animate();
  },

  renderAll() {
    const moneyEl = document.getElementById('garage-money');
    if (moneyEl) moneyEl.textContent = GameState.save.money;
    this.renderVehicles();
    this.renderCharacter();
    this.renderUpgrades();
  },

  renderVehicles() {
    const list = document.getElementById('garage-vehicle-list');
    if (!list) return;
    list.innerHTML = '';

    const isTh = getLang() !== 'en';
    VEHICLE_CATALOG.forEach((veh, idx) => {
      const isOwned = GameState.save.ownedVehicles.includes(veh.id);
      const isEquipped = GameState.save.selectedVehicle === veh.id;
      const canAfford = GameState.save.money >= veh.price;

      const card = document.createElement('div');
      card.className = `veh-shop-card ${isEquipped ? 'equipped' : ''}`;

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

      const titleText = isTh ? `${idx + 1}. ${veh.thName}` : `${idx + 1}. ${veh.name}`;
      const descText = isTh ? veh.descTh : veh.descEn;
      const skillN = isTh ? veh.skillNameTh : veh.skillNameEn;
      const flyBadge = veh.canFly
        ? `<span style="background:rgba(56,189,248,0.25);color:#38bdf8;padding:1px 6px;border-radius:6px;font-size:0.65rem;">🪂 ${isTh ? 'บินร่อน 3 วิ' : '3s GLIDE'}</span>`
        : '';

      card.innerHTML = `
        <div class="veh-card-top">
          <div class="veh-icon-art" style="background:${veh.cardBg};">${veh.icon}</div>
          <div class="veh-card-title">
            <h4>${titleText} ${isOwned ? `<span class="veh-badge-owned">${t('owned_badge')}</span>` : ''} ${flyBadge}</h4>
            <small>${descText}</small>
          </div>
        </div>
        <div class="veh-skill-pill">⚡ <b>${skillN}</b></div>
        <div class="veh-card-footer">
          <span class="veh-stat-tags">🚀 +${veh.speedBonus} | 📦 +${veh.cargoBonus}</span>
          <button class="${btnClass}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
        </div>
      `;

      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (isOwned) {
          GameState.save.selectedVehicle = veh.id;
          writeSaveData();
          SoundFX.pickup();
          this.rebuildPreviewModel();
          this.renderVehicles();
        } else if (canAfford) {
          GameState.save.money -= veh.price;
          GameState.save.ownedVehicles.push(veh.id);
          GameState.save.selectedVehicle = veh.id;
          writeSaveData();
          SoundFX.deliver(true);
          updateMoneyDisplays();
          this.rebuildPreviewModel();
          this.renderAll();
        }
      });

      list.appendChild(card);
    });
  },

  renderCharacter() {
    const helmetGrid = document.getElementById('char-helmet-grid');
    const outfitGrid = document.getElementById('char-outfit-grid');
    const scarfBox = document.getElementById('char-scarf-swatches');
    const visorBox = document.getElementById('char-visor-swatches');
    if (!helmetGrid || !outfitGrid || !scarfBox || !visorBox) return;

    const isTh = getLang() !== 'en';
    const curChar = GameState.save.character;

    helmetGrid.innerHTML = '';
    CHARACTER_CUSTOM_OPTIONS.helmets.forEach(h => {
      const btn = document.createElement('button');
      btn.className = `char-opt-btn ${curChar.helmet === h.id ? 'active' : ''}`;
      btn.innerHTML = `<span class="opt-ico">${h.iconEmoji || h.icon}</span>${isTh ? h.th : h.en}`;
      btn.addEventListener('click', () => {
        GameState.save.character.helmet = h.id;
        writeSaveData();
        SoundFX.pickup();
        this.rebuildPreviewModel();
        this.renderCharacter();
      });
      helmetGrid.appendChild(btn);
    });

    outfitGrid.innerHTML = '';
    CHARACTER_CUSTOM_OPTIONS.outfits.forEach(o => {
      const btn = document.createElement('button');
      btn.className = `char-opt-btn ${curChar.outfit === o.id ? 'active' : ''}`;
      btn.innerHTML = `<span class="opt-ico">${o.icon}</span>${isTh ? o.th : o.en}`;
      btn.addEventListener('click', () => {
        GameState.save.character.outfit = o.id;
        writeSaveData();
        SoundFX.pickup();
        this.rebuildPreviewModel();
        this.renderCharacter();
      });
      outfitGrid.appendChild(btn);
    });

    scarfBox.innerHTML = '';
    CHARACTER_CUSTOM_OPTIONS.scarfColors.forEach(col => {
      const sw = document.createElement('button');
      sw.className = `swatch ${curChar.scarfColor === col ? 'active' : ''}`;
      sw.style.background = col;
      sw.addEventListener('click', () => {
        GameState.save.character.scarfColor = col;
        writeSaveData();
        SoundFX.pickup();
        this.rebuildPreviewModel();
        this.renderCharacter();
      });
      scarfBox.appendChild(sw);
    });

    visorBox.innerHTML = '';
    CHARACTER_CUSTOM_OPTIONS.visorColors.forEach(col => {
      const sw = document.createElement('button');
      sw.className = `swatch ${curChar.visorColor === col ? 'active' : ''}`;
      sw.style.background = col;
      sw.addEventListener('click', () => {
        GameState.save.character.visorColor = col;
        writeSaveData();
        SoundFX.pickup();
        this.rebuildPreviewModel();
        this.renderCharacter();
      });
      visorBox.appendChild(sw);
    });
  },

  renderUpgrades() {
    const list = document.getElementById('garage-upgrade-list');
    if (!list) return;
    list.innerHTML = '';

    // อัปเดต Active state ของสีตัวถังรถให้ตรงกับที่เลือกไว้
    document.querySelectorAll('#garage-view-upgrades .swatch').forEach(sw => {
      sw.classList.toggle('active', sw.dataset.color === GameState.save.color);
    });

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
          this.rebuildPreviewModel();
          this.renderAll();
        });
      }
      list.appendChild(row);
    });
  }
};
