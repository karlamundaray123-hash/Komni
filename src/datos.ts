/** Tipos, fechas y conexión de las pantallas con el servidor. */
import { createContext, useContext } from "react";

export type Rol = "admin" | "staff" | "professional" | "customer";
export type EstadoCita = "programada" | "confirmada" | "finalizada" | "cancelada";
export type EstadoOrden = "pendiente" | "en-transito" | "entregado" | "cancelado";
export type Plataforma = "instagram" | "facebook" | "tiktok";

export interface Servicio { id: string; nombre: string; descripcion: string; duracion: number; precio: number; activo: boolean }
export interface Kpis {
  asistencia: number; asistenciaObj: number; conciliacion: number; conciliacionObj: number;
  nuevos: number; nuevosObj: number; venta: number; ventaObj: number; bono: number; bonoMax: number;
}
export interface Empleado { id: string; nombre: string; puesto: string; color: string; comision: number; kpis?: Kpis | null; activo: boolean; /** Siete días desde el domingo: ["09:00","18:00"], o null si descansa. Sin definir, atiende todos los días. */ horario: Horario | null; /** Minutos entre un turno y el siguiente. */ espera: number; foto: string }
export interface Propina { id: string; empleadoId: string; fecha: string; monto: number; nota: string; medio: Medio | ""; citaId?: string | null }
export interface Ausencia { id: string; empleadoId: string; fecha: string; desde: string; hasta: string; motivo: string }
export interface Cuenta { tipo: "corriente" | "ahorro"; banco: string; titular: string; cbu: string; alias: string }
export interface Google { gtm: string; ga: string }
/** `google` y `mercadopago` solo llegan a la administración. De la clave de Mercado Pago solo llegan las últimas letras. */
export interface Ajustes { cuentas: Cuenta[]; google?: Google; mercadopago?: { publica: string; termina: string } }
export interface Cliente { id: string; nombre: string; email: string; telefono: string; notas: string; creado: string; cumpleanos: string }
export interface Cita {
  id: string; clienteId: string; empleadoId: string; servicioId: string;
  fecha: string; hora: string; estado: EstadoCita; origen: "manual" | "online"; notas: string;
  /** Duración y precio del servicio cuando se hizo la cita: si el servicio cambia, las citas pasadas no. */
  duracion: number; precio: number;
}
export interface Producto { id: string; nombre: string; categoria: string; stock: number; minimo: number; precio: number }
export interface Proveedor {
  id: string; nombre: string; contacto: string; email: string; telefono: string;
  categoria: string; ubicacion: string; estado: "activo" | "inactivo";
}
export interface Orden { id: string; fecha: string; proveedorId: string; productos: number; total: number; estado: EstadoOrden; entrega: string }
export interface Movimiento { id: string; fecha: string; concepto: string; tipo: "ingreso" | "egreso"; monto: number; medio?: Medio | ""; citaId?: string | null; ventaId?: string | null }
export interface Venta { id: string; clienteId: string; productoId: string | null; producto: string; fecha: string; cantidad: number; precio: number }
export interface Campana {
  id: string; nombre: string; plataforma: Plataforma; estado: "activa" | "completada";
  alcance: number; engagement: number; presupuesto: number; gastado: number;
}
export interface Usuario { id: string; email: string; rol: Rol; empleadoId?: string; clienteId?: string; activo: boolean; creado: string }
export interface Registro { id: string; fecha: string; usuario: string; accion: string; tipo: string; detalle: string }

export interface Datos {
  servicios: Servicio[]; empleados: Empleado[]; clientes: Cliente[]; citas: Cita[]; productos: Producto[]; ventas: Venta[];
  proveedores: Proveedor[]; ordenes: Orden[]; movimientos: Movimiento[]; campanas: Campana[]; propinas: Propina[]; ausencias: Ausencia[]; ajustes: Ajustes;
  usuarios: Usuario[]; registros: Registro[];
}

