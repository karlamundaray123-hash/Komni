import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { direccion, pool } from "./base.js";

const sitio = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";

export const opciones = {
  database: pool,
  baseURL: sitio,
  basePath: "/api/auth",
  // La clave de las sesiones se deriva de la conexión secreta a la base: no hay que guardarla en ningún otro lado.
  secret: process.env.BETTER_AUTH_SECRET || createHash("sha256").update(`komni-sesiones|${direccion}`).digest("hex"),
  trustedOrigins: (req) => (req ? [new URL(req.url).origin] : []),
  telemetry: { enabled: false },
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8, maxPasswordLength: 72 },
  user: {
    additionalFields: {
      rol: { type: "string", required: true, defaultValue: "staff", input: false },
      empleadoId: { type: "string", required: false, input: false, unique: true },
      clienteId: { type: "string", required: false, input: false, unique: true },
      activo: { type: "boolean", required: true, defaultValue: true, input: false },
      debeCambiar: { type: "boolean", required: true, defaultValue: false, input: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  rateLimit: { enabled: true, storage: "database", window: 60, max: 100, customRules: { "/sign-in/email": { window: 60, max: 8 }, "/change-password": { window: 60, max: 8 } } },
  advanced: { ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
  databaseHooks: {
    session: { create: { before: async (s) => {
      const { rows } = await pool.query('SELECT activo FROM "user" WHERE id = $1', [s.userId]);
      if (!rows[0]?.activo) return false;
    } } },
  },
};
export const auth = betterAuth(opciones);

export const claveValida = (c) => typeof c === "string" && c.length >= 8 && c.length <= 72 && /[A-Z]/.test(c) && /\d/.test(c);

export async function crearUsuario({ email, clave, rol, empleadoId = null, clienteId = null, debeCambiar, verificado = false }) {
  const ctx = await auth.$context;
  const u = await ctx.internalAdapter.createUser({ email: email.toLowerCase(), name: email.split("@")[0], emailVerified: verificado, rol, empleadoId, clienteId, activo: true, debeCambiar });
  await ctx.internalAdapter.linkAccount({ userId: u.id, providerId: "credential", accountId: u.id, password: await ctx.password.hash(clave) });
  return u;
}
export async function ponerClave(usuarioId, clave) {
  const ctx = await auth.$context;
  await ctx.internalAdapter.updatePassword(usuarioId, await ctx.password.hash(clave));
  await pool.query('DELETE FROM "session" WHERE "userId" = $1', [usuarioId]);
}
