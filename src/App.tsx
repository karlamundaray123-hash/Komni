import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { BarChart3, Building2, Calendar, DollarSign, FileText, LayoutDashboard, LogOut, Megaphone, Menu, Package, RotateCcw, Shield, ShoppingCart, TrendingUp, UserCircle, Users, type LucideIcon } from "lucide-react";
import { cargar, Ctx, ejemplos, guardar, nuevoId, type Contexto, type Datos, type Sesion } from "./datos";
import { Logo } from "./logo";
import { Boton, Confirmar, cx, Dialogo } from "./ui";
import { Agenda, Clientes, Compras, Contabilidad, Dashboard, Empleados, Inventario, Marketing, Proveedores } from "./paginas/gestion";
import { Auditoria, MiPanel, Reportes, ROLES, Usuarios } from "./paginas/control";
import { Entrada, Reservar } from "./paginas/publicas";

type Rol = Sesion["rol"];
const TODOS: Rol[] = ["admin", "staff"];
const PAGINAS: { ruta: string; nombre: string; icono: LucideIcon; ver: ComponentType; roles: Rol[] }[] = [
  { ruta: "inicio", nombre: "Dashboard", icono: LayoutDashboard, ver: Dashboard, roles: TODOS },
  { ruta: "agenda", nombre: "Agenda", icono: Calendar, ver: Agenda, roles: TODOS },
  { ruta: "clientes", nombre: "Clientes", icono: Users, ver: Clientes, roles: TODOS },
  { ruta: "empleados", nombre: "Empleados", icono: TrendingUp, ver: Empleados, roles: TODOS },
  { ruta: "inventario", nombre: "Inventario", icono: Package, ver: Inventario, roles: TODOS },
  { ruta: "proveedores", nombre: "Proveedores", icono: Building2, ver: Proveedores, roles: TODOS },
  { ruta: "compras", nombre: "Compras", icono: ShoppingCart, ver: Compras, roles: TODOS },
  { ruta: "contabilidad", nombre: "Contabilidad", icono: DollarSign, ver: Contabilidad, roles: TODOS },
  { ruta: "reportes", nombre: "Reportes", icono: BarChart3, ver: Reportes, roles: TODOS },
  { ruta: "marketing", nombre: "Marketing", icono: Megaphone, ver: Marketing, roles: TODOS },
  { ruta: "usuarios", nombre: "Usuarios", icono: Shield, ver: Usuarios, roles: ["admin"] },
  { ruta: "auditoria", nombre: "Auditoría", icono: FileText, ver: Auditoria, roles: ["admin"] },
  { ruta: "mi-panel", nombre: "Mi panel", icono: UserCircle, ver: MiPanel, roles: ["professional"] },
];
const CLAVE = "komni-sesion-v1";
const leerSesion = (): Sesion | null => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? "null"); } catch { return null; } };
const leerRuta = () => location.hash.slice(1);

export default function App() {
  const [d, setD] = useState<Datos>(cargar);
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion);
  const [ruta, setRuta] = useState(leerRuta);
  const [aviso, setAviso] = useState("");
  const [menu, setMenu] = useState(false);
  const [restaurar, setRestaurar] = useState(false);
  const reloj = useRef(0);

  useEffect(() => guardar(d), [d]);
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(sesion)); } catch { /* sin almacenamiento */ } }, [sesion]);
  useEffect(() => {
    const f = () => { setRuta(leerRuta()); setMenu(false); scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  const avisar = useCallback((t: string) => { setAviso(t); clearTimeout(reloj.current); reloj.current = window.setTimeout(() => setAviso(""), 3500); }, []);
  const anotar = useCallback((email: string, accion: string, tipo: string, detalle: string) =>
    setD((x) => ({ ...x, registros: [{ id: nuevoId(), fecha: new Date().toISOString(), usuario: email, accion, tipo, detalle }, ...x.registros].slice(0, 100) })), []);
  const email = d.usuarios.find((u) => u.id === sesion?.usuarioId)?.email ?? "";
  const ctx = useMemo<Contexto>(() => ({ d, sesion, cambiar: setD, avisar, registrar: (a, t, x) => anotar(email, a, t, x) }), [d, sesion, email, avisar, anotar]);

  const entrar = (rol: Rol) => {
    const u = d.usuarios.find((x) => x.rol === rol && (rol !== "professional" || x.empleadoId)) ?? d.usuarios.find((x) => x.rol === rol);
    if (!u) return avisar("No hay usuarios con ese perfil.");
    setSesion({ rol, usuarioId: u.id }); anotar(u.email, "Inicio de Sesión", "acceso", "");
    location.hash = rol === "professional" ? "mi-panel" : "inicio";
  };
  const salir = () => { anotar(email, "Cierre de Sesión", "acceso", ""); setSesion(null); location.hash = "entrar"; };

  const permitidas = PAGINAS.filter((p) => sesion && p.roles.includes(sesion.rol));
  const actual = permitidas.find((p) => p.ruta === ruta) ?? permitidas[0];
  const nav = (
    <nav className="space-y-1" aria-label="Secciones">{permitidas.map((p) => (
      <a key={p.ruta} href={`#${p.ruta}`} onClick={() => setMenu(false)} aria-current={p === actual ? "page" : undefined}
        className={cx("flex items-center gap-3 rounded-xl px-4 py-2.5 font-medium transition-colors", p === actual ? "bg-accent text-accent-foreground" : "text-white/85 hover:bg-white/10 hover:text-white")}><p.icono className="h-5 w-5" />{p.nombre}</a>))}</nav>);

  return (
    <Ctx.Provider value={ctx}>
      {ruta === "reservar" ? <Reservar /> : !sesion || ruta === "entrar" ? <Entrada onEntrar={entrar} /> : (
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
              <p className="hidden text-sm text-muted-foreground lg:block">Perfil: <span className="font-semibold text-foreground">{ROLES[sesion.rol].t}</span></p>
              <div className="flex items-center gap-1 sm:gap-2">
                <a href="#reservar" className="whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium hover:bg-white/10 lg:text-primary lg:hover:bg-secondary">Reservas en línea</a>
                <Boton variante="ghost" tam="icon" className="hover:bg-white/10 lg:hover:bg-secondary" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={salir}><LogOut className="h-5 w-5" /></Boton>
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-6xl">
            <main className="min-w-0 p-4 sm:p-6 lg:p-8">
              {actual && <actual.ver key={actual.ruta} />}
              <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm text-muted-foreground">
                <span>Demostración con datos de ejemplo. Lo que cambies se guarda solo en este navegador.</span>
                <Boton variante="ghost" tam="sm" onClick={() => setRestaurar(true)}><RotateCcw className="h-4 w-4" />Restaurar ejemplos</Boton>
              </footer>
            </main>
          </div>
          {restaurar && <Confirmar titulo="¿Restaurar los datos de ejemplo?" texto="Se eliminará todo lo que hayas agregado o cambiado en este navegador." onCerrar={() => setRestaurar(false)} onSi={() => { setD(ejemplos()); avisar("Se restauraron los datos de ejemplo"); }} />}
          {menu && <Dialogo titulo="Menú" desc="Conecta tu estética con el futuro" ancho="sobre-marca max-w-xs !bg-primary !text-white [&_h2+p]:!text-white/85 [&_button:hover]:bg-white/10" onCerrar={() => setMenu(false)}>{nav}</Dialogo>}
        </div>
      )}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">{aviso && <p className="rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-white shadow-lg">{aviso}</p>}</div>
    </Ctx.Provider>
  );
}
