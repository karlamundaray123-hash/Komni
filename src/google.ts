/** Google Tag Manager y Analytics. Solo se cargan en las reservas en línea y nunca con una sesión abierta. */
import type { Google } from "./datos";

type Ventana = Window & { dataLayer?: unknown[] };
const w = window as Ventana;
let activo: Google | null = null;
export const midiendo = () => !!activo;

const traer = (url: string) => { const s = document.createElement("script"); s.async = true; s.src = url; document.head.append(s); };
// Google espera recibir el objeto "arguments" tal cual.
function gtag(..._: unknown[]) { w.dataLayer!.push(arguments); }

export function medir(g: Google) {
  if (activo || (!g.gtm && !g.ga)) return;
  activo = g;
  w.dataLayer ??= [];
  if (g.gtm) { w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" }); traer(`https://www.googletagmanager.com/gtm.js?id=${g.gtm}`); }
  if (g.ga) { gtag("js", new Date()); gtag("config", g.ga); traer(`https://www.googletagmanager.com/gtag/js?id=${g.ga}`); }
}
/** Avisa que hubo una reserva: el servicio y el precio, sin ningún dato de la clienta. */
export function reservaHecha(servicio: string, valor: number) {
  if (activo?.gtm) w.dataLayer!.push({ event: "reserva_confirmada", servicio, valor, moneda: "ARS" });
  if (activo?.ga) gtag("event", "reserva_confirmada", { send_to: activo.ga, servicio, value: valor, currency: "ARS" });
}
