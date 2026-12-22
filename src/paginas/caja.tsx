import { useState, type FormEvent } from "react";
import { Banknote, Copy, HandCoins, Wallet } from "lucide-react";
import { fechaTexto, hoy, medioTexto, MEDIOS, pesos, useKomni, type Cita, type Cuenta, type Medio } from "../datos";
import { Bloque, Boton, Cifra, claseCampo, cx, Dialogo, Encabezado, Etiqueta, mayus, TONO_CITA, Vacio } from "../ui";

const pendiente = (c: Cita) => c.estado === "programada" || c.estado === "confirmada";
export const TIPOS = { corriente: "Cuenta corriente", ahorro: "Caja de ahorro" };

/** CBU, alias y titular, para dictarlos o copiarlos. */
export function DatosCuenta({ c }: { c: Cuenta }) {
  const { avisar } = useKomni();
  const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); avisar("Copiado"); } catch { avisar("No se pudo copiar en este navegador."); } };
  return (
    <div className="min-w-0 text-sm"><p className="font-medium">{c.banco} · {TIPOS[c.tipo]}</p><p className="text-muted-foreground">{c.titular}</p>
      {([["Alias", c.alias], ["CBU", c.cbu]] as const).filter(([, v]) => v).map(([n, v]) => <p key={n} className="mt-1 flex flex-wrap items-center gap-x-2"><span className="text-muted-foreground">{n}:</span><span className="break-all font-medium">{v}</span><button type="button" aria-label={`Copiar ${n}`} className="rounded p-1 text-primary hover:bg-secondary" onClick={() => copiar(v)}><Copy className="h-3.5 w-3.5" /></button></p>)}</div>
  );
}

