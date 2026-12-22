/** Correos con Resend. Sin RESEND_API_KEY, el registro y la recuperación de contraseña quedan apagados. */
export const hayCorreo = () => !!process.env.RESEND_API_KEY;

export async function enviarCorreo({ para, asunto, texto, boton, enlace }) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#12343b"><p style="font-size:24px;font-weight:bold;color:#005B73">Komni</p><p style="font-size:16px;line-height:1.5">${texto}</p><p style="margin:28px 0"><a href="${enlace}" style="background:#005B73;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${boton}</a></p><p style="font-size:13px;color:#5b6f74">El enlace sirve una sola vez y vence en una hora. Si no lo pediste tú, ignora este correo.</p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    // onboarding@resend.dev es el remitente de prueba: solo entrega a la dirección dueña de la cuenta de Resend.
    body: JSON.stringify({ from: process.env.CORREO_REMITENTE || "Komni <onboarding@resend.dev>", to: [para], subject: asunto, html, text: `${texto}\n\n${boton}: ${enlace}\n\nEl enlace sirve una sola vez y vence en una hora. Si no lo pediste tú, ignora este correo.` }),
  });
  if (!r.ok) throw new Error(`Resend respondió ${r.status} (${(await r.json().catch(() => ({}))).name ?? "sin detalle"})`);
}
