# CERTIC AGRO | Revisión crítica para producción y encargo para Claude

**Estado de esta edición.** Este informe y sus dos anexos conservan el corte previo a la revisión de QA. Para entregar a desarrollo, utilizar la [arquitectura vigente](../certic-agro-estructura.md), la [especificación operativa](seguridad-y-operacion.md) y el [acta de QA](acta-qa-para-desarrollo.md). Las referencias A y S de este archivo corresponden exclusivamente a los anexos históricos reproducidos al final.

**Revisión del 1 de diciembre de 2026 para el lanzamiento en República Dominicana.** Recomiendo iniciar el desarrollo en un entorno privado con datos ficticios. El piloto con productores reales y el registro público requieren decisiones de salida distintas.

## Encargo para Claude

> Actúa como revisor independiente de producto agrícola, arquitectura, datos, seguridad, experiencia de campo y operación. Estudia el informe y las dos especificaciones originales que contiene este archivo. Si recibes un repositorio más reciente, vuelve a inventariarlo y da prioridad a la evidencia de esa versión.
>
> 1. Contrasta cada hallazgo con una sección de origen o con evidencia nueva. Indica cuáles confirmas, cuáles corriges y qué diferencia introduce tu corrección. Distingue hechos observados, propuestas y resultados medidos.
> 2. Devuelve un dictamen separado para desarrollo privado, piloto con datos reales y apertura pública. Para cada impedimento indica el daño posible, a quién afecta y la evidencia necesaria para cerrarlo.
> 3. Devuelve una propuesta revisada del modelo de datos, límites de autorización y sincronización, junto con el recorrido de cada pantalla crítica. Para toda dependencia nueva explica el problema que resuelve y su costo operativo.
> 4. Propón cambios concretos a los dos documentos fuente. Identifica sección actual, texto o modelo propuesto, motivo y compatibilidad con datos anteriores. Expón los desacuerdos con esta revisión.
> 5. Ordena el trabajo por dependencias. Para cada entrega especifica responsable funcional, resultado observable, prueba de aceptación y condición para pausar o revertir. Documenta aparte las decisiones que exigen productor, agrónomo, asesoría dominicana o un titular de negocio.
> 6. Entrega el análisis y los cambios propuestos para revisión. Considera un control implementado sólo cuando exista código o configuración, y verificado sólo cuando haya una prueba con resultado. La autorización para operar en producción corresponde al equipo titular.

## Qué existe y qué cambió

El espacio de trabajo contenía dos especificaciones Markdown y un informe PDF de diez páginas. Los dos originales vigentes se incluyen al final para que este archivo se pueda adjuntar solo. Las referencias **A** indican líneas de la arquitectura y **S** indican líneas de la especificación de seguridad. El PDF documenta una versión anterior del diseño. Su lista de riesgos sigue siendo contexto histórico. La fuente vigente ya separa los roles del perfil y ya retiró la antigua función pública de QR.

| Evidencia revisada | Resultado | Qué falta comprobar |
|---|---|---|
| A19–104, stack y árbol | Expo, Next.js, Supabase/PostGIS y PowerSync son elecciones propuestas. Las carpetas de producto aparecen en el dibujo. | En la carpeta revisada faltan el código de las aplicaciones, archivos de dependencias, compilaciones, entornos y despliegues verificables. |
| A108–221, SQL | Ocho tablas. El bloque contiene cero políticas RLS, activaciones RLS, triggers, claves foráneas compuestas, restricciones `CHECK` o índices explícitos. Las claves primarias sí generan sus índices. | La prosa especifica controles que una migración deberá materializar. Faltan además las entidades de ciclo, autorización, concesión QR, versiones y auditoría. |
| S5–89, seguridad | Están escritos el modelo de actores, cuatro tipos de registro, alertas y siete escenarios de salida. | Faltan configuración efectiva, guardia designada, muestras depuradas y resultados de ejecución. |
| A38–95 y A225–251, experiencia | Se describen rutas y acciones principales. | Sin pantallas, prototipo interactivo ni sesiones de campo, quedan sin medir la comprensión, accesibilidad, precisión GPS y recuperación de errores. |

### Prioridades de lanzamiento

**P0** bloquea el hito indicado por su impacto. **P1** debe resolverse antes de ampliar ese uso. **P2** depende de demanda o de una fase posterior. Cada fila remite a una prueba concreta de la matriz de verificación.

| Prioridad e hito | Decisión pendiente y daño que evita | Responsable propuesto | Prueba |
|---|---|---|---|
| P0 · Primer dato real | Aplicar titularidad a API, descargas, archivos y colas locales. Una cuenta ajena podría recibir o conservar datos de finca. | Backend, móvil y seguridad | V01, V02 |
| P0 · Primer dato real | Confirmar escrituras y auditoría de forma atómica. Un reenvío puede duplicar un gasto o una cola detenida puede ocultar trabajo. | Backend y móvil | V02, V03 |
| P0 · Primer dato real | Autorizar y recuperar cuentas, incluido el teléfono compartido o perdido. Acordar aviso de privacidad, acceso offline y cierre de cuenta. | Producto, identidad y privacidad | V01, V04 |
| P0 · Primer lindero operativo | Conservar el trazado y distinguir área estimada de confirmada. Un error altera la superficie y los indicadores por tarea. | Geomática y producto | V05 |
| P0 · Activar QR | Restringir campos públicos y validar revocación en cada lectura. Una tarea privada puede quedar expuesta por el enlace o por telemetría. | Web y seguridad | V06 |
| P0 · Publicar una ficha | Vincular publicación, versión y profesional. Un retiro tardío puede dejar una pauta inapropiada disponible para una nueva labor. | Dirección agronómica | V07 |
| P0 · Piloto con datos reales | Restaurar el conjunto de datos y archivos, y comprobar que una copia antigua conserva las restricciones vigentes tras la recuperación. | Operaciones y privacidad | V10 |
| P1 · Informe económico | Incorporar ciclo, unidades y criterio de valoración. Una cosecha pendiente de venta puede aparentar un ingreso. | Producto y responsable de datos | V08 |
| P1 · Ampliar cohortes | Probar UX rural, accesibilidad, capacidad, compatibilidad de versiones y atención de incidencias. | Diseño, QA y operaciones | V09, V11, V12 |
| P2 · Expansión | Mercado, sensor dedicado, cursos, tierras y módulo animal dependen de validación propia. | Dirección de producto y especialista de cada área | Pruebas descritas en «Fases posteriores» |

## 1. Producto y decisiones del piloto

**Conservar el foco del productor.** La unidad de valor es una jornada registrada con confianza. Un productor debe poder volver del campo, abrir la finca correcta y saber qué quedó guardado, qué llegó al servidor y qué requiere su atención. Definir la activación como primera finca más primera labor recuperada tras reconexión. Medir semanalmente productores activos entre invitados y cuántos repiten al cabo de cuatro semanas. Incluir fallos y abandonos en el denominador.

**Distinguir propiedad del terreno y control de la cuenta.** A139–150 usa `productor_id` para la finca. En el piloto debe significar responsable del registro operativo. Un arrendatario puede gestionar su producción. El mapa GPS y la acreditación documental son procesos distintos. Si aparecen cogestión o cooperativas, documentar la necesidad de membresía por finca con fechas y alcance antes de ampliar ese modelo.

**Decisiones que cambian costos o comportamiento.** Acordar con el equipo el cultivo y zona piloto, teléfonos mínimos, disponibilidad de Android e iOS, tiempo máximo para operar sin revalidar sesión, tolerancia del lindero y quién responde fuera de horario. Registrar el acuerdo, el responsable y la prueba que lo validará. Un prototipo puede avanzar con supuestos escritos.

