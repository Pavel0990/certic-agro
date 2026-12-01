# CERTIC AGRO — Estructura del proyecto (Fase 1: Productor) · v5.1 MVP

> **FUENTE ÚNICA DE VERDAD.** Este documento + `supabase/migrations/0001_init.sql` + `supabase/tests/contrato.sql` + `supabase/powersync/sync-rules.yaml`. Cualquier otro documento de arquitectura en esta carpeta es histórico (`docs/historico/`). Si algo choca, manda esta versión.

> v2: incorpora la revisión de QA (Codex): RLS, permisos por columna, llaves compuestas, QR con vencimiento y pruebas desde la primera migración.
> v3: cierra las decisiones abiertas: mapa offline, login sin SMS, labores del banano, recurrencia, GPS, privacidad, ambientes, métricas del piloto y calendario. Ver "Decisiones y requerimientos no funcionales".
> v4: incorpora la segunda revisión de QA (Codex, 1-dic-2026): QR emitido en el servidor con hash del token, cobro parcial, catálogo de unidades, lote dentro de la finca, historial de cambios, archivado firme, cuatro estados de guardado, finca activa, inventario de datos, eliminación de cuenta, simulacro de restauración y operación mínima (D19–D25). Los desacuerdos y lo pospuesto están en D5 y D25, y en `respuesta-revision-codex.md`.
> v5.1: define el **MVP** (sin mapa ni QR; finca con tareas declaradas). Migración ajustada y probada: **39/39**.
> v5: consolida la tercera revisión de QA (Codex). Agrega: **conflictos por `revision`** (concurrencia optimista con reintento idéntico sin efecto), **gasto que hereda el lote de su labor**, **acceso offline de 7 días configurable** y **34 pruebas sobre la migración real con control negativo**. El SQL sale del documento y vive solo en `supabase/migrations/0001_init.sql`.

## ⭐ Alcance del MVP (lo que se construye AHORA)

El MVP es **la primera versión real** de la app, con bananeros reales. No es una maqueta: todo su código y su base de datos se quedan. Lo que se recorta **se construye después encima**, sin rehacer nada. Prompt: `certic-agro-prompt-mvp.md`.

**Pregunta que el MVP responde:** ¿un bananero de Mao registra sus labores, gastos y ventas cada semana sin que nadie se lo pida?

### Paso 1 · Validación sin código (2 semanas, antes de programar)
- Enseñar el canvas a 5 bananeros, y validar con ellos las labores y su frecuencia.
- **Prueba concierge:** 5–8 bananeros mandan por WhatsApp sus labores, gastos y ventas. CERTIC lo anota en una hoja y cada domingo les manda su resumen.
- **Sigue si:** a las 2 semanas la mayoría sigue mandando sin recordatorio y al menos 3 dicen que les sirve. **Si no, se para y se replantea antes de gastar en código.**

### Paso 2 · MVP con código (4–5 semanas)
| Entra | Queda para después del MVP (ya diseñado) |
|---|---|
| Login con teléfono + PIN (cuentas creadas por el admin), consentimiento | Registro público, OTP |
| **Finca con nombre, cultivo y tareas declaradas** (`metodo_captura = 'declarada'`) | Mapa, "Descargar mi zona", caminar lindero con GPS |
| **Lotes con solo nombre** (área opcional) | Dibujar lotes |
| Agenda con tipos de labor del banano + recurrencia + finca activa | — |
| **Compartir labor por WhatsApp como texto** (sin link) | QR, enlaces con token y la web `/t` |
| Gastos (heredan el lote de su labor), cosechas por unidad, ventas con cobro parcial | Gráficos y reportes avanzados |
| **Resumen semanal**: gastos, cajas cosechadas, vendido, cobrado y por cobrar | — |
| Offline completo, cuatro estados de guardado, conflictos por `revision`, cierre de sesión seguro | — |
| Ayuda por WhatsApp, Sentry sin datos personales, versión mínima | — |

**La base de datos no cambia de diseño:** el polígono es opcional desde la v5.1. Cuando entre el mapa, la misma finca pasa a dibujada sin migrar datos (prueba T39). Las tablas del QR existen pero no se usan hasta entonces.

### Paso 3 · Piloto (6 semanas)
15 bananeros de Mao, con la métrica D17. Si se cumple, el orden de lo que se agrega (mapa, QR, reportes) lo deciden los usuarios del piloto.

### Calendario del MVP (un solo desarrollador)
| Etapa | Tiempo |
|---|---|
| 0 · Validación sin código + concierge | 2 semanas (en paralelo se puede hacer la etapa 1) |
| 1 · Setup + migración + `contrato.sql` en Supabase + CI | 1 semana |
| 2 · Login + offline + sesión + estados de guardado + conflictos | 1.5 semanas |
| 3 · Fincas y lotes declarados + agenda + compartir por WhatsApp | 1 semana |
| 4 · Gastos, cosechas, ventas + resumen semanal | 1 semana |
| 5 · APK, pruebas en teléfono de gama baja, entrega al piloto | 0.5 semanas |
| **Total con código** | **≈ 5 semanas** |

