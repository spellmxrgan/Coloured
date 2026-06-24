import * as THREE from 'three';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  BLOCK TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const BLOCK_TYPES = {
    GRASS: { id: 'grass', name: 'Grass', color: '#7CB342', hardness: 1 },
    DIRT: { id: 'dirt', name: 'Dirt', color: '#8D6E63', hardness: 1 },
    STONE: { id: 'stone', name: 'Stone', color: '#9E9E9E', hardness: 2 },
    WOOD: { id: 'wood', name: 'Wood', color: '#D7A86E', hardness: 1.5 },
    LEAVES: { id: 'leaves', name: 'Leaves', color: '#4CAF50', hardness: 0.5 },
    PLANKS: { id: 'planks', name: 'Planks', color: '#DEB887', hardness: 1.2 },
    SAND: { id: 'sand', name: 'Sand', color: '#F5E6B8', hardness: 0.8 },
    BRICK: { id: 'brick', name: 'Brick', color: '#B85A3A', hardness: 2.5 },
    GLASS: { id: 'glass', name: 'Glass', color: '#88DDFF', hardness: 0.3, transparent: true },
    WOOL_RED: { id: 'wool_red', name: 'Red Wool', color: '#EF5350', hardness: 0.8 },
    WOOL_BLUE: { id: 'wool_blue', name: 'Blue Wool', color: '#42A5F5', hardness: 0.8 },
    WOOL_YELLOW: { id: 'wool_yellow', name: 'Yellow Wool', color: '#FFEE58', hardness: 0.8 },
    WOOL_GREEN: { id: 'wool_green', name: 'Green Wool', color: '#66BB6A', hardness: 0.8 },
    WOOL_PURPLE: { id: 'wool_purple', name: 'Purple Wool', color: '#AB47BC', hardness: 0.8 },
    WOOL_ORANGE: { id: 'wool_orange', name: 'Orange Wool', color: '#FFA726', hardness: 0.8 },
};

const HOTBAR_BLOCKS = [
    'GRASS', 'DIRT', 'STONE', 'WOOD', 'PLANKS',
    'BRICK', 'SAND', 'WOOL_RED', 'GLASS'
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  STATE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const state = {
    blocks: new Map(),
    meshes: new Map(),
    selectedSlot: 0,
    isLocked: false,
    isMobile: false,
    player: {
        position: new THREE.Vector3(0, 20, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        yaw: 0,
        pitch: 0,
        onGround: false,
        height: 1.6,
        radius: 0.3,
    },
    worldSize: 24,
    blockCount: 0,
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  THREE.JS SETUP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 60, 90);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.copy(state.player.position);
camera.position.y += state.player.height;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.body.prepend(renderer.domElement);
renderer.domElement.id = 'gameCanvas';

// Lights
const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffeedd, 1.8);
sunLight.position.set(50, 80, 30);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 120;
sunLight.shadow.camera.left = -50;
sunLight.shadow.camera.right = 50;
sunLight.shadow.camera.top = 50;
sunLight.shadow.camera.bottom = -50;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x8888ff, 0.3);
fillLight.position.set(-30, 20, -40);
scene.add(fillLight);

const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x3a2a1a, 0.4);
scene.add(hemiLight);

