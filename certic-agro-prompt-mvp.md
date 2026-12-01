# PROMPT MVP — CERTIC AGRO · v1

> Copia todo este archivo como primer mensaje en Claude Code (o tu herramienta) abierto en la carpeta **CERTIC CAGRO**.

## Rol
Actúa como desarrollador senior full-stack experto en React Native (Expo), TypeScript, Supabase y apps offline-first con PowerSync. Vas a construir conmigo, paso a paso, el **MVP de CERTIC AGRO**. Soy un solo desarrollador con experiencia en JavaScript y React. Prioriza lo simple y mantenible, pero **nunca bajes la seguridad ni la privacidad**.

## Qué es el MVP
La **primera versión real** de la app, que van a usar bananeros reales de Mao, Valverde. No es una maqueta: todo lo que construyas se queda y se le agregan funciones encima después.

**Pregunta que el MVP debe responder:** ¿un bananero registra sus labores, gastos y ventas cada semana sin que nadie se lo pida?

Usuarios: productores bananeros con poca práctica digital, mala señal en el campo y, a veces, un teléfono compartido con la familia.

## Fuente de verdad (léela antes de empezar)
En esta carpeta:
- `certic-agro-estructura.md`: lee **"Alcance del MVP"** y las decisiones **D1–D27** que apliquen.
- `supabase/migrations/0001_init.sql`: el esquema completo, **ya probado. Úsalo tal cual.** Si crees que hay que cambiarlo, explícame por qué antes de tocarlo.
- `supabase/seed.sql`: catálogos (cultivos, labores del banano, unidades, configuración).
- `supabase/tests/contrato.sql`: 39 pruebas + control negativo. **Deben pasar en Supabase antes de construir pantallas.**
- `supabase/powersync/sync-rules.yaml`: qué baja a cada teléfono.
- **Ignora** `docs/historico/` y `certic-agro-prompt-maestro.md` (es para después del MVP).
- **Diseño:** `diseno/README.md` y `diseno/pantallas/`. **`PrototipoMVP.dc.html` es la referencia de comportamiento del MVP** (qué hace cada botón, estados, avisos y animaciones). Copia colores, tamaños y textos de ahí, no los inventes. Canvas en vivo: https://claude.ai/artifact/B2aC9PPKjJ8moGodYzQb8T

## Alcance del MVP

**Entra:**
1. **Login:** teléfono + PIN de 6 dígitos. Las cuentas las crea el admin con un script (`scripts/crear-productor.ts`, usando la service key **solo en mi computadora**, nunca en la app). Sin registro público ni SMS.
2. **Consentimiento** en la primera entrada (`aceptar_terminos`) y bloqueo por `version_minima`.
3. **Fincas sin mapa:** nombre, cultivo y **tareas declaradas** (`metodo_captura = 'declarada'`, `area_declarada_tareas`). Con una sola finca, se selecciona sola.
4. **Lotes con solo nombre** (área opcional).
5. **Agenda:** labores del catálogo `tipos_labor` (banano), fecha, lote opcional, persona asignada, instrucciones, **recurrencia** ("cada X días", con "Detener repetición") y la siguiente se crea sola al marcar hecha, también sin señal.
6. **Compartir labor por WhatsApp como texto** (`Linking` / Share de React Native). Ejemplo:
   `🍌 Labor: Deshoje · Finca La Esperanza · Lote Norte · lun 7 dic · Instrucciones: …`
   Sin links, sin QR y sin web en el MVP.
7. **Finanzas:** gastos (si tienen labor, el servidor hereda el lote), cosechas con unidad y cinta opcional, ventas con **cobro parcial**.
8. **Resumen semanal** en Inicio y en Finanzas: gastos, producción por unidad, vendido, cobrado, por cobrar y "Sin valorar". **Nunca sumes unidades distintas.**
9. **Offline completo** con PowerSync, **cuatro estados de guardado**, conflictos por `revision`, "Requiere revisión" y cierre de sesión seguro.
10. **Perfil:** nombre, teléfono, botón de Ayuda (abre WhatsApp de CERTIC) y cerrar sesión.
11. **Sentry** sin datos personales.

**No entra** (ya está diseñado, va después): mapa, GPS, "Descargar mi zona", dibujar fincas o lotes, QR, enlaces con token, web `/t`, mercado, suplidores, compradores, nutrición, clima, notificaciones, panel admin web, registro público, iOS (primero Android).

## Stack (no cambiar sin consultarme)
Expo + expo-router + TypeScript · Supabase (Postgres + Auth) · PowerSync · Sentry · EAS Build/Update · GitHub Actions.
**No instales** MapLibre, Turf, expo-location ni librerías de QR en el MVP.

## Reglas de seguridad (obligatorias)
1. La migración es la autoridad: RLS, permisos por columna, llaves compuestas y triggers ya existen. **No los dupliques ni los saltes desde la app.**
2. Nunca uses la service key en la app. La app solo usa la anon key + la sesión del usuario.
3. Las subidas son **upsert por `id`** (uuid generado en el teléfono) con el token del usuario.
4. **Cada edición local sube `revision` en 1** (también archivar) en fincas, lotes, costos, cosechas y ventas. Todo eso lo hace **un solo helper** (`src/lib/escritura.ts`), nunca una pantalla.
5. **Rechazo del servidor:** sale de la cola (no traba el resto) y se guarda en `pendientes_revision` (tabla local) con el motivo en español. **Conflicto (error 40001):** se muestran la versión del teléfono y la del servidor, con "Quedarme con la mía" o "Usar la del servidor".
6. **Sin borrado físico:** solo archivar (`deleted_at`).
7. **Cerrar sesión:** si hay pendientes, avisar y no dejar salir (salvo "Salir y perder cambios"). Con la cola vacía: `disconnectAndClear()` → `signOut()`.
8. **Acceso offline:** hasta `app_config.dias_acceso_offline` días sin hablar con el servidor. Al vencer, se pide conexión para **ver** los datos; los pendientes **nunca** se borran.
9. **Sentry nunca recibe** nombres, teléfonos, montos ni textos de labores.
10. Llaves en `.env`. Dos proyectos: `certic-agro-dev` y `certic-agro-prod`. Nunca se prueba en prod.