---

## Alcance de la Fase 1 (completa, después del MVP)
Solo el productor, en **piloto por invitación** (sin registro público).

1. Cuentas creadas por invitación. El perfil se crea solo al registrarse.
2. Fincas: dibujar el lindero (tocando puntos o caminando con GPS). Área en **tareas** (1 tarea = 628.86 m²) y en m².
3. Lotes: áreas dentro de cada finca.
4. Agenda privada de labores. El enlace o QR se emite **en el servidor** solo cuando el productor pulsa Compartir (requiere conexión), vence y se puede retirar.
5. Costos, cosechas y ventas (con cobro parcial) → producción por unidad, vendido, cobrado, por cobrar y costos.
6. Todo funciona **offline**, sincroniza una sola vez y es privado aunque se comparta el teléfono.

**Fuera de la Fase 1:** suplidores, compradores, venta de fincas, nutrición, panel admin web, registro público, cierre de cuenta automático.

---

## Stack
| Parte | Tecnología |
|---|---|
| App móvil | React Native + Expo (expo-router), TypeScript |
| Web | Next.js (App Router), solo la vista pública del QR |
| Backend | Supabase (Postgres + PostGIS + Auth) |
| Offline | PowerSync (SQLite local ↔ Supabase) |
| Mapas | MapLibre + paquetes offline + proveedor satelital con licencia comercial y offline claras (MapTiler o Mapbox, confirmar antes de la etapa 3) |
| Errores | Sentry (sin datos personales ni coordenadas) |
| CI | GitHub Actions (`contrato.sql` en cada PR) |
| Área | @turf/area (cliente) + PostGIS (servidor recalcula) |
| GPS | expo-location |
| QR | react-native-qrcode-svg |
| Pruebas BD | `supabase/tests/contrato.sql` (psql, ROLLBACK, control negativo) |
| Builds | EAS Build + EAS Update |

---

## Estructura de carpetas

```
certic-agro/
├── mobile/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── (auth)/login.tsx, consentimiento.tsx, actualizar.tsx
│   │   └── (tabs)/
│   │       ├── _layout.tsx            # Inicio, Fincas, Agenda, Finanzas, Perfil
│   │       ├── index.tsx
│   │       ├── fincas/index.tsx, nueva.tsx, [id].tsx, [id]/lote-nuevo.tsx
│   │       ├── agenda/index.tsx, nueva.tsx, [id].tsx
│   │       ├── finanzas/index.tsx, costo-nuevo.tsx, cosecha-nueva.tsx, venta-nueva.tsx
│   │       └── perfil.tsx             # Incluye "Cerrar sesión" seguro
│   ├── src/
│   │   ├── components/map/FincaMap.tsx, DrawPolygon.tsx, WalkPerimeter.tsx
│   │   ├── components/tareas/TareaCard.tsx, QrCompartir.tsx
│   │   ├── components/ui/
│   │   ├── lib/supabase.ts, powersync.ts, area.ts, enlaces.ts, sesion.ts, estados.ts, escritura.ts
│   │   ├── db/schema.ts               # Esquema local (sin columna geom)
│   │   ├── hooks/useFincas.ts, useTareas.ts, useFinanzas.ts, useUbicacion.ts, useSync.ts
│   │   ├── types/
│   │   └── theme/                     # Tokens del sistema visual
│   ├── app.config.ts
│   └── eas.json
├── web/app/t/page.tsx                 # Vista pública del QR (token en el fragmento #)
├── docs/
│   ├── respuesta-revision-codex.md    # Qué se adoptó, pospuso y rechazó de QA
│   └── historico/                     # Documentos anteriores de QA (no normativos)
└── supabase/
    ├── migrations/0001_init.sql
    ├── seed.sql                       # Cultivos, tipos de labor, unidades, app_config
    ├── tests/
    │   ├── contrato.sql               # 39 casos sobre la migración real + control negativo
    │   └── _auth_local.sql            # solo para correr fuera de Supabase
    └── powersync/sync-rules.yaml
```

---

## Base de datos

### Principios
- **Cada tabla nace con RLS, políticas, permisos y trigger de `updated_at`.** Nada queda "pendiente".
- **`productor_id` en todas las tablas de datos** + **llaves compuestas**: Postgres impide que un lote, tarea, costo o venta apunte a una finca de otro productor o a un lote de otra finca. Aplica igual desde la app, la API o la sincronización.
- IDs `uuid` generados en el celular: un reintento de sincronización no duplica nada (es el mismo ID).
- **Sin borrado físico** para el productor: solo `deleted_at` (archivado).
- **Sin cascadas desde la cuenta**: borrar un usuario de Auth queda bloqueado mientras tenga perfil. El cierre de cuenta es manual en el piloto (`perfiles.cerrada_at`).
- El polígono viaja como **GeoJSON (`jsonb`)**. El servidor lo convierte a PostGIS, **lo valida** y **recalcula el área**: no se confía en el área del celular.
- `rol` y `verificado` **solo los cambia el servidor**.

### Migración `supabase/migrations/0001_init.sql`
El SQL **vive solo en ese archivo** (para que nunca haya dos versiones). Contiene, en este orden:

