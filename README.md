# Komni

Gestión inteligente para tu estética: agenda, clientes, empleados, inventario, proveedores, compras, contabilidad, reportes, marketing, usuarios, auditoría, panel de profesional y reservas en línea.

## Estado

Primera versión, reconstruida a partir del sitio público original. **Es una demostración**:

- Los datos son de ejemplo y los cambios se guardan solo en el navegador de cada persona.
- No hay inicio de sesión real: los perfiles de entrada muestran qué vería cada rol, pero no protegen información.
- No envía correos ni está conectada a redes sociales.

No captures datos reales de clientas hasta conectar una base de datos y un inicio de sesión.

## Uso

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/index.html
```

## Estructura

- `src/datos.ts`: tipos, datos de ejemplo y guardado. Es el punto donde se conecta una base de datos.
- `src/ui.tsx`: botones, tarjetas, formularios y calendario.
- `src/paginas/`: pantallas (`gestion`, `control`, `publicas`).
- `src/index.css`: colores y tipografía de marca (el color principal se cambia en `--primary`).
- `src/logo.tsx`: logotipo y símbolo.