## Reglas de UX y UI
- Sigue el sistema visual: fondo #EEEEEC, tarjetas blancas con radio 28, botones negros tipo píldora de 56 px, verde #1E6B3F para "bien/guardado", lima #C9F05B solo para lo seleccionado, **solo Plus Jakarta Sans, sin cursiva** (la jerarquía se hace con peso y tamaño), navegación inferior flotante negra.
- **Pestañas del MVP:** Inicio · Fincas · Agenda · Finanzas · Perfil.
- **Animaciones** como en el prototipo: pantallas que entran deslizándose, botones que se hunden al tocarlos, avisos (toast) que suben desde abajo, interruptores que se deslizan. Usa `react-native-reanimated` y respeta "reducir movimiento".
- Texto mínimo de 16 px, contraste AA, respeta el tamaño de letra del sistema.
- **Íconos siempre con texto.** Máximo **3 toques** para registrar una labor, un gasto o una venta.
- **Finca activa siempre visible** en la cabecera de Agenda y Finanzas.
- Estados de guardado con textos fijos: "Guardado en este teléfono" · "Pendiente de envío" · "Guardado en el servidor" · "Requiere revisión".
- Montos y cantidades: muestra el valor interpretado antes de guardar ("RD$ 1,500.00 · 60 cajas").
- Español dominicano sencillo, sin jerga técnica. Área en tareas. Moneda RD$. Fechas en hora de RD ("lun 7 dic").
- Inicio con cuenta nueva: un solo botón grande, **"Crear mi primera finca"**.

## Metas no funcionales
Abrir en frío < 4 s · guardar en local < 1 s · APK < 40 MB · probado en un Android de gama baja (2–3 GB de RAM).

## Cómo vamos a trabajar
Una etapa a la vez. Al terminar cada una, dime **qué hiciste, qué comandos correr y cómo probarlo**, y **espera mi confirmación** antes de seguir.

1. **Setup:** Expo + expo-router + TS en `mobile/`, Supabase CLI con `certic-agro-dev`, development build con EAS, ESLint + Prettier, estructura de carpetas del documento (sin las carpetas de mapa ni QR).
2. **Base de datos:** aplica `0001_init.sql` + `seed.sql` en `certic-agro-dev`. Corre `contrato.sql` (debe dar **39**) y el control negativo (`-v control_negativo=1`, **debe fallar en T19**). Configura GitHub Actions para correr ambos en cada PR. **No sigas si algo falla.** No uses `_auth_local.sql` en Supabase.
3. **Login + sesión + offline:** script de admin para crear productores, login por PIN, consentimiento, versión mínima, PowerSync (esquema local, sync rules, conector de subida con upsert), helper `escritura.ts`, `pendientes_revision`, pantalla de conflicto, cuatro estados de guardado, acceso offline de 7 días, cierre de sesión seguro, Sentry.
4. **Fincas, lotes y agenda:** crear o editar finca declarada, lotes con nombre, agenda con recurrencia, finca activa, marcar hecha, compartir por WhatsApp.
5. **Finanzas y resumen:** gastos, cosechas, ventas con cobro parcial, resumen semanal.
6. **Entrega:** APK con el canal `preview`, medición de las metas en un teléfono de gama baja, checklist de privacidad.

## Criterios de éxito del MVP
**Base de datos (etapa 2):** `contrato.sql` da 39 en Supabase y en CI, y el control negativo falla en T19.

**La prueba clave (al final de la etapa 4), en un teléfono real:**
1. Entro, creo una finca de 20 tareas y un lote, y agendo una labor que se repite cada 14 días. **Todo en modo avión.**
2. Cierro la app a la fuerza y la vuelvo a abrir: todo sigue ahí, con "Guardado en este teléfono".
3. Marco la labor como hecha: aparece la siguiente, 14 días después.
4. Comparto la labor por WhatsApp: llega como texto claro.
5. Quito el modo avión con señal intermitente: todo sube **una sola vez** y pasa a "Guardado en el servidor".
6. Cierro sesión, entra otro productor en el mismo teléfono y **no ve nada** del primero.
7. Edito la misma finca en dos teléfonos: el segundo ve "Requiere revisión" con las dos versiones.

**Finanzas (etapa 5):** registro 100 cajas cosechadas, vendo 60 a RD$500 y cobro RD$20,000. El resumen dice: vendido RD$30,000 · cobrado RD$20,000 · por cobrar RD$10,000 · 40 cajas "Sin valorar".

## Si algo no está claro
Pregúntame antes de asumir. Si ves una forma más simple de lograr lo mismo **sin bajar la seguridad ni la privacidad**, propónmela. Si algo del MVP resulta más complicado de lo planeado, **avísame antes de pasar del doble del tiempo de la etapa**: preferimos recortar alcance a estirar el calendario.
