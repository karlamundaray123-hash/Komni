/** Tablas de Komni: de aquí salen la creación de la base y la validación de lo que se guarda. */
const texto = (max = 200, vacio = false) => ({ sql: `text NOT NULL${vacio ? " DEFAULT ''" : ""}`, ok: (v) => typeof v === "string" && v.length <= max && (vacio || v.trim() !== "") });
const numero = (min = 0, max = 1e9, entero = false) => ({ sql: `${entero ? "integer" : "numeric"} NOT NULL DEFAULT 0`, ok: (v) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max && (!entero || Number.isInteger(v)) });
const uno = (...l) => ({ sql: `text NOT NULL CHECK (%c IN (${l.map((x) => `'${x}'`).join(",")}))`, ok: (v) => l.includes(v) });
const siNo = { sql: "boolean NOT NULL DEFAULT true", ok: (v) => typeof v === "boolean" };
export const esFecha = (v) => {
  if (typeof v !== "string" || !/^20\d\d-\d\d-\d\d$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === v;
};
export const esHora = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const MEDIOS = ["efectivo", "transferencia", "mercadopago", "tarjeta"];
const medio = { sql: "text NOT NULL DEFAULT ''", defecto: "", ok: (v) => v === "" || MEDIOS.includes(v) };
export const esHorario = (v) => Array.isArray(v) && v.length === 7 && v.some(Boolean) && v.every((d) => d === null
  || (Array.isArray(d) && d.length === 2 && d.every((h) => esHora(h) && /[03]0$/.test(h)) && d[0] >= "07:00" && d[0] < d[1] && d[1] <= "22:00"));
const fecha = { sql: "date NOT NULL", ok: esFecha };
export const esCumple = (v) => typeof v === "string" && /^(19|20)\d\d-/.test(v) && esFecha(v.replace(/^19/, "20").replace(/-02-29$/, "-02-28")) && v <= new Date().toISOString().slice(0, 10) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
const correo = { sql: "text NOT NULL DEFAULT ''", ok: (v) => v === "" || (typeof v === "string" && v.length <= 255 && /^\S+@\S+\.\S+$/.test(v)) };
const ref = (t, borrar = "RESTRICT") => ({ sql: `text NOT NULL REFERENCES ${t}(id) ON DELETE ${borrar}`, ok: (v) => typeof v === "string" && v !== "" });
const CLAVES_KPI = ["asistencia", "asistenciaObj", "conciliacion", "conciliacionObj", "nuevos", "nuevosObj", "venta", "ventaObj", "bono", "bonoMax"];
const kpis = { sql: "jsonb", json: true, nulo: true, ok: (v) => typeof v === "object" && Object.keys(v).length === CLAVES_KPI.length && CLAVES_KPI.every((k) => Number.isFinite(v[k]) && v[k] >= 0) };

/** En orden: primero las tablas de las que dependen otras. */
export const TABLAS = {
  servicios: { nombre: texto(), descripcion: texto(500, true), duracion: numero(5, 720, true), precio: numero(), activo: siNo },
  empleados: { nombre: texto(), puesto: texto(), color: { sql: "text NOT NULL", ok: (v) => /^#[0-9a-f]{6}$/i.test(v) }, comision: numero(0, 100), kpis, activo: siNo,
    // Los cambia cada profesional en su perfil. `foto` es la huella de la imagen guardada en la tabla fotos.
    // horario: siete días desde el domingo, cada uno ["09:00","18:00"] o null si descansa. espera: minutos entre un turno y el siguiente.
    horario: { sql: "jsonb", json: true, nulo: true, ok: esHorario }, espera: numero(0, 120, true), foto: { sql: "text NOT NULL DEFAULT ''", ok: (v) => typeof v === "string" && /^([0-9a-f]{64})?$/.test(v) } },
  clientes: { nombre: texto(), email: correo, telefono: texto(40, true), notas: texto(500, true), creado: fecha, cumpleanos: { sql: "date", vacioNulo: true, nulo: true, ok: esCumple } },
  citas: {
    clienteId: ref("clientes", "CASCADE"), empleadoId: ref("empleados"), servicioId: ref("servicios"), fecha,
    hora: { sql: "text NOT NULL", ok: esHora }, estado: uno("programada", "confirmada", "finalizada", "cancelada"),
    origen: uno("manual", "online"), notas: texto(500, true), duracion: numero(0, 720, true), precio: numero(),
  },
  productos: { nombre: texto(), categoria: texto(), stock: numero(), minimo: numero(), precio: numero() },
  // El nombre y el precio quedan como estaban el día de la venta.
  ventas: { clienteId: ref("clientes", "CASCADE"), productoId: { sql: "text REFERENCES productos(id) ON DELETE SET NULL", nulo: true, ok: (v) => typeof v === "string" }, producto: texto(), fecha, cantidad: numero(1, 1e5, true), precio: numero() },
  proveedores: { nombre: texto(), contacto: texto(), email: correo, telefono: texto(40), categoria: texto(), ubicacion: texto(), estado: uno("activo", "inactivo") },
  ordenes: { fecha, proveedorId: ref("proveedores"), productos: numero(1, 1e6, true), total: numero(), estado: uno("pendiente", "en-transito", "entregado", "cancelado"), entrega: { sql: "date", vacioNulo: true, nulo: true, ok: esFecha } },
  movimientos: { fecha, concepto: texto(300), tipo: uno("ingreso", "egreso"), monto: numero(), medio, citaId: { sql: "text UNIQUE REFERENCES citas(id) ON DELETE SET NULL", nulo: true, ok: (v) => typeof v === "string" }, ventaId: { sql: "text UNIQUE REFERENCES ventas(id) ON DELETE SET NULL", nulo: true, ok: (v) => typeof v === "string" } },
  // Son de cada profesional: no entran en la contabilidad ni en las comisiones.
  propinas: { empleadoId: ref("empleados"), fecha, monto: numero(1, 1e8), nota: texto(200, true), medio, citaId: { sql: "text REFERENCES citas(id) ON DELETE SET NULL", nulo: true, ok: (v) => typeof v === "string" } },
  ausencias: { empleadoId: ref("empleados", "CASCADE"), fecha, desde: { sql: "text NOT NULL", ok: esHora }, hasta: { sql: "text NOT NULL", ok: esHora }, motivo: texto(200, true) },
  campanas: { nombre: texto(), plataforma: uno("instagram", "facebook", "tiktok"), estado: uno("activa", "completada"), alcance: numero(), engagement: numero(), presupuesto: numero(), gastado: numero() },
};
export const columna = (c) => c.replace(/[A-Z]/g, (x) => `_${x.toLowerCase()}`);
export const seleccion = (t, prefijo = "") => ["id", ...Object.keys(TABLAS[t])].map((c) => `${prefijo}${columna(c)} AS "${c}"`).join(", ");

/** Devuelve los valores en orden de columnas, o lanza un error si algo no es válido. */
export function valores(t, f) {
  return Object.entries(TABLAS[t]).map(([c, r]) => {
    let v = f[c];
    if (v === undefined && "defecto" in r) v = r.defecto;
    if (r.vacioNulo && v === "") v = null;
    if (r.nulo && v == null) return null;
    if (!r.ok(v)) throw Object.assign(new Error(`El dato "${c}" no es válido.`), { estado: 400 });
    return r.json ? JSON.stringify(v) : v;
  });
}
export const sqlTablas = () => Object.entries(TABLAS).map(([t, cols]) =>
  `CREATE TABLE IF NOT EXISTS ${t} (id text PRIMARY KEY, ${Object.entries(cols).map(([c, r]) => `${columna(c)} ${r.sql.replace("%c", columna(c))}`).join(", ")});`)
  // Columnas agregadas después de la primera versión, para las bases que ya existen.
  .concat(["clientes.cumpleanos", "movimientos.ventaId", "movimientos.medio", "empleados.horario", "empleados.espera", "empleados.foto"].map((x) => { const [t, c] = x.split("."); return `ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS ${columna(c)} ${TABLAS[t][c].sql};`; })).join("\n");
