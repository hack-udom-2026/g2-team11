const input = document.getElementById("homework-input");
const composer = document.getElementById("composer");
const list = document.getElementById("homework-list");
const progressText = document.getElementById("progress-text");
const progressRing = document.getElementById("progress-ring");
const progressPercent = document.getElementById("progress-percent");
const emptyState = document.getElementById("empty-state");
const scene = document.querySelector(".scene");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function applyProgress(done, total) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  progressRing.style.setProperty("--progress", percent);
  progressPercent.textContent = `${percent}%`;
  progressText.textContent = total
    ? `เสร็จแล้ว ${done} จาก ${total} รายการ`
    : "เริ่มต้นวันใหม่ด้วยรายการแรก";
}

function updateProgress(items) {
  applyProgress(items.filter((item) => item.done).length, items.length);
}

function createItem(itemData, index) {
  const item = document.createElement("li");
  item.className = `item${itemData.done ? " done" : ""}`;
  item.dataset.id = itemData.id;
  item.style.animationDelay = `${index * 45}ms`;

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "item-check";
  check.checked = Boolean(itemData.done);
  check.setAttribute("aria-label", `ทำเครื่องหมายว่าเสร็จแล้ว: ${itemData.title}`);

  const text = document.createElement("span");
  text.className = "item-title";
  text.textContent = itemData.title;
  text.title = "กดเพื่อแก้ไขชื่อการบ้าน";

  const status = document.createElement("span");
  status.className = "status";
  status.textContent = itemData.done ? "เสร็จแล้ว" : "กำลังทำ";

  const removeButton = document.createElement("button");
  removeButton.className = "delete-btn";
  removeButton.type = "button";
  removeButton.textContent = "ลบ";
  removeButton.setAttribute("aria-label", `ลบ ${itemData.title}`);

  item.append(check, text, status, removeButton);
  list.appendChild(item);
}

async function loadItems() {
  const response = await fetch("/api/items");
  const items = await response.json();
  list.replaceChildren();
  items.forEach(createItem);
  emptyState.hidden = items.length > 0;
  updateProgress(items);
}

loadItems();

composer.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;

  const response = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title })
  });
  if (!response.ok) return;

  await loadItems();
  input.value = "";
});

list.addEventListener("change", async (event) => {
  const check = event.target.closest(".item-check");
  if (!check) return;

  const item = check.closest("li");
  const response = await fetch(`/api/items/${item.dataset.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ done: check.checked })
  });
  if (!response.ok) return;

  const updated = await response.json();
  item.classList.toggle("done", updated.done);
  item.querySelector(".status").textContent = updated.done ? "เสร็จแล้ว" : "กำลังทำ";
  const rows = Array.from(list.children);
  applyProgress(rows.filter((row) => row.classList.contains("done")).length, rows.length);
});

list.addEventListener("click", async (event) => {
  const removeButton = event.target.closest(".delete-btn");
  if (removeButton) {
    const item = removeButton.closest("li");
    item.classList.add("removing");
    if (!reduceMotion) await new Promise((resolve) => setTimeout(resolve, 260));
    await fetch(`/api/items/${item.dataset.id}`, { method: "DELETE" });
    await loadItems();
    return;
  }

  const text = event.target.closest(".item-title");
  if (!text || text.isContentEditable) return;
  text.contentEditable = "true";
  text.focus();
});

list.addEventListener("focusout", async (event) => {
  const text = event.target.closest(".item-title");
  if (!text) return;
  text.contentEditable = "false";

  const item = text.closest("li");
  const title = text.textContent.trim();
  if (!title) {
    await fetch(`/api/items/${item.dataset.id}`, { method: "DELETE" });
    await loadItems();
    return;
  }

  const response = await fetch(`/api/items/${item.dataset.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title })
  });
  if (!response.ok) return;

  const updated = await response.json();
  text.textContent = updated.title;
  item.querySelector(".item-check").setAttribute("aria-label", `ทำเครื่องหมายว่าเสร็จแล้ว: ${updated.title}`);
  item.querySelector(".delete-btn").setAttribute("aria-label", `ลบ ${updated.title}`);
});

const catWrap = document.getElementById("cat-companion");
const catEl = document.getElementById("cat");
const soundToggle = document.getElementById("sound-toggle");
let touchMode = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

