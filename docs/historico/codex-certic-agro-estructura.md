# CERTIC AGRO — Estructura del proyecto (Fase 1: Productor)

## Alcance de la Fase 1

El productor es el primer usuario con cuenta de negocio. El colaborador consulta una tarea por enlace y el equipo interno opera los permisos, el soporte y las fichas. Los perfiles comerciales de suplidores y compradores y la venta de fincas vienen después.

1. Registro e inicio de sesión (teléfono o correo).
2. Fincas: dibujar el lindero en el mapa (tocando puntos o caminando con GPS), calcular el área en m² y en **tareas** (1 tarea = 628.86 m²).
3. Lotes: áreas delimitadas dentro de cada finca.
4. Agenda de producción: tareas (abono, fertilización, deshierbe, corte, etc.) que se comparten con los colaboradores por link o QR.
5. Costos y cosechas por finca, lote y ciclo. Mostrar el valor estimado de la producción. El margen requiere ventas registradas y una regla de asignación de costos.
6. Plantillas de nutrición por cultivo (cargadas por el equipo, validadas por un agrónomo).
7. Una sesión ya habilitada permite capturar fincas, lotes y labores sin señal. La primera autenticación, la emisión o revocación de enlaces y las decisiones administrativas requieren conexión. Al reconectar, el servidor comprueba de nuevo los permisos.

La [especificación de roles, auditoría y operación](docs/seguridad-y-operacion.md) define quién autoriza cada acción, qué se registra y cómo probarlo. Las rutas y los esquemas de este documento representan la arquitectura propuesta.

