// ==========================================
// stages.js - ด่าน 3D ขั้นเทพ: ทางโค้งเลี้ยว S-Curve / Chicane, ทางชัน, ทางดิ่ง, และความยากไต่ระดับ + ยาวขึ้นเรื่อยๆ
// ==========================================

const STAGE_CONFIGS = [
  {
    name: 'ด่าน 01 • หุบเขาน้ำตกมรกต', nameEn: 'STAGE 01 • EMERALD WATERFALL VALLEY',
    length: 1150,
    difficultyTier: 1,
    skyColor: 0x60a5fa,
    fogColor: 0xbae6fd,
    roadColor: 0x4ade80,
    curbColor: 0xffffff,
    liquidColor: 0x0284c7,
    liquidEmissive: 0x0369a1,
    theme: 'nature'
  },
  {
    name: 'ด่าน 02 • โรงงานกังหันลอยฟ้า', nameEn: 'STAGE 02 • SKY TURBINE FACTORY',
    length: 1480,
    difficultyTier: 2,
    skyColor: 0xfbbf24,
    fogColor: 0xfef3c7,
    roadColor: 0x64748b,
    curbColor: 0xfacc15,
    liquidColor: 0x38bdf8,
    liquidEmissive: 0x0284c7,
    theme: 'sky_factory'
  },
  {
    name: 'ด่าน 03 • ป้อมปราการลาวาเดือด', nameEn: 'STAGE 03 • BOILING LAVA FORTRESS',
    length: 1850,
    difficultyTier: 3,
    skyColor: 0x450a0a,
    fogColor: 0x7f1d1d,
    roadColor: 0x27272a,
    curbColor: 0xf97316,
    liquidColor: 0xea580c,
    liquidEmissive: 0xdc2626,
    theme: 'volcano'
  },
  {
    name: 'ด่าน 04 • มหานครนีออนไซเบอร์', nameEn: 'STAGE 04 • NEON CYBER METROPOLIS',
    length: 2250,
    difficultyTier: 4,
    skyColor: 0x090d16,
    fogColor: 0x311042,
    roadColor: 0x1e1b4b,
    curbColor: 0x38bdf8,
    liquidColor: 0x9333ea,
    liquidEmissive: 0x6b21a8,
    theme: 'cyber'
  },
  {
    name: 'ด่าน 05 • ยอดเขาธารน้ำแข็งขั้วโลก', nameEn: 'STAGE 05 • POLAR GLACIER PEAK',
    length: 2700,
    difficultyTier: 5,
    skyColor: 0xe0f2fe,
    fogColor: 0xf0f9ff,
    roadColor: 0x7dd3fc,
    curbColor: 0x0284c7,
    liquidColor: 0x0369a1,
    liquidEmissive: 0x075985,
    theme: 'glacier'
  }
];

const HOUSE_TYPES = [
  { key: 'red', labelTh: 'บ้านแดง', labelEn: 'RED HOUSE', color: 0xff3b30, badgeClass: 'red', xOffset: -10.5 },
  { key: 'blue', labelTh: 'บ้านน้ำเงิน', labelEn: 'BLUE HOUSE', color: 0x007aff, badgeClass: 'blue', xOffset: 0 },
  { key: 'yellow', labelTh: 'บ้านเหลือง', labelEn: 'YELLOW HOUSE', color: 0xffcc00, badgeClass: 'yellow', xOffset: 10.5 }
];

