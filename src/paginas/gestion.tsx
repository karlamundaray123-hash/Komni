import { useState } from "react";
import { Calendar, Clock, DollarSign, Facebook, Instagram, Mail, MapPin, Music2, Package, Pencil, Phone, Plus, Search, Trash2, TrendingDown, TrendingUp, Truck, Users, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cambiarEstado, estaLibre, fechaTexto, HORARIOS, hoy, mesActual, nuevoId, pesos, sumarDias, sumarMeses, useKomni, type Cita, type Cliente, type Empleado, type EstadoCita, type EstadoOrden, type Orden, type Plataforma, type Producto, type Proveedor } from "../datos";
import { Bloque, Boton, Calendario, Cifra, claseCampo, Confirmar, cx, Dialogo, Encabezado, Etiqueta, Formulario, mayus, Progreso, Tarjeta, TONO_CITA, Vacio, type Tono } from "../ui";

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
      <Encabezado titulo="Dashboard" desc="Vista general de tu centro de estética" />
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
  const visibles = d.citas.filter((c) => !emp || c.empleadoId === emp);
  const delDia = visibles.filter((c) => c.fecha === dia).sort(porHora);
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
                      const dur = d.servicios.find((s) => s.id === c.servicioId)?.duracion ?? 30;
                      if (c.estado === "cancelada" && !estaLibre(d, c.empleadoId, c.fecha, c.hora, dur, c.id)) return avisar("Ese horario ya lo ocupa otra cita.");
                      cambiar((x) => cambiarEstado(x, c.id, nuevo)); avisar(`Cita ${nuevo}`);
                    }}>
                    {ESTADOS.map((x) => <option key={x} value={x}>{mayus(x)}</option>)}
                  </select>
                  <Boton variante="outline" tam="sm" onClick={() => setForm(c)}><Pencil className="h-4 w-4" />Editar</Boton>
                </div>
              </div>);
          })}</div> : <Vacio>No hay citas programadas para este día.</Vacio>}
        </Bloque>
      </div>
      {form && <Formulario titulo={editar ? "Editar cita" : "Nueva Cita"} boton={editar ? "Guardar cambios" : "Guardar cita"} onCerrar={() => setForm(null)}
        inicial={editar ? { ...editar } : { fecha: dia, empleadoId: emp, hora: "" }}
        campos={[
          { k: "clienteId", label: "Cliente", tipo: "select", opciones: d.clientes.map((c) => [c.id, c.nombre]) },
          { k: "servicioId", label: "Servicio", tipo: "select", opciones: d.servicios.map((s) => [s.id, `${s.nombre} · ${s.duracion} min · ${pesos(s.precio)}`]) },
          { k: "empleadoId", label: "Profesional", tipo: "select", opciones: d.empleados.map((e) => [e.id, `${e.nombre} · ${e.puesto}`]) },
          { k: "fecha", label: "Fecha", tipo: "date" },
          { k: "hora", label: "Hora", tipo: "select", opciones: HORARIOS.map((h) => [h, h]) },
          { k: "notas", label: "Notas", tipo: "textarea", opcional: true },
        ]}
        onGuardar={(v) => {
          const s = d.servicios.find((x) => x.id === v.servicioId)!;
          if (editar?.estado !== "cancelada" && !estaLibre(d, v.empleadoId, v.fecha, v.hora, s.duracion, editar?.id)) return `${nombre(d.empleados, v.empleadoId)} ya tiene una cita a esa hora. Elige otro horario.`;
          const datos = { clienteId: v.clienteId, servicioId: v.servicioId, empleadoId: v.empleadoId, fecha: v.fecha, hora: v.hora, notas: v.notas };
          cambiar((x) => editar
            ? cambiarEstado({ ...x, citas: x.citas.map((c) => (c.id === editar.id ? { ...c, ...datos } : c)) }, editar.id, editar.estado)
            : { ...x, citas: [...x.citas, { ...datos, id: nuevoId(), estado: "programada", origen: "manual" }] });
          setDia(v.fecha); avisar(editar ? "Cita actualizada" : "Cita guardada");
        }} />}
    </div>
  );
}