let compX = window.innerWidth * 0.72;
let compY = window.innerHeight * 0.8;
let velX = 0;
let velY = 0;
let facingValue = 1;
let facingTarget = 1;
let imageFacing = 1;
let imageFacingTarget = 1;
let imageTilt = 0;
let imageTiltVel = 0;
let imageStepPhase = 0;
let lastImageVelX = 0;
let tailAngle = 0;
let tailVel = 0;
let headTilt = 0;
let headShift = 0;
let lookX = 0;
let lookY = 0;
let step = 0;
let pointerX = compX;
let pointerY = compY;
let pointerSpeed = 0;
let lastPointerAt = performance.now();
let lastMoveAt = lastPointerAt;
let hasPointer = false;
let wanderX = compX;
let wanderY = compY;
let nextWanderAt = lastPointerAt;
let nextLookAt = lastPointerAt + 4500;
let nextPlayfulAt = lastPointerAt + 12000 + Math.random() * 6000;
let nextTwitchAt = lastPointerAt + 2500 + Math.random() * 2500;
let lookUntil = 0;
let playfulUntil = 0;
let happyUntil = 0;
let state = "";
let lastFrame = 0;
let rafId = 0;
let running = false;
let soundEnabled = false;
let audioCtx = null;

const stateClasses = ["is-idle", "is-walk", "is-run", "is-look", "is-playful", "is-sit"];

function setState(next) {
  if (next === state) return;
  state = next;
  catWrap.classList.remove(...stateClasses);
  catWrap.classList.add(`is-${next}`);
  if (next === "playful") catWrap.classList.add("is-sit");
}

function meow() {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.42);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    return;
  }
}

function triggerHappy(now) {
  happyUntil = now + 600;
  catWrap.classList.remove("is-happy");
  void catWrap.offsetWidth;
  catWrap.classList.add("is-happy");
  setTimeout(() => catWrap.classList.remove("is-happy"), 620);
  velY -= 3;
}

catEl.addEventListener("click", (event) => {
  event.stopPropagation();
  triggerHappy(performance.now());
  if (soundEnabled) meow();
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.textContent = soundEnabled ? "เสียงแมว: เปิด" : "เสียงแมว: ปิด";
  if (soundEnabled) meow();
});

function updatePointer(clientX, clientY) {
  const now = performance.now();
  if (hasPointer && clientX === pointerX && clientY === pointerY) {
    lastPointerAt = now;
    return;
  }
  touchMode = false;
  if (hasPointer) {
    const elapsed = Math.max(now - lastPointerAt, 8);
    pointerSpeed = Math.min(Math.hypot(clientX - pointerX, clientY - pointerY) / elapsed * 16, 60);
  }
  pointerX = clientX;
  pointerY = clientY;
  lastPointerAt = now;
  lastMoveAt = now;
  hasPointer = true;
  if (!reduceMotion) {
    const px = ((clientX / window.innerWidth) - 0.5) * -22;
    const py = ((clientY / window.innerHeight) - 0.5) * -22;
    scene.style.setProperty("--px", `${px.toFixed(1)}px`);
    scene.style.setProperty("--py", `${py.toFixed(1)}px`);
  }
}

window.addEventListener("mousemove", (event) => {
  updatePointer(event.clientX, event.clientY);
}, { passive: true });

window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  updatePointer(event.clientX, event.clientY);
}, { passive: true });

window.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch") return;
  touchMode = true;
  if (event.target.closest(".shell, #cat, .control-panel, .panel-toggle")) return;
  wanderX = clamp(event.clientX, 40, window.innerWidth - 40);
  wanderY = clamp(event.clientY, 40, window.innerHeight - 40);
  nextWanderAt = performance.now() + 4000;
}, { passive: true });

function updateState(now, speed, idleFor) {
  if (now < happyUntil) return;
  if (now < playfulUntil) return setState("playful");
  if (now < lookUntil) return setState("look");
  if (speed > 7) return setState("run");
  if (speed > 0.5) return setState("walk");
  if (idleFor > 4500 && now >= nextLookAt) {
    lookUntil = now + 2600;
    nextLookAt = lookUntil + 4500 + Math.random() * 4000;
    return setState("look");
  }
  if (idleFor > 7000 && now >= nextPlayfulAt) {
    playfulUntil = now + 3200;
    nextPlayfulAt = playfulUntil + 14000 + Math.random() * 8000;
    return setState("playful");
  }
  setState("idle");
}

