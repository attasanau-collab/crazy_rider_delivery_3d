// ==========================================
// mobile_controls.js - จอยอนาล็อกกลมฝั่งซ้าย + ปุ่มสกิล/กระโดดฝั่งขวา + ลากจัดตำแหน่งได้อิสระ
// ==========================================

const MobilePadManager = {
  isTouchDevice: false,
  joyTouchId: null,
  joyCenterX: 0,
  joyCenterY: 0,
  joyMaxRadius: 46,

  init() {
    this.isTouchDevice =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;

    this.applySavedLayout();
    this.bindJoystick();
    this.bindFullscreenButtons();
    this.bindLayoutEditor();
    this.checkOrientation();

    window.addEventListener('resize', () => {
      this.checkOrientation();
      this.syncVisibility();
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this.checkOrientation();
        this.syncVisibility();
      }, 150);
    });
  },

  bindJoystick() {
    const zone = document.getElementById('touch-joystick');
    const knob = document.getElementById('joystick-knob');
    if (!zone || !knob) return;

    const updateStickFromPoint = (clientX, clientY) => {
      const dx = clientX - this.joyCenterX;
      const dy = clientY - this.joyCenterY;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(this.joyMaxRadius, dist);
      const angle = Math.atan2(dy, dx);

      const offsetX = Math.cos(angle) * clampedDist;
      const offsetY = Math.sin(angle) * clampedDist;
      knob.style.transform = `translate(${offsetX}px, ${offsetY}px)`;

      const normX = offsetX / this.joyMaxRadius;
      const normY = offsetY / this.joyMaxRadius;
      const deadzone = 0.14;

      touchState.joyX = Math.abs(normX) > deadzone ? normX : 0;
      touchState.joyY = Math.abs(normY) > deadzone ? normY : 0;

      touchState.left = touchState.joyX < -0.22;
      touchState.right = touchState.joyX > 0.22;
      touchState.gas = touchState.joyY < -0.20;
      touchState.brake = touchState.joyY > 0.35;
    };

    const resetStick = () => {
      this.joyTouchId = null;
      zone.classList.remove('active');
      knob.style.transform = 'translate(0px, 0px)';
      touchState.joyX = 0;
      touchState.joyY = 0;
      touchState.left = false;
      touchState.right = false;
      touchState.gas = false;
      touchState.brake = false;
    };

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.joyTouchId !== null) return;
      const t = e.changedTouches[0];
      this.joyTouchId = t.identifier;
      const rect = zone.getBoundingClientRect();
      this.joyCenterX = rect.left + rect.width / 2;
      this.joyCenterY = rect.top + rect.height / 2;
      zone.classList.add('active');
      updateStickFromPoint(t.clientX, t.clientY);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.joyTouchId) {
          updateStickFromPoint(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const endTouchHandler = (e) => {
      if (this.joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          resetStick();
          break;
        }
      }
    };
    window.addEventListener('touchend', endTouchHandler);
    window.addEventListener('touchcancel', endTouchHandler);

    let mouseDown = false;
    zone.addEventListener('mousedown', (e) => {
      e.preventDefault();
      mouseDown = true;
      const rect = zone.getBoundingClientRect();
      this.joyCenterX = rect.left + rect.width / 2;
      this.joyCenterY = rect.top + rect.height / 2;
      zone.classList.add('active');
      updateStickFromPoint(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => {
      if (mouseDown) updateStickFromPoint(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
      if (mouseDown) {
        mouseDown = false;
        resetStick();
      }
    });
  },

  updateActionSlotsHUD(racer) {
    if (!racer) return;
    const skillBtn = document.getElementById('touch-skill');
    const skillCdEl = document.getElementById('touch-skill-cd');
    const itemIconEl = document.getElementById('touch-item-icon');

    if (skillBtn && skillCdEl) {
      if (racer.skillTimer <= 0) {
        skillCdEl.style.height = '0%';
        skillBtn.classList.add('ready-glow');
      } else {
        const pct = Math.min(100, Math.round((racer.skillTimer / racer.skillCooldown) * 100));
        skillCdEl.style.height = `${pct}%`;
        skillBtn.classList.remove('ready-glow');
      }
    }

    if (itemIconEl) {
      const nextItem = racer.items && racer.items[0];
      itemIconEl.textContent = nextItem ? nextItem.icon : '🎁';
    }
  },

  shouldShowPad() {
    const mode = GameState.save.settings.touchMode || 'auto';
    if (mode === 'off') return false;
    if (mode === 'on') return true;
    return this.isTouchDevice || window.innerWidth <= 960;
  },

  syncVisibility() {
    const pad = document.getElementById('mobile-controls');
    const editHudBtn = document.getElementById('btn-edit-touch-hud');
    if (!pad) return;

    const show = GameState.screenMode === 'race' && this.shouldShowPad();
    if (show) {
      pad.classList.remove('hidden');
      editHudBtn?.classList.remove('hidden');
    } else {
      pad.classList.add('hidden');
      editHudBtn?.classList.add('hidden');
    }
  },

  checkOrientation() {
    const overlay = document.getElementById('rotate-overlay');
    if (!overlay) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    if (this.isTouchDevice && isPortrait) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  },

  async enterFullscreenAndLandscape() {
    try {
      const docEl = document.documentElement;
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
      this.checkOrientation();
    } catch (e) {}
  },

  bindFullscreenButtons() {
    const ids = [
      'btn-force-landscape',
      'btn-fullscreen-menu',
      'btn-fullscreen-hud',
      'btn-opt-fullscreen'
    ];
    ids.forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => this.enterFullscreenAndLandscape());
      }
    });
  },

  applySavedLayout() {
    const layout = GameState.save.touchLayout || DEFAULT_TOUCH_LAYOUT;
    const scale = layout.scale || 1.0;

    document.querySelectorAll('#mobile-controls .custom-pad-btn').forEach(btn => {
      const key = btn.dataset.btnKey;
      const pos = layout.buttons[key] || DEFAULT_TOUCH_LAYOUT.buttons[key];
      if (!pos) return;
      btn.style.left = `${pos.leftPct}%`;
      btn.style.bottom = `${pos.bottomPx}px`;
      btn.style.transform = `scale(${scale})`;
    });
  },

  bindLayoutEditor() {
    const openBtns = ['btn-open-touch-editor', 'btn-edit-touch-hud'];
    const overlay = document.getElementById('touch-editor-overlay');
    const stage = document.getElementById('touch-editor-stage');
    const scaleSlider = document.getElementById('touch-scale-slider');
    const resetBtn = document.getElementById('btn-touch-reset');
    const saveBtn = document.getElementById('btn-touch-save');

    if (!overlay || !stage) return;

    let draftLayout = null;

    const renderEditorButtons = () => {
      stage.innerHTML = '';
      const scale = draftLayout.scale || 1.0;
      if (scaleSlider) scaleSlider.value = scale;

      const labels = {
        joystick: '🕹️ จอยเดิน/เลี้ยว',
        jump: '🦘 โดด/ร่อน',
        skill: '⚡ สกิลรถ',
        item: '🎁 ไอเทม'
      };

      Object.keys(DEFAULT_TOUCH_LAYOUT.buttons).forEach(key => {
        const pos = draftLayout.buttons[key] || DEFAULT_TOUCH_LAYOUT.buttons[key];
        const ghost = document.createElement('div');
        const isJoy = key === 'joystick';
        ghost.className = isJoy ? 'joystick-zone editor-drag-btn' : `touch-btn ${key} editor-drag-btn`;
        ghost.style.left = `${pos.leftPct}%`;
        ghost.style.bottom = `${pos.bottomPx}px`;
        ghost.style.transform = `scale(${scale})`;
        ghost.innerHTML = isJoy
          ? `<div class="joystick-base"><span style="font-size:11px;font-weight:800;text-align:center;">${labels[key]}</span></div>`
          : `<span class="btn-lbl" style="font-size:11px;">${labels[key]}</span>`;

        let dragging = false;

        const onMove = (clientX, clientY) => {
          if (!dragging) return;
          const w = window.innerWidth;
          const h = window.innerHeight;
          const btnW = ghost.offsetWidth || 72;
          const btnH = ghost.offsetHeight || 72;

          let newLeftPct = ((clientX - btnW / 2) / w) * 100;
          let newBottomPx = h - clientY - btnH / 2;

          newLeftPct = Math.max(1, Math.min(92, newLeftPct));
          newBottomPx = Math.max(8, Math.min(h - 110, newBottomPx));

          draftLayout.buttons[key] = {
            leftPct: parseFloat(newLeftPct.toFixed(1)),
            bottomPx: Math.round(newBottomPx)
          };
          ghost.style.left = `${draftLayout.buttons[key].leftPct}%`;
          ghost.style.bottom = `${draftLayout.buttons[key].bottomPx}px`;
        };

        ghost.addEventListener('touchstart', e => {
          e.preventDefault();
          dragging = true;
          ghost.classList.add('dragging');
        }, { passive: false });

        ghost.addEventListener('touchmove', e => {
          e.preventDefault();
          if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });

        ghost.addEventListener('touchend', () => {
          dragging = false;
          ghost.classList.remove('dragging');
        });

        ghost.addEventListener('mousedown', e => {
          e.preventDefault();
          dragging = true;
          ghost.classList.add('dragging');
          const mouseMove = ev => onMove(ev.clientX, ev.clientY);
          const mouseUp = () => {
            dragging = false;
            ghost.classList.remove('dragging');
            window.removeEventListener('mousemove', mouseMove);
            window.removeEventListener('mouseup', mouseUp);
          };
          window.addEventListener('mousemove', mouseMove);
          window.addEventListener('mouseup', mouseUp);
        });

        stage.appendChild(ghost);
      });
    };

    openBtns.forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          draftLayout = JSON.parse(JSON.stringify(GameState.save.touchLayout || DEFAULT_TOUCH_LAYOUT));
          overlay.classList.remove('hidden');
          renderEditorButtons();
        });
      }
    });

    if (scaleSlider) {
      scaleSlider.addEventListener('input', () => {
        if (!draftLayout) return;
        draftLayout.scale = parseFloat(scaleSlider.value);
        stage.querySelectorAll('.editor-drag-btn').forEach(el => {
          el.style.transform = `scale(${draftLayout.scale})`;
        });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        draftLayout = JSON.parse(JSON.stringify(DEFAULT_TOUCH_LAYOUT));
        renderEditorButtons();
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        GameState.save.touchLayout = draftLayout;
        writeSaveData();
        this.applySavedLayout();
        overlay.classList.add('hidden');
        showToast('✅ บันทึกตำแหน่งปุ่มบนมือถือเรียบร้อย!');
      });
    }
  }
};