/* ================= Clientes ================= */
export function Clientes() {
  const { d, cambiar, avisar } = useKomni();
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
              <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground"><span className="break-all">{c.email || "Sin email"}</span><span>{c.telefono || "Sin teléfono"}</span></p>
              {c.notas && <p className="mt-1 text-sm text-muted-foreground">{c.notas}</p>}</div>
            <div className="flex items-center gap-4">
              <div className="text-sm sm:text-right"><p className="text-muted-foreground">Registrado</p><p className="font-medium">{fechaTexto(c.creado)}</p></div>
              <div className="flex gap-2">
                <Boton variante="outline" tam="icon" aria-label={`Ver historial de ${c.nombre}`} title="Ver historial de citas" onClick={() => setVer(c)}><Calendar className="h-4 w-4" /></Boton>
                <Boton variante="outline" tam="icon" aria-label={`Editar a ${c.nombre}`} title="Editar" onClick={() => setForm(c)}><Pencil className="h-4 w-4" /></Boton>
                <Boton variante="outline" tam="icon" aria-label={`Eliminar a ${c.nombre}`} title="Eliminar" onClick={() => setBorrar(c)}><Trash2 className="h-4 w-4 text-destructive" /></Boton>
              </div>
            </div>
          </div>))}</div> : <Vacio>{q ? "No se encontraron clientes" : "No hay clientes registrados"}</Vacio>}
      </Tarjeta>
      {form && <Formulario titulo={editar ? "Editar Cliente" : "Agregar Nuevo Cliente"} boton={editar ? "Guardar Cambios" : "Guardar Cliente"} inicial={editar ? { ...editar } : {}} onCerrar={() => setForm(null)}
        campos={[
          { k: "nombre", label: "Nombre", ejemplo: "Nombre completo" }, { k: "email", label: "Email", tipo: "email", opcional: true, ejemplo: "correo@ejemplo.com" },
          { k: "telefono", label: "Teléfono", tipo: "tel", opcional: true, ejemplo: "555-0101" }, { k: "notas", label: "Notas", tipo: "textarea", opcional: true, ejemplo: "Notas adicionales sobre el cliente" },
        ]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, email: v.email, telefono: v.telefono, notas: v.notas };
          cambiar((x) => ({ ...x, clientes: editar ? x.clientes.map((c) => (c.id === editar.id ? { ...c, ...datos } : c)) : [{ ...datos, id: nuevoId(), creado: hoy() }, ...x.clientes] }));
          avisar(editar ? "Cliente actualizado exitosamente" : "Cliente creado exitosamente");
        }} />}
      {borrar && <Confirmar titulo="¿Eliminar cliente?" texto={`${borrar.nombre} y sus citas se eliminarán. Esta acción no se puede deshacer.`} onCerrar={() => setBorrar(null)}
        onSi={() => { cambiar((x) => ({ ...x, clientes: x.clientes.filter((c) => c.id !== borrar.id), citas: x.citas.filter((c) => c.clienteId !== borrar.id) })); avisar("Cliente eliminado exitosamente"); }} />}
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
    <Dialogo titulo={`Historial de Citas - ${cliente.nombre}`} ancho="max-w-2xl" onCerrar={onCerrar}>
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
    </Dialogo>
  );
}

