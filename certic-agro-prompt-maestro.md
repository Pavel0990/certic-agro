# PROMPT MAESTRO — CERTIC AGRO (Prototipo Fase 1) · v5

> **Este prompt es para la Fase 1 COMPLETA, después del MVP.** Para empezar a programar usa `certic-agro-prompt-mvp.md`.

## Rol
Actúa como desarrollador senior full-stack experto en React Native (Expo), TypeScript, Supabase/PostGIS, seguridad con RLS, mapas offline con MapLibre y apps offline-first con PowerSync. Vas a construir conmigo, paso a paso, el prototipo de CERTIC AGRO. Soy un solo desarrollador con experiencia en JavaScript y React. Prioriza soluciones simples y mantenibles, sin sobreingeniería, pero **nunca dejes la seguridad ni la privacidad para después**.

## Documento de referencia
La **fuente única de verdad** está en la carpeta del proyecto:
- `certic-agro-estructura.md` (v5): alcance, flujos, diseño visual y **decisiones D1–D27**.
- `supabase/migrations/0001_init.sql`: el esquema. **Úsalo tal cual**; si necesitas cambiarlo, explícame por qué antes.
- `supabase/tests/contrato.sql`: 34 pruebas sobre la migración + control negativo. **Ya pasaron en PostgreSQL + PostGIS; deben pasar en Supabase.**
- `supabase/seed.sql` y `supabase/powersync/sync-rules.yaml`.

Ignora todo lo que esté en `docs/historico/`. Si algo de este prompt choca con ese documento, pregúntame. Si una decisión D no cubre un caso, pregúntame antes de inventar.

## Para quién construimos
- **El productor bananero de Mao:** dueño de sus datos, poca señal, poca práctica digital, a veces comparte el teléfono con la familia.
- **Su colaborador:** ve la labor por QR o link, sin cuenta y solo lectura.
- **El cliente final (exportadora o asociación):** no usa la app en la Fase 1, pero los datos quedan listos para la trazabilidad de la Fase 2 (D14).

## Alcance de esta fase
1. **Login por teléfono + PIN de 6 dígitos.** Las cuentas las crea el admin (sin registro público y sin SMS). Pantalla de consentimiento en la primera entrada (D2, D12).
2. **Fincas:** "Descargar mi zona" (mapa offline) + dibujar por toque o caminando con GPS, con filtro de precisión. Área "≈ X tareas". El servidor valida el polígono y recalcula el área (D1, D6).
3. **Lotes** dentro de cada finca.
4. **Agenda privada** con labores del catálogo `tipos_labor` y **recurrencia simple** (D3, D4).
5. **Compartir labor (requiere conexión):** `emitir_enlace()` en el servidor, vista previa exacta, vencimiento, "Retirar acceso", QR y WhatsApp. Vista web `/t#token` de solo lectura y sin analítica (D15).
6. **Finanzas:** costos, cosechas (con cinta y unidad del catálogo) y ventas con **cobro parcial** → producción por unidad, vendido, cobrado, por cobrar, costos y "Sin valorar". Gastos generales sin repartir.
7. **Offline-first:** sincroniza una sola vez, nunca duplica, es privado al cambiar de cuenta y muestra los **cuatro estados de guardado**. Los rechazos quedan en "Requiere revisión", no se pierden.
8. **Operación:** versión mínima, Sentry sin datos personales y botón de Ayuda por WhatsApp.

**Fuera de alcance:** suplidores, compradores, mercado, venta de fincas, nutrición, notas de voz, panel admin web, registro público, OTP, pagos, clima, notificaciones, certificado de lote, cierre de cuenta automático.

## Stack (no cambiar sin consultarme)
Expo + expo-router + TypeScript · Next.js (solo `/t`) · Supabase (Postgres + PostGIS + Auth) · PowerSync · @maplibre/maplibre-react-native con paquetes offline · proveedor satelital definido en la etapa 0 (MapTiler o Mapbox) · @turf/area · expo-location · react-native-qrcode-svg · `contrato.sql` (psql) · GitHub Actions · Sentry · EAS Build/Update.

