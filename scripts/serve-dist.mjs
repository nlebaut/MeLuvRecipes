import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const site = new URL(process.argv[2]);
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const types = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css"],
  [".js", "text/javascript"],
  [".json", "application/json"],
  [".svg", "image/svg+xml"],
]);

// Serve only generated files under the project prefix. A missing asset must return 404.
const files = new Map();
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const path = relative(dist, file).split(sep).join("/");
  files.set(site.pathname + path, file);
}
if (!files.has(site.pathname + "index.html")) {
  throw new Error("Missing dist/index.html. Run node scripts/build-site.mjs first.");
}

createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  const file = files.get(path.endsWith("/") ? path + "index.html" : path);
  if (!file) return response.writeHead(404).end();

  try {
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": types.get(extname(file)) ?? "application/octet-stream" });
    response.end(body);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
}).listen(Number(site.port), "127.0.0.1");
