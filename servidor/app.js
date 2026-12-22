import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { auth, claveValida, crearUsuario, ponerClave } from "./acceso.js";
import { direccion, pool, transaccion } from "./base.js";
import { enviarCorreo, hayCorreo } from "./correo.js";
import { columna, esCumple, esFecha, esHora, seleccion, TABLAS, valores } from "./esquema.js";

const ZONA = process.env.ZONA_HORARIA || "America/Argentina/Buenos_Aires";
const ROLES = { admin: "Administrador", staff: "Empleado", professional: "Profesional", customer: "Cliente" };
const ESCRIBE = { admin: Object.keys(TABLAS), staff: ["clientes", "citas", "productos", "ventas", "proveedores", "ordenes", "movimientos", "campanas"], professional: [], customer: [] };
const AUTH = new Set(["sign-in/email", "sign-out", "change-password"]);

const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });
const json = (x, status = 200) => Response.json(x, { status, headers: { "Cache-Control": "no-store" } });
const sha = (x) => createHash("sha256").update(String(x)).digest();
const minutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const esCorreo = (v) => typeof v === "string" && v.length <= 255 && /^\S+@\S+\.\S+$/.test(v);

function ahora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { hoy: `${p.year}-${p.month}-${p.day}`, minuto: Number(p.hour) * 60 + Number(p.minute) };
}
const registrar = (usuario, accion, tipo, detalle = "", c = pool) => c.query("INSERT INTO registros (usuario, accion, tipo, detalle) VALUES ($1,$2,$3,$4)", [usuario, accion, tipo, detalle]);

