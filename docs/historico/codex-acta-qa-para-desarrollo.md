# CERTIC AGRO | Acta de QA previa a desarrollo

**1 de diciembre de 2026 · Fase 1, productor dominicano.** QA recomienda entregar la arquitectura a desarrollo para trabajar con datos ficticios. Se cerraron vacíos del diseño en pertenencia, ciclos, unidades, guardado offline, acceso, experiencia de campo y recuperación. La aceptación del piloto y de producción queda en manos de los responsables cuando presenten las evidencias descritas aquí.

## Qué recibe desarrollo

| Entregable | Uso |
|---|---|
| [Arquitectura vigente](../certic-agro-estructura.md) | Fuente de requisitos funcionales, entidades, restricciones, estados de interfaz y secuencia de entrega. |
| [Roles, auditoría y operación](seguridad-y-operacion.md) | Fuente de autorización, privacidad, alertas y continuidad del sistema. |
| [Ensayo relacional reproducible](../qa/contrato-relacional.sql) | Ejemplo ejecutado en PostgreSQL. Usa tablas temporales, claves enteras de ejemplo y datos ficticios. La migración real debe usar los identificadores, permisos y geometrías del diseño. |
| [Revisión crítica anterior](revision-de-produccion-para-claude.md) | Conserva las recomendaciones iniciales y sus dos fuentes originales. Sus números de línea describen aquella versión. |

La revisión cubrió los siete puntos de alcance, las plataformas móvil/web, las doce familias de pruebas del informe anterior y las fases comerciales diferidas. En el espacio revisado no se encontraron aplicación ejecutable, migración de producto, entorno conectado, logs operativos ni resultados de campo. Las pruebas del SQL temporal se informan por separado.

## Defectos de diseño resueltos antes de la entrega

| Hallazgo y consecuencia | Resolución que debe implementar desarrollo | Cómo se comprueba |
|---|---|---|
| Una fila de costo podía indicar finca, lote y tarea incompatibles. Una suma por jerarquía podía incluirla varias veces. | Un solo destino obligatorio por hecho. Ascendencia obtenida por FK y una vista de lectura. Cambios de alcance se autorizan explícitamente en servidor. | R01–R06, R08. Complementar con V01 y V13 sobre la migración. |
| Cultivo en finca y lote repetía información y perdía rotaciones. Faltaba la entidad prometida por los informes. | Ciclo con cultivo y un único destino. Dos ciclos pueden compartir lote. La cosecha sin ciclo mantiene identidad al clasificarse. | R03, R07, R12 y V08. |
| GeoJSON, geometría y áreas podían divergir entre sí. Una edición posterior podía cambiar indicadores históricos. | Una geometría por revisión, intercambio GeoJSON, área derivada y redondeo al mostrar. Mantener la superficie efectiva del ciclo con su procedencia. | V05 y V13 en PostGIS. |
| El teléfono, la provincia y el estado de verificación podían duplicar información de otras fuentes. | Contacto verificado en Auth, perfil de negocio propio y provincia derivable del municipio. Acreditaciones con emisor, evidencia y vigencia independientes. | V04 y V13. |
| Una escritura repetida o una auditoría parcial podía duplicar o dejar sin explicación un gasto. | Clave de operación por cuenta, huella del contenido, revisión esperada y transacción que incluye el evento. | R13–R16. En V03 probar reenvío, pérdida del acuse y concurrencia real. |
| El historial previo mezclaba el boceto SQL, políticas propuestas y controles verificados. | El documento de arquitectura es normativo. Las fuentes anteriores siguen identificadas por corte. Esta acta separa especificación, ensayo aislado y verificación de producto. | Revisar referencias y repetir el ensayo contra cada versión candidata. |
| La restauración podía perder archivos o volver a habilitar accesos retirados. | Copia de objetos y manifiesto además de la base. Reaplicar bajas y revocaciones desde evidencia independiente, verificar un solo escritor y reabrir por cohorte. | V10 y V14 con objetivos de recuperación aprobados. |

## Resultado del ensayo relacional

