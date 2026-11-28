// ==========================================
// stages.js - ระบบสร้าง 5 ด่าน 3 มิติพร้อมฉากภูเขา ลำธาร และสิ่งแวดล้อมตระการตา
// ==========================================

const HOUSE_TYPES = [
  { key: 'red', labelTh: 'บ้านแดง', labelEn: 'RED HOUSE', hex: 0xff3b30, badgeClass: 'red', x: -7 },
  { key: 'blue', labelTh: 'บ้านน้ำเงิน', labelEn: 'BLUE HOUSE', hex: 0x007aff, badgeClass: 'blue', x: 0 },
  { key: 'yellow', labelTh: 'บ้านเหลือง', labelEn: 'YELLOW HOUSE', hex: 0xfacc15, badgeClass: 'yellow', x: 7 }
];

const STAGE_CONFIGS = [
  {
    name: 'ด่าน 01: หุบเขาน้ำตก & สะพานไม้',
    nameEn: 'STAGE 01: WATERFALL VALLEY',
    skyColor: 0x38bdf8,
    fogColor: 0x7dd3fc,
    roadColor: 0x334155,
    accentColor: 0x22c55e,
    liquidColor: 0x0284c7,
    theme: 'valley',
    length: 560,
    segments: [
      { len: 55, w: 14, gap: 0, slope: 0, xOffset: 0 },
      { len: 36, w: 13, gap: 0, slope: 0.14, xOffset: 0 },
      { len: 38, w: 12.5, gap: 0, slope: -0.14, xOffset: 0 },
      { len: 42, w: 13, gap: 6, slope: 0, xOffset: 0 },
      { len: 38, w: 11.5, gap: 0, slope: 0.15, xOffset: -2.0 },
      { len: 40, w: 11.5, gap: 5, slope: -0.12, xOffset: 2.0 },
      { len: 38, w: 11.0, gap: 0, slope: 0, xOffset: 0, movingAmp: 3.6, movingSpeed: 1.5 },
      { len: 42, w: 12.0, gap: 6, slope: 0.12, xOffset: 0 },
      { len: 40, w: 12.5, gap: 0, slope: -0.12, xOffset: 0 },
      { len: 45, w: 13.5, gap: 5, slope: 0, xOffset: 0 },
      { len: 70, w: 22, gap: 0, slope: 0, xOffset: 0, isFinish: true }
    ]
  },
  {
    name: 'ด่าน 02: โรงงานกังหันลอยฟ้า',
    nameEn: 'STAGE 02: SKY WINDMILL FACTORY',
    skyColor: 0xfdba74,
    fogColor: 0xfed7aa,
    roadColor: 0x1e293b,
    accentColor: 0xf97316,
    liquidColor: 0x0369a1,
    theme: 'factory',
    length: 620,
    segments: [
      { len: 48, w: 13.5, gap: 0, slope: 0, xOffset: 0 },
      { len: 36, w: 12.0, gap: 0, slope: 0.16, xOffset: 0 },
      { len: 36, w: 11.0, gap: 7, slope: -0.14, xOffset: -2.5 },
      { len: 34, w: 10.5, gap: 0, slope: 0, xOffset: 0, movingAmp: 4.5, movingSpeed: 1.85 },
      { len: 38, w: 11.5, gap: 6, slope: 0.15, xOffset: 2.5 },
      { len: 38, w: 11.5, gap: 0, slope: -0.15, xOffset: 0, windForce: 11.5 },
      { len: 34, w: 10.5, gap: 7, slope: 0, xOffset: -2.0 },
      { len: 36, w: 10.5, gap: 0, slope: 0.14, xOffset: 0, movingAmp: 4.8, movingSpeed: 2.0 },
      { len: 40, w: 12.0, gap: 6, slope: -0.14, xOffset: 0 },
      { len: 42, w: 12.5, gap: 0, slope: 0, xOffset: 0, windForce: -11.5 },
      { len: 72, w: 22, gap: 0, slope: 0, xOffset: 0, isFinish: true }
    ]
  },
  {
    name: 'ด่าน 03: ป้อมปราการภูเขาไฟลาวาเดือด',
    nameEn: 'STAGE 03: LAVA VOLCANO FORTRESS',
    skyColor: 0x450a0a,
    fogColor: 0x991b1b,
    roadColor: 0x18181b,
    accentColor: 0xef4444,
    liquidColor: 0xf97316,
    theme: 'volcano',
    length: 680,
    segments: [
      { len: 45, w: 13.0, gap: 0, slope: 0, xOffset: 0 },
      { len: 34, w: 11.5, gap: 0, slope: 0.18, xOffset: 0 },
      { len: 34, w: 10.5, gap: 8, slope: -0.16, xOffset: -3.0 },
      { len: 32, w: 10.0, gap: 7, slope: 0, xOffset: 0, movingAmp: 5.2, movingSpeed: 2.2 },
      { len: 36, w: 11.0, gap: 0, slope: 0.18, xOffset: 3.0, windForce: 13.5 },
      { len: 36, w: 10.5, gap: 8, slope: -0.18, xOffset: 0 },
      { len: 32, w: 10.0, gap: 7, slope: 0, xOffset: -2.5, movingAmp: 5.4, movingSpeed: 2.35 },
      { len: 36, w: 11.0, gap: 8, slope: 0.16, xOffset: 2.5 },
      { len: 38, w: 11.5, gap: 0, slope: -0.16, xOffset: 0, windForce: -13.5 },
      { len: 35, w: 10.5, gap: 8, slope: 0, xOffset: 0 },
      { len: 75, w: 22, gap: 0, slope: 0, xOffset: 0, isFinish: true }
    ]
  },
  {
    name: 'ด่าน 04: มหานครนีออนไซเบอร์',
    nameEn: 'STAGE 04: NEON CYBER METROPOLIS',
    skyColor: 0x0f172a,
    fogColor: 0x1e1b4b,
    roadColor: 0x090d16,
    accentColor: 0x38bdf8,
    liquidColor: 0x6366f1,
    theme: 'cyber',
    length: 720,
    segments: [
      { len: 46, w: 13.0, gap: 0, slope: 0, xOffset: 0 },
      { len: 36, w: 11.5, gap: 0, slope: 0.18, xOffset: 0 },
      { len: 36, w: 10.5, gap: 8, slope: -0.18, xOffset: 3.2 },
      { len: 34, w: 10.0, gap: 7, slope: 0, xOffset: 0, movingAmp: 5.5, movingSpeed: 2.4 },
      { len: 38, w: 11.0, gap: 0, slope: 0.2, xOffset: -3.2 },
      { len: 38, w: 11.0, gap: 8, slope: -0.2, xOffset: 0, windForce: 14.0 },
      { len: 34, w: 10.0, gap: 8, slope: 0, xOffset: 2.5, movingAmp: 5.5, movingSpeed: 2.5 },
      { len: 38, w: 11.5, gap: 7, slope: 0.16, xOffset: -2.5 },
      { len: 40, w: 12.0, gap: 0, slope: -0.16, xOffset: 0 },
      { len: 76, w: 22, gap: 0, slope: 0, xOffset: 0, isFinish: true }
    ]
  },
  {
    name: 'ด่าน 05: ยอดเขาน้ำแข็งพายุหิมะ',
    nameEn: 'STAGE 05: FROZEN GLACIER PEAK',
    skyColor: 0xbae6fd,
    fogColor: 0xe0f2fe,
    roadColor: 0x0284c7,
    accentColor: 0xf8fafc,
    liquidColor: 0x0369a1,
    theme: 'ice',
    length: 760,
    segments: [
      { len: 48, w: 13.5, gap: 0, slope: 0, xOffset: -2.0 },
      { len: 38, w: 11.5, gap: 0, slope: 0.16, xOffset: 0 },
      { len: 38, w: 11.0, gap: 7, slope: -0.18, xOffset: 2.5 },
      { len: 35, w: 10.2, gap: 8, slope: 0, xOffset: 0, movingAmp: 5.0, movingSpeed: 2.1 },
      { len: 40, w: 11.0, gap: 0, slope: 0.18, xOffset: 0, windForce: -15.0 },
      { len: 38, w: 10.5, gap: 8, slope: -0.18, xOffset: -3.0 },
      { len: 35, w: 10.2, gap: 8, slope: 0, xOffset: 0, movingAmp: 5.6, movingSpeed: 2.4 },
      { len: 40, w: 11.5, gap: 7, slope: 0.18, xOffset: 3.0, windForce: 15.0 },
      { len: 40, w: 12.0, gap: 0, slope: -0.18, xOffset: 0 },
      { len: 78, w: 22, gap: 0, slope: 0, xOffset: 0, isFinish: true }
    ]
  }
];