/** Tope de intentos por visitante, para frenar abusos en lo que es público. */
async function limitar(req, nombre, max, horas, quien) {
  const ip = quien ?? (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const { rows } = await pool.query(`INSERT INTO limites (clave) VALUES ($1) ON CONFLICT (clave) DO UPDATE SET
    n = CASE WHEN limites.inicio < now() - make_interval(hours => $2) THEN 1 ELSE limites.n + 1 END,
    inicio = CASE WHEN limites.inicio < now() - make_interval(hours => $2) THEN now() ELSE limites.inicio END RETURNING n`,
  [`${nombre}:${sha(`${direccion}|${ip}`).toString("hex")}`, horas]);
  if (rows[0].n > max) throw falla(429, "Demasiados intentos. Espera un rato y vuelve a probar.");
}

async function cuerpo(req) {
  // Solo aceptamos cambios enviados por el propio sitio.
  if (req.headers.get("origin") !== new URL(req.url).origin || !req.headers.get("content-type")?.startsWith("application/json")) throw falla(403, "Solicitud no permitida.");
  const t = await req.text();
  if (t.length > 1_000_000) throw falla(413, "Son demasiados datos en un solo paso.");
  try { const x = JSON.parse(t); if (x && typeof x === "object") return x; } catch { /* sigue */ }
  throw falla(400, "Los datos no se entienden.");
}
async function usuario(req, ...roles) {
  const s = await auth.api.getSession({ headers: req.headers });
  if (!s?.user?.activo) throw falla(401, "Tu sesión terminó. Vuelve a entrar.");
  if (roles.length && (s.user.debeCambiar || !roles.includes(s.user.rol))) throw falla(403, "No tienes permiso para hacer esto.");
  return s.user;
}

const todas = async (t) => (await pool.query(`SELECT ${seleccion(t)} FROM ${t}`)).rows.map((f) => conVacios(t, f));
const conVacios = (t, f) => { for (const [c, x] of Object.entries(TABLAS[t])) if (x.vacioNulo) f[c] ??= ""; return f; };

async function datos(u) {
  const vacio = { ...Object.fromEntries(Object.keys(TABLAS).map((t) => [t, []])), usuarios: [], registros: [] };
  if (u.debeCambiar) return vacio;
  if (u.rol === "professional") {
    if (!u.empleadoId) return vacio;
    const [e, c, s, k] = await Promise.all([
      pool.query(`SELECT ${seleccion("empleados")} FROM empleados WHERE id = $1`, [u.empleadoId]),
      pool.query(`SELECT ${seleccion("citas")} FROM citas WHERE empleado_id = $1`, [u.empleadoId]),
      todas("servicios"),
      pool.query("SELECT DISTINCT k.id, k.nombre FROM clientes k JOIN citas c ON c.cliente_id = k.id WHERE c.empleado_id = $1", [u.empleadoId]),
    ]);
    return { ...vacio, empleados: e.rows, citas: c.rows.map((x) => ({ ...x, notas: "" })), servicios: s, clientes: k.rows.map((x) => ({ ...x, email: "", telefono: "", notas: "", creado: "", cumpleanos: "" })), usuarios: [yo(u)] };
  }
  if (u.rol === "customer") {
    // La clienta solo recibe lo suyo, sin las notas internas del centro.
    if (!u.clienteId) return vacio;
    const [k, c, v, s, e] = await Promise.all([
      pool.query(`SELECT ${seleccion("clientes")} FROM clientes WHERE id = $1`, [u.clienteId]),
      pool.query(`SELECT ${seleccion("citas")} FROM citas WHERE cliente_id = $1`, [u.clienteId]),
      pool.query(`SELECT ${seleccion("ventas")} FROM ventas WHERE cliente_id = $1`, [u.clienteId]),
      pool.query(`SELECT ${seleccion("servicios")} FROM servicios WHERE id IN (SELECT servicio_id FROM citas WHERE cliente_id = $1)`, [u.clienteId]),
      pool.query("SELECT id, nombre, puesto, color, activo FROM empleados WHERE id IN (SELECT empleado_id FROM citas WHERE cliente_id = $1)", [u.clienteId]),
    ]);
    return { ...vacio, clientes: k.rows.map((x) => ({ ...conVacios("clientes", x), notas: "" })), citas: c.rows.map((x) => ({ ...x, notas: "" })), ventas: v.rows, servicios: s.rows, empleados: e.rows.map((x) => ({ ...x, comision: 0 })), usuarios: [yo(u)] };
  }
  if (u.rol !== "admin" && u.rol !== "staff") return vacio;
  const r = Object.fromEntries(await Promise.all(Object.keys(TABLAS).map(async (t) => [t, await todas(t)])));
  r.servicios.sort((a, b) => a.nombre.localeCompare(b.nombre)); r.empleados.sort((a, b) => a.nombre.localeCompare(b.nombre));
  r.clientes.sort((a, b) => b.creado.localeCompare(a.creado)); r.ordenes.sort((a, b) => b.id.localeCompare(a.id));
  r.ventas.sort((a, b) => b.fecha.localeCompare(a.fecha));
  r.productos.sort((a, b) => a.nombre.localeCompare(b.nombre)); r.proveedores.sort((a, b) => a.nombre.localeCompare(b.nombre));
  if (u.rol !== "admin") return { ...r, empleados: r.empleados.map((e) => ({ ...e, comision: 0, kpis: null })), usuarios: [yo(u)], registros: [] };
  const [us, reg] = await Promise.all([
    pool.query('SELECT id, email, rol, "empleadoId", "clienteId", activo, "createdAt" FROM "user" ORDER BY "createdAt"'),
    pool.query("SELECT id::text, fecha, usuario, accion, tipo, detalle FROM registros ORDER BY id DESC LIMIT 100"),
  ]);
  return { ...r, usuarios: us.rows.map(yo), registros: reg.rows };
}
const yo = (u) => ({ id: u.id, email: u.email, rol: u.rol, empleadoId: u.empleadoId ?? undefined, clienteId: u.clienteId ?? undefined, activo: u.activo, creado: new Date(u.createdAt).toISOString().slice(0, 10) });
const respuesta = async (u) => ({ sesion: { usuarioId: u.id, email: u.email, rol: u.rol, debeCambiar: !!u.debeCambiar }, datos: await datos(u) });

/** Reserva el horario dentro de la transacción: dos personas no pueden tomar el mismo. */
async function apartar(c, cita) {
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`${cita.empleadoId}|${cita.fecha}`]);
  const { rows } = await c.query("SELECT hora, duracion FROM citas WHERE empleado_id = $1 AND fecha = $2 AND estado <> 'cancelada' AND id <> $3", [cita.empleadoId, cita.fecha, cita.id]);
  const ini = minutos(cita.hora);
  if (rows.some((o) => ini < minutos(o.hora) + o.duracion && minutos(o.hora) < ini + cita.duracion)) throw falla(409, "Ese horario ya está ocupado. Elige otro.");
}
async function prepararCita(c, f, antes) {
  if (antes && antes.servicioId === f.servicioId) { f.duracion = antes.duracion; f.precio = antes.precio; }
  else {
    const s = (await c.query("SELECT duracion, precio FROM servicios WHERE id = $1", [f.servicioId])).rows[0];
    if (!s) throw falla(400, "Ese servicio ya no existe.");
    f.duracion = s.duracion; f.precio = s.precio;
  }
  const mueve = !antes || antes.estado === "cancelada" || ["empleadoId", "fecha", "hora", "servicioId"].some((k) => antes[k] !== f[k]);
  if (f.estado !== "cancelada" && mueve) await apartar(c, f);
}

