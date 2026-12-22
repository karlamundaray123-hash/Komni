import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Banknote, BarChart3, Building2, Calendar, DollarSign, FileText, LayoutDashboard, KeyRound, LogOut, Megaphone, Menu, Package, Plug, Shield, ShoppingCart, Sparkles, TrendingUp, ShoppingBag, UserCircle, Users, Wallet, type LucideIcon } from "lucide-react";
import { Ctx, diferencias, Falla, pedir, type Contexto, type Datos, type Respuesta, type Sesion } from "./datos";
import { Logo } from "./logo";
import { Boton, cx, Dialogo } from "./ui";
import { Agenda, Clientes, Compras, Contabilidad, Dashboard, Empleados, Inventario, Marketing, Proveedores, Servicios, Ventas } from "./paginas/gestion";
import { Auditoria, Comisiones, MiHistorial, MiPanel, Reportes, ROLES, Usuarios } from "./paginas/control";
import { Caja } from "./paginas/caja";
import { Integraciones } from "./paginas/ajustes";
import { midiendo } from "./google";
import { CambiarClave, CrearClave, Entrada, Reservar } from "./paginas/publicas";

type Rol = Sesion["rol"];
const OFICINA: Rol[] = ["admin", "staff"], ADMIN: Rol[] = ["admin"];
type Pagina = { ruta: string; nombre: string; icono: LucideIcon; ver: ComponentType; roles: Rol[] };
/** El menú, por segmentos. `roles` dice quién ve cada página; el servidor aplica los mismos permisos a los datos. */
const MENU: { segmento: string; paginas: Pagina[] }[] = [
  { segmento: "Turnos", paginas: [
    { ruta: "inicio", nombre: "Resumen del día", icono: LayoutDashboard, ver: Dashboard, roles: OFICINA },
    { ruta: "agenda", nombre: "Agenda", icono: Calendar, ver: Agenda, roles: OFICINA },
    { ruta: "servicios", nombre: "Servicios", icono: Sparkles, ver: Servicios, roles: ADMIN },
  ] },
  { segmento: "CRM", paginas: [
    { ruta: "clientes", nombre: "Clientes", icono: Users, ver: Clientes, roles: OFICINA },
    { ruta: "marketing", nombre: "Marketing", icono: Megaphone, ver: Marketing, roles: OFICINA },
  ] },
  { segmento: "ERP", paginas: [
    { ruta: "caja", nombre: "Caja", icono: Banknote, ver: Caja, roles: OFICINA },
    { ruta: "contabilidad", nombre: "Cobros y pagos", icono: DollarSign, ver: Contabilidad, roles: OFICINA },
    { ruta: "ventas", nombre: "Venta de productos", icono: ShoppingBag, ver: Ventas, roles: OFICINA },
    { ruta: "comisiones", nombre: "Comisiones", icono: Wallet, ver: Comisiones, roles: ADMIN },
    { ruta: "inventario", nombre: "Inventario", icono: Package, ver: Inventario, roles: OFICINA },
    { ruta: "compras", nombre: "Compras", icono: ShoppingCart, ver: Compras, roles: OFICINA },
    { ruta: "proveedores", nombre: "Proveedores", icono: Building2, ver: Proveedores, roles: OFICINA },
    { ruta: "reportes", nombre: "Reportes", icono: BarChart3, ver: Reportes, roles: OFICINA },
  ] },
  { segmento: "Mi cuenta", paginas: [
    { ruta: "mi-historial", nombre: "Mi historial", icono: UserCircle, ver: MiHistorial, roles: ["customer"] },
  ] },
  { segmento: "Configuraciones", paginas: [
    { ruta: "mi-panel", nombre: "Mi perfil y agenda", icono: UserCircle, ver: MiPanel, roles: ["professional"] },
    { ruta: "usuarios", nombre: "Usuarios", icono: Shield, ver: Usuarios, roles: ADMIN },
    { ruta: "empleados", nombre: "Profesionales", icono: TrendingUp, ver: Empleados, roles: ADMIN },
    { ruta: "integraciones", nombre: "Integraciones", icono: Plug, ver: Integraciones, roles: ADMIN },
    { ruta: "auditoria", nombre: "Auditoría", icono: FileText, ver: Auditoria, roles: ADMIN },
  ] },
];
const leerRuta = () => location.hash.slice(1);

