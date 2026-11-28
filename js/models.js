// ==========================================
// models.js - โมเดล 3D รถ 10 สไตล์ (รวมรถบินปีกพับได้) + ตัวละครแต่งได้เต็มรูปแบบ + ไอพ่นเทอร์โบ
// ==========================================

function createScooterRiderModel(options = {}) {
  const {
    bodyColor = '#ff3b30',
    vehicleType = 'scooter',
    character = GameState?.save?.character || {
      helmet: 'sport',
      outfit: 'jacket_dark',
      scarfColor: '#ffd60a',
      visorColor: '#0f172a'
    },
    upgrades = { engine: 1, accel: 1, handling: 1, rack: 1 }
  } = options;

  const scarfColor = options.scarfColor || character.scarfColor || '#ffd60a';
  const visorColor = character.visorColor || '#0f172a';
  const outfitMeta = (typeof CHARACTER_CUSTOM_OPTIONS !== 'undefined'
    ? CHARACTER_CUSTOM_OPTIONS.outfits.find(o => o.id === character.outfit)
    : null) || { color: 0x334155 };

  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.32 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const crimsonGlowMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

  let gliderWings = null;
  const vehMeta = (typeof VEHICLE_CATALOG !== 'undefined'
    ? VEHICLE_CATALOG.find(v => v.id === vehicleType)
    : null);
  const isFlyingVehicle = !!(vehMeta && vehMeta.canFly);

  // ==========================================
  // 1. ตัวถังรถทั้ง 10 สไตล์
  // ==========================================
  if (vehicleType === 'superbike') {
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 2.25), bodyMat);
    fairing.position.set(0, 0.64, -0.05);
    fairing.castShadow = true;
    root.add(fairing);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 4), bodyMat);
    nose.rotation.x = -Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.position.set(0, 0.74, -1.25);
    root.add(nose);
  } else if (vehicleType === 'dirtbike') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 2.15), bodyMat);
    frame.position.set(0, 0.76, 0);
    frame.castShadow = true;
    root.add(frame);

    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.75), bodyMat);
    frontFender.position.set(0, 1.05, -0.95);
    frontFender.rotation.x = -0.25;
    root.add(frontFender);
  } else if (vehicleType === 'quad_atv') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.5, 2.15), bodyMat);
    body.position.set(0, 0.68, 0);
    body.castShadow = true;
    root.add(body);

    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 0.16), chromeMat);
    bullbar.position.set(0, 0.75, -1.12);
    root.add(bullbar);
  } else if (vehicleType === 'aero_glider') {
    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 2.25), bodyMat);
    fuselage.position.set(0, 0.64, 0);
    fuselage.castShadow = true;
    root.add(fuselage);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.55), neonMat);
    tailFin.position.set(0, 1.15, 0.95);
    root.add(tailFin);
  } else if (vehicleType === 'hovertrike') {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 2.3, 12), bodyMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(0, 0.65, 0);
    pod.castShadow = true;
    root.add(pod);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.65), chromeMat);
    wing.position.set(0, 0.62, 0.45);
    root.add(wing);
  } else if (vehicleType === 'monster') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.68, 2.35), bodyMat);
    cab.position.set(0, 0.76, 0);
    cab.castShadow = true;
    root.add(cab);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 0.24), chromeMat);
    bumper.position.set(0, 0.52, -1.22);
    root.add(bumper);
  } else if (vehicleType === 'jet_interceptor') {
    const jetBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 2.55, 10), bodyMat);
    jetBody.rotation.x = Math.PI / 2;
    jetBody.position.set(0, 0.66, -0.05);
    jetBody.castShadow = true;
    root.add(jetBody);

    [-0.58, 0.58].forEach(sx => {
      const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.1, 12), chromeMat);
      turbine.rotation.x = Math.PI / 2;
      turbine.position.set(sx, 0.66, 0.45);
      root.add(turbine);
    });
  } else if (vehicleType === 'mecha_dragon') {
    const dragonBody = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.62, 2.45), bodyMat);
    dragonBody.position.set(0, 0.68, 0);
    dragonBody.castShadow = true;
    root.add(dragonBody);

    const dragonHead = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 5), goldMat);
    dragonHead.rotation.x = -Math.PI / 2;
    dragonHead.position.set(0, 0.92, -1.35);
    root.add(dragonHead);
  } else if (vehicleType === 'starship_omega') {
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), bodyMat);
    hull.scale.set(0.95, 0.52, 1.75);
    hull.position.set(0, 0.68, 0);
    hull.castShadow = true;
    root.add(hull);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 10, 28), neonMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.68, 0.1);
    root.add(halo);
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.44, 2.08), bodyMat);
    chassis.position.set(0, 0.55, 0);
    chassis.castShadow = true;
    root.add(chassis);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.96, 0.42), bodyMat);
    frontShield.position.set(0, 1.0, -0.78);
    frontShield.rotation.x = -0.18;
    frontShield.castShadow = true;
    root.add(frontShield);
  }

  // ปีกร่อนเวหา (Glider Wings) สำหรับรถที่บินได้ 5 คัน
  if (isFlyingVehicle) {
    gliderWings = new THREE.Group();
    gliderWings.position.set(0, 0.85, 0.1);

    const wingMat = vehicleType === 'mecha_dragon' ? crimsonGlowMat : neonMat;
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.85), wingMat);
    leftWing.position.set(-1.25, 0, 0.1);
    leftWing.rotation.y = 0.22;

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.85), wingMat);
    rightWing.position.set(1.25, 0, 0.1);
    rightWing.rotation.y = -0.22;

    gliderWings.add(leftWing, rightWing);
    gliderWings.scale.set(0.25, 1, 0.4);
    root.add(gliderWings);
  }

  // แฮนด์จับ
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.22, 10), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, vehicleType === 'dirtbike' ? 1.56 : 1.46, -0.72);
  root.add(handlebar);

  // ไฟหน้า & ไฟท้าย
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshBasicMaterial({ color: isFlyingVehicle ? 0x38bdf8 : 0xfef08a })
  );
  headlight.position.set(0, 1.12, -1.04);
  root.add(headlight);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.14, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xff2d55 })
  );
  taillight.position.set(0, 0.74, 1.08);
  root.add(taillight);

  // เปลวไฟไอพ่นท้ายรถ (Turbo Flame)
  const turboFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 1.15, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
  );
  turboFlame.rotation.x = Math.PI / 2;
  turboFlame.position.set(0, 0.62, 1.65);
  turboFlame.visible = false;
  root.add(turboFlame);

  // ล้อ / ไอพ่นลอยฟ้า
  const wheelRadius = vehicleType === 'monster' ? 0.52 : (vehicleType === 'dirtbike' || vehicleType === 'quad_atv' ? 0.43 : 0.36);
  const tireWidth = (vehicleType === 'monster' ? 0.44 : 0.26) + (upgrades.handling - 1) * 0.04;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, tireWidth, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  let frontWheel, rearWheel;
  if (vehicleType === 'hovertrike' || vehicleType === 'starship_omega') {
    const hoverGeo = new THREE.TorusGeometry(0.38, 0.09, 10, 20);
    hoverGeo.rotateX(Math.PI / 2);
    frontWheel = new THREE.Mesh(hoverGeo, neonMat);
    frontWheel.position.set(0, 0.25, -0.82);
    root.add(frontWheel);

    rearWheel = new THREE.Group();
    const rearL = new THREE.Mesh(hoverGeo, neonMat);
    rearL.position.set(-0.62, 0.25, 0.75);
    const rearR = new THREE.Mesh(hoverGeo, neonMat);
    rearR.position.set(0.62, 0.25, 0.75);
    rearWheel.add(rearL, rearR);
    root.add(rearWheel);
  } else if (vehicleType === 'monster' || vehicleType === 'quad_atv') {
    const spreadX = vehicleType === 'monster' ? 0.68 : 0.58;
    frontWheel = new THREE.Group();
    rearWheel = new THREE.Group();
    [-spreadX, spreadX].forEach(sx => {
      const fw = new THREE.Mesh(wheelGeo, darkMat);
      fw.position.set(sx, wheelRadius, -0.82);
      fw.castShadow = true;
      frontWheel.add(fw);

      const rw = new THREE.Mesh(wheelGeo, darkMat);
      rw.position.set(sx, wheelRadius, 0.82);
      rw.castShadow = true;
      rearWheel.add(rw);
    });
    root.add(frontWheel, rearWheel);
  } else {
    frontWheel = new THREE.Mesh(wheelGeo, darkMat);
    frontWheel.position.set(0, wheelRadius, -0.82);
    frontWheel.castShadow = true;
    root.add(frontWheel);

    rearWheel = new THREE.Mesh(wheelGeo, darkMat);
    rearWheel.position.set(0, wheelRadius, 0.82);
    rearWheel.castShadow = true;
    root.add(rearWheel);
  }

  // ท่อไอเสียแต่ง
  const exhaustCount = upgrades.engine >= 3 || vehicleType === 'superbike' || vehicleType === 'jet_interceptor' ? 2 : 1;
  for (let i = 0; i < exhaustCount; i++) {
    const side = i === 0 ? 1 : -1;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.88, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.25;
    pipe.position.set(0.55 * side, 0.62, 0.78);
    root.add(pipe);
  }

  // ถังไนตรัสเทอร์โบ
  if (upgrades.accel >= 2) {
    const nos = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.56, 12),
      new THREE.MeshStandardMaterial({ color: 0x00d4ff, metalness: 0.75, roughness: 0.2 })
    );
    nos.rotation.x = Math.PI / 2;
    nos.position.set(-0.56, 0.72, 0.35);
    root.add(nos);
  }

  // ตะแกรงบรรทุก
  const rackScale = (vehicleType === 'monster' ? 1.25 : 1.0) + (upgrades.rack - 1) * 0.08;
  const rackMat = upgrades.rack >= 4 ? goldMat : chromeMat;
  const rackY = vehicleType === 'monster' ? 1.12 : 0.9;
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.88 * rackScale, 0.1, 0.88 * rackScale), rackMat);
  rack.position.set(0, rackY, 0.65);
  rack.castShadow = true;
  root.add(rack);

  // ==========================================
  // 2. ตัวละครคนขับ
  // ==========================================
  const riderGroup = new THREE.Group();
  riderGroup.position.set(0, vehicleType === 'monster' ? 1.05 : 0.88, -0.15);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.75, 0.42),
    new THREE.MeshStandardMaterial({ color: outfitMeta.color, roughness: 0.5 })
  );
  torso.position.y = 0.42;
  torso.rotation.x = vehicleType === 'superbike' ? 0.35 : 0.18;
  torso.castShadow = true;
  riderGroup.add(torso);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.14, 0.44),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.4 })
  );
  stripe.position.y = 0.52;
  stripe.rotation.x = torso.rotation.x;
  riderGroup.add(stripe);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bodyMat);
  helmet.position.set(0, 1.02, -0.06);
  helmet.castShadow = true;
  riderGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.25),
    new THREE.MeshStandardMaterial({ color: visorColor, metalness: 0.85, roughness: 0.12 })
  );
  visor.position.set(0, 1.02, -0.28);
  riderGroup.add(visor);

  const hStyle = character.helmet || 'sport';
  if (hStyle === 'cat') {
    [-0.18, 0.18].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), bodyMat);
      ear.position.set(ex, 1.36, -0.04);
      ear.rotation.z = ex < 0 ? 0.22 : -0.22;
      riderGroup.add(ear);
    });
  } else if (hStyle === 'crown') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.22, 8), goldMat);
    crown.position.set(0, 1.38, -0.06);
    riderGroup.add(crown);
  } else if (hStyle === 'visor_pro') {
    const antenna = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), neonMat);
    antenna.position.set(0.28, 1.25, -0.06);
    riderGroup.add(antenna);
  } else if (hStyle === 'viking') {
    [-0.28, 0.28].forEach(hx => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), goldMat);
      horn.position.set(hx, 1.28, -0.04);
      horn.rotation.z = hx < 0 ? 0.65 : -0.65;
      riderGroup.add(horn);
    });
  } else if (hStyle === 'cap') {
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.34), goldMat);
    brim.position.set(0, 1.22, -0.32);
    riderGroup.add(brim);
  }

  const scarf = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.1, 0.78),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.5 })
  );
  scarf.position.set(0.18, 0.78, 0.35);
  riderGroup.add(scarf);

  root.add(riderGroup);

  const cargoAnchor = new THREE.Group();
  cargoAnchor.position.set(0, rackY + 0.06, 0.65);
  root.add(cargoAnchor);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.42
    })
  );
  shieldBubble.position.set(0, 1.05, 0);
  shieldBubble.visible = false;
  root.add(shieldBubble);

  return { root, frontWheel, rearWheel, scarf, cargoAnchor, shieldBubble, gliderWings, turboFlame };
}