/** Una venta descuenta el stock y anota el cobro; al anularla, las dos cosas se deshacen. */
async function vender(c, f) {
  const p = (await c.query("UPDATE productos SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING nombre, precio", [f.productoId, f.cantidad])).rows[0];
  if (!p) throw falla(409, "No hay suficiente stock de ese producto.");
  Object.assign(f, { producto: p.nombre, precio: p.precio });
}
const cobrarVenta = (c, f) => c.query(`INSERT INTO movimientos (id, fecha, concepto, tipo, monto, venta_id)
  SELECT $1, $2, left($3 || ' x' || $4 || ' - ' || nombre, 300), 'ingreso', $5, $6 FROM clientes WHERE id = $7`, [randomUUID(), f.fecha, f.producto, String(f.cantidad), f.precio * f.cantidad, f.id, f.clienteId]);
async function anularVenta(c, id) {
  await c.query("DELETE FROM movimientos WHERE venta_id = $1", [id]);
  const v = (await c.query("DELETE FROM ventas WHERE id = $1 RETURNING producto_id, cantidad", [id])).rows[0];
  if (v?.producto_id) await c.query("UPDATE productos SET stock = stock + $2 WHERE id = $1", [v.producto_id, v.cantidad]);
}

async function cambios(u, x) {
  let total = 0;
  await transaccion(async (c) => {
    const lista = (t, k) => {
      const l = x[t]?.[k] ?? [];
      if (!Array.isArray(l) || (total += l.length) > 500) throw falla(400, "Son demasiados cambios en un solo paso.");
      return l;
    };
    for (const t of Object.keys(x)) if (!ESCRIBE[u.rol].includes(t)) throw falla(403, "No tienes permiso para cambiar esto.");
    const tablas = Object.keys(TABLAS).filter((t) => t in x);
    for (const t of [...tablas].reverse()) for (const id of lista(t, "borrar")) if (t === "ventas") await anularVenta(c, String(id)); else await c.query(`DELETE FROM ${t} WHERE id = $1`, [String(id)]);
    for (const t of tablas) {
      const cols = Object.keys(TABLAS[t]).map(columna);
      for (const k of ["crear", "editar"]) for (const cruda of lista(t, k)) {
        if (!cruda || typeof cruda.id !== "string" || !/^[\w-]{1,64}$/.test(cruda.id)) throw falla(400, "Los datos no se entienden.");
        const f = { ...cruda };
        if (t === "citas") {
          f.duracion = 0; f.precio = 0; valores(t, f);
          const antes = k === "editar" ? (await c.query(`SELECT ${seleccion(t)} FROM citas WHERE id = $1 FOR UPDATE`, [f.id])).rows[0] : null;
          await prepararCita(c, f, antes);
        }
        if (t === "ventas") {
          if (k === "editar") throw falla(400, "Una venta no se edita: anúlala y regístrala de nuevo.");
          valores(t, { ...f, producto: "x", precio: 0 });
          await vender(c, f);
        }
        const v = [f.id, ...valores(t, f)];
        const r = k === "crear"
          ? await c.query(`INSERT INTO ${t} (id, ${cols.join(", ")}) VALUES (${v.map((_, i) => `$${i + 1}`).join(", ")})`, v)
          : await c.query(`UPDATE ${t} SET ${cols.map((n, i) => `${n} = $${i + 2}`).join(", ")} WHERE id = $1`, v);
        if (!r.rowCount) throw falla(409, "Alguien más borró este dato mientras lo editabas.");
        if (t === "ventas") await cobrarVenta(c, f);
      }
    }
    const borrados = tablas.filter((t) => x[t].borrar?.length).map((t) => `${x[t].borrar.length} en ${t}`);
    if (borrados.length) await registrar(u.email, "Eliminación", "datos", borrados.join(", "), c);
  });
}