export default function App() {
  const [r, setR] = useState<Respuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [problema, setProblema] = useState("");
  const [ruta, setRuta] = useState(leerRuta);
  const [aviso, setAviso] = useState("");
  const [menu, setMenu] = useState(false);
  const reloj = useRef(0);
  // Los guardados van uno detrás de otro, siempre sobre los datos más recientes.
  const ultima = useRef<Respuesta | null>(null), cola = useRef<Promise<unknown>>(Promise.resolve()), pendientes = useRef(0);
  const poner = useCallback((x: Respuesta | null) => { ultima.current = x; setR(x); }, []);

  const avisar = useCallback((t: string) => { setAviso(t); clearTimeout(reloj.current); reloj.current = window.setTimeout(() => setAviso(""), 3500); }, []);
  const cargar = useCallback(async () => {
    try { poner(await pedir<Respuesta>("datos")); setProblema(""); }
    catch (e) { if (e instanceof Falla && e.estado === 401) { poner(null); setProblema(""); } else setProblema((e as Error).message); }
    setCargando(false);
  }, [poner]);

  useEffect(() => {
    try { localStorage.removeItem("komni-datos-v1"); localStorage.removeItem("komni-sesion-v1"); } catch { /* restos de la demostración */ }
    cargar();
    const f = () => {
      // Google solo acompaña a la página de reservas: al salir de ella se empieza de cero, sin sus programas.
      if (midiendo() && leerRuta() !== "reservar") return location.reload();
      setRuta(leerRuta()); setMenu(false); scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, [cargar]);
  // Trae lo nuevo (por ejemplo, reservas en línea) al volver a la pestaña y cada minuto.
  useEffect(() => {
    const f = () => {
      const antes = ultima.current;
      if (!antes || document.hidden || pendientes.current) return;
      pedir<Respuesta>("datos").then((x) => { if (ultima.current === antes && !pendientes.current) poner(x); })
        .catch((e) => { if (e instanceof Falla && e.estado === 401 && ultima.current === antes) poner(null); });
    };
    const t = setInterval(f, 60000);
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  }, [poner]);

  const enviar = useCallback((ruta: string, cuerpo: (d: Datos) => unknown, exito: string): Promise<string | void> => {
    const paso = async () => {
      if (!ultima.current) return "Tu sesión terminó. Vuelve a entrar.";
      try {
        const c = cuerpo(ultima.current.datos) as object;
        if (Object.keys(c).length) poner(await pedir<Respuesta>(ruta, c));
        avisar(exito);
      } catch (e) {
        if (e instanceof Falla && e.estado === 401) poner(null); else if (e instanceof Falla && e.estado === 409) await cargar();
        return (e as Error).message;
      }
    };
    pendientes.current++;
    const p = cola.current.then(paso).finally(() => { pendientes.current--; });
    cola.current = p;
    return p;
  }, [avisar, cargar, poner]);
  const ctx = useMemo<Contexto | null>(() => r && {
    d: r.datos, sesion: r.sesion, avisar,
    cambiar: (f, exito) => enviar("cambios", (d) => diferencias(d, f(d)), exito),
    cumpleanos: (fecha) => enviar("cumpleanos", () => ({ cumpleanos: fecha }), "Cumpleaños guardado"),
    perfil: (x, exito) => enviar("perfil", () => x, exito),
    ausencia: (x, exito) => enviar("ausencias", () => x, exito),
    cobrar: (x, exito) => enviar("cobrar", () => x, exito),
    ajustar: (x, exito) => enviar("ajustes", () => x, exito),
    propina: (x, exito) => enviar("propinas", () => x, exito),
    cuenta: (x, exito) => enviar("usuarios", () => x, exito),
  }, [r, avisar, enviar]);
  const sesion = r?.sesion;
  const salir = async () => {
    try { await pedir("auth/sign-out", {}); } catch (e) { return avisar((e as Error).message); }
    poner(null); location.hash = "entrar";
  };
  const alEntrar = async () => { await cargar(); if (/^(entrar|clave|registro|olvido|crear-clave=.*)$/.test(leerRuta())) location.hash = MENU.flatMap((m) => m.paginas).find((p) => p.roles.includes(ultima.current?.sesion.rol ?? "admin"))!.ruta; };

  const menuVisible = MENU.map((m) => ({ ...m, paginas: m.paginas.filter((p) => sesion && p.roles.includes(sesion.rol)) })).filter((m) => m.paginas.length);
  const permitidas = menuVisible.flatMap((m) => m.paginas);
  const actual = permitidas.find((p) => p.ruta === ruta) ?? permitidas[0];
  const nav = (
    <nav className="space-y-5" aria-label="Secciones">{menuVisible.map((m) => (
      <div key={m.segmento} role="group" aria-label={m.segmento} className="space-y-0.5"><p className="px-4 pb-1 text-xs font-bold uppercase tracking-wider text-[#E6C766]">{m.segmento}</p>{m.paginas.map((p) => (
      <a key={p.ruta} href={`#${p.ruta}`} onClick={() => setMenu(false)} aria-current={p === actual ? "page" : undefined}
        className={cx("flex items-center gap-3 rounded-xl px-4 py-2 font-medium transition-colors", p === actual ? "bg-accent text-accent-foreground" : "text-white/85 hover:bg-white/10 hover:text-white")}><p.icono className="h-5 w-5" />{p.nombre}</a>))}</div>))}</nav>);

  return (
    <>
      {ruta === "reservar" ? <Reservar medir={!cargando && !r && !problema} /> : ruta.startsWith("crear-clave=") ? <CrearClave key={ruta} secreto={ruta.slice(12)} onEntrar={alEntrar} /> : cargando ? <Espera>Cargando...</Espera>
        : !ctx || !sesion ? (problema ? <Espera><span role="alert">{problema}</span><Boton className="mt-4" onClick={() => { setCargando(true); cargar(); }}>Reintentar</Boton></Espera> : <Entrada ruta={ruta} onEntrar={alEntrar} />)
        : sesion.debeCambiar || ruta === "clave" ? <CambiarClave obligatorio={sesion.debeCambiar} onListo={async () => { await alEntrar(); avisar("Contraseña guardada"); }} onSalir={sesion.debeCambiar ? salir : () => { location.hash = "inicio"; }} /> : (
        <Ctx.Provider value={ctx}>
        <div className="min-h-screen lg:pl-64">
          <aside className="sobre-marca fixed inset-y-0 left-0 hidden w-64 flex-col bg-primary text-white lg:flex">
            <div className="px-6 pb-5 pt-7"><Logo className="h-9 w-auto" /><p className="mt-3 whitespace-nowrap text-[13px] text-white/85">Conecta tu estética con el futuro</p></div>
            <div className="flex-1 overflow-y-auto px-3 pb-6 pt-1">{nav}</div>
          </aside>
          <header className="sobre-marca sticky top-0 z-40 bg-primary text-white lg:border-b lg:bg-card/95 lg:text-foreground lg:backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-2 lg:hidden">
                <Boton variante="ghost" tam="icon" className="-ml-2 hover:bg-white/10" aria-label="Abrir menú" onClick={() => setMenu(true)}><Menu className="h-6 w-6" /></Boton>
                <Logo className="h-6 w-auto" />
              </div>
              <p className="hidden text-sm text-muted-foreground lg:block">{sesion.email} · <span className="font-semibold text-foreground">{ROLES[sesion.rol].t}</span></p>
              <div className="flex items-center gap-1 sm:gap-2">
                <a href="#reservar" target="_blank" rel="noopener" className="whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium hover:bg-white/10 lg:text-primary lg:hover:bg-secondary">Reservas en línea</a>
                <a href="#clave" aria-label="Cambiar contraseña" title="Cambiar contraseña" className="hidden h-10 w-10 items-center justify-center rounded-md hover:bg-white/10 sm:inline-flex lg:hover:bg-secondary"><KeyRound className="h-5 w-5" /></a>
                <Boton variante="ghost" tam="icon" className="hover:bg-white/10 lg:hover:bg-secondary" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={salir}><LogOut className="h-5 w-5" /></Boton>
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-6xl">
            <main className="min-w-0 p-4 sm:p-6 lg:p-8">
              {actual && <actual.ver key={actual.ruta} />}
            </main>
          </div>
          {menu && <Dialogo titulo="Menú" desc="Conecta tu estética con el futuro" ancho="sobre-marca max-w-xs !bg-primary !text-white [&_h2+p]:!text-white/85 [&_button:hover]:bg-white/10" onCerrar={() => setMenu(false)}>{nav}<a href="#clave" className="mt-3 flex items-center gap-3 border-t border-white/20 px-4 pt-4 font-medium text-white/85"><KeyRound className="h-5 w-5" />Cambiar contraseña</a></Dialogo>}
        </div>
        </Ctx.Provider>
      )}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">{aviso && <p className="rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-white shadow-lg">{aviso}</p>}</div>
    </>
  );
}

const Espera = ({ children }: { children: ReactNode }) => <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center text-muted-foreground"><Logo className="mb-6 h-10 w-auto text-primary" />{children}</main>;