El [acta de QA para desarrollo](docs/acta-qa-para-desarrollo.md) reúne la cobertura, el resultado del ensayo SQL y los criterios para cada entrega. La [estrategia de redundancia física](docs/seguridad-y-operacion.md#redundancia-física-y-recuperación) cubre réplicas, copias y recuperación.

---

## Stack

| Parte | Tecnología |
|---|---|
| App móvil | React Native + Expo (expo-router), TypeScript |
| Web | Next.js (App Router), TypeScript |
| Backend | Supabase (Postgres + PostGIS + Auth + Storage) |
| Offline | PowerSync (SQLite local ↔ Supabase) |
| Mapas | MapLibre (react-native: @maplibre/maplibre-react-native) + imágenes satelitales de Esri |
| Área | @turf/area, @turf/helpers |
| GPS | expo-location |
| QR | react-native-qrcode-svg |
| Notificaciones | expo-notifications (luego WhatsApp Cloud API) |
| Builds | EAS Build + EAS Update |

---

## Estructura de carpetas

```
certic-agro/
├── mobile/                         # App del productor (Expo)
│   ├── app/                        # Rutas (expo-router)
│   │   ├── _layout.tsx             # Providers: Supabase, PowerSync, tema
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   └── registro.tsx
│   │   └── (tabs)/
│   │       ├── _layout.tsx         # Tabs: Inicio, Fincas, Agenda, Costos, Perfil
│   │       ├── index.tsx           # Inicio: resumen, próximas tareas, clima
│   │       ├── fincas/
│   │       │   ├── index.tsx       # Lista de fincas
│   │       │   ├── nueva.tsx       # Dibujar finca en el mapa
│   │       │   ├── [id].tsx        # Detalle: mapa, lotes, área, costos
│   │       │   └── [id]/lote-nuevo.tsx
│   │       ├── agenda/
│   │       │   ├── index.tsx       # Calendario/lista de tareas
│   │       │   ├── nueva.tsx
│   │       │   └── [id].tsx        # Detalle + botón compartir (QR/link)
│   │       ├── costos/
│   │       │   ├── index.tsx       # Gastos, cosechas y rentabilidad
│   │       │   └── nuevo.tsx
│   │       └── perfil.tsx
│   ├── src/
│   │   ├── components/
│   │   │   ├── map/
│   │   │   │   ├── FincaMap.tsx        # Mapa satelital con polígonos
│   │   │   │   ├── DrawPolygon.tsx     # Dibujar tocando puntos
│   │   │   │   └── WalkPerimeter.tsx   # Grabar lindero caminando con GPS
│   │   │   ├── tareas/TareaCard.tsx
│   │   │   ├── QrCompartir.tsx
│   │   │   └── ui/                     # Botones, inputs, tarjetas
│   │   ├── lib/
│   │   │   ├── supabase.ts
│   │   │   ├── powersync.ts            # Conexión y conector de subida
│   │   │   ├── area.ts                 # m² ↔ tareas con Turf
│   │   │   └── clima.ts                # Open-Meteo
│   │   ├── db/
│   │   │   └── schema.ts               # Datos y columnas autorizados para esta cuenta
│   │   ├── hooks/
│   │   │   ├── useFincas.ts
│   │   │   ├── useTareas.ts
│   │   │   ├── useUbicacion.ts
│   │   │   └── useSync.ts              # Estado online/offline
│   │   ├── types/                      # Tipos compartidos
│   │   └── theme/                      # Colores, tipografía
│   ├── app.config.ts
│   └── eas.json
│
├── web/                            # Next.js
│   └── app/
│       ├── t/page.tsx              # Entrada pública al QR, con ruta fija
│       ├── admin/
│       │   ├── productores/page.tsx
│       │   ├── plantillas/page.tsx # Cargar plantillas de nutrición
│       │   └── cultivos/page.tsx
│       └── login/page.tsx
│
├── docs/seguridad-y-operacion.md   # Roles, registros, responsables y pruebas de salida
└── supabase/
    ├── migrations/
    │   └── 0001_init.sql
    ├── seed.sql                    # Datos ficticios para desarrollo y pruebas
    ├── tests/                      # Pruebas de permisos, integridad y auditoría
    └── powersync/                  # Configuración versionada de Sync Streams
```

---

## Modelo de datos para desarrollo

PostgreSQL conserva los hechos confirmados. El móvil registra cambios pendientes por cuenta. Cada dato tiene un origen de escritura y las copias tienen una regla explícita de reconstrucción. Los nombres siguientes constituyen el contrato lógico para las migraciones. El [ensayo relacional](qa/contrato-relacional.sql) comprueba un subconjunto con datos sintéticos.

### Entidades y alcance

| Entidades | Datos que conserva el servidor | Regla de integridad |
|---|---|---|
| `perfiles` y Auth | Perfil privado enlazado por UUID a la cuenta. Auth conserva el teléfono o correo verificados. El perfil contiene el nombre visible y, si se necesita, una referencia al municipio. | Alta repetida devuelve el perfil existente. Obtener provincia del municipio en el catálogo territorial. Un teléfono alternativo requiere finalidad y verificación propias. Para la baja, revocar accesos y procesar fincas antes de eliminar la identidad. |
| `fincas`, `lotes` | La finca tiene responsable operativo, nombre y estado. El lote pertenece a una finca. Cada uno tiene su historial de linderos. | El responsable gestiona el registro de campo. La titularidad legal requiere acreditación aparte. En fase 1 el padre de un lote es inmutable. Cambiar de arrendatario abre un procedimiento explícito de archivo o transferencia autorizada y auditada. |
| `cultivos`, `ciclos` | El catálogo identifica especie y, donde corresponda, variedad. Cada ciclo apunta a un cultivo y a **un único destino**, finca completa o lote. Incluye apertura, cierre y superficie efectiva de ese ciclo. | Una rotación crea otro ciclo. Finca y lote obtienen sus cultivos activos consultando ciclos. El histórico conserva su superficie aun si se corrige el lindero actual. Cierre igual o posterior a apertura. |
| `tareas` | Nombre, tipo, fecha civil de trabajo, estado, responsable descriptivo opcional y un único destino entre finca, lote o ciclo. | Dueño y ascendencia se resuelven desde el destino. Sólo el productor autorizado cambia el estado. Al completar se fija fecha del servidor. Reabrir requiere motivo auditado y conserva el evento anterior. |
| `costos` | Monto decimal en RD$, categoría, fecha, motivo de corrección y un único destino entre finca, lote, ciclo o tarea. | Un costo de labor hereda su contexto. Un gasto general permanece en la finca hasta que se acuerde reparto. Sumar cada costo por su identificador exactamente una vez. El piloto acepta importes positivos y registra las correcciones mediante revisiones. |
| `cosechas`, `unidades` | Cantidad, unidad, fecha y un único destino entre finca, lote o ciclo. Una presentación comercial puede registrar su equivalencia medida y la unidad base. El precio de referencia es opcional, con moneda y fecha. | Cantidades finitas y positivas. Si aún se desconoce el ciclo, la captura de finca/lote queda «Pendiente de asignar». Asignarla al ciclo actualiza la misma cosecha dentro de su finca, con revisión y auditoría. Conservar la equivalencia histórica. |
| `fichas`, `versiones_ficha`, `decisiones_ficha` | Cultivo, etapa, condiciones de aplicabilidad, fuente, cantidad/unidad/base, autor, vigencia y revisión profesional. Una asignación enlaza labor y versión exacta. | Un borrador es privado. La aprobación identifica al profesional habilitado y a la versión. Las versiones publicadas son inmutables. El retiro conserva el historial e impide nuevas asignaciones en línea. En el piloto las nuevas asignaciones de fichas requieren conexión. |
| `asignaciones_rol`, `acreditaciones`, `casos_soporte`, `enlaces_tarea` | Identidad, alcance, autorización y vigencia de cada acto en su tabla. El enlace referencia la tarea, los campos públicos y la huella del secreto. | Mantener separados permiso, acreditación y propiedad registral. Autorizar en servidor con el estado vigente. Excluir estas tablas privadas de la descarga general al móvil. |
| `operaciones`, `eventos_auditoria`, archivos | Identificar el comando por cuenta e ID, guardar su huella canónica, resultado y revisión. El evento conserva actor, recurso y motivo. Los archivos se identifican por clave de objeto y versión en metadatos privados. | Confirmar escritura, recibo y evento crítico en una transacción. Los reenvíos idénticos devuelven el resultado anterior. Un ID reutilizado con otro contenido produce conflicto. Un archivo se vuelve disponible después de verificar el objeto y su autorización. |

### Redundancia lógica y consultas

- **Destino único.** Usar FK independientes hacia los destinos permitidos y una restricción de fila `CHECK (num_nonnulls(...) = 1)` sobre ellas. Cada referencia sigue una cadena acíclica hasta una sola finca. Una vista puede devolver finca, lote y ciclo para lectura. En las tablas de hechos existe un solo campo de destino no nulo. Evitar una pareja genérica «tipo + ID» sin FK. Autorizar en servidor tanto el alcance actual como el propuesto antes de reasignar.
- **Reasignaciones.** Mantener la ascendencia estable cuando ya haya actividad dependiente. Para una corrección de clasificación en la misma finca, bloquear o versionar el recurso, validar el estado de sus padres y conservar el antes y el después. El traslado entre fincas queda fuera de la edición ordinaria. Archivar un padre excluye toda su rama de nuevas operaciones y concesiones. Restaurar exige revisar los permisos vigentes.
- **Geometría y área.** Aceptar GeoJSON como entrada de intercambio, validar longitud/latitud WGS84, anillos, vértices y cobertura del lote. Conservar **una geometría PostGIS por revisión** en la historia de finca o lote. Derivar GeoJSON de salida y área en m² desde esa misma geometría mediante `ST_Area` sobre `geography`. Mostrar tareas calculando m² / 628,86. Sólo redondear al presentar. El cambio de lindero vincula versión, operador, método, fecha y precisión. Un área declarada/documental queda etiquetada con su fuente. [PostGIS · área geográfica](https://postgis.net/docs/ST_Area.html)
- **Proyecciones.** Si PowerSync necesita una proyección de pertenencia o un índice por productor, el servidor la calcula con los mismos vínculos. Una reconciliación compara origen y proyección y comprueba altas, cambios de alcance y archivados. Un desfase de permisos detiene la entrega de las filas afectadas. Usar el origen vigente al autorizar escrituras y accesos privilegiados.
- **Identificadores y fechas.** UUID estable por entidad, ID distinto por operación y revisión creciente por cambio confirmado. Restringir fechas obligatorias y revisión en la base. Mantener la fecha agrícola local de la finca y los instantes de auditoría en UTC. Usar aritmética decimal y escala acordada para precios y cantidades. Evitar dos fuentes manuales de saldo, área, cultivo actual o teléfono verificado.
- **Índices.** Medir consultas de fincas del productor, agenda por fecha, destinos FK, deduplicación y cobertura espacial. Usar índices B-tree por acceso ordinario y GiST para el predicado geográfico elegido. Registrar el plan con RLS activa, volumen de la cohorte y tamaño del índice antes de ampliar. Los índices o cachés tienen responsable y procedimiento de reconstrucción.
- **Migración y compatibilidad.** Con datos iniciales vacíos, crear los contratos en el orden función–permiso–prueba. Si más adelante aparecen datos del boceto, inventariar y respaldar primero. Clasificar cada fila por el destino más específico coherente, aislar contradicciones para revisión y conservar importes, polígonos y UUID originales. Conciliar conteos, sumas por finca y huérfanos antes del cambio de lector. Mantener el formato anterior hasta que los clientes atrasados hayan enviado su cola o completado una conciliación asistida.

### Escritura sin señal

El cliente persiste el cambio y su comando en la misma transacción local, con cuenta, recurso, revisión base e identificador de operación. El servidor revalida identidad, alcance, estado del padre y campos admitidos. En una transacción reserva la clave única por cuenta y operación, aplica la revisión esperada, guarda el resultado y el evento crítico. Un timeout tras confirmar admite reenvío seguro. Un rechazo permanente queda visible para corregir y desbloquea trabajos independientes. Los hijos esperan al padre. Al reconectar dos linderos o importes divergentes, conservar las propuestas y pedir resolución.

La cola permanece aislada por cuenta incluso al cerrar sesión. El dueño puede volver a autenticarse para enviarla. Si el dispositivo se pierde antes del primer envío, soporte no puede recuperar ese trabajo desde el servidor. Conservar marcas de borrado y recibos de deduplicación durante toda la ventana de reintentos admitida. Un cliente que la exceda pasa por conciliación y descarga completa antes de reanudar las escrituras pendientes. Bloquear el reenvío ciego de comandos cuya historia ya se haya depurado.

---

## Flujos clave

**Dibujar finca**

1. Mapa satelital centrado en la ubicación del productor.
2. Modo A: toca los puntos del lindero. Modo B: "Caminar lindero", que graba un punto GPS cada X metros.
3. Turf calcula el área → se muestra en tareas y m².
4. Se guarda local (PowerSync) → se sube cuando hay señal.

**Compartir tarea**

1. El productor elige una tarea sincronizada, revisa los campos públicos y fija un vencimiento.
2. El servidor comprueba la titularidad y el estado de la tarea, finca y lote, emite un enlace de lectura y conserva la huella del token. La app comparte el enlace por WhatsApp o QR.
3. La web comprueba la concesión en cada lectura. Revocarla o archivar la tarea, finca o lote impide nuevas consultas. El productor puede seguir editando una tarea privada sin activar esta función.

**Rentabilidad**

- Mostrar cosecha física, gastos y valor estimado por ciclo. Cuando se incorporen ventas y cobros, distinguir lo vendido, lo cobrado y el margen según el costo asignado.

---

## Convenciones

- Aplicaciones y contratos de cliente en TypeScript. Migraciones y ensayos relacionales en SQL. Configuración de entornos y sincronización versionada con cada entrega.
- Interfaz en español dominicano sencillo, letras grandes, botones grandes (usuarios del campo).
- Moneda RD$, área en tareas primero y m² después.
- Nombres de tablas y campos en español, snake_case.
- Componentes en PascalCase y hooks con `use`.

---

## Experiencia de uso y estados

| Superficie | Recorrido mínimo y comportamiento ante error |
|---|---|
| Registro, recuperación y perfil | Confirmar contacto en línea, mostrar destino parcialmente oculto, permitir corrección y reenvío limitado. El alta se reanuda sin duplicar perfil. Mostrar usuario activo, ayuda, exportación y baja. Cerrar sesión conserva los pendientes bajo la cuenta de origen o permite su descarte explícito e informado. |
| Inicio y agenda | Mostrar finca activa, próxima labor y pendientes de envío. Distinguir cuenta nueva, descarga en curso y fallo de descarga. «Labor» significa actividad y «tareas de terreno» indica superficie. Una notificación caducada o repetida no modifica la agenda. |
| Mapa y lote | Admitir varias fincas, dibujo manual y recorrido con pausa, deshacer y revisión final. Si faltan teselas o se deniega GPS, mantener lista, captura manual y edición de vértices. En el piloto aceptar polígonos simples; compartir borde está permitido. Rechazar solape de interiores entre lotes productivos activos de la misma finca en la misma revisión, y validar también al cambiar el lindero padre. |
| Guardado y conflicto | Anunciar «Guardado en este teléfono» sólo después del commit local; «Pendiente de envío» mientras esté en cola; «Guardado en el servidor» tras el acuse; «Requiere revisión» para un rechazo o conflicto. Conservar lo escrito y ofrecer la corrección específica. |
| Enlace y panel interno | Previsualizar la vista exacta y el vencimiento. El enlace sólo permite lectura. Si la página perdió el secreto al recargarse, solicitar que se reabra el enlace original y volver a validar. La web interna exige sesión, MFA para funciones privilegiadas y autorización por acción. |
| Costos y cosechas | Requerir importe/cantidad, moneda/unidad y destino inequívocos. Mostrar el valor decimal interpretado antes de guardar. «Sin valorar» conserva la cosecha física. Los gastos generales permanecen visibles por finca y fuera del margen por ciclo hasta que se apruebe reparto. |

La web pública e interna tiene como objetivo WCAG 2.2 AA. Comprobar foco, teclado, contraste, lectura de errores y alternativas a gestos de arrastre. Probar TalkBack, VoiceOver para iOS habilitado, letra ampliada y visibilidad bajo sol en dispositivos reales. Las pruebas de campo del acta incluyen reconocer qué información se recuperaría en otro teléfono. [W3C · WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Entrega y dependencias

Separar desarrollo, preproducción y producción, con credenciales, RLS, buckets, límites de gastos y canales de compilación propios. Las migraciones, reglas de descarga y el esquema SQLite se publican con versiones compatibles. Probar instalación limpia, actualización con cola pendiente y reversión de la app sin descartar escrituras aceptadas. En EAS, una actualización se dirige al runtime nativo compatible. El repositorio de desarrollo incorpora integración continua para migraciones, permisos y recorridos críticos. [Expo · compatibilidad de runtime](https://docs.expo.dev/eas-update/runtime-versions/)

Acordar antes del uso comercial derechos de imágenes y descarga de teselas por zona, cobertura, atribución y costo. Clima y mensajería tienen activación independiente. Mostrar antigüedad del pronóstico y usar la menor precisión de ubicación necesaria. El registro público requiere atención de incidencias, restauración ensayada y vías de eliminación de cuenta de las tiendas donde se publique.

## Orden de construcción

1. **Cuenta y finca privada.** Entregar el alta, los permisos por fila y columna, el registro de cambios sensibles y las pruebas con dos productores ficticios. Comprobar la recuperación y la baja de cuenta con fincas asociadas. Los permisos internos y el acceso de soporte se verifican antes del primer uso privilegiado.
2. **Jornada sin señal.** Dibujar finca y lote, cerrar la app, reconectar, repetir un envío y cambiar de cuenta en el mismo teléfono. Conciliar datos y eventos con el servidor.
3. **Agenda y colaboración.** Entregar la agenda privada, después el enlace revocable. Verificar su caducidad y que ningún registro técnico conserve el token.
4. **Costos y cosechas.** Conciliar importes y unidades por ciclo. Auditar las correcciones de costos.
5. **Plantillas y administración.** Probar borrador, aprobación y retiro por versión. Validar acceso temporal de soporte y revisión independiente de permisos.
6. **Piloto y apertura.** El piloto por invitación puede comenzar con las funciones aprobadas de los pasos 1 y 2 cuando se demuestren aislamiento, privacidad, guardia y recuperación. Activar los módulos siguientes por separado. La apertura pública requiere carga, compatibilidad y respuesta a incidentes verificadas. Evaluar los [criterios de salida](docs/seguridad-y-operacion.md#pruebas-de-salida). Incorporar clima y notificaciones después de validar el recorrido de campo.