async function usuarios(admin, x) {
  const otro = async () => {
    const o = (await pool.query('SELECT id, email, rol FROM "user" WHERE id = $1', [String(x.id)])).rows[0];
    if (!o) throw falla(404, "Ese usuario ya no existe.");
    if (o.id === admin.id) throw falla(400, "No puedes cambiar tu propia cuenta desde aquí.");
    return o;
  };
  const ficha = async () => {
    if (!(await pool.query("SELECT 1 FROM empleados WHERE id = $1", [String(x.empleadoId)])).rowCount) throw falla(400, "Elige una profesional de la lista.");
    const c = Number(x.comision);
    if (!(c >= 0 && c <= 100)) throw falla(400, "La comisión debe estar entre 0 y 100.");
    if ((await pool.query('SELECT 1 FROM "user" WHERE "empleadoId" = $1 AND id <> $2', [x.empleadoId, String(x.id ?? "")])).rowCount) throw falla(409, "Esa profesional ya está vinculada a otra cuenta.");
    await pool.query("UPDATE empleados SET comision = $2 WHERE id = $1", [x.empleadoId, c]);
    return x.empleadoId;
  };
  const cliente = async () => {
    if (!(await pool.query("SELECT 1 FROM clientes WHERE id = $1", [String(x.clienteId)])).rowCount) throw falla(400, "Elige una clienta de la lista.");
    if ((await pool.query('SELECT 1 FROM "user" WHERE "clienteId" = $1 AND id <> $2', [x.clienteId, String(x.id ?? "")])).rowCount) throw falla(409, "Esa clienta ya está vinculada a otra cuenta.");
    return x.clienteId;
  };
  if (["crear", "rol"].includes(x.accion) && !Object.hasOwn(ROLES, x.rol)) throw falla(400, "Elige un rol de la lista.");
  if (["crear", "clave"].includes(x.accion) && !claveValida(x.clave)) throw falla(400, "La contraseña necesita al menos 8 caracteres, una mayúscula y un número.");
  if (x.accion === "crear") {
    if (!esCorreo(x.email)) throw falla(400, "Escribe un correo válido.");
    if ((await pool.query('SELECT 1 FROM "user" WHERE email = $1', [x.email.toLowerCase()])).rowCount) throw falla(409, "Ya existe un usuario con ese correo.");
    await crearUsuario({ email: x.email, clave: x.clave, rol: x.rol, empleadoId: x.rol === "professional" ? await ficha() : null, clienteId: x.rol === "customer" ? await cliente() : null, debeCambiar: true });
    return registrar(admin.email, "Rol Asignado", "usuario", `${x.email.toLowerCase()}: ${ROLES[x.rol]}`);
  }
  const o = await otro();
  if (x.accion === "rol") {
    await pool.query(`UPDATE "user" SET rol = $2, "empleadoId" = CASE WHEN $2 = 'professional' THEN "empleadoId" END, "clienteId" = CASE WHEN $2 = 'customer' THEN "clienteId" END WHERE id = $1`, [o.id, x.rol]);
    return registrar(admin.email, "Rol Modificado", "usuario", `${o.email}: ${ROLES[o.rol]} → ${ROLES[x.rol]}`);
  }
  if (x.accion === "vincular" && o.rol === "customer") {
    await pool.query('UPDATE "user" SET "clienteId" = $2 WHERE id = $1', [o.id, await cliente()]);
    return registrar(admin.email, "Clienta Vinculada", "usuario", o.email);
  }
  if (x.accion === "vincular") {
    if (o.rol !== "professional") throw falla(400, "Solo se vinculan cuentas de profesional o de cliente.");
    await pool.query('UPDATE "user" SET "empleadoId" = $2 WHERE id = $1', [o.id, await ficha()]);
    return registrar(admin.email, "Profesional Vinculada", "usuario", o.email);
  }
  if (x.accion === "clave") {
    await ponerClave(o.id, x.clave);
    await pool.query('UPDATE "user" SET "debeCambiar" = true WHERE id = $1', [o.id]);
    return registrar(admin.email, "Contraseña Restablecida", "usuario", o.email);
  }
  if (x.accion === "activo" && typeof x.activo === "boolean") {
    await pool.query('UPDATE "user" SET activo = $2 WHERE id = $1', [o.id, x.activo]);
    if (!x.activo) await pool.query('DELETE FROM "session" WHERE "userId" = $1', [o.id]);
    return registrar(admin.email, x.activo ? "Cuenta Activada" : "Cuenta Desactivada", "usuario", o.email);
  }
  throw falla(400, "Los datos no se entienden.");
}

