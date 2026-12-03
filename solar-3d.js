import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// =========================================================
// COSMOS LAB — Advanced 3D Solar System (Three.js)
// =========================================================

const container = document.getElementById("solar-3d-canvas-wrap");
if (!container) {
  throw new Error("3D container not found.");
}

// ---------------------------------------------------------
// 1. Scene, Camera, Renderer & Controls
// ---------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020308);
scene.fog = new THREE.FogExp2(0x020308, 0.00055);

const camera = new THREE.PerspectiveCamera(
  50,
  container.clientWidth / container.clientHeight,
  0.1,
  2500
);
const DEFAULT_CAM_POS = new THREE.Vector3(0, 62, 132);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
camera.position.copy(DEFAULT_CAM_POS);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 420;
controls.target.copy(DEFAULT_TARGET);

// ---------------------------------------------------------
// 2. Lighting
// ---------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x334155, 0.55);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.25);
scene.add(hemiLight);

const sunLight = new THREE.PointLight(0xfff4d6, 3.6, 0, 0.02);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

// ---------------------------------------------------------
// 3. Procedural Texture Generators (Zero External Assets)
// ---------------------------------------------------------
function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createGlowSpriteTexture(innerColor, midColor) {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(0.65, "rgba(251, 146, 60, 0.14)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function createSunTexture() {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#ea580c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 650; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 14 + 3;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle =
        i % 3 === 0
          ? "rgba(254, 249, 195, 0.32)"
          : i % 3 === 1
          ? "rgba(234, 88, 12, 0.25)"
          : "rgba(251, 191, 36, 0.28)";
      ctx.fill();
    }
  });
}

function createBandedTexture(palette, withRedSpot = false) {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const bands = 26;
    for (let i = 0; i < bands; i++) {
      const y = (i / bands) * h;
      const bandH = h / bands + 2;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(0, y, w, bandH);
    }

    // Turbulent horizontal streaks
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const sw = Math.random() * 75 + 20;
      const sh = Math.random() * 5 + 1.5;
      ctx.fillStyle = `rgba(255, 255, 255, ${(Math.random() * 0.12).toFixed(2)})`;
      ctx.fillRect(x, y, sw, sh);
    }

    if (withRedSpot) {
      ctx.save();
      ctx.translate(w * 0.62, h * 0.62);
      ctx.scale(1.6, 1);
      const spotGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      spotGrad.addColorStop(0, "#dc2626");
      spotGrad.addColorStop(0.6, "#b91c1c");
      spotGrad.addColorStop(1, "rgba(194, 65, 12, 0)");
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}

function createRockyTexture(baseHex, accentHex, craterCount = 160, polarCaps = false) {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < craterCount; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 14 + 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = Math.random() * 0.35 + 0.12;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (polarCaps) {
      ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 14, w, 14);
    }
  });
}

function createEarthTexture() {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const ocean = ctx.createLinearGradient(0, 0, 0, h);
    ocean.addColorStop(0, "#1e3a8a");
    ocean.addColorStop(0.5, "#0369a1");
    ocean.addColorStop(1, "#1e3a8a");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, w, h);

    // Stylized continents
    const landmasses = [
      [95, 90, 52, 34],
      [145, 150, 32, 46],
      [260, 75, 68, 38],
      [295, 138, 42, 48],
      [370, 92, 58, 34],
      [415, 168, 36, 24]
    ];
    landmasses.forEach(([x, y, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = "#15803d";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 4, rx * 0.55, ry * 0.45, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = "#a16207";
      ctx.globalAlpha = 0.45;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // Polar ice caps
    ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
  });
}

