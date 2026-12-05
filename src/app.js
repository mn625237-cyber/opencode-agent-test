import {
  TASK_FILTERS,
  addTask,
  deleteTask,
  filterTasks,
  getStats,
  toggleTask,
} from "./tasks.js";
import { loadTasks, saveTasks } from "./storage.js";

const elements = {
  form: document.querySelector("#task-form"),
  input: document.querySelector("#task-input"),
  error: document.querySelector("#form-error"),
  list: document.querySelector("#task-list"),
  empty: document.querySelector("#empty-state"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyText: document.querySelector("#empty-text"),
  filterButtons: [...document.querySelectorAll("[data-filter]")],
  total: document.querySelector("#stat-total"),
  completed: document.querySelector("#stat-completed"),
  remaining: document.querySelector("#stat-remaining"),
};

let tasks = loadTasks(window.localStorage);
let activeFilter = TASK_FILTERS.ALL;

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

function renderFilters() {
  for (const button of elements.filterButtons) {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  }
}

function render() {
  const visibleTasks = filterTasks(tasks, activeFilter);

  elements.list.replaceChildren(...visibleTasks.map(createTaskElement));
  elements.list.hidden = visibleTasks.length === 0;
  elements.empty.hidden = visibleTasks.length > 0;

  if (tasks.length === 0) {
    elements.emptyTitle.textContent = "لا توجد مهام بعد";
    elements.emptyText.textContent = "ابدأ بإضافة أول مهمة لك من الحقل أعلاه.";
  } else if (visibleTasks.length === 0) {
    elements.emptyTitle.textContent = "لا توجد مهام مطابقة";
    elements.emptyText.textContent = "جرّب اختيار فلتر آخر أو أضف مهمة جديدة.";
  }

  renderStats();
  renderFilters();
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

  // المهمة الجديدة غير مكتملة، لذا ننتقل من "مكتملة" إلى "قيد التنفيذ"
  // حتى تظهر المهمة مباشرة بدل أن تبدو الإضافة بلا أثر.
  if (activeFilter === TASK_FILTERS.COMPLETED) {
    activeFilter = TASK_FILTERS.OPEN;
  }

  elements.input.value = "";
  clearError();
  persist();
  render();
  elements.input.focus();
});

elements.input.addEventListener("input", () => {
  if (!elements.error.hidden) clearError();
});

for (const button of elements.filterButtons) {
  button.addEventListener("click", () => {
    const nextFilter = button.dataset.filter;
    if (nextFilter === activeFilter) return;

    activeFilter = nextFilter;
    render();
  });
}

render();