function applyCatFrame(now, dt, currentSpeed, dx, dy, dist) {
  updateState(now, currentSpeed, now - lastMoveAt);

  const nearPointer = !touchMode && dist < 190;
  if (Math.abs(velX) > 0.35) facingTarget = velX > 0 ? 1 : -1;
  else if (nearPointer && dist > 12) facingTarget = dx >= 0 ? 1 : -1;
  facingValue += (facingTarget - facingValue) * 0.16 * dt;
  if (Math.abs(facingValue) < 0.12) facingValue = 0.12 * facingTarget;

  step += currentSpeed * 0.1 * dt;
  const bob = reduceMotion ? 0 : Math.sin(step * 2) * Math.min(currentSpeed / 6, 1) * 3.2 + Math.sin(now / 900) * 0.6;
  const tilt = reduceMotion ? 0 : clamp(velX * 0.9, -11, 11) + (state === "playful" ? Math.sin(now / 700) * 2 : 0);

  const tailTarget = -velX * 2.4 + Math.sin(now / 380) * 6 - (currentSpeed > 7 ? 10 : 0);
  tailVel = (tailVel + (tailTarget - tailAngle) * 0.13 * dt) * Math.pow(0.78, dt);
  tailAngle = clamp(tailAngle + tailVel * dt, -38, 38);

  let lookTx = 0;
  let lookTy = 0;
  let headTiltTx = 0;
  let headShiftTx = 0;
  if (nearPointer) {
    lookTx = clamp(dx / 190 * 3.2, -3.2, 3.2);
    lookTy = clamp(dy / 190 * 2.4, -2.4, 2.4);
    headTiltTx = clamp(dy / 260 * 7, -7, 7);
  } else if (state === "look" || state === "playful") {
    lookTx = Math.sin(now / 650) * 3;
    headTiltTx = Math.sin(now / 750) * 10;
    headShiftTx = Math.sin(now / 650) * 1.8;
  }
  lookX += (lookTx - lookX) * 0.12 * dt;
  lookY += (lookTy - lookY) * 0.12 * dt;
  headTilt += (headTiltTx - headTilt) * 0.1 * dt;
  headShift += (headShiftTx - headShift) * 0.1 * dt;

  if (!reduceMotion && now > nextTwitchAt) {
    const side = Math.random() < 0.5 ? "twitch-left" : "twitch-right";
    catWrap.classList.add(side);
    setTimeout(() => catWrap.classList.remove(side), 420);
    nextTwitchAt = now + 2600 + Math.random() * 3400;
  }

  catWrap.style.transform = `translate3d(${(compX - 34).toFixed(1)}px, ${(compY - 34).toFixed(1)}px, 0)`;
  catWrap.style.setProperty("--facing", facingValue.toFixed(3));
  catWrap.style.setProperty("--bob", `${bob.toFixed(1)}px`);
  catWrap.style.setProperty("--tilt", `${tilt.toFixed(1)}deg`);
  catWrap.style.setProperty("--tail-angle", `${tailAngle.toFixed(1)}deg`);
  catWrap.style.setProperty("--head-tilt", `${headTilt.toFixed(1)}deg`);
  catWrap.style.setProperty("--head-shift", `${headShift.toFixed(1)}px`);
  catWrap.style.setProperty("--look-x", `${lookX.toFixed(1)}px`);
  catWrap.style.setProperty("--look-y", `${lookY.toFixed(1)}px`);
  catWrap.style.setProperty("--shadow-scale", (1 - Math.max(bob, 0) / 40).toFixed(2));
}

