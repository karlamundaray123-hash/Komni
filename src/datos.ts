/**
 * Datos de Komni.
 *
 * Esta versión guarda todo en el navegador (localStorage) con datos de ejemplo.
 * Para usarla con datos reales, este es el archivo que se conecta a una base de datos.
 */
import { createContext, useContext } from "react";

export type Rol = "admin" | "staff" | "professional" | "customer";
export type EstadoCita = "programada" | "confirmada" | "finalizada" | "cancelada";
export type EstadoOrden = "pendiente" | "en-transito" | "entregado" | "cancelado";
export type Plataforma = "instagram" | "facebook" | "tiktok";

export interface Servicio { id: string; nombre: string; descripcion: string; duracion: number; precio: number }
export interface Kpis {
  asistencia: number; asistenciaObj: number; conciliacion: number; conciliacionObj: number;
  nuevos: number; nuevosObj: number; venta: number; ventaObj: number; bono: number; bonoMax: number;
}
export interface Empleado { id: string; nombre: string; puesto: string; color: string; comision: number; kpis?: Kpis }
export interface Cliente { id: string; nombre: string; email: string; telefono: string; notas: string; creado: string }
export interface Cita {
  id: string; clienteId: string; empleadoId: string; servicioId: string;
  fecha: string; hora: string; estado: EstadoCita; origen: "manual" | "online"; notas: string;
}
export interface Producto { id: string; nombre: string; categoria: string; stock: number; minimo: number; precio: number }
export interface Proveedor {
  id: string; nombre: string; contacto: string; email: string; telefono: string;
  categoria: string; ubicacion: string; estado: "activo" | "inactivo";
}
export interface Orden { id: string; fecha: string; proveedorId: string; productos: number; total: number; estado: EstadoOrden; entrega: string }
export interface Movimiento { id: string; fecha: string; concepto: string; tipo: "ingreso" | "egreso"; monto: number; citaId?: string }
export interface Campana {
  id: string; nombre: string; plataforma: Plataforma; estado: "activa" | "completada";
  alcance: number; engagement: number; presupuesto: number; gastado: number;
}
export interface Usuario { id: string; email: string; rol: Rol; empleadoId?: string; creado: string }
export interface Registro { id: string; fecha: string; usuario: string; accion: string; tipo: string; detalle: string }

export interface Datos {
  servicios: Servicio[]; empleados: Empleado[]; clientes: Cliente[]; citas: Cita[]; productos: Producto[];
  proveedores: Proveedor[]; ordenes: Orden[]; movimientos: Movimiento[]; campanas: Campana[];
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
export const pesos = (n: number) => `$${n.toLocaleString("es-MX", { maximumFractionDigits: 2 })}`;
export const nuevoId = () => Math.random().toString(36).slice(2, 10);
export const minutos = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };

/** Horarios de atención: de 9:00 a 19:30, cada media hora. */
export const HORARIOS = Array.from({ length: 22 }, (_, i) => `${dos(9 + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);

/** ¿La profesional está libre durante todo el servicio? */
export function estaLibre(d: Datos, empleadoId: string, fecha: string, hora: string, duracion: number, omitir?: string) {
  const ini = minutos(hora);
  return !d.citas.some((c) => {
    if (c.id === omitir || c.empleadoId !== empleadoId || c.fecha !== fecha || c.estado === "cancelada") return false;
    const otra = minutos(c.hora);
    const dur = d.servicios.find((s) => s.id === c.servicioId)?.duracion ?? 30;
    return ini < otra + dur && otra < ini + duracion;
  });
}

/** Una cita finalizada suma su precio como ingreso; si deja de estarlo, el ingreso se quita. */
export function cambiarEstado(d: Datos, id: string, estado: EstadoCita): Datos {
  const cita = d.citas.find((c) => c.id === id);
  if (!cita) return d;
  const movimientos = d.movimientos.filter((m) => m.citaId !== id);
  if (estado === "finalizada") {
    const s = d.servicios.find((x) => x.id === cita.servicioId);
    const c = d.clientes.find((x) => x.id === cita.clienteId);
    movimientos.push({ id: nuevoId(), citaId: id, fecha: cita.fecha, tipo: "ingreso", monto: s?.precio ?? 0, concepto: `${s?.nombre ?? "Servicio"} - ${c?.nombre ?? "Cliente"}` });
  }
  return { ...d, movimientos, citas: d.citas.map((c) => (c.id === id ? { ...c, estado } : c)) };
}

/* ---------- Datos de ejemplo ---------- */
export function ejemplos(): Datos {
  const h = hoy();
  // Servicios y equipo: tomados de la página pública de reservas.
  const servicios: Servicio[] = [
    { id: "s1", nombre: "Corte de cabello", descripcion: "Corte y peinado", duracion: 45, precio: 250 },
    { id: "s2", nombre: "Facial básico", descripcion: "Limpieza facial profunda", duracion: 60, precio: 450 },
    { id: "s3", nombre: "Manicura", descripcion: "Manicura completa con esmaltado", duracion: 60, precio: 200 },
    { id: "s4", nombre: "Masaje relajante", descripcion: "Masaje corporal de 60 minutos", duracion: 60, precio: 600 },
    { id: "s5", nombre: "Pedicura", descripcion: "Pedicura completa con esmaltado", duracion: 60, precio: 250 },
  ];
  // Los colores, las comisiones y los indicadores son inventados.
  const empleados: Empleado[] = [
    { id: "e1", nombre: "Ana Martínez", puesto: "Colorista", color: "#b4527a", comision: 30, kpis: { asistencia: 18, asistenciaObj: 22, conciliacion: 24, conciliacionObj: 30, nuevos: 6, nuevosObj: 10, venta: 3200, ventaObj: 5000, bono: 1400, bonoMax: 2000 } },
    { id: "e2", nombre: "Laura López", puesto: "Manicurista", color: "#7a5bb5", comision: 25, kpis: { asistencia: 20, asistenciaObj: 22, conciliacion: 27, conciliacionObj: 30, nuevos: 8, nuevosObj: 10, venta: 2100, ventaObj: 4000, bono: 1550, bonoMax: 2000 } },
    { id: "e3", nombre: "María García", puesto: "Estilista Senior", color: "#00748a", comision: 35, kpis: { asistencia: 21, asistenciaObj: 22, conciliacion: 29, conciliacionObj: 30, nuevos: 9, nuevosObj: 10, venta: 4600, ventaObj: 5000, bono: 1850, bonoMax: 2000 } },
  ];
  const clientes: Cliente[] = [
    ["María González", "maria@ejemplo.com", "555-0101", "Piel sensible, prefiere productos sin fragancia"],
    ["Laura Pérez", "laura@ejemplo.com", "555-0102", ""],
    ["Carmen Silva", "carmen@ejemplo.com", "555-0103", "Prefiere citas por la tarde"],
    ["Sofía Ramírez", "sofia@ejemplo.com", "555-0104", ""],
    ["Elena Torres", "elena@ejemplo.com", "555-0105", ""],
    ["Paula Jiménez", "", "555-0106", "Avisar por teléfono"],
  ].map(([nombre, email, telefono, notas], i) => ({ id: `c${i + 1}`, nombre, email, telefono, notas, creado: sumarDias(h, -i * 13 - 2) }));

  const base: Datos = {
    servicios, empleados, clientes, citas: [], movimientos: [
      { id: "m1", fecha: sumarDias(h, -1), concepto: "Compra de productos - Beauty Supply Co.", tipo: "egreso", monto: 850 },
      { id: "m2", fecha: sumarDias(h, -3), concepto: "Servicios - Luz y agua", tipo: "egreso", monto: 320 },
      { id: "m3", fecha: sumarDias(h, -4), concepto: "Venta de productos en mostrador", tipo: "ingreso", monto: 1280 },
    ],
    // Inventario, proveedores, órdenes y campañas: ejemplos que ya mostraba el sitio original.
    productos: [
      { id: "p1", nombre: "Crema Hidratante Premium", categoria: "Cuidado Facial", stock: 15, minimo: 10, precio: 45 },
      { id: "p2", nombre: "Aceite de Masaje Lavanda", categoria: "Masajes", stock: 5, minimo: 10, precio: 28 },
      { id: "p3", nombre: "Esmalte Gel UV", categoria: "Manicure", stock: 25, minimo: 15, precio: 12 },
      { id: "p4", nombre: "Toallas Desechables", categoria: "Suministros", stock: 3, minimo: 20, precio: 8 },
      { id: "p5", nombre: "Mascarilla Facial Oro", categoria: "Cuidado Facial", stock: 18, minimo: 10, precio: 65 },
    ],
    proveedores: [
      { id: "v1", nombre: "Beauty Supply Co.", contacto: "María Rodríguez", email: "contacto@beautysupply.example", telefono: "+52 55 1234-5678", categoria: "Productos Faciales", ubicacion: "Ciudad de México", estado: "activo" },
      { id: "v2", nombre: "Spa Products Internacional", contacto: "Carlos Méndez", email: "ventas@spaproducts.example", telefono: "+52 55 2345-6789", categoria: "Equipos y Mobiliario", ubicacion: "Monterrey", estado: "activo" },
      { id: "v3", nombre: "Cosmetics Wholesale", contacto: "Ana Torres", email: "info@cosmeticswh.example", telefono: "+52 33 3456-7890", categoria: "Cosméticos", ubicacion: "Guadalajara", estado: "activo" },
      { id: "v4", nombre: "Professional Spa Equipment", contacto: "Roberto Gómez", email: "roberto@proeq.example", telefono: "+52 81 4567-8901", categoria: "Equipos Especializados", ubicacion: "Monterrey", estado: "inactivo" },
    ],
    ordenes: [
      { id: "ORD-005", fecha: sumarDias(h, -1), proveedorId: "v1", productos: 5, total: 2450, estado: "pendiente", entrega: sumarDias(h, 6) },
      { id: "ORD-004", fecha: sumarDias(h, -3), proveedorId: "v2", productos: 3, total: 5800, estado: "en-transito", entrega: sumarDias(h, 2) },
      { id: "ORD-003", fecha: sumarDias(h, -7), proveedorId: "v3", productos: 8, total: 1200, estado: "entregado", entrega: sumarDias(h, -2) },
      { id: "ORD-002", fecha: sumarDias(h, -9), proveedorId: "v1", productos: 4, total: 980, estado: "entregado", entrega: sumarDias(h, -5) },
      { id: "ORD-001", fecha: sumarDias(h, -12), proveedorId: "v3", productos: 6, total: 3400, estado: "cancelado", entrega: "" },
    ],
    campanas: [
      { id: "k1", nombre: "Promoción Verano", plataforma: "instagram", estado: "activa", alcance: 15420, engagement: 8.5, presupuesto: 500, gastado: 320 },
      { id: "k2", nombre: "Nuevos Servicios Faciales", plataforma: "facebook", estado: "activa", alcance: 8900, engagement: 6.2, presupuesto: 300, gastado: 180 },
      { id: "k3", nombre: "Descuento Primer Servicio", plataforma: "tiktok", estado: "completada", alcance: 23100, engagement: 12.3, presupuesto: 400, gastado: 400 },
    ],
    usuarios: [
      { id: "u1", email: "administracion@ejemplo.com", rol: "admin", creado: sumarDias(h, -90) },
      { id: "u2", email: "recepcion@ejemplo.com", rol: "staff", creado: sumarDias(h, -60) },
      { id: "u3", email: "ana@ejemplo.com", rol: "professional", empleadoId: "e1", creado: sumarDias(h, -45) },
      { id: "u4", email: "laura.lopez@ejemplo.com", rol: "professional", creado: sumarDias(h, -20) },
    ],
    registros: [],
  };

  // Citas repartidas alrededor de hoy: [días desde hoy, hora, cliente, empleada, servicio, estado, origen]
  const plan: [number, string, number, number, number, EstadoCita, "manual" | "online"][] = [
    [-16, "10:00", 2, 2, 3, "finalizada", "manual"], [-13, "12:00", 4, 3, 1, "finalizada", "online"],
    [-10, "16:00", 1, 1, 2, "finalizada", "online"], [-8, "11:00", 5, 2, 5, "finalizada", "manual"],
    [-6, "17:00", 3, 3, 4, "finalizada", "online"], [-5, "13:00", 6, 1, 1, "cancelada", "manual"],
    [-3, "10:30", 2, 1, 2, "finalizada", "online"], [-2, "15:00", 4, 2, 3, "finalizada", "online"],
    [-1, "12:00", 1, 3, 4, "finalizada", "manual"], [0, "10:00", 1, 1, 2, "confirmada", "online"],
    [0, "11:30", 5, 2, 3, "confirmada", "manual"], [0, "14:00", 2, 3, 4, "programada", "online"],
    [0, "16:00", 3, 1, 1, "confirmada", "manual"], [1, "09:30", 4, 1, 2, "programada", "online"],
    [2, "12:00", 6, 2, 5, "confirmada", "manual"], [4, "17:00", 3, 3, 1, "programada", "online"],
    [7, "11:00", 5, 1, 2, "programada", "online"],
  ];
  base.citas = plan.map(([dia, hora, c, e, s, estado, origen], i) => ({
    id: `a${i + 1}`, clienteId: `c${c}`, empleadoId: `e${e}`, servicioId: `s${s}`, fecha: sumarDias(h, dia), hora, estado, origen, notas: "",
  }));
  return base.citas.filter((c) => c.estado === "finalizada").reduce((d, c) => cambiarEstado(d, c.id, "finalizada"), base);
}

/* ---------- Guardado en el navegador ---------- */
const CLAVE = "komni-datos-v1";
export function cargar(): Datos {
  try { const t = localStorage.getItem(CLAVE); if (t) return { ...ejemplos(), ...JSON.parse(t) }; } catch { /* sin almacenamiento */ }
  return ejemplos();
}
export function guardar(d: Datos) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin almacenamiento */ } }

/* ---------- Acceso desde las pantallas ---------- */
export interface Sesion { rol: "admin" | "staff" | "professional"; usuarioId: string }
export interface Contexto {
  d: Datos; sesion: Sesion | null;
  cambiar: (f: (d: Datos) => Datos) => void;
  avisar: (texto: string) => void;
  registrar: (accion: string, tipo: string, detalle: string) => void;
}
export const Ctx = createContext<Contexto>(null!);
export const useKomni = () => useContext(Ctx);
