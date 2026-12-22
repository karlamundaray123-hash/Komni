/** Prepara la base de datos. Se ejecuta en cada publicación y solo agrega lo que falta. */
import { getMigrations } from "better-auth/db/migration";
import { direccion, pool, transaccion } from "./base.js";
import { opciones } from "./acceso.js";
import { sqlTablas } from "./esquema.js";

if (!direccion) {
  console.log("Sin base de datos configurada: se omite la preparación.");
} else {
  const { runMigrations } = await getMigrations(opciones);
  await runMigrations();
  await transaccion(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(7201)");
    await c.query(sqlTablas());
    await c.query(`
      CREATE TABLE IF NOT EXISTS registros (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, fecha timestamptz NOT NULL DEFAULT now(), usuario text NOT NULL, accion text NOT NULL, tipo text NOT NULL, detalle text NOT NULL DEFAULT '');
      CREATE TABLE IF NOT EXISTS limites (clave text PRIMARY KEY, inicio timestamptz NOT NULL DEFAULT now(), n integer NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS enlaces (huella text PRIMARY KEY, email text NOT NULL, motivo text NOT NULL CHECK (motivo IN ('registro','clave')), nombre text NOT NULL DEFAULT '', telefono text NOT NULL DEFAULT '', vence timestamptz NOT NULL);
      CREATE TABLE IF NOT EXISTS fotos (empleado_id text PRIMARY KEY REFERENCES empleados(id) ON DELETE CASCADE, huella text NOT NULL, datos bytea NOT NULL);
      CREATE TABLE IF NOT EXISTS ajustes (seccion text PRIMARY KEY, valor jsonb NOT NULL, secreto text);
      CREATE INDEX IF NOT EXISTS citas_dia ON citas (empleado_id, fecha);
      CREATE INDEX IF NOT EXISTS clientes_correo ON clientes (lower(email));`);
    // Cierra las tablas: solo la conexión privada del servidor puede leerlas. Neon ofrece otras
    // puertas (Data API, Neon Auth) y sin esto podrían quedar a la vista de cualquiera que se registre.
    await c.query(`DO $$ DECLARE t record; r record; BEGIN
      FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
        EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC', t.tablename);
        FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anonymous', 'anon', 'authenticated') LOOP
          EXECUTE format('REVOKE ALL ON public.%I FROM %I', t.tablename, r.rolname);
        END LOOP;
      END LOOP; END $$`);
    // Lista inicial de servicios (la de la página original), solo la primera vez.
    const { rows } = await c.query("SELECT (SELECT count(*) FROM servicios) + (SELECT count(*) FROM registros) AS n");
    if (Number(rows[0].n) === 0) await c.query(`INSERT INTO servicios (id, nombre, descripcion, duracion, precio) VALUES
      ('s1','Corte de cabello','Corte y peinado',45,250), ('s2','Facial básico','Limpieza facial profunda',60,450),
      ('s3','Manicura','Manicura completa con esmaltado',60,200), ('s4','Masaje relajante','Masaje corporal de 60 minutos',60,600),
      ('s5','Pedicura','Pedicura completa con esmaltado',60,250)`);
  });
  console.log("Base de datos lista.");
}
await pool.end();