const groundGeo = new THREE.PlaneGeometry(200, 200);
const groundMat = new THREE.ShadowMaterial({ opacity: 0.3 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.5;
ground.receiveShadow = true;
scene.add(ground);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  NOISE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function hash(x, y) {
    let h = x * 374761393 + y * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return (h ^ (h >> 16)) & 0x7fffffff;
}
function smoothNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = (hash(ix, iy) & 0xffff) / 65536;
    const n10 = (hash(ix + 1, iy) & 0xffff) / 65536;
    const n01 = (hash(ix, iy + 1) & 0xffff) / 65536;
    const n11 = (hash(ix + 1, iy + 1) & 0xffff) / 65536;
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
}
function fbm(x, y, octaves = 3) {
    let val = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
        val += amp * smoothNoise(x * freq, y * freq);
        amp *= 0.5;
        freq *= 2;
    }
    return val;
}
function getTerrainHeight(x, z) {
    const n = fbm(x * 0.04, z * 0.04, 3);
    return Math.floor(n * 5 + 4);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  BLOCK GEOMETRY / MATERIALS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
const materialCache = new Map();

function getBlockMaterial(blockType) {
    const key = blockType.id;
    if (materialCache.has(key)) return materialCache.get(key);
    const def = BLOCK_TYPES[blockType.id] || blockType;
    const color = new THREE.Color(def.color);
    const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: def.transparent ? 0.1 : 0.7,
        metalness: def.transparent ? 0.0 : 0.05,
        transparent: def.transparent || false,
        opacity: def.transparent ? 0.6 : 1.0,
        envMapIntensity: 0.2,
    });
    materialCache.set(key, mat);
    return mat;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  WORLD GENERATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function generateWorld() {
    const half = state.worldSize / 2;
    const blocks = [];
    for (let x = -half; x < half; x++) {
        for (let z = -half; z < half; z++) {
            const height = getTerrainHeight(x, z);
            for (let y = 0; y < height; y++) {
                let typeId;
                if (y === height - 1) typeId = 'GRASS';
                else if (y > height - 4) typeId = 'DIRT';
                else typeId = 'STONE';
                blocks.push({ x, y, z, typeId });
            }
        }
    }
    // Trees
    for (let i = 0; i < 18; i++) {
        const x = Math.floor(Math.random() * (state.worldSize - 6)) - half + 3;
        const z = Math.floor(Math.random() * (state.worldSize - 6)) - half + 3;
        const h = getTerrainHeight(x, z);
        if (h < 2 || h > 8) continue;
        const trunkHeight = 4 + Math.floor(Math.random() * 2);
        for (let ty = 0; ty < trunkHeight; ty++) blocks.push({ x, y: h + ty, z, typeId: 'WOOD' });
        const top = h + trunkHeight;
        for (let lx = -2; lx <= 2; lx++) {
            for (let lz = -2; lz <= 2; lz++) {
                for (let ly = 0; ly < 2; ly++) {
                    if (Math.abs(lx) === 2 && Math.abs(lz) === 2 && Math.random() > 0.5) continue;
                    if (Math.abs(lx) <= 1 && Math.abs(lz) <= 1 && ly === 1) continue;
                    const bx = x + lx, bz = z + lz, by = top + ly;
                    if (Math.abs(bx) < half && Math.abs(bz) < half) {
                        blocks.push({ x: bx, y: by, z: bz, typeId: 'LEAVES' });
                    }
                }
            }
        }
    }
    // Wool patches
    const woolColors = ['WOOL_RED', 'WOOL_BLUE', 'WOOL_YELLOW', 'WOOL_GREEN', 'WOOL_PURPLE', 'WOOL_ORANGE'];
    for (let i = 0; i < 30; i++) {
        const x = Math.floor(Math.random() * (state.worldSize - 4)) - half + 2;
        const z = Math.floor(Math.random() * (state.worldSize - 4)) - half + 2;
        const h = getTerrainHeight(x, z);
        if (h < 1 || h > 9) continue;
        const woolType = woolColors[Math.floor(Math.random() * woolColors.length)];
        blocks.push({ x, y: h, z, typeId: woolType });
    }
    // Glass
    for (let i = 0; i < 15; i++) {
        const x = Math.floor(Math.random() * (state.worldSize - 4)) - half + 2;
        const z = Math.floor(Math.random() * (state.worldSize - 4)) - half + 2;
        const h = getTerrainHeight(x, z);
        if (h < 1 || h > 9) continue;
        blocks.push({ x, y: h + 1, z, typeId: 'GLASS' });
    }
    for (const b of blocks) setBlock(b.x, b.y, b.z, b.typeId);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  BLOCK CRUD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function blockKey(x, y, z) { return `${x},${y},${z}`; }
function getBlock(x, y, z) {
    const key = blockKey(x, y, z);
    return state.blocks.get(key) || null;
}
function setBlock(x, y, z, typeId) {
    const key = blockKey(x, y, z);
    const def = BLOCK_TYPES[typeId];
    if (!def) return;
    state.blocks.set(key, typeId);
    state.blockCount++;
    createBlockMesh(x, y, z, typeId);
    updateNeighbors(x, y, z);
    updateBlockCount();
}
function removeBlock(x, y, z) {
    const key = blockKey(x, y, z);
    if (!state.blocks.has(key)) return false;
    state.blocks.delete(key);
    state.blockCount--;
    if (state.meshes.has(key)) {
        scene.remove(state.meshes.get(key));
        state.meshes.delete(key);
    }
    updateNeighbors(x, y, z);
    updateBlockCount();
    return true;
}
function createBlockMesh(x, y, z, typeId) {
    const key = blockKey(x, y, z);
    if (state.meshes.has(key)) {
        scene.remove(state.meshes.get(key));
        state.meshes.delete(key);
    }
    const def = BLOCK_TYPES[typeId];
    if (!def) return;
    const mat = getBlockMaterial(def);
    const mesh = new THREE.Mesh(blockGeometry, mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { blockX: x, blockY: y, blockZ: z, typeId };
    if (hasAirNeighbor(x, y, z)) {
        scene.add(mesh);
        state.meshes.set(key, mesh);
    }
}
function hasAirNeighbor(x, y, z) {
    const neighbors = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for (const [dx, dy, dz] of neighbors) {
        if (!getBlock(x + dx, y + dy, z + dz)) return true;
    }
    return false;
}
function updateNeighbors(x, y, z) {
    const neighbors = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for (const [dx, dy, dz] of neighbors) {
        const nx = x + dx, ny = y + dy, nz = z + dz;
        const key = blockKey(nx, ny, nz);
        if (state.blocks.has(key)) {
            const typeId = state.blocks.get(key);
            if (state.meshes.has(key)) {
                scene.remove(state.meshes.get(key));
                state.meshes.delete(key);
            }
            createBlockMesh(nx, ny, nz, typeId);
        }
    }
    const selfKey = blockKey(x, y, z);
    if (state.blocks.has(selfKey)) {
        const typeId = state.blocks.get(selfKey);
        if (state.meshes.has(selfKey)) {
            scene.remove(state.meshes.get(selfKey));
            state.meshes.delete(selfKey);
        }
        createBlockMesh(x, y, z, typeId);
    }
}
function updateBlockCount() {
    document.getElementById('blockCount').textContent = state.blockCount;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  RAYCASTER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const raycaster = new THREE.Raycaster();
raycaster.far = 8;
const highlightGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.25 });
const highlightMesh = new THREE.Mesh(highlightGeo, highlightMat);
highlightMesh.visible = false;
scene.add(highlightMesh);

function getTargetBlock() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(camera.quaternion);
    raycaster.set(camera.position, dir);
    const meshes = [];
    for (const [, mesh] of state.meshes) meshes.push(mesh);
    const intersects = raycaster.intersectObjects(meshes);
    if (intersects.length > 0) {
        const hit = intersects[0];
        const obj = hit.object;
        return {
            x: obj.userData.blockX,
            y: obj.userData.blockY,
            z: obj.userData.blockZ,
            face: hit.face.normal,
            object: obj
        };
    }
    return null;
}
function getPlacePosition(target) {
    if (!target) return null;
    const { x, y, z, face } = target;
    const nx = Math.round(face.x), ny = Math.round(face.y), nz = Math.round(face.z);
    return { x: x + nx, y: y + ny, z: z + nz };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  PLAYER PHYSICS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const GRAVITY = -25, JUMP_SPEED = 8.5, WALK_SPEED = 4.5, SPRINT_SPEED = 7.0;
const AIR_CONTROL = 0.35, GROUND_CONTROL = 0.9;

function isBlockSolid(x, y, z) { return getBlock(x, y, z) !== null; }
function isColliding(pos, radius, height) {
    const half = radius;
    for (let x = Math.floor(pos.x - half); x <= Math.floor(pos.x + half); x++) {
        for (let y = Math.floor(pos.y); y <= Math.floor(pos.y + height); y++) {
            for (let z = Math.floor(pos.z - half); z <= Math.floor(pos.z + half); z++) {
                if (isBlockSolid(x, y, z)) {
                    if (pos.x - half < x + 1 && pos.x + half > x &&
                        pos.y < y + 1 && pos.y + height > y &&
                        pos.z - half < z + 1 && pos.z + half > z) return true;
                }
            }
        }
    }
    return false;
}

function updatePlayer(delta) {
    const p = state.player;
    const dt = Math.min(delta, 0.05);
    p.velocity.y += GRAVITY * dt;
    if (p.velocity.y < -30) p.velocity.y = -30;

    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);

    let moveX = 0, moveZ = 0;
    // keyboard
    if (keys['w']) { moveX += forward.x; moveZ += forward.z; }
    if (keys['s']) { moveX -= forward.x; moveZ -= forward.z; }
    if (keys['a']) { moveX -= right.x; moveZ -= right.z; }
    if (keys['d']) { moveX += right.x; moveZ += right.z; }
    // joystick (mobile)
    if (state.isMobile) {
        const joyX = joystickData.x; // -1..1
        const joyY = joystickData.y;
        if (Math.abs(joyX) > 0.1 || Math.abs(joyY) > 0.1) {
            const angle = Math.atan2(joyX, -joyY);
            const mag = Math.min(1, Math.hypot(joyX, joyY));
            moveX += Math.sin(angle) * mag;
            moveZ += Math.cos(angle) * mag;
        }
    }

    const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (len > 0) { moveX /= len; moveZ /= len; }

    const isSprinting = keys['shift'] || false;
    const speed = isSprinting ? SPRINT_SPEED : WALK_SPEED;
    const control = p.onGround ? GROUND_CONTROL : AIR_CONTROL;

    const targetVx = moveX * speed;
    const targetVz = moveZ * speed;
    p.velocity.x += (targetVx - p.velocity.x) * Math.min(1, control * dt * 12);
    p.velocity.z += (targetVz - p.velocity.z) * Math.min(1, control * dt * 12);

    if ((keys['space'] || false) && p.onGround) {
        p.velocity.y = JUMP_SPEED;
        p.onGround = false;
    }

    const testPos = p.position.clone();
    testPos.x += p.velocity.x * dt;
    if (!isColliding(testPos, p.radius, p.height)) p.position.x = testPos.x;
    else p.velocity.x = 0;

    testPos.copy(p.position);
    testPos.z += p.velocity.z * dt;
    if (!isColliding(testPos, p.radius, p.height)) p.position.z = testPos.z;
    else p.velocity.z = 0;

    testPos.copy(p.position);
    testPos.y += p.velocity.y * dt;
    if (!isColliding(testPos, p.radius, p.height)) {
        p.position.y = testPos.y;
        p.onGround = false;
    } else {
        if (p.velocity.y < 0) p.onGround = true;
        p.velocity.y = 0;
    }

    camera.position.set(p.position.x, p.position.y + p.height, p.position.z);
    const euler = new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
    updateHighlight();
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  HIGHLIGHT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function updateHighlight() {
    const target = getTargetBlock();
    const el = document.getElementById('blockHighlight');
    if (target && state.isLocked) {
        highlightMesh.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
        highlightMesh.visible = true;
        el.classList.add('visible');
    } else {
        highlightMesh.visible = false;
        el.classList.remove('visible');
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  INPUT HANDLING (keyboard)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const keys = { w: false, a: false, s: false, d: false, space: false, shift: false };
document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'w' || key === 'a' || key === 's' || key === 'd') keys[key] = true;
    if (key === ' ') { keys.space = true; e.preventDefault(); }
    if (key === 'shift') { keys.shift = true; e.preventDefault(); }
    const num = parseInt(e.key);
    if (num >= 1 && num <= 9) {
        state.selectedSlot = num - 1;
        updateHotbar();
        e.preventDefault();
    }
});
document.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'w' || key === 'a' || key === 's' || key === 'd') keys[key] = false;
    if (key === ' ') { keys.space = false; e.preventDefault(); }
    if (key === 'shift') { keys.shift = false; e.preventDefault(); }
});

