import { atender } from "../servidor/app.js";

// vercel.json manda aquí todo /api/... y pasa la ruta original en "__ruta".
const entrada = (req) => {
  const url = new URL(req.url);
  const ruta = url.searchParams.get("__ruta");
  if (ruta === null) return atender(req);
  url.searchParams.delete("__ruta");
  url.pathname = `/api/${ruta}`;
  return atender(new Request(url, req));
};
export const GET = entrada;
export const POST = entrada;
