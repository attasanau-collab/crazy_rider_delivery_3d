// Crazy Rider Delivery 3D - Main Game Logic

let scene, camera, renderer;
let player, playerLane = 0; // -1: Left, 0: Center, 1: Right
const laneWidth = 3.5;

let gameActive = false;
let score = 0;
let deliveries = 0;
let timeLeft = 60;
let baseSpeed = 0.6;
let currentSpeed = 0.6;
let timerInterval = null;

// Game Objects Arrays
let roadSegments = [];
let obstacles = [];
let deliveryZones = [];
let thrownPackages = [];
let buildings = [];

// DOM Elements
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const hud = document.getElementById('hud');
const scoreEl = document.getElementById('score');
const deliveriesEl = document.getElementById('deliveries');
const speedEl = document.getElementById('speed');
const timerEl = document.getElementById('timer');
const finalScoreEl = document.getElementById('final-score');
const finalDeliveriesEl = document.getElementById('final-deliveries');
const comboPopup = document.getElementById('combo-popup');

// Initialize Three.js Scene
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 30, 140);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 6, 11);
    camera.lookAt(0, 1.5, -10);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    createRoad();
    createPlayer();
    createInitialEnvironment();

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('restart-btn').addEventListener('click', startGame);

    animate();
}

function createRoad() {
    const roadGeo = new THREE.PlaneGeometry(14, 250);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -90;
    road.receiveShadow = true;
    scene.add(road);

    // Sidewalks
    const sideGeo = new THREE.BoxGeometry(10, 0.4, 250);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
    
    const leftSide = new THREE.Mesh(sideGeo, sideMat);
    leftSide.position.set(-12, 0.2, -90);
    leftSide.receiveShadow = true;
    scene.add(leftSide);

    const rightSide = new THREE.Mesh(sideGeo, sideMat);
    rightSide.position.set(12, 0.2, -90);
    rightSide.receiveShadow = true;
    scene.add(rightSide);

    // Lane dividers
    const lineGeo = new THREE.PlaneGeometry(0.2, 3);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    for (let z = 10; z > -200; z -= 8) {
        const line1 = new THREE.Mesh(lineGeo, lineMat);
        line1.rotation.x = -Math.PI / 2;
        line1.position.set(-laneWidth / 2, 0.02, z);
        scene.add(line1);
        roadSegments.push(line1);

        const line2 = new THREE.Mesh(lineGeo, lineMat);
        line2.rotation.x = -Math.PI / 2;
        line2.position.set(laneWidth / 2, 0.02, z);
        scene.add(line2);
        roadSegments.push(line2);
    }
}

function createPlayer() {
    player = new THREE.Group();

    // Motorcycle Body
    const bodyGeo = new THREE.BoxGeometry(0.8, 0.7, 2.2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.7;
    body.castShadow = true;
    player.add(body);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    
    const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
    frontWheel.rotation.z = Math.PI / 2;
    frontWheel.position.set(0, 0.4, -0.8);
    player.add(frontWheel);

    const backWheel = new THREE.Mesh(wheelGeo, wheelMat);
    backWheel.rotation.z = Math.PI / 2;
    backWheel.position.set(0, 0.4, 0.8);
    player.add(backWheel);

    // Rider
    const riderGeo = new THREE.BoxGeometry(0.6, 0.9, 0.5);
    const riderMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
    const rider = new THREE.Mesh(riderGeo, riderMat);
    rider.position.set(0, 1.4, -0.1);
    rider.castShadow = true;
    player.add(rider);

    // Helmet
    const headGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0, 2.05, -0.1);
    player.add(head);

    // Delivery Bag (Back)
    const bagGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xf97316 });
    const bag = new THREE.Mesh(bagGeo, bagMat);
    bag.position.set(0, 1.35, 0.65);
    bag.castShadow = true;
    player.add(bag);

    scene.add(player);
}

function createInitialEnvironment() {
    const colors = [0x64748b, 0x475569, 0x78716c, 0x57534e, 0x3b82f6, 0xeab308];
    for (let z = 0; z > -180; z -= 15) {
        spawnBuilding(-13, z, colors[Math.floor(Math.random() * colors.length)]);
        spawnBuilding(13, z, colors[Math.floor(Math.random() * colors.length)]);
    }
}