// ── Mouse look ──
document.addEventListener('mousemove', (e) => {
    if (!state.isLocked || state.isMobile) return;
    const sensitivity = 0.002;
    state.player.yaw -= e.movementX * sensitivity;
    state.player.pitch -= e.movementY * sensitivity;
    state.player.pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, state.player.pitch));
});

// ── Mouse clicks ──
function performBreak() {
    if (!state.isLocked) return;
    const target = getTargetBlock();
    if (!target) return;
    const { x, y, z } = target;
    if (y > 0) {
        spawnBreakParticles(x + 0.5, y + 0.5, z + 0.5, target.object.material.color);
        removeBlock(x, y, z);
    }
}
function performPlace() {
    if (!state.isLocked) return;
    const target = getTargetBlock();
    if (!target) return;
    const placePos = getPlacePosition(target);
    if (!placePos) return;
    const { x, y, z } = placePos;
    const px = state.player.position;
    const half = state.player.radius;
    if (x + 1 > px.x - half && x < px.x + half &&
        y + 1 > px.y && y < px.y + state.player.height &&
        z + 1 > px.z - half && z < px.z + half) return;
    const blockId = HOTBAR_BLOCKS[state.selectedSlot];
    if (blockId && !getBlock(x, y, z)) setBlock(x, y, z, blockId);
}