/** Crea la primera cuenta de administración. Deja de funcionar en cuanto existe una cuenta. */
async function activar(req, x) {
  await limitar(req, "activar", 10, 1);
  const huella = process.env.CODIGO_ACTIVACION_SHA256;
  if (!huella || !timingSafeEqual(sha(String(x.codigo ?? "").trim()), Buffer.from(huella, "hex"))) throw falla(403, "El código de activación no es correcto.");
  if (!esCorreo(x.email)) throw falla(400, "Escribe un correo válido.");
  if (!claveValida(x.clave)) throw falla(400, "La contraseña necesita al menos 8 caracteres, una mayúscula y un número.");
  await transaccion(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(7202)");
    if ((await c.query('SELECT 1 FROM "user" LIMIT 1')).rowCount) throw falla(409, "Komni ya está activado. Entra con tu correo y contraseña.");
    await crearUsuario({ email: x.email, clave: x.clave, rol: "admin", debeCambiar: false });
    await registrar(x.email.toLowerCase(), "Activación", "usuario", "Primera cuenta de administración", c);
  });
}

function contacto(x) {
  const n = String(x.nombre ?? "").trim(), t = String(x.telefono ?? "").trim(), m = String(x.email ?? "").trim();
  if (n.length < 2 || n.length > 100) throw falla(400, "El nombre es obligatorio.");
  if (t.length > 20 || t.replace(/\D/g, "").length < 7) throw falla(400, "Escribe un teléfono válido.");
  if (!esCorreo(m)) throw falla(400, "Escribe un email válido.");
  return { n, t, m };
}

/* ---------- Registro de clientas y contraseña olvidada ----------
   La contraseña se elige recién al abrir el enlace del correo. Así, quien registre el correo de otra
   persona no consigue nada: la cuenta y el historial solo se abren desde ese buzón. */