function applyImageFrame(now, dt, currentSpeed, preset, dx) {
  if (Math.abs(dx) > 8) imageFacingTarget = dx >= 0 ? 1 : -1;
  imageFacing += (imageFacingTarget - imageFacing) * 0.18;
  if (Math.abs(imageFacing) < 0.08) imageFacing = 0.08 * imageFacingTarget;

  const intensity = reduceMotion ? 0 : settings.floating / 50;
  const floatX = Math.cos(now / 900) * 5 * intensity * (0.35 + preset.float);
  const floatY = Math.sin(now / 650) * 8 * intensity * (0.35 + preset.float);
  const bounce = Math.sin(step * 2) * Math.min(currentSpeed / 6, 1) * 6 * preset.bounce * intensity;
  const tilt = reduceMotion ? 0 : clamp(velX * 0.9, -22, 22) * (settings.rotation / 50) * preset.rotate;
  const stretch = reduceMotion ? 0 : clamp(currentSpeed / 14, 0, 0.18) * preset.elastic * intensity;
  const walkStrength = reduceMotion ? 0 : clamp(currentSpeed / 4.5, 0, 1.4) * (0.4 + settings.floating / 100);
  const phase = Math.floor(step * 0.25);
  if (phase !== imageStepPhase) {
    imageTiltVel += (phase % 2 === 0 ? 1 : -1) * 4.5 * walkStrength;
    imageStepPhase = phase;
  }
  const inertia = reduceMotion ? 0 : clamp(-(velX - lastImageVelX) * 1.8, -8, 8);
  lastImageVelX = velX;
  imageTiltVel += (inertia - 0.18 * imageTilt - 0.08 * imageTiltVel) * dt;
  imageTilt = clamp(imageTilt + imageTiltVel * dt, -20, 20);
  if (reduceMotion || (currentSpeed < 0.4 && Math.abs(imageTilt) < 0.1 && Math.abs(imageTiltVel) < 0.1)) {
    imageTilt = 0;
    imageTiltVel = 0;
  }
  const wiggle = reduceMotion ? 0 : (0.3 + settings.floating / 100) * (0.5 + Math.min(currentSpeed / 6, 1));
  const wiggleX = Math.cos(now / 115) * 2 * wiggle;
  const wiggleY = -Math.abs(Math.sin(now / 170)) * 4 * wiggle;
  const wiggleTilt = reduceMotion ? 0 : imageTilt;
  const flipX = (settings.flipH ? -1 : 1) * imageFacing;
  const flipY = settings.flipV ? -1 : 1;
  const scale = settings.scale / 100;

  imageWrap.style.transform = `translate3d(${(compX - settings.size / 2 + floatX + wiggleX).toFixed(1)}px, ${(compY - settings.size / 2 + floatY + bounce + wiggleY).toFixed(1)}px, 0) rotate(${(settings.rotate + tilt + wiggleTilt).toFixed(1)}deg)`;
  customImage.style.transform = `scale(${(flipX * scale * (1 + stretch)).toFixed(3)}, ${(flipY * scale * (1 - stretch)).toFixed(3)})`;
}