renderer.domElement.addEventListener('mousedown', (e) => {
    if (state.isMobile) return; // mobile uses buttons
    if (e.button === 0) performBreak();
    else if (e.button === 2) performPlace();
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// ── Pointer lock ──
const startOverlay = document.getElementById('startOverlay');
const startMsg = document.getElementById('startMsg');

function lockPointer() {
    renderer.domElement.requestPointerLock();
}
document.addEventListener('pointerlockchange', () => {
    state.isLocked = document.pointerLockElement === renderer.domElement;
    if (state.isLocked) {
        startOverlay.classList.add('hidden');
        if (state.isMobile) document.getElementById('mobileControls').style.display = 'block';
    } else {
        startOverlay.classList.remove('hidden');
        if (state.isMobile) document.getElementById('mobileControls').style.display = 'none';
    }
});

// ── Detect mobile ──
const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
state.isMobile = isMobile;
if (isMobile) {
    document.querySelector('.desktop-only').style.display = 'none';
    document.querySelector('.mobile-only').style.display = 'flex';
    startMsg.textContent = '👆 tap to play';
    document.getElementById('mobileControls').style.display = 'block';
    // Override pointer lock: we don't use it, just set locked true on tap
    startOverlay.addEventListener('click', (e) => {
        e.preventDefault();
        state.isLocked = true;
        startOverlay.classList.add('hidden');
        document.getElementById('mobileControls').style.display = 'block';
    });
    // Also add touch event to prevent default on overlay
    startOverlay.addEventListener('touchstart', (e) => {
        e.preventDefault();
        state.isLocked = true;
        startOverlay.classList.add('hidden');
        document.getElementById('mobileControls').style.display = 'block';
    });
} else {
    startOverlay.addEventListener('click', lockPointer);
}

// ── Mobile touch controls ──
let joystickData = { x: 0, y: 0 };
let joystickTouchId = null;
let lookTouchId = null;
let lastLookX = 0, lastLookY = 0;

const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
const breakBtn = document.getElementById('break-btn');
const placeBtn = document.getElementById('place-btn');

function handleJoystickTouch(touch) {
    const rect = joystickBase.getBoundingClientRect();
    const cx = rect.left + rect.width/2;
    const cy = rect.top + rect.height/2;
    const dx = touch.clientX - cx;
    const dy = touch.clientY - cy;
    const maxR = rect.width/2 - 20; // knob offset
    const dist = Math.min(maxR, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const joyX = Math.cos(angle) * dist / maxR;
    const joyY = Math.sin(angle) * dist / maxR;
    joystickData.x = joyX;
    joystickData.y = joyY;
    // move knob
    const knobX = Math.cos(angle) * dist;
    const knobY = Math.sin(angle) * dist;
    joystickKnob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;
}

function resetJoystick() {
    joystickData.x = 0;
    joystickData.y = 0;
    joystickKnob.style.transform = 'translate(-50%, -50%)';
    joystickTouchId = null;
}

// Touch events on joystick
joystickBase.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.changedTouches[0];
    joystickTouchId = touch.identifier;
    handleJoystickTouch(touch);
});
joystickBase.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
        if (touch.identifier === joystickTouchId) {
            handleJoystickTouch(touch);
        }
    }
});
joystickBase.addEventListener('touchend', (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
        if (touch.identifier === joystickTouchId) {
            resetJoystick();
        }
    }
});
joystickBase.addEventListener('touchcancel', (e) => {
    resetJoystick();
});