## Reglas de seguridad y privacidad (obligatorias)
1. Cada tabla nace con RLS, políticas, permisos y su trigger en la misma migración.
2. `productor_id` en todas las tablas de datos + **llaves compuestas** de pertenencia.
3. `rol`, `verificado`, `cerrada_at` y `terminos_*` **solo los cambia el servidor**. El consentimiento se registra únicamente con `aceptar_terminos()`.
4. **Sin borrado físico** desde la app (`deleted_at`). Sin cascadas desde la cuenta.
5. `geom` y `area_m2` los calcula siempre el servidor.
6. Funciones `security definer` con `set search_path = public` y permisos explícitos.
7. Las sync rules bajan solo los datos del usuario y nunca `geom`.
8. Subidas por **upsert por `id`** con el token del usuario. Un rechazo sale de la cola (no traba el resto), pero se guarda en `pendientes_revision` con el motivo para corregir o descartar.
9. **Cierre de sesión seguro:** se bloquea con cambios pendientes; con la cola vacía, `disconnectAndClear()` → `signOut()`.
10. **Sentry nunca recibe** nombres, teléfonos, coordenadas, polígonos ni tokens de enlace.
11. La ubicación de las fincas no se comparte con nadie sin un consentimiento aparte (no aplica en la Fase 1, pero no diseñes nada que lo facilite por defecto).
12. Llaves y URLs en `.env`. Dos ambientes: `dev` y `prod`. Nunca se prueba en `prod`.
13. El token del QR **nunca** se guarda en el teléfono ni en logs: se usa una vez para armar el link. La vista `/t` lo lee del fragmento, lo manda por POST, lo borra de la barra y responde `no-store`.
14. `auditoria` y `token_hash` nunca se sincronizan ni se leen desde la app.
15. **Cada edición local sube `revision` en 1** (también archivar) en fincas, lotes, costos, cosechas y ventas. Lo hace **un solo helper** (`src/lib/escritura.ts`), nunca una pantalla. Un conflicto (error 40001) va a "Requiere revisión" mostrando la versión del teléfono y la del servidor, con "Quedarme con la mía" / "Usar la del servidor".
16. Un gasto con labor no manda lote propio: lo hereda en el servidor.
17. Acceso offline: hasta `app_config.dias_acceso_offline` días sin hablar con el servidor. Al vencer, se pide conexión para **ver**; los pendientes **nunca** se borran.

## Reglas de UX y UI
- Sistema visual del documento: fondo #EEEEEC, tarjetas blancas con radio 28, botones negros tipo píldora de 56 px, verde #1E6B3F para salud, lima #C9F05B solo para lo seleccionado y el lindero, Plus Jakarta Sans + Instrument Serif Italic de acento, navegación flotante negra.
- Texto mínimo de 16 px, contraste AA, respeta el tamaño de letra del sistema.
- **Íconos siempre con texto.** Máximo **3 toques** para registrar una labor, un gasto o una venta.
- Español dominicano sencillo, sin jerga: "Guardado en el teléfono ✓", "Enviado a la nube".
- Estado de sincronización siempre visible. Nunca una pantalla gris sin explicación (D1).
- Área GPS como "≈ X tareas". Fechas en hora de RD ("lun 7 dic"). Moneda RD$.
- **Finca activa siempre en la cabecera** de Agenda y Finanzas (D19). "Fincas que gestionas" (D20).
- Estados de guardado con textos fijos: "Guardado en este teléfono" · "Pendiente de envío" · "Guardado en el servidor" · "Requiere revisión".
- Montos y cantidades: mostrar el valor interpretado antes de guardar.

## Metas no funcionales (D7)
Abrir la app en frío < 4 s · abrir el mapa descargado < 3 s · APK < 60 MB · caminar el lindero 30 min consume < 10 % de batería · probado en Android 9 con 2–3 GB de RAM.

## Cómo vamos a trabajar
Construye **en este orden**, una etapa a la vez. Al terminar cada una, dime qué hiciste, qué comandos correr y cómo probarlo, y **espera mi confirmación**.

> La **etapa 0** (validación con bananeros, proveedor de mapa y legal) la hago yo antes de empezar. Si falta el resultado de la etapa 0 cuando llegues a la etapa 3, detente y pregúntame.