function tick(now) {
  if (!running) return;
  rafId = requestAnimationFrame(tick);
  const dt = clamp((now - lastFrame) / 16.67, 0.4, 2.2);
  lastFrame = now;

  try {
    const useImage = Boolean(settings.enabled && !paused && customImageReady);
    if (paused) return;

    const preset = animationPresets[settings.animationType] || animationPresets.smooth;
    const speedFactor = settings.speed / 60;
    const smoothFactor = settings.smoothness / 60;
    const parallaxX = useImage ? ((pointerX - window.innerWidth / 2) / window.innerWidth) * 36 * preset.parallax : 0;
    const parallaxY = useImage ? ((pointerY - window.innerHeight / 2) / window.innerHeight) * 28 * preset.parallax : 0;

    if (touchMode) {
      if (Math.hypot(wanderX - compX, wanderY - compY) < 26 || now > nextWanderAt) {
        wanderX = 40 + Math.random() * Math.max(window.innerWidth - 80, 1);
        wanderY = 40 + Math.random() * Math.max(window.innerHeight - 80, 1);
        nextWanderAt = now + 4500 + Math.random() * 4000;
      }
    }
    const targetX = (touchMode ? wanderX : pointerX) + (useImage ? settings.posX + parallaxX : 0);
    const targetY = (touchMode ? wanderY : pointerY) + (useImage ? settings.posY + parallaxY : 0);
    const dx = targetX - compX;
    const dy = targetY - compY;
    const dist = Math.hypot(dx, dy);
    const stopDistance = useImage ? settings.offset : (touchMode ? 0 : 28);

    const baseMax = touchMode ? 4.2 : 6 + Math.min(pointerSpeed / 22, 1) * 7;
    const maxSpeed = useImage ? baseMax * preset.max * speedFactor : baseMax;
    const moveScale = useImage ? preset.max * (settings.movement / 60) : 1;
    const blend = reduceMotion ? 1 : clamp((0.08 + 0.22 * preset.accel) * smoothFactor * dt, 0.05, 0.6);

    if (dist > stopDistance) {
      const desired = Math.min((dist - stopDistance) * 0.12 * speedFactor * moveScale, maxSpeed);
      velX += ((dx / dist) * desired - velX) * blend;
      velY += ((dy / dist) * desired - velY) * blend;
    } else {
      velX *= Math.pow(0.72, dt);
      velY *= Math.pow(0.72, dt);
    }

    const speed = Math.hypot(velX, velY);
    if (speed > maxSpeed) {
      velX = (velX / speed) * maxSpeed;
      velY = (velY / speed) * maxSpeed;
    }
    compX += velX * dt;
    compY += velY * dt;

    const margin = useImage ? Math.max(24, settings.size / 2) : 34;
    if (compX < margin) { compX = margin; velX = Math.max(velX, 0); }
    if (compX > window.innerWidth - margin) { compX = window.innerWidth - margin; velX = Math.min(velX, 0); }
    if (compY < margin) { compY = margin; velY = Math.max(velY, 0); }
    if (compY > window.innerHeight - margin) { compY = window.innerHeight - margin; velY = Math.min(velY, 0); }

    pointerSpeed *= Math.pow(0.88, dt);
    step += Math.hypot(velX, velY) * 0.1 * dt;

    if (useImage) applyImageFrame(now, dt, Math.hypot(velX, velY), preset, dx);
    else applyCatFrame(now, dt, Math.hypot(velX, velY), dx, dy, dist);
  } catch {
    velX = 0;
    velY = 0;
  }
}

const imageWrap = document.getElementById("image-companion");
const customImage = document.getElementById("custom-image");
const removeBgInput = document.getElementById("set-remove-bg");
const panelToggle = document.getElementById("panel-toggle");
const controlPanel = document.getElementById("control-panel");
const panelClose = document.getElementById("panel-close");
const dropZone = document.getElementById("drop-zone");
const imageInput = document.getElementById("image-input");
const imagePreview = document.getElementById("image-preview");
const dropHint = document.getElementById("drop-hint");
const uploadError = document.getElementById("upload-error");
const uploadButton = document.getElementById("upload-button");
const removeImageButton = document.getElementById("remove-image");
const resetImageButton = document.getElementById("reset-image");
const saveSettingsButton = document.getElementById("save-settings");
const resetSettingsButton = document.getElementById("reset-settings");
const pauseCompanionButton = document.getElementById("pause-companion");
const saveStatus = document.getElementById("save-status");
const animTypeInput = document.getElementById("set-anim-type");
const enabledInput = document.getElementById("set-enabled");
const flipHInput = document.getElementById("set-flip-h");
const flipVInput = document.getElementById("set-flip-v");

const settingsKey = "companion-settings";
const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const maxBytes = 5 * 1024 * 1024;

const defaultSettings = {
  enabled: true,
  animationType: "smooth",
  speed: 60,
  smoothness: 60,
  movement: 60,
  offset: 28,
  rotation: 20,
  floating: 30,
  size: 72,
  scale: 100,
  rotate: 0,
  opacity: 100,
  borderRadius: 0,
  shadow: 30,
  glow: 0,
  outline: 0,
  posX: 0,
  posY: 0,
  flipH: false,
  flipV: false,
  removeBg: true
};

const animationPresets = {
  smooth: { accel: 0.75, damping: 0.86, max: 1, float: 0.35, bounce: 0.15, rotate: 1, elastic: 0, parallax: 0 },
  fast: { accel: 1.4, damping: 0.82, max: 1.8, float: 0.2, bounce: 0.1, rotate: 1, elastic: 0, parallax: 0 },
  floating: { accel: 0.45, damping: 0.92, max: 0.9, float: 1.5, bounce: 0.2, rotate: 0.6, elastic: 0, parallax: 0.3 },
  bouncy: { accel: 0.95, damping: 0.8, max: 1.25, float: 0.5, bounce: 1.4, rotate: 1.2, elastic: 0.3, parallax: 0 },
  elastic: { accel: 1.1, damping: 0.9, max: 1.45, float: 0.35, bounce: 0.4, rotate: 1.1, elastic: 1.4, parallax: 0 },
  parallax: { accel: 0.4, damping: 0.9, max: 0.8, float: 0.7, bounce: 0.1, rotate: 0.5, elastic: 0, parallax: 1.5 }
};

