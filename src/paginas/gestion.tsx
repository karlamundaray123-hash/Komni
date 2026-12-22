import { useState } from "react";
import { Calendar, Clock, DollarSign, Facebook, Instagram, Mail, MapPin, Music2, Package, Pencil, Phone, Plus, Search, Trash2, TrendingDown, TrendingUp, Truck, Users, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cambiarEstado, impedimento, fechaTexto, HORARIOS, hoy, medioTexto, mesActual, nuevoId, pesos, sumarDias, sumarMeses, useKomni, type Cita, type Cliente, type Empleado, type Campana, type Venta, type Movimiento, type Servicio, type Kpis, type EstadoCita, type EstadoOrden, type Orden, type Plataforma, type Producto, type Proveedor } from "../datos";
import { Bloque, Boton, Calendario, Cifra, claseCampo, Confirmar, cx, Dialogo, Encabezado, Etiqueta, Formulario, Foto, mayus, Progreso, Tarjeta, TONO_CITA, Vacio, type Tono } from "../ui";
import { Cobro } from "./caja";
import { Compradas, PanelEnVentana } from "./control";

const fila = "flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4 transition-colors hover:bg-secondary/60";
const ESTADOS: EstadoCita[] = ["programada", "confirmada", "finalizada", "cancelada"];
const porHora = (a: Cita, b: Cita) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
const nombre = <T extends { id: string; nombre: string }>(l: T[], id: string) => l.find((x) => x.id === id)?.nombre ?? "Sin registro";

/* ================= Dashboard ================= */
export function Dashboard() {
  const { d } = useKomni();
  const h = hoy(), mes = mesActual();
  const deHoy = d.citas.filter((c) => c.fecha === h && c.estado !== "cancelada").sort(porHora);
  const ingresos = (m: string) => d.movimientos.filter((x) => x.tipo === "ingreso" && x.fecha.startsWith(m)).reduce((s, x) => s + x.monto, 0);
  const bajos = d.productos.filter((p) => p.stock < p.minimo).length;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Resumen del día" desc="Vista general de tu centro de estética" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Cifra nombre="Citas de Hoy" valor={deHoy.length} icono={Calendar} nota={`${deHoy.filter((c) => c.estado === "programada").length} por confirmar`} />
        <Cifra nombre="Clientes" valor={d.clientes.length} icono={Users} nota={`${d.clientes.filter((c) => c.creado.startsWith(mes)).length} nuevos este mes`} />
        <Cifra nombre="Productos Bajo Stock" valor={bajos} icono={Package} nota={bajos ? "Revisar inventario" : "Todo en orden"} tono={bajos ? "text-amber-700" : undefined} />
        <Cifra nombre="Ingresos del Mes" valor={pesos(ingresos(mes))} icono={TrendingUp} nota={`${pesos(ingresos(sumarMeses(mes, -1)))} el mes anterior`} />
      </div>
      <Bloque titulo="Citas de Hoy">
        {deHoy.length ? <div className="space-y-3">{deHoy.map((c) => (
          <div key={c.id} className={fila}>
            <div><p className="font-medium">{nombre(d.clientes, c.clienteId)}</p><p className="text-sm text-muted-foreground">{nombre(d.servicios, c.servicioId)} con {nombre(d.empleados, c.empleadoId)}</p></div>
            <div className="flex items-center gap-4"><span className="text-sm font-medium">{c.hora}</span><Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta></div>
          </div>))}</div> : <Vacio>No hay citas para hoy.</Vacio>}
      </Bloque>
    </div>
  );
}

