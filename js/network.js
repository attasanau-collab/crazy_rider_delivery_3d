// ==========================================
// network.js - ระบบห้องเล่นหลายคนออนไลน์ (PeerJS WebRTC + Local BroadcastChannel)
// ==========================================

const NetLobby = {
  peer: null,
  peerId: null,
  bc: null,
  isHost: false,
  currentRoom: null,
  connections: [],
  hostConn: null,
  discoveredRooms: {},
  announceTimer: null,
  lastSyncSent: 0,

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  initDiscovery() {
    if (!this.bc && typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel('crazy_rider_lan_discovery_v1');
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || !msg.type) return;
        if (msg.type === 'ROOM_ANNOUNCE' && msg.room) {
          this.discoveredRooms[msg.room.code] = { ...msg.room, lastSeen: Date.now() };
          this.renderRoomList();
        } else if (msg.type === 'ROOM_CLOSED' && msg.code) {
          delete this.discoveredRooms[msg.code];
          this.renderRoomList();
        } else if (msg.type === 'WHO_IS_THERE' && this.isHost && this.currentRoom) {
          this.broadcastRoomAnnounce();
        }
      };
      this.bc.postMessage({ type: 'WHO_IS_THERE' });
    }
  },

  broadcastRoomAnnounce() {
    if (!this.bc || !this.currentRoom) return;
    this.bc.postMessage({
      type: 'ROOM_ANNOUNCE',
      room: {
        code: this.currentRoom.code,
        name: this.currentRoom.name,
        hasPassword: !!this.currentRoom.password,
        stageIndex: this.currentRoom.stageIndex,
        difficulty: this.currentRoom.difficulty,
        playerCount: this.currentRoom.players.length,
        maxPlayers: 4
      }
    });
  },

  renderRoomList() {
    const listEl = document.getElementById('mp-room-list');
    if (!listEl) return;

    const now = Date.now();
    Object.keys(this.discoveredRooms).forEach(k => {
      if (now - this.discoveredRooms[k].lastSeen > 8000) delete this.discoveredRooms[k];
    });

    const rooms = Object.values(this.discoveredRooms);
    if (rooms.length === 0) {
      listEl.innerHTML = `<div class="mp-empty">${t('mp_empty')}</div>`;
      return;
    }

    const isTh = getLang() !== 'en';
    listEl.innerHTML = '';
    rooms.forEach(r => {
      const stageCfg = STAGE_CONFIGS[r.stageIndex || 0];
      const stageTitle = stageCfg ? (isTh ? stageCfg.name : stageCfg.nameEn) : 'Stage 01';
      const item = document.createElement('div');
      item.className = 'mp-room-item';
      item.innerHTML = `
        <div>
          <h4>${r.hasPassword ? '🔒' : '🔓'} ${r.name} <span style="color:#38bdf8">[${r.code}]</span></h4>
          <small>${stageTitle} • ${r.playerCount}/${r.maxPlayers}</small>
        </div>
        <button class="mp-action-btn">${t('btn_join')}</button>
      `;
      item.querySelector('button').addEventListener('click', () => {
        const passInput = document.getElementById('mp-join-pass-input')?.value || '';
        this.joinRoom(r.code, passInput);
      });
      listEl.appendChild(item);
    });
  },

  createRoom({ name, password, stageIndex, difficulty = 'normal' }) {
    this.leaveRoom();
    this.initDiscovery();

    const code = this.generateRoomCode();
    const cleanName = (name || '').trim() || `ห้องซิ่งส่งด่วน #${code.slice(0, 3)}`;
    const cleanPass = (password || '').trim();

    this.isHost = true;
    this.currentRoom = {
      code,
      name: cleanName,
      password: cleanPass,
      stageIndex: stageIndex || 0,
      difficulty: difficulty || 'normal',
      players: [
        {
          id: 'host',
          name: 'RIDER 01 (HOST)',
          color: GameState.save.color,
          character: GameState.save.character,
          vehicleType: GameState.save.selectedVehicle,
          upgrades: GameState.save.upgrades
        }
      ]
    };

    if (typeof Peer !== 'undefined') {
      try {
        this.peer = new Peer(`CRAZYRIDER_${code}`);
        this.peer.on('open', (id) => {
          this.peerId = id;
          this.updateLobbyUI();
        });
        this.peer.on('connection', (conn) => {
          this.handleIncomingClient(conn);
        });
        this.peer.on('error', () => {
          showToast('⚠️ เปิดโหมดห้อง LAN ในเครื่อง (PeerJS ออฟไลน์)');
        });
      } catch (e) {}
    }

    this.broadcastRoomAnnounce();
    clearInterval(this.announceTimer);
    this.announceTimer = setInterval(() => this.broadcastRoomAnnounce(), 2500);
    this.updateLobbyUI();
  },

  handleIncomingClient(conn) {
    conn.on('open', () => {
      conn.on('data', (data) => {
        if (!data || !data.type) return;

        if (data.type === 'JOIN_REQ') {
          if (this.currentRoom.password && data.password !== this.currentRoom.password) {
            conn.send({ type: 'JOIN_ERR', reason: 'รหัสผ่านห้องไม่ถูกต้อง!' });
            setTimeout(() => conn.close(), 300);
            return;
          }
          if (this.currentRoom.players.length >= 4) {
            conn.send({ type: 'JOIN_ERR', reason: 'ห้องเต็มแล้ว (สูงสุด 4 คน)' });
            setTimeout(() => conn.close(), 300);
            return;
          }

          const newPlayer = {
            id: conn.peer,
            name: `RIDER 0${this.currentRoom.players.length + 1}`,
            color: data.color || '#007aff',
            character: data.character || GameState.save.character,
            vehicleType: data.vehicleType || 'scooter',
            upgrades: data.upgrades || { engine: 1, accel: 1, handling: 1, rack: 1 }
          };
          this.currentRoom.players.push(newPlayer);
          this.connections.push(conn);

          conn.send({ type: 'JOIN_OK', room: this.currentRoom, yourId: newPlayer.id });
          this.broadcastToClients({ type: 'ROOM_SYNC', room: this.currentRoom });
          this.updateLobbyUI();
          this.broadcastRoomAnnounce();
        } else if (data.type === 'PLAYER_STATE') {
          this.broadcastToClients({ type: 'PLAYER_STATE', playerId: conn.peer, state: data.state }, conn.peer);
          if (typeof applyRemoteRacerState === 'function') {
            applyRemoteRacerState(conn.peer, data.state);
          }
        }
      });

      conn.on('close', () => {
        this.connections = this.connections.filter(c => c !== conn);
        if (this.currentRoom) {
          this.currentRoom.players = this.currentRoom.players.filter(p => p.id !== conn.peer);
          this.broadcastToClients({ type: 'ROOM_SYNC', room: this.currentRoom });
          this.updateLobbyUI();
        }
      });
    });
  },

  joinRoom(codeOrName, password = '') {
    let targetCode = (codeOrName || '').trim().toUpperCase();
    if (!targetCode) {
      showToast('❌ กรุณากรอกรหัสห้อง (ROOM ID) ก่อนเข้าร่วม');
      return;
    }

    const foundByName = Object.values(this.discoveredRooms).find(
      r => r.name.toUpperCase() === targetCode || r.code === targetCode
    );
    if (foundByName) targetCode = foundByName.code;

    if (typeof Peer === 'undefined') {
      showToast('❌ ไม่สามารถโหลดระบบออนไลน์ได้ กรุณาตรวจสอบอินเทอร์เน็ต');
      return;
    }

    this.leaveRoom();
    this.isHost = false;
    showToast(`🔄 กำลังเชื่อมต่อเข้าห้อง ${targetCode}...`);

    this.peer = new Peer();
    this.peer.on('open', (myId) => {
      this.peerId = myId;
      const conn = this.peer.connect(`CRAZYRIDER_${targetCode}`, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        conn.send({
          type: 'JOIN_REQ',
          password: (password || '').trim(),
          color: GameState.save.color,
          character: GameState.save.character,
          vehicleType: GameState.save.selectedVehicle,
          upgrades: GameState.save.upgrades
        });
      });

      conn.on('data', (data) => {
        if (!data || !data.type) return;
        if (data.type === 'JOIN_ERR') {
          showToast(`❌ ${data.reason}`);
          this.leaveRoom();
        } else if (data.type === 'JOIN_OK') {
          this.currentRoom = data.room;
          this.peerId = data.yourId;
          this.updateLobbyUI();
          showToast(`✅ เข้าห้อง "${data.room.name}" สำเร็จ!`);
        } else if (data.type === 'ROOM_SYNC') {
          this.currentRoom = data.room;
          this.updateLobbyUI();
        } else if (data.type === 'START_RACE') {
          this.currentRoom = data.room;
          if (typeof launchOnlineMultiplayerRace === 'function') {
            launchOnlineMultiplayerRace(this.currentRoom, this.peerId);
          }
        } else if (data.type === 'PLAYER_STATE') {
          if (typeof applyRemoteRacerState === 'function') {
            applyRemoteRacerState(data.playerId, data.state);
          }
        }
      });

      conn.on('close', () => {
        showToast('⚠️ หลุดการเชื่อมต่อจากห้อง');
        this.leaveRoom();
      });
    });

    this.peer.on('error', () => {
      showToast(`❌ ไม่พบห้องรหัส "${targetCode}" หรือหัวหน้าห้องปิดห้องไปแล้ว`);
    });
  },

  broadcastToClients(payload, excludePeerId = null) {
    this.connections.forEach(c => {
      if (c.open && c.peer !== excludePeerId) {
        c.send(payload);
      }
    });
  },

  hostStartRace() {
    if (!this.isHost || !this.currentRoom) return;
    this.broadcastToClients({ type: 'START_RACE', room: this.currentRoom });
    if (typeof launchOnlineMultiplayerRace === 'function') {
      launchOnlineMultiplayerRace(this.currentRoom, 'host');
    }
  },

  sendLocalState(stateObj) {
    const now = performance.now();
    if (now - this.lastSyncSent < 45) return;
    this.lastSyncSent = now;

    if (this.isHost) {
      this.broadcastToClients({ type: 'PLAYER_STATE', playerId: 'host', state: stateObj });
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'PLAYER_STATE', state: stateObj });
    }
  },

  updateLobbyUI() {
    if (!this.currentRoom) return;
    const isTh = getLang() !== 'en';
    document.getElementById('mp-view-browse').classList.add('hidden');
    document.getElementById('mp-view-create').classList.add('hidden');
    document.getElementById('mp-view-lobby').classList.remove('hidden');

    const lockBadge = document.getElementById('lobby-lock-badge');
    lockBadge.textContent = this.currentRoom.password
      ? (isTh ? '🔒 มีรหัสผ่าน' : '🔒 PRIVATE')
      : (isTh ? '🔓 สาธารณะ' : '🔓 PUBLIC');
    document.getElementById('lobby-room-title').textContent = this.currentRoom.name;

    const stageCfg = STAGE_CONFIGS[this.currentRoom.stageIndex || 0];
    document.getElementById('lobby-stage-name').textContent = stageCfg
      ? (isTh ? stageCfg.name : stageCfg.nameEn)
      : 'Stage 01';

    const diffCfg = DIFFICULTY_CONFIG[this.currentRoom.difficulty || 'normal'];
    const diffEl = document.getElementById('lobby-diff-name');
    if (diffEl && diffCfg) {
      diffEl.textContent = isTh ? diffCfg.labelTh : diffCfg.labelEn;
    }

    document.getElementById('lobby-room-id').textContent = this.currentRoom.code;

    const list = document.getElementById('lobby-player-list');
    list.innerHTML = '';
    this.currentRoom.players.forEach(p => {
      const veh = VEHICLE_CATALOG.find(v => v.id === p.vehicleType) || VEHICLE_CATALOG[0];
      const vehName = isTh ? veh.thName : veh.name;
      const row = document.createElement('div');
      row.className = 'lobby-player-row';
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${p.color};"></span>
          <b>${p.name}</b>
        </div>
        <span style="font-size:0.78rem;color:#94a3b8;">${veh.icon} ${vehName}</span>
      `;
      list.appendChild(row);
    });

    const startBtn = document.getElementById('btn-lobby-start');
    startBtn.style.display = this.isHost ? 'inline-block' : 'none';
  },

  leaveRoom() {
    if (this.isHost && this.currentRoom && this.bc) {
      this.bc.postMessage({ type: 'ROOM_CLOSED', code: this.currentRoom.code });
    }
    clearInterval(this.announceTimer);
    this.connections.forEach(c => c.close());
    this.connections = [];
    if (this.hostConn) {
      this.hostConn.close();
      this.hostConn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.isHost = false;
    this.currentRoom = null;

    const browseView = document.getElementById('mp-view-browse');
    const lobbyView = document.getElementById('mp-view-lobby');
    if (browseView && lobbyView) {
      lobbyView.classList.add('hidden');
      browseView.classList.remove('hidden');
      document.getElementById('mp-tab-browse')?.classList.add('active');
      document.getElementById('mp-tab-create')?.classList.remove('active');
      this.renderRoomList();
    }
  }
};
