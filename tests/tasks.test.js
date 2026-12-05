import { describe, expect, test } from "bun:test";
import {
  MAX_TITLE_LENGTH,
  TASK_FILTERS,
  addTask,
  createTask,
  deleteTask,
  filterTasks,
  getStats,
  normalizeTasks,
  toggleTask,
  validateTitle,
} from "../src/tasks.js";

const baseTask = {
  id: "1",
  title: "مهمة أولى",
  completed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("validateTitle", () => {
  test("يرفض العنوان الفارغ أو المسافات فقط", () => {
    expect(validateTitle("").ok).toBe(false);
    expect(validateTitle("   ").ok).toBe(false);
    expect(validateTitle("\n\t").ok).toBe(false);
  });

  test("يقص المسافات ويدمج المسافات المتعددة", () => {
    expect(validateTitle("  مراجعة   التقرير  ")).toEqual({
      ok: true,
      title: "مراجعة التقرير",
    });
  });

  test("يرفض العنوان الأطول من الحد", () => {
    const result = validateTitle("ا".repeat(MAX_TITLE_LENGTH + 1));
    expect(result.ok).toBe(false);
    expect(result.error).toContain(String(MAX_TITLE_LENGTH));
  });
});

describe("createTask / addTask", () => {
  test("ينشئ مهمة غير مكتملة بقيم افتراضية", () => {
    const result = createTask("  مهمة جديدة  ", {
      id: "abc",
      createdAt: "2026-01-01T00:00:00.000Z",
    });

    expect(result.ok).toBe(true);
    expect(result.task).toEqual({
      id: "abc",
      title: "مهمة جديدة",
      completed: false,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
  });

  test("addTask يضيف دون تعديل المصفوفة الأصلية", () => {
    const original = [];
    const result = addTask(original, "مهمة", {
      id: "2",
      createdAt: "2026-01-01T00:00:00.000Z",
    });

    expect(result.ok).toBe(true);
    expect(result.tasks).toHaveLength(1);
    expect(original).toHaveLength(0);
    expect(result.task.id).toBe("2");
  });

  test("addTask يرفض الإدخال الفارغ ولا يغيّر القائمة", () => {
    const original = [baseTask];
    const result = addTask(original, "   ");

    expect(result.ok).toBe(false);
    expect(result.tasks).toBe(original);
    expect(original).toHaveLength(1);
  });
});

describe("toggleTask / deleteTask", () => {
  test("toggleTask يعكس حالة المهمة المطلوبة فقط", () => {
    const tasks = [baseTask, { ...baseTask, id: "2", completed: true }];
    const updated = toggleTask(tasks, "1");

    expect(updated[0].completed).toBe(true);
    expect(updated[1].completed).toBe(true);
    expect(tasks[0].completed).toBe(false);
  });

  test("toggleTask لا يغيّر شيئًا عند معرف غير موجود", () => {
    const tasks = [baseTask];
    const updated = toggleTask(tasks, "missing");

    expect(updated).toEqual(tasks);
    expect(updated).not.toBe(tasks);
  });

  test("deleteTask يحذف المهمة المطلوبة فقط", () => {
    const tasks = [baseTask, { ...baseTask, id: "2" }];
    const updated = deleteTask(tasks, "1");

    expect(updated).toHaveLength(1);
    expect(updated[0].id).toBe("2");
    expect(tasks).toHaveLength(2);
  });
});

describe("getStats", () => {
  test("يحسب الإجمالي والمكتمل والمتبقي", () => {
    const tasks = [
      { ...baseTask, id: "1", completed: true },
      { ...baseTask, id: "2", completed: false },
      { ...baseTask, id: "3", completed: true },
    ];

    expect(getStats(tasks)).toEqual({
      total: 3,
      completed: 2,
      remaining: 1,
    });
  });

  test("يعيد أصفارًا لقائمة فارغة", () => {
    expect(getStats([])).toEqual({ total: 0, completed: 0, remaining: 0 });
  });
});

describe("filterTasks", () => {
  const tasks = [
    { ...baseTask, id: "1", completed: true },
    { ...baseTask, id: "2", completed: false },
    { ...baseTask, id: "3", completed: true },
    { ...baseTask, id: "4", completed: false },
  ];

  test("الكل يعيد جميع المهام", () => {
    expect(filterTasks(tasks, TASK_FILTERS.ALL)).toEqual(tasks);
  });

  test("قيد التنفيذ يعيد المهام غير المكتملة فقط", () => {
    expect(filterTasks(tasks, TASK_FILTERS.OPEN).map((task) => task.id)).toEqual([
      "2",
      "4",
    ]);
  });

  test("مكتملة يعيد المهام المكتملة فقط", () => {
    expect(
      filterTasks(tasks, TASK_FILTERS.COMPLETED).map((task) => task.id)
    ).toEqual(["1", "3"]);
  });

  test("فلتر غير معروف يعود إلى عرض الكل", () => {
    expect(filterTasks(tasks, "unknown")).toEqual(tasks);
  });

  test("يعيد قائمة فارغة عند عدم وجود نتائج", () => {
    expect(filterTasks([], TASK_FILTERS.OPEN)).toEqual([]);
    expect(
      filterTasks([{ ...baseTask, completed: false }], TASK_FILTERS.COMPLETED)
    ).toEqual([]);
  });

  test("لا يعدل المصفوفة الأصلية", () => {
    const original = [...tasks];
    filterTasks(tasks, TASK_FILTERS.OPEN);
    expect(tasks).toEqual(original);
  });

  test("الإحصاءات تبقى مبنية على جميع المهام لا على نتيجة الفلتر", () => {
    const visible = filterTasks(tasks, TASK_FILTERS.OPEN);

    expect(visible).toHaveLength(2);
    expect(getStats(tasks)).toEqual({
      total: 4,
      completed: 2,
      remaining: 2,
    });
  });
});

describe("normalizeTasks", () => {
  test("يرفض القيم غير الصالحة ويحافظ على الصالح", () => {
    const result = normalizeTasks([
      baseTask,
      null,
      { id: "", title: "بلا معرف", completed: false },
      { id: "3", title: "   ", completed: false },
      { id: "4", title: "صالحة", completed: true },
      "نص",
    ]);

    expect(result).toHaveLength(2);
    expect(result.map((task) => task.id)).toEqual(["1", "4"]);
  });

  test("يعيد مصفوفة فارغة للقيم غير المصفوفية", () => {
    expect(normalizeTasks(null)).toEqual([]);
    expect(normalizeTasks({})).toEqual([]);
  });
});