function rebuildCargoMeshes(cargoAnchor, count) {
  while (cargoAnchor.children.length > 0) {
    cargoAnchor.remove(cargoAnchor.children[0]);
  }

  const boxMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });

  for (let i = 0; i < count; i++) {
    const layer = new THREE.Group();
    if (i % 2 === 1) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), trayMat);
      tray.castShadow = true;
      layer.add(tray);

      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.16, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444 })
      );
      bowl.position.y = 0.12;
      layer.add(bowl);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.72), boxMat);
      box.castShadow = true;
      layer.add(box);

      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.16), tapeMat);
      tape.position.y = 0.12;
      layer.add(tape);
    }
    layer.position.y = i * 0.29 + 0.15;
    cargoAnchor.add(layer);
  }
}

function createTargetHouseModel(colorKey, hexColor) {
  const group = new THREE.Group();

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 4.4, 5.8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  wall.position.y = 2.2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 3.0, 4),
    new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.35 })
  );
  roof.position.y = 5.8;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.5, 32),
    new THREE.MeshBasicMaterial({ color: hexColor, side: THREE.DoubleSide })
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.set(0, 0.08, 5.4);
  group.add(zoneRing);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.5, 26, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
  );
  beacon.position.set(0, 13, 5.4);
  group.add(beacon);

  return group;
}