function buildStageWorld(scene, stageIdx) {
  const cfg = STAGE_CONFIGS[stageIdx] || STAGE_CONFIGS[0];
  const tier = cfg.difficultyTier || (stageIdx + 1);
  scene.background = new THREE.Color(cfg.skyColor);
  scene.fog = GameState.save.settings.fog
    ? new THREE.Fog(cfg.fogColor, 75, 340)
    : null;

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const platforms = [];
  const boostPads = [];
  const bouncePads = [];
  const windZones = [];
  const cargoPickups = [];
  const itemBoxes = [];
  const obstacles = [];
  const finishHouses = [];

  const roadMat = new THREE.MeshStandardMaterial({ color: cfg.roadColor, roughness: 0.72 });
  const curveRoadMat = new THREE.MeshStandardMaterial({ color: cfg.roadColor, roughness: 0.62, metalness: 0.12 });
  const rampUpMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.25 });
  const steepDropMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35, metalness: 0.35 });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
  const shortcutMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 });
  const movingMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.3, metalness: 0.4 });
  const iceSlipMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, roughness: 0.12, metalness: 0.3 });
  const curbMat = new THREE.MeshStandardMaterial({ color: cfg.curbColor, roughness: 0.5 });

  const liquidMat = new THREE.MeshStandardMaterial({
    color: cfg.liquidColor,
    emissive: cfg.liquidEmissive,
    emissiveIntensity: 0.48,
    roughness: 0.22
  });

  const liquidPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(580, cfg.length + 460),
    liquidMat
  );
  liquidPlane.rotation.x = -Math.PI / 2;
  liquidPlane.position.set(0, -11.5, -cfg.length / 2);
  worldGroup.add(liquidPlane);

  // รองรับทั้งทางตรง ทางโค้งเลี้ยว (xStart -> xEnd) ทางชันขึ้น (yStart -> yEnd) และทางดิ่งลง!
  function addSegmentPlatform(xStart, xEnd, yStart, yEnd, zStart, zEnd, w, thickness = 2.4, mat = roadMat, options = {}) {
    const dz = Math.abs(zStart - zEnd);
    const dx = xEnd - xStart;
    const dy = yEnd - yStart;
    const centerX = (xStart + xEnd) / 2;
    const centerY = (yStart + yEnd) / 2;
    const centerZ = (zStart + zEnd) / 2;

    const horizLen = Math.hypot(dx, dz);
    const actualLen = Math.hypot(horizLen, dy);
    const yawAngle = -Math.atan2(dx, dz); // หมุนเลี้ยวซ้าย/ขวาในระนาบ XZ
    const pitchAngle = Math.atan2(dy, horizLen); // เงยขึ้น/ก้มลงตามความชัน

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, actualLen), mat);
    mesh.position.set(centerX, centerY - thickness / 2, centerZ);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yawAngle;
    mesh.rotation.x = pitchAngle;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    worldGroup.add(mesh);

    if (options.withCurbs) {
      const curbGeo = new THREE.BoxGeometry(0.45, 0.32, actualLen);
      const leftCurb = new THREE.Mesh(curbGeo, curbMat);
      leftCurb.position.set(-w / 2 + 0.22, thickness / 2 + 0.16, 0);
      mesh.add(leftCurb);

      const rightCurb = new THREE.Mesh(curbGeo, curbMat);
      rightCurb.position.set(w / 2 - 0.22, thickness / 2 + 0.16, 0);
      mesh.add(rightCurb);
    }

    // ลูกศรบอกทิศทางโค้งบนพื้นถนนเมื่อเป็นทางเลี้ยว
    if (Math.abs(dx) > 2.2) {
      const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const chevCount = Math.max(2, Math.floor(actualLen / 14));
      for (let i = 1; i <= chevCount; i++) {
        const zOff = (i / (chevCount + 1) - 0.5) * actualLen;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.08, 0.7), arrowMat);
        bar.position.set(0, thickness / 2 + 0.05, zOff);
        mesh.add(bar);
      }
    }

    const platObj = {
      mesh,
      baseX: centerX,
      x: centerX,
      xStart,
      xEnd,
      yStart,
      yEnd,
      zStart,
      zEnd,
      z: centerZ,
      w,
      d: dz,
      slope: dy / Math.max(0.001, dz),
      isSlippery: !!options.isSlippery,
      movingAmp: options.movingAmp || 0,
      movingSpeed: options.movingSpeed || 1.6,
      phase: options.phase || 0
    };
    platforms.push(platObj);
    return platObj;
  }

  // Helper สร้างทางโค้ง S-Curve / โค้งหักศอกหลายช่วงต่อเนื่องให้เลี้ยวมันส์ๆ!
  function addCurvedRoad(startX, endX, y, zStart, totalLen, steps, width, mat = curveRoadMat, options = {}) {
    const stepLen = totalLen / steps;
    let prevX = startX;
    let prevZ = zStart;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      // Smooth S-curve interpolation
      const easeT = t * t * (3 - 2 * t);
      const nextX = startX + (endX - startX) * easeT;
      const nextZ = zStart - stepLen * i;
      addSegmentPlatform(prevX, nextX, y, y, prevZ, nextZ, width, 2.4, mat, { withCurbs: true, ...options });
      prevX = nextX;
      prevZ = nextZ;
    }
    return { endX: prevX, endZ: prevZ };
  }

  function addBoostPad(x, y, z) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.16, 4.8),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
    );
    pad.position.set(x, y + 0.09, z);
    worldGroup.add(pad);
    boostPads.push({ x, y, z, radius: 2.7 });
  }

  function addBouncePad(x, y, z) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.05, 0.32, 20),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    pad.position.set(x, y + 0.16, z);
    worldGroup.add(pad);
    bouncePads.push({ x, y, z, radius: 2.3 });
  }

  // ลูกเล่นใหม่: พัดลมยักษ์ / กระแสลมขวางทาง (Crosswind Fan Zone) พัดรถเซออกข้าง!
  function addWindZone(x, y, zStart, zEnd, dirX, force = 12) {
    const centerZ = (zStart + zEnd) / 2;
    const len = Math.abs(zStart - zEnd);

    // เสาพัดลมข้างทาง
    const fanGroup = new THREE.Group();
    fanGroup.position.set(x - dirX * 9.5, y + 2.4, centerZ);
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
    );
    housing.rotation.z = Math.PI / 2;
    fanGroup.add(housing);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 4.0, 0.55),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    fanGroup.add(blade);
    worldGroup.add(fanGroup);

    // เส้นกระแสลมบนพื้น
    const windStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(16, len),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    windStrip.rotation.x = -Math.PI / 2;
    windStrip.position.set(x, y + 0.12, centerZ);
    worldGroup.add(windStrip);

    windZones.push({ x, y, zStart, zEnd, dirX, force, blade });
  }

  // ฉากประดับสองข้างทางตลอดความยาวด่านที่ยาวขึ้น
  for (let z = 14; z > -cfg.length - 60; z -= 30) {
    [-1, 1].forEach(side => {
      const distX = 32 + Math.random() * 20;
      if (cfg.theme === 'nature') {
        const cliff = new THREE.Mesh(
          new THREE.ConeGeometry(8 + Math.random() * 6, 28 + Math.random() * 14, 6),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
        );
        cliff.position.set(side * (distX + 10), 4, z);
        worldGroup.add(cliff);

        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.7, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        trunk.position.set(side * distX, 0, z + 6);
        const leaves = new THREE.Mesh(
          new THREE.ConeGeometry(2.6, 6, 8),
          new THREE.MeshStandardMaterial({ color: 0x15803d })
        );
        leaves.position.y = 4.2;
        trunk.add(leaves);
        worldGroup.add(trunk);
      } else if (cfg.theme === 'sky_factory') {
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(4.5, 42, 4.5),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
        );
        tower.position.set(side * distX, 6, z);
        worldGroup.add(tower);
      } else if (cfg.theme === 'cyber') {
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(7, 50, 7),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 })
        );
        building.position.set(side * (distX + 5), 10, z);
        const neonBand = new THREE.Mesh(
          new THREE.BoxGeometry(7.3, 0.7, 7.3),
          new THREE.MeshBasicMaterial({ color: side > 0 ? 0x38bdf8 : 0xe879f9 })
        );
        neonBand.position.y = 8;
        building.add(neonBand);
        worldGroup.add(building);
      } else if (cfg.theme === 'glacier') {
        const iceberg = new THREE.Mesh(
          new THREE.ConeGeometry(9, 36, 4),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
        );
        iceberg.position.set(side * (distX + 7), 7, z);
        worldGroup.add(iceberg);
      } else {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(6, 34, 5),
          new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 })
        );
        spire.position.set(side * (distX + 6), 6, z);
        worldGroup.add(spire);
      }
    });
  }

  // สร้างโครงสร้างด่านแบบไต่ระดับความยาก (Progressive Difficulty) + ทางโค้งเลี้ยว + ลูกเล่นหลากหลาย
  let curZ = 16;
  let curY = 0;
  let curX = 0;
  let stepIndex = 0;

  // ยิ่งด่านสูง ถนนยิ่งแคบลงเล็กน้อย อุปสรรคถี่ขึ้น และลูกเล่นโหดขึ้น
  const baseRoadWidth = Math.max(12.5, 19.5 - stageIdx * 1.3);

  while (curZ > -cfg.length + 110) {
    const pattern = stepIndex % 7;

    if (stepIndex === 0) {
      // ช่วงออกตัวกว้างพร้อม Boost Pad
      addSegmentPlatform(0, 0, curY, curY, curZ, curZ - 76, 20, 2.8, roadMat, { withCurbs: true });
      addBoostPad(0, curY, curZ - 50);
      curZ -= 76;
    } else if (pattern === 1) {
      // ลูกเล่นที่ 1: ทางโค้งเลี้ยว S-Curve / Chicane 2 โค้งต่อเนื่อง!
      const curveSwing = (stepIndex % 2 === 0 ? 1 : -1) * (10 + stageIdx * 1.8);
      const midX = Math.max(-18, Math.min(18, curX + curveSwing));
      const endX = Math.max(-16, Math.min(16, curX - curveSwing * 0.65));

      const c1 = addCurvedRoad(curX, midX, curY, curZ, 54, 4, baseRoadWidth, curveRoadMat, {
        isSlippery: cfg.theme === 'glacier'
      });
      addBoostPad((curX + midX) / 2, curY, curZ - 26);

      // วางพัสดุเรียงตามแนวโค้งให้ดริฟต์เก็บ!
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const px = curX + (midX - curX) * t;
        const cMesh = createCargoPickupMesh();
        cMesh.position.set(px, curY + 0.9, curZ - 54 * t);
        worldGroup.add(cMesh);
        cargoPickups.push({ mesh: cMesh, active: true, respawnTimer: 0 });
      }

      const c2 = addCurvedRoad(c1.endX, endX, curY, c1.endZ, 54, 4, baseRoadWidth, curveRoadMat, {
        isSlippery: cfg.theme === 'glacier'
      });
      spawnPickupsAndObstacles((c1.endX + endX) / 2, curY, c1.endZ - 28, stepIndex, tier);

      curX = c2.endX;
      curZ = c2.endZ;
    } else if (pattern === 2) {
      // ลูกเล่นที่ 2: ทางชันเหินเวหา (Uphill Mega Ramp) + เหวกระโดดข้าม!
      const rampLen = 48;
      const topY = curY + 7.5 + stageIdx * 0.6;
      addSegmentPlatform(curX, curX, curY, topY, curZ, curZ - rampLen, baseRoadWidth - 1.5, 2.2, rampUpMat, { withCurbs: true });
      addBoostPad(curX, curY + 1.2, curZ - 10);

      for (let k = 1; k <= 3; k++) {
        const cMesh = createCargoPickupMesh();
        cMesh.position.set(curX, topY + 2.3 - k * 0.35, curZ - rampLen - k * 5.8);
        worldGroup.add(cMesh);
        cargoPickups.push({ mesh: cMesh, active: true, respawnTimer: 0 });
      }

      const gapLen = 15 + stageIdx * 1.4; // ยิ่งด่านสูง เหวกระโดดยิ่งกว้าง!
      const landingZStart = curZ - rampLen - gapLen;
      const landingLen = 40;
      addSegmentPlatform(curX, curX, topY - 1.5, topY - 1.5, landingZStart, landingZStart - landingLen, baseRoadWidth, 2.4, roadMat, { withCurbs: true });
      spawnPickupsAndObstacles(curX, topY - 1.5, landingZStart - landingLen / 2, stepIndex, tier);

      curY = topY - 1.5;
      curZ = landingZStart - landingLen;
    } else if (pattern === 3) {
      // ลูกเล่นที่ 3: ทางโค้งหักศอก + พัดลมยักษ์เป่าขวางทาง (Crosswind Chicane)!
      const targetX = curX > 0 ? -11 : 11;
      const curved = addCurvedRoad(curX, targetX, curY, curZ, 64, 5, baseRoadWidth, roadMat);
      addWindZone((curX + targetX) / 2, curY, curZ - 10, curZ - 54, curX > 0 ? -1 : 1, 10 + tier * 2.5);
      spawnPickupsAndObstacles(targetX, curY, curved.endZ + 14, stepIndex, tier);

      curX = curved.endX;
      curZ = curved.endZ;
    } else if (pattern === 4) {
      // ลูกเล่นที่ 4: ทางดิ่งสไลด์ความเร็วสูง (Steep Downhill Chute) + แท่นเด้งสปริงขึ้นทางลัด!
      const dropLen = 62;
      const bottomY = Math.max(-6.0, curY - 9.5);
      addSegmentPlatform(curX, curX, curY, bottomY, curZ, curZ - dropLen, baseRoadWidth - 1.0, 2.2, steepDropMat, { withCurbs: true });

      const iMesh = createItemBoxMesh();
      iMesh.position.set(curX, (curY + bottomY) / 2 + 1.2, curZ - dropLen / 2);
      worldGroup.add(iMesh);
      itemBoxes.push({ mesh: iMesh, active: true, respawnTimer: 0 });

      const flatLen = 52;
      const flatStart = curZ - dropLen;
      addSegmentPlatform(curX, curX, bottomY, bottomY, flatStart, flatStart - flatLen, baseRoadWidth + 1.0, 2.5, roadMat, { withCurbs: true });
      addBouncePad(curX + 5.0, bottomY, flatStart - 16);
      spawnPickupsAndObstacles(curX - 2.0, bottomY, flatStart - 30, stepIndex, tier);

      curY = bottomY;
      curZ = flatStart - flatLen;
    } else if (pattern === 5) {
      // ลูกเล่นที่ 5: ทางแยก 2 เลน (เลนกว้างมีกับดัก vs สะพานแคบติดเทอร์โบ) + ทางลัดลอยฟ้าชั้นสูง
      const segLen = 68;
      const leftX = curX - 5.8;
      const rightX = curX + 5.8;
      const narrowW = Math.max(4.0, 5.6 - stageIdx * 0.3);

      addSegmentPlatform(leftX, leftX, curY, curY, curZ, curZ - segLen, 7.2, 2.4, roadMat, { withCurbs: true });
      addSegmentPlatform(rightX, rightX, curY + 0.6, curY + 0.6, curZ, curZ - segLen, narrowW, 1.4, bridgeMat);
      addBoostPad(rightX, curY + 0.6, curZ - segLen / 2);

      // ทางลัดสีทองชั้นสูง (ขึ้นได้จาก Bounce Pad หรือ Double Jump)
      addSegmentPlatform(curX, curX, curY + 5.5, curY + 5.5, curZ - 6, curZ - segLen + 6, 6.4, 0.9, shortcutMat);
      for (let k = 0; k < 2; k++) {
        const cMesh = createCargoPickupMesh();
        cMesh.position.set(curX, curY + 6.4, curZ - 22 - k * 20);
        worldGroup.add(cMesh);
        cargoPickups.push({ mesh: cMesh, active: true, respawnTimer: 0 });
      }

      spawnPickupsAndObstacles(leftX, curY, curZ - segLen / 2, stepIndex, tier);
      curZ -= (segLen + 10);
    } else {
      // ลูกเล่นที่ 6: แท่นลอยฟ้าเคลื่อนที่ซ้าย-ขวา (Moving Sky Platforms) — ด่านสูงมี 2 แท่นติดกัน!
      const countMoving = tier >= 3 ? 2 : 1;
      for (let m = 0; m < countMoving; m++) {
        const segLen = 48;
        const movW = Math.max(9.5, 13.0 - stageIdx * 0.6);
        addSegmentPlatform(curX, curX, curY + 0.4, curY + 0.4, curZ, curZ - segLen, movW, 1.8, movingMat, {
          movingAmp: 5.5 + stageIdx * 0.7,
          movingSpeed: 1.65 + stageIdx * 0.28,
          phase: stepIndex + m * 2.1
        });

        const cMesh = createCargoPickupMesh();
        cMesh.position.set(curX, curY + 1.3, curZ - segLen / 2);
        worldGroup.add(cMesh);
        cargoPickups.push({ mesh: cMesh, active: true, respawnTimer: 0 });

        curZ -= (segLen + 11);
      }
    }

    stepIndex++;
  }

  function spawnPickupsAndObstacles(cx, cy, cz, seed, diffTier) {
    const cMesh = createCargoPickupMesh();
    cMesh.position.set(cx + (Math.random() - 0.5) * 4.5, cy + 0.9, cz + 11);
    worldGroup.add(cMesh);
    cargoPickups.push({ mesh: cMesh, active: true, respawnTimer: 0 });

    const iMesh = createItemBoxMesh();
    iMesh.position.set(cx + (Math.random() - 0.5) * 5.5, cy + 1.15, cz - 11);
    worldGroup.add(iMesh);
    itemBoxes.push({ mesh: iMesh, active: true, respawnTimer: 0 });

    // ยิ่งด่านสูง อุปสรรคยิ่งโหดและมีโอกาสเกิดซ้อน 2 จุด (Double Trap)
    const obsPools = [
      ['boulder', 'bumper'],
      ['hammer', 'bumper', 'boulder'],
      ['pendulum', 'hammer', 'sweeper'],
      ['bumper', 'hammer', 'pendulum', 'sweeper'],
      ['pendulum', 'sweeper', 'hammer', 'bumper']
    ];
    const obsPool = obsPools[stageIdx] || obsPools[0];
    const obsType = obsPool[seed % obsPool.length];
    const obs = createStageObstacle(obsType, cx, cy, cz, seed, diffTier);
    worldGroup.add(obs.mesh);
    obstacles.push(obs);

    if (diffTier >= 3 && seed % 2 === 0) {
      const obsType2 = obsPool[(seed + 1) % obsPool.length];
      const obs2 = createStageObstacle(obsType2, cx + (seed % 4 === 0 ? -3.2 : 3.2), cy, cz - 14, seed + 5, diffTier);
      worldGroup.add(obs2.mesh);
      obstacles.push(obs2);
    }
  }

  // ทางโค้งปรับระดับกลับเข้าสู่ลานเส้นชัย (Finish Plaza)
  const finishZ = curZ - 38;
  addSegmentPlatform(curX, 0, curY, 0, curZ, finishZ + 12, 24, 2.6, roadMat, { withCurbs: true });
  addSegmentPlatform(0, 0, 0, 0, finishZ + 12, finishZ - 38, 38, 3.2, roadMat, { withCurbs: true });

  const finishLine = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 3.8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0, 0.05, finishZ + 6);
  worldGroup.add(finishLine);

  HOUSE_TYPES.forEach(h => {
    const houseMesh = createTargetHouseModel(h.key, h.color);
    houseMesh.position.set(h.xOffset, 0, finishZ - 20);
    worldGroup.add(houseMesh);
    finishHouses.push({
      key: h.key,
      labelTh: h.labelTh, labelEn: h.labelEn,
      x: h.xOffset,
      z: finishZ - 14.6
    });
  });

  return {
    config: cfg,
    worldGroup,
    liquidPlane,
    platforms,
    boostPads,
    bouncePads,
    windZones,
    cargoPickups,
    itemBoxes,
    obstacles,
    finishHouses,
    finishZ
  };
}

