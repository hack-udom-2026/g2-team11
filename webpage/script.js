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

const cat = document.getElementById("cat");
let catX = window.innerWidth / 2;
let catY = window.innerHeight / 2;
let mouseX = catX;
let mouseY = catY;
let speedX = 0;
let speedY = 0;
let facing = "";
let step = 0;

window.addEventListener("mousemove", (event) => {
  mouseX = event.clientX;
  mouseY = event.clientY;
  if (!reduceMotion) {
    const px = ((event.clientX / window.innerWidth) - 0.5) * -22;
    const py = ((event.clientY / window.innerHeight) - 0.5) * -22;
    scene.style.setProperty("--px", `${px.toFixed(1)}px`);
    scene.style.setProperty("--py", `${py.toFixed(1)}px`);
  }
});

function moveCat() {
  const dx = mouseX - catX;
  const dy = mouseY - catY;

  speedX = (speedX + dx * 0.02) * 0.82;
  speedY = (speedY + dy * 0.02) * 0.82;

  const speed = Math.hypot(speedX, speedY);
  const maxSpeed = 9;
  if (speed > maxSpeed) {
    speedX = (speedX / speed) * maxSpeed;
    speedY = (speedY / speed) * maxSpeed;
  }

  catX += speedX;
  catY += speedY;

  if (speedX < -0.3) facing = "scaleX(-1)";
  else if (speedX > 0.3) facing = "";

  step += Math.min(speed, maxSpeed) * 0.12;
  const bob = Math.sin(step) * Math.min(speed / maxSpeed, 1) * 4;
  const tilt = Math.max(-10, Math.min(10, speedX * 1.2));

  cat.classList.toggle("walking", speed > 0.4);
  cat.style.transform = `translate(${catX - 28}px, ${catY - 28 + bob}px) rotate(${tilt}deg) ${facing}`;
  requestAnimationFrame(moveCat);
}

if (!reduceMotion) moveCat();
