import { normalizeTasks } from "./tasks.js";

export const STORAGE_KEY = "opencode-agent-test.tasks.v1";

export function loadTasks(storage) {
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return normalizeTasks(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveTasks(storage, tasks) {
  if (!storage) return false;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}