async function mandarEnlace(req, { email, motivo, nombre = "", telefono = "", ...correo }) {
  const secreto = randomBytes(32).toString("base64url");
  await pool.query("DELETE FROM enlaces WHERE vence < now()");
  await pool.query("INSERT INTO enlaces (huella, email, motivo, nombre, telefono, vence) VALUES ($1,$2,$3,$4,$5, now() + interval '1 hour')", [sha(secreto).toString("hex"), email, motivo, nombre, telefono]);
  await enviarCorreo({ para: email, enlace: `${new URL(req.url).origin}/#crear-clave=${secreto}`, ...correo });
}
const buscarCuenta = async (email) => (await pool.query('SELECT id, activo FROM "user" WHERE email = $1', [email])).rows[0];

async function registro(req, x) {
  if (!hayCorreo()) throw falla(503, "El registro todavía no está disponible.");
  const { n, t, m } = contacto(x), email = m.toLowerCase();
  await limitar(req, "registro", 5, 1);
  await limitar(req, "enlace", 3, 1, email);
  const cuenta = await buscarCuenta(email);
  // La respuesta es la misma haya o no cuenta, para no revelar quién es clienta.
  try {
    if (cuenta) await mandarEnlace(req, { email, motivo: "clave", asunto: "Ya tienes una cuenta en Komni", texto: "Alguien intentó crear una cuenta con este correo, pero ya tienes una. Si olvidaste tu contraseña, puedes elegir otra.", boton: "Elegir otra contraseña" });
    else await mandarEnlace(req, { email, motivo: "registro", nombre: n, telefono: t, asunto: "Confirma tu correo en Komni", texto: "Para terminar de crear tu cuenta, confirma tu correo y elige tu contraseña.", boton: "Confirmar y elegir contraseña" });
  } catch (e) {
    console.error("Correo de registro:", e.message);
    throw falla(502, "No pudimos enviar el correo a esa dirección. Pide al centro que te cree la cuenta.");
  }
}
async function olvido(req, x) {
  if (!hayCorreo()) throw falla(503, "La recuperación por correo todavía no está disponible.");
  if (!esCorreo(x.email)) throw falla(400, "Escribe un correo válido.");
  const email = x.email.toLowerCase();
  await limitar(req, "olvido", 5, 1);
  await limitar(req, "enlace", 3, 1, email);
  // Se envía aparte: ni la respuesta ni su demora dicen si la cuenta existe.
  waitUntil((async () => {
    if ((await buscarCuenta(email))?.activo) await mandarEnlace(req, { email, motivo: "clave", asunto: "Elige otra contraseña de Komni", texto: "Pediste cambiar tu contraseña de Komni.", boton: "Elegir otra contraseña" });
  })().catch((e) => console.error("Correo de contraseña:", e.message)));
}
async function crearClave(req, x) {
  await limitar(req, "crear-clave", 20, 1);
  if (!claveValida(x.clave)) throw falla(400, "La contraseña necesita al menos 8 caracteres, una mayúscula y un número.");
  return transaccion(async (c) => {
    const e = (await c.query("DELETE FROM enlaces WHERE huella = $1 AND vence > now() RETURNING email, motivo, nombre, telefono", [sha(x.enlace ?? "").toString("hex")])).rows[0];
    if (!e) throw falla(410, "Este enlace ya no sirve. Pide uno nuevo.");
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`cuenta|${e.email}`]);
    const cuenta = await buscarCuenta(e.email);
    if (e.motivo === "clave" || cuenta) {
      if (!cuenta?.activo) throw falla(403, "Esta cuenta no tiene acceso. Habla con el centro.");
      await ponerClave(cuenta.id, x.clave);
      await pool.query('UPDATE "user" SET "debeCambiar" = false, "emailVerified" = true WHERE id = $1', [cuenta.id]);
      await registrar(e.email, "Contraseña Restablecida", "usuario", "Por correo", c);
    } else {
      // Con el correo confirmado, se une a su ficha si ya existía; si no, se crea una.
      const ficha = (await c.query('SELECT id FROM clientes k WHERE lower(email) = $1 AND NOT EXISTS (SELECT 1 FROM "user" u WHERE u."clienteId" = k.id) ORDER BY creado LIMIT 1', [e.email])).rows[0];
      const id = ficha?.id ?? randomUUID();
      if (!ficha) await c.query("INSERT INTO clientes (id, nombre, email, telefono, notas, creado) VALUES ($1,$2,$3,$4,'',$5)", [id, e.nombre, e.email, e.telefono, ahora().hoy]);
      await crearUsuario({ email: e.email, clave: x.clave, rol: "customer", clienteId: id, debeCambiar: false, verificado: true });
      await registrar(e.email, "Registro de Clienta", "usuario", ficha ? "Unida a su ficha" : "Ficha nueva", c);
    }
    await c.query("DELETE FROM enlaces WHERE email = $1", [e.email]);
    return { email: e.email };
  });
}

