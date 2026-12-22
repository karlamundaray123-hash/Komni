import { useState } from "react";
import { BarChart3, Calendar, CalendarClock, Copy, Package, Plus, ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import { claveValida, fechaTexto, hoy, mesActual, pesos, REGLA_CLAVE, useKomni, type Cita, type Rol, type Usuario } from "../datos";
import { Barras, Bloque, Boton, Cifra, claseCampo, Confirmar, cx, Dialogo, Encabezado, Etiqueta, Formulario, mayus, Meses, Tarjeta, TONO_CITA, Vacio, type Tono } from "../ui";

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
  admin: { t: "Administrador", tono: "rojo", info: "Acceso completo al sistema, incluyendo gestión de usuarios, KPIs de empleados y configuración." },
  staff: { t: "Empleado", tono: "marca", info: "Puede gestionar clientes, citas, inventario y ver reportes. No tiene acceso a KPIs ni gestión de usuarios." },
  professional: { t: "Profesional", tono: "azul", info: "Solo ve su perfil, sus turnos de hoy, sus turnos futuros y sus comisiones." },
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
  const libres = (u?: Usuario) => d.empleados.filter((e) => !d.usuarios.some((x) => x.empleadoId === e.id && x.id !== u?.id)).map((e) => [e.id, `${e.nombre} · ${e.puesto}`] as [string, string]);
  const directo = (x: Record<string, unknown>, exito: string) => cuenta(x, exito).then((e) => e && avisar(e));
  return (
    <div className="space-y-6">
      <Encabezado titulo="Gestión de Usuarios" desc="Administra quién entra a Komni y qué puede ver"><Boton onClick={() => setNuevo(true)}><Plus className="h-4 w-4" />Nuevo usuario</Boton></Encabezado>
      <Bloque titulo="Usuarios y Roles" desc="Asigna roles a los usuarios para controlar sus permisos en el sistema"><div className="space-y-3">{d.usuarios.map((u) => {
        const e = d.empleados.find((x) => x.id === u.empleadoId), yo = u.id === sesion.usuarioId;
        return (
          <div key={u.id} className="space-y-3 rounded-lg border p-4">
            <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1.4fr)_11rem_minmax(0,1.2fr)]">
              <div className="min-w-0"><p className="break-all font-medium">{u.email}{yo && " (tú)"}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Etiqueta tono={ROLES[u.rol].tono}>{ROLES[u.rol].t}</Etiqueta>{!u.activo && <Etiqueta>Sin acceso</Etiqueta>}Desde {fechaTexto(u.creado)}</p></div>
              <select aria-label={`Rol de ${u.email}`} value={u.rol} disabled={yo} className={cx(claseCampo, "h-10 disabled:opacity-60")} onChange={(ev) => directo({ accion: "rol", id: u.id, rol: ev.target.value }, "Rol actualizado")}>{OPC_ROL.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
              {u.rol === "professional" ? <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className={e ? "" : "text-muted-foreground"}>{e ? `${e.nombre} · ${e.comision}%` : "Sin vincular"}</span><Boton variante="outline" tam="sm" onClick={() => setVincular(u)}>{e ? "Editar" : "Vincular"}</Boton></div> : <span className="hidden text-sm text-muted-foreground lg:block">Sin ficha de profesional</span>}
            </div>
            {!yo && <div className="flex flex-wrap gap-2 border-t pt-3"><Boton variante="ghost" tam="sm" onClick={() => setClave(u)}>Nueva contraseña</Boton>{u.activo ? <Boton variante="ghost" tam="sm" onClick={() => setCerrar(u)}>Quitar acceso</Boton> : <Boton variante="ghost" tam="sm" onClick={() => directo({ accion: "activo", id: u.id, activo: true }, "Acceso devuelto")}>Devolver acceso</Boton>}</div>}
          </div>);
      })}</div></Bloque>
      <Tarjeta className="border-accent/50 bg-accent/10 p-5 sm:p-6"><h3 className="mb-3 text-lg font-semibold">Información sobre Roles</h3><dl className="space-y-2 text-sm">{Object.values(ROLES).map((r) => <div key={r.t}><dt className="inline font-semibold">{r.t}: </dt><dd className="inline">{r.info}</dd></div>)}</dl></Tarjeta>
      {nuevo && <Formulario titulo="Nuevo usuario" desc="Komni no envía correos: dale tú la contraseña temporal. La cambiará al entrar por primera vez." boton="Crear usuario" inicial={{ rol: "staff", comision: "0", clave: temporal() }} onCerrar={() => setNuevo(false)}
        campos={[{ k: "email", label: "Correo electrónico", tipo: "email", ejemplo: "ejemplo@correo.com" }, CLAVE, { k: "rol", label: "Rol", tipo: "select", opciones: OPC_ROL }, { k: "empleadoId", label: "Profesional", tipo: "select", opciones: libres(), si: (v) => v.rol === "professional" }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5", si: (v) => v.rol === "professional" }]}
        onGuardar={(v) => (claveValida(v.clave) ? cuenta({ accion: "crear", ...v, comision: Number(v.comision) }, "Usuario creado") : REGLA_CLAVE)} />}
      {clave && <Formulario titulo="Nueva contraseña" desc={`${clave.email} tendrá que entrar con esta contraseña temporal y elegir otra.`} boton="Cambiar contraseña" inicial={{ clave: temporal() }} onCerrar={() => setClave(null)} campos={[CLAVE]}
        onGuardar={(v) => (claveValida(v.clave) ? cuenta({ accion: "clave", id: clave.id, clave: v.clave }, "Contraseña cambiada") : REGLA_CLAVE)} />}
      {cerrar && <Confirmar titulo="¿Quitar el acceso?" texto={`${cerrar.email} no podrá entrar a Komni. Puedes devolverle el acceso cuando quieras.`} boton="Quitar acceso" onCerrar={() => setCerrar(null)} onSi={() => cuenta({ accion: "activo", id: cerrar.id, activo: false }, "Acceso quitado")} />}
      {vincular && <Formulario titulo="Vincular profesional" desc={`Elige a qué profesional corresponde ${vincular.email} y su porcentaje de comisión.`} onCerrar={() => setVincular(null)}
        inicial={{ empleadoId: vincular.empleadoId ?? "", comision: String(d.empleados.find((e) => e.id === vincular.empleadoId)?.comision ?? 0) }}
        campos={[{ k: "empleadoId", label: "Profesional", tipo: "select", opciones: libres(vincular) }, { k: "comision", label: "Comisión (%)", tipo: "number", min: 0, max: 100, paso: "0.5" }]}
        onGuardar={(v) => cuenta({ accion: "vincular", id: vincular.id, empleadoId: v.empleadoId, comision: Number(v.comision) }, "Profesional vinculada")} />}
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
  const [mes, setMes] = useState(mesActual());
  const u = d.usuarios.find((x) => x.id === sesion.usuarioId), yo = d.empleados.find((e) => e.id === u?.empleadoId);
  if (!yo) return <div className="py-24 text-center"><h2 className="text-2xl font-bold">Tu cuenta aún no está vinculada</h2><p className="mx-auto mt-2 max-w-md text-muted-foreground">Pide a la administración que vincule tu cuenta con tu ficha de profesional para ver tus turnos y comisiones.</p></div>;
  const h = hoy();
  const mias = d.citas.filter((c) => c.empleadoId === yo.id && c.estado !== "cancelada").sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const deHoy = mias.filter((c) => c.fecha === h), futuras = mias.filter((c) => c.fecha > h), hechas = mias.filter((c) => c.estado === "finalizada" && c.fecha.startsWith(mes));
  const serv = (c: Cita) => d.servicios.find((s) => s.id === c.servicioId), cli = (c: Cita) => d.clientes.find((k) => k.id === c.clienteId)?.nombre ?? "Clienta sin nombre";
  const total = hechas.reduce((s, c) => s + c.precio, 0);
  const turno = (c: Cita, conFecha: boolean) => (
    <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg border p-4"><div className="flex min-w-0 items-center gap-4"><div className="shrink-0 rounded-lg bg-secondary px-3 py-2 text-center"><p className="text-lg font-semibold leading-none text-primary">{c.hora}</p>{conFecha && <p className="mt-1 text-xs text-muted-foreground">{fechaTexto(c.fecha, { weekday: "short", day: "numeric", month: "short" })}</p>}</div><div className="min-w-0"><p className="font-medium">{cli(c)}</p><p className="text-sm text-muted-foreground">{serv(c)?.nombre}</p></div></div><Etiqueta tono={TONO_CITA[c.estado]}>{mayus(c.estado)}</Etiqueta></li>);
  return (
    <div className="space-y-6">
      <Tarjeta className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold text-white" style={{ background: yo.color }}>{yo.nombre[0]}</span>
        <div className="min-w-0 flex-1"><p className="text-sm text-muted-foreground">Mi perfil</p><h2 className="text-3xl font-bold tracking-tight">{yo.nombre}</h2><p className="text-muted-foreground">{yo.puesto}</p></div>
        <div className="rounded-lg border border-accent/50 bg-accent/10 px-4 py-3 text-center"><p className="text-xs text-muted-foreground">Mi comisión</p><p className="text-2xl font-bold text-primary">{yo.comision}%</p></div>
      </Tarjeta>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Bloque titulo={<span className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" />Turnos de hoy</span>} desc={mayus(fechaTexto(h, { weekday: "long", day: "numeric", month: "long" }))}>{deHoy.length ? <ul className="space-y-3">{deHoy.map((c) => turno(c, false))}</ul> : <Vacio>No tienes turnos para hoy.</Vacio>}</Bloque>
        <Bloque titulo={<span className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" />Próximos turnos</span>} desc="Desde mañana en adelante">{futuras.length ? <ul className="space-y-3">{futuras.map((c) => turno(c, true))}</ul> : <Vacio>No tienes turnos futuros agendados.</Vacio>}</Bloque>
      </div>
      <Bloque titulo={<span className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" />Mis comisiones</span>} desc={`${yo.comision}% del precio de cada turno finalizado`} extra={<Meses mes={mes} onMes={setMes} />}>
        <div className="mb-5 grid gap-4 sm:grid-cols-3"><Cifra nombre="Turnos finalizados" valor={hechas.length} /><Cifra nombre="Total en servicios" valor={pesos(total)} /><Cifra nombre="Comisión del mes" valor={pesos((total * yo.comision) / 100)} /></div>
        {hechas.length ? <ul className="divide-y rounded-lg border">{hechas.map((c) => <li key={c.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-medium">{serv(c)?.nombre}</p><p className="text-sm text-muted-foreground">{fechaTexto(c.fecha, { day: "numeric", month: "short" })} · {cli(c)}</p></div><div className="text-right"><p className="font-semibold text-primary">{pesos((c.precio * yo.comision) / 100)}</p><p className="text-xs text-muted-foreground">de {pesos(c.precio)}</p></div></li>)}</ul> : <Vacio>No hay turnos finalizados en este mes.</Vacio>}
      </Bloque>
    </div>
  );
}