const sliderBindings = [
  ["speed", "set-speed", "out-speed"],
  ["smoothness", "set-smoothness", "out-smoothness"],
  ["movement", "set-movement", "out-movement"],
  ["offset", "set-offset", "out-offset"],
  ["rotation", "set-rotation", "out-rotation"],
  ["floating", "set-floating", "out-floating"],
  ["size", "set-size", "out-size"],
  ["scale", "set-scale", "out-scale"],
  ["rotate", "set-rotate", "out-rotate"],
  ["opacity", "set-opacity", "out-opacity"],
  ["borderRadius", "set-radius", "out-radius"],
  ["shadow", "set-shadow", "out-shadow"],
  ["glow", "set-glow", "out-glow"],
  ["outline", "set-outline", "out-outline"],
  ["posX", "set-pos-x", "out-pos-x"],
  ["posY", "set-pos-y", "out-pos-y"]
];

const settingRanges = {
  speed: [20, 100],
  smoothness: [10, 100],
  movement: [20, 100],
  offset: [0, 120],
  rotation: [0, 100],
  floating: [0, 100],
  size: [40, 180],
  scale: [50, 180],
  rotate: [-180, 180],
  opacity: [20, 100],
  borderRadius: [0, 50],
  shadow: [0, 100],
  glow: [0, 100],
  outline: [0, 12],
  posX: [-80, 80],
  posY: [-80, 80]
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
    const merged = { ...defaultSettings, ...saved };
    for (const [key, [min, max]] of Object.entries(settingRanges)) {
      const value = Number(merged[key]);
      merged[key] = Number.isFinite(value) ? clamp(value, min, max) : defaultSettings[key];
    }
    merged.enabled = Boolean(merged.enabled);
    merged.flipH = Boolean(merged.flipH);
    merged.flipV = Boolean(merged.flipV);
    merged.removeBg = Boolean(merged.removeBg);
    merged.animationType = animationPresets[merged.animationType] ? merged.animationType : defaultSettings.animationType;
    return merged;
  } catch {
    return { ...defaultSettings };
  }
}

let settings = loadSettings();
let paused = false;
let customImageReady = false;
let customObjectUrl = "";

function persistSettings(message) {
  try {
    localStorage.setItem(settingsKey, JSON.stringify(settings));
    if (message) showSaveStatus(message);
  } catch {
    if (message) showSaveStatus("ไม่สามารถบันทึกการตั้งค่าในเครื่องได้");
  }
}

function showSaveStatus(message) {
  saveStatus.textContent = message;
  saveStatus.hidden = false;
  clearTimeout(showSaveStatus.timer);
  showSaveStatus.timer = setTimeout(() => { saveStatus.hidden = true; }, 2200);
}

function showUploadError(message) {
  uploadError.textContent = message;
  uploadError.hidden = !message;
}

function applyCompanionMode() {
  const showImage = settings.enabled && customImageReady;
  catWrap.hidden = showImage;
  imageWrap.hidden = !showImage;
  catWrap.style.opacity = paused ? "0" : "1";
  imageWrap.style.opacity = paused ? "0" : "1";
  catWrap.style.pointerEvents = !paused && !showImage ? "" : "none";
  imageWrap.style.pointerEvents = "none";
  pauseCompanionButton.textContent = paused ? "เล่นต่อ" : "หยุดชั่วคราว";
}

function applyImageAppearance() {
  imageWrap.style.width = `${settings.size}px`;
  imageWrap.style.height = `${settings.size}px`;
  customImage.style.opacity = String(settings.opacity / 100);
  customImage.style.borderRadius = `${settings.borderRadius}%`;
  const shadow = `drop-shadow(0 ${Math.round(3 + settings.shadow * 0.18)}px ${Math.round(6 + settings.shadow * 0.34)}px rgba(132, 104, 192, ${(settings.shadow / 100 * 0.38).toFixed(2)}))`;
  const glow = settings.glow > 0 ? `drop-shadow(0 0 ${Math.round(settings.glow * 0.45)}px rgba(201, 184, 239, ${(settings.glow / 100 * 0.9).toFixed(2)}))` : "";
  customImage.style.filter = [shadow, glow].join(" ");
  const outline = settings.outline > 0 ? `0 0 0 ${settings.outline}px rgba(255, 255, 255, 0.92)` : "";
  customImage.style.boxShadow = [outline, settings.borderRadius > 0 ? `inset 0 0 0 1px rgba(255,255,255,0.5)` : ""].filter(Boolean).join(" ");
  applyCompanionMode();
}

