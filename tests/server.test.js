import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { startServer } from "../server.js";

let server;
let baseUrl;

beforeAll(() => {
  server = startServer(0);
  baseUrl = `http://127.0.0.1:${server.port}`;
});

afterAll(() => {
  server.stop(true);
});

describe("static server", () => {
  test("يخدم الصفحة الرئيسية", async () => {
    const response = await fetch(`${baseUrl}/`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const html = await response.text();
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("OpenCode Agent Test");
    expect(html).toContain('id="task-form"');
    expect(html).toContain('id="task-list"');
  });

  test("يتضمن أزرار تصفية المهام", async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    expect(html).toContain('aria-label="تصفية المهام"');
    expect(html).toContain('data-filter="all"');
    expect(html).toContain('data-filter="open"');
    expect(html).toContain('data-filter="completed"');
    expect(html).toContain('aria-pressed="true"');
  });

  test("يخدم CSS وJavaScript", async () => {
    const css = await fetch(`${baseUrl}/styles.css`);
    expect(css.status).toBe(200);
    expect(css.headers.get("content-type")).toContain("text/css");

    const js = await fetch(`${baseUrl}/src/app.js`);
    expect(js.status).toBe(200);
    expect(js.headers.get("content-type")).toContain("javascript");
  });

  test("يعيد 404 لمسار غير موجود", async () => {
    const response = await fetch(`${baseUrl}/missing-file.txt`);
    expect(response.status).toBe(404);
  });

  test("يمنع الوصول إلى الملفات المخفية", async () => {
    const response = await fetch(`${baseUrl}/.git/config`);
    expect(response.status).toBe(403);
  });

  test("يمنع الخروج من جذر الموقع", async () => {
    // استخدام %2f يمنع عميل fetch من تطبيع المسار قبل إرساله.
    const response = await fetch(`${baseUrl}/%2e%2e%2fpackage.json`);
    expect([403, 404]).toContain(response.status);
  });
});