/* ---------- Fechas y formatos (siempre en hora local) ---------- */
const dos = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const aFecha = (s: string) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
export const hoy = () => iso(new Date());
export const sumarDias = (s: string, n: number) => { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const sumarMeses = (mes: string, n: number) => { const [a, m] = mes.split("-").map(Number); return iso(new Date(a, m - 1 + n, 1)).slice(0, 7); };
export const mesActual = () => hoy().slice(0, 7);
export const fechaTexto = (s: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  aFecha(s).toLocaleDateString("es-MX", o);
export const mesTexto = (mes: string) => fechaTexto(`${mes}-01`, { month: "long", year: "numeric" });
export const pesos = (n: number) => `$${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
export const nuevoId = () => crypto.randomUUID();
export const minutos = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };

/** Horas que se pueden elegir: de 7:00 a 21:30, cada media hora. */
export const horaDe = (m: number) => `${dos(Math.floor(m / 60))}:${dos(m % 60)}`;
export const HORARIOS = Array.from({ length: 30 }, (_, i) => horaDe(420 + i * 30));
export type Horario = ([string, string] | null)[];
export type Medio = "efectivo" | "transferencia" | "mercadopago" | "tarjeta";
export const MEDIOS: [Medio, string][] = [["efectivo", "Efectivo"], ["transferencia", "Transferencia"], ["mercadopago", "Mercado Pago"], ["tarjeta", "Tarjeta"]];
export const medioTexto = (m?: string) => MEDIOS.find(([k]) => k === m)?.[1] ?? "";

type Agenda = Pick<Empleado, "nombre" | "horario" | "espera">;
/** Desde y hasta qué minuto atiende ese día, o null si descansa. */
export function jornada(e: Pick<Empleado, "horario">, fecha: string): [number, number] | null {
  if (!e.horario) return [540, 1200];
  const j = e.horario[aFecha(fecha).getDay()];
  return j && [minutos(j[0]), minutos(j[1])];
}
export function atiende(e: Pick<Empleado, "horario">, fecha: string, hora: string, duracion: number) {
  const j = jornada(e, fecha), ini = minutos(hora);
  return !!j && ini >= j[0] && (e.horario ? ini + duracion <= j[1] : ini < j[1]);
}
/** Por qué no se puede dar ese turno, o nada si se puede. El servidor revisa lo mismo. */
export function impedimento(d: Datos, empleadoId: string, fecha: string, hora: string, duracion: number, omitir?: string): string | undefined {
  const e: Agenda | undefined = d.empleados.find((x) => x.id === empleadoId), ini = minutos(hora), fin = ini + duracion;
  if (!e) return "Elige una profesional.";
  const j = jornada(e, fecha);
  if (!j) return `${e.nombre} descansa ese día. Elige otra fecha.`;
  if (e.horario && !atiende(e, fecha, hora, duracion)) return `${e.nombre} atiende de ${horaDe(j[0])} a ${horaDe(j[1])} ese día. Elige otro horario.`;
  if (d.ausencias.some((a) => a.empleadoId === empleadoId && a.fecha === fecha && ini < minutos(a.hasta) && minutos(a.desde) < fin)) return `${e.nombre} no está disponible a esa hora. Elige otro horario.`;
  if (d.citas.some((c) => c.id !== omitir && c.empleadoId === empleadoId && c.fecha === fecha && c.estado !== "cancelada" && ini < minutos(c.hora) + c.duracion + e.espera && minutos(c.hora) < fin + e.espera))
    return `${e.nombre} ya tiene una cita a esa hora${e.espera ? `, contando los ${e.espera} minutos de espera entre turnos` : ""}. Elige otro horario.`;
}

/** Una cita finalizada suma su precio como ingreso; si deja de estarlo, el ingreso se quita. */
export function cambiarEstado(d: Datos, id: string, estado: EstadoCita): Datos {
  const cita = d.citas.find((c) => c.id === id);
  if (!cita) return d;
  // Si ya estaba cobrado, se conserva el cobro tal como se hizo en la caja.
  const cobro = d.movimientos.find((m) => m.citaId === id);
  if (cobro && estado === "finalizada" && cita.estado === "finalizada") return { ...d, movimientos: d.movimientos.map((m) => (m === cobro && m.monto !== cita.precio ? { ...m, monto: cita.precio } : m)) };
  const movimientos = d.movimientos.filter((m) => m.citaId !== id);
  if (estado === "finalizada") {
    const s = d.servicios.find((x) => x.id === cita.servicioId);
    const c = d.clientes.find((x) => x.id === cita.clienteId);
    movimientos.push({ id: nuevoId(), citaId: id, fecha: cita.fecha, tipo: "ingreso", monto: cita.precio, concepto: `${s?.nombre ?? "Servicio"} - ${c?.nombre ?? "Cliente"}` });
  }
  return { ...d, movimientos, citas: d.citas.map((c) => (c.id === id ? { ...c, estado } : c)) };
}

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/* ---------- Conexión con el servidor ---------- */
export class Falla extends Error { constructor(mensaje: string, public estado: number) { super(mensaje); } }
export async function pedir<T = unknown>(ruta: string, cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/${ruta}`, cuerpo === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  } catch { throw new Falla("No hay conexión. Revisa tu internet e intenta de nuevo.", 0); }
  const x = await r.json().catch(() => null);
  if (!r.ok || x === null) throw new Falla(x?.error ?? "Algo falló en el servidor. Intenta de nuevo.", r.status);
  return x as T;
}
export const claveValida = (c: string) => c.length >= 8 && c.length <= 72 && /[A-Z]/.test(c) && /\d/.test(c);
export const REGLA_CLAVE = "Al menos 8 caracteres, una mayúscula y un número.";

