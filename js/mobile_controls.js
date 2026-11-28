// ==========================================
// mobile_controls.js - ระบบขยายเต็มจอ ล็อคแนวนอน และปรับตำแหน่งปุ่มบนมือถือเองอิสระ
// ==========================================

const MobilePadManager = {
  isEditing: false,
  dragTarget: null,
  dragOffsetX: 0,
  dragOffsetY: 0,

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
      { key: 'left',  label: '◀', cls: 'touch-btn' },
      { key: 'right', label: '▶', cls: 'touch-btn' },
      { key: 'brake', label: t('pad_brake'), cls: 'touch-btn brake' },
      { key: 'skill', label: t('pad_skill'), cls: 'touch-btn skill' },
      { key: 'item',  label: t('pad_item'),  cls: 'touch-btn item' },
      { key: 'jump',  label: t('pad_jump'),  cls: 'touch-btn jump' },
      { key: 'gas',   label: t('pad_gas'),   cls: 'touch-btn gas' }
    ];

    padDefs.forEach(def => {
      const pos = layout.buttons[def.key] || DEFAULT_TOUCH_LAYOUT.buttons[def.key];
      const clone = document.createElement('div');
      clone.className = `${def.cls} editor-drag-btn`;
      clone.dataset.btnKey = def.key;
      clone.textContent = def.label;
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
        showToast(getLang() === 'en' ? 'Touch layout saved!' : 'บันทึกตำแหน่งปุ่มเรียบร้อยแล้ว!');
      }
    }
    this.isEditing = false;
    document.getElementById('touch-editor-overlay')?.classList.add('hidden');
  },

  init() {
    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => this.checkOrientation());
    this.checkOrientation();

    // Dragging handler
    const onMove = (clientX, clientY) => {
      if (!this.dragTarget) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const elW = this.dragTarget.offsetWidth;
      const elH = this.dragTarget.offsetHeight;

      const rawLeft = Math.max(4, Math.min(w - elW - 4, clientX - this.dragOffsetX));
      const rawTop = Math.max(60, Math.min(h - elH - 4, clientY - this.dragOffsetY));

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

    // Scale slider live preview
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

    // Fullscreen & Landscape Lock triggers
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

    // Auto-enter fullscreen + landscape on first mobile touch if desired
    const autoFsOnce = () => {
      if (this.isMobileDevice() && !document.fullscreenElement) {
        this.requestFullscreenAndLandscape();
      }
      window.removeEventListener('touchstart', autoFsOnce);
    };
    window.addEventListener('touchstart', autoFsOnce, { passive: true });
  }
};