function createCargoPickupMesh() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.15, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
  );
  box.castShadow = true;
  group.add(box);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.6;
  group.add(ring);
  return group;
}

function createItemBoxMesh() {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.55,
      roughness: 0.2
    })
  );
  mesh.castShadow = true;
  return mesh;
}

function createStageObstacle(type, centerX, baseY, centerZ, seed, diffTier = 1) {
  const group = new THREE.Group();
  group.position.set(centerX, baseY, centerZ);

  if (type === 'boulder') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.65, 1),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    rock.position.y = 1.65;
    rock.castShadow = true;
    group.add(rock);
    return { type, mesh: group, baseX: centerX, baseY, z: centerZ, phase: seed, speedMult: 1 + diffTier * 0.18 };
  }

  if (type === 'bumper') {
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.6, 2.4, 20),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.5 })
    );
    core.position.y = 1.2;
    core.castShadow = true;
    group.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.22, 12, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.2;
    group.add(ring);
    return { type, mesh: group, baseX: centerX, baseY, z: centerZ, phase: seed };
  }

  if (type === 'sweeper') {
    // คานเหล็กเลื่อนกวาดซ้าย-ขวา (ต้องกระโดดข้ามหรือหลบจังหวะ!)
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.45 })
    );
    bar.position.y = 0.65;
    bar.castShadow = true;
    group.add(bar);
    return { type, mesh: group, bar, baseX: centerX, baseY, z: centerZ, phase: seed, speedMult: 1 + diffTier * 0.22 };
  }

  if (type === 'hammer') {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 5, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    pillar.position.y = 2.5;
    group.add(pillar);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.75, 0.75),
      new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5 })
    );
    arm.position.y = 1.15;
    arm.castShadow = true;
    group.add(arm);
    return { type, mesh: group, arm, baseX: centerX, baseY, z: centerZ, phase: seed, speedMult: 1 + diffTier * 0.2 };
  }

  // pendulum
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.5, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x18181b })
  );
  frame.position.y = 7.5;
  group.add(frame);

  const pivot = new THREE.Group();
  pivot.position.y = 7.5;
  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 5.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
  );
  chain.position.y = -2.8;
  pivot.add(chain);

  const fireBall = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xdc2626, emissiveIntensity: 0.85 })
  );
  fireBall.position.y = -5.8;
  pivot.add(fireBall);

  group.add(pivot);
  return { type, mesh: group, pivot, fireBall, baseX: centerX, baseY, z: centerZ, phase: seed, speedMult: 1 + diffTier * 0.18 };
}