/* ================= Agenda ================= */
export function Agenda() {
  const { d, cambiar, avisar } = useKomni();
  const [dia, setDia] = useState(hoy());
  const [emp, setEmp] = useState("");
  const [form, setForm] = useState<Cita | "nueva" | null>(null);
  const [cobro, setCobro] = useState<Cita | null>(null);
  const visibles = d.citas.filter((c) => !emp || c.empleadoId === emp);
  const delDia = visibles.filter((c) => c.fecha === dia).sort(porHora);
  const fuera = d.ausencias.filter((a) => a.fecha === dia && (!emp || a.empleadoId === emp)).sort((a, b) => a.desde.localeCompare(b.desde));
  const editar = form && form !== "nueva" ? form : null;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Agenda" desc="Gestiona las citas de tus clientes"><Boton onClick={() => setForm("nueva")}><Plus className="h-4 w-4" />Nueva Cita</Boton></Encabezado>
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <Bloque className="xl:col-span-3" titulo="Calendario de Citas" extra={
          <select aria-label="Profesional" value={emp} onChange={(e) => setEmp(e.target.value)} className={cx(claseCampo, "h-10 sm:w-52")}>
            <option value="">Todos los profesionales</option>{d.empleados.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>}>
          <Calendario valor={dia} onDia={setDia} marcas={new Set(visibles.filter((c) => c.estado !== "cancelada").map((c) => c.fecha))} />
        </Bloque>
        <Bloque className="xl:col-span-2" titulo={`Citas del ${fechaTexto(dia, { day: "numeric", month: "long" })}`}>
          {fuera.length > 0 && <ul className="mb-3 space-y-1 rounded-lg bg-secondary p-3 text-sm">{fuera.map((a) => <li key={a.id}><b>{nombre(d.empleados, a.empleadoId)}</b>: ausente de {a.desde} a {a.hasta}</li>)}</ul>}
          {delDia.length ? <div className="space-y-3">{delDia.map((c) => {
            const cli = d.clientes.find((x) => x.id === c.clienteId), e = d.empleados.find((x) => x.id === c.empleadoId);
            return (
              <div key={c.id} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between"><span className="font-semibold">{c.hora}</span><Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta></div>
                <div><p className="font-medium">{cli?.nombre ?? "Cliente eliminado"}</p><p className="text-sm text-muted-foreground">{cli?.telefono || "Sin teléfono"}</p></div>
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: e?.color }} />{e?.nombre} · {nombre(d.servicios, c.servicioId)}</p>
                {c.notas && <p className="text-sm text-muted-foreground">{c.notas}</p>}
                <div className="flex gap-2">
                  <select aria-label={`Estado de la cita de ${cli?.nombre}`} value={c.estado} className={cx(claseCampo, "h-9")}
                    onChange={(ev) => {
                      const nuevo = ev.target.value as EstadoCita;
                      cambiar((x) => cambiarEstado(x, c.id, nuevo), `Cita ${nuevo}`).then((e) => e && avisar(e));
                    }}>
                    {ESTADOS.map((x) => <option key={x} value={x}>{mayus(x)}</option>)}
                  </select>
                  <Boton variante="outline" tam="sm" onClick={() => setForm(c)}><Pencil className="h-4 w-4" />Editar</Boton>
                  {c.fecha <= hoy() && (c.estado === "programada" || c.estado === "confirmada") && <Boton tam="sm" onClick={() => setCobro(c)}>Cobrar</Boton>}
                </div>
              </div>);
          })}</div> : <Vacio>No hay citas programadas para este día.</Vacio>}
        </Bloque>
      </div>
      {cobro && <Cobro cita={cobro} onCerrar={() => setCobro(null)} />}
      {form && <Formulario titulo={editar ? "Editar cita" : "Nueva Cita"} boton={editar ? "Guardar cambios" : "Guardar cita"} onCerrar={() => setForm(null)}
        inicial={editar ? { ...editar, duracion: "", precio: "" } : { fecha: dia, empleadoId: emp, hora: "" }}
        campos={[
          { k: "clienteId", label: "Cliente", tipo: "select", opciones: [...d.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => [c.id, c.nombre]) },
          { k: "servicioId", label: "Servicio", tipo: "select", opciones: d.servicios.filter((s) => s.activo || s.id === editar?.servicioId).map((s) => [s.id, `${s.nombre} · ${s.duracion} min · ${pesos(s.precio)}`]) },
          { k: "empleadoId", label: "Profesional", tipo: "select", opciones: d.empleados.filter((e) => e.activo || e.id === editar?.empleadoId).map((e) => [e.id, `${e.nombre} · ${e.puesto}`]) },
          { k: "fecha", label: "Fecha", tipo: "date" },
          { k: "hora", label: "Hora", tipo: "select", opciones: HORARIOS.map((h) => [h, h]) },
          { k: "notas", label: "Notas", tipo: "textarea", opcional: true },
        ]}
        onGuardar={(v) => {
          const s = d.servicios.find((x) => x.id === v.servicioId)!;
          const mueve = !editar || editar.fecha !== v.fecha || editar.hora !== v.hora || editar.empleadoId !== v.empleadoId || editar.servicioId !== s.id;
          const no = mueve && editar?.estado !== "cancelada" && impedimento(d, v.empleadoId, v.fecha, v.hora, editar?.servicioId === s.id ? editar.duracion : s.duracion, editar?.id);
          if (no) return no;
          const datos = { clienteId: v.clienteId, servicioId: v.servicioId, empleadoId: v.empleadoId, fecha: v.fecha, hora: v.hora, notas: v.notas, ...(editar?.servicioId === s.id ? { duracion: editar.duracion, precio: editar.precio } : { duracion: s.duracion, precio: s.precio }) };
          setDia(v.fecha);
          return cambiar((x) => editar
            ? cambiarEstado({ ...x, citas: x.citas.map((c) => (c.id === editar.id ? { ...c, ...datos } : c)) }, editar.id, editar.estado)
            : { ...x, citas: [...x.citas, { ...datos, id: nuevoId(), estado: "programada", origen: "manual" }] }, editar ? "Cita actualizada" : "Cita guardada");
        }} />}
    </div>
  );
}

/* ================= Clientes ================= */
export function Clientes() {
  const { d, cambiar } = useKomni();
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Cliente | "nuevo" | null>(null);
  const [borrar, setBorrar] = useState<Cliente | null>(null);
  const [ver, setVer] = useState<Cliente | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  const lista = d.clientes.filter((c) => `${c.nombre} ${c.email} ${c.telefono}`.toLowerCase().includes(q.toLowerCase().trim()));
  return (
    <div className="space-y-6">
      <Encabezado titulo="Clientes" desc="Gestiona tu base de clientes"><Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Nuevo Cliente</Boton></Encabezado>
      <Tarjeta className="p-5 sm:p-6">
        <div className="relative mb-5"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Buscar clientes" placeholder="Buscar clientes..." value={q} onChange={(e) => setQ(e.target.value)} className={cx(claseCampo, "h-11 pl-10")} /></div>
        {lista.length ? <div className="space-y-3">{lista.map((c) => (
          <div key={c.id} className={fila}>
            <div className="min-w-0"><p className="font-medium">{c.nombre}</p>
              <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground"><span className="break-all">{c.email || "Sin email"}</span><span>{c.telefono || "Sin teléfono"}</span>{c.cumpleanos && <span>Cumpleaños: {fechaTexto(c.cumpleanos, { day: "numeric", month: "long" })}</span>}</p>
              {c.notas && <p className="mt-1 text-sm text-muted-foreground">{c.notas}</p>}</div>
            <div className="flex items-center gap-4">
              <div className="text-sm sm:text-right"><p className="text-muted-foreground">Registrado</p><p className="font-medium">{fechaTexto(c.creado)}</p></div>
              <div className="flex gap-2">
                <Boton variante="outline" tam="icon" aria-label={`Ver historial de ${c.nombre}`} title="Ver historial" onClick={() => setVer(c)}><Calendar className="h-4 w-4" /></Boton>
                <Boton variante="outline" tam="icon" aria-label={`Editar a ${c.nombre}`} title="Editar" onClick={() => setForm(c)}><Pencil className="h-4 w-4" /></Boton>
                <Boton variante="outline" tam="icon" aria-label={`Eliminar a ${c.nombre}`} title="Eliminar" onClick={() => setBorrar(c)}><Trash2 className="h-4 w-4 text-destructive" /></Boton>
              </div>
            </div>
          </div>))}</div> : <Vacio>{q ? "No se encontraron clientes" : "No hay clientes registrados"}</Vacio>}
      </Tarjeta>
      {form && <Formulario titulo={editar ? "Editar Cliente" : "Agregar Nuevo Cliente"} boton={editar ? "Guardar Cambios" : "Guardar Cliente"} inicial={editar ? { ...editar } : {}} onCerrar={() => setForm(null)}
        campos={[
          { k: "nombre", label: "Nombre", ejemplo: "Nombre completo" }, { k: "email", label: "Email", tipo: "email", opcional: true, ejemplo: "correo@ejemplo.com" },
          { k: "telefono", label: "Teléfono", tipo: "tel", opcional: true, ejemplo: "555-0101" }, { k: "cumpleanos", label: "Cumpleaños", tipo: "date", opcional: true }, { k: "notas", label: "Notas", tipo: "textarea", opcional: true, ejemplo: "Notas adicionales sobre el cliente" },
        ]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, email: v.email, telefono: v.telefono, notas: v.notas, cumpleanos: v.cumpleanos };
          return cambiar((x) => ({ ...x, clientes: editar ? x.clientes.map((c) => (c.id === editar.id ? { ...c, ...datos } : c)) : [{ ...datos, id: nuevoId(), creado: hoy() }, ...x.clientes] }), editar ? "Cliente actualizado exitosamente" : "Cliente creado exitosamente");
        }} />}
      {borrar && <Confirmar titulo="¿Eliminar cliente?" texto={`${borrar.nombre} y sus citas se eliminarán. Esta acción no se puede deshacer.`} onCerrar={() => setBorrar(null)}
        onSi={() => cambiar((x) => ({ ...x, clientes: x.clientes.filter((c) => c.id !== borrar.id), citas: x.citas.filter((c) => c.clienteId !== borrar.id) }), "Cliente eliminado exitosamente")} />}
      {ver && <Historial cliente={ver} onCerrar={() => setVer(null)} />}
    </div>
  );
}