## 2. Arquitectura, stack y estructura

| Componente | Recomendación y límite de responsabilidad | Qué exigir al prototipo |
|---|---|---|
| Expo y React Native | Mantener captura de campo, GPS y cola local en el móvil. Los componentes presentan estado y las reglas de envío viven en el módulo de sincronización. Usar compilaciones nativas reproducibles con las bibliotecas reales de mapa y SQLite. | Dos equipos físicos, instalación limpia, reinicio durante captura y actualización con pendientes. Conservar compilación, versiones y tamaño. |
| Next.js | Mantener la vista pública de tarea y el panel interno como superficies independientes de autorización. Validar cada acción administrativa en servidor. Usar respuestas privadas y controlar caché, precarga y telemetría de la vista pública. | Una sesión pública sólo recibe la proyección de tarea acordada. El personal pierde el acceso al vencer su permiso, incluso con la página ya abierta al realizar otra solicitud. |
| PostgreSQL, PostGIS, Auth y Storage | Usar PostgreSQL como autoridad de operaciones confirmadas. Auth identifica al actor, Storage conserva documentos privados y PostGIS calcula superficie. Reunir las operaciones críticas en transacciones de servidor. | Misma regla de propietario, ciclo y estado desde móvil y web. Conciliar adjunto, registro y permiso tras fallos parciales. |
| PowerSync | Justificado si el piloto confirma escritura prolongada sin señal. Las descargas se delimitan en Sync Streams y las subidas se autorizan en el backend. Una clave privilegiada nunca forma parte del binario móvil. [Guía de PowerSync](https://docs.powersync.com/integrations/supabase/rls-and-sync-streams) | Medir almacenamiento por finca, primera descarga, edad de cola tras reconexión y reanudación entre versiones. Revisar costo por dispositivo activo. |
| Mapa, clima y mensajería | MapLibre muestra las capas y Turf da respuesta inmediata. Confirmar derechos comerciales, atribución, exportación y volumen permitido del servicio de imágenes elegido. Mostrar fecha del pronóstico y validar plan de Open-Meteo. Dar prioridad a la agenda local cuando falle un tercero. [Esri](https://developers.arcgis.com/net/offline-maps-scenes-and-data/create-offline-data-from-arcgis-services/) · [Open-Meteo](https://open-meteo.com/en/terms) | Sin mapa descargado, conservar geometría y captura manual. Si falta clima o falla la notificación, la labor sigue consultable. Probar aviso repetido, cancelado y fuera de fecha. |

**Carpetas y contratos.** Conservar las raíces propuestas `mobile/`, `web/`, `supabase/` y `docs/`. En `mobile/src/`, agrupar fincas, agenda y costos por función y reservar componentes comunes para piezas que ya se comparten. En `supabase/`, versionar migraciones, reglas de descarga, pruebas y datos ficticios. Un paquete compartido se justifica para unidades, DTO y estados de error usados por ambas apps. La autoridad de acceso sigue en el servidor aunque ambos clientes compartan validaciones.

**Límite transaccional.** Ejemplo de contrato para corregir un costo: identidad de sesión, finca y recurso, identificador de operación, revisión esperada y campos admitidos. El servidor valida pertenencia y contenido, escribe el cambio y el evento en una transacción y responde con revisión y resultado. Distinguir recibido, aplicado, rechazado y conflicto. Un error de transporte después de confirmar debe poder resolverse con el mismo identificador. Esta decisión evita repartir la conciliación entre pantallas, triggers y conector sin un responsable claro.

## 3. Base de datos y exactitud del negocio

| Entidades y referencia | Crítica y mejora propuesta | Evidencia que cierra el hallazgo |
|---|---|---|
| `perfiles`, A124–132 | El alta exige nombre y el perfil referencia Auth. Definir cuándo se crea y cómo se reanuda un alta parcial. Verificar cambios de contacto y elegir una fuente de contacto verificado. La cascada hacia el perfil entra en conflicto con fincas vinculadas al cerrarse la cuenta. | Reintentar el alta produce un perfil. Cambiar número y cerrar una cuenta con fincas y QR tiene un resultado trazable y comprensible. |
| `fincas` y `lotes`, A139–164 | Usar una sola entrada geográfica por edición y derivar geometría y área en servidor. Guardar fuente, revisión, precisión y superficie efectiva. Comprobar que el lote queda cubierto por la finca. Definir cuándo se permiten linderos compartidos, huecos o lotes superpuestos. | Casos con borde válido, figura inválida, lote exterior y edición posterior de finca. Se conserva la última geometría aceptada ante rechazo. |
| `cultivos` y ciclo, A134–137 | Un cultivo en finca y lote no distingue rotaciones, temporadas ni siembra simultánea. Añadir ciclo asociado a lote o unidad productiva explícita, fechas, variedad y superficie. Para registros de finca completa, definir reparto o clasificarlos como generales. | Dos ciclos de un mismo lote conservan por separado costos, labores y cosechas. Un gasto general no se duplica entre lotes. |
| `tareas`, A166–181 | La fecha es un día de campo. Mantener la fecha civil y la zona de operación al programar avisos. Definir transiciones válidas, quién puede cerrar la labor y coherencia con `completada_at`. El nombre de un colaborador es un dato personal. | Una labor del lunes sigue siendo del lunes en el teléfono configurado en otra zona. El QR muestra únicamente los campos seleccionados. |
| `costos`, A183–195 | Reforzar relación finca–lote–tarea en la base. Distinguir costo, pago, devolución y corrección. Definir moneda, redondeo y valor máximo razonable por tipo. Validar entrada, magnitud y signo de acuerdo con el tipo. | Una tarea de otro lote no recibe el costo. La corrección conserva historia y efecto único aun ante dos envíos concurrentes. |
| `cosechas`, A197–208 | Registrar cantidad positiva, unidad catalogada, ciclo, merma y disposición. El peso de una caja depende de su presentación. Conservar la conversión aplicada en ese registro. El precio de referencia puede faltar. | Dos presentaciones de caja mantienen sus equivalencias. Precio desconocido aparece como «Sin valorar». Los totales nunca suman kilos y cajas como si fueran lo mismo. |
| `plantillas_nutricion`, A210–218 | Cultivo, etapa y una dosis en texto hacen imposible validar la base de aplicación. Modelar ficha, versión, estado, unidades, condiciones, fuente y aprobación. Vincular cada asignación a la versión exacta. | La ficha retirada desaparece de nuevas asignaciones y continúa identificable en el historial de labores. |
| Autorización y auditoría, S21–58 | Las reglas están descritas. Faltan asignaciones con vigencia, concesiones QR, aprobaciones, eventos y deduplicación. Implementar cada conjunto con la función que lo necesita. Excluir sus tablas privadas de la réplica al móvil. | Un usuario tiene su perfil y su finca, y carece de capacidad para cambiar su rol o editar el historial. Un corte entre cambio y evento revierte ambos. |

**Integridad y consulta.** Diseñar claves únicas y referencias compuestas que aseguren pertenencia incluso al editar. Comprobar el caso de relaciones opcionales, especialmente un costo con tarea y sin lote explícito. Crear índices de acceso de acuerdo con consultas reales de agenda, finca y sincronización. Medir el plan de ejecución bajo el rol real de usuario con datos sintéticos de varios productores. Definir unicidad sobre registros activos y el tratamiento del archivado en hijos. Aplicar fechas de servidor y revisiones tanto a altas como a cambios. PostgreSQL calcula el área de una geografía en m². Redondear sólo en presentación al convertir por el factor documentado de 628,86 m² por tarea. [PostGIS · ST_Area](https://postgis.net/docs/ST_Area.html)

**Ejemplo de conciliación para QA.** Cosechar 100 cajas, vender 60 por RD$500, cobrar 40 y registrar RD$18.000 de costo. Sin merma se esperan 40 cajas de existencia, RD$30.000 vendidos, RD$20.000 cobrados y RD$10.000 por cobrar. El valor de las cajas que quedan requiere su criterio de valoración. Aprobar explícitamente la distribución de costo antes de publicar margen o ganancia por tarea.

## 4. Sincronización, GPS y días de campo

1. **Guardado local.** Escribir la entidad y su operación pendiente de forma atómica. Si el disco está lleno o el sistema cierra la app antes del guardado, mostrar el resultado real al volver. Asociar la cola a la cuenta y cifrar la información sensible en reposo según las capacidades verificadas del equipo.
2. **Envío y reintento.** Ordenar las dependencias finca–lote–labor. Acotar los reintentos con espera progresiva. Si se pierde el acuse de recibo, reconciliar por cuenta, identificador y contenido. Un error definitivo deja una operación visible para corregir. Las operaciones independientes pueden continuar.
3. **Conflictos.** Para un lindero cambiado en dos teléfonos, conservar ambas propuestas y pedir resolución con vista previa. Un importe corregido desde otra versión exige conciliación explícita. Archivar una finca impide reactivarla por una edición antigua. Mantener marcas de borrado hasta cubrir el período offline acordado y definir resincronización completa para equipos más atrasados.
4. **Cambio de cuenta y revocación.** Mostrar cuántos pendientes tiene la cuenta que sale y qué opciones tiene el productor para conservarlos. El siguiente usuario recibe su base y su cola. Una revocación se hace efectiva en línea al volver a consultar. Acordar vigencia de acceso offline, bloqueo local y tratamiento de respaldos del teléfono. Una copia ya vista o una captura de pantalla queda fuera del control remoto.
5. **Precisión de campo.** Guardar precisión reportada, método de medición y fecha. Detectar saltos, permitir pausar o descartar el último punto y revisar el trazado antes de cerrarlo. Probar bajo árboles y a cielo abierto con parcela de referencia. La tolerancia la acuerdan el productor y un agrimensor según uso. Indicar fecha de la imagen satelital sólo si existe metadato fiable. Comparar un sensor dedicado en precisión, batería, soporte y costo antes de adquirirlo.

## 5. UX y UI por recorrido

**Ejemplo de recuperación.** María registró un gasto en el lote Norte y salió de la app sin señal. Al volver, debe encontrar el mismo gasto en la lista, con su importe y el texto «Pendiente de envío». Si otro teléfono ya corrigió ese gasto, la pantalla debe conservar su propuesta, mostrar la versión confirmada y ofrecer una decisión. Un mensaje genérico de error obligaría a María a adivinar si debe registrar el gasto otra vez.

La navegación prevista tiene cinco pestañas y una tarjeta de clima. Conviene diseñar y probar primero el recorrido «seleccionar finca → registrar labor → comprobar guardado». Mantener la finca activa y su lote visibles en la cabecera evita cargar un gasto en la propiedad equivocada. Con una sola finca, seleccionarla automáticamente. Con varias, permitir cambiarla sin perder un borrador. Comprobar en campo si el productor reconoce «labores» para su agenda y «tareas de terreno» para superficie.

| Pantalla | Jerarquía y acción principal | Estado difícil que deberá resolver |
|---|---|---|
| Registro y recuperación | Elegir teléfono o correo, explicar por qué se pide el dato, indicar destino parcialmente oculto, permitir corregirlo y retomar el paso pendiente. | Código vencido, reenvío limitado o falta de señal. Conservar los datos ya introducidos y ofrecer un camino claro para recuperar el acceso sin visitar la finca. |
| Inicio | Finca activa, próxima labor, estado de envío y acción «Registrar labor». En la primera visita, «Crear mi primera finca». | Distinguir una cuenta sin fincas, una primera descarga en curso y una descarga fallida. Mostrar última actualización en hora local. |
| Finca, lote y mapa | Alternar lista y mapa. Mostrar tamaño en tareas de terreno y m². En el recorrido, controles «Pausar», «Deshacer punto» y «Revisar lindero». La revisión muestra superficie, método y precisión disponible. | GPS denegado, batería baja, imagen ausente o salida accidental. Conservar el borrador. Ofrecer dibujo manual, edición de puntos y consulta de la ficha textual del lote. |
| Agenda y labor | Mostrar finca, lote opcional, labor y fecha. Guardar sin conexión. Mantener observaciones opcionales y separar marcar hecha de eliminar. | Si el envío es rechazado, indicar el campo que requiere corrección y conservar el resto. Tras un conflicto, explicar qué cambió y permitir revisar antes de sobrescribir. |
| Compartir | Previsualizar exactamente la vista del colaborador, escoger vencimiento y mostrar «Retirar acceso». Para el colaborador, una página ligera con instrucción, fecha y referencia acordada. | Tarea sin sincronizar, enlace vencido o revocado. Explicar cuándo podrá compartirse. Al abrir un enlace inválido, mostrar una respuesta neutra y cómo pedir uno nuevo al productor. |
| Costos y cosechas | Cantidad y unidad juntas. Mostrar moneda, fecha, ciclo y destino. En el resumen, separar producción, gastos, venta y cobro según las funciones habilitadas. | Entrada decimal ambigua, unidad no convertible o precio faltante. Mostrar el valor interpretado antes de guardar y permitir corregir sin rehacer la captura. |
| Perfil, ayuda y administración | En el móvil, mostrar cuenta activa, pendientes, ayuda y baja. En la web interna, presentar caso, alcance, vencimiento y confirmación al conceder acceso o retirar una ficha. | Al cerrar sesión indicar el destino de los borradores. Si vence el acceso de soporte, retirar datos visibles en la siguiente validación y dejar una vía para solicitar otro caso. |

**Vocabulario del guardado.** Usar «Guardado en este teléfono» tras confirmar la escritura local, «Pendiente de envío» mientras está en cola, «Guardado en el servidor» al recibir confirmación y «Requiere revisión» cuando el productor debe actuar. Una barra de cobertura informa sobre red. El estado de cada labor proviene de su operación. Probar con productores si comprenden en qué momento podrían recuperar el dato desde otro teléfono.

**Sistema visual mínimo.** Definir tokens de color y tipografía, espaciado, campos, botones, mensajes de error y estados de foco. En mapa, combinar trazo, relleno, leyenda y texto para distinguir finca, lote y borrador incluso sobre imágenes claras u oscuras. Asignar al mismo icono y texto siempre el mismo estado. Usar controles amplios operables con una mano, reservar una acción principal por paso y permitir ampliar la letra con el sistema. Medir contraste también sobre el mapa y bajo sol real.

**Accesibilidad verificable.** Para la web pública y administrativa, usar WCAG 2.2 AA como objetivo. Comprobar contraste de texto normal de al menos 4,5:1 y de texto grande de 3:1, navegación completa por teclado, foco visible, etiquetas persistentes, anuncio de errores y alternativa a arrastrar puntos. En Android, adoptar 48 × 48 dp como objetivo táctil. En iOS, probar tamaño dinámico y VoiceOver. Cubrir TalkBack, texto ampliado, orientación y registros sin depender de color. Incluir entrada alternativa de vértices y verificación de un lote por nombre/superficie cuando la tarea no exija ver el mapa. [W3C · WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Android · objetivos táctiles](https://developer.android.com/codelabs/starting-android-accessibility)

**Estudio de campo.** Propuesta para una primera ronda: cinco productores con distintas edades, experiencia digital y calidad de conectividad. Observarlos en equipos reales realizando cuatro ejercicios sin guía: crear finca, registrar labor sin señal, identificar si llegó al servidor y revocar un QR. Anotar errores críticos, tiempo, necesidad de ayuda y frase usada para interpretar los estados. Meta exploratoria: al menos cuatro de cinco completan los recorridos y todos reconocen un guardado pendiente. Una confusión que exponga datos o pierda trabajo obliga a corregir y repetir ese recorrido. La muestra detecta problemas de uso y se amplía antes de generalizar resultados.

## 6. Seguridad, privacidad y auditoría

**Datos que salen del teléfono.** Inventariar también lo que revelan los servicios auxiliares. Una consulta de clima puede usar una localidad o coordenada de precisión reducida. Las peticiones de teselas revelan al proveedor la zona visualizada. Registrar esta finalidad y comprobar el tráfico del teléfono con datos ficticios. En dispositivos compartidos, mostrar por defecto recordatorios discretos en la pantalla bloqueada. La apertura automática de una vista previa de mensajería tampoco debe contar como confirmación de lectura por el colaborador.

**Identidad y autorización.** Aplicar privilegios mínimos por defecto y permisos de fila y columna en todo recurso expuesto. Cubrir lecturas, altas, ediciones, archivados y operaciones en lote, con comprobación tanto del estado anterior como del nuevo. Derivar el actor de su sesión. Probar propietarios, otros productores, visitante QR, soporte con caso vencido y servicios de sincronización. El permiso privilegiado se revalida en servidor. Guardar secretos por entorno, rotarlos y verificar que claves de administración quedan fuera de compilaciones, analítica y mapas de código fuente. [Supabase · RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

**Concesiones QR y archivos.** El diseño vigente usa enlace con secreto en fragmento y ruta fija. La vista envía el secreto para validación, recibe los campos elegidos y mantiene el resultado sin caché compartida. Definir el comportamiento al refrescar la página tras retirar el fragmento. La validez se comprueba en cada nueva lectura para tarea, finca, lote y vigencia. La revocación requiere red y afecta a futuras consultas. Para documentos, usar almacenamiento privado, límites de tamaño y tipo, validación de contenido y acceso temporal. Si se aceptan cargas del público, disponer de cuarentena y manejo seguro antes de habilitar vistas previas. Registrar un identificador interno del recurso en la auditoría.

**Operación del acceso privilegiado.** S11–19 propone MFA, aprobaciones separadas y acceso excepcional de soporte por caso. Falta decidir la provisión de los primeros administradores, recuperación tras pérdida de su segundo factor y cómo se revisa un acceso de emergencia. Designar titulares y suplentes, establecer duración máxima y probar pérdida de un administrador con datos ficticios. Cada acción debe identificar al operador real. El acceso excepcional no concede capacidad de publicar fichas.

**Logs y privacidad.** Mantener los cuatro canales de S28–37 y la transacción de auditoría para cambios críticos. Para un rechazo usar el canal que observa la decisión. Revisar también pasarela, proxy, informes de caídas y exportaciones: el filtrado aplicado por la app sólo cubre su propia salida. Ejecutar pruebas con marcadores ficticios para token, teléfono, coordenadas y notas. Medir quién puede leer, exportar y depurar registros. Los valores actuales de 30 días, 90 días y 12 meses son supuestos de dimensionamiento. Validarlos con privacidad, capacidad contractual, restauración y eliminación verificable. [OWASP · Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

**Protección de datos en RD y distribución.** Completar un inventario que asigne a cada dato finalidad, visibilidad, proveedor, región de tratamiento, conservación y mecanismo de corrección o baja. Revisar con asesoría local la aplicación de la Ley 172-13 y el aviso al productor. Si se distribuye una app que crea cuentas, diseñar desde el alta la vía de eliminación que corresponda a cada tienda, incluida la solicitud web en Google Play. Definir cómo se revalida la identidad, se procesan datos de finca y se reaplican bajas sobre copias restauradas. Contrastar los formularios de privacidad de las tiendas con el tráfico real de cada SDK. [Ley dominicana 172-13](https://www.sb.gob.do/regulacion/leyes/ley-no-172-13-proteccion-de-los-datos/) · [Apple · eliminación de cuentas](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [Google Play · eliminación de cuentas](https://support.google.com/googleplay/android-developer/answer/13327111)

## 7. Contenido agronómico y fases posteriores

**Primera ficha.** Elegir un cultivo y una zona. Registrar variedad si procede, etapa, suelo y fecha del análisis disponible, riego, unidad y base de aplicación, fuente, límites de uso, vigencia y responsable profesional. Una ficha incompleta queda en borrador. Conservar la versión que vio el productor y la labor a la que se aplicó. Si se retira una ficha, impedir nuevas asignaciones en línea y, en el móvil, restringir su uso cuando caduque la autorización de uso offline acordada con el agrónomo. Al reconectar, la retirada llega con identificación de las labores afectadas. Probar que una labor histórica sigue siendo interpretable.

**Insumos, formación y exportación.** Mantener distintos los materiales educativos, el catálogo comercial y las pautas aprobadas. Para protección vegetal, el profesional revisa el registro, uso autorizado, etiqueta, protección y plazos aplicables. Registrar el lote de insumo cuando se requiera trazabilidad. Un curso de pago puede enseñar a documentar origen, labores, cosecha, empaque y despacho. La decisión de exportar requiere los requisitos del producto y país de destino y las verificaciones oficiales aplicables. [Ministerio de Agricultura · registro de plaguicidas](https://agricultura.gob.do/servicios/registro-de-productos-comerciales-de-plaguicidas-agricolas/) · [Ministerio de Agricultura · exportación vegetal](https://agricultura.gob.do/servicios/informacion-sobre-procedimientos-para-la-exportacion-de-productos-y-sub-productos-de-origen-vegetal/)

| Fases posteriores | Condición para invertir | Prueba que justifica ampliar |
|---|---|---|
| Suplidores y compradores | Validar en una zona disponibilidad real, unidades, calidad, fecha, entrega y quién atiende reclamos. Definir alcance y vigencia de la acreditación visible. | Una oferta permite cotizar. Si se incorpora reserva, dos pedidos simultáneos no consumen la misma existencia. Cancelar devuelve disponibilidad una sola vez. |
| Formación de pago | Definir temario, competencia evaluada, instructor, costo, reembolso y soporte. | Un productor puede demostrar la competencia ofrecida y distinguir la constancia de curso de una certificación de producto. |
| Tierras y sensor | Separar el lindero operativo de una mensura o de una acreditación de titularidad. Verificar mandato y documentos de quien anuncia. Comparar sensor y móvil sobre referencias acordadas. | El anuncio identifica alcance y vigencia de lo revisado sin publicar títulos ni coordenadas privadas. El sensor supera el umbral de utilidad y costo aceptado por el equipo. |
| Ganadería | Crear un dominio y revisión veterinaria propios si el piloto identifica demanda. Especie, animal o grupo, explotación, eventos y retiro aplicable requieren trazabilidad específica. | Un veterinario habilitado valida el modelo y una historia de eventos por animal o grupo antes de ofrecer recomendaciones. |

## 8. Operación, capacidad y recuperación

**Entornos y entrega.** Separar desarrollo, preproducción y producción en credenciales, bases, almacenamiento, mapas y canales EAS. Mantener control de versiones, dependencias fijadas, revisión de cambios y compilación reproducible. La integración continua debe verificar tipos, reglas de dominio, migraciones desde vacío y desde la versión anterior, permisos y recorridos críticos. Escanear dependencias y secretos y asignar responsable a los hallazgos. Firmar y proteger el acceso a los canales de distribución.

**Versiones móviles y migraciones.** Un teléfono puede reconectar con SQLite y operaciones de la versión anterior. Añadir campos y contratos de forma compatible, desplegar lectores compatibles, migrar datos y retirar el formato antiguo una vez medida su desaparición. Ensayar instalación nueva, actualización con cola pendiente y retorno a una versión compatible. Una actualización OTA debe compartir el runtime nativo adecuado. Para errores de esquema preparar una migración correctiva que preserve escrituras ya aceptadas. [Expo · versiones de runtime](https://docs.expo.dev/eas-update/runtime-versions/)

**Copias y recuperación.** Asignar responsables separados para copia y comprobación. Respaldar base, objetos de Storage, configuración de autorización y sincronización, y prever la recuperación segura de claves. El respaldo de base de Supabase incluye metadatos de Storage; los archivos necesitan su propia estrategia. Restaurar en aislamiento y conciliar finca, adjunto y permisos. Reaplicar bajas, revocaciones y fichas retiradas anteriores a la reapertura. Medir pérdida máxima de datos ya confirmados (RPO) y tiempo de restablecimiento (RTO). El trabajo que sólo estaba en un teléfono requiere un procedimiento distinto. Acordar ambos objetivos con negocio antes de captar datos. [Supabase · alcance de las copias](https://supabase.com/docs/guides/platform/backups)

**Rendimiento y costo.** Crear un conjunto de carga basado en la cohorte prevista, fincas por productor, vértices por lindero, labores por jornada y días máximos sin señal. Incluir reconexión simultánea al final de la jornada. Registrar el dispositivo, la señal, el tamaño de descarga, p50/p95 de guardado local y de conciliación, fallos y memoria. Objetivos exploratorios: confirmación local p95 de 1 segundo en el equipo mínimo acordado, y 20 operaciones válidas conciliadas en 2 minutos tras recuperar una conexión estable de prueba. Ajustar con datos reales. Medir costo mensual por productor activo incluyendo SMS, mapas, sincronización, almacenamiento, transferencia, copias, soporte y revisión profesional. Alertar por consumo diario y probar el comportamiento al agotar una cuota.

**Guardia y decisión de pausa.** Seguridad investiga exposición, operaciones investiga restauración/colas y dirección técnica atiende fichas. Establecer contacto titular y suplente, canal de escalamiento, mensajes en español para incidentes y forma de comprobar la recuperación. Ante exposición entre productores, pérdida confirmada de trabajo o una recomendación grave incorrecta, pausar el canal afectado y las altas si corresponde. Preservar borradores locales. Ensayar suspensión de QR, publicación agronómica o actualizaciones por separado y registrar quién puede reabrir cada función.

## 9. Matriz de verificación

Todos los casos están pendientes de ejecución en el producto. Usar datos ficticios, identificar la versión de app, migración y reglas de descarga y conservar evidencia depurada. Automatizar invariantes y recorridos repetibles. Reservar trabajo de campo para precisión, usabilidad, batería y condiciones físicas.

| Caso | Escenario | Resultado exigido y evidencia |
|---|---|---|
| V01 · Aislamiento | Dos productores y dos fincas. Misma persona alterna entre cuentas en un equipo. Incluir API, descarga, cola y documentos. | Cada cuenta sólo ve sus datos. Un registro hijo queda en la finca correcta. Una sesión saliente no puede atribuir su trabajo al siguiente usuario. Guardar resultados por canal. |
| V02 · Jornada offline | Registrar 20 operaciones dependientes y volver a abrir la app sin señal. Incluir disco lleno, cierre antes/después del guardado local, pérdida del acuse y un rechazo definitivo. | Cada guardado confirmado localmente sobrevive al reinicio y cada operación válida llega una vez. Las pendientes quedan identificadas y una inválida no bloquea trabajos independientes. Conciliar identificadores y versiones. |
| V03 · Concurrencia y auditoría | Dos dispositivos corrigen el mismo costo. Simular indisponibilidad de la auditoría antes de confirmar y reenvío después de confirmar. | Un conflicto conserva ambas intenciones. Cada cambio aceptado tiene un único evento. Una transacción incompleta mantiene la versión previa y permite reintento. |
| V04 · Ciclo de cuenta | Alta interrumpida, recuperación, cambio de teléfono, revocación de rol y baja con finca activa, QR y dispositivo atrasado. Incluir soporte temporal. | Un único perfil, permisos internos revocados en la próxima acción en línea, acceso de soporte trazable y solicitud de baja reconciliada. Las operaciones antiguas no reactivan datos retirados. |
| V05 · Mapa | Parcela de referencia, lote con borde compartido, polígono que se cruza, GPS denegado y mapa sin imágenes. Editar la finca con lotes existentes. | Se aceptan las relaciones acordadas y se explican los rechazos. Se conserva el borrador. Área y conversión coinciden dentro de la tolerancia de campo aprobada. |
| V06 · QR y logs | Emitir, reenviar, refrescar, revocar y archivar la finca. Examinar la vista previa al compartir y los registros con marcadores ficticios. | Las nuevas consultas reciben sólo los campos autorizados mientras la concesión esté vigente. Cero apariciones de marcadores sensibles en los canales estudiados. Guardar evidencia por proveedor. |
| V07 · Agronomía | Aprobar versión A, editar borrador B, retirar A con un teléfono sin señal y reconectarlo. | El historial identifica lo utilizado. Cada nueva asignación respeta vigencia, retiro y autorización offline. La revisión identifica al profesional y a la versión. |
| V08 · Economía | Repetir el ejemplo de 100 cajas, dos ciclos, costo general, merma, cambio de presentación y cosecha sin precio. | Conciliación por ciclo y unidad. «Sin valorar» conserva la cantidad física. Ninguna venta ni cobro aparece al registrar exclusivamente una cosecha. |
| V09 · UX y accesibilidad | Probar las cuatro tareas de campo, teclado en la web y lector de pantalla en las plataformas habilitadas. Incluir zoom/texto ampliado y flujo sin mapa utilizable. | Informe por tarea y participante anonimizado, barreras reproducibles y evidencia de repetición tras corregir. Comprensión de «pendiente» y de la revocación del QR. |
| V10 · Recuperación | Restaurar base y archivos en aislamiento a una fecha anterior a una revocación y a una baja. Medir tiempo y registros afectados. | Se recuperan adjuntos, permisos y trazabilidad. Antes de reconectar se reaplican restricciones vigentes. RPO y RTO quedan medidos frente a objetivos aprobados. |
| V11 · Entrega de versiones | Actualizar con cola pendiente, sincronizar desde la versión anterior y ensayar retirada de una actualización incompatible con el binario. | Se conservan cola y datos. El despliegue gradual puede detenerse. La recuperación mantiene lecturas y las escrituras aceptadas. |
| V12 · Capacidad y operación | Reconexiones simultáneas, interrupción de un proveedor, exceso de cuota, fallo de notificación y ausencia de señal periódica del colector. | Medir percentiles, costo y retraso de réplica. Alerta al titular, continuidad de captura local y recuperación confirmada por una operación de prueba. |

## 10. Secuencia de entrega

| Hito y dependencia | Qué se entrega | Quién acepta y con qué evidencia |
|---|---|---|
| 0 · Bases del piloto | Definir zona, cultivo, dispositivos, tareas esenciales y alcance de acceso offline. Fijar costo admisible, tolerancia de área y objetivos de recuperación. Registrar qué parámetros siguen provisionales. | Producto, referentes de campo, agrónomo y operaciones entregan una hoja de decisiones. |
| 1 · Primer recorrido privado | Identidad, perfil, una finca, primera migración, permisos, auditoría y copia local. Evaluar el stack con datos ficticios. | Backend, móvil y QA reproducen V01 y la parte inicial de V02 y V04 en una compilación identificable. |
| 2 · Jornada recuperable | Lotes, agenda privada, cola persistente, conflictos, geometría y estados de UX. En paralelo, preparar copias y controles de privacidad. | Producto y QA cierran V02, V03, V04 y V05 para las funciones desplegadas. Guardan resultados de restauración V10 antes del primer dato real. |
| 3 · Piloto por invitación | Un grupo pequeño usa sólo las funciones que pasaron sus pruebas. Capacitar soporte y observar el trabajo de campo. | Producto y operaciones revisan V09 y las incidencias por cohorte. Se puede pilotear una agenda privada mientras se verifican QR, costos o fichas. |
| 4 · Habilitación por función | Activar QR tras V06, contenido técnico tras V07 e indicadores económicos tras V08. Verificar dependencias y publicación gradual. | Responsable de cada función firma la aceptación y sabe suspenderla de manera independiente. |
| 5 · Apertura pública | Compatibilidad con clientes anteriores, políticas de tiendas, límites de gasto, guardia y simulacro de recuperación. Cerrar incidencias que puedan exponer datos, perder trabajo o publicar una pauta incorrecta. | Producto, seguridad, operaciones y agronomía cuando aplique registran decisión, evidencia V01–V12 aplicable, riesgos residuales, fecha y cohorte. |

**Preguntas pendientes para dirección.** ¿Quién gestiona una finca cuando cambia de arrendatario? ¿Cuánto tiempo puede un teléfono compartido abrir datos privados sin conexión? ¿Qué precisión cambia una decisión agrícola? ¿Quién costea los mapas offline y la revisión profesional? ¿Qué saldo se muestra cuando hay gastos generales sin distribuir? ¿Quién puede detener el lanzamiento y quién puede reabrirlo? Resolverlas durante el hito que dependa de la respuesta. El piloto permite medir el resto de los supuestos sin comprar hardware ni comprometer fechas públicas.

**Formato solicitado del dictamen de Claude.** Una fila por hallazgo con fuente y líneas, gravedad, hito, evidencia disponible, cambio propuesto, responsable y prueba. Adjuntar el modelo revisado y un recorrido de pantalla con estados vacío, cargando, guardado local, sincronizado, rechazado y recuperado. Cerrar con las tres primeras entregas que ejecutaría y el motivo de ese orden.

## Anexos | Textos fuente para revisión independiente

Las copias siguientes reproducen el texto de los dos documentos vigentes en la carpeta revisada. Para localizar la evidencia, contar desde el encabezado de cada original como línea 1. Los enlaces relativos que aparecen en las copias corresponden a sus ubicaciones en el proyecto.

### Fuente A | certic-agro-estructura.md

SHA-256 del archivo original: `ef19b273a79b1415cd41f84fc15744a2fc3bf30b618167e21cdba97f55bd8f28`.

~~~~text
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

## Base de datos (Supabase)

El siguiente SQL es un boceto de las entidades de producción. La primera migración ejecutable debe incorporar permisos, restricciones y auditoría en la misma entrega.

- El móvil genera los identificadores de las entidades que crea sin señal. El servidor asigna los identificadores de auditoría y confirma la identidad de quien escribe.
- Los datos operativos llevan fechas de creación, modificación y archivado. Los catálogos se distribuyen por versión y estado de publicación.
- El polígono se guarda como **GeoJSON (`jsonb`)** porque eso sincroniza bien con SQLite. Un trigger lo convierte a `geography` de PostGIS en el servidor para las consultas espaciales.
- La seguridad por fila (RLS), los permisos por columna y las relaciones entre finca, lote y tarea se comprueban en el servidor. Los permisos de los archivos privados y los filtros de descarga del móvil cubren sus respectivos canales.

```sql
create extension if not exists postgis;

create type tipo_tarea as enum ('abono','fertilizacion','fumigacion','riego','deshierbe','corte','siembra','cosecha','otro');
create type estado_tarea as enum ('pendiente','en_proceso','hecha');
create type categoria_costo as enum ('insumo','mano_obra','transporte','maquinaria','otro');

create table perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null,
  telefono text,
  provincia text,
  municipio text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table cultivos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique          -- banano, arroz, plátano, etc.
);

create table fincas (
  id uuid primary key,
  productor_id uuid not null references perfiles(id),
  nombre text not null,
  cultivo_id uuid references cultivos(id),
  poligono jsonb not null,             -- GeoJSON Polygon
  geom geography(Polygon,4326),        -- llenado por trigger
  area_m2 numeric not null,
  area_tareas numeric generated always as (area_m2 / 628.86) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table lotes (
  id uuid primary key,
  finca_id uuid not null references fincas(id),
  nombre text not null,
  cultivo_id uuid references cultivos(id),
  poligono jsonb not null,
  geom geography(Polygon,4326),
  area_m2 numeric not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table tareas (
  id uuid primary key,
  finca_id uuid not null references fincas(id),
  lote_id uuid references lotes(id),
  tipo tipo_tarea not null,
  titulo text not null,
  descripcion text,
  fecha_programada date not null,
  estado estado_tarea not null default 'pendiente',
  asignado_a text,                     -- nombre del colaborador (no necesita cuenta)
  completada_at timestamptz,
  notas text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table costos (
  id uuid primary key,
  finca_id uuid not null references fincas(id),
  lote_id uuid references lotes(id),
  tarea_id uuid references tareas(id),
  categoria categoria_costo not null,
  descripcion text,
  monto numeric(12,2) not null,        -- RD$
  fecha date not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table cosechas (
  id uuid primary key,
  finca_id uuid not null references fincas(id),
  lote_id uuid references lotes(id),
  fecha date not null,
  cantidad numeric not null,
  unidad text not null,                -- quintales, cajas, racimos...
  precio_unitario numeric(12,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table plantillas_nutricion (
  id uuid primary key default gen_random_uuid(),
  cultivo_id uuid not null references cultivos(id),
  etapa text not null,                 -- siembra, crecimiento, floración...
  producto text not null,
  dosis text not null,
  frecuencia text,
  notas text                          -- la aprobación referencia al profesional y a una versión de la ficha
);
```

En la migración, derivar `geom` y `area_m2` del polígono validado y actualizar `updated_at` en el servidor. Exigir que un lote pertenezca a la finca indicada y que los costos sean coherentes con su tarea. Diseñar las asignaciones de permisos, acreditaciones, versiones de fichas, enlaces y eventos según el [modelo de seguridad](docs/seguridad-y-operacion.md#modelo-de-acceso).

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
- Todo en TypeScript.
- Interfaz en español dominicano sencillo, letras grandes, botones grandes (usuarios del campo).
- Moneda RD$, área en tareas primero y m² después.
- Nombres de tablas y campos en español, snake_case.
- Componentes en PascalCase y hooks con `use`.

---

## Orden de construcción

1. **Cuenta y finca privada.** Entregar el alta, los permisos por fila y columna, el registro de cambios sensibles y las pruebas con dos productores ficticios. Comprobar la recuperación y la baja de cuenta con fincas asociadas.
2. **Jornada sin señal.** Dibujar finca y lote, cerrar la app, reconectar, repetir un envío y cambiar de cuenta en el mismo teléfono. Conciliar datos y eventos con el servidor.
3. **Agenda y colaboración.** Entregar la agenda privada, después el enlace revocable. Verificar su caducidad y que ningún registro técnico conserve el token.
4. **Costos y cosechas.** Conciliar importes y unidades por ciclo. Auditar las correcciones de costos.
5. **Plantillas y administración.** Probar borrador, aprobación y retiro por versión. Validar acceso temporal de soporte y revisión independiente de permisos.
6. **Piloto y apertura.** Probar alertas, restauración, depuración de registros y respuesta a incidentes. Evaluar los [criterios de salida](docs/seguridad-y-operacion.md#pruebas-de-salida). Incorporar clima y notificaciones después de validar el recorrido de campo.
~~~~

### Fuente S | docs/seguridad-y-operacion.md

SHA-256 del archivo original: `6db4520b8c6b33e71b07f685d42ff4bacae5782459dd26d8295d5f323c9beed7`.

~~~~text
# CERTIC AGRO | Roles, auditoría y operación

**Estado al 1 de diciembre de 2026.** La revisión inicial encontró un diseño SQL, cuatro nombres de rol y fechas de modificación. En la carpeta revisada no había configuración de captura, archivos de logs, políticas ejecutables ni resultados de pruebas. Esta especificación establece los controles propuestos y la evidencia con la que el equipo podrá verificarlos. Complementa la [arquitectura del proyecto](../certic-agro-estructura.md).

## Modelo de acceso

La cuenta identifica a la persona. El permiso define una acción sobre un recurso y su alcance. Una acreditación expresa qué documento o condición revisó CERTIC AGRO, quién lo revisó y hasta cuándo es válido. Una misma persona podrá producir, vender y comprar con una cuenta. Obtener una acreditación de suplidor nunca concede permisos administrativos.

| Actor | Alcance y operaciones permitidas | Control y responsable |
|---|---|---|
| Productor | Gestiona sus propias fincas, lotes, labores, costos y cosechas. Decide qué tarea comparte y puede retirar el enlace. | El servidor deriva la cuenta de la sesión y comprueba titularidad y pertenencia en cada escritura. El alta crea el perfil de forma idempotente. |
| Colaborador por QR | Lee los campos publicados de una tarea vigente. Puede recibir un enlace reenviado. | El productor concede y revoca la lectura. La apertura del enlace acredita uso de la concesión, sin identificar a la persona que lo abrió. Confirmar labores requerirá identidad y un permiso posterior. |
| Editor de contenido | Prepara versiones de fichas en borrador. | El responsable editorial asigna la tarea. La edición de una ficha publicada produce un borrador nuevo. |
| Agrónomo revisor | Aprueba o retira una versión concreta dentro de su especialidad. | La dirección técnica valida su habilitación. Para el piloto se propone un segundo profesional habilitado cuando el autor sea también el revisor asignado. |
| Soporte | Consulta estado de cuenta, versión y códigos de error para atender un caso. El acceso excepcional a una finca se limita a los campos necesarios, en lectura. | Identidad individual, MFA, número de caso, autorización del productor y vencimiento. Se registran apertura, consulta y cierre. |
| Administrador de accesos | Concede y revoca funciones internas. | MFA y autorización en servidor. Otro administrador habilitado aprueba las altas privilegiadas. Nadie se concede permisos a sí mismo. El alta inicial se documenta durante la provisión del entorno. |
| Responsable de seguridad y auditor | Seguridad atiende alertas. El auditor consulta eventos y revisa los cambios de privilegios y accesos de soporte. | Lectura restringida, exportaciones autorizadas y auditadas. Los roles de aplicación carecen de permisos de edición o borrado del historial. |
| Suplidor y comprador · fase comercial | El suplidor gestiona su catálogo y ofertas. El comprador consulta ofertas publicadas y gestiona sus propias solicitudes. | Verificación documental específica para el suplidor y acceso a pedidos limitado a las partes. Por defecto, las ubicaciones exactas y costos de producción siguen privados. |
| Servicios técnicos | Autenticación, sincronización, emisión de QR y exportación de auditoría tienen identidades técnicas con un propósito concreto. | Ingeniería limita tablas, columnas y operaciones por servicio. Las credenciales privilegiadas permanecen en el servidor. QA usa cuentas ficticias en preproducción. |

### Registros que sustentan los permisos

- **Cuenta y asignaciones.** Mantener el perfil editable separado de las asignaciones de rol. Cada asignación identifica cuenta, permiso o rol, alcance, otorgante, aprobación cuando aplique, vigencia y revocación. El servidor vuelve a comprobar una asignación privilegiada al ejecutar la acción, incluso con una sesión anterior a su retiro.
- **Acreditaciones y fichas.** Guardar sujeto acreditado, tipo, emisor, evidencia privada, revisor, estado y vigencia. Una aprobación agronómica vincula el identificador del profesional con una versión inmutable de la ficha. El catálogo del suplidor y la aprobación técnica tienen responsables distintos.
- **Concesiones QR.** Registrar tarea, creador, campos públicos autorizados, huella del token aleatorio de alta entropía, caducidad y revocación. Usar la ruta fija `/t` con el secreto en el fragmento del enlace. El navegador lo envía al servicio de validación en el cuerpo de una petición HTTPS. Desactivar el registro de ese cuerpo, retirar el fragmento de la barra tras su lectura y evitar analítica de terceros y caché en esta vista. Comprobar también los logs del alojamiento y del proxy.
- **Aplicación de permisos.** Habilitar RLS y permisos mínimos en cada tabla expuesta. Proteger las columnas reservadas y los documentos en almacenamiento privado. PowerSync filtra las descargas por cuenta. El servidor autoriza las subidas usando la identidad vigente. Excluir tablas internas de roles, auditoría, revisiones privadas y concesiones del conjunto que replica al móvil. Separar la cola y la base local por cuenta. [Supabase · seguridad por fila](https://supabase.com/docs/guides/database/postgres/row-level-security) · [PowerSync · autorización de descarga y escritura](https://docs.powersync.com/integrations/supabase/rls-and-sync-streams)

## Qué registrar y quién lo usa

| Registro | Pregunta que responde | Fuente y lectores |
|---|---|---|
| Autenticación | ¿Cuándo se inició o recuperó una sesión o cambió un factor de autenticación? | Supabase Auth para los eventos que efectivamente exponga el entorno. Seguridad y operadores autorizados. Comprobar cobertura de errores y plazo del plan contratado. [Supabase · registros de autenticación](https://supabase.com/docs/guides/auth/audit-logs) |
| Auditoría de negocio | ¿Quién otorgó un permiso, cambió un costo, compartió una tarea o retiró una ficha? | El servidor registra la decisión con el cambio de negocio. Acceso restringido a seguridad y auditoría. El productor puede consultar una vista filtrada de su propia actividad. |
| Seguridad | ¿Qué acción se denegó y qué regla la rechazó? ¿Se usó acceso excepcional o se exportó evidencia? | Servicio que toma la decisión, pasarela o proveedor según el canal. Seguridad investiga. Distinguir denegación conocida, recurso no visible y error técnico. |
| Operación y sincronización | ¿Por qué una labor continúa pendiente tras volver la señal? ¿Falló una restauración? | App, conector y backend aportan versión, operación, duración, reintentos y código de resultado. Ingeniería consulta el detalle filtrado. Soporte ve los campos necesarios para el caso. |

En los logs técnicos, usar `INFO` para hitos normales, `WARN` para degradaciones recuperables y `ERROR` cuando una operación falla y requiere atención. Reservar `DEBUG` para desarrollo o para un diagnóstico temporal autorizado con el mismo filtrado de datos. Una concesión de rol exitosa siempre deja auditoría, con independencia de la severidad técnica.

### Catálogo mínimo de eventos

| Flujo | Eventos o datos que deben quedar | Responsable funcional |
|---|---|---|
| Permisos y soporte | `rol.concedido`, `rol.revocado`, `soporte.acceso_autorizado`, `soporte.consulta`, `soporte.acceso_cerrado`. Incluir alcance, caso y vencimiento cuando correspondan. | Administración de accesos y seguridad |
| Finca y costos | `finca.lindero_actualizado`, `finca.archivada`, `costo.corregido`. Referenciar versión anterior, nueva y motivo tipificado. El detalle económico permanece en el historial privado del costo. | Responsable del producto |
| Enlaces | `qr.emitido`, `qr.revocado` y resultado de validación. Una apertura autorizada referencia el identificador interno de la concesión. Los rechazos desconocidos se cuentan sin guardar el valor recibido. | Producto y seguridad |
| Contenido y acreditación | `ficha.aprobada`, `ficha.retirada`, `acreditacion.resuelta`. Incluir revisor, recurso, versión y resultado. Aplicar la acreditación al incorporar el mercado. | Dirección técnica y responsable de verificación |
| Datos y continuidad | Solicitud y ejecución de exportación o baja, acceso o exportación de auditoría, resultado de copia, restauración y depuración. Asociar caso o autorización y cantidades agregadas. | Privacidad y operaciones |
| Trabajo sin señal | Operación pendiente, reintento y conflicto son estados operativos. La modificación aceptada por el servidor produce el evento de negocio definitivo. | Ingeniería móvil y backend |

### Formato, integridad y privacidad

El evento de auditoría lleva `evento_id`, hora UTC del servidor, tipo, resultado, actor o servicio, recurso e identificador, alcance de finca si aplica y motivo tipificado. Para acciones delegadas conserva al operador real y la autorización utilizada. Un identificador de solicitud permite seguir un intento entre servicios. El identificador de operación se conserva en los reintentos del mismo cambio. La hora que aporta el dispositivo se guarda aparte cuando sea necesaria.

Por ejemplo, al corregir un gasto sin señal, el teléfono guarda una operación pendiente. Si hay dos intentos de envío, operaciones puede ver ambos intentos. El servidor vincula el identificador de operación a la cuenta y al contenido del cambio. Si coinciden, devuelve el resultado previo y conserva un único `costo.corregido`. Si el contenido difiere, devuelve un conflicto. Una denegación se registra en el canal de seguridad que observa la decisión, fuera de la transacción revertida.

Para cambios críticos, insertar el evento de auditoría en la misma transacción que el cambio. Si falla esa inserción, revertir la operación, avisar al usuario y permitir un reintento seguro. Si se usa un colector externo, reenviar desde una cola persistente con deduplicación. Una caída de la telemetría de rendimiento no debe impedir guardar una labor local. Alertar cuando deje de llegar la señal periódica que confirma que el colector sigue activo.

Registrar únicamente campos permitidos. Excluir contraseñas, códigos de un solo uso, tokens, cookies, cabeceras de autorización, URL completas de QR, teléfonos, correos, coordenadas precisas, documentos, notas y cuerpos de peticiones. Aplicar el filtrado también a informes de fallos y trazas del móvil. Revisar qué datos guardan por defecto los proveedores y restringir su acceso en origen. Limitar la longitud de los campos y sanear valores externos antes de escribirlos. [OWASP · registro seguro de eventos](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

### Conservación y acceso

Para dimensionar el piloto se proponen 30 días de operación, 90 días de seguridad y autenticación, y 12 meses de auditoría de negocio. Son plazos de trabajo sujetos a finalidad, revisión de privacidad y capacidad del proveedor. Antes de captar datos reales, registrar el plazo aprobado, el responsable y el destino de cada copia. Aplicar borrado automático por vencimiento, documentar las excepciones por investigación y reanudar la depuración cuando se cierre el caso.

Mantener la auditoría en almacenamiento restringido al servidor, con escritura por inserción y acceso de lectura independiente. Registrar lecturas sensibles y exportaciones en un destino restringido que permita revisar a los propios operadores. Reservar la depuración para una identidad técnica específica. Proteger y probar también copias y exportaciones. El cierre de cuenta debe resolver la titularidad de sus fincas y el destino de los datos y dispositivos pendientes antes de eliminar la identidad.

## Alertas y atención de incidentes

| Señal inicial propuesta para el piloto | Quién recibe el aviso y qué hace |
|---|---|
| Una concesión administrativa sin aprobación o evidencia de acceso entre productores | Seguridad recibe aviso inmediato, suspende el acceso afectado, preserva evidencia restringida y determina el alcance. |
| Diez denegaciones de QR en cinco minutos en un mismo punto de ingreso | Seguridad revisa la tasa y el contexto antes de restringir tráfico. Usar identificadores de corta duración o métricas agregadas. Ajustar el umbral con datos del piloto. |
| Operación pendiente más de 15 minutos **después de recuperar señal**, con la app activa | Ingeniería revisa la cola, la versión y la causa mediante el identificador de operación. Soporte comunica el estado al productor. |
| Fallo al insertar auditoría crítica, restauración fallida o pérdida de dos señales periódicas del colector | Operaciones avisa a seguridad, identifica el intervalo afectado, comprueba la recuperación y documenta las acciones pendientes. |

Quien atiende abre un caso con hora, alcance, responsable y decisiones. Al cerrarlo, conserva la evidencia autorizada, verifica que el servicio volvió a funcionar y anota la corrección preventiva. Designar titular y suplente de la guardia antes de invitar productores.

## Pruebas de salida

Pruebas propuestas para preproducción con datos ficticios. Registrar versión del código y de la migración, configuración de sincronización, actor, resultado esperado y observado, y evidencia sin secretos ni datos personales. Una prueba queda pendiente hasta guardar su resultado.

| Prueba | Criterio de aceptación | Responsable |
|---|---|---|
| Dos productores, un teléfono | Al pasar de A a B, B consulta sólo sus datos en API, base local, cola y archivos. Las operaciones pendientes de A conservan su autor y requieren su sesión para subirse. | QA móvil y backend |
| Concesión y revocación de rol | Un productor puede modificar su nombre. Sólo el flujo autorizado concede un permiso interno. Tras revocarlo, una sesión anterior recibe la denegación en la siguiente acción en línea. Se pueden reconstruir otorgante, aprobador y alcance. | Seguridad |
| Soporte y auditor | Abrir, consultar y cerrar un caso deja evidencia bajo el operador real. Al vencer la autorización, el acceso cesa. El auditor puede revisar la evidencia y carece de permisos para modificarla. | Soporte y seguridad |
| Un costo, dos envíos | Un reintento devuelve el resultado previo. Hay una sola corrección y un solo evento de negocio. Si falla la auditoría, el costo mantiene la versión anterior y el usuario ve que el envío quedó pendiente. | QA de datos |
| Enlace y privacidad | Comprobar lectura válida y rechazo tras vencimiento, revocación o archivado de la finca. Buscar marcadores ficticios de token, teléfono y coordenadas en logs de app, web, proxy, proveedor y exportación. Debe haber cero apariciones en los canales aprobados. | QA web y seguridad |
| Aprobación agronómica | Un borrador es privado. La publicación identifica versión y revisor habilitado. El retiro corta nuevas asignaciones en línea, conserva el historial y se propaga al móvil al reconectar. | Dirección técnica |
| Alertas, purga y recuperación | Con eventos de prueba fechados, verificar aviso al responsable, depuración por plazo y restauración aislada. Antes de reabrir el entorno restaurado, reaplicar vencimientos y bajas y conciliar una muestra de cambios con sus eventos. | Operaciones y privacidad |

La primera entrega que usa cada permiso debe incluir su prueba. Antes del registro público, producto y seguridad revisan los resultados, las excepciones pendientes y las condiciones que obligarían a suspender nuevas altas.
~~~~
