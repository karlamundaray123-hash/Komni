/** Integraciones y cuentas para cobrar. La clave de Mercado Pago se guarda cifrada y nunca vuelve a salir del servidor. */
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { direccion, pool } from "./base.js";

const mal = (m) => Object.assign(new Error(m), { estado: 400 });
const limpio = (v, max = 100) => { const t = typeof v === "string" ? v.trim() : ""; if (t.length > max) throw mal("Uno de los datos es demasiado largo."); return t; };

function cifrar(t) {
  const clave = createHash("sha256").update(`komni-ajustes|${process.env.BETTER_AUTH_SECRET || direccion}`).digest(), iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", clave, iv), x = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), x].map((b) => b.toString("base64")).join(".");
}
/** Los dígitos de control del CBU o CVU detectan casi cualquier error al escribirlo. */
export function cbuValido(v) {
  if (!/^\d{22}$/.test(v)) return false;
  const ok = (t, pesos) => (10 - ([...t.slice(0, -1)].reduce((s, d, i) => s + d * pesos[i], 0) % 10)) % 10 === Number(t.at(-1));
  return ok(v.slice(0, 8), [7, 1, 3, 9, 7, 1, 3]) && ok(v.slice(8), [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]);
}

export async function ajustes(todo) {
  const { rows } = await pool.query("SELECT seccion, valor FROM ajustes");
  const de = (s) => rows.find((r) => r.seccion === s)?.valor;
  const cuentas = de("cuentas") ?? [];
  return todo ? { cuentas, google: de("google") ?? { gtm: "", ga: "" }, mercadopago: de("mercadopago") ?? { publica: "", termina: "" } } : { cuentas };
}

export async function guardarAjustes(x) {
  let valor, secreto = null, detalle;
  if (x.seccion === "google") {
    const gtm = limpio(x.gtm).toUpperCase(), ga = limpio(x.ga).toUpperCase();
    if (gtm && !/^GTM-[A-Z0-9]{4,12}$/.test(gtm)) throw mal("El código de Tag Manager empieza con GTM-, por ejemplo GTM-ABC1234.");
    if (ga && !/^G-[A-Z0-9]{6,14}$/.test(ga)) throw mal("El código de Analytics empieza con G-, por ejemplo G-ABC1234567.");
    valor = { gtm, ga }; detalle = "Google";
  } else if (x.seccion === "cuentas") {
    if (!Array.isArray(x.cuentas) || x.cuentas.length > 10) throw mal("Puedes guardar hasta 10 cuentas.");
    valor = x.cuentas.map((c) => {
      const r = { tipo: c?.tipo, banco: limpio(c?.banco), titular: limpio(c?.titular), cbu: limpio(c?.cbu).replace(/[\s-]/g, ""), alias: limpio(c?.alias) };
      if (!["corriente", "ahorro"].includes(r.tipo) || !r.banco || !r.titular) throw mal("Completa el tipo de cuenta, el banco y el titular.");
      if (!r.cbu && !r.alias) throw mal("Escribe el CBU o el alias.");
      if (r.cbu && !cbuValido(r.cbu)) throw mal("Ese CBU no es válido. Son 22 números: revisa que no falte ni sobre ninguno.");
      if (r.alias && !/^[A-Za-z0-9.-]{6,20}$/.test(r.alias)) throw mal("El alias tiene entre 6 y 20 letras, números, puntos o guiones.");
      return r;
    });
    detalle = "Cuentas para transferencias";
  } else if (x.seccion === "mercadopago") {
    if (x.quitar) { await pool.query("DELETE FROM ajustes WHERE seccion = 'mercadopago'"); return "Mercado Pago quitado"; }
    const publica = limpio(x.publica, 200), token = limpio(x.token, 300);
    if (!/^(APP_USR|TEST)-[\w-]{10,}$/.test(publica)) throw mal("La Public Key empieza con APP_USR- o TEST-.");
    if (!/^(APP_USR|TEST)-[\w-]{20,}$/.test(token)) throw mal("El Access Token empieza con APP_USR- o TEST-.");
    valor = { publica, termina: token.slice(-4) }; secreto = cifrar(token); detalle = "Mercado Pago";
  } else throw mal("Los datos no se entienden.");
  await pool.query("INSERT INTO ajustes (seccion, valor, secreto) VALUES ($1,$2,$3) ON CONFLICT (seccion) DO UPDATE SET valor = $2, secreto = $3", [x.seccion, JSON.stringify(valor), secreto]);
  return detalle;
}