function buildStageScenery(worldGroup, cfg, totalLen) {
  const theme = cfg.theme || 'valley';
  const rotors = [];

  if (theme === 'valley') {
    const mountainMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const peakSnowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
    const waterfallMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 });

    for (let z = 10; z > -totalLen - 80; z -= 38) {
      [-1, 1].forEach(side => {
        const mHeight = 32 + Math.abs(Math.sin(z * 0.13 + side)) * 34;
        const mRadius = 20 + Math.abs(Math.cos(z * 0.09)) * 14;
        const mX = side * (36 + Math.abs(Math.sin(z * 0.05)) * 18);

        const mountain = new THREE.Mesh(new THREE.ConeGeometry(mRadius, mHeight, 7), mountainMat);
        mountain.position.set(mX, mHeight / 2 - 11, z);
        worldGroup.add(mountain);

        if (mHeight > 48) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(mRadius * 0.36, mHeight * 0.32, 7), peakSnowMat);
          cap.position.set(mX, mHeight - mHeight * 0.16 - 11, z);
          worldGroup.add(cap);
        }

        if (Math.abs(Math.sin(z * 0.21 + side)) > 0.65) {
          const wf = new THREE.Mesh(new THREE.PlaneGeometry(5.5, mHeight * 0.75), waterfallMat);
          wf.position.set(mX - side * (mRadius * 0.45), mHeight * 0.35 - 10, z);
          wf.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          worldGroup.add(wf);
        }

        const treeX = side * (16 + Math.abs(Math.cos(z * 0.3)) * 8);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 3.5, 6), trunkMat);
        trunk.position.set(treeX, -8.5, z + 8);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.5, 7), leafMat);
        crown.position.set(treeX, -4.5, z + 8);
        worldGroup.add(trunk, crown);
      });
    }
  } else if (theme === 'factory') {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    for (let z = 0; z > -totalLen - 60; z -= 45) {
      [-1, 1].forEach(side => {
        const towerX = side * 26;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 42, 8), steelMat);
        tower.position.set(towerX, 10, z);
        worldGroup.add(tower);

        const rotor = new THREE.Group();
        rotor.position.set(towerX, 28, z + 1.8);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 11, 0.25), bladeMat);
          blade.position.y = 5.5;
          const holder = new THREE.Group();
          holder.rotation.z = (b * Math.PI * 2) / 3;
          holder.add(blade);
          rotor.add(holder);
        }
        worldGroup.add(rotor);
        rotors.push(rotor);
      });
    }
  } else if (theme === 'volcano') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
    const lavaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let z = 10; z > -totalLen - 80; z -= 42) {
      [-1, 1].forEach(side => {
        const vH = 38 + Math.abs(Math.sin(z * 0.11 + side)) * 30;
        const vR = 22 + Math.abs(Math.cos(z * 0.08)) * 12;
        const vX = side * 38;
        const volcano = new THREE.Mesh(new THREE.CylinderGeometry(vR * 0.28, vR, vH, 8), rockMat);
        volcano.position.set(vX, vH / 2 - 11, z);
        const crater = new THREE.Mesh(new THREE.CircleGeometry(vR * 0.26, 12), lavaGlowMat);
        crater.rotation.x = -Math.PI / 2;
        crater.position.set(vX, vH - 10.8, z);
        worldGroup.add(volcano, crater);
      });
    }
  } else if (theme === 'cyber') {
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 });
    const neonStripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pinkStripMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let z = 10; z > -totalLen - 80; z -= 32) {
      [-1, 1].forEach(side => {
        const h = 30 + Math.abs(Math.sin(z * 0.17 + side)) * 45;
        const bx = side * (24 + Math.abs(Math.cos(z * 0.1)) * 10);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(11, h, 11), bldgMat);
        bldg.position.set(bx, h / 2 - 11, z);
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, h * 0.85, 0.5),
          side > 0 ? neonStripMat : pinkStripMat
        );
        strip.position.set(bx - side * 5.6, h / 2 - 11, z);
        worldGroup.add(bldg, strip);
      });
    }
  } else if (theme === 'ice') {
    const icePeakMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.25, metalness: 0.1 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.82 });
    for (let z = 10; z > -totalLen - 80; z -= 36) {
      [-1, 1].forEach(side => {
        const h = 34 + Math.abs(Math.sin(z * 0.12 + side)) * 34;
        const r = 18 + Math.abs(Math.cos(z * 0.09)) * 10;
        const ix = side * 34;
        const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), icePeakMat);
        peak.position.set(ix, h / 2 - 11, z);
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), crystalMat);
        crystal.position.set(side * 16, -6, z + 6);
        worldGroup.add(peak, crystal);
      });
    }
  }
  return rotors;
}