**16 de 16 casos aprobados en PostgreSQL 18.6** en modo local, sin conexiones de red, dentro de una transacción que terminó en `ROLLBACK`. La fuente reproducible incluye las entradas, las restricciones esperadas y una salida por caso. En una base PostgreSQL de pruebas, ejecutar el archivo completo con `psql -X -v ON_ERROR_STOP=1 -d certic_qa -f qa/contrato-relacional.sql` desde la raíz del proyecto. Sustituir `certic_qa` por la base de pruebas disponible. La última consulta debe devolver 16.

| Casos | Hecho observado |
|---|---|
| R01–R03 | Cinco gastos produjeron cinco filas distintas. Sus importes conciliaron en 1.000 y 500 para las dos fincas. Dos ciclos del mismo lote conservaron su identidad. |
| R04–R09 | PostgreSQL rechazó costo sin destino, dos destinos, FK inexistente, ciclo con fechas invertidas, tarea con doble destino y gasto ordinario negativo. Se verificó la clase de error. |
| R10–R12 | Se rechazaron cantidades indeterminadas e infinitas. Asignar la cosecha al ciclo conservó una sola fila, el identificador 40 y la cantidad 100. |
| R13–R16 | Una cuenta no pudo repetir su clave de operación. Otra cuenta pudo usar el mismo número. Se rechazó el evento de negocio duplicado y una FK de auditoría fallida revirtió el cambio de importe de la misma subtransacción. |

**Repetición y control negativo.** Una segunda ejecución íntegra también devolvió 16 resultados. En una copia temporal del ensayo se cambió deliberadamente el total esperado de la primera finca de 1.000 a 999. R02 detectó la diferencia. El archivo entregado conserva el total correcto.

**Alcance del resultado.** El ensayo demuestra comportamiento de las restricciones y transacciones del modelo reducido. Las políticas RLS, las geometrías, el servicio de reenvío, las actualizaciones concurrentes, la réplica, los respaldos y la interfaz requieren pruebas contra sus implementaciones. QA debe sustituir las tablas temporales por la migración real en la integración continua y mantener estas mismas expectativas.

## Matriz completa de aceptación

**Todos los casos V están pendientes en el producto.** Las primeras doce filas mantienen los identificadores del informe previo y las tres últimas amplían la cobertura. Cada responsable debe conservar compilación, migración, reglas de réplica, datos de prueba, canales, resultado y evidencia depurada. Un ensayo parcial R aporta evidencia de diseño a V, sin cerrarlo.

