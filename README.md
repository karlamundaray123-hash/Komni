# Komni

Gestión inteligente para tu estética: agenda, clientes, servicios, empleados, inventario, proveedores, compras, contabilidad, reportes, marketing, usuarios, auditoría, panel de profesional y reservas en línea.

- Los datos se guardan en una base PostgreSQL (Neon, conectada desde Vercel).
- Se entra con correo y contraseña. Las cuentas del equipo las crea la administración en **Usuarios**. Las clientas pueden registrarse solas confirmando su correo.
- Los correos (registro y contraseña olvidada) salen por Resend. No está conectado a redes sociales.
- La **Caja** cobra los servicios y la propina juntos. La propina es de la profesional: no suma a los ingresos ni a las comisiones.
- En **Integraciones** se cargan las cuentas para transferencias, Google Tag Manager, Google Analytics y las claves de Mercado Pago. Google solo se carga en las reservas en línea y sin sesión abierta. Mercado Pago todavía no cobra: sus claves quedan guardadas, con el Access Token cifrado.

## Quién ve qué

| Rol | Acceso |
| --- | --- |
| Administrador | Todo |
| Empleado | Turnos, CRM y ERP, sin servicios, comisiones, KPIs ni Configuraciones |
| Profesional | Solo Configuraciones, con su foto, horario, ausencias, tiempo de espera, turnos, comisiones y propinas, sin contacto ni notas de las clientas |
| Cliente | Solo su historial de visitas, servicios y productos. Puede poner su cumpleaños |
| Sin cuenta | Reservar en línea: servicios, profesionales y horarios libres |

El menú (Turnos, CRM, ERP, Configuraciones) y quién ve cada página están en `MENU`, en `src/App.tsx`. Los permisos se revisan en el servidor (`servidor/app.js`), no solo en la pantalla.

## Configuración en Vercel

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a la base. La pone la integración de Neon. |
| `CODIGO_ACTIVACION_SHA256` | Huella SHA-256 del código que permite crear la primera cuenta. Deja de servir cuando ya existe una. |
| `RESEND_API_KEY` | Clave de Resend. Sin ella, el registro y la recuperación por correo no aparecen. |
| `CORREO_REMITENTE` | Opcional. Por defecto, `Komni <onboarding@resend.dev>`, que solo entrega a la dirección dueña de la cuenta de Resend. Con un dominio verificado: `Komni <hola@tudominio.com>`. |
| `ZONA_HORARIA` | Opcional. Por defecto, `America/Argentina/Buenos_Aires`. |

Nunca guardes claves en este repositorio: es público.

## Uso

```bash
npm install
npm run build                          # genera dist/index.html
DATABASE_URL=postgres://... npm run migrar   # crea o actualiza las tablas
DATABASE_URL=postgres://... npm run local    # http://localhost:3000
```

### Datos de prueba

`npm run prueba cargar` agrega una peluquería inventada (5 profesionales, servicios, clientas, turnos de diciembre de 2026 y enero de 2027, gastos y productos). Todo dice "(prueba)" y su id empieza con `demo-`. `npm run prueba quitar` lo borra junto y conserva lo propio.

## Estructura

- `api/index.js`: entrada de la API en Vercel. `vercel.json` le manda todo lo que empieza con `/api/`.
- `servidor/`: tablas y validación (`esquema.js`), cuentas y sesiones (`acceso.js`), integraciones (`ajustes.js`), permisos y reglas (`app.js`), preparación de la base (`migrar.js`), datos de prueba (`prueba.js`).
- `src/datos.ts`: tipos y conexión de las pantallas con la API.
- `src/ui.tsx`: botones, tarjetas, formularios y calendario.
- `src/paginas/`: pantallas (`gestion`, `caja`, `control`, `ajustes`, `publicas`).
- `src/index.css` y `src/logo.tsx`: marca.
