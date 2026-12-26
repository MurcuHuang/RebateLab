import type { ServerResponse } from "node:http";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
// Only serve the build manifest assembled at startup. Never map a URL to a disk path.
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
export function assets(root?: string) {
  const files = new Map<string, { type: string; bytes: Buffer }>();
  if (root && existsSync(join(root, "index.html"))) {
    for (const path of [
      "index.html",
      "mark.svg",
      "third-party.txt",
      ...readdirSync(join(root, "assets")).map((name) => "assets/" + name),
    ]) {
      const type = types[extname(path)];
      if (type) files.set("/" + path, { type, bytes: readFileSync(join(root, path)) });
    }
  }
  return (url: string, res: ServerResponse) => {
    const item = files.get(url === "/" ? "/index.html" : url);
    if (!item) return false;
    res.writeHead(200, {
      "Content-Type": item.type,
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    });
    res.end(item.bytes);
    return true;
  };
}