function syncControls() {
  animTypeInput.value = settings.animationType;
  enabledInput.checked = settings.enabled;
  flipHInput.checked = settings.flipH;
  flipVInput.checked = settings.flipV;
  removeBgInput.checked = settings.removeBg;
  for (const [key, inputId, outId] of sliderBindings) {
    document.getElementById(inputId).value = settings[key];
    document.getElementById(outId).textContent = settings[key];
  }
  applyImageAppearance();
}

function openAssetDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("unsupported"));
    const req = indexedDB.open("companion-assets", 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("images")) req.result.createObjectStore("images");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveImageBlob(blob) {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("images", "readwrite");
    tx.objectStore("images").put(blob, "custom");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function loadImageBlob() {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("images", "readonly");
    const req = tx.objectStore("images").get("custom");
    req.onsuccess = () => { db.close(); resolve(req.result || null); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function deleteImageBlob() {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("images", "readwrite");
    tx.objectStore("images").delete("custom");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

function setCustomImage(blob) {
  if (customObjectUrl) URL.revokeObjectURL(customObjectUrl);
  customObjectUrl = URL.createObjectURL(blob);
  customImage.src = customObjectUrl;
  imagePreview.src = customObjectUrl;
  imagePreview.hidden = false;
  dropHint.hidden = true;
  customImageReady = true;
  removeImageButton.hidden = false;
  resetImageButton.hidden = false;
  uploadButton.textContent = "เปลี่ยนรูปภาพ";
  applyCompanionMode();
}

function clearCustomImage() {
  if (customObjectUrl) URL.revokeObjectURL(customObjectUrl);
  customObjectUrl = "";
  customImage.removeAttribute("src");
  imagePreview.removeAttribute("src");
  imagePreview.hidden = true;
  dropHint.hidden = false;
  customImageReady = false;
  removeImageButton.hidden = true;
  resetImageButton.hidden = true;
  uploadButton.textContent = "อัปโหลดรูปภาพ";
  applyCompanionMode();
}

async function loadBitmap(file) {
  if (typeof createImageBitmap === "function") return createImageBitmap(file);
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  URL.revokeObjectURL(url);
  return img;
}

async function removeBackground(file) {
  const bitmap = await loadBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (typeof bitmap.close === "function") bitmap.close();

  const w = canvas.width;
  const h = canvas.height;
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  const step = Math.max(1, Math.floor(Math.min(w, h) / 12));
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  function sample(x, y) {
    const p = (y * w + x) * 4;
    r += data[p];
    g += data[p + 1];
    b += data[p + 2];
    count++;
  }
  for (let x = 0; x < w; x += step) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += step) { sample(0, y); sample(w - 1, y); }
  r /= count;
  g /= count;
  b /= count;

  const tolerance = 68;
  const soft = 26;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  function push(idx) {
    if (visited[idx]) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    const diff = Math.hypot(data[p] - r, data[p + 1] - g, data[p + 2] - b);
    if (diff > tolerance + soft) continue;
    const alpha = diff <= tolerance ? 0 : Math.round(255 * (diff - tolerance) / soft);
    if (alpha < data[p + 3]) data[p + 3] = alpha;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(idx - 1);
    if (x < w - 1) push(idx + 1);
    if (y > 0) push(idx - w);
    if (y < h - 1) push(idx + w);
  }
  ctx.putImageData(image, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function handleFile(file) {
  if (!file) return;
  if (!allowedTypes.includes(file.type)) {
    showUploadError("รองรับเฉพาะไฟล์ PNG, JPG, WEBP และ GIF");
    return;
  }
  if (file.size > maxBytes) {
    showUploadError("ขนาดไฟล์ต้องไม่เกิน 5 MB");
    return;
  }
  showUploadError("");
  settings.enabled = true;
  paused = false;
  enabledInput.checked = true;
  let finalBlob = file;
  if (settings.removeBg) {
    try {
      const cleaned = await removeBackground(file);
      if (cleaned) finalBlob = cleaned;
    } catch {
      showSaveStatus("ลบพื้นหลังไม่ได้ ใช้รูปต้นฉบับแทน");
    }
  }
  setCustomImage(finalBlob);
  persistSettings();
  saveImageBlob(finalBlob).catch(() => showUploadError("บันทึกรูปภาพในเครื่องไม่ได้ แต่ยังใช้งานได้ในครั้งนี้"));
}

panelToggle.addEventListener("click", () => {
  const open = controlPanel.hidden;
  controlPanel.hidden = !open;
  panelToggle.setAttribute("aria-expanded", String(open));
  if (open) panelClose.focus();
});

function closePanel() {
  controlPanel.hidden = true;
  panelToggle.setAttribute("aria-expanded", "false");
  panelToggle.focus();
}

panelClose.addEventListener("click", closePanel);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !controlPanel.hidden) closePanel();
});

uploadButton.addEventListener("click", () => imageInput.click());
dropZone.addEventListener("click", () => imageInput.click());
dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    imageInput.click();
  }
});
imageInput.addEventListener("change", () => {
  handleFile(imageInput.files?.[0]);
  imageInput.value = "";
});

