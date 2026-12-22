import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X, type LucideIcon } from "lucide-react";
import { aFecha, fechaTexto, hoy, iso, mesTexto, sumarMeses } from "./datos";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const VARIANTES = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border border-input bg-background hover:bg-secondary",
  ghost: "hover:bg-secondary",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
};
type BotonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: keyof typeof VARIANTES; tam?: "md" | "sm" | "icon" };
export function Boton({ variante = "primary", tam = "md", className, ...p }: BotonProps) {
  return (
    <button type="button" {...p} className={cx(
      "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
      VARIANTES[variante], tam === "md" && "h-10 px-4", tam === "sm" && "h-9 px-3", tam === "icon" && "h-10 w-10", className)} />
  );
}

export const Tarjeta = ({ className, children }: { className?: string; children: ReactNode }) =>
  <section className={cx("min-w-0 rounded-lg border bg-card text-card-foreground shadow-sm", className)}>{children}</section>;

export const Bloque = ({ titulo, desc, extra, className, children }: { titulo: ReactNode; desc?: ReactNode; extra?: ReactNode; className?: string; children: ReactNode }) => (
  <Tarjeta className={className}>
    <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
      <div className="min-w-0"><h3 className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{titulo}</h3>
        {desc && <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>}</div>
      {extra}
    </div>
    <div className="px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
  </Tarjeta>
);