function createEarthCloudsTexture() {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const rx = Math.random() * 28 + 10;
      const ry = Math.random() * 9 + 3;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${(Math.random() * 0.35 + 0.1).toFixed(2)})`;
      ctx.fill();
    }
  });
}

function createSaturnRingTexture() {
  return createCanvasTexture(512, 32, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, "rgba(217, 185, 128, 0.0)");
    grad.addColorStop(0.12, "rgba(217, 185, 128, 0.45)");
    grad.addColorStop(0.32, "rgba(253, 230, 138, 0.85)");
    grad.addColorStop(0.54, "rgba(202, 138, 4, 0.72)");
    grad.addColorStop(0.60, "rgba(15, 23, 42, 0.08)"); // Cassini Division
    grad.addColorStop(0.65, "rgba(254, 240, 138, 0.78)");
    grad.addColorStop(0.86, "rgba(217, 185, 128, 0.4)");
    grad.addColorStop(1.0, "rgba(217, 185, 128, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------
// 4. Deep-Space 3D Starfield (4,500+ Colored Stars)
// ---------------------------------------------------------
(function buildStarfield() {
  const starCount = 4600;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const colorPalette = [
    new THREE.Color(0xe2e8f0),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xc4b5fd)
  ];

  for (let i = 0; i < starCount; i++) {
    const radius = 380 + Math.random() * 900;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const c = colorPalette[i % colorPalette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 1.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true
  });

  const stars = new THREE.Points(geo, mat);
  scene.add(stars);
})();

// ---------------------------------------------------------
// 5. Sun (Center Star + Multi-Layer Corona Glow)
// ---------------------------------------------------------
const sunGeo = new THREE.SphereGeometry(7.2, 48, 48);
const sunMat = new THREE.MeshBasicMaterial({ map: createSunTexture() });
const sunMesh = new THREE.Mesh(sunGeo, sunMat);
sunMesh.userData.bodyKey = "sun";
scene.add(sunMesh);

const glowSprite1 = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowSpriteTexture("rgba(254, 240, 138, 0.95)", "rgba(245, 158, 11, 0.5)"),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
glowSprite1.scale.set(29, 29, 1);
sunMesh.add(glowSprite1);

const glowSprite2 = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowSpriteTexture("rgba(251, 191, 36, 0.45)", "rgba(234, 88, 12, 0.16)"),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
glowSprite2.scale.set(54, 54, 1);
sunMesh.add(glowSprite2);

// ---------------------------------------------------------
// 6. Planets Configuration & Creation
// ---------------------------------------------------------
const bodyInfo = {
  overview: {
    name: "태양계 전체",
    en: "SOLAR SYSTEM",
    desc: "마우스 드래그로 3D 우주 공간을 회전하고, 휠로 확대·축소하며 행성을 클릭해 근접 탐사할 수 있습니다.",
    dist: "0 ~ 30.1 AU",
    orbit: "88일 ~ 165년",
    type: "항성계 (8행성)",
    tilt: "0.03° ~ 97.8°"
  },
  sun: {
    name: "태양",
    en: "SUN · G-TYPE STAR",
    desc: "태양계 전체 질량의 99.86%를 차지하는 중심 항성으로, 핵융합 반응을 통해 빛과 열을 방출합니다.",
    dist: "0 AU (중심)",
    orbit: "은하 공전 2.3억년",
    type: "G형 주계열성",
    tilt: "7.25°"
  },
  mercury: {
    name: "수성",
    en: "MERCURY · 1ST",
    desc: "태양에 가장 가까운 암석 행성으로 대기가 거의 없어 낮과 밤의 일교차가 극심합니다.",
    dist: "0.39 AU",
    orbit: "88일",
    type: "지구형 행성",
    tilt: "0.03°"
  },
  venus: {
    name: "금성",
    en: "VENUS · 2ND",
    desc: "두꺼운 이산화탄소 대기의 온실 효과로 가장 뜨거우며, 다른 행성과 반대 방향으로 역행 자전합니다.",
    dist: "0.72 AU",
    orbit: "225일",
    type: "지구형 행성",
    tilt: "177.4°"
  },
  earth: {
    name: "지구",
    en: "EARTH · 3RD",
    desc: "액체 물과 대기를 품은 생명 행성입니다. 회전하는 구름층과 공전하는 위성 달을 함께 볼 수 있습니다.",
    dist: "1.00 AU",
    orbit: "365.25일",
    type: "지구형 행성",
    tilt: "23.4°"
  },
  mars: {
    name: "화성",
    en: "MARS · 4TH",
    desc: "산화철 토양과 극관이 특징이며 태양계 최고봉 올림푸스 산이 자리한 붉은 행성입니다.",
    dist: "1.52 AU",
    orbit: "687일",
    type: "지구형 행성",
    tilt: "25.2°"
  },
  jupiter: {
    name: "목성",
    en: "JUPITER · 5TH",
    desc: "태양계 최대의 가스 거대 행성으로, 줄무늬 대기층과 거대 폭풍 대적점이 선명합니다.",
    dist: "5.20 AU",
    orbit: "11.86년",
    type: "목성형 행성",
    tilt: "3.1°"
  },
  saturn: {
    name: "토성",
    en: "SATURN · 6TH",
    desc: "얼음과 암석 입자로 이루어진 광대한 고리와 카시니 간극이 돋보이는 가스 행성입니다.",
    dist: "9.58 AU",
    orbit: "29.45년",
    type: "목성형 행성",
    tilt: "26.7°"
  },
  uranus: {
    name: "천왕성",
    en: "URANUS · 7TH",
    desc: "자전축이 약 98도 기울어져 공전 궤도면에 누운 채 자전하는 청록색 얼음 거대 행성입니다.",
    dist: "19.2 AU",
    orbit: "84년",
    type: "얼음 거대 행성",
    tilt: "97.8°"
  },
  neptune: {
    name: "해왕성",
    en: "NEPTUNE · 8TH",
    desc: "태양계 최외곽의 깊은 푸른빛 행성으로 시속 2,000km가 넘는 초음속 바람이 붑니다.",
    dist: "30.1 AU",
    orbit: "164.8년",
    type: "얼음 거대 행성",
    tilt: "28.3°"
  }
};

const planetConfigs = [
  {
    key: "mercury",
    radius: 1.05,
    distance: 15,
    orbitSpeed: 0.72,
    rotSpeed: 0.008,
    tiltDeg: 0.03,
    texture: () => createRockyTexture("#94a3b8", "#475569", 180)
  },
  {
    key: "venus",
    radius: 1.6,
    distance: 22,
    orbitSpeed: 0.52,
    rotSpeed: -0.004,
    tiltDeg: 177.4,
    texture: () => createBandedTexture(["#fde68a", "#f59e0b", "#d97706", "#fbbf24"])
  },
  {
    key: "earth",
    radius: 1.75,
    distance: 31,
    orbitSpeed: 0.4,
    rotSpeed: 0.02,
    tiltDeg: 23.4,
    texture: () => createEarthTexture(),
    hasClouds: true,
    hasMoon: true
  },
  {
    key: "mars",
    radius: 1.3,
    distance: 41,
    orbitSpeed: 0.31,
    rotSpeed: 0.019,
    tiltDeg: 25.2,
    texture: () => createRockyTexture("#c2410c", "#7c2d12", 160, true)
  },
  {
    key: "jupiter",
    radius: 4.5,
    distance: 62,
    orbitSpeed: 0.18,
    rotSpeed: 0.042,
    tiltDeg: 3.1,
    texture: () =>
      createBandedTexture(["#fed7aa", "#c2410c", "#f5e1c8", "#9a3412", "#fdba74"], true)
  },
  {
    key: "saturn",
    radius: 3.7,
    distance: 84,
    orbitSpeed: 0.13,
    rotSpeed: 0.036,
    tiltDeg: 26.7,
    texture: () => createBandedTexture(["#fef08a", "#eab308", "#fde047", "#ca8a04"]),
    ring: { inner: 4.8, outer: 8.6, opacity: 0.92 }
  },
  {
    key: "uranus",
    radius: 2.5,
    distance: 106,
    orbitSpeed: 0.09,
    rotSpeed: -0.026,
    tiltDeg: 97.8,
    texture: () => createBandedTexture(["#a5f3fc", "#22d3ee", "#67e8f9", "#0891b2"]),
    ring: { inner: 3.3, outer: 4.2, opacity: 0.32 }
  },
  {
    key: "neptune",
    radius: 2.4,
    distance: 126,
    orbitSpeed: 0.068,
    rotSpeed: 0.028,
    tiltDeg: 28.3,
    texture: () => createBandedTexture(["#60a5fa", "#1d4ed8", "#3b82f6", "#1e3a8a"])
  }
];

const planetObjects = {};
const clickableMeshes = [sunMesh];
const orbitLines = [];

planetConfigs.forEach((cfg, idx) => {
  // Orbit ring line
  const orbitPts = [];
  const segments = 128;
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    orbitPts.push(new THREE.Vector3(Math.cos(angle) * cfg.distance, 0, Math.sin(angle) * cfg.distance));
  }
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
  const orbitMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22
  });
  const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
  scene.add(orbitLine);
  orbitLines.push(orbitLine);

  // Pivot group for orbital revolution
  const pivot = new THREE.Group();
  pivot.rotation.y = idx * 0.95 + 0.4;
  scene.add(pivot);

  // Planet container placed at orbital distance
  const holder = new THREE.Group();
  holder.position.set(cfg.distance, 0, 0);
  pivot.add(holder);

  const geo = new THREE.SphereGeometry(cfg.radius, 40, 40);
  const mat = new THREE.MeshStandardMaterial({
    map: cfg.texture(),
    roughness: 0.78,
    metalness: 0.06
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = THREE.MathUtils.degToRad(cfg.tiltDeg);
  mesh.userData.bodyKey = cfg.key;
  holder.add(mesh);
  clickableMeshes.push(mesh);

  let cloudMesh = null;
  if (cfg.hasClouds) {
    cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.radius * 1.025, 36, 36),
      new THREE.MeshStandardMaterial({
        map: createEarthCloudsTexture(),
        transparent: true,
        opacity: 0.78,
        depthWrite: false
      })
    );
    mesh.add(cloudMesh);
  }

  let moonPivot = null;
  if (cfg.hasMoon) {
    moonPivot = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 20),
      new THREE.MeshStandardMaterial({
        map: createRockyTexture("#cbd5e1", "#64748b", 60),
        roughness: 0.9
      })
    );
    moonMesh.position.set(3.4, 0.25, 0);
    moonPivot.add(moonMesh);
    holder.add(moonPivot);
  }

  if (cfg.ring) {
    const ringGeo = new THREE.RingGeometry(cfg.ring.inner, cfg.ring.outer, 80);
    // Remap UV radially so gradient spans from inner to outer edge
    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const dist = Math.sqrt(vx * vx + vy * vy);
      const u = (dist - cfg.ring.inner) / (cfg.ring.outer - cfg.ring.inner);
      uv.setXY(i, u, 0.5);
    }
    const ringMat = new THREE.MeshStandardMaterial({
      map: createSaturnRingTexture(),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: cfg.ring.opacity,
      roughness: 0.85,
      depthWrite: false
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    mesh.add(ringMesh);
  }

  planetObjects[cfg.key] = {
    cfg,
    pivot,
    holder,
    mesh,
    cloudMesh,
    moonPivot
  };
});

// ---------------------------------------------------------
// 7. Procedural 3D Asteroid Belt (1,200 Instanced Rocks)
// ---------------------------------------------------------
const asteroidGroup = new THREE.Group();
scene.add(asteroidGroup);

(function buildAsteroidBelt() {
  const count = 1200;
  const rockGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.92,
    metalness: 0.1
  });
  const instanced = new THREE.InstancedMesh(rockGeo, rockMat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 47.5 + Math.random() * 7.5;
    const y = (Math.random() - 0.5) * 2.8;
    dummy.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const s = Math.random() * 1.15 + 0.35;
    dummy.scale.set(s, s * 0.78, s * 0.9);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
  }
  instanced.instanceMatrix.needsUpdate = true;
  asteroidGroup.add(instanced);
})();

// ---------------------------------------------------------
// 8. Interactive HUD, Focus Tracking & Raycasting
// ---------------------------------------------------------
let isPlaying = true;
let speedMultiplier = 1.0;
let focusedKey = "overview";
const focusWorldPos = new THREE.Vector3();
const prevFocusPos = new THREE.Vector3();
let hasPrevFocus = false;

const dockButtons = document.querySelectorAll(".hud-planet-btn");
const hudName = document.getElementById("hud-body-name");
const hudEn = document.getElementById("hud-body-en");
const hudDesc = document.getElementById("hud-body-desc");
const hudDist = document.getElementById("hud-stat-dist");
const hudOrbit = document.getElementById("hud-stat-orbit");
const hudType = document.getElementById("hud-stat-type");
const hudTilt = document.getElementById("hud-stat-tilt");

function updateHudInfo(key) {
  const info = bodyInfo[key] || bodyInfo.overview;
  hudName.textContent = info.name;
  hudEn.textContent = info.en;
  hudDesc.textContent = info.desc;
  hudDist.textContent = info.dist;
  hudOrbit.textContent = info.orbit;
  hudType.textContent = info.type;
  hudTilt.textContent = info.tilt;

  dockButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.focus === key);
  });
}

function focusBody(key) {
  focusedKey = bodyInfo[key] ? key : "overview";
  hasPrevFocus = false;
  updateHudInfo(focusedKey);

  if (focusedKey === "overview") {
    controls.target.copy(DEFAULT_TARGET);
    camera.position.copy(DEFAULT_CAM_POS);
    return;
  }

  if (focusedKey === "sun") {
    controls.target.set(0, 0, 0);
    camera.position.set(0, 14, 28);
    return;
  }

  const targetObj = planetObjects[focusedKey];
  if (targetObj) {
    targetObj.holder.getWorldPosition(focusWorldPos);
    const offsetDist = Math.max(targetObj.cfg.radius * 4.4, 7.5);
    controls.target.copy(focusWorldPos);
    camera.position.set(
      focusWorldPos.x + offsetDist,
      focusWorldPos.y + offsetDist * 0.45,
      focusWorldPos.z + offsetDist
    );
    prevFocusPos.copy(focusWorldPos);
    hasPrevFocus = true;
  }
}

dockButtons.forEach((btn) => {
  btn.addEventListener("click", () => focusBody(btn.dataset.focus));
});

// Raycasting: Click directly on any 3D planet
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return; // Ignore drag gestures

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0 && hits[0].object.userData.bodyKey) {
    focusBody(hits[0].object.userData.bodyKey);
  }
});

// Toolbar Controls
const btnPlay = document.getElementById("btn-toggle-play");
const speedSlider = document.getElementById("speed-slider");
const speedVal = document.getElementById("speed-val");
const btnOrbits = document.getElementById("btn-toggle-orbits");
const btnReset = document.getElementById("btn-reset-cam");

btnPlay.addEventListener("click", () => {
  isPlaying = !isPlaying;
  btnPlay.textContent = isPlaying ? "일시정지" : "재생";
});

speedSlider.addEventListener("input", () => {
  speedMultiplier = Number(speedSlider.value);
  speedVal.textContent = `${speedMultiplier.toFixed(1)}x`;
});

let showOrbits = true;
btnOrbits.addEventListener("click", () => {
  showOrbits = !showOrbits;
  orbitLines.forEach((line) => {
    line.visible = showOrbits;
  });
  btnOrbits.classList.toggle("active", showOrbits);
});

btnReset.addEventListener("click", () => focusBody("overview"));

// Resize handling
window.addEventListener("resize", () => {
  if (!container.clientWidth || !container.clientHeight) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

// ---------------------------------------------------------
// 9. Animation Loop
// ---------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (isPlaying) {
    const step = dt * speedMultiplier;
    sunMesh.rotation.y += step * 0.14;
    asteroidGroup.rotation.y += step * 0.045;

    Object.values(planetObjects).forEach((p) => {
      p.pivot.rotation.y += p.cfg.orbitSpeed * step * 0.45;
      p.mesh.rotation.y += p.cfg.rotSpeed * speedMultiplier * 2.2;
      if (p.cloudMesh) {
        p.cloudMesh.rotation.y += 0.008 * speedMultiplier;
      }
      if (p.moonPivot) {
        p.moonPivot.rotation.y += step * 1.4;
      }
    });
  }

  // Smoothly follow focused moving planet while allowing free OrbitControls rotation
  if (focusedKey !== "overview" && focusedKey !== "sun" && planetObjects[focusedKey]) {
    planetObjects[focusedKey].holder.getWorldPosition(focusWorldPos);
    if (hasPrevFocus) {
      const delta = focusWorldPos.clone().sub(prevFocusPos);
      camera.position.add(delta);
      controls.target.add(delta);
    }
    prevFocusPos.copy(focusWorldPos);
    hasPrevFocus = true;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
