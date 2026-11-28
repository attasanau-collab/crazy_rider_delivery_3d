// ==========================================
// network.js - ระบบสร้างห้อง / ค้นหาห้อง / เล่นออนไลน์กับเพื่อน (PeerJS WebRTC + Local Discovery)
// ==========================================

const NetLobby = {
  peer: null,
  roomCode: null,
  isHost: false,
  roomMeta: null,
  connections: [], // Host keeps connections to guests
  hostConn: null,    // Guest keeps connection to host
  discoveredRooms: new Map(),
  bc: null,
  heartbeatTimer: null,
  syncTimer: null,

  initDiscovery() {
    if (this.bc) return;
    if ('BroadcastChannel' in window) {
      this.bc = new BroadcastChannel('crazy_rider_3d_rooms');
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.type === 'ROOM_ANNOUNCE' && msg.room) {
          this.discoveredRooms.set(msg.room.code, { ...msg.room, lastSeen: Date.now() });
          this.renderRoomList();
        } else if (msg.type === 'ROOM_CLOSED' && msg.code) {
          this.discoveredRooms.delete(msg.code);
          this.renderRoomList();
        } else if (msg.type === 'WHO_IS_THERE' && this.isHost && this.roomMeta) {
          this.bc.postMessage({ type: 'ROOM_ANNOUNCE', room: this.roomMeta });
        }
      };
      this.bc.postMessage({ type: 'WHO_IS_THERE' });
    }
  },

  generateShortCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  },

  createRoom({ name, password, stageIndex, difficulty }) {
    this.leaveRoom();
    this.initDiscovery();

    const shortCode = this.generateShortCode();
    const peerId = `CRAZYRIDER_${shortCode}`;

    this.isHost = true;
    this.roomCode = shortCode;
    this.roomMeta = {
      code: shortCode,
      peerId,
      name: name.trim() || `ห้องซิ่ง #${shortCode}`,
      hasPassword: !!password,
      password: password || '',
      stageIndex: Number(stageIndex) || 0,
      difficulty: difficulty || 'normal',
      players: [
        {
          id: 'host',
          name: 'HOST (คุณ)',
          color: GameState.save.color,
          vehicleType: GameState.save.selectedVehicle,
          upgrades: { ...GameState.save.upgrades },
          ready: true
        }
      ]
    };

    if (typeof Peer !== 'undefined') {
      this.peer = new Peer(peerId);
      this.peer.on('open', () => {
        this.showWaitingLobby();
      });
      this.peer.on('connection', (conn) => {
        this.handleIncomingGuest(conn);
      });
      this.peer.on('error', (err) => {
        console.warn('PeerJS notice:', err);
        this.showWaitingLobby();
      });
    } else {
      this.showWaitingLobby();
    }

    // Broadcast room presence for same-browser / same-device tabs
    this.heartbeatTimer = setInterval(() => {
      if (this.isHost && this.roomMeta && this.bc) {
        this.bc.postMessage({ type: 'ROOM_ANNOUNCE', room: this.roomMeta });
      }
    }, 1500);
    if (this.bc) this.bc.postMessage({ type: 'ROOM_ANNOUNCE', room: this.roomMeta });
  },

  handleIncomingGuest(conn) {
    conn.on('data', (data) => {
      if (!data || !this.isHost) return;

      if (data.type === 'JOIN_REQUEST') {
        if (this.roomMeta.hasPassword && data.password !== this.roomMeta.password) {
          conn.send({ type: 'JOIN_REJECTED', reason: 'รหัสผ่านห้องไม่ถูกต้อง!' });
          setTimeout(() => conn.close(), 200);
          return;
        }
        if (this.roomMeta.players.length >= 4) {
          conn.send({ type: 'JOIN_REJECTED', reason: 'ห้องเต็มแล้ว (สูงสุด 4 คน)' });
          setTimeout(() => conn.close(), 200);
          return;
        }

        const guestSlotId = `guest_${this.roomMeta.players.length}`;
        conn._playerId = guestSlotId;
        this.connections.push(conn);

        this.roomMeta.players.push({
          id: guestSlotId,
          name: data.playerName || `RIDER #${this.roomMeta.players.length + 1}`,
          color: data.color || '#007aff',
          vehicleType: data.vehicleType || 'scooter',
          upgrades: data.upgrades || { engine: 1, accel: 1, handling: 1, rack: 1 },
          ready: true
        });

        conn.send({
          type: 'JOIN_ACCEPTED',
          yourPlayerId: guestSlotId,
          roomMeta: this.roomMeta
        });
        this.broadcastLobbyState();
        this.renderLobbyPlayers();
      } else if (data.type === 'PLAYER_STATE') {
        // Relay guest position/state in race to host racer object and other guests
        if (typeof applyRemoteRacerState === 'function') {
          applyRemoteRacerState(conn._playerId, data.state);
        }
        this.connections.forEach(c => {
          if (c !== conn && c.open) {
            c.send({ type: 'REMOTE_STATE', playerId: conn._playerId, state: data.state });
          }
        });
      }
    });

    conn.on('close', () => {
      if (!this.isHost || !this.roomMeta) return;
      this.connections = this.connections.filter(c => c !== conn);
      this.roomMeta.players = this.roomMeta.players.filter(p => p.id !== conn._playerId);
      this.broadcastLobbyState();
      this.renderLobbyPlayers();
    });
  },

  joinRoom(codeOrName, password = '') {
    this.leaveRoom();
    this.initDiscovery();

    let cleanCode = codeOrName.trim().toUpperCase();
    // Allow matching by room name if found in discoveredRooms
    for (const [c, r] of this.discoveredRooms.entries()) {
      if (r.name.toUpperCase() === cleanCode || c === cleanCode) {
        cleanCode = c;
        break;
      }
    }

    if (!cleanCode) {
      alert('กรุณากรอกรหัสห้อง (ROOM CODE) หรือเลือกห้องจากรายการ');
      return;
    }

    const targetPeerId = `CRAZYRIDER_${cleanCode}`;
    this.isHost = false;
    this.roomCode = cleanCode;

    if (typeof Peer === 'undefined') {
      alert('ไม่พบไลบรารีเชื่อมต่อเครือข่าย กรุณาตรวจสอบอินเทอร์เน็ต');
      return;
    }

    this.peer = new Peer();
    this.peer.on('open', () => {
      const conn = this.peer.connect(targetPeerId, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        conn.send({
          type: 'JOIN_REQUEST',
          password,
          playerName: 'FRIEND RIDER',
          color: GameState.save.color,
          upgrades: { ...GameState.save.upgrades }
        });
      });

      conn.on('data', (data) => {
        if (!data) return;
        if (data.type === 'JOIN_REJECTED') {
          alert(data.reason || 'ไม่สามารถเข้าห้องได้');
          this.leaveRoom();
        } else if (data.type === 'JOIN_ACCEPTED') {
          this.myPlayerId = data.yourPlayerId;
          this.roomMeta = data.roomMeta;
          this.showWaitingLobby();
        } else if (data.type === 'LOBBY_UPDATE') {
          this.roomMeta = data.roomMeta;
          this.renderLobbyPlayers();
        } else if (data.type === 'START_ONLINE_RACE') {
          this.roomMeta = data.roomMeta;
          launchOnlineMultiplayerRace(this.roomMeta, this.myPlayerId);
        } else if (data.type === 'REMOTE_STATE') {
          if (typeof applyRemoteRacerState === 'function') {
            applyRemoteRacerState(data.playerId, data.state);
          }
        }
      });

      conn.on('close', () => {
        if (GameState.screenMode === 'menu') {
          alert('หัวหน้าห้องปิดห้องหรือการเชื่อมต่อหลุด');
          this.leaveRoom();
        }
      });
    });

    this.peer.on('error', () => {
      alert(`ไม่พบห้องรหัส "${cleanCode}" หรือหัวหน้าห้องยังไม่ได้เปิดห้อง`);
      this.leaveRoom();
    });
  },

  broadcastLobbyState() {
    if (!this.isHost) return;
    this.connections.forEach(c => {
      if (c.open) c.send({ type: 'LOBBY_UPDATE', roomMeta: this.roomMeta });
    });
  },

  hostStartRace() {
    if (!this.isHost || !this.roomMeta) return;
    this.connections.forEach(c => {
      if (c.open) c.send({ type: 'START_ONLINE_RACE', roomMeta: this.roomMeta });
    });
    launchOnlineMultiplayerRace(this.roomMeta, 'host');
  },

  sendLocalState(stateObj) {
    if (!this.roomMeta) return;
    if (this.isHost) {
      this.connections.forEach(c => {
        if (c.open) c.send({ type: 'REMOTE_STATE', playerId: 'host', state: stateObj });
      });
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'PLAYER_STATE', state: stateObj });
    }
  },

  leaveRoom() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.syncTimer) clearInterval(this.syncTimer);
    if (this.isHost && this.roomCode && this.bc) {
      this.bc.postMessage({ type: 'ROOM_CLOSED', code: this.roomCode });
    }
    this.connections.forEach(c => c.close());
    this.connections = [];
    if (this.hostConn) this.hostConn.close();
    this.hostConn = null;
    if (this.peer) this.peer.destroy();
    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.roomMeta = null;

    document.getElementById('mp-view-lobby')?.classList.add('hidden');
    document.getElementById('mp-view-create')?.classList.add('hidden');
    document.getElementById('mp-view-browse')?.classList.remove('hidden');
    document.getElementById('mp-tab-browse')?.classList.add('active');
    document.getElementById('mp-tab-create')?.classList.remove('active');
  },

  showWaitingLobby() {
    if (!this.roomMeta) return;
    document.getElementById('mp-view-browse').classList.add('hidden');
    document.getElementById('mp-view-create').classList.add('hidden');
    document.getElementById('mp-view-lobby').classList.remove('hidden');

    document.getElementById('lobby-lock-badge').textContent = this.roomMeta.hasPassword ? (getLang()==='en' ? '🔒 LOCKED' : '🔒 ล็อครหัส') : (getLang()==='en' ? '🔓 PUBLIC' : '🔓 สาธารณะ');
    document.getElementById('lobby-room-title').textContent = this.roomMeta.name;
    const stg = STAGE_CONFIGS[this.roomMeta.stageIndex]; document.getElementById('lobby-stage-name').textContent = (getLang()==='en' ? stg?.nameEn : stg?.name) || 'ด่าน 01';
    const diffEl = document.getElementById('lobby-diff-name');
    if (diffEl) diffEl.textContent = (this.roomMeta.difficulty || 'normal').toUpperCase();
    document.getElementById('lobby-room-id').textContent = this.roomMeta.code;

    const startBtn = document.getElementById('btn-lobby-start');
    if (this.isHost) {
      startBtn.disabled = false;
      startBtn.textContent = t('btn_lobby_start');
    } else {
      startBtn.disabled = true;
      startBtn.textContent = t('btn_wait_host');
    }

    this.renderLobbyPlayers();
  },

  renderLobbyPlayers() {
    const list = document.getElementById('lobby-player-list');
    if (!list || !this.roomMeta) return;
    list.innerHTML = this.roomMeta.players.map((p, idx) => `
      <div class="lobby-player-row">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="width:14px;height:14px;border-radius:50%;background:${p.color};display:inline-block;border:2px solid #fff;"></span>
          <strong>${p.name}</strong>
          ${idx === 0 ? '<span class="badge">HOST</span>' : '<span class="badge" style="background:rgba(34,197,94,0.2);color:#22c55e;">READY</span>'}
        </div>
        <small style="color:#94a3b8;">ENGINE LV.${p.upgrades?.engine || 1}</small>
      </div>
    `).join('');
  },

  renderRoomList() {
    const list = document.getElementById('mp-room-list');
    if (!list) return;
    const now = Date.now();
    const activeRooms = [];
    for (const [code, room] of this.discoveredRooms.entries()) {
      if (now - room.lastSeen < 5000) activeRooms.push(room);
      else this.discoveredRooms.delete(code);
    }

    if (activeRooms.length === 0) {
      list.innerHTML = `<div class="mp-empty">${t('mp_empty')}</div>`;
      return;
    }

    list.innerHTML = activeRooms.map(r => `
      <div class="mp-room-item">
        <div>
          <h4>${r.hasPassword ? '🔒' : '🔓'} ${r.name} <span style="color:#facc15;font-size:0.78rem;">[${r.code}]</span></h4>
          <small>${STAGE_CONFIGS[r.stageIndex]?.name || 'STAGE 01'} • ผู้เล่น ${r.players.length}/4 คน</small>
        </div>
        <button class="mp-action-btn" style="padding:8px 14px;" data-join-code="${r.code}" data-has-pass="${r.hasPassword}">เข้าห้อง</button>
      </div>
    `).join('');

    list.querySelectorAll('button[data-join-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.joinCode;
        const hasPass = btn.dataset.hasPass === 'true';
        let pass = '';
        if (hasPass) {
          pass = prompt('ห้องนี้ตั้งรหัสผ่านไว้ กรุณากรอกรหัสผ่าน:') || '';
        }
        this.joinRoom(code, pass);
      });
    });
  }
};