function Historial({ cliente, onCerrar }: { cliente: Cliente; onCerrar: () => void }) {
  const { d } = useKomni();
  const [desde, setDesde] = useState(""), [hasta, setHasta] = useState(""), [estado, setEstado] = useState("");
  const todas = d.citas.filter((c) => c.clienteId === cliente.id).sort((a, b) => porHora(b, a));
  const citas = todas.filter((c) => (!desde || c.fecha >= desde) && (!hasta || c.fecha <= hasta) && (!estado || c.estado === estado));
  const campo = cx(claseCampo, "mt-1 h-10");
  return (
    <Dialogo titulo={`Historial - ${cliente.nombre}`} ancho="max-w-2xl" onCerrar={onCerrar}>
      <div className="mb-4 grid gap-3 border-b pb-4 sm:grid-cols-3">
        <label className="text-xs text-muted-foreground">Desde<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} /></label>
        <label className="text-xs text-muted-foreground">Hasta<input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} /></label>
        <label className="text-xs text-muted-foreground">Estado<select value={estado} onChange={(e) => setEstado(e.target.value)} className={campo}><option value="">Todos</option>{ESTADOS.map((x) => <option key={x} value={x}>{mayus(x)}</option>)}</select></label>
      </div>
      {!todas.length ? <Vacio>Este cliente no tiene citas registradas</Vacio> : !citas.length ? <Vacio>No se encontraron citas con los filtros seleccionados</Vacio> : <>
        <p className="mb-3 text-sm text-muted-foreground">Mostrando {citas.length} de {todas.length} citas</p>
        <ul className="space-y-3">{citas.map((c) => (
          <li key={c.id} className="flex items-start justify-between gap-3 rounded-lg border p-4">
            <div className="space-y-1"><p className="font-medium">{mayus(fechaTexto(c.fecha, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</p>
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-3 w-3" />{c.hora} · {nombre(d.empleados, c.empleadoId)}</p><p className="text-sm">{nombre(d.servicios, c.servicioId)}</p></div>
            <Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta>
          </li>))}</ul></>}
      <h3 className="mb-3 mt-6 border-t pt-4 font-semibold">Productos comprados</h3>
      <Compradas ventas={d.ventas.filter((v) => v.clienteId === cliente.id)} />
    </Dialogo>
  );
}

/* ================= Empleados ================= */
export function Empleados() {
  const { d, cambiar, sesion } = useKomni();
  const [form, setForm] = useState<Empleado | "nuevo" | null>(null);
  const [kpi, setKpi] = useState<Empleado | null>(null);
  const [ver, setVer] = useState<Empleado | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  const admin = sesion?.rol === "admin", mes = mesActual();
  const pct = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  return (
    <div className="space-y-6">
      <Encabezado titulo="Profesionales" desc="Tu equipo: comisiones, agenda y KPIs">{admin && <Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Nueva Profesional</Boton>}</Encabezado>
      {!d.empleados.length && <Tarjeta><Vacio>{admin ? "Agrega a tu equipo para poder agendar citas y recibir reservas en línea." : "No hay profesionales registradas."}</Vacio></Tarjeta>}
      {d.empleados.map((e) => {
        const citas = d.citas.filter((c) => c.empleadoId === e.id && c.fecha.startsWith(mes) && c.estado !== "cancelada");
        const top = d.servicios.map((s) => ({ n: s.nombre, v: citas.filter((c) => c.servicioId === s.id).length })).filter((x) => x.v).sort((a, b) => b.v - a.v).slice(0, 3);
        const k = admin ? e.kpis : undefined;
        return (
          <Bloque key={e.id} titulo={<span className="flex items-center gap-3"><Foto de={e} />{e.nombre}{!e.activo && <Etiqueta>Inactivo</Etiqueta>}</span>} desc={e.puesto}
            extra={<div className="flex flex-wrap items-center gap-3">{k && <div className="sm:text-right"><p className="text-sm text-muted-foreground">Bono Ganado</p><p className="text-2xl font-bold text-primary">{pesos(k.bono)}</p><p className="text-xs text-muted-foreground">de {pesos(k.bonoMax)}</p></div>}
              {admin && <Boton variante="outline" tam="sm" aria-label={`Perfil y agenda de ${e.nombre}`} onClick={() => setVer(e)}>Perfil y agenda</Boton>}
              {admin && <Boton variante="outline" tam="sm" aria-label={`Editar KPIs de ${e.nombre}`} onClick={() => setKpi(e)}>KPIs</Boton>}
              {admin && <Boton variante="outline" tam="icon" aria-label={`Editar a ${e.nombre}`} onClick={() => setForm(e)}><Pencil className="h-4 w-4" /></Boton>}</div>}>
            <div className="grid gap-5 border-b pb-5 sm:grid-cols-2">
              <div><p className="text-sm font-medium">Total de Reservas del Mes</p><p className="mt-1 text-3xl font-bold text-primary">{citas.length}</p></div>
              <div><p className="mb-1 text-sm font-medium">Servicios Más Solicitados</p>{top.length ? top.map((t) => <p key={t.n} className="flex justify-between text-sm"><span className="text-muted-foreground">{t.n}</span><b>{t.v}</b></p>) : <p className="text-sm text-muted-foreground">Sin reservas este mes</p>}</div>
            </div>
            {k ? <div className="grid gap-5 pt-5 lg:grid-cols-2">
              {([["Asistencia", k.asistencia, k.asistenciaObj, " días"], ["Conciliación de Clientas", k.conciliacion, k.conciliacionObj, ""], ["Nuevos Servicios Aplicados", k.nuevos, k.nuevosObj, ""], ["Venta de Productos", k.venta, k.ventaObj, "$"]] as const).map(([n, a, b, u]) => (
                <div key={n} className="space-y-2"><p className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="font-medium">{n}</span><span className="text-muted-foreground">{u === "$" ? `${pesos(a)} / ${pesos(b)}` : `${a}/${b}${u}`} ({pct(a, b)}%)</span></p><Progreso nombre={n} valor={pct(a, b)} /></div>))}
              <div className="space-y-2 border-t pt-4 lg:col-span-2"><p className="flex justify-between text-sm font-semibold"><span>Progreso Total hacia Bono</span><span className="text-primary">{pct(k.bono, k.bonoMax)}%</span></p><Progreso nombre="Progreso total hacia bono" valor={pct(k.bono, k.bonoMax)} /></div>
            </div> : <p className="pt-5 text-center text-sm text-muted-foreground">{admin ? "No hay datos de KPIs para este período" : "Los KPIs solo los ve la administración."}</p>}
          </Bloque>);
      })}
      {form && <Formulario titulo={editar ? "Editar profesional" : "Nueva Profesional"} onCerrar={() => setForm(null)}
        inicial={editar ? { nombre: editar.nombre, puesto: editar.puesto, comision: String(editar.comision), color: editar.color, activo: editar.activo ? "si" : "no" } : { color: "#00748a", comision: "0", activo: "si" }}
        campos={[{ k: "nombre", label: "Nombre", ejemplo: "Nombre completo" }, { k: "puesto", label: "Puesto", ejemplo: "Ej. Estilista" }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5" }, { k: "color", label: "Color en la agenda", tipo: "color" }, { k: "activo", label: "Estado", tipo: "select", opciones: [["si", "Activo, recibe citas"], ["no", "Inactivo, no recibe citas"]] }]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, puesto: v.puesto, comision: Number(v.comision), color: v.color, activo: v.activo === "si" };
          return cambiar((x) => ({ ...x, empleados: editar ? x.empleados.map((e) => (e.id === editar.id ? { ...e, ...datos } : e)) : [...x.empleados, { ...datos, id: nuevoId(), horario: null, espera: 0, foto: "" }] }), editar ? "Profesional actualizada" : "Profesional agregada");
        }} />}
      {ver && <PanelEnVentana yo={ver} onCerrar={() => setVer(null)} />}
      {kpi && <Formulario titulo={`KPIs de ${kpi.nombre}`} desc="Indicadores del período y bono. Solo los ve la administración." onCerrar={() => setKpi(null)}
        inicial={Object.fromEntries(KPIS.map(([k]) => [k, String(kpi.kpis?.[k] ?? 0)]))}
        campos={KPIS.map(([k, label]) => ({ k, label, tipo: "number" as const, min: 0, paso: "any" }))}
        onGuardar={(v) => cambiar((x) => ({ ...x, empleados: x.empleados.map((e) => (e.id === kpi.id ? { ...e, kpis: Object.fromEntries(KPIS.map(([k]) => [k, Number(v[k])])) as unknown as Kpis } : e)) }), "KPIs actualizados")} />}
    </div>
  );
}

const KPIS: [keyof Kpis, string][] = [["asistencia", "Días de asistencia"], ["asistenciaObj", "Meta de días"], ["conciliacion", "Conciliación de clientas"], ["conciliacionObj", "Meta de conciliación"], ["nuevos", "Nuevos servicios aplicados"], ["nuevosObj", "Meta de nuevos servicios"], ["venta", "Venta de productos"], ["ventaObj", "Meta de venta"], ["bono", "Bono ganado"], ["bonoMax", "Bono máximo"]];

/* ================= Servicios ================= */
export function Servicios() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState<Servicio | "nuevo" | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Servicios" desc="Lo que ofreces, cuánto dura y cuánto cuesta"><Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Nuevo Servicio</Boton></Encabezado>
      <Bloque titulo="Lista de Servicios" desc="Los servicios activos aparecen en la página de reservas en línea.">
        <div className="space-y-3">{d.servicios.map((s) => (
          <div key={s.id} className={fila}>
            <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-medium">{s.nombre}{!s.activo && <Etiqueta>Inactivo</Etiqueta>}</p><p className="text-sm text-muted-foreground">{s.descripcion || "Sin descripción"}</p></div>
            <div className="flex items-center gap-5"><p className="text-sm text-muted-foreground">{s.duracion} min</p><p className="text-lg font-bold">{pesos(s.precio)}</p><Boton variante="outline" tam="icon" aria-label={`Editar ${s.nombre}`} onClick={() => setForm(s)}><Pencil className="h-4 w-4" /></Boton></div>
          </div>))}</div>{!d.servicios.length && <Vacio>No hay servicios registrados.</Vacio>}
      </Bloque>
      {form && <Formulario titulo={editar ? "Editar servicio" : "Nuevo Servicio"} desc={editar ? "El precio y la duración nuevos se aplican a las próximas citas." : undefined} onCerrar={() => setForm(null)}
        inicial={editar ? { nombre: editar.nombre, descripcion: editar.descripcion, duracion: String(editar.duracion), precio: String(editar.precio), activo: editar.activo ? "si" : "no" } : { duracion: "60", activo: "si" }}
        campos={[{ k: "nombre", label: "Nombre" }, { k: "descripcion", label: "Descripción", tipo: "textarea", opcional: true }, { k: "duracion", label: "Duración en minutos", tipo: "number", min: 5, max: 720 }, { k: "precio", label: "Precio", tipo: "number", min: 0, paso: "0.01" }, { k: "activo", label: "Estado", tipo: "select", opciones: [["si", "Activo, se puede reservar"], ["no", "Inactivo, no se puede reservar"]] }]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, descripcion: v.descripcion, duracion: Number(v.duracion), precio: Number(v.precio), activo: v.activo === "si" };
          return cambiar((x) => ({ ...x, servicios: editar ? x.servicios.map((s) => (s.id === editar.id ? { ...s, ...datos } : s)) : [...x.servicios, { ...datos, id: nuevoId() }] }), editar ? "Servicio actualizado" : "Servicio agregado");
        }} />}
    </div>
  );
}

