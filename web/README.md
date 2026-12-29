# CERTIC AGRO · Frontend web (rama `Veneno`)

Frontend web (Vite + React + TypeScript) conectado a **Supabase** con `supabase-js`.
Es el primer frontend *con código fuente real* del proyecto: el `CERTIC AGRO — UI App.html`
de la raíz es un prototipo compilado (bundle), aquí reconstruimos la app sobre el
esquema real de `supabase/`.

> Nota: la arquitectura final documentada es móvil (Expo + React Native + PowerSync, offline-first).
> Este frontend web es un MVP / banco de pruebas para validar el backend y los flujos de punta a punta.

## Puesta en marcha

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. En el **SQL Editor** ejecuta, en orden:
   - `../supabase/migrations/0001_init.sql` (tablas, RLS, triggers, PostGIS)
   - `../supabase/migrations/0002_marketplace.sql` (publicaciones, pedidos, logística)
   - `../supabase/migrations/0003_admin.sql` (panel admin de logística)
   - `../supabase/seed.sql` (catálogos: cultivos, tipos de labor, unidades)
3. Para desarrollo, desactiva *Authentication → Providers → Email → "Confirm email"*
   (así el login funciona al instante, sin correo de confirmación).
4. Copia `.env.example` a `.env` y rellena:
   ```
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-public-key
   ```
