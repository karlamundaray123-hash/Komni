import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";
import { estaLibre, fechaTexto, HORARIOS, hoy, minutos, nuevoId, pesos, useKomni, type Sesion } from "../datos";
import { Logo, Simbolo } from "../logo";
import { Boton, Calendario, claseCampo, cx, Tarjeta, Vacio } from "../ui";

/* ================= Entrada ================= */
const PERFILES: { rol: Sesion["rol"]; t: string; desc: string }[] = [
  { rol: "admin", t: "Administradora", desc: "Ve todo el sistema" },
  { rol: "staff", t: "Empleada", desc: "Citas, clientes, inventario y reportes" },
  { rol: "professional", t: "Profesional", desc: "Solo sus turnos y comisiones" },
];
export function Entrada({ onEntrar }: { onEntrar: (rol: Sesion["rol"]) => void }) {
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
        <h1 className="text-2xl font-semibold">Bienvenido</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gestión de Spa - Sistema de Administración</p>
        <p className="mb-3 mt-6 text-sm font-medium">Elige con qué perfil quieres entrar</p>
        <div className="space-y-2">{PERFILES.map((p) => (
          <button key={p.rol} onClick={() => onEntrar(p.rol)} className="flex w-full items-center justify-between gap-3 rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-primary/5">
            <span><span className="block font-semibold">{p.t}</span><span className="text-sm text-muted-foreground">{p.desc}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-primary" />
          </button>))}</div>
        <p className="mt-5 rounded-lg bg-accent/10 p-3 text-sm">Versión de demostración con datos de ejemplo. Todavía no pide correo ni contraseña.</p>
        <a href="#reservar" className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">Ver la página de reservas en línea</a>
      </Tarjeta>
      </div>
    </main>
  );
}