export const Encabezado = ({ titulo, desc, children }: { titulo: string; desc: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div><h2 className="text-3xl font-bold tracking-tight text-primary">{titulo}</h2><p className="text-muted-foreground">{desc}</p></div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);

export const Foto = ({ de, className = "h-10 w-10 text-sm" }: { de: { id: string; nombre: string; color: string; foto?: string }; className?: string }) => de.foto
  ? <img src={`/api/foto?de=${encodeURIComponent(de.id)}&v=${de.foto}`} alt="" className={cx("shrink-0 rounded-full object-cover", className)} />
  : <span aria-hidden className={cx("flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)} style={{ background: de.color }}>{de.nombre[0]}</span>;

export const Cifra = ({ nombre, valor, nota, icono: I, tono }: { nombre: string; valor: ReactNode; nota?: ReactNode; icono?: LucideIcon; tono?: string }) => (
  <Tarjeta className="p-5 sm:p-6">
    <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium text-muted-foreground">{nombre}</p>{I && <span className="-mr-1 -mt-1 rounded-md bg-accent/20 p-2 text-primary"><I className="h-4 w-4" aria-hidden /></span>}</div>
    <p className={cx("mt-2 font-bold tracking-tight text-primary", String(valor).length > 8 ? "text-xl sm:text-3xl" : "text-3xl")}>{valor}</p>
    {nota && <p className={cx("text-xs", tono ?? "text-muted-foreground")}>{nota}</p>}
  </Tarjeta>
);

const TONOS = {
  verde: "bg-green-100 text-green-800", ambar: "bg-amber-100 text-amber-900", azul: "bg-blue-100 text-blue-800",
  rojo: "bg-red-100 text-red-800", marca: "bg-primary text-primary-foreground", gris: "bg-secondary text-secondary-foreground",
};
export type Tono = keyof typeof TONOS;
export const Etiqueta = ({ tono = "gris", children }: { tono?: Tono; children: ReactNode }) =>
  <span className={cx("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONOS[tono])}>{children}</span>;

export const TONO_CITA: Record<string, Tono> = { programada: "ambar", confirmada: "verde", finalizada: "marca", cancelada: "rojo" };
export const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const Vacio = ({ children }: { children: ReactNode }) => <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;

export const Progreso = ({ valor, nombre }: { valor: number; nombre: string }) => {
  const v = Math.max(0, Math.min(100, Math.round(valor)));
  return <div role="progressbar" aria-label={nombre} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${v}%` }} /></div>;
};

/** Barras horizontales con el valor escrito al lado. */
export function Barras({ filas, unidad }: { filas: { nombre: string; valor: number }[]; unidad: string }) {
  if (!filas.length) return <Vacio>No hay datos en este mes.</Vacio>;
  const max = Math.max(...filas.map((f) => f.valor));
  return (
    <ul className="space-y-3">
      {[...filas].sort((a, b) => b.valor - a.valor).map((f) => (
        <li key={f.nombre} title={`${f.nombre}: ${f.valor} ${unidad}`} className="group grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
          <span className="text-muted-foreground">{f.nombre}</span>
          <span className="h-5 border-l"><span className="block h-full rounded-r bg-primary group-hover:bg-primary/80" style={{ width: `${(f.valor / max) * 100}%` }} /></span>
          <span className="text-right font-semibold tabular-nums">{f.valor}</span>
        </li>
      ))}
    </ul>
  );
}

export function Dialogo({ titulo, desc, onCerrar, ancho = "max-w-lg", children }: { titulo: string; desc?: string; onCerrar: () => void; ancho?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const el = ref.current!; if (!el.open) el.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onCerrar(); }}
      className={cx("m-auto w-[calc(100%-2rem)] rounded-lg border bg-background p-5 text-foreground shadow-lg sm:p-6", ancho)}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div><h2 id={id} className="text-lg font-semibold">{titulo}</h2>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</div>
        <Boton variante="ghost" tam="icon" className="-mr-2 -mt-2" aria-label="Cerrar" onClick={onCerrar}><X className="h-4 w-4" /></Boton>
      </div>
      {children}
    </dialog>
  );
}

export const claseCampo = "w-full rounded-md border border-input bg-background px-3 text-base placeholder:text-muted-foreground/80 sm:text-sm";

export interface Campo {
  k: string; label: string; tipo?: "text" | "email" | "tel" | "number" | "date" | "textarea" | "select" | "color" | "password";
  opciones?: [string, string][]; opcional?: boolean; ejemplo?: string; min?: number; max?: number; paso?: string; si?: (v: Valores) => boolean;
}
export type Valores = Record<string, string>;

/** Un texto si hay un problema que mostrar; nada si todo salió bien. */
export type Resultado = string | void | Promise<string | void>;

/** Formulario en ventana. `onGuardar` devuelve un texto si hay un problema que mostrar. */
export function Formulario({ titulo, desc, campos, inicial = {}, boton = "Guardar", onGuardar, onCerrar }: {
  titulo: string; desc?: string; campos: Campo[]; inicial?: Valores; boton?: string; onGuardar: (v: Valores) => Resultado; onCerrar: () => void;
}) {
  const [v, setV] = useState<Valores>(() => Object.fromEntries(campos.map((c) => [c.k, inicial[c.k] ?? ""])));
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const base = useId();
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const limpio = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]));
    const falta = campos.find((c) => !c.opcional && (!c.si || c.si(v)) && !limpio[c.k]);
    const r = falta ? `Completa el campo "${falta.label}".` : (setOcupado(true), await onGuardar(limpio));
    if (r) { setError(r); setOcupado(false); } else onCerrar();
  };
  return (
    <Dialogo titulo={titulo} desc={desc} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4">
        {campos.filter((c) => !c.si || c.si(v)).map((c) => {
          const p = { id: base + c.k, value: v[c.k], onChange: (e: { target: { value: string } }) => { setV({ ...v, [c.k]: e.target.value }); setError(""); } };
          return (
            <div key={c.k} className="space-y-1.5">
              <label htmlFor={p.id} className="text-sm font-medium">{c.label}{c.opcional && <span className="font-normal text-muted-foreground"> (opcional)</span>}</label>
              {c.tipo === "textarea" ? <textarea {...p} rows={3} maxLength={500} placeholder={c.ejemplo} className={cx(claseCampo, "py-2")} />
                : c.tipo === "select" ? <select {...p} className={cx(claseCampo, "h-11")}><option value="" disabled>Selecciona una opción</option>{c.opciones!.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
                : <input {...p} type={c.tipo ?? "text"} autoComplete={c.tipo === "password" ? "new-password" : undefined} min={c.min} max={c.max} step={c.paso} maxLength={255} placeholder={c.ejemplo} className={cx(claseCampo, "h-11", c.tipo === "color" && "p-1")} />}
            </div>
          );
        })}
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        <div className="flex justify-end gap-2 pt-1"><Boton variante="outline" onClick={onCerrar}>Cancelar</Boton><Boton type="submit" disabled={ocupado}>{ocupado ? "Guardando..." : boton}</Boton></div>
      </form>
    </Dialogo>
  );
}

export function Confirmar({ titulo, texto, boton = "Eliminar", variante = "destructive", onSi, onCerrar }: { titulo: string; texto: string; boton?: string; variante?: keyof typeof VARIANTES; onSi: () => Resultado; onCerrar: () => void }) {
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const si = async () => { setOcupado(true); const r = await onSi(); if (r) { setError(r); setOcupado(false); } else onCerrar(); };
  return (
    <Dialogo titulo={titulo} desc={texto} onCerrar={onCerrar}>
      {error && <p role="alert" className="mb-4 text-sm font-medium text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Boton variante="outline" onClick={onCerrar}>Cancelar</Boton><Boton variante={variante} disabled={ocupado} onClick={si}>{boton}</Boton></div>
    </Dialogo>
  );
}

export function Meses({ mes, onMes }: { mes: string; onMes: (m: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      <Boton variante="outline" tam="icon" aria-label="Mes anterior" onClick={() => onMes(sumarMeses(mes, -1))}><ChevronLeft className="h-4 w-4" /></Boton>
      <span className="min-w-36 text-center text-sm font-medium" aria-live="polite">{mayus(mesTexto(mes))}</span>
      <Boton variante="outline" tam="icon" aria-label="Mes siguiente" onClick={() => onMes(sumarMeses(mes, 1))}><ChevronRight className="h-4 w-4" /></Boton>
    </div>
  );
}

export function Calendario({ valor, onDia, marcas, desde, cerrado }: { valor?: string; onDia: (d: string) => void; marcas?: Set<string>; desde?: string; cerrado?: (f: string) => boolean }) {
  const [mes, setMes] = useState((valor ?? hoy()).slice(0, 7));
  const primero = aFecha(`${mes}-01`);
  const huecos = (primero.getDay() + 6) % 7;
  const total = new Date(primero.getFullYear(), primero.getMonth() + 1, 0).getDate();
  return (
    <div>
      <div className="mb-3 flex justify-center"><Meses mes={mes} onMes={setMes} /></div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["lu", "ma", "mi", "ju", "vi", "sá", "do"].map((x) => <span key={x} className="py-1 text-xs text-muted-foreground">{x}</span>)}
        {Array.from({ length: huecos }, (_, i) => <span key={`h${i}`} />)}
        {Array.from({ length: total }, (_, i) => {
          const f = iso(new Date(primero.getFullYear(), primero.getMonth(), i + 1));
          const marca = marcas?.has(f);
          return (
            <button key={f} type="button" disabled={(!!desde && f < desde) || !!cerrado?.(f)} aria-pressed={f === valor} onClick={() => onDia(f)}
              aria-label={fechaTexto(f, { weekday: "long", day: "numeric", month: "long" }) + (marca ? ", con citas" : "")}
              className={cx("relative h-11 rounded-md text-sm transition-colors disabled:opacity-35",
                f === valor ? "bg-primary font-semibold text-primary-foreground" : marca ? "bg-primary/10 font-semibold hover:bg-primary/20" : "hover:bg-secondary",
                f === hoy() && f !== valor && "ring-1 ring-inset ring-accent")}>
              {i + 1}{marca && <span className={cx("absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full", f === valor ? "bg-white" : "bg-primary")} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