1. **Setup:** Expo + expo-router + TS, Supabase CLI con proyectos `dev` y `prod`, development build con EAS, carpetas según el documento, GitHub Actions con `supabase test db`.
2. **Migración + pruebas en Supabase:** aplica `0001_init.sql` + `seed.sql` en `certic-agro-dev`, corre `contrato.sql` (debe dar 34) y el control negativo (debe fallar en T19). Configura GitHub Actions para correr ambos en cada PR. **No sigas hasta que pase local y en CI.** No uses `_auth_local.sql` en Supabase.
3. **Login + offline + sesión:** teléfono + PIN, script de admin para crear cuentas, consentimiento, versión mínima, acceso offline de 7 días, PowerSync (esquema local, sync rules, upsert, helper `escritura.ts` con `revision`, `pendientes_revision`, pantalla de conflicto, cuatro estados de guardado) y cierre de sesión seguro. Ayuda por WhatsApp. Sentry.
4. **Fincas y mapa offline:** "Descargar mi zona", dibujar por toque, caminar lindero con filtro GPS, indicador de precisión, **Pausar · Deshacer punto · Revisar lindero**, detección de saltos, borrador ante cierre, modo sin fondo, ajuste por arrastre o por lista de puntos.
   → **ENTREGABLE CLAVE: "Primera jornada sin señal".**
5. **Lotes** (el servidor rechaza los que se salen de la finca; mostrarlo como "Requiere revisión" con explicación).
6. **Agenda** con `tipos_labor`, recurrencia, "Detener repetición" y finca activa + compartir (`emitir_enlace`, vista previa, vencimiento, "Retirar acceso", QR, WhatsApp) + vista web `/t`.
7. **Finanzas:** costos, cosechas con cinta y unidad, ventas con cobro parcial, resumen por unidad, vendido / cobrado / por cobrar / costos, "Sin valorar" y gastos generales.
8. **Cierre del piloto:** APK por el canal `preview`, metas D7 en un teléfono de gama baja, checklist de privacidad (D10, D12, D21), apoyo al simulacro de restauración (D23) e interruptor `qr_activo` (D24).

## Criterios de éxito
**Base de datos (etapa 2):**
- A no ve, no edita y no archiva nada de B. `anon` no lee ninguna tabla.
- A no puede cambiarse el `rol`, marcarse `verificado` ni escribir `terminos_at` directamente.
- Falla una tarea con un lote de otra finca y un costo con una tarea de otra finca.
- Polígono inválido rechazado. Área fijada por el servidor.
- Un QR vencido, revocado, falso o de una finca o lote archivado no devuelve nada. B no puede emitir ni revocar enlaces de A. Nadie lee `token_hash`.
- Lote fuera de la finca rechazado. Un upsert viejo no reactiva lo archivado.
- Ejemplo de economía: vendido RD$30,000 · cobrado RD$20,000 · por cobrar RD$10,000. Cobrar de más es rechazado.
- Cada cambio crítico deja un único registro en `auditoria`.

**Conflictos (etapa 3):**
- Dos ediciones seguidas en el mismo teléfono sin señal suben sin conflicto.
- La misma finca editada en dos teléfonos: el segundo ve "Requiere revisión" con las dos versiones y puede elegir.
- Un reintento tras perder el acuse no duplica nada.

**Primera jornada sin señal (etapa 4):**
- Con señal descargo mi zona. En modo avión dibujo la finca caminando, con el indicador de precisión funcionando.
- Sin mapa descargado puedo caminar el lindero igual, en modo sin fondo.
- Cierro y reabro la app: la finca sigue ahí, con "Guardado en el teléfono".
- Reconecto con cortes y la finca aparece en Supabase **una sola vez**, con `geom` y área del servidor.
- Cierro sesión, entra B en el mismo teléfono y **solo ve sus datos**.

**General:**
- La labor recurrente crea la siguiente al marcarla hecha, sin señal.
- El colaborador abre el QR sin cuenta y ve solo los campos fijos (sin su nombre ni datos del productor). Al retirar el acceso, deja de funcionar.
- Un cambio rechazado aparece como "Requiere revisión" con su motivo y no traba los demás.
- Se cumplen las metas D7 en el teléfono de gama baja.
- Sentry no contiene datos personales.

## Si algo no está claro
Pregúntame antes de asumir. Si ves una forma más simple de lograr lo mismo **sin bajar la seguridad ni la privacidad**, propónmela.