| Caso e hito | Cobertura y condición medible | Responsable y evidencia |
|---|---|---|
| V01 · Antes del primer dato real | Dos productores, dos fincas y un teléfono compartido. Cada uno sólo accede a sus datos por API, Storage, SQLite y descargas; B no puede ver, subir ni descartar la cola de A. Incluir alta, lectura, edición, archivado y cambio de destino. | Seguridad y móvil. Matriz actor × operación × canal y conciliación de archivos. |
| V02 · Antes del primer dato real | Registrar 20 operaciones offline en orden padre/hijo. Simular disco lleno, reinicio antes/después del commit, pérdida del acuse y rechazo definitivo. Cero guardados confirmados localmente perdidos, cero duplicados y explicación visible de cada pendiente. | Móvil y QA. Inventario local y servidor antes/después, con IDs y revisiones. |
| V03 · Primer cambio sensible | Dos equipos editan el mismo importe y el mismo lindero. El conflicto conserva ambas intenciones. Una repetición con contenido distinto no se aplica. Al fallar auditoría, el importe confirmado permanece intacto. | Backend y QA. Dos sesiones concurrentes, recibos y eventos conciliados. |
| V04 · Cuentas y privilegios | Alta repetida, contacto verificado, recuperación, MFA, revocación con sesión vigente, soporte temporal y baja con finca/archivos abiertos. Cero privilegios concedidos desde el perfil y cero reaperturas por un teléfono atrasado. | Identidad, seguridad y privacidad. Registro depurado de concesión, retiro, rechazo y baja. |
| V05 · Primer lindero usado | Dibujar, caminar, pausar y corregir; borde compartido admitido, solape interior rechazado, figura inválida y lote exterior rechazados. Editar finca con lotes existentes. Sin GPS o teselas se conserva el borrador. | Geomática y campo. Superficie de referencia, tolerancia firmada y error medido en ambos terrenos de prueba. |
| V06 · Antes de activar QR | Vista previa idéntica a los campos publicados. Probar lectura válida, recarga, vencimiento, revocación y archivado de tarea/lote/finca. Cero marcadores de token, teléfono, coordenadas o notas en los registros técnicos propios y canales contratados revisados. | Web y seguridad. Evidencia por app, proxy, alojamiento y proveedor. |
| V07 · Antes de publicar fichas | Borrador privado, aprobación por profesional habilitado, versión inmutable, retirada y consulta histórica. Durante el piloto, las asignaciones nuevas se validan en línea; el móvil identifica como histórica una ficha guardada anteriormente. | Dirección técnica agropecuaria. Expediente ficticio de ficha y recorrido en dos equipos. |
| V08 · Antes del informe económico | 100 cajas cosechadas, 60 vendidas a RD$500 y 40 cobradas dan 40 en existencia, RD$30.000 vendidos, RD$20.000 cobrados y RD$10.000 pendientes sin mermas. En fase 1 mostrar cosecha, gasto y valor estimado disponibles. El escenario completo se ejecuta al añadir ventas/cobros. Probar precio ausente, dos presentaciones y gastos sin distribuir. | Producto y datos. Conciliación manual por finca/ciclo, unidad y fecha. |
| V09 · Prueba en campo | Crear finca, registrar labor sin señal, explicar el guardado y retirar un enlace cuando esa función esté habilitada. Letra ampliada, teclado, lector de pantalla y uso bajo sol. Meta exploratoria con cinco productores: al menos cuatro completan cada recorrido sin ayuda y los cinco distinguen el pendiente. | Diseño y QA. Resultados por tarea y corrección verificada de toda barrera que cause pérdida o exposición. |
| V10 · Antes del primer dato real | Recuperar una finca, sus archivos y autorizaciones desde un punto anterior a una baja. Integridad de la muestra, cero accesos resucitados y tiempos reales dentro del RPO/RTO aprobados. Incluir la purga de registros vencidos tras restauración. | Operaciones y privacidad. Manifiesto, huellas, cronología y acta del simulacro. |
| V11 · Antes de distribuir cambios | Migrar desde vacío y versión previa, incluyendo SQLite con pendientes. Detener un despliegue gradual y volver a una versión compatible con el runtime. Conservar datos, permisos y cola. | Ingeniería de entrega. Versiones, CI y ensayo de reversión. |
| V12 · Antes de ampliar cohorte | Reconexión simultánea, cuota agotada, caída de mapa/clima/mensajería y ausencia de señal periódica de logs. Medir p95 de guardado local y tiempo para 20 operaciones. Objetivos de referencia: 1 segundo y 2 minutos respectivamente, con dispositivo y red definidos. | Operaciones y producto. Percentiles, límites, alerta recibida, gasto por productor activo y recuperación. |
| V13 · Antes de aceptar la migración | Crear, editar, clasificar, archivar y reconstruir la proyección. Comparar filas, pertenencia y sumas por finca y ciclo. Reconstruir GeoJSON y área desde la misma revisión. Cero filas huérfanas, diferencias de acceso o costos repetidos. | Datos y QA. Consultas de conciliación, restricciones y plan con RLS activa. |
| V14 · Antes de anunciar disponibilidad | Caída de primario y réplica atrasada si existe. Mantener un solo escritor, restringir accesos sensibles, recuperar desde copia si no hay conmutación contratada y reconciliar colas. Incluir pérdida de acceso a las credenciales principales. | Operaciones y seguridad. Cronología de caída/recuperación, punto seguro, diferencia de datos e identificación del nuevo primario. |
| V15 · Antes de activar proveedores o mercado | Verificar avisos de privacidad y baja en los canales de distribución, licencias de imágenes y clima, atribución, ubicación enviada, costos y soporte. Para catálogo/pedidos, limitar acceso a las partes y conciliar existencias al reservar/cancelar. | Producto, privacidad y comercial. Condiciones vigentes, titular del costo y ensayo de cada flujo habilitado. |