for (const type of ["dragenter", "dragover"]) {
  dropZone.addEventListener(type, (event) => {
    event.preventDefault();
    dropZone.classList.add("drag-over");
  });
}
for (const type of ["dragleave", "drop"]) {
  dropZone.addEventListener(type, (event) => {
    event.preventDefault();
    dropZone.classList.remove("drag-over");
  });
}
dropZone.addEventListener("drop", (event) => {
  handleFile(event.dataTransfer?.files?.[0]);
});

removeImageButton.addEventListener("click", () => {
  clearCustomImage();
  deleteImageBlob().catch(() => {});
});

resetImageButton.addEventListener("click", () => {
  clearCustomImage();
  settings = { ...defaultSettings };
  syncControls();
  persistSettings();
  deleteImageBlob().catch(() => {});
  showSaveStatus("กลับไปใช้แมวเริ่มต้นและรีเซ็ตค่าแล้ว");
});

for (const [key, inputId, outId] of sliderBindings) {
  const slider = document.getElementById(inputId);
  const output = document.getElementById(outId);
  slider.addEventListener("input", () => {
    settings[key] = Number(slider.value);
    output.textContent = slider.value;
    applyImageAppearance();
    persistSettings();
  });
}

animTypeInput.addEventListener("change", () => {
  settings.animationType = animTypeInput.value;
  persistSettings();
});
enabledInput.addEventListener("change", () => {
  settings.enabled = enabledInput.checked;
  applyCompanionMode();
  persistSettings();
});
flipHInput.addEventListener("change", () => {
  settings.flipH = flipHInput.checked;
  persistSettings();
});
flipVInput.addEventListener("change", () => {
  settings.flipV = flipVInput.checked;
  persistSettings();
});
removeBgInput.addEventListener("change", () => {
  settings.removeBg = removeBgInput.checked;
  persistSettings();
  showSaveStatus(settings.removeBg ? "ลบพื้นหลังอัตโนมัติ: เปิด" : "ลบพื้นหลังอัตโนมัติ: ปิด");
});

saveSettingsButton.addEventListener("click", () => persistSettings("บันทึกการตั้งค่าแล้ว"));
resetSettingsButton.addEventListener("click", () => {
  settings = { ...defaultSettings };
  paused = false;
  syncControls();
  persistSettings("รีเซ็ตการตั้งค่าแล้ว");
});
pauseCompanionButton.addEventListener("click", () => {
  paused = !paused;
  applyCompanionMode();
});

syncControls();
loadImageBlob().then((blob) => {
  if (blob) setCustomImage(blob);
}).catch(() => {});

function startCat() {
  if (running) return;
  lastFrame = performance.now();
  running = true;
  rafId = requestAnimationFrame(tick);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    running = false;
    cancelAnimationFrame(rafId);
  } else {
    startCat();
  }
});

startCat();
