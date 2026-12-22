import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";
import { claveValida, atiende, fechaTexto, HORARIOS, jornada, minutos, pedir, pesos, REGLA_CLAVE, type Empleado, type Google, type Servicio } from "../datos";
import { medir as medirVisita, reservaHecha } from "../google";
import { Logo, Simbolo } from "../logo";
import { Boton, Calendario, claseCampo, cx, Foto, Tarjeta, Vacio } from "../ui";

interface Publico { servicios: Servicio[]; empleados: Pick<Empleado, "id" | "nombre" | "puesto" | "color" | "horario" | "espera" | "foto">[]; activado: boolean; registro: boolean; google: Google; hoy: string; minuto: number }

/* ================= Entrada ================= */
type CampoClave = [clave: string, etiqueta: string, tipo: string, autocompletar: string];

function Acceso({ titulo, desc, campos, boton, onEnviar, children }: { titulo: string; desc: string; campos: CampoClave[]; boton: string; onEnviar: (v: Record<string, string>) => Promise<string | void>; children?: ReactNode }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const falta = campos.find(([k]) => !v[k]?.trim());
    if (falta) return setError(`Completa el campo "${falta[1]}".`);
    setOcupado(true); setError("");
    const r = await onEnviar(v).catch((x: Error) => x.message);
    if (r) setError(r);
    setOcupado(false);
  };
  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <div className="relative flex flex-col justify-center overflow-hidden bg-primary px-6 py-10 text-white lg:p-16">
        <Simbolo className="absolute -bottom-24 -right-16 h-72 text-white/[0.07] lg:-bottom-40 lg:-right-32 lg:h-[42rem]" />
        <Logo className="relative h-12 w-auto self-start lg:h-20" />
        <p className="relative mt-4 text-xl font-medium lg:mt-7 lg:text-3xl">Conecta tu estética con el futuro</p>
        <span className="relative mt-5 h-1.5 w-16 rounded-full bg-accent lg:mt-8" />
      </div>
      <div className="flex items-center justify-center p-4 py-8">
        <Tarjeta className="w-full max-w-md p-6">
          <h1 className="text-2xl font-semibold">{titulo}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
            {campos.map(([k, l, t, a]) => <div key={k} className="space-y-1.5"><label htmlFor={`e-${k}`} className="text-sm font-medium">{l}</label><input id={`e-${k}`} type={t} autoComplete={a} maxLength={255} value={v[k] ?? ""} onChange={(e) => { setV({ ...v, [k]: e.target.value }); setError(""); }} className={cx(claseCampo, "h-11")} /></div>)}
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
            <Boton type="submit" disabled={ocupado} className="h-11 w-full">{ocupado ? "Un momento..." : boton}</Boton>
          </form>
          {children}
        </Tarjeta>
      </div>
    </main>
  );
}

const entrar = (email: string, password: string) => pedir("auth/sign-in/email", { email: email.trim(), password });
const revisar = (a: string, b: string) => (!claveValida(a) ? `La contraseña debe tener: ${REGLA_CLAVE.toLowerCase()}` : a !== b ? "Las dos contraseñas no coinciden." : "");

const enlace = "font-medium text-primary underline-offset-4 hover:underline";
const Volver = () => <a href="#entrar" className={cx("mt-4 inline-block text-sm", enlace)}>Volver a iniciar sesión</a>;

/** Llega desde el correo: elegir la contraseña confirma el correo y abre la cuenta. */
export const CrearClave = ({ secreto, onEntrar }: { secreto: string; onEntrar: () => Promise<void> }) => (
  <Acceso titulo="Elige tu contraseña" desc="Confirmamos tu correo con este enlace. Solo falta tu contraseña." boton="Guardar y entrar"
    campos={[["clave", "Contraseña", "password", "new-password"], ["otra", "Repite la contraseña", "password", "new-password"]]}
    onEnviar={async (v) => { const e = revisar(v.clave, v.otra); if (e) return e; const r = await pedir<{ email: string }>("crear-clave", { enlace: secreto, clave: v.clave }); await entrar(r.email, v.clave); await onEntrar(); }}>
    <p className="mt-4 text-sm text-muted-foreground">{REGLA_CLAVE}</p><Volver />
  </Acceso>);

