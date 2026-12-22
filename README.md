# Komni

Gestión inteligente para tu estética: agenda, clientes, servicios, empleados, inventario, proveedores, compras, contabilidad, reportes, marketing, usuarios, auditoría, panel de profesional y reservas en línea.

- Los datos se guardan en una base PostgreSQL (Neon, conectada desde Vercel).
- Se entra con correo y contraseña. No hay registro abierto: las cuentas las crea la administración en **Usuarios**.
- No envía correos ni está conectado a redes sociales.

## Quién ve qué

| Rol | Acceso |
| --- | --- |
| Administrador | Todo |
| Empleado | Turnos, CRM y ERP, sin servicios, comisiones, KPIs ni Configuraciones |
| Profesional | Solo Configuraciones, con sus turnos y comisiones, sin contacto ni notas de las clientas |
| Cliente | Solo su historial de visitas, servicios y productos. Puede poner su cumpleaños |
| Sin cuenta | Reservar en línea: servicios, profesionales y horarios libres |

El menú (Turnos, CRM, ERP, Configuraciones) y quién ve cada página están en `MENU`, en `src/App.tsx`. Los permisos se revisan en el servidor (`servidor/app.js`), no solo en la pantalla.

## Configuración en Vercel

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a la base. La pone la integración de Neon. |
| `CODIGO_ACTIVACION_SHA256` | Huella SHA-256 del código que permite crear la primera cuenta. Deja de servir cuando ya existe una. |
| `ZONA_HORARIA` | Opcional. Por defecto, `America/Argentina/Buenos_Aires`. |

Nunca guardes claves en este repositorio: es público.

## Uso

```bash
npm install
npm run build                          # genera dist/index.html
DATABASE_URL=postgres://... npm run migrar   # crea o actualiza las tablas
DATABASE_URL=postgres://... npm run local    # http://localhost:3000
```

## Estructura

- `api/index.js`: entrada de la API en Vercel. `vercel.json` le manda todo lo que empieza con `/api/`.
- `servidor/`: tablas y validación (`esquema.js`), cuentas y sesiones (`acceso.js`), permisos y reglas (`app.js`), preparación de la base (`migrar.js`).
- `src/datos.ts`: tipos y conexión de las pantallas con la API.
- `src/ui.tsx`: botones, tarjetas, formularios y calendario.
- `src/paginas/`: pantallas (`gestion`, `control`, `publicas`).
- `src/index.css` y `src/logo.tsx`: marca.
