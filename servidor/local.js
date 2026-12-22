/** Servidor para probar en tu computadora: npm run local */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { atender } from "./app.js";

const puerto = Number(process.env.PORT || 3000);
createServer(async (q, s) => {
  if (!q.url.startsWith("/api")) { s.setHeader("Content-Type", "text/html; charset=utf-8"); return s.end(await readFile("dist/index.html")); }
  const partes = []; for await (const p of q) partes.push(p);
  const r = await atender(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, body: partes.length ? Buffer.concat(partes) : undefined }));
  s.statusCode = r.status;
  r.headers.forEach((v, k) => k !== "set-cookie" && s.setHeader(k, v));
  const g = r.headers.getSetCookie(); if (g.length) s.setHeader("Set-Cookie", g);
  s.end(Buffer.from(await r.arrayBuffer()));
}).listen(puerto, () => console.log(`Komni en http://localhost:${puerto}`));
