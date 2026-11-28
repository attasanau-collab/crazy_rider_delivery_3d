// ==========================================
// mobile_controls.js - จอยกลมอนาล็อกฝั่งซ้าย + ปุ่มกระโดด & ช่องสกิลฝั่งขวา + ระบบลากจัดตำแหน่งอิสระ
// ==========================================

const MobilePadManager = {
  isEditing: false,
  dragTarget: null,
  dragOffsetX: 0,
  dragOffsetY: 0,
  joyTouchId: null,

  isMobileDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    );
  },

  shouldShowControls() {
    const mode = GameState.save.settings.touchMode || 'auto';
    if (mode === 'on') return true;
    if (mode === 'off') return false;
    return this.isMobileDevice();
  },

  syncVisibility() {
    const pad = document.getElementById('mobile-controls');
    const editBtn = document.getElementById('btn-edit-touch-hud');
    if (!pad) return;

    const show = GameState.screenMode === 'race' && GameState.playMode !== '2p' && this.shouldShowControls();
    if (show) {
      pad.classList.remove('hidden');
      editBtn?.classList.remove('hidden');
      this.applySavedLayout();
    } else {
      pad.classList.add('hidden');
      editBtn?.classList.add('hidden');
      this.resetJoystick();
    }
  },

  applySavedLayout() {
    const layout = GameState.save.touchLayout || DEFAULT_TOUCH_LAYOUT;
    const scale = layout.scale || 1.0;
    const btns = document.querySelectorAll('#mobile-controls .custom-pad-btn');

    btns.forEach(btn => {
      const key = btn.dataset.btnKey;
      const pos = layout.buttons[key] || DEFAULT_TOUCH_LAYOUT.buttons[key];
      if (!pos) return;
      btn.style.left = `${pos.leftPct}%`;
      btn.style.bottom = `${pos.bottomPx}px`;
      btn.style.transform = `scale(${scale})`;
    });
  },

  resetJoystick() {
    this.joyTouchId = null;
    if (typeof touchState !== 'undefined') {
      touchState.joyX = 0;
      touchState.joyY = 0;
      touchState.left = false;
      touchState.right = false;
      touchState.gas = false;
      touchState.brake = false;
    }
    const zone = document.getElementById('touch-joystick');
    const knob = document.getElementById('joystick-knob');
    zone?.classList.remove('active');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  },

  updateJoystickFromPoint(clientX, clientY) {
    const zone = document.getElementById('touch-joystick');
    const knob = document.getElementById('joystick-knob');
    if (!zone || !knob) return;

    const rect = zone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    const scale = (GameState.save.touchLayout && GameState.save.touchLayout.scale) || 1.0;
    knob.style.transform = `translate(${dx / scale}px, ${dy / scale}px)`;

    const normX = Math.max(-1, Math.min(1, dx / maxRadius));
    const normY = Math.max(-1, Math.min(1, dy / maxRadius));

    const dead = 0.16;
    touchState.joyX = Math.abs(normX) > dead ? normX : 0;
    touchState.joyY = Math.abs(normY) > dead ? normY : 0;

    touchState.left = touchState.joyX < -dead;
    touchState.right = touchState.joyX > dead;
    // ดันจอยขึ้น หรือโยกซ้าย/ขวาเกิน 25% จะเร่งความเร็วให้อัตโนมัติ ขับด้วยนิ้วโป้งซ้ายนิ้วเดียวได้ลื่นๆ
    touchState.gas = touchState.joyY < -0.22 || Math.abs(touchState.joyX) > 0.25;
    touchState.brake = touchState.joyY > 0.45;
  },

  updateActionSlotsHUD(racer) {
    if (!racer) return;
    const skillBtn = document.getElementById('touch-skill');
    const skillCdEl = document.getElementById('touch-skill-cd');
    const skillLbl = document.getElementById('touch-skill-lbl');
    if (skillBtn && skillCdEl && skillLbl) {
      if (racer.skillTimer <= 0) {
        skillCdEl.style.height = '0%';
        skillBtn.classList.add('ready-glow');
        skillLbl.textContent = t('pad_skill');
      } else {
        const pct = Math.min(100, Math.round((racer.skillTimer / racer.skillCooldown) * 100));
        skillCdEl.style.height = `${pct}%`;
        skillBtn.classList.remove('ready-glow');
        skillLbl.textContent = `${racer.skillTimer.toFixed(1)}s`;
      }
    }

    const itemIcon = document.getElementById('touch-item-icon');
    const itemBtn = document.getElementById('touch-item');
    if (itemIcon && itemBtn) {
      if (racer.items && racer.items.length > 0) {
        itemIcon.textContent = racer.items[0].icon;
        itemBtn.style.opacity = '1';
      } else {
        itemIcon.textContent = '🎁';
        itemBtn.style.opacity = '0.55';
      }
    }
  },

  async requestFullscreenAndLandscape() {
    try {
      const docEl = document.documentElement;
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        }
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (err) {
      console.warn('Fullscreen/Orientation lock notice:', err);
    }
    this.checkOrientation();
  },

  checkOrientation() {
    const overlay = document.getElementById('rotate-overlay');
    if (!overlay) return;
    if (this.isMobileDevice() && window.innerHeight > window.innerWidth) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  },

  openLayoutEditor() {
    this.isEditing = true;
    const overlay = document.getElementById('touch-editor-overlay');
    const stage = document.getElementById('touch-editor-stage');
    const slider = document.getElementById('touch-scale-slider');
    if (!overlay || !stage) return;

    const layout = GameState.save.touchLayout || DEFAULT_TOUCH_LAYOUT;
    slider.value = layout.scale || 1.0;
    stage.innerHTML = '';

    const padDefs = [
      {
        key: 'joystick',
        cls: 'joystick-zone',
        html: '<div class="joystick-base"><div class="joystick-knob"></div></div>'
      },
      {
        key: 'jump',
        cls: 'touch-btn jump',
        html: `<span class="btn-icon">🦘</span><span class="btn-lbl">${t('pad_jump')}</span>`
      },
      {
        key: 'skill',
        cls: 'touch-btn skill',
        html: `<span class="btn-icon">⚡</span><span class="btn-lbl">${t('pad_skill')}</span>`
      },
      {
        key: 'item',
        cls: 'touch-btn item',
        html: `<span class="btn-icon">🎁</span><span class="btn-lbl">${t('pad_item')}</span>`
      }
    ];

    padDefs.forEach(def => {
      const pos = layout.buttons[def.key] || DEFAULT_TOUCH_LAYOUT.buttons[def.key];
      const clone = document.createElement('div');
      clone.className = `${def.cls} editor-drag-btn`;
      clone.dataset.btnKey = def.key;
      clone.innerHTML = def.html;
      clone.style.left = `${pos.leftPct}%`;
      clone.style.bottom = `${pos.bottomPx}px`;
      clone.style.transform = `scale(${layout.scale || 1.0})`;

      const startDrag = (clientX, clientY) => {
        this.dragTarget = clone;
        const rect = clone.getBoundingClientRect();
        this.dragOffsetX = clientX - rect.left;
        this.dragOffsetY = clientY - rect.top;
        clone.classList.add('dragging');
      };

      clone.addEventListener('mousedown', e => {
        e.preventDefault();
        startDrag(e.clientX, e.clientY);
      });
      clone.addEventListener('touchstart', e => {
        e.preventDefault();
        const touch = e.touches[0];
        startDrag(touch.clientX, touch.clientY);
      }, { passive: false });

      stage.appendChild(clone);
    });

    overlay.classList.remove('hidden');
  },

  closeLayoutEditor(saveChanges = true) {
    if (saveChanges) {
      const slider = document.getElementById('touch-scale-slider');
      const scale = parseFloat(slider.value) || 1.0;
      const newButtons = { ...GameState.save.touchLayout.buttons };

      document.querySelectorAll('#touch-editor-stage .editor-drag-btn').forEach(el => {
        const key = el.dataset.btnKey;
        const leftPct = parseFloat(el.style.left) || 0;
        const bottomPx = parseFloat(el.style.bottom) || 20;
        newButtons[key] = { leftPct, bottomPx };
      });

      GameState.save.touchLayout = { scale, buttons: newButtons };
      writeSaveData();
      this.applySavedLayout();
      if (typeof showToast === 'function' && GameState.screenMode === 'race') {
        showToast(getLang() === 'en' ? 'Touch layout saved!' : 'บันทึกตำแหน่งจอยและปุ่มเรียบร้อยแล้ว!');
      }
    }
    this.isEditing = false;
    document.getElementById('touch-editor-overlay')?.classList.add('hidden');
  },

  bindJoystickEvents() {
    const zone = document.getElementById('touch-joystick');
    if (!zone) return;

    zone.addEventListener('touchstart', e => {
      e.preventDefault();
      if (this.joyTouchId !== null) return;
      const touch = e.changedTouches[0];
      this.joyTouchId = touch.identifier;
      zone.classList.add('active');
      this.updateJoystickFromPoint(touch.clientX, touch.clientY);
    }, { passive: false });

    zone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.joyTouchId) {
          this.updateJoystickFromPoint(touch.clientX, touch.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoy = e => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          this.resetJoystick();
          break;
        }
      }
    };
    zone.addEventListener('touchend', endJoy);
    zone.addEventListener('touchcancel', endJoy);

    let mouseDragging = false;
    zone.addEventListener('mousedown', e => {
      e.preventDefault();
      mouseDragging = true;
      zone.classList.add('active');
      this.updateJoystickFromPoint(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', e => {
      if (!mouseDragging) return;
      this.updateJoystickFromPoint(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
      if (!mouseDragging) return;
      mouseDragging = false;
      this.resetJoystick();
    });
  },

  init() {
    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => this.checkOrientation());
    this.checkOrientation();
    this.bindJoystickEvents();

    const onMove = (clientX, clientY) => {
      if (!this.dragTarget) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const elW = this.dragTarget.offsetWidth;
      const elH = this.dragTarget.offsetHeight;

      const rawLeft = Math.max(4, Math.min(w - elW - 4, clientX - this.dragOffsetX));
      const rawTop = Math.max(54, Math.min(h - elH - 4, clientY - this.dragOffsetY));

      const leftPct = +((rawLeft / w) * 100).toFixed(2);
      const bottomPx = Math.round(h - (rawTop + elH));

      this.dragTarget.style.left = `${leftPct}%`;
      this.dragTarget.style.bottom = `${bottomPx}px`;
    };

    const onEnd = () => {
      if (this.dragTarget) {
        this.dragTarget.classList.remove('dragging');
        this.dragTarget = null;
      }
    };

    window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', e => {
      if (!this.dragTarget) return;
      e.preventDefault();
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    window.addEventListener('touchend', onEnd);

    document.getElementById('touch-scale-slider')?.addEventListener('input', e => {
      const sc = parseFloat(e.target.value) || 1.0;
      document.querySelectorAll('#touch-editor-stage .editor-drag-btn').forEach(btn => {
        btn.style.transform = `scale(${sc})`;
      });
    });

    document.getElementById('btn-touch-reset')?.addEventListener('click', () => {
      GameState.save.touchLayout = JSON.parse(JSON.stringify(DEFAULT_TOUCH_LAYOUT));
      this.openLayoutEditor();
    });

    document.getElementById('btn-touch-save')?.addEventListener('click', () => {
      this.closeLayoutEditor(true);
    });

    ['btn-fullscreen-menu', 'btn-fullscreen-hud', 'btn-opt-fullscreen', 'btn-force-landscape'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => {
        this.requestFullscreenAndLandscape();
      });
    });

    document.getElementById('btn-open-touch-editor')?.addEventListener('click', () => {
      this.openLayoutEditor();
    });
    document.getElementById('btn-edit-touch-hud')?.addEventListener('click', () => {
      this.openLayoutEditor();
    });

    const autoFsOnce = () => {
      if (this.isMobileDevice() && !document.fullscreenElement) {
        this.requestFullscreenAndLandscape();
      }
      window.removeEventListener('touchstart', autoFsOnce);
    };
    window.addEventListener('touchstart', autoFsOnce, { passive: true });
  }
};
