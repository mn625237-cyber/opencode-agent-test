import { addTask, deleteTask, getStats, toggleTask } from "./tasks.js";
import { loadTasks, saveTasks } from "./storage.js";

const elements = {
  form: document.querySelector("#task-form"),
  input: document.querySelector("#task-input"),
  error: document.querySelector("#form-error"),
  list: document.querySelector("#task-list"),
  empty: document.querySelector("#empty-state"),
  total: document.querySelector("#stat-total"),
  completed: document.querySelector("#stat-completed"),
  remaining: document.querySelector("#stat-remaining"),
};

let tasks = loadTasks(window.localStorage);

function showError(message) {
  elements.error.textContent = message;
  elements.error.hidden = false;
  elements.input.setAttribute("aria-invalid", "true");
}

function clearError() {
  elements.error.textContent = "";
  elements.error.hidden = true;
  elements.input.removeAttribute("aria-invalid");
}

function persist() {
  if (!saveTasks(window.localStorage, tasks)) {
    showError("تعذر حفظ المهام على هذا الجهاز. قد تكون مساحة التخزين ممتلئة.");
  }
}

function renderStats() {
  const stats = getStats(tasks);
  elements.total.textContent = String(stats.total);
  elements.completed.textContent = String(stats.completed);
  elements.remaining.textContent = String(stats.remaining);
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = "task-item";
  item.classList.toggle("is-completed", task.completed);
  item.dataset.id = task.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-toggle";
  checkbox.checked = task.completed;
  checkbox.setAttribute(
    "aria-label",
    task.completed
      ? `إعادة فتح المهمة: ${task.title}`
      : `إكمال المهمة: ${task.title}`
  );
  checkbox.addEventListener("change", () => {
    tasks = toggleTask(tasks, task.id);
    persist();
    render();
  });

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "task-delete";
  remove.textContent = "حذف";
  remove.setAttribute("aria-label", `حذف المهمة: ${task.title}`);
  remove.addEventListener("click", () => {
    tasks = deleteTask(tasks, task.id);
    persist();
    render();
  });

  item.append(checkbox, title, remove);
  return item;
}

function render() {
  elements.list.replaceChildren(...tasks.map(createTaskElement));
  elements.empty.hidden = tasks.length > 0;
  elements.list.hidden = tasks.length === 0;
  renderStats();
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();

  const result = addTask(tasks, elements.input.value);
  if (!result.ok) {
    showError(result.error);
    elements.input.focus();
    return;
  }

  tasks = result.tasks;
  elements.input.value = "";
  clearError();
  persist();
  render();
  elements.input.focus();
});

elements.input.addEventListener("input", () => {
  if (!elements.error.hidden) clearError();
});

render();