/* ================= Reservar ================= */
export function Reservar() {
  const { d, cambiar } = useKomni();
  const [paso, setPaso] = useState(1);
  const [s, setS] = useState(""), [e, setE] = useState(""), [fecha, setFecha] = useState<string>(), [hora, setHora] = useState("");
  const [yo, setYo] = useState({ nombre: "", telefono: "", email: "" });
  const [error, setError] = useState("");
  const serv = d.servicios.find((x) => x.id === s), emp = d.empleados.find((x) => x.id === e);
  const ahora = new Date().getHours() * 60 + new Date().getMinutes();
  const libre = (h: string) => !!fecha && estaLibre(d, e, fecha, h, serv?.duracion ?? 30) && (fecha > hoy() || minutos(h) > ahora);
  const largo = (f: string) => fechaTexto(f, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const opcion = (si: boolean) => cx("rounded-lg border p-4 text-left transition-colors hover:border-primary", si && "border-primary bg-primary/5 ring-2 ring-primary/20");

  const confirmar = (ev: FormEvent) => {
    ev.preventDefault();
    const n = yo.nombre.trim(), t = yo.telefono.trim(), m = yo.email.trim();
    if (n.length < 2) return setError("El nombre es obligatorio.");
    if (t.replace(/\D/g, "").length < 7) return setError("Escribe un teléfono válido.");
    if (!/^\S+@\S+\.\S+$/.test(m)) return setError("Escribe un email válido.");
    if (!libre(hora)) { setPaso(2); setHora(""); return; }
    cambiar((x) => {
      const ya = x.clientes.find((c) => c.email && c.email.toLowerCase() === m.toLowerCase());
      const id = ya?.id ?? nuevoId();
      return {
        ...x, clientes: ya ? x.clientes : [{ id, nombre: n, telefono: t, email: m, notas: "", creado: hoy() }, ...x.clientes],
        citas: [...x.citas, { id: nuevoId(), clienteId: id, empleadoId: e, servicioId: s, fecha: fecha!, hora, estado: "programada", origen: "online", notas: "" }],
      };
    });
    setError(""); setPaso(4);
  };
  const reiniciar = () => { setPaso(1); setS(""); setE(""); setFecha(undefined); setHora(""); setYo({ nombre: "", telefono: "", email: "" }); };
  const pie = (sig: number, ok: boolean) => (
    <div className="mt-6 flex justify-between gap-3">{paso > 1 ? <Boton variante="outline" onClick={() => setPaso(paso - 1)}><ArrowLeft className="h-4 w-4" />Atrás</Boton> : <span />}<Boton disabled={!ok} onClick={() => setPaso(sig)}>Continuar<ArrowRight className="h-4 w-4" /></Boton></div>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/20">
      <header className="sobre-marca bg-primary text-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4"><Logo className="h-8 w-auto" /><a href="#entrar" className="rounded-md px-2 py-1 text-sm text-white/90 hover:text-white">Acceso staff</a></div></header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center"><h1 className="text-3xl font-bold tracking-tight text-primary md:text-4xl">Reserva tu cita online</h1><p className="mt-2 text-muted-foreground">Reserva en menos de un minuto.</p><p className="mx-auto mt-4 max-w-md rounded-lg bg-accent/15 px-4 py-2 text-sm">Demostración: las reservas todavía no llegan al centro.</p></div>
        {paso < 4 && <ol className="mb-8 flex items-center justify-center gap-2" aria-label={`Paso ${paso} de 3`}>{[1, 2, 3].map((n) => <li key={n} className="flex items-center gap-2"><span className={cx("flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold", paso >= n ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>{n}</span>{n < 3 && <span className={cx("h-0.5 w-12", paso > n ? "bg-primary" : "bg-border")} />}</li>)}</ol>}
        <Tarjeta className="p-5 sm:p-6">
          {paso === 1 && <>
            <h2 className="text-2xl font-semibold">Elige servicio y profesional</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">Selecciona el servicio que deseas y con quién prefieres atenderte.</p>
            <h3 className="mb-3 text-sm font-medium">Servicio</h3>
            <div className="mb-6 grid gap-3 sm:grid-cols-2">{d.servicios.map((x) => <button key={x.id} aria-pressed={s === x.id} onClick={() => { setS(x.id); setHora(""); }} className={opcion(s === x.id)}><span className="flex justify-between gap-2 font-semibold">{x.nombre}{s === x.id && <Check className="h-5 w-5 text-primary" />}</span><span className="mt-1 block text-sm text-muted-foreground">{x.descripcion}</span><span className="mt-3 flex items-center gap-3 text-sm"><span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" />{x.duracion} min</span><b className="text-primary">{pesos(x.precio)}</b></span></button>)}</div>
            <h3 className="mb-3 text-sm font-medium">Profesional</h3>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{d.empleados.map((x) => <button key={x.id} aria-pressed={e === x.id} onClick={() => { setE(x.id); setHora(""); }} className={cx(opcion(e === x.id), "flex items-center gap-3")}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: x.color }}>{x.nombre[0]}</span><span><span className="block font-medium leading-tight">{x.nombre}</span><span className="text-xs text-muted-foreground">{x.puesto}</span></span></button>)}</div>
            {pie(2, !!s && !!e)}
          </>}
          {paso === 2 && <>
            <h2 className="text-2xl font-semibold">Elige fecha y hora</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">{serv?.nombre} con {emp?.nombre}</p>
            <div className="grid gap-6 md:grid-cols-2"><Calendario valor={fecha} desde={hoy()} onDia={(f) => { setFecha(f); setHora(""); }} />
              <div><h3 className="mb-3 text-sm font-medium">Hora disponible</h3>{!fecha ? <p className="text-sm text-muted-foreground">Selecciona primero una fecha.</p> : !HORARIOS.some(libre) ? <Vacio>No quedan horarios ese día. Prueba con otra fecha.</Vacio> : <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{HORARIOS.map((h) => <button key={h} disabled={!libre(h)} aria-pressed={hora === h} onClick={() => setHora(h)} className={cx("h-11 rounded-md border text-sm transition-colors disabled:cursor-not-allowed disabled:line-through disabled:opacity-40", hora === h ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:border-primary")}>{h}</button>)}</div>}</div></div>
            {pie(3, !!fecha && !!hora)}
          </>}
          {paso === 3 && <form onSubmit={confirmar} noValidate>
            <h2 className="text-2xl font-semibold">Tus datos</h2><p className="mb-6 mt-1 text-sm text-muted-foreground">Necesitamos algunos datos para confirmar tu reserva.</p>
            <div className="mb-5 rounded-lg bg-secondary p-4 text-sm"><p className="font-medium">{serv?.nombre} · {pesos(serv?.precio ?? 0)}</p><p className="text-muted-foreground">{emp?.nombre} · {largo(fecha!)} · {hora}</p></div>
            <div className="space-y-4">{([["nombre", "Nombre completo", "text", "name"], ["telefono", "Teléfono", "tel", "tel"], ["email", "Email", "email", "email"]] as const).map(([k, l, t, a]) => <div key={k} className="space-y-1.5"><label htmlFor={`r-${k}`} className="text-sm font-medium">{l}</label><input id={`r-${k}`} type={t} autoComplete={a} maxLength={k === "telefono" ? 20 : 100} value={yo[k]} onChange={(ev) => { setYo({ ...yo, [k]: ev.target.value }); setError(""); }} className={cx(claseCampo, "h-11")} /></div>)}</div>
            {error && <p role="alert" className="mt-4 text-sm font-medium text-destructive">{error}</p>}
            <div className="mt-6 flex justify-between gap-3"><Boton variante="outline" onClick={() => setPaso(2)}><ArrowLeft className="h-4 w-4" />Atrás</Boton><Boton type="submit">Confirmar reserva</Boton></div>
          </form>}
          {paso === 4 && <div className="flex flex-col items-center gap-4 py-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10"><Check className="h-8 w-8 text-primary" /></span>
            <div><h2 className="text-2xl font-bold">¡Reserva confirmada!</h2><p className="mt-2 text-muted-foreground">Es una demostración: la cita queda en la agenda de este navegador y no se envía ningún correo.</p></div>
            <dl className="w-full max-w-sm space-y-1 rounded-lg border p-4 text-left text-sm">{[["Servicio", serv?.nombre], ["Profesional", emp?.nombre], ["Fecha", largo(fecha!)], ["Hora", hora]].map(([a, b]) => <div key={a}><dt className="inline text-muted-foreground">{a}: </dt><dd className="inline font-medium">{b}</dd></div>)}</dl>
            <Boton variante="outline" onClick={reiniciar}>Hacer otra reserva</Boton>
          </div>}
        </Tarjeta>
      </main>
    </div>
  );
}