function spawnBuilding(x, z, color) {
    const height = 6 + Math.random() * 14;
    const geo = new THREE.BoxGeometry(6, height, 10);
    const mat = new THREE.MeshStandardMaterial({ color: color });
    const building = new THREE.Mesh(geo, mat);
    building.position.set(x, height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
    buildings.push(building);
}

function spawnObstacle() {
    const lanes = [-1, 0, 1];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    
    const carGroup = new THREE.Group();
    const carColors = [0xdc2626, 0x2563eb, 0x16a34a, 0x9333ea, 0xeab308];
    const color = carColors[Math.floor(Math.random() * carColors.length)];

    const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.9, 3.6),
        new THREE.MeshStandardMaterial({ color: color })
    );
    chassis.position.y = 0.65;
    chassis.castShadow = true;
    carGroup.add(chassis);

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.7, 2.0),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    cabin.position.set(0, 1.35, 0.1);
    carGroup.add(cabin);

    carGroup.position.set(lane * laneWidth, 0, -140);
    scene.add(carGroup);
    obstacles.push({ mesh: carGroup, lane: lane });
}

function spawnDeliveryZone() {
    const side = Math.random() < 0.5 ? -1 : 1; // -1: Left sidewalk, 1: Right sidewalk
    const zoneGroup = new THREE.Group();

    // Glowing Target Pad
    const padGeo = new THREE.CylinderGeometry(1.8, 1.8, 0.2, 24);
    const padMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.45;
    zoneGroup.add(pad);

    // Beacon Ring
    const ringGeo = new THREE.TorusGeometry(1.6, 0.1, 16, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x86efac });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.5;
    zoneGroup.add(ring);

    zoneGroup.position.set(side * 8.5, 0, -140);
    scene.add(zoneGroup);
    deliveryZones.push({ mesh: zoneGroup, side: side, delivered: false });
}

function throwPackage() {
    if (!gameActive) return;

    const pkgGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const pkgMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
    const pkg = new THREE.Mesh(pkgGeo, pkgMat);
    pkg.position.copy(player.position);
    pkg.position.y += 1.5;
    pkg.castShadow = true;
    scene.add(pkg);

    // Throw towards the closest delivery zone side or player's current side
    let targetDir = playerLane <= 0 ? -1 : 1;
    
    // Check if there is a zone nearby to auto-aim side
    for (let z of deliveryZones) {
        if (Math.abs(z.mesh.position.z - player.position.z) < 25) {
            targetDir = z.side;
            break;
        }
    }

    thrownPackages.push({
        mesh: pkg,
        vx: targetDir * 0.35,
        vy: 0.28,
        vz: -0.2
    });
}

function showPopup(text, color = '#4ade80') {
    comboPopup.textContent = text;
    comboPopup.style.color = color;
    comboPopup.classList.remove('hidden');
    comboPopup.style.animation = 'none';
    comboPopup.offsetHeight; /* trigger reflow */
    comboPopup.style.animation = null;
}

// Controls
let keys = {};
function handleKeyDown(e) {
    keys[e.code] = true;
    if (!gameActive) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (playerLane > -1) playerLane--;
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (playerLane < 1) playerLane++;
    } else if (e.code === 'Space') {
        e.preventDefault();
        throwPackage();
    }
}

function handleKeyUp(e) {
    keys[e.code] = false;
}

function startGame() {
    // Reset Variables
    score = 0;
    deliveries = 0;
    timeLeft = 60;
    playerLane = 0;
    baseSpeed = 0.65;
    currentSpeed = baseSpeed;
    gameActive = true;

    // Clear old objects
    obstacles.forEach(o => scene.remove(o.mesh));
    obstacles = [];
    deliveryZones.forEach(d => scene.remove(d.mesh));
    deliveryZones = [];
    thrownPackages.forEach(p => scene.remove(p.mesh));
    thrownPackages = [];

    player.position.set(0, 0, 0);
    updateHUD();

    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    hud.classList.remove('hidden');

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!gameActive) return;
        timeLeft--;
        timerEl.textContent = timeLeft;
        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
}

