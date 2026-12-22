/**
 * Datos inventados de una peluquería, para ver Komni en funcionamiento.
 *   npm run prueba cargar    npm run prueba quitar
 * Todo lo que se carga tiene un id que empieza con "demo-" y dice "(prueba)" en el nombre.
 */
import { pool, transaccion } from "./base.js";
import { columna, TABLAS, valores } from "./esquema.js";

const ZONA = process.env.ZONA_HORARIA || "America/Argentina/Buenos_Aires";
const [hoy, reloj] = new Date().toLocaleString("sv-SE", { timeZone: ZONA }).split(" ");
const aMin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// Azar con semilla: siempre salen los mismos datos.
let semilla = 20261222;
const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const elegir = (l) => l[Math.floor(azar() * l.length)];
const dias = (desde, hasta) => { const l = []; for (let d = new Date(`${desde}T00:00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) { const f = d.toISOString().slice(0, 10); if (f > hasta) return l; l.push(f); } };

const SERVICIOS = [
  ["corte-dama", "Corte de dama", "Lavado, corte y peinado", 60, 35000],
  ["corte-caballero", "Corte de caballero", "Corte a máquina o tijera", 30, 22000],
  ["barba", "Perfilado de barba", "Con toalla caliente", 30, 15000],
  ["brushing", "Brushing", "Lavado y secado con cepillo", 60, 24000],
  ["color", "Color completo", "Tintura de raíz a puntas", 120, 75000],
  ["balayage", "Balayage", "Incluye matizado y brushing", 180, 160000],
  ["alisado", "Alisado", "Tratamiento de alisado con planchado", 150, 130000],
  ["nutricion", "Nutrición capilar", "Baño de crema y ampolla", 60, 32000],
  ["semi", "Esmaltado semipermanente", "Manos, con limado y cutículas", 60, 26000],
  ["pies", "Belleza de pies", "Pies, con esmaltado", 60, 30000],
  ["recogido", "Peinado para evento", "Recogido o semirrecogido", 90, 65000],
];
const EQUIPO = [
  ["carla", "Carla Benítez", "Estilista", "#005b73", 40, ["corte-dama", "corte-dama", "brushing", "nutricion", "color"]],
  ["martin", "Martín Quiroga", "Barbero", "#8a5a00", 45, ["corte-caballero", "corte-caballero", "barba"]],
  ["sofia", "Sofía Ledesma", "Colorista", "#a03c78", 40, ["color", "balayage", "color", "nutricion"]],
  ["julieta", "Julieta Ferreyra", "Manicura", "#3d7a3a", 45, ["semi", "semi", "pies"]],
  ["diego", "Diego Maldonado", "Estilista y peinador", "#5a4fb0", 40, ["alisado", "recogido", "brushing", "corte-dama"]],
];
const NOMBRES = ["Lucía", "Valentina", "Camila", "Florencia", "Micaela", "Agustina", "Rocío", "Daniela", "Paula", "Mariana", "Gabriela", "Natalia", "Silvina", "Lorena", "Jimena", "Victoria", "Belén", "Milagros", "Antonella", "Brenda", "Carolina", "Noelia", "Celeste", "Marina", "Eugenia"];
const HOMBRES = ["Tomás", "Nicolás", "Federico", "Matías", "Joaquín", "Ezequiel", "Leandro", "Ramiro", "Gonzalo", "Hernán", "Pablo", "Iván", "Bruno", "Facundo", "Emiliano"];
const APELLIDOS = ["Acosta", "Bravo", "Cáceres", "Domínguez", "Escobar", "Farías", "Godoy", "Herrera", "Ibarra", "Juárez", "Luna", "Medina", "Navarro", "Ojeda", "Peralta", "Ríos", "Sosa", "Toledo", "Vega", "Zárate"];
const PRODUCTOS = [
  ["Shampoo hidratante 1 L", "Cuidado capilar", 18, 6, 21500], ["Acondicionador hidratante 1 L", "Cuidado capilar", 14, 6, 22500],
  ["Shampoo matizador 300 ml", "Cuidado capilar", 3, 5, 18900], ["Máscara reparadora 500 g", "Cuidado capilar", 9, 4, 27800],
  ["Ampolla de nutrición", "Cuidado capilar", 42, 20, 5200], ["Óleo capilar 60 ml", "Cuidado capilar", 11, 5, 19500],
  ["Tintura en crema 60 g", "Coloración", 64, 30, 8900], ["Oxidante 20 vol 1 L", "Coloración", 7, 4, 12400],
  ["Oxidante 30 vol 1 L", "Coloración", 2, 4, 12400], ["Polvo decolorante 500 g", "Coloración", 5, 3, 34500],
  ["Kit de alisado 1 L", "Tratamientos", 3, 2, 98000], ["Protector térmico 200 ml", "Peinado", 12, 5, 16800],
  ["Fijador en aerosol 400 ml", "Peinado", 10, 4, 14200], ["Cera para peinar 100 g", "Barbería", 15, 6, 11500],
  ["Aceite para barba 30 ml", "Barbería", 8, 5, 13900], ["Navajas descartables x10", "Barbería", 4, 8, 6500],
  ["Esmalte semipermanente 10 ml", "Manos y pies", 36, 15, 9800], ["Removedor de esmalte 500 ml", "Manos y pies", 6, 3, 8700],
  ["Guantes de nitrilo x100", "Descartables", 5, 3, 15600], ["Toallas descartables x50", "Descartables", 1, 4, 18200],
];
const GASTOS = [
  ["2026-12-01", "Alquiler del local, diciembre", 1200000], ["2026-12-02", "Compra de tinturas y oxidantes", 486000], ["2026-12-03", "Internet y teléfono", 48500],
  ["2026-12-04", "Sueldo de recepción, noviembre", 980000], ["2026-12-04", "Cargas sociales", 372000], ["2026-12-07", "Compra de shampoo y máscaras", 312000],
  ["2026-12-09", "Luz", 164000], ["2026-12-10", "Expensas", 185000], ["2026-12-10", "Agua", 39500], ["2026-12-11", "Artículos de limpieza", 57800],
  ["2026-12-14", "Reparación de secador de pelo", 68000], ["2026-12-15", "Publicidad en redes sociales", 120000], ["2026-12-16", "Honorarios de contabilidad", 150000],
  ["2026-12-17", "Compra de esmaltes y descartables", 143000], ["2026-12-18", "Aguinaldo de recepción", 490000], ["2026-12-19", "Decoración navideña", 45000],
  ["2026-12-21", "Café, agua y refrigerio para clientas", 36400],
];

function preparar() {
  const d = { servicios: [], empleados: [], clientes: [], citas: [], productos: [], movimientos: [] };
  const P = " (prueba)";
  d.servicios = SERVICIOS.map(([id, n, descripcion, duracion, precio]) => ({ id: `demo-${id}`, nombre: n + P, descripcion, duracion, precio, activo: true }));
  d.empleados = EQUIPO.map(([id, n, puesto, color, comision]) => ({ id: `demo-${id}`, nombre: n + P, puesto, color, comision, kpis: null, activo: true, horario: null, espera: 0, foto: "" }));
  d.productos = PRODUCTOS.map(([n, categoria, stock, minimo, precio], i) => ({ id: `demo-prod-${i + 1}`, nombre: n + P, categoria, stock, minimo, precio }));
  d.movimientos = GASTOS.filter(([f]) => f <= hoy).map(([fecha, concepto, monto], i) => ({ id: `demo-gasto-${i + 1}`, fecha, concepto: concepto + P, tipo: "egreso", monto }));

  const persona = (n, i, sexo) => {
    const nombre = `${n} ${APELLIDOS[(i * 7 + (sexo ? 3 : 0)) % APELLIDOS.length]}`;
    const mes = 1 + Math.floor(azar() * 12), dia = 1 + Math.floor(azar() * 28);
    // .invalid no existe ni puede existir, y ningún teléfono local argentino empieza con 0.
    return { id: `demo-cli-${sexo}${i + 1}`, nombre: nombre + P, email: `${nombre.normalize("NFD").replace(/[^a-zA-Z ]/g, "").toLowerCase().replace(" ", ".")}@prueba.invalid`, telefono: `11 0000-${sexo}${String(i + 1).padStart(3, "0")}`,
      notas: "Persona inventada, para probar", creado: dias("2026-03-01", "2026-12-20")[Math.floor(azar() ** 0.5 * 295)],
      cumpleanos: azar() < 0.6 ? `${1965 + Math.floor(azar() * 40)}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}` : "" };
  };
  const ellas = [...NOMBRES, ...NOMBRES.slice(0, 15)].map((n, i) => persona(n, i, 0)), ellos = HOMBRES.map((n, i) => persona(n, i, 1));
  d.clientes = [...ellas, ...ellos];

  for (const fecha of dias("2026-12-01", "2027-01-31")) {
    const cerrado = new Date(`${fecha}T00:00:00Z`).getUTCDay() === 0 || ["2026-12-08", "2026-12-25", "2027-01-01"].includes(fecha);
    if (cerrado) continue;
    const cierre = ["2026-12-24", "2026-12-31"].includes(fecha) ? 14 * 60 : 20 * 60;
    const lleno = fecha <= "2026-12-31" ? 0.5 : fecha <= "2027-01-15" ? 0.38 : 0.25; // la agenda lejana está más vacía
    const ocupadas = new Set();
    for (const [emp, , , , , hace] of EQUIPO) {
      for (let m = 9 * 60 + 30 * Math.floor(azar() * 3); m < cierre;) {
        const cual = `demo-${elegir(hace)}`, s = d.servicios.find((x) => x.id === cual);
        if (azar() > lleno || m + s.duracion > cierre) { m += 60; continue; }
        const libres = (emp === "martin" ? ellos : ellas).filter((k) => !ocupadas.has(k.id));
        if (!libres.length) break;
        const k = elegir(libres), a = azar(), fin = m + s.duracion;
        ocupadas.add(k.id);
        const paso = fecha < hoy || (fecha === hoy && fin <= aMin(reloj)), cerca = fecha <= dias(hoy, "2027-12-31")[4];
        const estado = a < 0.07 ? "cancelada" : paso ? "finalizada" : (fecha === hoy && m <= aMin(reloj)) || a < (cerca ? 0.75 : 0.3) ? "confirmada" : "programada";
        const c = { id: `demo-cita-${d.citas.length + 1}`, clienteId: k.id, empleadoId: `demo-${emp}`, servicioId: s.id, fecha, hora: aHora(m), estado, origen: azar() < 0.35 ? "online" : "manual", notas: "", duracion: s.duracion, precio: s.precio };
        d.citas.push(c);
        if (fecha < k.creado) k.creado = fecha;
        if (estado === "finalizada") d.movimientos.push({ id: `demo-cobro-${d.citas.length}`, fecha, concepto: `${s.nombre.replace(P, "")} - ${k.nombre}`, tipo: "ingreso", monto: s.precio, citaId: c.id });
        m = fin + (azar() < 0.3 ? 30 : 0);
      }
    }
  }
  return d;
}

const T = ["servicios", "empleados", "clientes", "citas", "productos", "ventas", "movimientos", "propinas", "ausencias"];
const contar = async (c, donde) => { const r = {}; for (const t of T) r[t] = Number((await c.query(`SELECT count(*) AS n FROM ${t} WHERE id ${donde} 'demo-%'`)).rows[0].n); return r; };
const anotar = (c, detalle) => c.query("INSERT INTO registros (usuario, accion, tipo, detalle) VALUES ('Komni', 'Datos de prueba', 'datos', $1)", [detalle]);

async function cargar(c) {
  if ((await c.query("SELECT 1 FROM empleados WHERE id LIKE 'demo-%' LIMIT 1")).rowCount) return console.log("Los datos de prueba ya están cargados: no se toca nada.");
  for (const [t, filas] of Object.entries(preparar())) {
    const cols = ["id", ...Object.keys(TABLAS[t]).map(columna)], v = filas.map((f) => [f.id, ...valores(t, f)]);
    for (let i = 0; i < v.length; i += 500) {
      const l = v.slice(i, i + 500);
      await c.query(`INSERT INTO ${t} (${cols.join(", ")}) VALUES ${l.map((f, a) => `(${f.map((_, b) => `$${a * cols.length + b + 1}`).join(",")})`).join(",")}`, l.flat());
    }
  }
  await anotar(c, "Cargados");
}

/** Quita lo de prueba y lo que se haya hecho con clientas de prueba. Lo real que use algo de prueba se conserva. */
async function quitar(c) {
  const DE = "(id LIKE 'demo-%' OR cliente_id LIKE 'demo-%')";
  await c.query(`DELETE FROM movimientos WHERE id LIKE 'demo-%' OR cita_id IN (SELECT id FROM citas WHERE ${DE}) OR venta_id IN (SELECT id FROM ventas WHERE ${DE})`);
  await c.query(`UPDATE productos p SET stock = stock + v.n FROM (SELECT producto_id, sum(cantidad) AS n FROM ventas WHERE ${DE} GROUP BY 1) v WHERE v.producto_id = p.id`);
  await c.query(`DELETE FROM ventas WHERE ${DE}`);
  await c.query(`DELETE FROM citas WHERE ${DE}`);
  await c.query("DELETE FROM productos WHERE id LIKE 'demo-%'");
  await c.query(`DELETE FROM clientes WHERE id LIKE 'demo-%' AND NOT EXISTS (SELECT 1 FROM "user" u WHERE u."clienteId" = clientes.id)`);
  for (const t of ["propinas", "ausencias"]) await c.query(`DELETE FROM ${t} WHERE empleado_id LIKE 'demo-%'`);
  await c.query(`DELETE FROM empleados WHERE id LIKE 'demo-%' AND NOT EXISTS (SELECT 1 FROM citas WHERE empleado_id = empleados.id) AND NOT EXISTS (SELECT 1 FROM "user" u WHERE u."empleadoId" = empleados.id)`);
  await c.query("DELETE FROM servicios WHERE id LIKE 'demo-%' AND NOT EXISTS (SELECT 1 FROM citas WHERE servicio_id = servicios.id)");
  for (const t of ["empleados", "servicios"]) await c.query(`UPDATE ${t} SET activo = false WHERE id LIKE 'demo-%'`);
  await anotar(c, "Quitados");
}

const accion = { cargar, quitar }[process.argv[2]];
if (!accion) { console.error("Uso: npm run prueba cargar | quitar"); process.exit(1); }
await transaccion(async (c) => {
  await c.query("SELECT pg_advisory_xact_lock(7203)");
  const antes = await contar(c, "NOT LIKE");
  await accion(c);
  const despues = await contar(c, "NOT LIKE");
  console.log("Propios antes:", JSON.stringify(antes));
  console.log("Propios después:", JSON.stringify(despues));
  console.log("De prueba:", JSON.stringify(await contar(c, "LIKE")));
  if (accion === cargar && JSON.stringify(antes) !== JSON.stringify(despues)) throw new Error("Cambiaron datos propios: se deshace todo.");
});
await pool.end();
