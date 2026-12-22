import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { BarChart3, Building2, Calendar, DollarSign, FileText, LayoutDashboard, LogOut, Megaphone, Menu, Package, RotateCcw, Shield, ShoppingCart, TrendingUp, UserCircle, Users, type LucideIcon } from "lucide-react";
import { cargar, Ctx, ejemplos, guardar, nuevoId, type Contexto, type Datos, type Sesion } from "./datos";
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
        className={cx("flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-colors", p === actual ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}><p.icono className="h-5 w-5" />{p.nombre}</a>))}</nav>);

  return (
    <Ctx.Provider value={ctx}>
      {ruta === "reservar" ? <Reservar /> : !sesion || ruta === "entrar" ? <Entrada onEntrar={entrar} /> : (
        <div className="min-h-screen">
          <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
            <div className="container flex h-16 items-center justify-between gap-3 px-4">
              <div className="flex min-w-0 items-center gap-2">
                <Boton variante="ghost" tam="icon" className="lg:hidden" aria-label="Abrir menú" onClick={() => setMenu(true)}><Menu className="h-6 w-6" /></Boton>
                <div className="min-w-0"><p className="text-2xl font-bold leading-tight text-primary">Komni</p><p className="hidden text-xs text-muted-foreground sm:block">Gestión inteligente para tu estética</p></div>
              </div>
              <div className="flex items-center gap-1 sm:gap-3">
                <span className="hidden text-sm text-muted-foreground md:block">{ROLES[sesion.rol].t}</span>
                <a href="#reservar" className="rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-secondary">Reservas en línea</a>
                <Boton variante="ghost" tam="icon" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={salir}><LogOut className="h-5 w-5" /></Boton>
              </div>
            </div>
          </header>
          <div className="container flex">
            <aside className="hidden w-60 shrink-0 lg:block"><div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-6 pl-4 pr-2">{nav}</div></aside>
            <main className="min-w-0 flex-1 p-4 sm:p-6">
              {actual && <actual.ver key={actual.ruta} />}
              <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm text-muted-foreground">
                <span>Demostración con datos de ejemplo. Lo que cambies se guarda solo en este navegador.</span>
                <Boton variante="ghost" tam="sm" onClick={() => setRestaurar(true)}><RotateCcw className="h-4 w-4" />Restaurar ejemplos</Boton>
              </footer>
            </main>
          </div>
          {restaurar && <Confirmar titulo="¿Restaurar los datos de ejemplo?" texto="Se eliminará todo lo que hayas agregado o cambiado en este navegador." onCerrar={() => setRestaurar(false)} onSi={() => { setD(ejemplos()); avisar("Se restauraron los datos de ejemplo"); }} />}
          {menu && <Dialogo titulo="Komni" desc="Gestión inteligente para tu estética" ancho="max-w-xs" onCerrar={() => setMenu(false)}>{nav}</Dialogo>}
        </div>
      )}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">{aviso && <p className="rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-white shadow-lg">{aviso}</p>}</div>
    </Ctx.Provider>
  );
}