| Bloque | Qué hace |
|---|---|
| Tipos y funciones comunes | `set_updated_at`, `set_geom_y_area` (valida el GeoJSON y recalcula `geom` y `area_m2` en el servidor) |
| `perfiles` | Creado por trigger al registrarse. Permisos por columna: el productor solo edita nombre, teléfono, provincia y municipio. `aceptar_terminos()`. Sin cascada desde `auth.users` |
| `app_config` | `version_minima`, `terminos_version_vigente`, `qr_activo`, `dias_acceso_offline` |
| Catálogos | `cultivos`, `tipos_labor` (tabla, no enum), `unidades` (conteo / peso) |
| Datos del productor | `fincas`, `lotes` (dentro de su finca, 5 m de tolerancia), `tareas` (recurrencia), `costos` (heredan el lote de su labor), `cosechas` (unidad + cinta), `ventas` (cobro parcial). Todas con `productor_id` + llaves compuestas de pertenencia |
| Conflictos | `revision` en fincas, lotes, costos, cosechas y ventas + `chequear_revision()` (ver D5) |
| Archivado firme | `impedir_reactivacion()` y `rechazar_si_finca_archivada()` |
| RLS | Ver, crear y editar solo lo propio. Sin delete. `anon` sin acceso |
| `auditoria` | Trigger en la misma transacción para fincas, lotes, costos, cosechas y ventas. La app no la lee |
| QR | `enlaces_tarea` (solo el hash del token) + `emitir_enlace()`, `revocar_enlace()`, `tarea_por_token()` con proyección fija |

**Verificado el 1-dic-2026 (v5):** migración + seed aplicadas en PostgreSQL 16 + PostGIS 3 con `supabase/tests/_auth_local.sql` (que imita el `auth` de Supabase). `contrato.sql`: **39/39 en dos corridas** (v5.1, incluye fincas y lotes sin dibujo), y el **control negativo** (`-v control_negativo=1`) falla en T19 como debe. **Pendiente:** repetirlo en un proyecto Supabase real (etapa 1).

**Vista web `/t`:** lee el token del fragmento (`#`), lo manda por POST a `tarea_por_token` (el RPC de Supabase ya es POST), borra el fragmento de la barra con `history.replaceState`, responde con `Cache-Control: no-store` y **no lleva analítica de terceros**. Si el enlace no es válido muestra un mensaje neutro: "Este enlace ya no está disponible. Pídele uno nuevo al productor."

> **Verificado el 1-dic-2026:** esta migración se ejecutó completa en PostgreSQL 16 + PostGIS 3, con un esquema `auth` simulado (no en Supabase real). Pasaron: perfil creado por trigger, aislamiento A/B, permisos por columna (A no puede cambiarse el rol), sin borrado, llave compuesta (B no puede colgar una tarea de la finca de A), polígono inválido rechazado, lote fuera de la finca rechazado, área del servidor, QR (emitir, ver solo los campos fijos, token falso, revocar, B no puede emitir el de A, `token_hash` ilegible), economía (100 cajas / 60 vendidas / RD$20,000 cobrados → por cobrar RD$10,000; cobrar de más rechazado), archivado firme y auditoría. **Falta** repetirlo en Supabase con pgTAP en la etapa 1.

> Nota: el `insert` en `fincas` necesita `area_m2` (se rellena por trigger). El cliente puede mandar su área calculada para mostrarla offline. Al sincronizar, el servidor la reemplaza.

### Seed
- **Cultivos:** banano, plátano, arroz, cacao, otro.
- **Tipos de labor (banano)**, con frecuencias sugeridas **en blanco hasta validarlas con bananeros**: deshije, deshoje, desflore, embolse, apuntalamiento, fertilización, fumigación, control de malezas, riego, drenaje, cosecha, otro.
- **Tipos de labor generales** (`cultivo_id` null): siembra, fertilización, fumigación, riego, control de malezas, cosecha, otro.
- **Unidades:** caja (conteo), racimo (conteo), quintal (peso), libra (peso), kg (peso).
- **app_config:** `version_minima = 1.0.0`, `terminos_version_vigente = 2026-12`, `qr_activo = true`.

### Pruebas (`supabase/tests/contrato.sql`)
Corren sobre **la migración real**, dentro de una transacción con ROLLBACK, con dos productores ficticios (A y B), el rol del visitante del QR (`anon`) y el servidor.

```
psql -X -v ON_ERROR_STOP=1 -d <base> -f supabase/tests/contrato.sql                       # debe dar 39
psql -X -v ON_ERROR_STOP=1 -v control_negativo=1 -d <base> -f supabase/tests/contrato.sql  # DEBE fallar en T19
```

