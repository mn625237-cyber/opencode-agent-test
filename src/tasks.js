export const MAX_TITLE_LENGTH = 200;

export const TASK_FILTERS = Object.freeze({
  ALL: "all",
  OPEN: "open",
  COMPLETED: "completed",
});

export function normalizeTitle(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

export function validateTitle(value) {
  const title = normalizeTitle(value);

  if (!title) {
    return { ok: false, error: "أدخل عنوانًا للمهمة قبل الإضافة." };
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `عنوان المهمة طويل جدًا. الحد الأقصى ${MAX_TITLE_LENGTH} حرفًا.`,
    };
  }

  return { ok: true, title };
}

export function createTask(title, { id, createdAt } = {}) {
  const validation = validateTitle(title);
  if (!validation.ok) return validation;

  return {
    ok: true,
    task: {
      id: id ?? createId(),
      title: validation.title,
      completed: false,
      createdAt: createdAt ?? new Date().toISOString(),
    },
  };
}

export function addTask(tasks, title, options = {}) {
  const result = createTask(title, options);
  if (!result.ok) {
    return { ok: false, error: result.error, tasks };
  }

  return { ok: true, task: result.task, tasks: [...tasks, result.task] };
}

export function toggleTask(tasks, id) {
  return tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
}

export function deleteTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks, filter = TASK_FILTERS.ALL) {
  switch (filter) {
    case TASK_FILTERS.OPEN:
      return tasks.filter((task) => !task.completed);
    case TASK_FILTERS.COMPLETED:
      return tasks.filter((task) => task.completed);
    case TASK_FILTERS.ALL:
    default:
      return tasks;
  }
}

export function getStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  return { total, completed, remaining: total - completed };
}

export function isValidTask(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    typeof value.title === "string" &&
    value.title.trim().length > 0 &&
    typeof value.completed === "boolean"
  );
}

export function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];

  return value.filter(isValidTask).map((task) => ({
    id: task.id,
    title: task.title.trim(),
    completed: task.completed,
    createdAt:
      typeof task.createdAt === "string" && task.createdAt
        ? task.createdAt
        : new Date(0).toISOString(),
  }));
}

function createId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