/* ================= Inventario ================= */
export function Inventario() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState<Producto | "nuevo" | null>(null);
  const [borrar, setBorrar] = useState<Producto | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Inventario" desc="Control de productos y suministros"><Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Agregar Producto</Boton></Encabezado>
      <Bloque titulo="Productos">
        {d.productos.length ? <div className="space-y-3">{d.productos.map((p) => {
          const bajo = p.stock < p.minimo;
          return (
            <div key={p.id} className={fila}>
              <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-medium">{p.nombre}{bajo && <Etiqueta tono="rojo"><AlertTriangle className="h-3 w-3" />Bajo Stock</Etiqueta>}</p><p className="text-sm text-muted-foreground">{p.categoria} · mínimo {p.minimo}</p></div>
              <div className="flex flex-wrap items-center gap-5">
                <div><p className="text-sm text-muted-foreground">Stock</p><p className={cx("text-lg font-bold", bajo && "text-destructive")}>{p.stock}</p></div>
                <div><p className="text-sm text-muted-foreground">Precio</p><p className="text-lg font-bold">{pesos(p.precio)}</p></div>
                <div className="flex gap-2"><Boton variante="outline" tam="icon" aria-label={`Editar ${p.nombre}`} onClick={() => setForm(p)}><Pencil className="h-4 w-4" /></Boton><Boton variante="outline" tam="icon" aria-label={`Eliminar ${p.nombre}`} onClick={() => setBorrar(p)}><Trash2 className="h-4 w-4 text-destructive" /></Boton></div>
              </div>
            </div>);
        })}</div> : <Vacio>No hay productos registrados.</Vacio>}
      </Bloque>
      {form && <Formulario titulo={editar ? "Editar producto" : "Agregar Producto"} onCerrar={() => setForm(null)}
        inicial={editar ? { nombre: editar.nombre, categoria: editar.categoria, stock: String(editar.stock), minimo: String(editar.minimo), precio: String(editar.precio) } : {}}
        campos={[{ k: "nombre", label: "Nombre" }, { k: "categoria", label: "Categoría", ejemplo: "Ej. Cuidado Facial" }, { k: "stock", label: "Stock actual", tipo: "number", min: 0 }, { k: "minimo", label: "Stock mínimo", tipo: "number", min: 0 }, { k: "precio", label: "Precio", tipo: "number", min: 0, paso: "0.01" }]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, categoria: v.categoria, stock: Number(v.stock), minimo: Number(v.minimo), precio: Number(v.precio) };
          return cambiar((x) => ({ ...x, productos: editar ? x.productos.map((p) => (p.id === editar.id ? { ...p, ...datos } : p)) : [...x.productos, { ...datos, id: nuevoId() }] }), editar ? "Producto actualizado" : "Producto agregado");
        }} />}
      {borrar && <Confirmar titulo="¿Eliminar producto?" texto={`${borrar.nombre} se quitará del inventario.`} onCerrar={() => setBorrar(null)} onSi={() => cambiar((x) => ({ ...x, productos: x.productos.filter((p) => p.id !== borrar.id) }), "Producto eliminado")} />}
    </div>
  );
}