async function reservar(req, x) {
  const { n, t, m } = contacto(x);
  const { hoy, minuto } = ahora();
  const limite = new Date(Date.now() + 366 * 864e5).toISOString().slice(0, 10);
  if (!esFecha(x.fecha) || !esHora(x.hora) || minutos(x.hora) % 30 || minutos(x.hora) < 540 || minutos(x.hora) > 1170 || x.fecha > limite || x.fecha < hoy || (x.fecha === hoy && minutos(x.hora) <= minuto)) throw falla(400, "Ese horario no está disponible. Elige otro.");
  await limitar(req, "reservar", 10, 1);
  // Si una clienta reserva con su sesión abierta, la cita va a su ficha.
  const s0 = (await auth.api.getSession({ headers: req.headers }))?.user;
  const propia = s0?.activo && s0.rol === "customer" && !s0.debeCambiar ? s0.clienteId : null;
  await transaccion(async (c) => {
    const s = (await c.query("SELECT duracion, precio FROM servicios WHERE id = $1 AND activo", [String(x.servicioId)])).rows[0];
    const e = (await c.query("SELECT id FROM empleados WHERE id = $1 AND activo", [String(x.empleadoId)])).rows[0];
    if (!s || !e) throw falla(400, "Ese servicio o profesional ya no está disponible.");
    const cita = { id: randomUUID(), empleadoId: e.id, servicioId: x.servicioId, fecha: x.fecha, hora: x.hora, duracion: s.duracion, precio: s.precio, estado: "programada", origen: "online", notas: "" };
    await apartar(c, cita);
    const ya = (propia && (await c.query("SELECT id, nombre, telefono FROM clientes WHERE id = $1", [propia])).rows[0]) || (await c.query("SELECT id, nombre, telefono FROM clientes WHERE lower(email) = lower($1) ORDER BY creado LIMIT 1", [m])).rows[0];
    cita.clienteId = ya?.id ?? randomUUID();
    if (!ya) await c.query("INSERT INTO clientes (id, nombre, email, telefono, creado) VALUES ($1,$2,$3,$4,$5)", [cita.clienteId, n, m, t, hoy]);
    else if (ya.nombre !== n || ya.telefono !== t) cita.notas = `Reservó en línea como ${n}, tel. ${t}`;
    const cols = Object.keys(TABLAS.citas);
    await c.query(`INSERT INTO citas (id, ${cols.map(columna).join(", ")}) VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(", ")})`, [cita.id, ...valores("citas", cita)]);
  });
}