// Look drag (anywhere on screen except UI)
document.addEventListener('touchstart', (e) => {
    if (!state.isLocked) return;
    const touch = e.changedTouches[0];
    // Check if touch is on joystick or buttons or hotbar
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    if (target && (target.closest('#joystick-container') || target.closest('#action-buttons') || target.closest('#hotbar'))) {
        return;
    }
    lookTouchId = touch.identifier;
    lastLookX = touch.clientX;
    lastLookY = touch.clientY;
});
document.addEventListener('touchmove', (e) => {
    if (!state.isLocked) return;
    for (const touch of e.changedTouches) {
        if (touch.identifier === lookTouchId) {
            const dx = touch.clientX - lastLookX;
            const dy = touch.clientY - lastLookY;
            const sensitivity = 0.005;
            state.player.yaw -= dx * sensitivity;
            state.player.pitch -= dy * sensitivity;
            state.player.pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, state.player.pitch));
            lastLookX = touch.clientX;
            lastLookY = touch.clientY;
        }
    }
});
document.addEventListener('touchend', (e) => {
    for (const touch of e.changedTouches) {
        if (touch.identifier === lookTouchId) {
            lookTouchId = null;
        }
    }
});
document.addEventListener('touchcancel', () => {
    lookTouchId = null;
});