const TABLAS = ["servicios", "empleados", "clientes", "citas", "productos", "ventas", "proveedores", "ordenes", "movimientos", "campanas"] as const;
/** Compara el antes y el después, y devuelve solo lo que hay que guardar. */
export function diferencias(antes: Datos, despues: Datos) {
  const r: Record<string, { crear: unknown[]; editar: unknown[]; borrar: string[] }> = {};
  for (const t of TABLAS) {
    if (antes[t] === despues[t]) continue;
    const a = new Map<string, unknown>(antes[t].map((x) => [x.id, x])), b = new Set<string>(despues[t].map((x) => x.id));
    const c = {
      crear: despues[t].filter((x) => !a.has(x.id)),
      editar: despues[t].filter((x) => a.has(x.id) && JSON.stringify(a.get(x.id)) !== JSON.stringify(x)),
      borrar: antes[t].filter((x) => !b.has(x.id)).map((x) => x.id),
    };
    if (c.crear.length + c.editar.length + c.borrar.length) r[t] = c;
  }
  return r;
}

/* ---------- Acceso desde las pantallas ---------- */
export interface Sesion { rol: Rol; usuarioId: string; email: string; debeCambiar: boolean }
export interface Respuesta { sesion: Sesion; datos: Datos }
export interface Contexto {
  d: Datos; sesion: Sesion;
  /** Guarda un cambio. Si algo falla devuelve el texto del problema; si no, muestra `exito`. */
  cambiar: (f: (d: Datos) => Datos, exito: string) => Promise<string | void>;
  /** Acciones sobre las cuentas de acceso. */
  cuenta: (x: Record<string, unknown>, exito: string) => Promise<string | void>;
  /** La clienta guarda su propio cumpleaños. */
  cumpleanos: (fecha: string) => Promise<string | void>;
  /** Horario, tiempo de espera y foto de una profesional. */
  perfil: (x: { empleadoId: string; horario?: Horario; espera?: number; foto?: string }, exito: string) => Promise<string | void>;
  ausencia: (x: { empleadoId: string; fecha?: string; desde?: string; hasta?: string; motivo?: string; borrar?: string }, exito: string) => Promise<string | void>;
  cobrar: (x: { citas: string[]; propinas: Record<string, number>; medio: Medio }, exito: string) => Promise<string | void>;
  ajustar: (x: Record<string, unknown>, exito: string) => Promise<string | void>;
  propina: (x: { empleadoId: string; fecha?: string; monto?: number; nota?: string; borrar?: string }, exito: string) => Promise<string | void>;
  avisar: (texto: string) => void;
}
export const Ctx = createContext<Contexto>(null!);
export const useKomni = () => useContext(Ctx);