/* ================= Venta de productos ================= */
export function Ventas() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState(false);
  const [anular, setAnular] = useState<Venta | null>(null);
  const delMes = d.ventas.filter((v) => v.fecha.startsWith(mesActual()));
  const hay = d.productos.filter((p) => p.stock >= 1), lista = d.ventas.slice(0, 100);
  return (
    <div className="space-y-6">
      <Encabezado titulo="Venta de productos" desc="Cada venta descuenta el stock, anota el cobro y queda en el historial de la clienta"><Boton disabled={!hay.length || !d.clientes.length} onClick={() => setForm(true)}><Plus className="h-4 w-4" />Registrar venta</Boton></Encabezado>
      <div className="grid gap-4 sm:grid-cols-2"><Cifra nombre="Ventas del Mes" valor={delMes.length} nota="Registradas este mes" /><Cifra nombre="Total del Mes" valor={pesos(delMes.reduce((s, v) => s + v.precio * v.cantidad, 0))} nota="Solo productos" /></div>
      <Bloque titulo="Ventas Recientes" desc={d.ventas.length > 100 ? "Las últimas 100." : undefined}><div className="space-y-3">{lista.map((v) => (
        <div key={v.id} className={fila}>
          <div className="min-w-0"><p className="font-medium">{v.producto} × {v.cantidad}</p><p className="text-sm text-muted-foreground">{nombre(d.clientes, v.clienteId)} · {fechaTexto(v.fecha)}</p></div>
          <div className="flex items-center gap-4"><p className="text-lg font-bold">{pesos(v.precio * v.cantidad)}</p><Boton variante="outline" tam="sm" onClick={() => setAnular(v)}>Anular</Boton></div>
        </div>))}</div>{!lista.length && <Vacio>{!d.clientes.length ? "Agrega primero una clienta en CRM." : !hay.length ? "Agrega primero productos con stock en Inventario." : "No hay ventas registradas."}</Vacio>}</Bloque>
      {form && <Formulario titulo="Registrar venta" boton="Registrar venta" inicial={{ cantidad: "1", fecha: hoy() }} onCerrar={() => setForm(false)}
        campos={[{ k: "clienteId", label: "Cliente", tipo: "select", opciones: [...d.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => [c.id, c.nombre]) }, { k: "productoId", label: "Producto", tipo: "select", opciones: hay.map((p) => [p.id, `${p.nombre} · ${pesos(p.precio)} · quedan ${p.stock}`]) }, { k: "cantidad", label: "Cantidad", tipo: "number", min: 1 }, { k: "fecha", label: "Fecha", tipo: "date" }]}
        onGuardar={(v) => {
          const p = d.productos.find((x) => x.id === v.productoId)!;
          return cambiar((x) => ({ ...x, ventas: [{ id: nuevoId(), clienteId: v.clienteId, productoId: p.id, producto: p.nombre, precio: p.precio, cantidad: Number(v.cantidad), fecha: v.fecha }, ...x.ventas] }), "Venta registrada");
        }} />}
      {anular && <Confirmar titulo="¿Anular la venta?" texto={`${anular.producto} × ${anular.cantidad}. El producto vuelve al stock y el cobro se quita.`} boton="Anular venta" onCerrar={() => setAnular(null)} onSi={() => cambiar((x) => ({ ...x, ventas: x.ventas.filter((v) => v.id !== anular.id) }), "Venta anulada")} />}
    </div>
  );
}