/* ================= Empleados ================= */
export function Empleados() {
  const { d, cambiar, avisar, sesion } = useKomni();
  const [form, setForm] = useState<Empleado | "nuevo" | null>(null);
  const editar = form && form !== "nuevo" ? form : null;
  const admin = sesion?.rol === "admin", mes = mesActual();
  const pct = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  return (
    <div className="space-y-6">
      <Encabezado titulo="Empleados" desc="Gestiona tu equipo de trabajo y seguimiento de KPIs">{admin && <Boton onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Nuevo Empleado</Boton>}</Encabezado>
      {d.empleados.map((e) => {
        const citas = d.citas.filter((c) => c.empleadoId === e.id && c.fecha.startsWith(mes) && c.estado !== "cancelada");
        const top = d.servicios.map((s) => ({ n: s.nombre, v: citas.filter((c) => c.servicioId === s.id).length })).filter((x) => x.v).sort((a, b) => b.v - a.v).slice(0, 3);
        const k = admin ? e.kpis : undefined;
        return (
          <Bloque key={e.id} titulo={<span className="flex items-center gap-3"><span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: e.color }} />{e.nombre}</span>} desc={e.puesto}
            extra={<div className="flex items-center gap-4">{k && <div className="sm:text-right"><p className="text-sm text-muted-foreground">Bono Ganado</p><p className="text-2xl font-bold text-primary">{pesos(k.bono)}</p><p className="text-xs text-muted-foreground">de {pesos(k.bonoMax)}</p></div>}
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
      {form && <Formulario titulo={editar ? "Editar empleado" : "Nuevo Empleado"} onCerrar={() => setForm(null)}
        inicial={editar ? { nombre: editar.nombre, puesto: editar.puesto, comision: String(editar.comision), color: editar.color } : { color: "#00748a", comision: "0" }}
        campos={[{ k: "nombre", label: "Nombre", ejemplo: "Nombre completo" }, { k: "puesto", label: "Puesto", ejemplo: "Ej. Estilista" }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5" }, { k: "color", label: "Color en la agenda", tipo: "color" }]}
        onGuardar={(v) => {
          const datos = { nombre: v.nombre, puesto: v.puesto, comision: Number(v.comision), color: v.color };
          cambiar((x) => ({ ...x, empleados: editar ? x.empleados.map((e) => (e.id === editar.id ? { ...e, ...datos } : e)) : [...x.empleados, { ...datos, id: nuevoId() }] }));
          avisar(editar ? "Empleado actualizado" : "Empleado agregado");
        }} />}
    </div>
  );
}

/* ================= Inventario ================= */
export function Inventario() {
  const { d, cambiar, avisar } = useKomni();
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
          cambiar((x) => ({ ...x, productos: editar ? x.productos.map((p) => (p.id === editar.id ? { ...p, ...datos } : p)) : [...x.productos, { ...datos, id: nuevoId() }] }));
          avisar(editar ? "Producto actualizado" : "Producto agregado");
        }} />}
      {borrar && <Confirmar titulo="¿Eliminar producto?" texto={`${borrar.nombre} se quitará del inventario.`} onCerrar={() => setBorrar(null)} onSi={() => { cambiar((x) => ({ ...x, productos: x.productos.filter((p) => p.id !== borrar.id) })); avisar("Producto eliminado"); }} />}
    </div>
  );
}

/* ================= Proveedores ================= */
export function Proveedores() {
  const { d, cambiar, avisar } = useKomni();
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
        </div>))}</div></Bloque>
      {ver && <Dialogo titulo={ver.nombre} desc={`${ver.categoria} · ${ver.ubicacion}`} onCerrar={() => setVer(null)}>
        <p className="mb-2 text-sm font-medium">Órdenes de compra</p>
        {suyas.length ? <ul className="mb-4 divide-y rounded-lg border">{suyas.map((o) => <li key={o.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span>{o.id} · {fechaTexto(o.fecha)}</span><b>{pesos(o.total)}</b></li>)}</ul> : <Vacio>Aún no tiene órdenes.</Vacio>}
        <div className="flex justify-end"><Boton onClick={() => { setForm(ver); setVer(null); }}><Pencil className="h-4 w-4" />Editar proveedor</Boton></div>
      </Dialogo>}
      {form && <Formulario titulo={editar ? "Editar proveedor" : "Agregar Proveedor"} inicial={editar ? { ...editar } : { estado: "activo" }} onCerrar={() => setForm(null)}
        campos={[{ k: "nombre", label: "Nombre" }, { k: "contacto", label: "Persona de contacto" }, { k: "email", label: "Email", tipo: "email" }, { k: "telefono", label: "Teléfono", tipo: "tel" }, { k: "categoria", label: "Categoría" }, { k: "ubicacion", label: "Ubicación" }, { k: "estado", label: "Estado", tipo: "select", opciones: [["activo", "Activo"], ["inactivo", "Inactivo"]] }]}
        onGuardar={(v) => {
          const datos = v as unknown as Omit<Proveedor, "id">;
          cambiar((x) => ({ ...x, proveedores: editar ? x.proveedores.map((p) => (p.id === editar.id ? { ...datos, id: p.id } : p)) : [...x.proveedores, { ...datos, id: nuevoId() }] }));
          avisar(editar ? "Proveedor actualizado" : "Proveedor agregado");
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
  const { d, cambiar, avisar } = useKomni();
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
      })}</div></Bloque>
      {form && <Formulario titulo={editar ? `Orden ${editar.id}` : "Nueva Orden de Compra"} onCerrar={() => setForm(null)}
        inicial={editar ? { ...editar, productos: String(editar.productos), total: String(editar.total) } : { fecha: hoy(), entrega: sumarDias(hoy(), 7), estado: "pendiente" }}
        campos={[{ k: "proveedorId", label: "Proveedor", tipo: "select", opciones: d.proveedores.map((p) => [p.id, p.nombre]) }, { k: "productos", label: "Cantidad de productos", tipo: "number", min: 1 }, { k: "total", label: "Total", tipo: "number", min: 0, paso: "0.01" }, { k: "fecha", label: "Fecha del pedido", tipo: "date" }, { k: "entrega", label: "Fecha de entrega", tipo: "date", opcional: true }, { k: "estado", label: "Estado", tipo: "select", opciones: Object.entries(ORDEN).map(([a, b]) => [a, b.t]) }]}
        onGuardar={(v) => {
          const datos = { proveedorId: v.proveedorId, productos: Number(v.productos), total: Number(v.total), fecha: v.fecha, entrega: v.entrega, estado: v.estado as EstadoOrden };
          cambiar((x) => {
            const n = Math.max(0, ...x.ordenes.map((o) => Number(o.id.slice(4)) || 0)) + 1;
            return { ...x, ordenes: editar ? x.ordenes.map((o) => (o.id === editar.id ? { ...datos, id: o.id } : o)) : [{ ...datos, id: `ORD-${String(n).padStart(3, "0")}` }, ...x.ordenes] };
          });
          avisar(editar ? "Orden actualizada" : "Orden creada");
        }} />}
    </div>
  );
}