function endGame() {
    gameActive = false;
    clearInterval(timerInterval);
    hud.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
    finalScoreEl.textContent = score;
    finalDeliveriesEl.textContent = deliveries;
}

function updateHUD() {
    scoreEl.textContent = score;
    deliveriesEl.textContent = deliveries;
    speedEl.textContent = Math.round(currentSpeed * 120) + ' km/h';
    timerEl.textContent = timeLeft;
}

let frameCount = 0;
function animate() {
    requestAnimationFrame(animate);

    if (gameActive) {
        frameCount++;

        // Speed control
        if (keys['ArrowUp'] || keys['KeyW']) {
            currentSpeed = Math.min(baseSpeed * 1.6, currentSpeed + 0.02);
        } else if (keys['ArrowDown'] || keys['KeyS']) {
            currentSpeed = Math.max(baseSpeed * 0.5, currentSpeed - 0.03);
        } else {
            currentSpeed += (baseSpeed - currentSpeed) * 0.05;
        }

        // Smooth lane movement & tilt
        const targetX = playerLane * laneWidth;
        const diffX = targetX - player.position.x;
        player.position.x += diffX * 0.15;
        player.rotation.z = -diffX * 0.15;

        // Move road lines & buildings
        roadSegments.forEach(line => {
            line.position.z += currentSpeed;
            if (line.position.z > 15) line.position.z -= 208;
        });

        buildings.forEach(b => {
            b.position.z += currentSpeed;
            if (b.position.z > 20) b.position.z -= 180;
        });

        // Spawning
        if (frameCount % 65 === 0) spawnObstacle();
        if (frameCount % 110 === 0) spawnDeliveryZone();

        // Update Obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
            let obs = obstacles[i];
            obs.mesh.position.z += currentSpeed * 0.75; // Oncoming/slower traffic

            // Collision check
            if (Math.abs(obs.mesh.position.z - player.position.z) < 2.2 &&
                Math.abs(obs.mesh.position.x - player.position.x) < 1.2) {
                // Crash penalty
                score = Math.max(0, score - 50);
                currentSpeed = 0.2;
                showPopup('ชนรถ! -50', '#f43f5e');
                scene.remove(obs.mesh);
                obstacles.splice(i, 1);
                continue;
            }

            if (obs.mesh.position.z > 20) {
                scene.remove(obs.mesh);
                obstacles.splice(i, 1);
            }
        }

        // Update Delivery Zones
        for (let i = deliveryZones.length - 1; i >= 0; i--) {
            let zone = deliveryZones[i];
            zone.mesh.position.z += currentSpeed;
            zone.mesh.children[1].rotation.z += 0.05;

            if (zone.mesh.position.z > 20) {
                scene.remove(zone.mesh);
                deliveryZones.splice(i, 1);
            }
        }

        // Update Thrown Packages
        for (let i = thrownPackages.length - 1; i >= 0; i--) {
            let pkg = thrownPackages[i];
            pkg.mesh.position.x += pkg.vx;
            pkg.mesh.position.y += pkg.vy;
            pkg.mesh.position.z += pkg.vz;
            pkg.vy -= 0.015; // Gravity
            pkg.mesh.rotation.x += 0.1;
            pkg.mesh.rotation.y += 0.1;

            // Check hit with delivery zone
            let hit = false;
            for (let zone of deliveryZones) {
                if (!zone.delivered) {
                    const dx = pkg.mesh.position.x - zone.mesh.position.x;
                    const dz = pkg.mesh.position.z - zone.mesh.position.z;
                    const dist = Math.sqrt(dx * dx + dz * dz);
                    if (dist < 2.5 && pkg.mesh.position.y < 2.5) {
                        zone.delivered = true;
                        zone.mesh.children[0].material.color.setHex(0x38bdf8);
                        score += 100;
                        deliveries++;
                        timeLeft += 3; // Bonus time
                        baseSpeed += 0.02;
                        showPopup('ส่งสำเร็จ! +100 (+3s)', '#4ade80');
                        hit = true;
                        break;
                    }
                }
            }

            if (hit || pkg.mesh.position.y < 0) {
                scene.remove(pkg.mesh);
                thrownPackages.splice(i, 1);
            }
        }

        updateHUD();
    }

    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Start
init();
