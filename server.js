import { extname, resolve, sep } from "node:path";

const ROOT = resolve(import.meta.dir);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

export function startServer(port = 0) {
  return Bun.serve({
    port,
    async fetch(request) {
      const url = new URL(request.url);

      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        return new Response("طلب غير صالح", { status: 400 });
      }

      if (pathname === "/") pathname = "/index.html";

      const segments = pathname.split("/").filter(Boolean);
      if (segments.some((segment) => segment.startsWith("."))) {
        return new Response("ممنوع", { status: 403 });
      }

      const filePath = resolve(ROOT, "." + pathname);
      if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
        return new Response("ممنوع", { status: 403 });
      }

      const file = Bun.file(filePath);
      if (!(await file.exists())) {
        return new Response("غير موجود", { status: 404 });
      }

      return new Response(file, {
        headers: {
          "Content-Type":
            MIME_TYPES[extname(filePath).toLowerCase()] ??
            "application/octet-stream",
          "Cache-Control": "no-store",
        },
      });
    },
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  const server = startServer(port);
  console.log(`OpenCode Agent Test يعمل على http://localhost:${server.port}`);
}