/* ================= Proveedores ================= */
export function Proveedores() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState<Proveedor | "nuevo" | null>(null);
  const [ver, setVer] = useState<Proveedor | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  const dato = "flex min-w-0 items-center gap-2 text-sm text-muted-foreground";
  const suyas = ver ? d.ordenes.filter((o) => o.proveedorId === ver.id) : [];
  return (
    <div className="space-y-6">
      <Encabezado titulo="Proveedores" desc="Gestión de proveedores y contactos"><Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Agregar Proveedor</Boton></Encabezado>
      <div className="grid gap-4 sm:grid-cols-3">
        <Cifra nombre="Total Proveedores" valor={d.proveedores.length} nota={`${d.proveedores.filter((p) => p.estado === "activo").length} activos`} />
        <Cifra nombre="Categorías" valor={new Set(d.proveedores.map((p) => p.categoria)).size} nota="Diferentes tipos" />
        <Cifra nombre="Pedidos Mes Actual" valor={d.ordenes.filter((o) => o.fecha.startsWith(mesActual())).length} nota="Órdenes de compra" />
      </div>
      <Bloque titulo="Lista de Proveedores"><div className="space-y-3">{d.proveedores.map((p) => (
        <div key={p.id} className={fila}>
          <div className="min-w-0 space-y-2">
            <p className="flex flex-wrap items-center gap-3 text-lg font-semibold">{p.nombre}<Etiqueta tono={p.estado === "activo" ? "verde" : "gris"}>{mayus(p.estado)}</Etiqueta></p>
            <div className="grid gap-x-6 gap-y-1.5 md:grid-cols-2"><span className={dato}><Mail className="h-4 w-4 shrink-0" /><span className="break-all">{p.email}</span></span><span className={dato}><Phone className="h-4 w-4 shrink-0" />{p.telefono}</span><span className={dato}><MapPin className="h-4 w-4 shrink-0" />{p.ubicacion}</span><span className={dato}>Categoría: {p.categoria}</span></div>
            <p className="text-sm text-muted-foreground">Contacto: <span className="font-medium text-foreground">{p.contacto}</span></p>
          </div>
          <Boton variante="outline" tam="sm" onClick={() => setVer(p)}>Ver Detalles</Boton>
        </div>))}</div>{!d.proveedores.length && <Vacio>No hay proveedores registrados.</Vacio>}</Bloque>
      {ver && <Dialogo titulo={ver.nombre} desc={`${ver.categoria} · ${ver.ubicacion}`} onCerrar={() => setVer(null)}>
        <p className="mb-2 text-sm font-medium">Órdenes de compra</p>
        {suyas.length ? <ul className="mb-4 divide-y rounded-lg border">{suyas.map((o) => <li key={o.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span>{o.id} · {fechaTexto(o.fecha)}</span><b>{pesos(o.total)}</b></li>)}</ul> : <Vacio>Aún no tiene órdenes.</Vacio>}
        <div className="flex justify-end"><Boton onClick={() => { setForm(ver); setVer(null); }}><Pencil className="h-4 w-4" />Editar proveedor</Boton></div>
      </Dialogo>}
      {form && <Formulario titulo={editar ? "Editar proveedor" : "Agregar Proveedor"} inicial={editar ? { ...editar } : { estado: "activo" }} onCerrar={() => setForm(null)}
        campos={[{ k: "nombre", label: "Nombre" }, { k: "contacto", label: "Persona de contacto" }, { k: "email", label: "Email", tipo: "email" }, { k: "telefono", label: "Teléfono", tipo: "tel" }, { k: "categoria", label: "Categoría" }, { k: "ubicacion", label: "Ubicación" }, { k: "estado", label: "Estado", tipo: "select", opciones: [["activo", "Activo"], ["inactivo", "Inactivo"]] }]}
        onGuardar={(v) => {
          const datos = v as unknown as Omit<Proveedor, "id">;
          return cambiar((x) => ({ ...x, proveedores: editar ? x.proveedores.map((p) => (p.id === editar.id ? { ...datos, id: p.id } : p)) : [...x.proveedores, { ...datos, id: nuevoId() }] }), editar ? "Proveedor actualizado" : "Proveedor agregado");
        }} />}
    </div>
  );
}

