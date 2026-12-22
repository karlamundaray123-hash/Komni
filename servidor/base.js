import pg from "pg";
import { attachDatabasePool } from "@vercel/functions";

pg.types.setTypeParser(1700, Number); // numeric
pg.types.setTypeParser(1082, (v) => v); // date como AAAA-MM-DD

export const direccion = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const pool = new pg.Pool({ connectionString: direccion, max: 5, idleTimeoutMillis: 5000 });
pool.on("error", (e) => console.error("Conexión a la base:", e.message));
if (process.env.VERCEL) attachDatabasePool(pool);

export async function transaccion(f) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await f(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally { c.release(); }
}