async function identidad(req, ruta) {
  const accion = ruta.slice(5);
  if (!AUTH.has(accion) || req.method !== "POST") throw falla(404, "No encontrado.");
  const copia = req.clone(), previo = accion === "sign-in/email" ? null : await auth.api.getSession({ headers: req.headers });
  if (accion === "change-password") {
    const x = await copia.json().catch(() => ({}));
    if (!claveValida(x.newPassword)) throw falla(400, "La contraseña necesita al menos 8 caracteres, una mayúscula y un número.");
    if (x.newPassword === x.currentPassword) throw falla(400, "Elige una contraseña distinta a la actual.");
  }
  const r = await auth.handler(req);
  if (!r.ok) {
    if (r.status === 429) throw falla(429, "Demasiados intentos. Espera un minuto y vuelve a probar.");
    if (r.status >= 500) throw falla(500, "No se pudo completar. Intenta de nuevo.");
    throw falla(r.status, accion === "sign-in/email" ? "El correo o la contraseña no son correctos." : accion === "change-password" ? "La contraseña actual no es correcta." : "No se pudo completar.");
  }
  if (accion === "sign-in/email") await registrar((await r.clone().json()).user.email, "Inicio de Sesión", "acceso");
  else if (accion === "sign-out" && previo) await registrar(previo.user.email, "Cierre de Sesión", "acceso");
  else if (accion === "change-password") {
    await pool.query('UPDATE "user" SET "debeCambiar" = false WHERE id = $1', [previo.user.id]);
    await registrar(previo.user.email, "Cambio de Contraseña", "acceso");
  }
  return r;
}

export async function atender(req) {
  try {
    const url = new URL(req.url);
    const ruta = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
    if (!direccion) throw falla(503, "Komni todavía no tiene base de datos conectada.");
    if (ruta.startsWith("auth/")) return await identidad(req, ruta);
    const clave = `${req.method} ${ruta}`;
    if (clave === "GET publico") {
      const [s, e, u] = await Promise.all([
        pool.query("SELECT id, nombre, descripcion, duracion, precio FROM servicios WHERE activo ORDER BY nombre"),
        pool.query("SELECT id, nombre, puesto, color FROM empleados WHERE activo ORDER BY nombre"),
        pool.query('SELECT EXISTS (SELECT 1 FROM "user") AS si'),
      ]);
      return json({ servicios: s.rows, empleados: e.rows, activado: u.rows[0].si, registro: hayCorreo(), ...ahora() });
    }
    if (clave === "GET ocupados") {
      const f = url.searchParams.get("fecha");
      if (!esFecha(f)) throw falla(400, "Fecha no válida.");
      return json((await pool.query("SELECT hora, duracion FROM citas WHERE empleado_id = $1 AND fecha = $2 AND estado <> 'cancelada'", [url.searchParams.get("empleado") ?? "", f])).rows);
    }
    if (clave === "GET datos") return json(await respuesta(await usuario(req)));
    if (clave === "POST reservar") { await reservar(req, await cuerpo(req)); return json({ ok: true }); }
    if (clave === "POST registro") { await registro(req, await cuerpo(req)); return json({ ok: true }); }
    if (clave === "POST olvido") { await olvido(req, await cuerpo(req)); return json({ ok: true }); }
    if (clave === "POST crear-clave") return json(await crearClave(req, await cuerpo(req)));
    if (clave === "POST activar") { await activar(req, await cuerpo(req)); return json({ ok: true }); }
    if (clave === "POST cambios") { const u = await usuario(req, "admin", "staff"); await cambios(u, await cuerpo(req)); return json(await respuesta(u)); }
    if (clave === "POST cumpleanos") {
      const u = await usuario(req, "customer"), { cumpleanos } = await cuerpo(req);
      if (!esCumple(cumpleanos)) throw falla(400, "Escribe una fecha de nacimiento válida.");
      await pool.query("UPDATE clientes SET cumpleanos = $2 WHERE id = $1", [u.clienteId, cumpleanos]);
      return json(await respuesta(u));
    }
    if (clave === "POST usuarios") { const u = await usuario(req, "admin"); await usuarios(u, await cuerpo(req)); return json(await respuesta(u)); }
    throw falla(404, "No encontrado.");
  } catch (e) {
    if (e.estado) return json({ error: e.message }, e.estado);
    if (e.code === "23503") return json({ error: "No se puede eliminar porque tiene citas u órdenes. Puedes desactivarlo." }, 409);
    if (e.code === "23505") return json({ error: "Ese dato ya existe. Vuelve a intentarlo." }, 409);
    console.error("Error en la API:", e.code ?? "", e.message);
    return json({ error: "Algo falló en el servidor. Intenta de nuevo." }, 500);
  }
}