/* ================= Compras ================= */
const ORDEN: Record<EstadoOrden, { t: string; tono: Tono; I: typeof Truck }> = {
  pendiente: { t: "Pendiente", tono: "ambar", I: Clock }, "en-transito": { t: "En Tránsito", tono: "azul", I: Truck },
  entregado: { t: "Entregado", tono: "verde", I: CheckCircle2 }, cancelado: { t: "Cancelado", tono: "rojo", I: XCircle },
};
export function Compras() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState<Orden | "nueva" | null>(null);
  const editar = form && form !== "nueva" ? form : null;
  const delMes = d.ordenes.filter((o) => o.fecha.startsWith(mesActual()));
  return (
    <div className="space-y-6">
      <Encabezado titulo="Órdenes de Compra" desc="Gestión de compras y pedidos a proveedores"><Boton onClick={() => setForm("nueva")}><Plus className="h-4 w-4" />Nueva Orden de Compra</Boton></Encabezado>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Cifra nombre="Total Órdenes" valor={delMes.length} nota="Este mes" />
        <Cifra nombre="Entregadas" valor={delMes.filter((o) => o.estado === "entregado").length} icono={CheckCircle2} nota="Este mes" />
        <Cifra nombre="Pendientes" valor={d.ordenes.filter((o) => o.estado === "pendiente" || o.estado === "en-transito").length} icono={Clock} nota="En proceso" />
        <Cifra nombre="Total Invertido" valor={pesos(delMes.filter((o) => o.estado !== "cancelado").reduce((s, o) => s + o.total, 0))} nota="Este mes, sin canceladas" />
      </div>
      <Bloque titulo="Órdenes Recientes"><div className="space-y-3">{d.ordenes.map((o) => {
        const { t, tono, I } = ORDEN[o.estado];
        return (
          <div key={o.id} className={fila}>
            <div className="space-y-2"><p className="flex flex-wrap items-center gap-3 font-semibold">{o.id}<Etiqueta tono={tono}><I className="h-3 w-3" />{t}</Etiqueta></p>
              <p className="text-sm">{nombre(d.proveedores, o.proveedorId)} · {o.productos} productos</p>
              <p className="text-sm text-muted-foreground">Pedido {fechaTexto(o.fecha)}{o.entrega && ` · Entrega ${fechaTexto(o.entrega)}`}</p></div>
            <div className="flex items-center gap-4"><div className="sm:text-right"><p className="text-sm text-muted-foreground">Total</p><p className="text-xl font-bold">{pesos(o.total)}</p></div><Boton variante="outline" tam="sm" onClick={() => setForm(o)}>Ver Detalles</Boton></div>
          </div>);
      })}</div>{!d.ordenes.length && <Vacio>{d.proveedores.length ? "No hay órdenes registradas." : "Agrega primero un proveedor para poder crear órdenes."}</Vacio>}</Bloque>
      {form && <Formulario titulo={editar ? `Orden ${editar.id}` : "Nueva Orden de Compra"} onCerrar={() => setForm(null)}
        inicial={editar ? { ...editar, productos: String(editar.productos), total: String(editar.total) } : { fecha: hoy(), entrega: sumarDias(hoy(), 7), estado: "pendiente" }}
        campos={[{ k: "proveedorId", label: "Proveedor", tipo: "select", opciones: d.proveedores.map((p) => [p.id, p.nombre]) }, { k: "productos", label: "Cantidad de productos", tipo: "number", min: 1 }, { k: "total", label: "Total", tipo: "number", min: 0, paso: "0.01" }, { k: "fecha", label: "Fecha del pedido", tipo: "date" }, { k: "entrega", label: "Fecha de entrega", tipo: "date", opcional: true }, { k: "estado", label: "Estado", tipo: "select", opciones: Object.entries(ORDEN).map(([a, b]) => [a, b.t]) }]}
        onGuardar={(v) => {
          const datos = { proveedorId: v.proveedorId, productos: Number(v.productos), total: Number(v.total), fecha: v.fecha, entrega: v.entrega, estado: v.estado as EstadoOrden };
          return cambiar((x) => {
            const n = Math.max(0, ...x.ordenes.map((o) => Number(o.id.slice(4)) || 0)) + 1;
            return { ...x, ordenes: editar ? x.ordenes.map((o) => (o.id === editar.id ? { ...datos, id: o.id } : o)) : [{ ...datos, id: `ORD-${String(n).padStart(3, "0")}` }, ...x.ordenes] };
          }, editar ? "Orden actualizada" : "Orden creada");
        }} />}
    </div>
  );
}

