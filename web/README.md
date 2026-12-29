# CERTIC AGRO · Web app

La app del prototipo: Vite + React + TypeScript, instalable en el teléfono. Usa el diseño de
`diseno/` y el esquema de `supabase/`. `mobile/` queda en pausa.

## Modo prototipo (sin servidor)

```
npm install
npm run dev
```

Sin `.env`, la app guarda todo en el navegador (`src/lib/local/`) y ofrece tres cuentas
de ejemplo: productor, comprador y equipo Certic. Límites de este modo:

- Los datos no salen de ese navegador: dos teléfonos no comparten el mercado.
- No hay contraseñas ni seguridad real; no uses datos delicados.
- Los datos de ejemplo son inventados. *Perfil → Borrar todo* los deja como al inicio.
- Al compartir una labor va solo el texto, porque el enlace público necesita servidor.

Al poner las claves de Supabase, la app usa el servidor y estos datos no se migran.

**Instalar como app:** `npm run build && npm run preview`. Funciona en `localhost` o en un
sitio con `https`; por la red local (`http://192.168…`) abre, pero no se instala.

## Con Supabase

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. En el **SQL Editor** ejecuta, en orden:
   - `../supabase/migrations/0001_init.sql` (tablas, RLS, triggers, PostGIS)
   - `../supabase/migrations/0002_marketplace.sql` (publicaciones, pedidos, logística)
   - `../supabase/migrations/0003_admin.sql` (panel de envíos)
   - `../supabase/migrations/0004_mercado_seguro.sql` (permisos finos del mercado)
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
   Sin ellas se publica el modo prototipo, que sirve para demostraciones.
4. **Production Branch**: en *Settings → Git*, elige la rama que quieras publicar.
5. Deploy. Cada push a la rama de producción vuelve a desplegar automáticamente.

`vercel.json` ya incluye el *rewrite* SPA para que rutas como `/t` (vista pública
de una labor) sirvan `index.html` en vez de dar 404.

> Tras el primer deploy, opcionalmente agrega el dominio de Vercel en
> *Supabase → Authentication → URL Configuration* (solo si luego usas flujos de
> correo/redirect; el login por email+contraseña no lo necesita).

## Estructura

```
src/
  App.tsx         Decide entre la vista pública, la entrada y la app con sesión
  pantallas/      Una por ruta (#/agenda, #/finanzas, #/mercado…); App.tsx las reparte
  ui/             Piezas compartidas: Pantalla, Boton, Campos, Navegacion, TarjetaLabor…
  lib/
    supabase.ts   Cliente único: el servidor o, sin claves, el prototipo local
    local/        Prototipo local: datos de ejemplo y las mismas reglas del SQL
    datos.ts      Contexto con las fincas y sus registros
    reglas.ts     Cálculos y textos puros (resumen semanal, montos, fechas)
    escritura.ts  Guardar desde los formularios, con sus validaciones
    <tabla>.ts    Lectura y escritura de cada tabla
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

- **Web:** `npm test`. Usa el prototipo local, no necesita servidor.
- **Base de datos:** `../supabase/tests/contrato.sql` (39 casos) y `mercado.sql` (17 casos).
  Corren en GitHub Actions (`contrato.yml`) o con `psql` sobre Postgres + PostGIS.

## Pendiente

- Entrada con **teléfono + PIN**; hoy es correo y contraseña.
- Trabajar sin señal **conectado al servidor** (hoy solo el prototipo local funciona sin señal).
- `VITE_WHATSAPP_CERTIC`: sin ese número no aparece el botón de Ayuda.

El estado de cada requisito está en `../docs/auditoria-2026-12-28.md`.
