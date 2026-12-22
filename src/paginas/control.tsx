import { useState, type ChangeEvent, type FormEvent } from "react";
import { BarChart3, Cake, Calendar, CalendarClock, Camera, Clock, Coffee, Copy, HandCoins, Package, Plus, ShoppingBag, Trash2, TrendingUp, Users, Wallet } from "lucide-react";
import { atiende, claveValida, DIAS, fechaTexto, HORARIOS, hoy, medioTexto, mesActual, minutos, pesos, REGLA_CLAVE, useKomni, type Cita, type Empleado, type Horario, type Propina, type Rol, type Usuario, type Venta } from "../datos";
import { Barras, Bloque, Boton, Cifra, claseCampo, Confirmar, cx, Dialogo, Encabezado, Etiqueta, Formulario, Foto, mayus, Meses, Tarjeta, TONO_CITA, Vacio, type Tono } from "../ui";

/* ================= Reportes ================= */
type Tabla = { columnas: string[]; filas: (string | number)[][] };
const contar = (l: string[]) => Object.entries(l.reduce<Record<string, number>>((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {})).map(([nombre, valor]) => ({ nombre, valor }));

export function Reportes() {
  const { d, avisar } = useKomni();
  const [mes, setMes] = useState(mesActual());
  const [ver, setVer] = useState<{ titulo: string; tabla: Tabla } | null>(null);
  const citas = d.citas.filter((c) => c.fecha.startsWith(mes));
  const hechas = citas.filter((c) => c.estado === "finalizada"), vigentes = citas.filter((c) => c.estado !== "cancelada");
  const serv = (c: Cita) => d.servicios.find((s) => s.id === c.servicioId);
  const emp = (c: Cita) => d.empleados.find((e) => e.id === c.empleadoId)?.nombre ?? "Sin asignar";
  const ingresos = d.movimientos.filter((m) => m.tipo === "ingreso" && m.fecha.startsWith(mes));
  const total = (l: Cita[]) => l.reduce((s, c) => s + c.precio, 0);
  const reportes: { nombre: string; desc: string; cat: string; I: typeof Users; tabla: () => Tabla }[] = [
    { nombre: "Reporte de Ventas", desc: "Ingresos del período, uno por uno", cat: "Financiero", I: ShoppingBag, tabla: () => ({ columnas: ["Fecha", "Concepto", "Monto"], filas: ingresos.map((m) => [fechaTexto(m.fecha), m.concepto, pesos(m.monto)]) }) },
    { nombre: "Desempeño de Empleados", desc: "Citas y ventas por profesional", cat: "Recursos Humanos", I: Users, tabla: () => ({ columnas: ["Profesional", "Citas", "Finalizadas", "Ventas"], filas: d.empleados.map((e) => { const s = vigentes.filter((c) => c.empleadoId === e.id), f = s.filter((c) => c.estado === "finalizada"); return [e.nombre, s.length, f.length, pesos(total(f))]; }) }) },
    { nombre: "Inventario y Stock", desc: "Estado actual y productos bajo stock", cat: "Operaciones", I: Package, tabla: () => ({ columnas: ["Producto", "Stock", "Mínimo", "Estado"], filas: d.productos.map((p) => [p.nombre, p.stock, p.minimo, p.stock < p.minimo ? "Bajo stock" : "En orden"]) }) },
    { nombre: "Citas por Servicio", desc: "Demanda e ingresos de cada servicio", cat: "Operaciones", I: Calendar, tabla: () => ({ columnas: ["Servicio", "Citas", "Ingresos"], filas: d.servicios.map((s) => [s.nombre, vigentes.filter((c) => c.servicioId === s.id).length, pesos(total(hechas.filter((c) => c.servicioId === s.id)))]) }) },
    { nombre: "Análisis de Clientes", desc: "Citas y consumo de cada cliente", cat: "CRM", I: TrendingUp, tabla: () => ({ columnas: ["Cliente", "Citas", "Consumo"], filas: d.clientes.map((k) => { const s = vigentes.filter((c) => c.clienteId === k.id); return [k.nombre, s.length, pesos(total(s.filter((c) => c.estado === "finalizada")))]; }) }) },
  ];
  const copiar = async (t: Tabla) => {
    const texto = [t.columnas, ...t.filas].map((f) => f.join("\t")).join("\n");
    try { await navigator.clipboard.writeText(texto); avisar("Copiado. Pégalo en Excel o Google Sheets."); } catch { avisar("No se pudo copiar en este navegador."); }
  };
  return (
    <div className="space-y-6">
      <Encabezado titulo="Reportes y Análisis" desc="Información estratégica y análisis del negocio"><Meses mes={mes} onMes={setMes} /></Encabezado>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Cifra nombre="Ingresos Totales" valor={pesos(ingresos.reduce((s, m) => s + m.monto, 0))} icono={TrendingUp} nota="En el mes elegido" />
        <Cifra nombre="Nuevos Clientes" valor={d.clientes.filter((c) => c.creado.startsWith(mes)).length} icono={Users} nota="En el mes elegido" />
        <Cifra nombre="Servicios Realizados" valor={hechas.length} icono={Calendar} nota="Citas finalizadas" />
        <Cifra nombre="Cancelaciones" valor={citas.length ? `${Math.round(((citas.length - vigentes.length) / citas.length) * 100)}%` : "0%"} icono={BarChart3} nota={`${citas.length - vigentes.length} de ${citas.length} citas`} />
      </div>
      <Bloque titulo="Reportes Disponibles"><div className="grid gap-4 md:grid-cols-2">{reportes.map((r) => (
        <div key={r.nombre} className="flex items-start gap-4 rounded-lg border p-4">
          <span className="rounded-lg bg-primary/10 p-3 text-primary"><r.I className="h-6 w-6" /></span>
          <div className="min-w-0"><h4 className="font-semibold">{r.nombre}</h4><p className="text-sm text-muted-foreground">{r.desc}</p><p className="mt-1 text-xs font-medium">{r.cat}</p>
            <div className="mt-3 flex flex-wrap gap-2"><Boton tam="sm" onClick={() => setVer({ titulo: r.nombre, tabla: r.tabla() })}>Ver Reporte</Boton><Boton tam="sm" variante="outline" onClick={() => copiar(r.tabla())}><Copy className="h-3 w-3" />Copiar</Boton></div></div>
        </div>))}</div></Bloque>
      <div className="grid gap-6 lg:grid-cols-2">
        <Bloque titulo="Servicios Realizados por Empleado"><Barras unidad="servicios" filas={contar(hechas.map(emp))} /></Bloque>
        <Bloque titulo="Reservas por Servicio"><Barras unidad="reservas" filas={contar(citas.map((c) => serv(c)?.nombre ?? "Sin especificar"))} /></Bloque>
        <Bloque titulo="Reservas por Estado"><Barras unidad="reservas" filas={contar(citas.map((c) => mayus(c.estado)))} /></Bloque>
        <Bloque titulo="Reservas por Origen"><Barras unidad="reservas" filas={contar(citas.map((c) => (c.origen === "online" ? "En línea" : "Manual")))} /></Bloque>
      </div>
      {ver && <Dialogo titulo={ver.titulo} desc={mayus(fechaTexto(`${mes}-01`, { month: "long", year: "numeric" }))} ancho="max-w-2xl" onCerrar={() => setVer(null)}>
        <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-secondary text-left"><tr>{ver.tabla.columnas.map((c) => <th key={c} className="p-3 font-medium">{c}</th>)}</tr></thead><tbody className="divide-y">{ver.tabla.filas.map((f, i) => <tr key={i}>{f.map((x, j) => <td key={j} className="p-3">{x}</td>)}</tr>)}</tbody></table>{!ver.tabla.filas.length && <Vacio>No hay datos en este mes.</Vacio>}</div>
        <div className="mt-4 flex justify-end"><Boton onClick={() => copiar(ver.tabla)}><Copy className="h-4 w-4" />Copiar tabla</Boton></div>
      </Dialogo>}
    </div>
  );
}

/* ================= Usuarios ================= */
export const ROLES: Record<Rol, { t: string; tono: Tono; info: string }> = {
  admin: { t: "Administrador", tono: "rojo", info: "Ve y administra todo, incluidos los usuarios, las comisiones y los KPIs." },
  staff: { t: "Empleado", tono: "marca", info: "Ve Turnos, CRM y ERP. No ve comisiones, KPIs ni Configuraciones." },
  professional: { t: "Profesional", tono: "azul", info: "Solo ve Configuraciones, con su perfil, su agenda, sus comisiones y sus propinas." },
  customer: { t: "Cliente", tono: "gris", info: "Solo ve su propio historial de visitas, servicios y productos, y puede poner su cumpleaños." },
};
const OPC_ROL = Object.entries(ROLES).map(([k, v]) => [k, v.t] as [string, string]);

/** Contraseña temporal fácil de dictar: la persona la cambia al entrar. */
const temporal = () => {
  const l = "abcdefghjkmnpqrstuvwxyz23456789";
  return `Komni-${Array.from(crypto.getRandomValues(new Uint32Array(9)), (x) => l[x % l.length]).join("")}7`;
};
const CLAVE = { k: "clave", label: "Contraseña temporal" };

export function Usuarios() {
  const { d, cuenta, avisar, sesion } = useKomni();
  const [nuevo, setNuevo] = useState(false);
  const [vincular, setVincular] = useState<Usuario | null>(null);
  const [clave, setClave] = useState<Usuario | null>(null);
  const [cerrar, setCerrar] = useState<Usuario | null>(null);
  const [ver, setVer] = useState<Empleado | null>(null);
  const libres = (u?: Usuario) => d.empleados.filter((e) => !d.usuarios.some((x) => x.empleadoId === e.id && x.id !== u?.id)).map((e) => [e.id, `${e.nombre} · ${e.puesto}`] as [string, string]);
  const clientas = (u?: Usuario) => d.clientes.filter((c) => !d.usuarios.some((x) => x.clienteId === c.id && x.id !== u?.id)).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => [c.id, [c.nombre, c.telefono || c.email].filter(Boolean).join(" · ")] as [string, string]);
  const directo = (x: Record<string, unknown>, exito: string) => cuenta(x, exito).then((e) => e && avisar(e));
  return (
    <div className="space-y-6">
      <Encabezado titulo="Gestión de Usuarios" desc="Administra quién entra a Komni y qué puede ver"><Boton onClick={() => setNuevo(true)}><Plus className="h-4 w-4" />Nuevo usuario</Boton></Encabezado>
      <Bloque titulo="Usuarios y Roles" desc="Asigna roles a los usuarios para controlar sus permisos en el sistema"><div className="space-y-3">{d.usuarios.map((u) => {
        const e = d.empleados.find((x) => x.id === u.empleadoId), k = d.clientes.find((x) => x.id === u.clienteId), yo = u.id === sesion.usuarioId;
        return (
          <div key={u.id} className="space-y-3 rounded-lg border p-4">
            <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1.4fr)_11rem_minmax(0,1.2fr)]">
              <div className="min-w-0"><p className="break-all font-medium">{u.email}{yo && " (tú)"}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Etiqueta tono={ROLES[u.rol].tono}>{ROLES[u.rol].t}</Etiqueta>{!u.activo && <Etiqueta>Sin acceso</Etiqueta>}Desde {fechaTexto(u.creado)}</p></div>
              <select aria-label={`Rol de ${u.email}`} value={u.rol} disabled={yo} className={cx(claseCampo, "h-10 disabled:opacity-60")} onChange={(ev) => directo({ accion: "rol", id: u.id, rol: ev.target.value }, "Rol actualizado")}>{OPC_ROL.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
              {u.rol === "customer" ? <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className={k ? "" : "text-muted-foreground"}>{k ? k.nombre : "Sin vincular"}</span><Boton variante="outline" tam="sm" onClick={() => setVincular(u)}>{k ? "Cambiar" : "Vincular"}</Boton></div> : u.rol === "professional" ? <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className={e ? "" : "text-muted-foreground"}>{e ? `${e.nombre} · ${e.comision}%` : "Sin vincular"}</span><Boton variante="outline" tam="sm" onClick={() => setVincular(u)}>{e ? "Editar" : "Vincular"}</Boton></div> : <span className="hidden text-sm text-muted-foreground lg:block">Sin ficha de profesional</span>}
            </div>
            {!yo && <div className="flex flex-wrap gap-2 border-t pt-3">{e && <Boton variante="outline" tam="sm" onClick={() => setVer(e)}><CalendarClock className="h-4 w-4" />Perfil y agenda</Boton>}<Boton variante="ghost" tam="sm" onClick={() => setClave(u)}>Nueva contraseña</Boton>{u.activo ? <Boton variante="ghost" tam="sm" onClick={() => setCerrar(u)}>Quitar acceso</Boton> : <Boton variante="ghost" tam="sm" onClick={() => directo({ accion: "activo", id: u.id, activo: true }, "Acceso devuelto")}>Devolver acceso</Boton>}</div>}
          </div>);
      })}</div></Bloque>
      <Tarjeta className="border-accent/50 bg-accent/10 p-5 sm:p-6"><h3 className="mb-3 text-lg font-semibold">Información sobre Roles</h3><dl className="space-y-2 text-sm">{Object.values(ROLES).map((r) => <div key={r.t}><dt className="inline font-semibold">{r.t}: </dt><dd className="inline">{r.info}</dd></div>)}</dl></Tarjeta>
      {ver && <PanelEnVentana yo={ver} onCerrar={() => setVer(null)} />}
      {nuevo && <Formulario titulo="Nuevo usuario" desc="Dale tú la contraseña temporal. La cambiará al entrar por primera vez." boton="Crear usuario" inicial={{ rol: "staff", comision: "0", clave: temporal() }} onCerrar={() => setNuevo(false)}
        campos={[{ k: "email", label: "Correo electrónico", tipo: "email", ejemplo: "ejemplo@correo.com" }, CLAVE, { k: "rol", label: "Rol", tipo: "select", opciones: OPC_ROL }, { k: "empleadoId", label: "Profesional", tipo: "select", opciones: libres(), si: (v) => v.rol === "professional" }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5", si: (v) => v.rol === "professional" }, { k: "clienteId", label: "Ficha de la clienta", tipo: "select", opciones: clientas(), si: (v) => v.rol === "customer" }]}
        onGuardar={(v) => (claveValida(v.clave) ? cuenta({ accion: "crear", ...v, comision: Number(v.comision) }, "Usuario creado") : REGLA_CLAVE)} />}
      {clave && <Formulario titulo="Nueva contraseña" desc={`${clave.email} tendrá que entrar con esta contraseña temporal y elegir otra.`} boton="Cambiar contraseña" inicial={{ clave: temporal() }} onCerrar={() => setClave(null)} campos={[CLAVE]}
        onGuardar={(v) => (claveValida(v.clave) ? cuenta({ accion: "clave", id: clave.id, clave: v.clave }, "Contraseña cambiada") : REGLA_CLAVE)} />}
      {cerrar && <Confirmar titulo="¿Quitar el acceso?" texto={`${cerrar.email} no podrá entrar a Komni. Puedes devolverle el acceso cuando quieras.`} boton="Quitar acceso" onCerrar={() => setCerrar(null)} onSi={() => cuenta({ accion: "activo", id: cerrar.id, activo: false }, "Acceso quitado")} />}
      {vincular?.rol === "customer" && <Formulario titulo="Vincular clienta" desc={`Elige con cuidado: ${vincular.email} verá el historial de la ficha que elijas.`} onCerrar={() => setVincular(null)} inicial={{ clienteId: vincular.clienteId ?? "" }}
        campos={[{ k: "clienteId", label: "Ficha de la clienta", tipo: "select", opciones: clientas(vincular) }]} onGuardar={(v) => cuenta({ accion: "vincular", id: vincular.id, clienteId: v.clienteId }, "Clienta vinculada")} />}
      {vincular?.rol === "professional" && <Formulario titulo="Vincular profesional" desc={`Elige a qué profesional corresponde ${vincular.email} y su porcentaje de comisión.`} onCerrar={() => setVincular(null)}
        inicial={{ empleadoId: vincular.empleadoId ?? "", comision: String(d.empleados.find((e) => e.id === vincular.empleadoId)?.comision ?? 0) }}
        campos={[{ k: "empleadoId", label: "Profesional", tipo: "select", opciones: libres(vincular) }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5" }]}
        onGuardar={(v) => cuenta({ accion: "vincular", id: vincular.id, empleadoId: v.empleadoId, comision: Number(v.comision) }, "Profesional vinculada")} />}
    </div>
  );
}

/* ================= Mi historial (clienta) ================= */
export const Compradas = ({ ventas }: { ventas: Venta[] }) => ventas.length ? <ul className="divide-y rounded-lg border">{[...ventas].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((v) => (
  <li key={v.id} className="flex items-center justify-between gap-4 p-4 text-sm"><div><p className="font-medium">{v.producto}{v.cantidad > 1 && ` × ${v.cantidad}`}</p><p className="text-muted-foreground">{fechaTexto(v.fecha)}</p></div><b>{pesos(v.precio * v.cantidad)}</b></li>))}</ul> : <Vacio>No hay productos comprados.</Vacio>;

export function MiHistorial() {
  const { d, sesion, cumpleanos } = useKomni();
  const yo = d.clientes.find((c) => c.id === d.usuarios.find((u) => u.id === sesion.usuarioId)?.clienteId);
  const [fecha, setFecha] = useState(yo?.cumpleanos ?? ""), [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  if (!yo) return <div className="py-24 text-center"><h2 className="text-2xl font-bold">Tu cuenta aún no está vinculada</h2><p className="mx-auto mt-2 max-w-md text-muted-foreground">Pide al centro que vincule tu cuenta con tu ficha para ver tu historial.</p></div>;
  const h = hoy(), orden = (a: Cita, b: Cita) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
  const vigente = (c: Cita) => c.fecha >= h && (c.estado === "programada" || c.estado === "confirmada");
  const proximas = d.citas.filter(vigente).sort(orden), pasadas = d.citas.filter((c) => !vigente(c)).sort((a, b) => orden(b, a)), visitas = pasadas.filter((c) => c.estado === "finalizada");
  const guardar = async (e: FormEvent) => { e.preventDefault(); if (!fecha) return setError("Elige una fecha."); setOcupado(true); setError((await cumpleanos(fecha)) || ""); setOcupado(false); };
  const cita = (c: Cita) => (
    <li key={c.id} className="flex items-center justify-between gap-4 p-4 text-sm"><div className="min-w-0"><p className="font-medium">{d.servicios.find((s) => s.id === c.servicioId)?.nombre}</p><p className="text-muted-foreground">{mayus(fechaTexto(c.fecha, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}, {c.hora} · con {d.empleados.find((e) => e.id === c.empleadoId)?.nombre}</p></div>
      <div className="flex shrink-0 flex-col items-end gap-1"><b>{pesos(c.precio)}</b><Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta></div></li>);
  return (
    <div className="space-y-6">
      <Encabezado titulo={`Hola, ${yo.nombre.split(" ")[0]}`} desc="Tus visitas, servicios y productos" />
      <div className="grid gap-4 sm:grid-cols-3"><Cifra nombre="Visitas" valor={visitas.length} /><Cifra nombre="Última visita" valor={visitas[0] ? fechaTexto(visitas[0].fecha, { day: "numeric", month: "short" }) : "Ninguna"} nota={visitas[0]?.fecha.slice(0, 4)} /><Cifra nombre="Productos comprados" valor={d.ventas.reduce((s, v) => s + v.cantidad, 0)} /></div>
      <Bloque titulo={<span className="flex items-center gap-2"><Cake className="h-5 w-5 text-primary" />Mi cumpleaños</span>}>
        <form onSubmit={guardar} noValidate className="flex flex-wrap items-end gap-3"><div className="space-y-1.5"><label htmlFor="cumple" className="text-sm font-medium">Fecha de nacimiento</label><input id="cumple" type="date" autoComplete="bday" min="1900-01-01" max={h} value={fecha} onChange={(e) => { setFecha(e.target.value); setError(""); }} className={cx(claseCampo, "h-10")} /></div><Boton type="submit" disabled={ocupado || fecha === yo.cumpleanos}>Guardar</Boton></form>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p>}</Bloque>
      {!!proximas.length && <Bloque titulo="Próximos turnos"><ul className="divide-y rounded-lg border">{proximas.map(cita)}</ul></Bloque>}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Bloque titulo="Mis visitas y servicios">{pasadas.length ? <ul className="divide-y rounded-lg border">{pasadas.map(cita)}</ul> : <Vacio>Aún no tienes visitas.</Vacio>}</Bloque>
        <Bloque titulo="Mis productos"><Compradas ventas={d.ventas} /></Bloque>
      </div>
    </div>
  );
}

/* ================= Comisiones ================= */
export function Comisiones() {
  const { d, cambiar } = useKomni();
  const [mes, setMes] = useState(mesActual());
  const [ver, setVer] = useState<Empleado | null>(null);
  const [pagar, setPagar] = useState<{ e: Empleado; monto: number } | null>(null);
  // Un solo pago por profesional y mes: el identificador fijo evita pagar dos veces.
  const idPago = (e: Empleado) => `com-${e.id}-${mes}`;
  const filas = d.empleados.map((e) => {
    const hechas = d.citas.filter((c) => c.empleadoId === e.id && c.estado === "finalizada" && c.fecha.startsWith(mes));
    const ventas = hechas.reduce((s, c) => s + c.precio, 0);
    return { e, turnos: hechas.length, ventas, monto: Math.round(ventas * e.comision) / 100, pago: d.movimientos.find((m) => m.id === idPago(e)), propinas: d.propinas.filter((p) => p.empleadoId === e.id && p.fecha.startsWith(mes)).reduce((s, p) => s + p.monto, 0) };
  }).filter((f) => f.e.activo || f.turnos || f.pago || f.propinas);
  const total = filas.reduce((s, f) => s + f.monto, 0), pagado = filas.reduce((s, f) => s + (f.pago?.monto ?? 0), 0);
  return (
    <div className="space-y-6">
      <Encabezado titulo="Comisiones" desc="Lo que corresponde a cada profesional por sus turnos finalizados"><Meses mes={mes} onMes={setMes} /></Encabezado>
      <div className="grid gap-4 sm:grid-cols-3"><Cifra nombre="Comisiones del mes" valor={pesos(total)} icono={Wallet} /><Cifra nombre="Pagado" valor={pesos(pagado)} /><Cifra nombre="Vendido en servicios" valor={pesos(filas.reduce((s, f) => s + f.ventas, 0))} /></div>
      <Bloque titulo="Por profesional" desc="El porcentaje se cambia en Configuraciones, dentro de Profesionales."><div className="space-y-3">{filas.map(({ e, turnos, ventas, monto, pago, propinas }) => (
        <div key={e.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
          <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-medium">{e.nombre}{pago && <Etiqueta tono="verde">Pagada: {pesos(pago.monto)}</Etiqueta>}</p><p className="text-sm text-muted-foreground">{turnos} {turnos === 1 ? "turno" : "turnos"} · {pesos(ventas)} · {e.comision}%</p>{propinas > 0 && <p className="text-sm text-muted-foreground">Propinas, aparte: {pesos(propinas)}</p>}
            {pago && pago.monto !== monto && <p className="mt-1 text-sm text-amber-700">El cálculo cambió después del pago. Para corregirlo, elimina el pago en Cobros y pagos y regístralo de nuevo.</p>}</div>
          <div className="flex flex-wrap items-center gap-3"><p className="text-xl font-bold text-primary">{pesos(monto)}</p><Boton variante="outline" tam="sm" onClick={() => setVer(e)}>Ver detalle</Boton>{!pago && monto > 0 && <Boton tam="sm" onClick={() => setPagar({ e, monto })}>Registrar pago</Boton>}</div>
        </div>))}</div>{!filas.length && <Vacio>Agrega primero a tus profesionales en Configuraciones.</Vacio>}</Bloque>
      {ver && <PanelEnVentana yo={ver} onCerrar={() => setVer(null)} />}
      {pagar && <Confirmar titulo="¿Registrar el pago?" texto={`Se anotará un egreso de ${pesos(pagar.monto)} por la comisión de ${pagar.e.nombre}. Komni solo lo registra: no mueve dinero.`} boton="Registrar pago" variante="primary" onCerrar={() => setPagar(null)}
        onSi={() => cambiar((x) => ({ ...x, movimientos: [...x.movimientos, { id: idPago(pagar.e), tipo: "egreso", fecha: hoy(), monto: pagar.monto, concepto: `Comisión de ${pagar.e.nombre} - ${fechaTexto(`${mes}-01`, { month: "long", year: "numeric" })}` }] }), "Pago registrado")} />}
    </div>
  );
}

/* ================= Auditoría ================= */
export function Auditoria() {
  const { d } = useKomni();
  return (
    <div className="space-y-6">
      <Encabezado titulo="Registro de Auditoría" desc="Historial de acciones importantes realizadas en el sistema" />
      <Bloque titulo="Últimas 100 Acciones" desc="Registro automático de cambios de roles, inicios y cierres de sesión">
        {d.registros.length ? <ul className="divide-y rounded-lg border">{d.registros.map((r) => (
          <li key={r.id} className="grid gap-x-4 gap-y-1 p-4 text-sm md:grid-cols-[10rem_minmax(0,1fr)_10rem_minmax(0,1.3fr)] md:items-center">
            <span className="tabular-nums text-muted-foreground">{new Date(r.fecha).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}</span><span className="break-all font-medium">{r.usuario}</span><span><Etiqueta>{r.accion}</Etiqueta></span><span className="text-muted-foreground">{r.detalle || "Sin detalles"}</span>
          </li>))}</ul> : <Vacio>No hay registros de auditoría disponibles.</Vacio>}
      </Bloque>
    </div>
  );
}

/* ================= Mi panel (profesional) ================= */
export function MiPanel() {
  const { d, sesion } = useKomni();
  const u = d.usuarios.find((x) => x.id === sesion.usuarioId), yo = d.empleados.find((e) => e.id === u?.empleadoId);
  if (!yo) return <div className="py-24 text-center"><h2 className="text-2xl font-bold">Tu cuenta aún no está vinculada</h2><p className="mx-auto mt-2 max-w-md text-muted-foreground">Pide a la administración que vincule tu cuenta con tu ficha de profesional para ver tus turnos y comisiones.</p></div>;
  return <Panel yo={yo} />;
}

/** Agenda y comisiones de una profesional: lo que ve ella, y lo que ve la administración al abrir su ficha. */
export const PanelEnVentana = ({ yo, onCerrar }: { yo: Empleado; onCerrar: () => void }) => <Dialogo titulo="Perfil y agenda" ancho="max-w-4xl" onCerrar={onCerrar}><Panel yo={yo} deOtra /></Dialogo>;

/** Recorta la imagen al centro y la achica: así pesa poco y no lleva datos de la cámara ni el lugar. */
async function cuadrada(archivo: File) {
  const img = await createImageBitmap(archivo), lado = Math.min(img.width, img.height), t = document.createElement("canvas");
  t.width = t.height = 320;
  const x = t.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, 320, 320);
  x.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 320, 320);
  return t.toDataURL("image/jpeg", 0.85);
}

function CambiarFoto({ yo }: { yo: Empleado }) {
  const { perfil, avisar } = useKomni();
  const [ocupado, setOcupado] = useState(false);
  const guardar = async (foto: string, exito: string) => { setOcupado(true); const e = await perfil({ empleadoId: yo.id, foto }, exito); if (e) avisar(e); setOcupado(false); };
  const elegir = async (ev: ChangeEvent<HTMLInputElement>) => {
    const a = ev.target.files?.[0]; ev.target.value = "";
    if (!a) return;
    try { await guardar(await cuadrada(a), "Foto guardada"); } catch { avisar("No pudimos abrir esa imagen. Prueba con una JPG o PNG."); }
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-primary">
      <label className={cx("flex cursor-pointer items-center gap-1.5 rounded underline-offset-4 focus-within:ring-2 focus-within:ring-ring hover:underline", ocupado && "pointer-events-none opacity-60")}><Camera className="h-4 w-4" />{ocupado ? "Guardando..." : yo.foto ? "Cambiar foto" : "Agregar foto"}<input type="file" accept="image/*" className="sr-only" disabled={ocupado} onChange={elegir} /></label>
      {yo.foto && <button type="button" disabled={ocupado} className="underline-offset-4 hover:underline" onClick={() => guardar("", "Foto quitada")}>Quitar</button>}
      <span className="w-full text-xs font-normal text-muted-foreground">La foto se muestra en las reservas en línea.</span>
    </div>
  );
}

const SEMANA = [1, 2, 3, 4, 5, 6, 0];
const FINES = [...HORARIOS.slice(1), "22:00"];

function MiHorario({ yo, turnos }: { yo: Empleado; turnos: Cita[] }) {
  const { perfil } = useKomni();
  const inicial = (): Horario => yo.horario ?? DIAS.map(() => ["09:00", "20:00"]);
  const [h, setH] = useState(inicial), [espera, setEspera] = useState(yo.espera), [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const poner = (n: number, v: Horario[number]) => { setError(""); setH(h.map((x, i) => (i === n ? v : x))); };
  const igual = !!yo.horario && JSON.stringify(h) === JSON.stringify(yo.horario) && espera === yo.espera;
  const quedan = igual ? 0 : turnos.filter((c) => !atiende({ horario: h }, c.fecha, c.hora, c.duracion)).length;
  const guardar = async () => {
    if (!h.some(Boolean)) return setError("Deja al menos un día de trabajo.");
    const mal = h.findIndex((x) => x && x[0] >= x[1]);
    if (mal >= 0) return setError(`El ${DIAS[mal]} tiene que terminar después de empezar.`);
    setOcupado(true); setError((await perfil({ empleadoId: yo.id, horario: h, espera }, "Horario guardado")) || ""); setOcupado(false);
  };
  const campo = cx(claseCampo, "h-10 !w-24");
  return (
    <Bloque titulo={<span className="flex items-center gap-2"><Clock className="h-5 w-5 text-primary" />{"Días y horario de trabajo"}</span>} desc="Se repite todas las semanas. Fuera de este horario no se dan turnos ni se reserva en línea.">
      <ul className="divide-y rounded-lg border">{SEMANA.map((n) => { const x = h[n]; return (
        <li key={n} className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-[#005B73]" checked={!!x} onChange={() => poner(n, x ? null : ["09:00", "20:00"])} />{mayus(DIAS[n])}</label>
          {x ? <div className="flex items-center gap-2 text-sm"><select aria-label={`${mayus(DIAS[n])}, desde`} value={x[0]} onChange={(e) => poner(n, [e.target.value, x[1]])} className={campo}>{HORARIOS.map((o) => <option key={o}>{o}</option>)}</select>a<select aria-label={`${mayus(DIAS[n])}, hasta`} value={x[1]} onChange={(e) => poner(n, [x[0], e.target.value])} className={campo}>{FINES.map((o) => <option key={o}>{o}</option>)}</select></div> : <span className="text-sm text-muted-foreground">Descansa</span>}
        </li>); })}</ul>
      <div className="mt-4 flex flex-wrap items-center gap-3"><label htmlFor={`espera-${yo.id}`} className="text-sm font-medium">Tiempo de espera entre un turno y otro</label><select id={`espera-${yo.id}`} value={espera} onChange={(e) => setEspera(Number(e.target.value))} className={cx(claseCampo, "h-10 !w-40")}>{[...new Set([0, 5, 10, 15, 20, 30, 45, 60, yo.espera])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m ? `${m} minutos` : "Sin espera"}</option>)}</select></div>
      {quedan > 0 && <p className="mt-3 text-sm text-amber-700">{quedan === 1 ? "Hay 1 turno agendado que queda" : `Hay ${quedan} turnos agendados que quedan`} fuera de este horario. No se cancelan: hay que moverlos desde la Agenda.</p>}
      {error && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p>}
      <div className="mt-4"><Boton disabled={ocupado || igual} onClick={guardar}>Guardar horario</Boton></div>
    </Bloque>
  );
}

function Ausencias({ yo, turnos }: { yo: Empleado; turnos: Cita[] }) {
  const { d, ausencia, avisar } = useKomni();
  const [nueva, setNueva] = useState(false);
  const lista = d.ausencias.filter((a) => a.empleadoId === yo.id && a.fecha >= hoy()).sort((a, b) => (a.fecha + a.desde).localeCompare(b.fecha + b.desde));
  const choca = (f: string, a: string, b: string) => turnos.filter((c) => c.fecha === f && minutos(c.hora) < minutos(b) && minutos(a) < minutos(c.hora) + c.duracion).length;
  return (
    <Bloque titulo={<span className="flex items-center gap-2"><Coffee className="h-5 w-5 text-primary" />Ausencias</span>} desc="Horas en las que no atiende, dentro de su horario. No se podrá reservar en ese rato." extra={<Boton variante="outline" onClick={() => setNueva(true)}><Plus className="h-4 w-4" />Agregar ausencia</Boton>}>
      {lista.length ? <ul className="divide-y rounded-lg border">{lista.map((a) => { const n = choca(a.fecha, a.desde, a.hasta); return (
        <li key={a.id} className="flex items-center justify-between gap-4 p-4 text-sm"><div className="min-w-0"><p className="font-medium">{mayus(fechaTexto(a.fecha, { weekday: "long", day: "numeric", month: "long" }))}, de {a.desde} a {a.hasta}</p>{a.motivo && <p className="break-words text-muted-foreground">{a.motivo}</p>}{n > 0 && <p className="text-amber-700">{n === 1 ? "Hay 1 turno agendado" : `Hay ${n} turnos agendados`} en ese rato. Hay que moverlos desde la Agenda.</p>}</div>
          <Boton variante="outline" tam="icon" aria-label={`Eliminar ausencia del ${fechaTexto(a.fecha)}`} onClick={() => ausencia({ empleadoId: yo.id, borrar: a.id }, "Ausencia eliminada").then((e) => e && avisar(e))}><Trash2 className="h-4 w-4 text-destructive" /></Boton></li>); })}</ul> : <Vacio>No hay ausencias próximas.</Vacio>}
      {nueva && <Formulario titulo="Agregar ausencia" inicial={{ fecha: hoy() }} onCerrar={() => setNueva(false)}
        campos={[{ k: "fecha", label: "Fecha", tipo: "date" }, { k: "desde", label: "Desde", tipo: "select", opciones: HORARIOS.map((x) => [x, x]) }, { k: "hasta", label: "Hasta", tipo: "select", opciones: FINES.map((x) => [x, x]) }, { k: "motivo", label: "Motivo", opcional: true, ejemplo: "Solo lo ven la profesional y la administración" }]}
        onGuardar={(v) => ausencia({ empleadoId: yo.id, fecha: v.fecha, desde: v.desde, hasta: v.hasta, motivo: v.motivo.slice(0, 200) }, "Ausencia guardada")} />}
    </Bloque>
  );
}

function Propinas({ yo, mes, onMes, deOtra }: { yo: Empleado; mes: string; onMes: (m: string) => void; deOtra?: boolean }) {
  const { d, propina } = useKomni();
  const [nueva, setNueva] = useState(false), [borrar, setBorrar] = useState<Propina | null>(null);
  const lista = d.propinas.filter((p) => p.empleadoId === yo.id && p.fecha.startsWith(mes)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return (
    <Bloque titulo={<span className="flex items-center gap-2"><HandCoins className="h-5 w-5 text-primary" />{deOtra ? "Propinas" : "Mis propinas"}</span>} desc="Van aparte: no se suman a la comisión ni a los ingresos del centro." extra={<Meses mes={mes} onMes={onMes} />}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-muted-foreground">Total del mes</p><p className="text-3xl font-bold tracking-tight text-primary">{pesos(lista.reduce((s, p) => s + p.monto, 0))}</p></div><Boton onClick={() => setNueva(true)}><Plus className="h-4 w-4" />Agregar propina</Boton></div>
      {lista.length ? <ul className="divide-y rounded-lg border">{lista.map((p) => <li key={p.id} className="flex items-center justify-between gap-4 p-4"><div className="min-w-0"><p className="font-medium">{pesos(p.monto)}</p><p className="break-words text-sm text-muted-foreground">{fechaTexto(p.fecha, { day: "numeric", month: "short" })}{p.medio && ` · ${medioTexto(p.medio)}, en la caja`}{p.nota && ` · ${p.nota}`}</p></div><Boton variante="outline" tam="icon" aria-label={`Eliminar propina de ${pesos(p.monto)}`} onClick={() => setBorrar(p)}><Trash2 className="h-4 w-4 text-destructive" /></Boton></li>)}</ul> : <Vacio>No hay propinas registradas en este mes.</Vacio>}
      {nueva && <Formulario titulo="Agregar propina" inicial={{ fecha: hoy() }} onCerrar={() => setNueva(false)}
        campos={[{ k: "monto", label: "Monto", tipo: "number", min: 1, paso: "0.01" }, { k: "fecha", label: "Fecha", tipo: "date" }, { k: "nota", label: "Nota", opcional: true, ejemplo: "Ej. en efectivo" }]}
        onGuardar={(v) => propina({ empleadoId: yo.id, monto: Number(v.monto), fecha: v.fecha, nota: v.nota.slice(0, 200) }, "Propina guardada")} />}
      {borrar && <Confirmar titulo="¿Eliminar la propina?" texto={`${pesos(borrar.monto)} del ${fechaTexto(borrar.fecha)}.`} onCerrar={() => setBorrar(null)} onSi={() => propina({ empleadoId: yo.id, borrar: borrar.id }, "Propina eliminada")} />}
    </Bloque>
  );
}

function Panel({ yo: ficha, deOtra }: { yo: Empleado; deOtra?: boolean }) {
  const { d } = useKomni();
  const yo = d.empleados.find((e) => e.id === ficha.id) ?? ficha; // la ventana se abre con una copia
  const [mes, setMes] = useState(mesActual());
  const h = hoy();
  const mias = d.citas.filter((c) => c.empleadoId === yo.id && c.estado !== "cancelada").sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const deHoy = mias.filter((c) => c.fecha === h), futuras = mias.filter((c) => c.fecha > h), hechas = mias.filter((c) => c.estado === "finalizada" && c.fecha.startsWith(mes));
  const pendientes = mias.filter((c) => c.fecha >= h && c.estado !== "finalizada");
  const serv = (c: Cita) => d.servicios.find((s) => s.id === c.servicioId), cli = (c: Cita) => d.clientes.find((k) => k.id === c.clienteId)?.nombre ?? "Clienta sin nombre";
  const total = hechas.reduce((s, c) => s + c.precio, 0);
  const turno = (c: Cita, conFecha: boolean) => (
    <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg border p-4"><div className="flex min-w-0 items-center gap-4"><div className="shrink-0 rounded-lg bg-secondary px-3 py-2 text-center"><p className="text-lg font-semibold leading-none text-primary">{c.hora}</p>{conFecha && <p className="mt-1 text-xs text-muted-foreground">{fechaTexto(c.fecha, { weekday: "short", day: "numeric", month: "short" })}</p>}</div><div className="min-w-0"><p className="font-medium">{cli(c)}</p><p className="text-sm text-muted-foreground">{serv(c)?.nombre}</p></div></div><Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta></li>);
  return (
    <div className="space-y-6">
      <Tarjeta className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <Foto de={yo} className="h-24 w-24 text-3xl" />
        <div className="min-w-0 flex-1 basis-44"><p className="text-sm text-muted-foreground">{deOtra ? "Profesional" : "Mi perfil"}</p><h2 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{yo.nombre}</h2><p className="text-muted-foreground">{yo.puesto}</p><CambiarFoto yo={yo} /></div>
        <div className="rounded-lg border border-accent/50 bg-accent/10 px-4 py-3 text-center"><p className="text-xs text-muted-foreground">{deOtra ? "Comisión" : "Mi comisión"}</p><p className="text-2xl font-bold text-primary">{yo.comision}%</p></div>
      </Tarjeta>
      <div className="grid items-start gap-6 xl:grid-cols-2"><MiHorario yo={yo} turnos={pendientes} /><Ausencias yo={yo} turnos={pendientes} /></div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Bloque titulo={<span className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" />Turnos de hoy</span>} desc={mayus(fechaTexto(h, { weekday: "long", day: "numeric", month: "long" }))}>{deHoy.length ? <ul className="space-y-3">{deHoy.map((c) => turno(c, false))}</ul> : <Vacio>No hay turnos para hoy.</Vacio>}</Bloque>
        <Bloque titulo={<span className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" />Próximos turnos</span>} desc="Desde mañana en adelante">{futuras.length ? <ul className="space-y-3">{futuras.map((c) => turno(c, true))}</ul> : <Vacio>No hay turnos futuros agendados.</Vacio>}</Bloque>
      </div>
      <Bloque titulo={<span className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" />{deOtra ? "Comisiones" : "Mis comisiones"}</span>} desc={`${yo.comision}% del precio de cada turno finalizado`} extra={<Meses mes={mes} onMes={setMes} />}>
        <div className="mb-5 grid gap-4 sm:grid-cols-3"><Cifra nombre="Turnos finalizados" valor={hechas.length} /><Cifra nombre="Total en servicios" valor={pesos(total)} /><Cifra nombre="Comisión del mes" valor={pesos((total * yo.comision) / 100)} /></div>
        {hechas.length ? <ul className="divide-y rounded-lg border">{hechas.map((c) => <li key={c.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-medium">{serv(c)?.nombre}</p><p className="text-sm text-muted-foreground">{fechaTexto(c.fecha, { day: "numeric", month: "short" })} · {cli(c)}</p></div><div className="text-right"><p className="font-semibold text-primary">{pesos((c.precio * yo.comision) / 100)}</p><p className="text-xs text-muted-foreground">de {pesos(c.precio)}</p></div></li>)}</ul> : <Vacio>No hay turnos finalizados en este mes.</Vacio>}
      </Bloque>
      <Propinas yo={yo} mes={mes} onMes={setMes} deOtra={deOtra} />
    </div>
  );
}