/* ================= Contabilidad ================= */
export function Contabilidad() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState(false);
  const [borrar, setBorrar] = useState<Movimiento | null>(null);
  const mes = mesActual();
  const suma = (t: string) => d.movimientos.filter((m) => m.tipo === t && m.fecha.startsWith(mes)).reduce((s, m) => s + m.monto, 0);
  const ing = suma("ingreso"), egr = suma("egreso");
  return (
    <div className="space-y-6">
      <Encabezado titulo="Cobros y pagos" desc="Contabilidad: lo que entra, lo que sale y tus costos"><Boton onClick={() => setForm(true)}><Plus className="h-4 w-4" />Registrar cobro o pago</Boton></Encabezado>
      <div className="grid gap-4 sm:grid-cols-3">
        <Cifra nombre="Ingresos del Mes" valor={pesos(ing)} icono={TrendingUp} nota="Incluye citas finalizadas y productos" />
        <Cifra nombre="Egresos del Mes" valor={pesos(egr)} icono={TrendingDown} nota="Gastos registrados" />
        <Cifra nombre="Balance" valor={pesos(ing - egr).replace("$-", "-$")} icono={DollarSign} nota={ing >= egr ? "Ingresos por encima de los gastos" : "Gastos por encima de los ingresos"} />
      </div>
      <Bloque titulo="Transacciones Recientes"><div className="space-y-3">{[...d.movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((m) => {
        const ingreso = m.tipo === "ingreso", I = ingreso ? TrendingUp : TrendingDown;
        return (
          <div key={m.id} className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="flex min-w-0 items-center gap-4"><span className={cx("rounded-full p-2", ingreso ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}><I className="h-4 w-4" /></span><div className="min-w-0"><p className="font-medium">{m.concepto}</p><p className="text-sm text-muted-foreground">{fechaTexto(m.fecha)}{m.medio && ` · ${medioTexto(m.medio)}`}</p></div></div>
            <div className="flex shrink-0 items-center gap-3"><p className={cx("text-lg font-bold", ingreso ? "text-green-700" : "text-red-700")}>{ingreso ? "+" : "-"}{pesos(m.monto)}</p>
              {!m.citaId && !m.ventaId && <Boton variante="outline" tam="icon" aria-label={`Eliminar ${m.concepto}`} title="Eliminar" onClick={() => setBorrar(m)}><Trash2 className="h-4 w-4 text-destructive" /></Boton>}</div>
          </div>);
      })}</div>{!d.movimientos.length && <Vacio>No hay transacciones registradas.</Vacio>}</Bloque>
      {borrar && <Confirmar titulo="¿Eliminar transacción?" texto={`${borrar.concepto}, por ${pesos(borrar.monto)}. Esta acción no se puede deshacer.`} onCerrar={() => setBorrar(null)} onSi={() => cambiar((x) => ({ ...x, movimientos: x.movimientos.filter((m) => m.id !== borrar.id) }), "Transacción eliminada")} />}
      {form && <Formulario titulo="Registrar cobro o pago" inicial={{ fecha: hoy(), tipo: "ingreso" }} onCerrar={() => setForm(false)}
        campos={[{ k: "tipo", label: "Tipo", tipo: "select", opciones: [["ingreso", "Cobro (ingreso)"], ["egreso", "Pago o costo (egreso)"]] }, { k: "concepto", label: "Concepto" }, { k: "monto", label: "Monto", tipo: "number", min: 0, paso: "0.01" }, { k: "fecha", label: "Fecha", tipo: "date" }]}
        onGuardar={(v) => cambiar((x) => ({ ...x, movimientos: [...x.movimientos, { id: nuevoId(), tipo: v.tipo as "ingreso", concepto: v.concepto, monto: Number(v.monto), fecha: v.fecha }] }), "Transacción guardada")} />}
    </div>
  );
}

/* ================= Marketing ================= */
const REDES: Record<Plataforma, { t: string; I: typeof Instagram }> = {
  instagram: { t: "Instagram", I: Instagram }, facebook: { t: "Facebook", I: Facebook }, tiktok: { t: "TikTok", I: Music2 },
};
export function Marketing() {
  const { d, cambiar } = useKomni();
  const [form, setForm] = useState<Campana | "nueva" | null>(null);
  const editar = form && form !== "nueva" ? form : null;
  const n = (x: number) => x.toLocaleString("es-MX"), suma = (l: Campana[], k: "alcance" | "presupuesto" | "gastado") => l.reduce((s, c) => s + c[k], 0);
  const activas = d.campanas.filter((c) => c.estado === "activa").length;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Marketing" desc="Gestiona tus campañas y su rendimiento en redes sociales"><Boton onClick={() => setForm("nueva")}><Plus className="h-4 w-4" />Nueva Campaña</Boton></Encabezado>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Cifra nombre="Campañas Activas" valor={activas} nota={`${d.campanas.length - activas} completadas`} /><Cifra nombre="Alcance Total" valor={n(suma(d.campanas, "alcance"))} nota="Suma de tus campañas" />
        <Cifra nombre="Presupuesto" valor={pesos(suma(d.campanas, "presupuesto"))} nota="Suma de tus campañas" /><Cifra nombre="Gastado" valor={pesos(suma(d.campanas, "gastado"))} nota="Suma de tus campañas" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">{(Object.keys(REDES) as Plataforma[]).map((k) => { const r = REDES[k], l = d.campanas.filter((c) => c.plataforma === k); return <Bloque key={k} titulo={r.t} extra={<r.I className="h-5 w-5 text-primary" />}>
        <dl className="space-y-2.5 text-sm">{[["Campañas", l.length], ["Alcance", n(suma(l, "alcance"))], ["Gastado", pesos(suma(l, "gastado"))]].map(([a, b]) => <div key={a} className="flex justify-between"><dt className="text-muted-foreground">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl></Bloque>; })}</div>
      <Bloque titulo="Campañas" desc="Komni no está conectado a las redes: actualiza las cifras de cada campaña con Editar."><div className="space-y-3">{d.campanas.map((c) => {
        const { I, t } = REDES[c.plataforma];
        return (
          <div key={c.id} className={fila}>
            <div className="flex min-w-0 items-center gap-4"><span className="rounded-full bg-primary/10 p-3 text-primary"><I className="h-4 w-4" /></span><div><p className="font-semibold">{c.nombre}</p><p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">{t}<Etiqueta tono={c.estado === "activa" ? "verde" : "gris"}>{mayus(c.estado)}</Etiqueta></p></div></div>
            <div className="flex flex-wrap items-center gap-6 text-sm"><div><p className="text-muted-foreground">Alcance</p><b>{n(c.alcance)}</b></div><div><p className="text-muted-foreground">Engagement</p><b>{c.engagement}%</b></div>
              <div className="w-40"><p className="mb-1 flex justify-between"><span className="text-muted-foreground">Gasto</span><b>{pesos(c.gastado)}/{pesos(c.presupuesto)}</b></p><Progreso nombre={`Presupuesto de ${c.nombre}`} valor={(c.gastado / (c.presupuesto || 1)) * 100} /></div>
              <Boton variante="outline" tam="sm" onClick={() => setForm(c)}><Pencil className="h-4 w-4" />Editar</Boton></div>
          </div>);
      })}</div>{!d.campanas.length && <Vacio>No hay campañas registradas.</Vacio>}</Bloque>
      {form && <Formulario titulo={editar ? "Editar campaña" : "Nueva Campaña"} onCerrar={() => setForm(null)}
        inicial={editar ? { ...editar, alcance: String(editar.alcance), engagement: String(editar.engagement), presupuesto: String(editar.presupuesto), gastado: String(editar.gastado) } : { alcance: "0", engagement: "0", gastado: "0", estado: "activa" }}
        campos={[{ k: "nombre", label: "Nombre de la campaña" }, { k: "plataforma", label: "Red social", tipo: "select", opciones: Object.entries(REDES).map(([a, b]) => [a, b.t]) }, { k: "presupuesto", label: "Presupuesto", tipo: "number", min: 0, paso: "0.01" }, { k: "gastado", label: "Gastado", tipo: "number", min: 0, paso: "0.01" }, { k: "alcance", label: "Alcance", tipo: "number", min: 0 }, { k: "engagement", label: "Engagement (%)", tipo: "number", min: 0, paso: "0.1" }, { k: "estado", label: "Estado", tipo: "select", opciones: [["activa", "Activa"], ["completada", "Completada"]] }]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, plataforma: v.plataforma as Plataforma, estado: v.estado as Campana["estado"], presupuesto: Number(v.presupuesto), gastado: Number(v.gastado), alcance: Number(v.alcance), engagement: Number(v.engagement) };
          return cambiar((x) => ({ ...x, campanas: editar ? x.campanas.map((c) => (c.id === editar.id ? { ...c, ...datos } : c)) : [{ ...datos, id: nuevoId() }, ...x.campanas] }), editar ? "Campaña actualizada" : "Campaña creada");
        }} />}
    </div>
  );
}