| Casos | Qué prueban |
|---|---|
| T01–T10 | Perfil automático, área del servidor, lotes dentro de la finca (borde compartido OK), polígono inválido, rol y `terminos_at` intocables, sin borrado |
| T11–T12 | El gasto hereda el lote de su labor, y uno con otro lote se rechaza |
| T13–T16 | Ediciones seguidas OK, reintento idéntico sin efecto, revisión vieja = conflicto, edición sin subir la revisión = conflicto |
| T17–T20 | Enlace visible sin hash, `token_hash` ilegible, ejemplo de 100 cajas (30,000 / 20,000 / 10,000), cobrar de más rechazado |
| T21–T24 | B no ve ni toca nada de A, ni puede colgar labores ni emitir enlaces de A |
| T25–T28 | `anon` sin tablas, QR con campos fijos, token falso, enlace retirado |
| T29–T31 | Archivado firme, nada nuevo en finca archivada, la app no lee la auditoría |
| T32–T34 | Auditoría exacta (el reintento no duplica), actor y hora del servidor, interruptor `qr_activo` |
| T35–T39 | MVP: finca con tareas declaradas, finca sin área rechazada, lote con solo nombre, no se dibuja un lote sin lindero de finca, y la finca declarada pasa a dibujada sin migrar |

En la etapa 1 se ejecuta igual en Supabase y en GitHub Actions. Si alguien prefiere pgTAP, se convierte caso por caso **sin cambiar las expectativas**.
---

## PowerSync

`supabase/powersync/sync-rules.yaml`: cada usuario baja solo lo suyo. **Nunca** se sincronizan `geom`, `token_hash`, `auditoria` ni perfiles ajenos. Incluye la columna `revision`.

Reglas de la app:
- Las subidas van a Supabase con el token del usuario, así que **la RLS reautoriza cada escritura**.
- Las subidas son **upsert por `id`**, para que un reintento nunca duplique.
- **Cada edición local sube `revision` en 1** (también archivar). Esto lo hace un solo helper (`src/lib/escritura.ts`), nunca la pantalla. Si dos teléfonos editan el mismo registro, el segundo recibe un conflicto y queda en "Requiere revisión" mostrando **su versión y la del servidor** para que el productor elija.
- Si el servidor rechaza un cambio (RLS, pertenencia, polígono inválido, lote fuera de la finca), **sale de la cola para no trabar el resto**, pero **no se pierde**: se guarda en una tabla local `pendientes_revision` (solo en el teléfono) con el motivo en español simple. El registro aparece como **"Requiere revisión"**, y el productor puede corregirlo y reenviarlo, o descartarlo.
- Las operaciones independientes siguen subiendo aunque una falle.

### Estados de guardado (lo que ve el productor)
| Estado | Cuándo | Cómo se ve |
|---|---|---|
| **Guardado en este teléfono** | Escritura local confirmada | ✓ gris |
| **Pendiente de envío** | En la cola de subida | Reloj ámbar |
| **Guardado en el servidor** | El servidor lo confirmó | ✓ verde |
| **Requiere revisión** | El servidor lo rechazó | ⚠ con el motivo y "Corregir" |

Cada registro muestra **su propio** estado. La barra superior muestra la red ("Sin señal" / "Conectado") y el total de pendientes.

### Teléfono compartido / cerrar sesión (`src/lib/sesion.ts`)
1. Al pulsar "Cerrar sesión", revisar la cola de subida.
2. Si hay cambios pendientes: "Tienes X cambios sin sincronizar. Conéctate para guardarlos antes de salir." No deja salir mientras haya cambios pendientes, salvo con una confirmación explícita de "Salir y perder cambios".
3. Con la cola vacía: `powersync.disconnectAndClear()` (borra la copia local) → `supabase.auth.signOut()`.
4. La siguiente cuenta empieza con la base local limpia y baja solo sus datos.

---

## Flujos clave

**Dibujar finca:** mapa (descargado o modo sin fondo) → tocar puntos o "caminar lindero" con **Pausar · Deshacer punto · Revisar lindero** → la revisión muestra "≈ X tareas", el método y la precisión → se guarda local → al sincronizar, el servidor valida el polígono y fija el área oficial. Si la app se cierra a mitad del trazado, **el borrador se conserva** y se ofrece retomarlo.

**Compartir labor (requiere conexión):**
1. La labor es privada por defecto. Solo se comparte una labor **ya guardada en el servidor**. Si está pendiente: "Podrás compartirla cuando se envíe".
2. "Compartir" muestra **la vista previa exacta** de lo que verá el colaborador y deja elegir el vencimiento (1, 7 o 30 días).
3. `emitir_enlace()` devuelve el token una sola vez y la app arma `https://<dominio>/t#<token>`, que se comparte por WhatsApp o QR.
4. La labor muestra "Enlace activo hasta lun 7 dic" y el botón **"Retirar acceso"** (`revocar_enlace()`). Archivar la labor, la finca o el lote también lo apaga. Compartir de nuevo invalida el enlace anterior.

**Rentabilidad (por finca y lote, por rango de fechas):**
- **Producción:** cosechas agrupadas por unidad (nunca se suman cajas con quintales).
- **Vendido** (total de ventas), **Cobrado** (`monto_cobrado`) y **Por cobrar** (vendido − cobrado).
- **Costos** y **Resultado** = cobrado − costos, más una línea aparte "si cobras todo: vendido − costos".
- Una cosecha sin venta aparece como **"Sin valorar"**: nunca como ingreso.
- Los gastos de finca completa (sin lote) se muestran como **"Gastos generales"** y **no se reparten** entre lotes en la Fase 1.

