import { useState, type FormEvent, type ReactNode } from "react";
import { BarChart3, CreditCard, Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { useKomni, type Cuenta } from "../datos";
import { Bloque, Boton, claseCampo, Confirmar, cx, Encabezado, Etiqueta, Formulario, Vacio } from "../ui";
import { DatosCuenta, TIPOS } from "./caja";

const Titulo = ({ I, children }: { I: typeof Landmark; children: ReactNode }) => <span className="flex items-center gap-2"><I className="h-5 w-5 text-primary" />{children}</span>;

export function Integraciones() {
  const { d, ajustar } = useKomni();
  const { cuentas, google = { gtm: "", ga: "" }, mercadopago: mp } = d.ajustes;
  const [cuenta, setCuenta] = useState<number | null>(null), [borrar, setBorrar] = useState<number | null>(null);
  const [claves, setClaves] = useState(false), [quitar, setQuitar] = useState(false);
  const [g, setG] = useState(google), [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  const guardarGoogle = async (e: FormEvent) => { e.preventDefault(); setOcupado(true); setError((await ajustar({ seccion: "google", ...g }, "Google guardado")) || ""); setOcupado(false); };
  const actual: Cuenta | undefined = cuenta === null ? undefined : cuentas[cuenta];
  return (
    <div className="space-y-6">
      <Encabezado titulo="Integraciones" desc="Cuentas para cobrar y servicios conectados. Solo lo ve la administración." />
      <Bloque titulo={<Titulo I={Landmark}>Cuentas para transferencias</Titulo>} desc="Aparecen en la caja al elegir Transferencia, para pasarle los datos a la clienta." extra={<Boton onClick={() => setCuenta(cuentas.length)}><Plus className="h-4 w-4" />Agregar cuenta</Boton>}>
        {cuentas.length ? <div className="space-y-3">{cuentas.map((c, i) => <div key={i} className="flex flex-wrap items-start justify-between gap-4 rounded-lg border p-4"><DatosCuenta c={c} /><div className="flex shrink-0 gap-2"><Boton variante="outline" tam="icon" aria-label={`Editar cuenta de ${c.banco}`} onClick={() => setCuenta(i)}><Pencil className="h-4 w-4" /></Boton><Boton variante="outline" tam="icon" aria-label={`Eliminar cuenta de ${c.banco}`} onClick={() => setBorrar(i)}><Trash2 className="h-4 w-4 text-destructive" /></Boton></div></div>)}</div> : <Vacio>Agrega tu cuenta corriente o caja de ahorro.</Vacio>}
      </Bloque>
      <Bloque titulo={<Titulo I={CreditCard}>Mercado Pago</Titulo>} desc="Guarda aquí tus claves. Por ahora Komni no cobra solo: en la caja se anota el pago que hagas con Mercado Pago." extra={<Etiqueta tono={mp?.termina ? "ambar" : "gris"}>{mp?.termina ? "Claves guardadas" : "Sin claves"}</Etiqueta>}>
        {mp?.termina ? <div className="space-y-1 text-sm"><p className="break-all"><span className="text-muted-foreground">Public Key:</span> {mp.publica}</p><p><span className="text-muted-foreground">Access Token:</span> termina en {mp.termina}</p></div> : <p className="text-sm text-muted-foreground">Están en Mercado Pago, en Tus integraciones, dentro de las credenciales de tu aplicación. No las compartas con nadie.</p>}
        <div className="mt-4 flex flex-wrap gap-2"><Boton variante="outline" onClick={() => setClaves(true)}>{mp?.termina ? "Cambiar claves" : "Agregar claves"}</Boton>{mp?.termina && <Boton variante="ghost" onClick={() => setQuitar(true)}>Quitar</Boton>}</div>
      </Bloque>
      <Bloque titulo={<Titulo I={BarChart3}>Google</Titulo>} desc="Mide las visitas a tus reservas en línea. No se carga en la administración ni recibe datos de tus clientas.">
        <form onSubmit={guardarGoogle} noValidate className="grid gap-4 sm:grid-cols-2">
          {([["gtm", "Google Tag Manager", "GTM-ABC1234"], ["ga", "Google Analytics", "G-ABC1234567"]] as const).map(([k, l, ej]) => <div key={k} className="space-y-1.5"><label htmlFor={`g-${k}`} className="text-sm font-medium">{l}</label><input id={`g-${k}`} value={g[k]} placeholder={ej} autoComplete="off" onChange={(e) => { setG({ ...g, [k]: e.target.value }); setError(""); }} className={cx(claseCampo, "h-11")} /></div>)}
          <p className="text-sm text-muted-foreground sm:col-span-2">Si ya tienes Analytics dentro de Tag Manager, completa solo Tag Manager. Con los dos, cada visita se cuenta doble.</p>
          {error && <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">{error}</p>}
          <div className="sm:col-span-2"><Boton type="submit" disabled={ocupado || (g.gtm === google.gtm && g.ga === google.ga)}>Guardar</Boton></div>
        </form>
      </Bloque>
      {cuenta !== null && <Formulario titulo={actual ? "Editar cuenta" : "Agregar cuenta"} inicial={actual ? { ...actual } : { tipo: "ahorro" }} onCerrar={() => setCuenta(null)}
        campos={[{ k: "tipo", label: "Tipo de cuenta", tipo: "select", opciones: Object.entries(TIPOS) }, { k: "banco", label: "Banco o billetera" }, { k: "titular", label: "Titular" }, { k: "alias", label: "Alias", opcional: true }, { k: "cbu", label: "CBU o CVU", opcional: true, ejemplo: "22 números" }]}
        onGuardar={(v) => ajustar({ seccion: "cuentas", cuentas: actual ? cuentas.map((c, i) => (i === cuenta ? v : c)) : [...cuentas, v] }, "Cuenta guardada")} />}
      {borrar !== null && <Confirmar titulo="¿Eliminar la cuenta?" texto={`${cuentas[borrar]?.banco}, de ${cuentas[borrar]?.titular}. Dejará de aparecer en la caja.`} onCerrar={() => setBorrar(null)} onSi={() => ajustar({ seccion: "cuentas", cuentas: cuentas.filter((_, i) => i !== borrar) }, "Cuenta eliminada")} />}
      {claves && <Formulario titulo="Claves de Mercado Pago" desc="El Access Token se guarda cifrado y no se vuelve a mostrar completo." onCerrar={() => setClaves(false)}
        campos={[{ k: "publica", label: "Public Key", ejemplo: "APP_USR-..." }, { k: "token", label: "Access Token", tipo: "password", ejemplo: "APP_USR-..." }]} onGuardar={(v) => ajustar({ seccion: "mercadopago", ...v }, "Claves guardadas")} />}
      {quitar && <Confirmar titulo="¿Quitar Mercado Pago?" texto="Se borran las claves guardadas en Komni. Tu cuenta de Mercado Pago no cambia." boton="Quitar" onCerrar={() => setQuitar(false)} onSi={() => ajustar({ seccion: "mercadopago", quitar: true }, "Mercado Pago quitado")} />}
    </div>
  );
}
