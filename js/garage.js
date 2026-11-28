// ==========================================
// garage.js - ระบบอู่แต่งรถ 3D Turntable และการอัปเกรดชิ้นส่วน
// ==========================================

const GarageSystem = {
  scene: null,
  camera: null,
  renderer: null,
  scooterModel: null,
  animId: null,

  init() {
    const container = document.getElementById('garage-3d-canvas');
    if (!container || this.renderer) return;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    this.camera.position.set(3.4, 2.4, 3.8);
    this.camera.lookAt(0, 1.0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.1);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(5, 8, 5);
    this.scene.add(dir);

    // แท่นหมุนโชว์รถ (Turntable)
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.3, 0.25, 32),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
    );
    platform.position.y = -0.12;
    this.scene.add(platform);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 2.22, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    this.rebuildPreviewScooter();
  },

  rebuildPreviewScooter() {
    if (!this.scene) return;
    if (this.scooterModel) {
      this.scene.remove(this.scooterModel.root);
    }
    this.scooterModel = createScooterRiderModel({
      bodyColor: GameState.save.color,
      upgrades: GameState.save.upgrades
    });
    const specs = GameState.getPlayerSpecs();
    rebuildCargoMeshes(this.scooterModel.cargoAnchor, Math.min(5, specs.maxCargo));
    this.scene.add(this.scooterModel.root);
  },

  open() {
    document.getElementById('menu-overlay').classList.add('hidden');
    document.getElementById('result-overlay').classList.add('hidden');
    document.getElementById('garage-overlay').classList.remove('hidden');

    this.init();
    setTimeout(() => {
      const container = document.getElementById('garage-3d-canvas');
      if (this.renderer && container.clientWidth > 0) {
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.camera.aspect = container.clientWidth / container.clientHeight;
        this.camera.updateProjectionMatrix();
      }
      this.rebuildPreviewScooter();
    }, 30);

    this.renderUI();
    this.startLoop();
  },

  close() {
    document.getElementById('garage-overlay').classList.add('hidden');
    document.getElementById('menu-overlay').classList.remove('hidden');
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    updateMoneyDisplays();
  },

  startLoop() {
    const animate = () => {
      this.animId = requestAnimationFrame(animate);
      if (this.scooterModel) {
        this.scooterModel.root.rotation.y += 0.012;
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    animate();
  },

  renderUI() {
    document.getElementById('garage-money').textContent = GameState.save.money;
    const list = document.getElementById('upgrade-list');
    list.innerHTML = '';

    UPGRADE_DEFINITIONS.forEach(def => {
      const curLv = GameState.save.upgrades[def.key] || 1;
      const isMax = curLv >= def.maxLevel;
      const nextCost = isMax ? 0 : def.costs[curLv];
      const canAfford = GameState.save.money >= nextCost;

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-info">
          <h4>${def.name} <span style="color:#38bdf8">[Lv.${curLv}/${def.maxLevel}]</span></h4>
          <p>${def.desc}</p>
        </div>
        <button class="upgrade-btn" ${isMax || !canAfford ? 'disabled' : ''}>
          ${isMax ? 'MAX เต็มขั้น' : `อัปเกรด ${nextCost}$`}
        </button>
      `;

      const btn = card.querySelector('button');
      if (!isMax && canAfford) {
        btn.addEventListener('click', () => {
          GameState.save.money -= nextCost;
          GameState.save.upgrades[def.key] = curLv + 1;
          writeSaveData();
          SoundFX.deliver(true);
          this.rebuildPreviewScooter();
          this.renderUI();
          updateMoneyDisplays();
        });
      }

      list.appendChild(card);
    });
  }
};