export function Entrada({ ruta, onEntrar }: { ruta: string; onEntrar: () => Promise<void> }) {
  const [activado, setActivado] = useState(true), [correo, setCorreo] = useState(false);
  const [olvido, setOlvido] = useState(false), [enviado, setEnviado] = useState("");
  useEffect(() => { pedir<Publico>("publico").then((p) => { setActivado(p.activado); setCorreo(p.registro); }).catch(() => {}); }, []);
  useEffect(() => setEnviado(""), [ruta]);
  if (!activado) return (
    <Acceso key="activar" titulo="Activa Komni" desc="Crea la primera cuenta de administración. Este paso se hace una sola vez." boton="Crear mi cuenta"
      campos={[["codigo", "Código de activación", "text", "off"], ["email", "Correo electrónico", "email", "username"], ["clave", "Contraseña", "password", "new-password"], ["otra", "Repite la contraseña", "password", "new-password"]]}
      onEnviar={async (v) => { const e = revisar(v.clave, v.otra); if (e) return e; await pedir("activar", { codigo: v.codigo, email: v.email.trim(), clave: v.clave }); await entrar(v.email, v.clave); await onEntrar(); }}>
      <p className="mt-4 text-sm text-muted-foreground">{REGLA_CLAVE}</p>
    </Acceso>);
  if (correo && (ruta === "registro" || ruta === "olvido")) {
    const nueva = ruta === "registro";
    return (
      <Acceso key={ruta} titulo={nueva ? "Crea tu cuenta" : "¿Olvidaste tu contraseña?"} desc={nueva ? "Para ver tus visitas, servicios y productos. Usa el correo que le diste al centro." : "Te enviaremos un enlace para elegir otra."} boton={nueva ? "Crear mi cuenta" : "Enviar enlace"}
        campos={[...(nueva ? [["nombre", "Nombre completo", "text", "name"], ["telefono", "Teléfono", "tel", "tel"]] as CampoClave[] : []), ["email", "Correo electrónico", "email", "email"]]}
        onEnviar={async (v) => { setEnviado(""); await pedir(ruta, v); setEnviado(nueva ? `Revisa ${v.email.trim()}: te enviamos un enlace para confirmar tu correo y elegir tu contraseña. Vence en una hora.` : `Si ${v.email.trim()} tiene una cuenta, recibirá un enlace. Vence en una hora.`); }}>
        {enviado && <p role="status" className="mt-4 rounded-lg bg-accent/15 p-3 text-sm">{enviado} Si no lo ves, busca en correo no deseado.</p>}
        <Volver />
      </Acceso>);
  }
  return (
    <Acceso key="entrar" titulo="Bienvenido" desc="Gestión de Spa - Sistema de Administración" boton="Iniciar Sesión"
      campos={[["email", "Correo electrónico", "email", "username"], ["clave", "Contraseña", "password", "current-password"]]}
      onEnviar={async (v) => { await entrar(v.email, v.clave); await onEntrar(); }}>
      {correo ? <a href="#olvido" className={cx("mt-4 inline-block text-sm", enlace)}>¿Olvidaste tu contraseña?</a> : <button type="button" aria-expanded={olvido} onClick={() => setOlvido(!olvido)} className="mt-4 text-sm font-medium text-primary underline-offset-4 hover:underline">¿Olvidaste tu contraseña?</button>}
      {olvido && <p className="mt-2 rounded-lg bg-accent/10 p-3 text-sm">Pide a la administración de tu centro que te dé una contraseña nueva desde la sección Usuarios.</p>}
      {correo && <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">¿Eres clienta? <a href="#registro" className={enlace}>Crea tu cuenta</a></p>}
      <p className={cx("text-sm text-muted-foreground", correo ? "mt-2" : "mt-4 border-t pt-4")}>¿Quieres una cita? <a href="#reservar" target="_blank" rel="noopener" className="font-medium text-primary underline-offset-4 hover:underline">Reserva en línea</a></p>
    </Acceso>);
}

export const CambiarClave = ({ obligatorio, onListo, onSalir }: { obligatorio: boolean; onListo: () => Promise<void>; onSalir: () => void }) => (
  <Acceso titulo={obligatorio ? "Elige tu contraseña" : "Cambiar contraseña"} desc={obligatorio ? "Entraste con una contraseña temporal. Elige una que solo sepas tú." : "Se cerrará tu sesión en los demás dispositivos."} boton="Guardar contraseña"
    campos={[["actual", obligatorio ? "Contraseña temporal" : "Contraseña actual", "password", "current-password"], ["clave", "Contraseña nueva", "password", "new-password"], ["otra", "Repite la contraseña nueva", "password", "new-password"]]}
    onEnviar={async (v) => { const e = revisar(v.clave, v.otra); if (e) return e; await pedir("auth/change-password", { currentPassword: v.actual, newPassword: v.clave, revokeOtherSessions: true }); await onListo(); }}>
    <p className="mt-4 text-sm text-muted-foreground">{REGLA_CLAVE}</p>
    <button type="button" onClick={onSalir} className="mt-4 text-sm font-medium text-primary underline-offset-4 hover:underline">{obligatorio ? "Cerrar sesión" : "Volver"}</button>
  </Acceso>);

/* ================= Reservar ================= */
export function Reservar({ medir }: { medir: boolean }) {
  const [d, setD] = useState<Publico | null>(null), [falla, setFalla] = useState("");
  const [ocupados, setOcupados] = useState<{ hora: string; duracion: number }[] | null>(null);
  const [paso, setPaso] = useState(1);
  const [s, setS] = useState(""), [e, setE] = useState(""), [fecha, setFecha] = useState<string>(), [hora, setHora] = useState("");
  const [yo, setYo] = useState({ nombre: "", telefono: "", email: "" });
  const [error, setError] = useState(""), [enviando, setEnviando] = useState(false);
  const cargar = useCallback(() => { setFalla(""); pedir<Publico>("publico").then(setD).catch((x: Error) => setFalla(x.message)); }, []);
  useEffect(cargar, [cargar]);
  useEffect(() => { if (medir && d) medirVisita(d.google); }, [medir, d]);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    if (!fecha || !e) return;
    let vigente = true;
    setOcupados(null);
    pedir<{ hora: string; duracion: number }[]>(`ocupados?empleado=${encodeURIComponent(e)}&fecha=${fecha}`).then((x) => vigente && setOcupados(x)).catch((x: Error) => vigente && setFalla(x.message));
    return () => { vigente = false; };
  }, [fecha, e, vuelta]);
  const serv = d?.servicios.find((x) => x.id === s), emp = d?.empleados.find((x) => x.id === e);
  const libre = (h: string) => {
    if (!d || !fecha || !ocupados || !serv || !emp || !atiende(emp, fecha, h, serv.duracion)) return false;
    const ini = minutos(h);
    return (fecha > d.hoy || ini > d.minuto) && !ocupados.some((o) => ini < minutos(o.hora) + o.duracion && minutos(o.hora) < ini + serv.duracion);
  };
  const largo = (f: string) => fechaTexto(f, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const opcion = (si: boolean) => cx("rounded-lg border p-4 text-left transition-colors hover:border-primary", si && "border-primary bg-primary/5 ring-2 ring-primary/20");

  const confirmar = async (ev: FormEvent) => {
    ev.preventDefault();
    const n = yo.nombre.trim(), t = yo.telefono.trim(), m = yo.email.trim();
    if (n.length < 2) return setError("El nombre es obligatorio.");
    if (t.replace(/\D/g, "").length < 7) return setError("Escribe un teléfono válido.");
    if (!/^\S+@\S+\.\S+$/.test(m)) return setError("Escribe un email válido.");
    setEnviando(true);
    try { await pedir("reservar", { nombre: n, telefono: t, email: m, servicioId: s, empleadoId: e, fecha, hora }); setError(""); setPaso(4); reservaHecha(serv?.nombre ?? "", serv?.precio ?? 0); }
    catch (x) { setError((x as Error).message); setVuelta((k) => k + 1); }
    setEnviando(false);
  };
  const reiniciar = () => { setPaso(1); setS(""); setE(""); setFecha(undefined); setHora(""); cargar(); setYo({ nombre: "", telefono: "", email: "" }); };
  const pie = (sig: number, ok: boolean) => (
    <div className="mt-6 flex justify-between gap-3">{paso > 1 ? <Boton variante="outline" onClick={() => setPaso(paso - 1)}><ArrowLeft className="h-4 w-4" />Atrás</Boton> : <span />}<Boton disabled={!ok} onClick={() => setPaso(sig)}>Continuar<ArrowRight className="h-4 w-4" /></Boton></div>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/20">
      <header className="sobre-marca bg-primary text-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4"><Logo className="h-8 w-auto" /><a href="#entrar" className="rounded-md px-2 py-1 text-sm text-white/90 hover:text-white">Acceso staff</a></div></header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center"><h1 className="text-3xl font-bold tracking-tight text-primary md:text-4xl">Reserva tu cita online</h1><p className="mt-2 text-muted-foreground">Reserva en menos de un minuto.</p></div>
        {paso < 4 && <ol className="mb-8 flex items-center justify-center gap-2" aria-label={`Paso ${paso} de 3`}>{[1, 2, 3].map((n) => <li key={n} className="flex items-center gap-2"><span className={cx("flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold", paso >= n ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>{n}</span>{n < 3 && <span className={cx("h-0.5 w-12", paso > n ? "bg-primary" : "bg-border")} />}</li>)}</ol>}
        <Tarjeta className="p-5 sm:p-6">
          {falla ? <div className="space-y-3 py-8 text-center"><p role="alert">{falla}</p><Boton variante="outline" onClick={() => { cargar(); setVuelta((k) => k + 1); }}>Reintentar</Boton></div>
            : !d ? <Vacio>Cargando...</Vacio> : !d.servicios.length || !d.empleados.length ? <Vacio>Todavía no hay reservas en línea disponibles. Vuelve pronto.</Vacio> : <>
          {paso === 1 && <>
            <h2 className="text-2xl font-semibold">Elige servicio y profesional</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">Selecciona el servicio que deseas y con quién prefieres atenderte.</p>
            <h3 className="mb-3 text-sm font-medium">Servicio</h3>
            <div className="mb-6 grid gap-3 sm:grid-cols-2">{d.servicios.map((x) => <button key={x.id} aria-pressed={s === x.id} onClick={() => { setS(x.id); setHora(""); }} className={opcion(s === x.id)}><span className="flex justify-between gap-2 font-semibold">{x.nombre}{s === x.id && <Check className="h-5 w-5 text-primary" />}</span><span className="mt-1 block text-sm text-muted-foreground">{x.descripcion}</span><span className="mt-3 flex items-center gap-3 text-sm"><span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" />{x.duracion} min</span><b className="text-primary">{pesos(x.precio)}</b></span></button>)}</div>
            <h3 className="mb-3 text-sm font-medium">Profesional</h3>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{d.empleados.map((x) => <button key={x.id} aria-pressed={e === x.id} onClick={() => { setE(x.id); setHora(""); if (fecha && !jornada(x, fecha)) setFecha(undefined); }} className={cx(opcion(e === x.id), "flex items-center gap-3")}><Foto de={x} className="h-12 w-12 text-base" /><span><span className="block font-medium leading-tight">{x.nombre}</span><span className="text-xs text-muted-foreground">{x.puesto}</span></span></button>)}</div>
            {pie(2, !!s && !!e)}
          </>}
          {paso === 2 && <>
            <h2 className="text-2xl font-semibold">Elige fecha y hora</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">{serv?.nombre} con {emp?.nombre}</p>
            <div className="grid gap-6 md:grid-cols-2"><div><Calendario valor={fecha} desde={d.hoy} cerrado={(f) => !!emp && !jornada(emp, f)} onDia={(f) => { setFecha(f); setHora(""); }} /></div>
              <div><h3 className="mb-3 text-sm font-medium">Hora disponible</h3>{!fecha ? <p className="text-sm text-muted-foreground">Selecciona primero una fecha.</p> : !ocupados ? <p className="text-sm text-muted-foreground">Buscando horarios...</p> : !HORARIOS.some(libre) ? <Vacio>No quedan horarios ese día. Prueba con otra fecha.</Vacio> : <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{HORARIOS.filter((h) => atiende(emp!, fecha, h, serv!.duracion)).map((h) => <button key={h} disabled={!libre(h)} aria-pressed={hora === h} onClick={() => setHora(h)} className={cx("h-11 rounded-md border text-sm transition-colors disabled:cursor-not-allowed disabled:line-through disabled:opacity-40", hora === h ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:border-primary")}>{h}</button>)}</div>}</div></div>
            {pie(3, !!fecha && !!hora)}
          </>}
          {paso === 3 && <form onSubmit={confirmar} noValidate>
            <h2 className="text-2xl font-semibold">Tus datos</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">Necesitamos algunos datos para confirmar tu reserva.</p>
            <div className="mb-5 rounded-lg bg-secondary p-4 text-sm"><p className="font-medium">{serv?.nombre} · {pesos(serv?.precio ?? 0)}</p><p className="text-muted-foreground">{emp?.nombre} · {largo(fecha!)} · {hora}</p></div>
            <div className="space-y-4">{([["nombre", "Nombre completo", "text", "name"], ["telefono", "Teléfono", "tel", "tel"], ["email", "Email", "email", "email"]] as const).map(([k, l, t, a]) => <div key={k} className="space-y-1.5"><label htmlFor={`r-${k}`} className="text-sm font-medium">{l}</label><input id={`r-${k}`} type={t} autoComplete={a} maxLength={k === "telefono" ? 20 : 100} value={yo[k]} onChange={(ev) => { setYo({ ...yo, [k]: ev.target.value }); setError(""); }} className={cx(claseCampo, "h-11")} /></div>)}</div>
            {error && <p role="alert" className="mt-4 text-sm font-medium text-destructive">{error}</p>}
            <div className="mt-6 flex justify-between gap-3"><Boton variante="outline" onClick={() => setPaso(2)}><ArrowLeft className="h-4 w-4" />Atrás</Boton><Boton type="submit" disabled={enviando}>{enviando ? "Reservando..." : "Confirmar reserva"}</Boton></div>
          </form>}
          {paso === 4 && <div className="flex flex-col items-center gap-4 py-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10"><Check className="h-8 w-8 text-primary" /></span>
            <div><h2 className="text-2xl font-bold">¡Reserva confirmada!</h2><p className="mt-2 text-muted-foreground">Tu cita ya está en la agenda del centro. Guarda estos datos, porque no enviamos correo de confirmación.</p></div>
            <dl className="w-full max-w-sm space-y-1 rounded-lg border p-4 text-left text-sm">{[["Servicio", serv?.nombre], ["Profesional", emp?.nombre], ["Fecha", largo(fecha!)], ["Hora", hora]].map(([a, b]) => <div key={a}><dt className="inline text-muted-foreground">{a}: </dt><dd className="inline font-medium">{b}</dd></div>)}</dl>
            {d.registro && <p className="text-sm text-muted-foreground">¿Quieres ver tus citas y tu historial? <a href="#registro" className={enlace}>Crea tu cuenta</a></p>}
            <Boton variante="outline" onClick={reiniciar}>Hacer otra reserva</Boton>
          </div>}
          </>}
        </Tarjeta>
      </main>
    </div>
  );
}