/* ================= Contabilidad ================= */
export function Contabilidad() {
  const { d, cambiar, avisar } = useKomni();
  const [form, setForm] = useState(false);
  const mes = mesActual();
  const suma = (t: string) => d.movimientos.filter((m) => m.tipo === t && m.fecha.startsWith(mes)).reduce((s, m) => s + m.monto, 0);
  const ing = suma("ingreso"), egr = suma("egreso");
  return (
    <div className="space-y-6">
      <Encabezado titulo="Contabilidad" desc="Registros financieros y movimientos"><Boton onClick={() => setForm(true)}><Plus className="h-4 w-4" />Nueva Transacción</Boton></Encabezado>
      <div className="grid gap-4 sm:grid-cols-3">
        <Cifra nombre="Ingresos del Mes" valor={pesos(ing)} icono={TrendingUp} nota="Incluye las citas finalizadas" />
        <Cifra nombre="Egresos del Mes" valor={pesos(egr)} icono={TrendingDown} nota="Gastos registrados" />
        <Cifra nombre="Balance" valor={pesos(ing - egr).replace("$-", "-$")} icono={DollarSign} nota={ing >= egr ? "Ingresos por encima de los gastos" : "Gastos por encima de los ingresos"} />
      </div>
      <Bloque titulo="Transacciones Recientes"><div className="space-y-3">{[...d.movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((m) => {
        const ingreso = m.tipo === "ingreso", I = ingreso ? TrendingUp : TrendingDown;
        return (
          <div key={m.id} className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="flex min-w-0 items-center gap-4"><span className={cx("rounded-full p-2", ingreso ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}><I className="h-4 w-4" /></span><div className="min-w-0"><p className="font-medium">{m.concepto}</p><p className="text-sm text-muted-foreground">{fechaTexto(m.fecha)}</p></div></div>
            <p className={cx("shrink-0 text-lg font-bold", ingreso ? "text-green-700" : "text-red-700")}>{ingreso ? "+" : "-"}{pesos(m.monto)}</p>
          </div>);
      })}</div></Bloque>
      {form && <Formulario titulo="Nueva Transacción" inicial={{ fecha: hoy(), tipo: "ingreso" }} onCerrar={() => setForm(false)}
        campos={[{ k: "tipo", label: "Tipo", tipo: "select", opciones: [["ingreso", "Ingreso"], ["egreso", "Egreso"]] }, { k: "concepto", label: "Concepto" }, { k: "monto", label: "Monto", tipo: "number", min: 0, paso: "0.01" }, { k: "fecha", label: "Fecha", tipo: "date" }]}
        onGuardar={(v) => { cambiar((x) => ({ ...x, movimientos: [...x.movimientos, { id: nuevoId(), tipo: v.tipo as "ingreso", concepto: v.concepto, monto: Number(v.monto), fecha: v.fecha }] })); avisar("Transacción guardada"); }} />}
    </div>
  );
}

/* ================= Marketing ================= */
const REDES: Record<Plataforma, { t: string; I: typeof Instagram; seguidores: number; alcance: number; eng: number; pubs: number }> = {
  instagram: { t: "Instagram", I: Instagram, seguidores: 12500, alcance: 45000, eng: 8.5, pubs: 124 },
  facebook: { t: "Facebook", I: Facebook, seguidores: 8900, alcance: 32000, eng: 6.2, pubs: 98 },
  tiktok: { t: "TikTok", I: Music2, seguidores: 18300, alcance: 89000, eng: 12.3, pubs: 67 },
};
export function Marketing() {
  const { d, cambiar, avisar } = useKomni();
  const [form, setForm] = useState(false);
  const redes = Object.values(REDES), n = (x: number) => x.toLocaleString("es-MX");
  const activas = d.campanas.filter((c) => c.estado === "activa").length;
  return (
    <div className="space-y-6">
      <Encabezado titulo="Marketing" desc="Gestiona tus campañas y analiza el rendimiento en redes sociales"><Boton onClick={() => setForm(true)}><Plus className="h-4 w-4" />Nueva Campaña</Boton></Encabezado>
      <p className="rounded-lg border border-accent/50 bg-accent/10 px-4 py-3 text-sm">Las cifras de redes sociales son de ejemplo. Komni todavía no está conectado a Instagram, Facebook ni TikTok.</p>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Cifra nombre="Alcance Total" valor={n(redes.reduce((s, r) => s + r.alcance, 0))} nota="Suma de las tres redes" /><Cifra nombre="Engagement" valor={`${(redes.reduce((s, r) => s + r.eng, 0) / 3).toFixed(1)}%`} nota="Promedio" />
        <Cifra nombre="Seguidores" valor={n(redes.reduce((s, r) => s + r.seguidores, 0))} nota="Suma de las tres redes" /><Cifra nombre="Campañas Activas" valor={activas} nota={`${d.campanas.length - activas} completadas`} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">{redes.map((r) => <Bloque key={r.t} titulo={r.t} extra={<r.I className="h-5 w-5 text-primary" />}>
        <dl className="space-y-2.5 text-sm">{[["Seguidores", n(r.seguidores)], ["Alcance", n(r.alcance)], ["Engagement", `${r.eng}%`], ["Publicaciones", r.pubs]].map(([a, b]) => <div key={a} className="flex justify-between"><dt className="text-muted-foreground">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl></Bloque>)}</div>
      <Bloque titulo="Campañas" desc="Gestiona y monitorea tus campañas activas"><div className="space-y-3">{d.campanas.map((c) => {
        const { I, t } = REDES[c.plataforma];
        return (
          <div key={c.id} className={fila}>
            <div className="flex min-w-0 items-center gap-4"><span className="rounded-full bg-primary/10 p-3 text-primary"><I className="h-4 w-4" /></span><div><p className="font-semibold">{c.nombre}</p><p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">{t}<Etiqueta tono={c.estado === "activa" ? "verde" : "gris"}>{mayus(c.estado)}</Etiqueta></p></div></div>
            <div className="flex flex-wrap items-center gap-6 text-sm"><div><p className="text-muted-foreground">Alcance</p><b>{n(c.alcance)}</b></div><div><p className="text-muted-foreground">Engagement</p><b>{c.engagement}%</b></div>
              <div className="w-40"><p className="mb-1 flex justify-between"><span className="text-muted-foreground">Gasto</span><b>{pesos(c.gastado)}/{pesos(c.presupuesto)}</b></p><Progreso nombre={`Presupuesto de ${c.nombre}`} valor={(c.gastado / (c.presupuesto || 1)) * 100} /></div>
              <Boton variante="outline" tam="sm" onClick={() => { cambiar((x) => ({ ...x, campanas: x.campanas.map((k) => (k.id === c.id ? { ...k, estado: k.estado === "activa" ? "completada" : "activa" } : k)) })); avisar("Campaña actualizada"); }}>{c.estado === "activa" ? "Completar" : "Reactivar"}</Boton></div>
          </div>);
      })}</div></Bloque>
      {form && <Formulario titulo="Nueva Campaña" onCerrar={() => setForm(false)}
        campos={[{ k: "nombre", label: "Nombre de la campaña" }, { k: "plataforma", label: "Red social", tipo: "select", opciones: Object.entries(REDES).map(([a, b]) => [a, b.t]) }, { k: "presupuesto", label: "Presupuesto", tipo: "number", min: 1 }]}
        onGuardar={(v) => { cambiar((x) => ({ ...x, campanas: [{ id: nuevoId(), nombre: v.nombre, plataforma: v.plataforma as Plataforma, estado: "activa", alcance: 0, engagement: 0, presupuesto: Number(v.presupuesto), gastado: 0 }, ...x.campanas] })); avisar("Campaña creada"); }} />}
    </div>
  );
}