// Action buttons
breakBtn.addEventListener('touchstart', (e) => { e.preventDefault(); performBreak(); });
placeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); performPlace(); });
breakBtn.addEventListener('mousedown', (e) => { e.preventDefault(); if (state.isMobile) performBreak(); });
placeBtn.addEventListener('mousedown', (e) => { e.preventDefault(); if (state.isMobile) performPlace(); });

// ── Window resize ──
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  HOTBAR UI
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildHotbar() {
    const container = document.getElementById('hotbar');
    container.innerHTML = '';
    HOTBAR_BLOCKS.forEach((blockId, index) => {
        const def = BLOCK_TYPES[blockId];
        const slot = document.createElement('div');
        slot.className = 'slot' + (index === state.selectedSlot ? ' active' : '');
        const preview = document.createElement('div');
        preview.className = 'block-preview';
        preview.style.background = def.color;
        if (def.transparent) { preview.style.opacity = '0.6'; preview.style.border = '1px solid rgba(255,255,255,0.2)'; }
        slot.appendChild(preview);
        const hint = document.createElement('span');
        hint.className = 'key-hint';
        hint.textContent = index + 1;
        slot.appendChild(hint);
        const name = document.createElement('span');
        name.className = 'block-name';
        name.textContent = def.name;
        slot.appendChild(name);
        slot.addEventListener('click', () => {
            state.selectedSlot = index;
            updateHotbar();
        });
        // Also touch
        slot.addEventListener('touchstart', (e) => {
            e.preventDefault();
            state.selectedSlot = index;
            updateHotbar();
        });
        container.appendChild(slot);
    });
}
function updateHotbar() {
    const slots = document.querySelectorAll('.slot');
    slots.forEach((slot, i) => {
        slot.classList.toggle('active', i === state.selectedSlot);
    });
    const blockId = HOTBAR_BLOCKS[state.selectedSlot];
    const def = BLOCK_TYPES[blockId];
    if (def) document.getElementById('blockTypeDisplay').textContent = def.name;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  PARTICLES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function spawnBreakParticles(x, y, z, color) {
    const count = 12;
    const container = document.body;
    for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'particle';
        const size = 4 + Math.random() * 6;
        const angle1 = Math.random() * Math.PI * 2;
        const angle2 = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 80;
        const tx = Math.cos(angle1) * dist * (0.5 + Math.random() * 0.5);
        const ty = -30 - Math.random() * 50;
        const tz = Math.sin(angle2) * dist * (0.3 + Math.random() * 0.3);
        el.style.cssText = `
            width:${size}px; height:${size}px;
            background:${color.getStyle()};
            left:${x * 100 + window.innerWidth/2}px;
            top:${(1 - y) * 100 + window.innerHeight/2}px;
            --tx:${tx}px; --ty:${ty}px;
            border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
            box-shadow: 0 0 6px ${color.getStyle()}44;
        `;
        container.appendChild(el);
        setTimeout(() => el.remove(), 600);
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  GAME LOOP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
let lastTime = 0;
function animate(time) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
    lastTime = time;
    if (state.isLocked) updatePlayer(delta);
    else updateHighlight();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  INIT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
generateWorld();
buildHotbar();
updateHotbar();
updateBlockCount();

const spawnX = 0, spawnZ = 0;
const terrainH = getTerrainHeight(spawnX, spawnZ);
state.player.position.set(spawnX + 0.5, terrainH + 2, spawnZ + 0.5);
camera.position.set(state.player.position.x, state.player.position.y + state.player.height, state.player.position.z);

animate(0);

console.log('🌈 Coloured Folks – ready!');
console.log(`🏗️  ${state.blockCount} blocks generated`);

window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
});

window.__game = { scene, camera, state, renderer, getBlock, setBlock, removeBlock };