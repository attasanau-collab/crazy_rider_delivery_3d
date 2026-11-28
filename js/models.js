// ==========================================
// models.js - โมเดล 3D รถ 5 สไตล์ (Scooter, Dirtbike, Superbike, Hover-Trike, Cargo Buggy)
// ==========================================

function createScooterRiderModel(options = {}) {
  const {
    bodyColor = '#ff3b30',
    scarfColor = '#ffd60a',
    vehicleType = 'scooter',
    upgrades = { engine: 1, accel: 1, handling: 1, rack: 1 }
  } = options;

  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // สร้างตัวถังตามประเภทรถที่ซื้อ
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
  } else {
    // Classic Scooter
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

  // แฮนด์จับ
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.22, 10), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, vehicleType === 'dirtbike' ? 1.56 : 1.46, -0.72);
  root.add(handlebar);

  // ไฟหน้า & ไฟท้าย
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshBasicMaterial({ color: vehicleType === 'hovertrike' ? 0x38bdf8 : 0xfef08a })
  );
  headlight.position.set(0, 1.12, -1.04);
  root.add(headlight);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.14, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xff2d55 })
  );
  taillight.position.set(0, 0.74, 1.08);
  root.add(taillight);

  // ล้อ / ไอพ่นลอยฟ้า
  const wheelRadius = vehicleType === 'monster' ? 0.52 : (vehicleType === 'dirtbike' ? 0.43 : 0.36);
  const tireWidth = (vehicleType === 'monster' ? 0.44 : 0.26) + (upgrades.handling - 1) * 0.04;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, tireWidth, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  let frontWheel, rearWheel;
  if (vehicleType === 'hovertrike') {
    const hoverGeo = new THREE.TorusGeometry(0.36, 0.09, 10, 20);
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
  } else if (vehicleType === 'monster') {
    frontWheel = new THREE.Group();
    rearWheel = new THREE.Group();
    [-0.68, 0.68].forEach(sx => {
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
  const exhaustCount = upgrades.engine >= 3 || vehicleType === 'superbike' ? 2 : 1;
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

  // คนขับ
  const riderGroup = new THREE.Group();
  riderGroup.position.set(0, vehicleType === 'monster' ? 1.05 : 0.88, -0.15);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.75, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  torso.position.y = 0.42;
  torso.rotation.x = vehicleType === 'superbike' ? 0.35 : 0.18;
  torso.castShadow = true;
  riderGroup.add(torso);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bodyMat);
  helmet.position.set(0, 1.02, -0.06);
  helmet.castShadow = true;
  riderGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 })
  );
  visor.position.set(0, 1.02, -0.28);
  riderGroup.add(visor);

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

  // บาเรียสนามพลัง 3D รอบตัวรถ (เปิดเมื่อใช้สกิลรถ)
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

  return { root, frontWheel, rearWheel, scarf, cargoAnchor, shieldBubble };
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
