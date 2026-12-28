# client-dashboards

Dashboards de clientes (Next.js App Router + Supabase Auth/RLS).

## Configuración

1. Copiá las variables de entorno:

   ```bash
   cp .env.example .env.local
   ```

   - `NEXT_PUBLIC_SUPABASE_URL` — URL del proyecto Supabase.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — clave publicable / anon.

2. Instalá dependencias y levantá el entorno:

   ```bash
   npm install
   npm run dev
   ```

3. Build de producción:

   ```bash
   npm run build
   ```

## Dashboard de mensajería ("messaging_summary")

- `app/dashboard/[slug]/page.tsx` — server component. Busca el cliente por
  `slug`, su primer dashboard y, si `config.type === "messaging_summary"`,
  carga el snapshot con `loadSummary(client.id, config.widget, { period, since, until })`.
- `lib/dashboard/messaging.ts` — `loadSummary` lee la tabla `snapshots`. Por
  defecto filtra por `period` (ej. `30d`); si llegan `since` y `until` por query
  string, ese rango exacto tiene prioridad. Si no hay snapshot, devuelve `null`
  (la UI muestra "Sin datos para este período"). No estima ni interpola datos.
- `components/MessagingDashboard.tsx` — client component con el diseño: tarjetas
  de mensajes/leads, donut por origen (recharts), detalle por canal e inversión
  total. Formato de moneda `es-AR` (ARS, sin decimales).

### Período personalizado

La página acepta `?period=7d|30d|90d` o un rango `?since=YYYY-MM-DD&until=YYYY-MM-DD`.
El selector "Personalizado" valida que *desde* sea anterior o igual a *hasta*
antes de navegar.