**Cierre de cuenta (piloto):** manual. El admin marca `cerrada_at`, revoca sesiones y enlaces y decide qué hacer con los datos. Se automatiza antes del registro público.

---

## Diseño visual
Canvas: **CERTIC AGRO — UI App** (https://claude.ai/artifact/B2aC9PPKjJ8moGodYzQb8T)

| Token | Valor |
|---|---|
| Fondo | #EEEEEC |
| Superficie | #FFFFFF / #F6F6F4 |
| Tinta (botones, finca activa) | #111111 |
| Texto secundario | #5A5A57 |
| Borde | #E2E2DE |
| Verde (salud, verificado) | #1E6B3F / fondo #E3EFE6 |
| Lima (seleccionado, lindero) | #C9F05B |
| Atención | #9A4A0C / fondo #FCEBDD |
| Fuente principal | Plus Jakarta Sans (400–800) |
| Fuente de acento | Instrument Serif Italic (1–2 palabras) |
| Radios | tarjetas 28, internas 18–20, botones píldora |
| Mínimos | texto 16 px, botón 56 px, contraste AA |

---

## Decisiones y requerimientos no funcionales

Cada decisión piensa en tres personas: **el productor** (dueño de los datos, poca señal, poca práctica digital), **su colaborador** (ve la labor sin cuenta) y **el cliente final** (exportadora o asociación que compra y que en la Fase 2 va a pedir trazabilidad).

### D1 · Mapa sin señal
- **Decisión:** dos caminos, y los dos funcionan sin señal.
  1. **"Descargar mi zona"**: con señal (en el pueblo o con Wi-Fi), el productor descarga un paquete offline del área de su finca (radio ~2 km, zoom 13–18) con MapLibre. La app lo sugiere en la primera entrada y muestra cuánto pesa antes de bajarlo.
  2. **"Caminar lindero" sin fondo**: si no hay mapa descargado, se dibuja con GPS sobre una cuadrícula con brújula y escala. La imagen satelital aparece cuando haya señal.
- **Proveedor satelital:** uno que permita uso comercial con MapLibre y guardado offline por escrito (MapTiler o Mapbox). Esri queda descartado hasta confirmar su licencia. **Se confirma antes de la etapa 3**, sin excepción.
- **Para el productor:** nunca ve una pantalla gris sin explicación. Siempre ve "Mapa no descargado · puedes caminar tu lindero igual".

### D2 · Entrada a la app (login)
- **Piloto:** **teléfono + PIN de 6 dígitos**. Tú (admin) creas la cuenta con la API de administración de Supabase, con el teléfono ya confirmado, y le entregas el PIN en persona. **Cero costo de SMS.**
- La sesión queda abierta en el celular (refresh token), así que el productor casi nunca vuelve a escribir el PIN.
- **¿Olvidó el PIN?** El botón "Ayuda" abre WhatsApp de CERTIC y el admin lo resetea. Supabase limita los intentos fallidos.
- **Registro público (después del piloto):** se cambia a OTP por SMS o WhatsApp, con su costo presupuestado.

### D3 · Labores del banano
- `tipos_labor` es una **tabla** (no enum): las labores se agregan sin tocar código.
- La lista inicial y las frecuencias **se validan con 2–3 bananeros en la etapa 0**. No se inventan frecuencias agronómicas.
- Cosechas con **color de cinta** opcional (la práctica semanal del banano).

### D4 · Labores recurrentes
- Campo `recurrencia_dias` (ej. cada 14 días) + `serie_id`.
- Al marcar una labor como **hecha**, la app crea la siguiente de la serie, también offline, con fecha = fecha real de hecha + `recurrencia_dias`.
- "Detener repetición" en la labor. Nada de reglas de calendario complejas.

### D5 · Conflictos de edición (actualizado en v5)
- **Concurrencia optimista con `revision`** en fincas, lotes, costos, cosechas y ventas. El servidor acepta solo `revision = actual + 1`.
- **Reintento idéntico** (se perdió el acuse): no se aplica dos veces ni deja doble auditoría (T14, T32).
- **Conflicto real:** el cambio queda en "Requiere revisión" con **las dos versiones** (la del teléfono y la del servidor). El productor elige: "Quedarme con la mía" (se reenvía sobre la revisión nueva) o "Usar la del servidor". *Esto adopta la propuesta de QA, pero sin construir una capa propia de operaciones.*
- En labores (`tareas`) gana el último cambio: un conflicto ahí no cuesta dinero ni área.
- **Archivado firme:** una edición vieja no reactiva nada (T29), y nada nuevo cuelga de una finca archivada (T30).
- Cambios del admin desde el dashboard también deben subir `revision`.

### D6 · Precisión GPS
- Al caminar el lindero: se toma un punto cada **3 m** recorridos, se **descartan** los puntos con precisión peor que **10 m** y se pide un mínimo de 3 puntos.
- Indicador en vivo: **Buena (≤5 m) · Regular (5–10 m) · Mala (>10 m)**, con el consejo "espera unos segundos al aire libre".
- Durante el recorrido: **Pausar**, **Deshacer último punto** y detección de saltos (un punto a más de 30 m del anterior en menos de 5 s se descarta y se avisa).
- Al terminar: **Revisar lindero** antes de guardar, con ajuste arrastrando puntos **o editando la lista de puntos** (alternativa accesible al arrastre). Se guardan `metodo_captura` y `precision_m`.
- Si la app se cierra a mitad del recorrido, el borrador se conserva.
- El área se muestra como **"≈ 42 tareas"** cuando el método fue GPS, sin falsa exactitud.

### D7 · Dispositivo mínimo y rendimiento
| Requisito | Meta |
|---|---|
| Android mínimo | El que exija la versión de Expo SDK que usemos (probar en Android 9) |
| Teléfono de prueba | Gama baja con 2–3 GB de RAM |
| Abrir la app (en frío) | < 4 s |
| Abrir el mapa | < 3 s con mapa descargado |
| Tamaño del APK | < 60 MB (sin contar mapas descargados) |
| Batería | Caminar el lindero 30 min consume < 10 % |
| Texto | Respeta el tamaño de letra del sistema sin romper pantallas |

### D8 · Ambientes y despliegue
- Dos proyectos de Supabase: **`certic-agro-dev`** y **`certic-agro-prod`**. Nunca se prueba en producción.
- Los cambios de BD van **solo por migraciones con la CLI**, nunca desde el dashboard en producción.
- **GitHub Actions** corre `supabase test db` en cada PR. Si falla, no se mezcla.
- Canales de EAS: `development`, `preview` (piloto) y `production`.
- MFA activado en Supabase, GitHub, Expo y la consola de Google Play.

### D9 · Hosting y costos
- **Piloto en un plan pago** de Supabase, para que el proyecto no se pause y tenga backups diarios. Lo mismo con PowerSync si su plan gratis no cubre el piloto. **Verificar los precios actuales y anotarlos en el presupuesto.**
- Cuentas a nombre de **CERTIC**, no personales.

### D10 · Errores y monitoreo
- **Sentry** en la app y en la web. **Prohibido enviar** nombres, teléfonos, coordenadas o polígonos en los eventos.
- Se revisan semanalmente durante el piloto: caídas, errores de sincronización y rechazos del servidor.

### D11 · Actualizaciones de la app
- En la Fase 1, **solo cambios aditivos** en la BD (agregar columnas o tablas). Renombrar o borrar se hace en dos pasos.
- Antes de cambiar el esquema local, la app intenta subir la cola pendiente.
- `app_config.version_minima`: si la app está por debajo, muestra "Actualiza para seguir" **sin borrar** los cambios pendientes.
- Las correcciones de pantalla van por EAS Update (sin tienda), respetando `runtimeVersion`.

### D12 · Privacidad y ley (Ley 172-13 de RD)
- **Antes del piloto:** términos y política de privacidad en español sencillo, **revisados por un abogado**.
- **Primera entrada:** una pantalla de consentimiento que explica qué se guarda (nombre, teléfono, ubicación de fincas, labores y finanzas), para qué y quién lo ve. Se registra con `aceptar_terminos(version)`.
- **La ubicación de la finca es privada por defecto.** Nunca se comparte con suplidores, compradores, cooperativas ni bancos **sin un consentimiento aparte y explícito**. Esto protege la Fase 2 y la Fase 3.
- **Datos mínimos:** no se pide cédula ni datos bancarios en la Fase 1.
- **Derechos del productor:** pedir copia o eliminación de sus datos por WhatsApp. En el piloto el admin lo resuelve en un máximo de 15 días.

### D13 · Fechas y hora
- Los momentos se guardan en UTC (`timestamptz`). Las fechas de labor, cosecha y venta son `date` locales de **America/Santo_Domingo**.
- La app muestra todo en hora de RD, con formato "lun 7 dic".

### D14 · Para el cliente final (preparado para la Fase 2)
- La cadena **finca → lote → labores → cosecha (con cinta) → venta (comprador)** ya queda registrada desde el día 1. Esa es la base de la trazabilidad que pide la exportadora.
- En la Fase 2: un "certificado de lote" (PDF o QR) que el productor decide compartir con su comprador. **Nunca automático.**
- Por eso las labores **hechas** guardan su `completada_at`, y los cambios críticos quedan en `auditoria` desde el día 1.
- Las cosechas y ventas usan **unidades del catálogo**: el reporte a un comprador nunca mezcla cajas con quintales. La conversión de peso por presentación de caja entra cuando una exportadora la pida.

### D15 · Para el colaborador
- El QR es **solo lectura** en la Fase 1: ve labor, fecha, finca, lote e instrucciones. **No ve** su propio nombre asignado, ni el teléfono o los datos del productor. Marcar la labor como hecha lo hace el productor.
- Un enlace inválido muestra un mensaje neutro y cómo pedir uno nuevo. La vista no tiene analítica ni caché.
- Las notas de voz pasan a la **Fase 2** (necesitan Storage + cola de archivos offline). El canvas las muestra como visión.

### D16 · Experiencia del productor
- Íconos **siempre con texto**, nunca solos.
- Máximo **3 toques** para registrar una labor, un gasto o una venta.
- Los cuatro estados de guardado de la sección PowerSync, **siempre los mismos textos e íconos**.
- Botón **Ayuda** fijo en Perfil, que abre WhatsApp de CERTIC.
- Sin jerga técnica: nunca "sincronizar", "subir" ni "error 500".
- Al escribir montos y cantidades, la app muestra **el valor interpretado antes de guardar** ("RD$ 1,500.00 · 60 cajas") para evitar errores con puntos y comas.

### D17 · Métrica de éxito del piloto
- **Invitados:** 15 productores bananeros de Mao.
- **A las 6 semanas el piloto es exitoso si:**
  - ≥ 10 tienen al menos una finca dibujada.
  - ≥ 60 % registra algo cada semana (labor, gasto o venta).
  - ≥ 50 % compartió al menos una labor por QR o WhatsApp.
  - ≥ 5 registraron al menos una venta.
  - < 1 % de cambios rechazados o perdidos al sincronizar.
  - En una entrevista corta, la mayoría dice que **la seguiría usando sin que se lo pidan**.
- Si no se cumple, se revisa qué falló **antes** de construir la Fase 2.

### D18 · Calendario (un solo desarrollador)
| Etapa | Tiempo |
|---|---|
| 0 · Validación con bananeros + proveedor de mapa + legal en marcha | 1 semana |
| 1 · Setup + migración + `contrato.sql` en Supabase + CI | 1 semana |
| 2 · Login por PIN + offline + sesión segura + consentimiento | 1.5 semanas |
| 3 · Fincas + mapa offline + GPS **(entregable clave)** | 2 semanas |
| 4 · Lotes + agenda + recurrencia + QR + web | 2 semanas |
| 5 · Finanzas (costos, cosechas, ventas) | 1 semana |
| 6 · APK, Sentry, pruebas en teléfono de gama baja, entrega del piloto | 1 semana |
| **Total** | **≈ 9.5 semanas** |

**Regla:** si una etapa pasa del doble de su tiempo, se **recorta alcance**, no se estira el calendario.

### D19 · Finca activa (evitar registrar en la finca equivocada)
- La **finca activa** (y el lote, si aplica) se ve **siempre en la cabecera** de Agenda y Finanzas.
- Con una sola finca se selecciona sola. Con varias, se cambia desde la cabecera **sin perder el borrador** del formulario abierto.
- Inicio con cuenta nueva: un solo botón grande, **"Crear mi primera finca"**.

### D20 · "Productor" = responsable del registro
- `productor_id` significa **quien gestiona la producción** de esa finca en la app (dueño, arrendatario o encargado). **No es prueba de propiedad.**
- En la app se dice **"Fincas que gestionas"**. Los términos lo aclaran: el lindero dibujado **no es una mensura ni un título**.
- Si en el piloto aparecen fincas con varios gestores o cooperativas, se diseña una membresía por finca **antes** de soportarlo.

### D21 · Inventario de datos (para la Ley 172-13 y el abogado)
| Dato | Para qué | Quién lo ve | Dónde vive | Cuánto tiempo |
|---|---|---|---|---|
| Nombre y teléfono | Entrar a la app, soporte | El productor y el admin | Supabase (Auth + perfiles) | Mientras la cuenta esté activa |
| Lindero de fincas y lotes | Calcular el área y organizar las labores | El productor y el admin | Supabase + el teléfono | Mientras la cuenta esté activa |
| Labores, costos, cosechas y ventas | Agenda y finanzas del productor | El productor y el admin | Supabase + el teléfono | Mientras la cuenta esté activa |
| Nombre del colaborador asignado | Organizar la labor | El productor (no se muestra en el QR) | Supabase + el teléfono | Mientras exista la labor |
| Historial de cambios | Soporte y trazabilidad | Solo el admin | Supabase (`auditoria`) | Propuesta: 12 meses, **lo valida el abogado** |
| Zona que se ve en el mapa | Mostrar la imagen satelital | **El proveedor del mapa** (se entera del área consultada) | Proveedor de mapas | Según el proveedor: revisar su política |
| Errores de la app | Corregir fallas | Equipo técnico | Sentry, **sin datos personales** | Según el plan de Sentry |

Revisar con el abogado: la región donde se alojan los datos (elegir la de Supabase más cercana posible) y el aviso al productor.

### D22 · Eliminación de cuenta (requisito de las tiendas)
- **Piloto (APK):** el proceso manual de D12.
- **Antes de publicar en Play Store:** opción "Eliminar mi cuenta" en Perfil + **una página web pública** para pedirlo sin la app, que es lo que exige Google Play para apps con cuentas. El admin la ejecuta: revoca enlaces, archiva o anonimiza según lo que decida el abogado, y cierra el acceso.
- Si después de una restauración de backup reaparecen cuentas ya eliminadas, se **vuelven a aplicar** las bajas antes de reabrir.

### D23 · Simulacro de restauración (antes del primer dato real)
- **Una vez**, antes del piloto: restaurar el backup de producción **a un proyecto aparte**, y verificar que la RLS sigue activa, que las pruebas pgTAP pasan contra la copia y cuánto tardó.
- Objetivo para el piloto: **perder como máximo 24 h** de datos ya guardados en el servidor (backup diario) y **volver a operar en menos de 1 día**. Lo que solo estaba en un teléfono no depende del backup: se sube cuando el teléfono reconecte.
- No hay Storage en la Fase 1, así que no hay archivos que respaldar aparte.

### D24 · Operación mínima del piloto
- **Guardia:** tú (Pavel), con un suplente nombrado de CERTIC que sepa pausar el QR y avisar a los productores.
- **Alerta única:** operaciones "Pendiente de envío" más de 15 min **con señal**, o un pico de "Requiere revisión" en Sentry.
- **Botones de pausa:** `app_config.qr_activo = false` apaga la emisión y la vista de QR. `version_minima` fuerza una actualización.
- **Ante exposición entre productores o pérdida de datos:** se apaga el QR, se pausan las invitaciones, se preservan los borradores locales y se avisa a los afectados por WhatsApp.

### D26 · Gasto ligado a una labor
- Si el gasto tiene labor, **hereda el lote de la labor** (trigger). Si el teléfono manda otro lote, se rechaza (T11, T12).
- Un gasto sin labor ni lote es un **gasto general de la finca** y no se reparte entre lotes en la Fase 1.
- *Por qué no el modelo de "destino único" de QA:* resuelve lo mismo, pero obliga a que cada permiso y cada regla de sincronización recorra la cadena hasta la finca. Con `productor_id` + `finca_id` en cada fila, la RLS es una línea y PowerSync filtra directo.

### D27 · Acceso offline
- Un teléfono puede abrir y registrar sin conexión hasta **`app_config.dias_acceso_offline` = 7 días** desde la última vez que habló con el servidor.
- Al vencer: la app pide conectarse para seguir **viendo** los datos. **Nunca borra** los pendientes, que siguen protegidos para enviarse al reconectar.
- *Por qué 7 y no 72 h (propuesta de QA):* en el campo, quedarse sin ver la propia agenda por pasar 3 días sin señal es peor que el riesgo. Se ajusta con lo que muestre el piloto.

### D25 · Qué del QA queda para después (y por qué)
| Recomendación | Cuándo |
|---|---|
| Roles completos (editor, agrónomo revisor, soporte por caso, doble aprobación, auditor) | Cuando haya equipo y panel admin |
| Fichas agronómicas con versión y profesional | Cuando vuelva la nutrición |
| Ciclo productivo por lote | Cuando entre un cultivo de ciclos (arroz). El banano reporta por rango de fechas |
| Conversión de peso por presentación de caja | Cuando una exportadora lo pida |
| Bloqueo local con huella o PIN | Después del piloto, según lo que se vea en campo |
| Retención 30/90/12 meses, catálogo de eventos, guardia formal | Antes del registro público |
| Matriz V01–V12 completa | Piloto: V01, V02, V05, V06, V08. El resto, antes del registro público |
| Capa propia de operación_id / revisión esperada / estados por operación | No: PowerSync + upsert por `uuid` + RLS + `auditoria` lo cubren |

---

## Orden de construcción
0. **Validación (sin código):** enseñar el canvas a 3–5 bananeros con 5 tareas (dibujar finca, crear labor, compartirla, registrar gasto, registrar venta). Validar la lista de labores y sus frecuencias. Confirmar el proveedor del mapa. Encargar los términos y la política de privacidad.
1. **Identidad, permisos y primera migración** (incluye `auditoria`, `unidades` y `enlaces_tarea`) + `supabase/tests/contrato.sql` (39 casos + control negativo) en Supabase real y en CI. MFA en todas las cuentas del equipo y registro público desactivado.
2. **Login por teléfono + PIN, offline y sesión segura:** PowerSync, los cuatro estados de guardado, `pendientes_revision`, cierre de sesión seguro, consentimiento y versión mínima.
3. **Primera jornada sin señal (entregable clave):** descargar zona, caminar lindero con pausar / deshacer / revisar, borrador ante cierre, guardar offline, reconectar con cortes, sincronizar una sola vez y cambiar de cuenta en el mismo teléfono. *(Cubre V01, V02 y V05.)*
4. **Lotes (dentro de la finca) → agenda privada con recurrencia y finca activa → compartir** con vista previa, vencimiento y "Retirar acceso" → vista web `/t`. *(Cubre V06.)*
5. **Costos, cosechas (con cinta y unidad), ventas con cobro parcial y rentabilidad** sin mezclar unidades. *(Cubre V08.)*
6. **Antes del primer dato real:** simulacro de restauración (D23), inventario de datos revisado por el abogado (D21), guardia y suplente (D24).
7. **Piloto por invitación** con 15 bananeros de Mao, midiendo D17. **Antes del registro público:** OTP, eliminación de cuenta por web (D22), roles y retención formal (D25) y matriz V01–V12 completa.