5. Instala y arranca:
   ```
   npm install
   npm run dev
   ```

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (http://localhost:5173) |
| `npm run build` | Typecheck (`tsc -b`) + build de producción |
| `npm run lint` | ESLint |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run test:watch` | Pruebas en modo watch |

## Despliegue en Vercel

El proyecto vive en el subdirectorio `web/` del repo. Pasos en el panel de Vercel:

1. **Add New… → Project** e importa el repo `Pavel0990/certic-agro`.
   (La cuenta de GitHub conectada a Vercel debe tener acceso al repo.)
2. **Root Directory** → `web`. El framework se detecta solo (**Vite**):
   build `npm run build`, salida `dist`.
3. **Environment Variables** (Production y Preview):
   - `VITE_SUPABASE_URL` = `https://TU-PROYECTO.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = tu *publishable/anon* key
   (Se incrustan en el build; la *publishable* es pública por diseño.)
4. **Production Branch**: en *Settings → Git*, pon `Veneno` (ahí está el código);
   o fusiona `Veneno` → `main` y despliega `main`.
5. Deploy. Cada push a la rama de producción vuelve a desplegar automáticamente.

`vercel.json` ya incluye el *rewrite* SPA para que rutas como `/t` (vista pública
de una labor) sirvan `index.html` en vez de dar 404.

> Tras el primer deploy, opcionalmente agrega el dominio de Vercel en
> *Supabase → Authentication → URL Configuration* (solo si luego usas flujos de
> correo/redirect; el login por email+contraseña no lo necesita).

## Estructura

```
src/
  lib/
    supabase.ts     Cliente único (lee credenciales del .env)
    types.ts        Tipos alineados con el esquema SQL
    validacion.ts   Validación pura (refleja los CHECK del esquema)
    errores.ts      Traduce errores de Postgres/RLS a español
    fincas.ts       Datos: fincas (crear declarada, listar, archivar)
    catalogos.ts    Datos: cultivos, tipos_labor, unidades (solo lectura)
    tareas.ts       Datos: agenda (crear, listar, completar con recurrencia)
    costos.ts       Datos: gastos (crear, listar, total)
    cosechas.ts     Datos: cosechas (crear, listar)
    ventas.ts       Datos: ventas + cobro parcial (por cobrar, totales)
    resumen.ts      Agregado puro para el resumen de la finca
    __tests__/      Pruebas Vitest
  components/
    Login.tsx       Acceso de desarrollo (email + contraseña)
    Inicio.tsx      Shell: pestañas + selector de finca
    Fincas.tsx      Crear / listar / archivar fincas
    Agenda.tsx      Labores por finca (tipo, fecha, recurrencia, "marcar hecha", compartir por WhatsApp)
    Costos.tsx      Gastos por finca con total
    Cosechas.tsx    Cosechas por finca (cantidad, unidad, cinta)
    Ventas.tsx      Ventas con cobro parcial, "por cobrar" y cosecha de origen
    Resumen.tsx     KPIs: pendientes, gastos, vendido, por cobrar, balance
```

## Modelo de seguridad

- **RLS es la única fuente de verdad.** Toda tabla filtra por `productor_id = auth.uid()`:
  cada usuario solo ve y edita lo suyo. El frontend no puede saltarse esto.
- **La anon key es pública por diseño** (va en el navegador). NUNCA debe aparecer aquí la
  `service_role` key ni ningún otro secreto; el test `__tests__/seguridad.test.ts` lo verifica
  automáticamente en cada corrida.
- **Validación en profundidad:** `validacion.ts` repite en el cliente las reglas del esquema
  (área > 0, recurrencia 1..365, categorías válidas…) para mejor UX, pero el servidor
  siempre revalida con sus `CHECK` y triggers.
- **Concurrencia optimista:** las ediciones suben `revision` en 1; el servidor rechaza
  revisiones viejas con el código `40001`, que `errores.ts` traduce a "Requiere revisión".

## Pruebas

**Frontend (este proyecto):** `npm test` — 65 pruebas que cubren validación (fincas,
tareas, costos, cosechas, ventas con límite de cobro, publicaciones/pedidos del mercado),
mapeo de errores, cálculos de ventas y resumen, trazabilidad venta↔cosecha, compartir por
WhatsApp, rutas/token de la vista pública, formato de precios y logística, y el guardia de
seguridad (sin `service_role` ni JWT embebidos). No requieren backend: usan lógica pura.

**Backend (esquema):** `../supabase/tests/contrato.sql` es un contrato de ~280 líneas que
verifica, entre otros: aislamiento entre productores (un productor no ve/toca datos de otro),
que el productor no puede cambiarse el `rol` ni `verificado`, los conflictos de concurrencia,
los límites de cobro parcial y la protección de registros archivados. Requiere Postgres +
PostGIS; se puede correr pegándolo en el SQL Editor de Supabase o con `psql` contra la base.

## Pendiente (próximos incrementos)

- Auth real: **teléfono + PIN de 6 dígitos**, cuentas creadas por admin (API admin de Supabase, sin SMS).
- Camino a la app móvil: migrar la capa de datos a **PowerSync** (offline-first).

### Ya implementado

- **Lotes** (subdivisión de la finca) y asociación opcional de labores/costos/cosechas a un lote.
- **Trazabilidad venta → cosecha**: cada venta puede enlazar su cosecha de origen.
- **Compartir labor por WhatsApp**: botón en la Agenda que arma el mensaje (`lib/compartir.ts`) y abre `wa.me` con el texto precargado; si el backend está activo, incluye además el enlace público.
- **Vista pública `/t#<token>`** (`components/VistaPublicaLabor.tsx` + `lib/publico.ts`): un trabajador sin cuenta abre el enlace y ve la labor en solo lectura. Alineada al contrato del esquema (`tarea_por_token`, `emitir_enlace`); al emitir y leer tokens usa las RPC del backend. El token viaja en el **hash** (`#`) para no quedar en logs del servidor. Funciona en cuanto exista el proyecto Supabase.
- **Responsive móvil**: las tablas anchas (p. ej. Ventas) se desplazan en horizontal en pantallas pequeñas en lugar de aplastarse.
- **Marketplace** (`components/Mercado*.tsx` + `lib/mercado.ts`, `lib/pedidos.ts`, `lib/logistica.ts`): vitrina pública para vender/comprar **productos agrícolas, agroquímicos y fincas**. Explorar con filtros por tipo y búsqueda; publicar con detalles; hacer pedidos (sin pago en la app). En cada pedido se ofrece la **logística de Certic** (el equipo cotiza el envío productor↔comprador). Contrato de backend en `../supabase/migrations/0002_marketplace.sql` (tablas `mercado_publicaciones`, `mercado_pedidos`, `mercado_logistica` con RLS pública de vitrina y función admin `cotizar_logistica`).