## Decisiones de negocio y umbrales

| Decisión | Base para que desarrollo avance | Quién aprueba y cuándo |
|---|---|---|
| Acceso offline y deduplicación | Probar en entorno ficticio 72 horas de acceso local desde la última revalidación y 30 días de reintentos automáticos como parámetros configurables. Conservar recibos y marcas de borrado al menos durante esa ventana, con margen de propagación. Tras vencer el acceso, bloquear lectura local hasta revalidar. Conservar los pendientes protegidos para recuperación asistida. | Seguridad y producto verifican necesidades rurales antes del piloto. |
| Precisión y superficie | Usar tareas de terreno y m². Medir al menos una parcela de referencia bajo cielo abierto y otra con arbolado, con más de una pasada. Recoger error absoluto, relativo, tiempo y batería. La tolerancia depende del propósito de gestión. | Productor referente y agrimensor fijan tolerancia antes de aceptar el mapa operativo. |
| Topología y costo | Hipótesis de RPO de 1 hora y RTO de 8 horas para datos confirmados y archivos. Comparar restauración con topología redundante, alcance regional, retraso y costo. Si no se puede cumplir, cambiar la solución o renegociar el objetivo antes de captar datos. | Dirección y operaciones aprueban costo, objetivos y guardia antes del piloto real. |
| Registro y continuidad de personal | Definir quién puede habilitar al primer administrador, recuperar su segundo factor y revisar el acceso de emergencia. Requerir identidades individuales, aprobación independiente, expiración y registro del uso. | Seguridad nombra titulares y suplentes antes de operaciones privilegiadas reales. |
| Agronomía y contabilidad | Elegir zona y cultivo iniciales, establecer vigencia de fichas y quién puede retirarlas. Mantener gastos generales en finca; sólo publicar márgenes por ciclo cuando se apruebe el reparto. | Dirección agronómica y producto antes de habilitar el correspondiente indicador o ficha. |

## Secuencia de aceptación y fases futuras

1. **Desarrollo privado.** El primer incremento crea cuenta, finca y auditoría. Entregar migración, política de acceso y prueba de dos productores en la misma revisión. El segundo incremento demuestra jornada offline y conciliación. La aprobación de esta acta cubre el diseño de esos incrementos.
2. **Piloto real por invitación.** Requiere V01, V02, V04, V10 y la parte aplicable de V03, V05, V13 y V15, más parámetros, aviso y guardia aprobados. Ejecutar V09 con la cohorte. QR, fichas y economía se activan individualmente tras V06, V07 y V08 en su alcance.
3. **Registro público.** Requiere resultados de todos los V aplicables, V11, V12 y V14 incluidos, y decisión documentada de producto, seguridad y operaciones. Cada excepción lleva impacto, alcance excluido, responsable y fecha de revisión. Un fallo de aislamiento, pérdida de trabajo confirmado, recuperación insegura o ficha grave incorrecta detiene la capacidad afectada.
4. **Expansión.** Suplidor y comprador requieren evidencias de acreditación acotada, unidades, vigencia, reserva concurrente, cancelación y reclamos. Cursos requieren comprobar aprendizaje y condiciones comerciales. Las fincas en venta exigen revisar mandato y documentos en privado. El sensor dedicado requiere comparar precisión/costo con teléfono; ganadería exige modelo por animal/grupo y revisión veterinaria. Ninguna de estas funciones amplía por sí sola los permisos del productor.

**Registro de una ejecución.** Incluir caso, hito, versión de app/servidor/migración/configuración, dispositivo y red, datos ficticios o cohorte autorizada, resultado esperado, resultado observado, evidencia sin secretos, defecto, responsable y decisión. QA conserva los resultados y los responsables de producto autorizan el paso de hito.
