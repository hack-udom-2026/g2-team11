// JavaScript: สิ่งที่เกิดขึ้นตอนกด
const input = document.getElementById("homework-input");
const button = document.getElementById("add-button");
const list = document.getElementById("homework-list");

button.addEventListener("click", () => {
  const title = input.value.trim();
  if (!title) return;

  const item = document.createElement("li");
  const text = document.createElement("span");
  text.textContent = title;
  const removeButton = document.createElement("button");
  removeButton.textContent = "ลบ";
  item.append(text, removeButton);
  list.appendChild(item);
  input.value = "";
});

list.addEventListener("click", (event) => {
  const removeButton = event.target.closest("button");
  if (removeButton) {
    removeButton.closest("li").remove();
    return;
  }

  const text = event.target.closest("span");
  if (!text || text.isContentEditable) return;
  text.contentEditable = "true";
  text.focus();
});

list.addEventListener("focusout", (event) => {
  const text = event.target.closest("span");
  if (!text) return;
  text.contentEditable = "false";
  if (!text.textContent.trim()) text.closest("li").remove();
});
