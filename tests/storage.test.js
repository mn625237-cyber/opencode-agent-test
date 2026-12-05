import { describe, expect, test } from "bun:test";
import { STORAGE_KEY, loadTasks, saveTasks } from "../src/storage.js";

function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));

  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

const task = {
  id: "1",
  title: "مهمة",
  completed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("storage", () => {
  test("يحفظ ويقرأ المهام", () => {
    const storage = createMemoryStorage();

    expect(saveTasks(storage, [task])).toBe(true);
    expect(loadTasks(storage)).toEqual([task]);
  });

  test("يعيد قائمة فارغة عند غياب البيانات", () => {
    expect(loadTasks(createMemoryStorage())).toEqual([]);
  });

  test("يعيد قائمة فارغة عند JSON تالف", () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: "{not-json" });
    expect(loadTasks(storage)).toEqual([]);
  });

  test("يتجاهل العناصر غير الصالحة", () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify([task, { id: "" }]),
    });

    expect(loadTasks(storage)).toEqual([task]);
  });

  test("يعيد false إذا فشل التخزين", () => {
    const storage = {
      setItem() {
        throw new Error("quota");
      },
    };

    expect(saveTasks(storage, [task])).toBe(false);
  });
});