function buildStageWorld(scene, stageIndex) {
  const cfg = STAGE_CONFIGS[stageIndex % STAGE_CONFIGS.length];
  scene.background = new THREE.Color(cfg.skyColor);
  scene.fog = new THREE.Fog(cfg.fogColor, 70, 320);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const platforms = [];
  const boostPads = [];
  const bouncePads = [];
  const windZones = [];
  const obstacles = [];
  const cargoPickups = [];
  const itemBoxes = [];
  const finishHouses = [];

  const roadMat = new THREE.MeshStandardMaterial({ color: cfg.roadColor, roughness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.35, metalness: 0.25 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  let cursorZ = 16;
  let cursorY = 0;
  let cursorX = 0;

  cfg.segments.forEach((seg, idx) => {
    cursorZ -= seg.gap;

    const segLen = seg.len;
    const w = seg.w;
    const zStart = cursorZ;
    const zEnd = cursorZ - segLen;
    const yStart = cursorY;
    const yEnd = seg.isFinish ? cursorY : cursorY + segLen * (seg.slope || 0);
    const xStart = cursorX;
    const xEnd = seg.isFinish ? cursorX : cursorX + (seg.xOffset || 0);

    const midZ = (zStart + zEnd) / 2;
    const midY = (yStart + yEnd) / 2;
    const midX = (xStart + xEnd) / 2;
    const dy = yEnd - yStart;
    const dx = xEnd - xStart;
    const slopeAngle = Math.atan2(dy, segLen);
    const yawAngle = -Math.atan2(dx, segLen);
    const actualLen = Math.hypot(segLen, dy, dx);

    const segGroup = new THREE.Group();
    segGroup.position.set(midX, midY, midZ);
    segGroup.rotation.order = 'YXZ';
    segGroup.rotation.y = yawAngle;
    segGroup.rotation.x = slopeAngle;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, actualLen), roadMat);
    deck.position.set(0, -0.7, 0);
    deck.receiveShadow = true;
    segGroup.add(deck);

    // เส้นปะกลางถนนเพิ่มมิติความเร็ว
    const centerLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, actualLen * 0.92),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 })
    );
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(0, 0.02, 0);
    segGroup.add(centerLine);

    if (seg.movingAmp) {
      const sideGlow = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.5, 0.3, actualLen + 0.3),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      sideGlow.position.set(0, -0.25, 0);
      segGroup.add(sideGlow);
    }

    if (!seg.isFinish && Math.abs(seg.slope || 0) < 0.05 && !seg.movingAmp && idx % 2 === 1) {
      [-w / 2 + 0.25, w / 2 - 0.25].forEach(rx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, actualLen), railMat);
        rail.position.set(rx, 0.32, 0);
        rail.castShadow = true;
        segGroup.add(rail);
      });
    }

    worldGroup.add(segGroup);

    if (!seg.movingAmp) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 28, 3.2), pillarMat);
      pillar.position.set(midX, midY - 14.5, midZ);
      worldGroup.add(pillar);
    }

    const platData = {
      mesh: segGroup,
      zStart,
      zEnd,
      yStart,
      yEnd,
      xStart,
      xEnd,
      w,
      slope: dy / segLen,
      baseX: midX,
      x: midX,
      deltaX: 0,
      movingAmp: seg.movingAmp || 0,
      movingSpeed: seg.movingSpeed || 1.6,
      phase: idx * 1.1
    };
    platforms.push(platData);

    const getSurfaceAtRatio = (r) => ({
      x: xStart + (xEnd - xStart) * r,
      y: yStart + (yEnd - yStart) * r,
      z: zStart - segLen * r
    });

    if (seg.windForce) {
      const wp = getSurfaceAtRatio(0.5);
      const dirX = seg.windForce > 0 ? 1 : -1;
      const fanGroup = new THREE.Group();
      fanGroup.position.set(wp.x - dirX * (w / 2 + 2.2), wp.y + 1.8, wp.z);
      const housing = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.2, 1.2, 16),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 })
      );
      housing.rotation.z = Math.PI / 2;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 3.8, 0.5),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      fanGroup.add(housing, blade);
      worldGroup.add(fanGroup);

      windZones.push({
        zStart,
        zEnd,
        y: wp.y,
        dirX,
        force: Math.abs(seg.windForce),
        blade
      });
    }

    if (!seg.isFinish && idx > 0) {
      if (idx % 2 === 1) {
        const bp = getSurfaceAtRatio(0.45);
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.14, 5.2),
          new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
        );
        pad.position.set(bp.x, bp.y + 0.08, bp.z);
        pad.rotation.x = slopeAngle;
        worldGroup.add(pad);
        boostPads.push({ x: bp.x, y: bp.y, z: bp.z, radius: 3.1 });
      }

      if (idx === 2 || idx === 5 || idx === 8) {
        const sp = getSurfaceAtRatio(0.75);
        const bounceMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(1.85, 2.1, 0.35, 20),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        bounceMesh.position.set(sp.x, sp.y + 0.18, sp.z);
        worldGroup.add(bounceMesh);
        bouncePads.push({ x: sp.x, y: sp.y, z: sp.z, radius: 2.3 });
      }

      const cp = getSurfaceAtRatio(0.32);
      const cargoMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.15, 1.15),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
      );
      cargoMesh.position.set(cp.x + (idx % 2 === 0 ? -2.2 : 2.2), cp.y + 1.1, cp.z);
      cargoMesh.castShadow = true;
      worldGroup.add(cargoMesh);
      cargoPickups.push({ mesh: cargoMesh, baseY: cp.y + 1.1, active: true, respawnTimer: 0 });

      const ip = getSurfaceAtRatio(0.68);
      const boxMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.3, 1.3),
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x581c87,
          emissiveIntensity: 0.65
        })
      );
      boxMesh.position.set(ip.x + (idx % 2 === 0 ? 2.2 : -2.2), ip.y + 1.25, ip.z);
      boxMesh.castShadow = true;
      worldGroup.add(boxMesh);
      itemBoxes.push({ mesh: boxMesh, baseY: ip.y + 1.25, active: true, respawnTimer: 0 });

      if (!seg.movingAmp) {
        const op = getSurfaceAtRatio(0.55);
        const pattern = (idx + stageIndex) % 5;

        if (pattern === 0) {
          const boulder = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.5, 1),
            new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
          );
          boulder.position.set(op.x, op.y + 1.5, op.z);
          boulder.castShadow = true;
          worldGroup.add(boulder);
          obstacles.push({
            type: 'boulder',
            mesh: boulder,
            baseX: op.x,
            baseY: op.y,
            z: op.z,
            phase: idx * 1.4,
            speedMult: 1 + stageIndex * 0.25
          });
        } else if (pattern === 1) {
          const sweeperGroup = new THREE.Group();
          sweeperGroup.position.set(op.x, op.y, op.z);
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(6.6, 0.9, 0.9),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x881337 })
          );
          bar.position.y = 0.7;
          bar.castShadow = true;
          sweeperGroup.add(bar);
          worldGroup.add(sweeperGroup);
          obstacles.push({
            type: 'sweeper',
            mesh: sweeperGroup,
            bar,
            baseX: op.x,
            baseY: op.y,
            z: op.z,
            phase: idx * 0.9,
            speedMult: 1 + stageIndex * 0.22
          });
        } else if (pattern === 2) {
          const bumper = new THREE.Mesh(
            new THREE.CylinderGeometry(1.6, 1.8, 2.2, 16),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.5 })
          );
          bumper.position.set(op.x + (idx % 2 === 0 ? -2.0 : 2.0), op.y + 1.1, op.z);
          bumper.castShadow = true;
          worldGroup.add(bumper);
          obstacles.push({
            type: 'bumper',
            mesh: bumper,
            baseX: bumper.position.x,
            baseY: op.y,
            z: op.z
          });
        } else if (pattern === 3) {
          const hammerGroup = new THREE.Group();
          hammerGroup.position.set(op.x, op.y, op.z);
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.55, 2.8, 12),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
          );
          post.position.y = 1.4;
          hammerGroup.add(post);

          const arm = new THREE.Mesh(
            new THREE.BoxGeometry(10.5, 0.7, 0.7),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12 })
          );
          arm.position.y = 1.15;
          arm.castShadow = true;
          hammerGroup.add(arm);
          worldGroup.add(hammerGroup);

          obstacles.push({
            type: 'hammer',
            mesh: hammerGroup,
            arm,
            baseX: op.x,
            baseY: op.y,
            z: op.z
          });
        } else {
          const archGroup = new THREE.Group();
          archGroup.position.set(op.x, op.y, op.z);
          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(w + 2, 0.6, 0.6),
            new THREE.MeshStandardMaterial({ color: 0x475569 })
          );
          beam.position.y = 7.5;
          archGroup.add(beam);

          const pivot = new THREE.Group();
          pivot.position.y = 7.5;
          const chain = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.12, 5.6, 8),
            new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
          );
          chain.position.y = -2.8;
          const fireBall = new THREE.Mesh(
            new THREE.SphereGeometry(1.35, 14, 14),
            new THREE.MeshStandardMaterial({ color: 0xff2d55, emissive: 0xbe123c, emissiveIntensity: 0.7 })
          );
          fireBall.position.y = -5.8;
          pivot.add(chain, fireBall);
          archGroup.add(pivot);
          worldGroup.add(archGroup);

          obstacles.push({
            type: 'pendulum',
            mesh: archGroup,
            pivot,
            fireBall,
            baseX: op.x,
            baseY: op.y,
            z: op.z,
            phase: idx * 1.3,
            speedMult: 1 + stageIndex * 0.25
          });
        }
      }
    }

    cursorZ = zEnd;
    cursorY = yEnd;
    cursorX = xEnd;
  });

  const finishZ = cursorZ + 44;
  const finishY = cursorY;
  const finishX = cursorX;
  const totalLen = Math.abs(cursorZ) + 120;

  const liquidPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(340, totalLen + 260),
    new THREE.MeshBasicMaterial({
      color: cfg.liquidColor,
      transparent: true,
      opacity: 0.88
    })
  );
  liquidPlane.rotation.x = -Math.PI / 2;
  liquidPlane.position.set(0, -10.5, -totalLen / 2 + 30);
  worldGroup.add(liquidPlane);

  const rotors = buildStageScenery(worldGroup, cfg, totalLen);

  const archMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), archMat);
  leftPost.position.set(finishX - 10.5, finishY + 4.5, finishZ + 12);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), archMat);
  rightPost.position.set(finishX + 10.5, finishY + 4.5, finishZ + 12);
  const topBanner = new THREE.Mesh(new THREE.BoxGeometry(22, 1.5, 1.1), archMat);
  topBanner.position.set(finishX, finishY + 8.5, finishZ + 12);
  worldGroup.add(leftPost, rightPost, topBanner);

  HOUSE_TYPES.forEach(h => {
    const houseModel = createTargetHouseModel(h.key, h.hex);
    houseModel.position.set(finishX + h.x, finishY, finishZ - 14);
    worldGroup.add(houseModel);
    finishHouses.push({
      ...h,
      x: finishX + h.x,
      y: finishY,
      z: finishZ - 8.6
    });
  });

  return {
    config: cfg,
    worldGroup,
    platforms,
    boostPads,
    bouncePads,
    windZones,
    obstacles,
    cargoPickups,
    itemBoxes,
    finishHouses,
    finishZ,
    finishY,
    finishX,
    liquidPlane,
    rotors
  };
}
