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

## Redundancia física y recuperación

**Diseño de partida.** PostgreSQL tiene un único primario de escritura. Separar la pérdida de un nodo, la corrupción lógica, la pérdida de objetos y la indisponibilidad de la región o de las credenciales. Para el piloto, dimensionar copias y restauración independiente. Contratar alta disponibilidad cuando el tiempo medido de restauración exceda el objetivo aprobado o el impacto operativo lo justifique. Registrar proveedor, plan, región, destinos de copia, derechos de restauración y capacidad real de conmutación antes del primer dato real.

| Activo y autoridad | Copia, aislamiento y uso permitido | Qué reconciliar en el simulacro |
|---|---|---|
| PostgreSQL primario | Copias cifradas y, cuando el plan lo permita y lo requiera el RPO, recuperación a un punto en el tiempo. Custodiar una copia recuperable bajo credenciales de restauración separadas del usuario de la app. Evaluar un dominio de fallo distinto para pérdida regional. | Recuento por finca/ciclo, sumas, incidencias de integridad, recibos de operaciones y eventos hasta el punto confirmado. |
| Réplica de lectura opcional | La replicación asíncrona tiene retraso. Consultar el primario para revocación, acceso de soporte, QR, publicación y lecturas que necesiten ver la escritura reciente. Verificar las funciones de conmutación ofrecidas por el despliegue contratado. | Medir retraso bajo carga y demostrar que la réplica atrasada nunca autoriza una acción. Si falla el primario, los canales sensibles permanecen cerrados hasta recuperar una autoridad consistente. [Supabase · réplicas](https://supabase.com/docs/guides/platform/read-replicas) |
| Storage y adjuntos | Mantener copia o versionado de los objetos y un manifiesto con clave, versión, tamaño y huella de contenido. La copia de PostgreSQL sólo incluye los metadatos de Storage. Registrar subidas incompletas y limpiar objetos sin referencia tras un plazo de gracia. | Verificar el contenido y el permiso de una muestra por finca. Para objetos faltantes, identificar afectados y reparar o marcar el archivo como pendiente antes de exponerlo. [Supabase · copias](https://supabase.com/docs/guides/platform/backups) |
| Bajas, revocaciones y auditoría | Mantener un registro protegido fuera del punto que se restaura, con cambios que invalidan accesos, fichas o cuentas. Controlar lectura, retención, secuencia y lag de esa copia. Custodiar las claves de recuperación separadamente y ensayar el acceso de emergencia. | Reaplicar decisiones posteriores a la copia. Si falta parte del historial, invalidar concesiones y suspender accesos o fichas dudosos hasta revalidarlos. |
| Teléfonos y PowerSync | La SQLite por cuenta es caché de lo confirmado y origen temporal de lo pendiente. La réplica de sincronización se reconstruye desde el primario autorizado; proteger las colas locales durante el cambio. | Comprobar dos cuentas, una cola anterior a la caída y el reenvío de una operación ya aplicada. Si se perdió su recibo al restaurar, conciliar con evidencia independiente antes de aceptar otro envío. |
| Configuración y servicios | Versionar migraciones, RLS, políticas de archivos, ámbitos de réplica, rutas y compilaciones. Custodiar secretos en el gestor correspondiente y probar su recuperación o rotación. Registrar dependencia de Auth, DNS, notificaciones, mapas y credenciales del proveedor. | Comprobar acceso mínimo en API, móvil y web. Una caída de mapas o notificaciones deja disponible la captura local. La caída de Auth detiene primeras sesiones y acciones que requieren revalidación. |

### Simulacro de recuperación

Para dimensionar el calendario, partir de copia completa diaria y registros continuos o incrementales de base y objetos con un intervalo compatible con el RPO aprobado. Vigilar edad del último punto **realmente recuperable**, antigüedad del manifiesto, fallo de copia, capacidad disponible y retraso de réplica. Una copia marcada como completada exige comprobación de lectura. Probar restauración antes de cada salto de entorno y repetirla después de cambios de topología o de retención. Operaciones documenta periodicidad y costo recurrentes del plan seleccionado.

1. Operaciones declara el incidente, anota el instante inicial, detiene las escrituras remotas y conserva las colas en los teléfonos. Seguridad cierra accesos sensibles cuya vigencia no se pueda confirmar.
2. Elegir recuperación desde copia para corrupción/borrado o conmutación si hay un secundario habilitado. Registrar el último commit y el retraso conocido. Antes de habilitar otro escritor, aislar el primario antiguo y comprobar que no puede aceptar escrituras. Volver a incorporarlo como secundario sólo tras resincronización. [PostgreSQL · conmutación](https://www.postgresql.org/docs/current/warm-standby-failover.html)
3. Restaurar en aislamiento base, objetos y configuración de una época compatible. Reconciliar los datos por finca y los recibos con el historial protegido. Para evitar recuperar permisos caducados, reaplicar bajas y revocaciones antes de abrir tráfico.
4. Ejecutar pruebas de humo con dos cuentas, una finca, una labor pendiente, una corrección reenviada, un archivo privado y un enlace retirado. Si falla una comprobación crítica, mantener cerrado el canal y documentar el alcance.
5. Abrir primero a una cohorte controlada. Registrar el **RPO observado** como intervalo de datos confirmados en riesgo respecto al punto recuperable, y el **RTO observado** desde la interrupción hasta la operación segura comprobada. Anotar también hechos perdidos o reconciliados y la evidencia del retorno a un solo primario.

Para dimensionar el entorno se proponen como hipótesis de piloto RPO de 1 hora y RTO de 8 horas para datos ya confirmados, incluyendo archivos publicados. Producto y operaciones aprueban objetivos, costo y estrategia antes de usar datos reales. El alta pública requiere mediciones en simulacro con el volumen esperado. Las réplicas copian también errores lógicos. Las copias anteriores y las pruebas de restauración cubren ese fallo.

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