/** Cobra los turnos de una clienta en un día, con la propina de cada profesional. */
export function Cobro({ cita, onCerrar }: { cita: Cita; onCerrar: () => void }) {
  const { d, cobrar } = useKomni();
  const [turnos] = useState(() => d.citas.filter((c) => c.clienteId === cita.clienteId && c.fecha === cita.fecha && pendiente(c)).sort((a, b) => a.hora.localeCompare(b.hora)));
  const [van, setVan] = useState(() => new Set(turnos.map((c) => c.id)));
  const [propinas, setPropinas] = useState<Record<string, string>>({}), [medio, setMedio] = useState<Medio | "">("");
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const elegidos = turnos.filter((c) => van.has(c.id)), quienes = [...new Set(elegidos.map((c) => c.empleadoId))];
  const servicios = elegidos.reduce((s, c) => s + c.precio, 0), propina = quienes.reduce((s, e) => s + (Number(propinas[e]) || 0), 0);
  const emp = (id: string) => d.empleados.find((e) => e.id === id)?.nombre ?? "Profesional";
  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!elegidos.length) return setError("Elige al menos un servicio.");
    if (!medio) return setError("Elige cómo paga.");
    if (quienes.some((e) => propinas[e] && !(Number(propinas[e]) >= 1))) return setError("Revisa el monto de la propina.");
    setOcupado(true);
    const r = await cobrar({ citas: elegidos.map((c) => c.id), propinas: Object.fromEntries(quienes.filter((e) => Number(propinas[e])).map((e) => [e, Number(propinas[e])])), medio }, `Cobrado: ${pesos(servicios + propina)}`);
    if (r) { setError(r); setOcupado(false); } else onCerrar();
  };
  return (
    <Dialogo titulo="Cobrar" desc={`${d.clientes.find((k) => k.id === cita.clienteId)?.nombre} · ${fechaTexto(cita.fecha, { weekday: "long", day: "numeric", month: "long" })}`} onCerrar={onCerrar}>
      <form onSubmit={enviar} noValidate className="space-y-5">
        <fieldset><legend className="mb-2 text-sm font-medium">Servicios</legend><div className="divide-y rounded-lg border">{turnos.map((c) => (
          <label key={c.id} className="flex cursor-pointer items-center gap-3 p-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#005B73]" checked={van.has(c.id)} onChange={() => { setError(""); setVan((v) => { const n = new Set(v); if (!n.delete(c.id)) n.add(c.id); return n; }); }} />
            <span className="min-w-0 flex-1"><span className="block font-medium">{d.servicios.find((s) => s.id === c.servicioId)?.nombre}</span><span className="text-muted-foreground">{c.hora} · {emp(c.empleadoId)}</span></span><b>{pesos(c.precio)}</b></label>))}</div></fieldset>
        {quienes.map((e) => <div key={e} className="space-y-1.5"><label htmlFor={`p-${e}`} className="text-sm font-medium">Propina para {emp(e)}<span className="font-normal text-muted-foreground"> (opcional)</span></label><input id={`p-${e}`} type="number" inputMode="decimal" min={0} step="0.01" placeholder="0" value={propinas[e] ?? ""} onChange={(ev) => { setPropinas({ ...propinas, [e]: ev.target.value }); setError(""); }} className={cx(claseCampo, "h-11")} /></div>)}
        <fieldset><legend className="mb-2 text-sm font-medium">¿Cómo paga?</legend><div className="grid grid-cols-2 gap-2">{MEDIOS.map(([k, n]) => <button key={k} type="button" aria-pressed={medio === k} onClick={() => { setMedio(k); setError(""); }} className={cx("h-11 rounded-md border text-sm font-medium transition-colors", medio === k ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary")}>{n}</button>)}</div></fieldset>
        {medio === "transferencia" && (d.ajustes.cuentas.length ? <div className="space-y-3 rounded-lg bg-secondary p-4">{d.ajustes.cuentas.map((c, i) => <DatosCuenta key={i} c={c} />)}</div> : <p className="text-sm text-muted-foreground">Todavía no hay cuentas cargadas. La administración las agrega en Integraciones.</p>)}
        {medio === "mercadopago" && <p className="text-sm text-muted-foreground">Cobra desde tu app o lector de Mercado Pago. Komni solo anota el pago.</p>}
        <dl className="space-y-1 border-t pt-4 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Servicios</dt><dd>{pesos(servicios)}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Propina</dt><dd>{pesos(propina)}</dd></div><div className="flex justify-between text-lg font-bold text-primary"><dt>Total</dt><dd>{pesos(servicios + propina)}</dd></div></dl>
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><Boton variante="outline" onClick={onCerrar}>Cancelar</Boton><Boton type="submit" disabled={ocupado}>{ocupado ? "Guardando..." : "Registrar cobro"}</Boton></div>
      </form>
    </Dialogo>
  );
}

export function Caja() {
  const { d, sesion } = useKomni();
  const [dia, setDia] = useState(hoy());
  const [cobro, setCobro] = useState<Cita | null>(null);
  const cobros = d.movimientos.filter((m) => m.tipo === "ingreso" && m.fecha === dia), propinas = d.propinas.filter((p) => p.citaId && p.fecha === dia);
  const suma = (l: { monto: number }[]) => l.reduce((s, x) => s + x.monto, 0);
  const verPropinas = sesion.rol === "admin" || dia === hoy(); // el equipo de la caja solo recibe las de hoy
  const faltan = Object.values(d.citas.filter((c) => c.fecha === dia && pendiente(c)).sort((a, b) => a.hora.localeCompare(b.hora)).reduce<Record<string, Cita[]>>((g, c) => { (g[c.clienteId] ??= []).push(c); return g; }, {}));
  const medios = [...MEDIOS.map(([k]) => k as string), ""].map((k) => ({ k, cobrado: suma(cobros.filter((m) => (m.medio ?? "") === k)), propina: suma(propinas.filter((p) => p.medio === k)) })).filter((x) => x.cobrado || x.propina);
  const serv = (c: Cita) => d.servicios.find((s) => s.id === c.servicioId)?.nombre ?? "Servicio";
  return (
    <div className="space-y-6">
      <Encabezado titulo="Caja" desc="Cobra los turnos del día, con propina si la hay"><input type="date" aria-label="Día" value={dia} max={hoy()} onChange={(e) => e.target.value && setDia(e.target.value)} className={cx(claseCampo, "h-11 sm:w-44")} /></Encabezado>
      <div className="grid gap-4 sm:grid-cols-3"><Cifra nombre="Ingresos del día" valor={pesos(suma(cobros))} icono={Banknote} nota="Servicios y productos, sin propinas" /><Cifra nombre="Propinas del día" valor={verPropinas ? pesos(suma(propinas)) : "Sin acceso"} icono={HandCoins} nota="Son de cada profesional" /><Cifra nombre="Falta cobrar" valor={pesos(faltan.flat().reduce((s, c) => s + c.precio, 0))} icono={Wallet} nota={`${faltan.length} ${faltan.length === 1 ? "clienta" : "clientas"}`} /></div>
      <Bloque titulo="Por cobrar">{faltan.length ? <div className="space-y-3">{faltan.map((l) => (
        <div key={l[0].clienteId} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
          <div className="min-w-0"><p className="font-medium">{d.clientes.find((k) => k.id === l[0].clienteId)?.nombre ?? "Clienta"}</p>{l.map((c) => <p key={c.id} className="text-sm text-muted-foreground">{c.hora} · {serv(c)} con {d.empleados.find((e) => e.id === c.empleadoId)?.nombre}</p>)}</div>
          <div className="flex items-center gap-3"><Etiqueta tono={TONO_CITA[l[0].estado]}>{mayus(l[0].estado)}</Etiqueta><p className="font-bold text-primary">{pesos(l.reduce((s, c) => s + c.precio, 0))}</p><Boton onClick={() => setCobro(l[0])}>Cobrar</Boton></div>
        </div>))}</div> : <Vacio>No hay turnos por cobrar en este día.</Vacio>}</Bloque>
      <Bloque titulo="Cobrado, por forma de pago" desc="Para cerrar la caja">{medios.length ? <ul className="divide-y rounded-lg border">{medios.map((x) => <li key={x.k} className="flex items-center justify-between gap-4 p-4 text-sm"><div><p className="font-medium">{medioTexto(x.k) || "Sin forma de pago anotada"}</p>{x.propina > 0 && <p className="text-muted-foreground">{pesos(x.cobrado)} + {pesos(x.propina)} de propina</p>}</div><b className="text-base">{pesos(x.cobrado + x.propina)}</b></li>)}</ul> : <Vacio>Todavía no hay cobros en este día.</Vacio>}</Bloque>
      {cobro && <Cobro cita={cobro} onCerrar={() => setCobro(null)} />}
    </div>
  );
}
