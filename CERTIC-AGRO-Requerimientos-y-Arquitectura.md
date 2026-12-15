---
title: "CERTIC AGRO — Requerimientos y Arquitectura"
subtitle: "Especificación de requerimientos funcionales, no funcionales y arquitectura del sistema · Fase 1 (Productor) y MVP"
version: "1.0 · basada en la estructura v5.1 MVP"
date: "14 de diciembre de 2026"
---

# CERTIC AGRO — Requerimientos y Arquitectura

| Campo | Valor |
|---|---|
| Proyecto | CERTIC AGRO — Plataforma de gestión agrícola |
| Fase cubierta | Fase 1: Productor (MVP primero, luego Fase 1 completa) |
| Versión del documento | 1.0 — basada en `certic-agro-estructura.md` v5.1 MVP |
| Fecha | 14 de diciembre de 2026 |
| Responsable | Pavel Abreu — CERTIC / SP DEV |
| Estado | Aprobado para desarrollo del MVP. Base de datos verificada (39/39 pruebas) |

> **Fuente única de verdad.** Este documento resume y formaliza lo definido en `certic-agro-estructura.md`, `supabase/migrations/0001_init.sql`, `supabase/tests/contrato.sql` y `supabase/powersync/sync-rules.yaml`. Si algo choca, mandan esos archivos.

---

## 1. Introducción

### 1.1 Propósito
Definir **qué debe hacer** el sistema CERTIC AGRO (requerimientos funcionales), **cómo debe comportarse** (requerimientos no funcionales) y **cómo está construido** (arquitectura), para que el equipo de desarrollo, QA y negocio trabajen sobre la misma base.

### 1.2 Visión del producto
CERTIC AGRO es una app para que el productor agrícola dominicano organice su finca: agenda de labores, gastos, cosechas y ventas, **funcionando sin señal**. A futuro conecta productores, suplidores y compradores. La Fase 1 se enfoca **solo en el productor**, empezando por bananeros de Mao, Valverde.

**Pregunta que el MVP debe responder:** ¿un bananero registra sus labores, gastos y ventas cada semana sin que nadie se lo pida?

### 1.3 Alcance

| Etapa | Incluye |
|---|---|
| **MVP** (≈ 5 semanas de código) | Login con PIN, consentimiento, fincas con tareas declaradas, lotes por nombre, agenda con recurrencia, compartir por WhatsApp como texto, gastos, cosechas, ventas con cobro parcial, resumen semanal, offline completo, conflictos y cierre de sesión seguro |
| **Fase 1 completa** (después del MVP) | Mapa satelital offline, dibujar lindero (toque o GPS), dibujar lotes, QR con enlace seguro y vista web pública, reportes de rentabilidad |
| **Fuera de la Fase 1** | Suplidores, compradores, mercado, venta de fincas, nutrición, clima, notificaciones, panel admin web, registro público, iOS |

### 1.4 Glosario

| Término | Significado |
|---|---|
| Tarea (área) | Unidad de superficie dominicana: **1 tarea = 628.86 m²** |
| Labor | Trabajo agrícola programado (deshije, deshoje, fertilización…). En la base de datos: tabla `tareas` |
| Finca activa | La finca sobre la que se registra todo en ese momento |
| Lote | Subdivisión de una finca |
| Cinta | Color de cinta semanal que identifica la edad del racimo de banano |
| Cobro parcial | Venta de la que solo se ha cobrado una parte |
| Offline | Funcionamiento sin conexión a internet |
| RLS | Row Level Security: seguridad por fila en Postgres |
| Revisión | Número de versión de un registro para detectar conflictos |
| Concierge | Prueba manual (por WhatsApp) antes de programar |

---

## 2. Actores y usuarios

| Actor | Descripción | Necesidades clave |
|---|---|---|
| **Productor** | Dueño, arrendatario o encargado de la finca. Mala señal en el campo, poca práctica digital, a veces comparte el teléfono | Registrar rápido, ver sus números, no perder nada, privacidad |
| **Colaborador** | Trabajador que ejecuta la labor. **No tiene cuenta** | Recibir la labor con fecha, lugar e instrucciones |
| **Cliente final** | Exportadora o asociación que compra. No usa la app en la Fase 1 | Trazabilidad lote → cosecha → venta (Fase 2) |
| **Administrador (CERTIC)** | Crea cuentas, resetea PIN, da soporte, opera el piloto | Herramientas mínimas, interruptores de emergencia |

---

## 3. Requerimientos funcionales

Prioridad: **MVP** = entra en la primera versión · **F1** = Fase 1 completa (después del MVP).

### 3.1 Acceso y cuenta (ACC)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-ACC-01 | El administrador crea la cuenta del productor con su teléfono confirmado y un PIN de 6 dígitos | MVP | La cuenta existe en Auth y su perfil se crea solo (trigger `crear_perfil`) |
| RF-ACC-02 | El productor entra con **teléfono + PIN de 6 dígitos** | MVP | Con PIN correcto entra. Supabase limita los intentos fallidos |
| RF-ACC-03 | La sesión queda abierta en el teléfono (no pide PIN en cada uso) | MVP | Reabrir la app no pide PIN mientras la sesión esté vigente |
| RF-ACC-04 | En la primera entrada se muestra la **pantalla de consentimiento** (qué se guarda, para qué, quién lo ve) y se registra con `aceptar_terminos(version)` | MVP | Sin aceptar no se puede continuar. Queda guardada la versión y la fecha |
| RF-ACC-05 | "Olvidé mi PIN" abre WhatsApp de CERTIC | MVP | El botón abre el chat de soporte |
| RF-ACC-06 | **Cerrar sesión seguro:** si hay cambios sin enviar, no deja salir (salvo confirmación explícita de "Salir y perder cambios"); con todo enviado, borra la copia local | MVP | Con pendientes: aviso con el número de cambios. Sin pendientes: `disconnectAndClear()` + `signOut()` |
| RF-ACC-07 | Si la versión de la app es menor que `app_config.version_minima`, se pide actualizar **sin borrar pendientes** | MVP | Pantalla "Actualiza para seguir"; la cola local se conserva |
| RF-ACC-08 | Perfil: ver nombre, teléfono (enmascarado), número de fincas y contadores de estado (en el servidor, pendientes, por revisar) | MVP | Los contadores coinciden con los registros locales |
| RF-ACC-09 | El productor solo puede editar nombre, teléfono, provincia y municipio de su perfil. **Rol y verificado los cambia solo el servidor** | MVP | Intentar cambiar el rol es rechazado (T05–T07) |
| RF-ACC-10 | Registro público con OTP por SMS o WhatsApp | Post-piloto | — |
| RF-ACC-11 | "Eliminar mi cuenta" en la app + página web pública para pedirlo | Antes de Play Store | Requisito de Google Play |

### 3.2 Fincas y lotes (FIN)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-FIN-01 | Crear finca con **nombre, cultivo y área declarada en tareas** (`metodo_captura = 'declarada'`) | MVP | El servidor calcula `area_m2 = tareas × 628.86` (T35). Una finca sin área es rechazada (T36) |
| RF-FIN-02 | Listar las fincas que gestiona el productor con cultivo, tamaño y labores pendientes | MVP | Solo aparecen las propias |
| RF-FIN-03 | **Finca activa:** seleccionar en qué finca se registra; siempre visible en la cabecera de Agenda y Finanzas | MVP | Con una sola finca se selecciona sola. Cambiarla no pierde el borrador abierto |
| RF-FIN-04 | Cuenta nueva: Inicio muestra un solo botón grande "Crear mi primera finca" | MVP | — |
| RF-FIN-05 | Crear lotes con **solo nombre** (área opcional) dentro de la finca activa | MVP | El lote queda ligado a esa finca (T37). No se repiten nombres |
| RF-FIN-06 | Archivar finca o lote (nunca borrado físico) | MVP | Queda `deleted_at`. Una edición vieja no lo reactiva (T29). No se cuelga nada nuevo de una finca archivada (T30) |
| RF-FIN-07 | **Dibujar el lindero** tocando puntos sobre el mapa satelital | F1 | El servidor valida el polígono y recalcula el área (T02, T04) |
| RF-FIN-08 | **Caminar el lindero con GPS** con Pausar, Deshacer punto y Revisar lindero | F1 | Punto cada 3 m, descarta precisión > 10 m, mínimo 3 puntos, detecta saltos |
| RF-FIN-09 | "Descargar mi zona": paquete de mapa offline (~2 km, zoom 13–18) mostrando el peso antes de bajarlo | F1 | El mapa abre sin señal en < 3 s |
| RF-FIN-10 | Dibujar lotes **dentro** de la finca (5 m de tolerancia) | F1 | Un lote fuera de la finca es rechazado (T03). No se dibuja un lote si la finca no tiene lindero (T38) |
| RF-FIN-11 | Pasar una finca declarada a dibujada **sin migrar datos** | F1 | T39 |
| RF-FIN-12 | Conservar el borrador del lindero si la app se cierra a mitad | F1 | Al reabrir se ofrece retomarlo |

### 3.3 Agenda de labores (AGE)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-AGE-01 | Crear labor eligiendo **tipo** (catálogo del banano), **lote** (o toda la finca), **fecha** y **quién la hace** | MVP | Máximo 3 toques para registrarla |
| RF-AGE-02 | Catálogo de tipos de labor en **tabla** (no código): deshije, deshoje, desflore, embolse, apuntalamiento, fertilización, fumigación, control de malezas, riego, drenaje, cosecha, otro | MVP | Agregar un tipo no requiere publicar la app |
| RF-AGE-03 | **Labor recurrente:** al marcarla hecha se crea la siguiente con fecha = fecha real + `recurrencia_dias`, también offline | MVP | La siguiente aparece al instante. "Detener repetición" disponible |
| RF-AGE-04 | Marcar labor como hecha / pendiente; se guarda `completada_at` | MVP | — |
| RF-AGE-05 | Filtrar la agenda: **Pendientes, Hechas, Todas**, ordenadas por fecha | MVP | — |
| RF-AGE-06 | **Compartir labor por WhatsApp como texto** (tipo, lote, fecha, instrucciones) | MVP | Abre WhatsApp con el mensaje listo; no incluye datos del productor |
| RF-AGE-07 | Inicio muestra las **próximas 3 labores** de la finca activa | MVP | — |
| RF-AGE-08 | **Compartir con QR/enlace seguro**, emitido en el servidor solo para labores ya guardadas en el servidor, con vencimiento de 1, 7 o 30 días y vista previa exacta | F1 | `emitir_enlace()` devuelve el token una sola vez; solo se guarda su hash |
| RF-AGE-09 | "Retirar acceso" a un enlace; compartir de nuevo invalida el anterior; archivar la labor/finca/lote lo apaga | F1 | `revocar_enlace()` (T28) |
| RF-AGE-10 | Vista web pública `/t` para el colaborador: solo lectura, campos fijos, sin analítica ni caché | F1 | `tarea_por_token()` con proyección fija (T26). Token falso → mensaje neutro (T27) |

### 3.4 Finanzas (FZA)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-FZA-01 | Registrar **gasto** con categoría (insumo, mano de obra, transporte, maquinaria, otro), monto en RD$ y fecha | MVP | Monto ≥ 0 |
| RF-FZA-02 | Un gasto ligado a una labor **hereda el lote de esa labor** | MVP | Si el teléfono manda otro lote, se rechaza (T11, T12) |
| RF-FZA-03 | Gasto sin labor ni lote = **gasto general** de la finca (no se reparte entre lotes) | MVP | — |
| RF-FZA-04 | Registrar **cosecha** con cantidad, **unidad del catálogo** (caja, racimo, quintal, libra, kg) y cinta opcional | MVP | Nunca se suman unidades distintas |
| RF-FZA-05 | Registrar **venta** con comprador, cantidad, unidad, precio unitario y fecha; el total lo calcula la base de datos | MVP | `total = cantidad × precio_unitario` |
| RF-FZA-06 | **Cobro parcial:** registrar cuánto se ha cobrado; "Cobrar" el saldo pendiente | MVP | No se puede cobrar más del total (T20) |
| RF-FZA-07 | **Resumen semanal** de la finca activa: vendido, cobrado, por cobrar, gastos, producción por unidad y resultado (cobrado − gastos) | MVP | Ejemplo verificado: 100 cajas, 60 vendidas a RD$500, RD$20,000 cobrados → por cobrar RD$10,000 (T19) |
| RF-FZA-08 | Lista de movimientos con filtros: Todos, Gastos, Cosechas, Ventas | MVP | — |
| RF-FZA-09 | Mostrar el valor interpretado antes de guardar ("RD$ 1,500.00 · 60 cajas") | MVP | Evita errores con puntos y comas |
| RF-FZA-10 | Rentabilidad por finca, lote y rango de fechas; cosecha sin venta = "Sin valorar"; línea "si cobras todo" | F1 | — |

### 3.5 Sincronización y conflictos (SYN)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-SYN-01 | Todo registro se guarda primero **en el teléfono** y se sube cuando hay señal | MVP | Funciona en modo avión |
| RF-SYN-02 | Cada registro muestra **su estado**: Guardado en este teléfono · Pendiente de envío · Guardado en el servidor · Requiere revisión | MVP | Siempre los mismos textos e íconos |
| RF-SYN-03 | Indicador de red global ("Conectado" / "Sin señal") y total de pendientes | MVP | — |
| RF-SYN-04 | Un reintento por mala señal **nunca duplica** (IDs `uuid` del teléfono + upsert) | MVP | T14, T32 |
| RF-SYN-05 | **Conflicto entre dos teléfonos:** el segundo cambio queda en "Requiere revisión" mostrando las dos versiones; el productor elige "Quedarme con la mía" o "Usar la guardada" | MVP | T13, T15, T16 |
| RF-SYN-06 | Un cambio rechazado por el servidor sale de la cola sin trabar el resto y se guarda en `pendientes_revision` con el motivo en español simple | MVP | Se puede corregir y reenviar, o descartar |
| RF-SYN-07 | Acceso offline hasta **7 días** (`dias_acceso_offline`) desde la última conexión; al vencer pide conectarse **sin borrar pendientes** | MVP | Configurable sin publicar la app |

### 3.6 Soporte y administración (ADM)

| ID | Requerimiento | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-ADM-01 | Botón **Ayuda por WhatsApp** fijo en Perfil | MVP | — |
| RF-ADM-02 | Script de administración para crear cuentas y resetear PIN | MVP | Usa la API de administración de Supabase |
| RF-ADM-03 | Interruptores en `app_config`: `version_minima`, `qr_activo`, `dias_acceso_offline`, `terminos_version_vigente` | MVP | Cambian el comportamiento sin publicar la app (T34) |
| RF-ADM-04 | Historial de cambios (`auditoria`) de fincas, lotes, costos, cosechas y ventas, con actor y hora del servidor | MVP | Solo lo lee el admin (T31–T33) |
| RF-ADM-05 | Cierre manual de cuenta (`cerrada_at`) con revocación de sesiones y enlaces | MVP | — |
| RF-ADM-06 | Panel web de CERTIC (productores, actividad, cuentas) | Por decidir | Suma ~1 semana si entra al piloto |

---

## 4. Requerimientos no funcionales

### 4.1 Seguridad (SEG)

| ID | Requerimiento |
|---|---|
| RNF-SEG-01 | **RLS en todas las tablas** desde la primera migración: cada productor ve, crea y edita solo lo suyo. Sin `delete`. El rol `anon` no accede a ninguna tabla |
| RNF-SEG-02 | `productor_id` en toda tabla de datos + **llaves compuestas** de pertenencia: un lote, labor, gasto o venta no puede apuntar a una finca de otro productor ni a un lote de otra finca |
| RNF-SEG-03 | **Permisos por columna:** el productor no puede cambiar `rol`, `verificado`, `cerrada_at` ni `terminos_*` (solo vía `aceptar_terminos()`) |
| RNF-SEG-04 | **Sin borrado físico**: solo archivado (`deleted_at`). Sin cascadas desde `auth.users` |
| RNF-SEG-05 | El servidor **recalcula** área y geometría; nunca confía en el área enviada por el teléfono |
| RNF-SEG-06 | Cada subida desde el teléfono va con el token del usuario: **la RLS reautoriza cada escritura** |
| RNF-SEG-07 | Enlaces de labor: solo se guarda el **hash SHA-256** del token; el token viaja en el fragmento `#` y no queda en la barra |
| RNF-SEG-08 | Nunca se sincronizan al teléfono `geom`, `token_hash`, `auditoria` ni perfiles ajenos |
| RNF-SEG-09 | MFA obligatorio en Supabase, GitHub, Expo y Google Play. Cuentas a nombre de CERTIC |
| RNF-SEG-10 | Funciones `security definer` con `search_path` fijo |

### 4.2 Privacidad y cumplimiento legal (PRI) — Ley 172-13 de RD

| ID | Requerimiento |
|---|---|
| RNF-PRI-01 | Términos y política de privacidad en español sencillo, **revisados por un abogado antes del piloto** |
| RNF-PRI-02 | Consentimiento explícito en la primera entrada, versionado |
| RNF-PRI-03 | La ubicación de la finca es **privada por defecto**; no se comparte con terceros sin un consentimiento aparte |
| RNF-PRI-04 | Datos mínimos: sin cédula ni datos bancarios en la Fase 1 |
| RNF-PRI-05 | Derecho de copia y eliminación por WhatsApp, resuelto en máximo 15 días durante el piloto |
| RNF-PRI-06 | Inventario de datos documentado (qué, para qué, quién lo ve, dónde vive, cuánto tiempo) |
| RNF-PRI-07 | El texto compartido por WhatsApp y la vista `/t` no exponen nombre ni teléfono del productor |
| RNF-PRI-08 | El "productor" en la app es quien gestiona la finca; el lindero **no es una mensura ni un título** |

### 4.3 Disponibilidad y funcionamiento offline (OFF)

| ID | Requerimiento |
|---|---|
| RNF-OFF-01 | Todas las funciones del MVP operan **sin conexión** |
| RNF-OFF-02 | Ningún dato registrado en el teléfono se pierde por falta de señal, reinicio o cierre de la app |
| RNF-OFF-03 | Sincronización **idempotente**: cada operación llega una sola vez |
| RNF-OFF-04 | Operaciones independientes siguen subiendo aunque una falle |
| RNF-OFF-05 | Pérdida máxima de datos del servidor (RPO): **24 h** (backup diario). Recuperación (RTO): **< 1 día**. Simulacro de restauración antes del primer dato real |

### 4.4 Rendimiento y compatibilidad (REN)

| ID | Requerimiento | Meta |
|---|---|---|
| RNF-REN-01 | Plataforma | Android primero (iOS fuera de la Fase 1) |
| RNF-REN-02 | Android mínimo | El que exija el Expo SDK usado; probar en **Android 9** |
| RNF-REN-03 | Teléfono de referencia | Gama baja, 2–3 GB de RAM |
| RNF-REN-04 | Arranque en frío | **< 4 s** |
| RNF-REN-05 | Abrir el mapa descargado (F1) | **< 3 s** |
| RNF-REN-06 | Tamaño del APK | **< 60 MB** sin mapas |
| RNF-REN-07 | Batería al caminar el lindero 30 min (F1) | **< 10 %** |

### 4.5 Usabilidad y accesibilidad (USA)

| ID | Requerimiento |
|---|---|
| RNF-USA-01 | **Máximo 3 toques** para registrar una labor, un gasto o una venta |
| RNF-USA-02 | Texto mínimo **16 px**, botones de **56 px**, contraste **AA**; respeta el tamaño de letra del sistema |
| RNF-USA-03 | Íconos **siempre acompañados de texto** en acciones principales |
| RNF-USA-04 | Sin jerga técnica: nunca "sincronizar", "subir" ni "error 500" |
| RNF-USA-05 | Uso con una mano y al sol: alto contraste, objetivos táctiles grandes |
| RNF-USA-06 | Fechas en hora de RD con formato "lun 7 dic"; montos en RD$ |
| RNF-USA-07 | Respeta "reducir movimiento" del sistema |
| RNF-USA-08 | Sistema visual único: Plus Jakarta Sans **sin cursiva**, fondo #EEEEEC, tarjetas blancas, botones negros píldora, verde #1E6B3F y lima #C9F05B solo para selección |

### 4.6 Mantenibilidad y calidad (MAN)

| ID | Requerimiento |
|---|---|
| RNF-MAN-01 | TypeScript en app y web |
| RNF-MAN-02 | Cambios de base de datos **solo por migraciones** con la CLI; nunca desde el dashboard en producción |
| RNF-MAN-03 | En la Fase 1, solo cambios **aditivos** en la base de datos; renombrar o borrar en dos pasos |
| RNF-MAN-04 | Pruebas de contrato (`contrato.sql`, 39 casos + control negativo) en cada PR; si fallan, no se mezcla |
| RNF-MAN-05 | Toda escritura local pasa por un solo helper (`src/lib/escritura.ts`) que sube la `revision` |
| RNF-MAN-06 | Catálogos (cultivos, labores, unidades) en tablas, no en código |

### 4.7 Observabilidad y operación (OPE)

| ID | Requerimiento |
|---|---|
| RNF-OPE-01 | **Sentry** en app y web, **sin datos personales**, teléfonos, coordenadas ni polígonos |
| RNF-OPE-02 | Revisión semanal de caídas, errores de sincronización y rechazos durante el piloto |
| RNF-OPE-03 | Alerta: operaciones "Pendiente de envío" > 15 min con señal, o pico de "Requiere revisión" |
| RNF-OPE-04 | Guardia: Pavel + un suplente de CERTIC capaz de pausar funciones y avisar a productores |
| RNF-OPE-05 | Dos ambientes separados: `certic-agro-dev` y `certic-agro-prod`. Nunca se prueba en producción |
| RNF-OPE-06 | Canales de EAS: `development`, `preview` (piloto), `production`. Correcciones de pantalla por EAS Update respetando `runtimeVersion` |
| RNF-OPE-07 | Piloto en plan pago de Supabase (sin pausas, backups diarios) |

### 4.8 Escalabilidad y evolución (EVO)

| ID | Requerimiento |
|---|---|
| RNF-EVO-01 | El esquema ya soporta roles `suplidor`, `comprador` y `admin` para fases futuras |
| RNF-EVO-02 | La cadena finca → lote → labores → cosecha (cinta) → venta queda registrada desde el día 1 para la **trazabilidad** de la Fase 2 |
| RNF-EVO-03 | El MVP sin mapa pasa a la Fase 1 con mapa **sin rehacer código ni migrar datos** |

---

## 5. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | 1 tarea = 628.86 m². El área oficial la calcula el servidor |
| RN-02 | Toda finca tiene área: dibujada o declarada en tareas |
| RN-03 | Un lote pertenece a una sola finca y debe estar dentro de ella (5 m de tolerancia) |
| RN-04 | Nunca se suman cantidades de unidades distintas (cajas con quintales) |
| RN-05 | Por cobrar = total vendido − monto cobrado. El cobrado nunca supera el total |
| RN-06 | Resultado = cobrado − gastos. Línea aparte: "si cobras todo" = vendido − gastos |
| RN-07 | Una cosecha sin venta aparece como "Sin valorar", nunca como ingreso |
| RN-08 | Los gastos generales (sin lote) no se reparten entre lotes en la Fase 1 |
| RN-09 | Un gasto ligado a una labor usa el lote de esa labor |
| RN-10 | Labor recurrente: la siguiente se programa desde la fecha real en que se hizo |
| RN-11 | En labores gana el último cambio; en fincas, lotes, gastos, cosechas y ventas, un conflicto se resuelve con el productor |
| RN-12 | Nada se borra: se archiva. Lo archivado no se reactiva con ediciones viejas |
| RN-13 | Fechas de labor, cosecha y venta en hora local America/Santo_Domingo; momentos en UTC |

---

## 6. Arquitectura del sistema

### 6.1 Vista general

La app trabaja **local primero**: guarda todo en el teléfono y sincroniza con Supabase cuando hay señal. **La seguridad vive en la base de datos**, no en la app.

```
┌──────────────────────── Teléfono del productor ────────────────────────┐
│                                                                         │
│   App Expo (React Native + TypeScript)                                  │
│     ├── Pantallas: Inicio · Agenda · Fincas · Finanzas · Perfil         │
│     ├── src/lib/escritura.ts  (sube revision en cada edición)           │
│     └── src/lib/sesion.ts     (cierre de sesión seguro)                 │
│                │                                                        │
│   SQLite local (PowerSync) + cola de subida + pendientes_revision       │
└────────────────┬────────────────────────────────────────────────────────┘
                 │  baja: solo los datos del productor
                 │  sube: upsert por uuid con el token del usuario
┌────────────────▼──────────────┐
│          PowerSync            │
│   sync-rules.yaml por usuario │
└────────────────┬──────────────┘
                 │
┌────────────────▼────────────────────────────────────────────────────────┐
│                               Supabase                                  │
│   Auth (teléfono + PIN)                                                 │
│   Postgres 16 + PostGIS                                                 │
│     ├── RLS en todas las tablas · permisos por columna                  │
│     ├── Triggers: revision, lote heredado, área, archivado, auditoría   │
│     └── RPC: aceptar_terminos · emitir_enlace · revocar_enlace ·        │
│              tarea_por_token                                            │
└─────────────────────────────────────────────────────────────────────────┘

  Servicios externos:  WhatsApp (compartir texto, soporte) · Sentry (errores sin datos)
                       GitHub Actions (39 pruebas por PR) · EAS Build / Update
  Después del MVP:     Web Next.js (/t del QR) · MapLibre + MapTiler o Mapbox
```

### 6.2 Stack tecnológico

| Capa | Tecnología | Por qué |
|---|---|---|
| App móvil | React Native + **Expo** (expo-router), TypeScript | Un solo código, builds en la nube, actualizaciones sin tienda |
| Offline | **PowerSync** (SQLite local ↔ Postgres) | Sincronización probada, colas, sin construir un motor propio |
| Backend | **Supabase**: Postgres 16 + PostGIS + Auth | SQL real, RLS, geometría, auth incluida |
| Web (F1) | Next.js (App Router) | Vista pública `/t` del QR |
| Mapas (F1) | MapLibre + paquetes offline + MapTiler o Mapbox | Licencia comercial y offline por escrito |
| Área | @turf/area (cliente) + PostGIS (servidor manda) | Mostrar offline, validar en el servidor |
| GPS (F1) | expo-location | — |
| Errores | Sentry | Sin datos personales |
| CI | GitHub Actions | `contrato.sql` en cada PR |
| Builds | EAS Build + EAS Update | Canales dev / preview / production |

### 6.3 Componentes

| Componente | Responsabilidad |
|---|---|
| `mobile/app/(auth)` | Login con PIN, consentimiento, actualizar versión |
| `mobile/app/(tabs)` | Inicio, Fincas, Agenda, Finanzas, Perfil |
| `src/lib/powersync.ts` | Conexión, esquema local, conector de subida |
| `src/lib/escritura.ts` | Único punto de escritura local: genera `uuid`, sube `revision` |
| `src/lib/estados.ts` | Calcula el estado de guardado de cada registro |
| `src/lib/sesion.ts` | Cierre de sesión seguro y limpieza local |
| `src/hooks/` | `useFincas`, `useTareas`, `useFinanzas`, `useSync` |
| `src/theme/` | Tokens del sistema visual |
| `supabase/migrations` | Esquema, RLS, triggers y RPC |
| `supabase/tests/contrato.sql` | 39 pruebas + control negativo |
| `supabase/powersync/sync-rules.yaml` | Qué baja a cada teléfono |

### 6.4 Modelo de datos

| Tabla | Campos clave | Notas |
|---|---|---|
| `perfiles` | id (= auth.users), nombre, telefono, provincia, municipio, rol, verificado, terminos_version, terminos_at, cerrada_at | Creado por trigger. Permisos por columna |
| `app_config` | clave, valor | version_minima, terminos_version_vigente, qr_activo, dias_acceso_offline |
| `cultivos` | id, nombre | Banano, plátano, arroz, cacao, otro |
| `tipos_labor` | id, cultivo_id, nombre, frecuencia_sugerida_dias, orden, activo | Catálogo editable |
| `unidades` | id, nombre, tipo (conteo / peso) | caja, racimo, quintal, libra, kg |
| `fincas` | id, productor_id, nombre, cultivo_id, poligono, area_declarada_tareas, geom, area_m2, area_tareas, metodo_captura, precision_m, revision, deleted_at | Área siempre presente |
| `lotes` | id, productor_id, finca_id, nombre, poligono, area_declarada_tareas, geom, metodo_captura, revision, deleted_at | FK compuesta (finca_id, productor_id) |
| `tareas` (labores) | id, productor_id, finca_id, lote_id, tipo_labor_id, titulo, recurrencia_dias, serie_id, fecha_programada, estado, asignado_a, notas, completada_at, deleted_at | El lote debe ser de esa finca |
| `costos` | id, productor_id, finca_id, lote_id, tarea_id, categoria, descripcion, monto, fecha, revision | Hereda el lote de la labor |
| `cosechas` | id, productor_id, finca_id, lote_id, fecha, cantidad, unidad_id, cinta, revision | Unidad obligatoria |
| `ventas` | id, productor_id, finca_id, cosecha_id, comprador, cantidad, unidad_id, precio_unitario, total (generado), fecha, monto_cobrado, fecha_ultimo_cobro, revision | Cobro parcial con límite |
| `auditoria` | at, actor, tabla, registro_id, accion (crear / editar), antes, despues | Misma transacción. Solo admin |
| `enlaces_tarea` | productor_id, finca_id, tarea_id, token_hash, expira_at, revocado_at | Solo hash. Para la F1 |

**Relaciones:** perfil 1—N fincas · finca 1—N lotes · finca 1—N labores, gastos, cosechas y ventas · lote 0..1—N labores, gastos y cosechas · labor 0..1—N gastos · cosecha 0..1—N ventas.

### 6.5 Seguridad por capas

| Capa | Mecanismo |
|---|---|
| Identidad | Supabase Auth (teléfono + PIN), sesión con refresh token |
| Autorización | RLS por `productor_id`, permisos por columna, rol `anon` sin tablas |
| Integridad | Llaves compuestas, checks, triggers de área, lote dentro de finca, lote heredado, cobro ≤ total |
| Concurrencia | `revision` + `chequear_revision()`: acepta solo actual + 1; reintento idéntico sin efecto |
| Historial | `auditoria` por trigger en la misma transacción |
| Dispositivo | Limpieza local al cerrar sesión; sincroniza solo lo propio |
| Operación | MFA, ambientes separados, migraciones por CLI, interruptores en `app_config` |

### 6.6 Sincronización y estados de guardado

1. La pantalla llama a `escritura.ts` → se genera `uuid` (si es nuevo), se sube `revision` y se guarda en SQLite. Estado: **Guardado en este teléfono**.
2. PowerSync la pone en la cola. Estado: **Pendiente de envío**.
3. Con señal, se hace **upsert por id** en Supabase con el token del usuario; la RLS y los triggers validan.
4. Si el servidor acepta → **Guardado en el servidor**.
5. Si hay conflicto de `revision` o el servidor rechaza → sale de la cola, va a `pendientes_revision` con el motivo y queda en **Requiere revisión**. El productor corrige o elige versión.

### 6.7 Flujos principales

| Flujo | Pasos |
|---|---|
| Primera entrada | Admin crea cuenta → productor escribe teléfono y PIN → consentimiento → "Crear mi primera finca" |
| Registrar labor | Agenda → Nueva labor → tipo, lote, fecha, quién → Guardar (o Guardar y enviar por WhatsApp) |
| Labor hecha | Tocar el círculo → se marca hecha → si se repite, aparece la siguiente |
| Registrar gasto/venta | Finanzas → Registrar → tipo → monto → Guardar → totales actualizados |
| Cobrar | Venta por cobrar → Cobrar → saldo en cero |
| Sin señal | Registrar normal → estado pendiente → al reconectar sube solo |
| Conflicto | Requiere revisión → ver las dos versiones → elegir |
| Cerrar sesión | Perfil → Cerrar sesión → si hay pendientes, bloquea; si no, limpia el teléfono |

### 6.8 Estructura de carpetas

```
certic-agro/
├── mobile/
│   ├── app/(auth)/        login, consentimiento, actualizar
│   ├── app/(tabs)/        index, fincas/, agenda/, finanzas/, perfil
│   └── src/               components/, lib/, db/, hooks/, types/, theme/
├── web/app/t/             vista pública del QR (Fase 1)
├── docs/                  respuesta-revision-codex.md, historico/
└── supabase/
    ├── migrations/0001_init.sql
    ├── seed.sql
    ├── tests/contrato.sql, _auth_local.sql
    └── powersync/sync-rules.yaml
```

### 6.9 Ambientes y despliegue

| Elemento | Desarrollo | Piloto | Producción |
|---|---|---|---|
| Supabase | `certic-agro-dev` | `certic-agro-prod` | `certic-agro-prod` |
| Canal EAS | development | preview | production |
| Distribución | Expo Go / dev build | APK directo | Google Play |
| Datos | Ficticios | Reales (15 bananeros) | Reales |

---

## 7. Pruebas y criterios de aceptación

### 7.1 Base de datos — `contrato.sql` (verificado 39/39)

| Casos | Qué prueban |
|---|---|
| T01–T10 | Perfil automático, área del servidor, lotes dentro de la finca, polígono inválido, rol y términos intocables, sin borrado |
| T11–T12 | El gasto hereda el lote de su labor; otro lote se rechaza |
| T13–T16 | Ediciones seguidas, reintento idéntico sin efecto, revisión vieja = conflicto |
| T17–T20 | Enlace sin hash visible, ejemplo de 100 cajas (30,000 / 20,000 / 10,000), cobrar de más rechazado |
| T21–T24 | Aislamiento: B no ve ni toca nada de A |
| T25–T28 | Visitante anónimo sin tablas, QR con campos fijos, token falso, enlace retirado |
| T29–T31 | Archivado firme, nada nuevo en finca archivada, la app no lee la auditoría |
| T32–T34 | Auditoría exacta, actor y hora del servidor, interruptor `qr_activo` |
| T35–T39 | MVP: finca declarada, finca sin área rechazada, lote solo con nombre, no dibujar lote sin lindero, declarada → dibujada sin migrar |

Control negativo: `-v control_negativo=1` **debe fallar en T19**. Pendiente: repetir en Supabase real (etapa 1).

### 7.2 Escenario clave de la app (aceptación del MVP)
Crear cuenta → crear finca → labor sin señal → cerrar la app → reabrir → reconectar → la labor llega **una sola vez** → cerrar sesión → entrar con otro productor en el mismo teléfono → **no ve nada del anterior**.

### 7.3 Métrica de éxito del piloto (6 semanas, 15 bananeros)
- ≥ 10 con al menos una finca creada.
- ≥ 60 % registra algo cada semana.
- ≥ 50 % compartió al menos una labor.
- ≥ 5 registraron al menos una venta.
- < 1 % de cambios rechazados o perdidos.
- La mayoría dice que la seguiría usando sin que se lo pidan.

---

## 8. Matriz de trazabilidad (resumen)

| Requerimiento | Pantalla | Prueba |
|---|---|---|
| RF-ACC-02, 04 | Login, Consentimiento | T05–T07 |
| RF-ACC-06 | Perfil | Escenario 7.2 |
| RF-FIN-01, 05 | Fincas, Nueva finca | T35–T37 |
| RF-FIN-06 | Fincas | T29, T30 |
| RF-AGE-03 | Agenda | Prueba de app |
| RF-FZA-02 | Registrar gasto | T11, T12 |
| RF-FZA-06, 07 | Finanzas | T19, T20 |
| RF-SYN-04, 05 | Requiere revisión | T13–T16, T32 |
| RNF-SEG-01, 02 | Todas | T21–T25 |
| RF-ADM-04 | — (admin) | T31–T33 |

---

## 9. Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El productor no adopta la app | Alto | Validación concierge de 2 semanas antes de programar; métrica del piloto |
| Pérdida de datos por mala señal | Alto | Local primero, cola idempotente, cierre de sesión bloqueado con pendientes |
| Un productor ve datos de otro | Crítico | RLS + llaves compuestas + limpieza local + 39 pruebas en CI |
| Licencia del proveedor de mapas | Medio | Confirmar por escrito uso comercial y offline antes de la etapa con mapa |
| Incumplimiento de Ley 172-13 | Alto | Abogado revisa términos e inventario antes del piloto |
| Costo de servicios | Medio | Verificar precios de Supabase y PowerSync antes del piloto |
| Un solo desarrollador | Medio | Regla: si una etapa pasa del doble de su tiempo, se recorta alcance |
| Dependencia de una persona en la operación | Medio | Suplente nombrado con acceso a interruptores |

---

## 10. Plan de construcción del MVP

| Etapa | Contenido | Tiempo |
|---|---|---|
| 0 | Validación sin código (concierge por WhatsApp con 5–8 bananeros) | 2 semanas (se solapa con la 1) |
| 1 | Setup, Supabase dev/prod, migración, 39 pruebas en Supabase y CI | 1 semana |
| 2 | Login con PIN, PowerSync, estados de guardado, conflictos, cierre de sesión | 1.5 semanas |
| 3 | Fincas y lotes declarados, agenda con recurrencia, compartir por WhatsApp | 1 semana |
| 4 | Gastos, cosechas, ventas con cobro parcial, resumen semanal | 1 semana |
| 5 | APK, pruebas en Android de gama baja, entrega al piloto | 0.5 semanas |
| **Total con código** | | **≈ 5 semanas** |
| Piloto | 15 bananeros de Mao, midiendo la métrica 7.3 | 6 semanas |

Herramienta: **Claude Code** abierto en la carpeta del proyecto con `certic-agro-prompt-mvp.md`.

---

## 11. Decisiones de arquitectura (resumen D1–D27)

| ID | Decisión |
|---|---|
| D1 | Mapa offline con "Descargar mi zona" o caminar lindero sin fondo (F1) |
| D2 | Login con teléfono + PIN, cuentas creadas por el admin, sin SMS |
| D3 | Labores del banano en tabla; frecuencias se validan con productores |
| D4 | Recurrencia simple con `recurrencia_dias` + `serie_id` |
| D5 | Conflictos con `revision`; en labores gana el último cambio |
| D6 | GPS: punto cada 3 m, descartar > 10 m, revisión antes de guardar (F1) |
| D7 | Android de gama baja, arranque < 4 s, APK < 60 MB |
| D8 | Ambientes dev y prod, migraciones por CLI, CI obligatorio |
| D9 | Plan pago en el piloto, cuentas de CERTIC |
| D10 | Sentry sin datos personales |
| D11 | Cambios aditivos, versión mínima, EAS Update |
| D12 | Ley 172-13: consentimiento, ubicación privada, datos mínimos |
| D13 | Fechas locales de RD, momentos en UTC |
| D14 | Trazabilidad lista para el cliente final en la Fase 2 |
| D15 | El colaborador ve la labor sin cuenta y sin datos del productor |
| D16 | 3 toques, íconos con texto, sin jerga técnica |
| D17 | Métrica de éxito del piloto |
| D18 | Calendario de un solo desarrollador |
| D19 | Finca activa siempre visible |
| D20 | "Productor" = responsable del registro, no prueba de propiedad |
| D21 | Inventario de datos para el abogado |
| D22 | Eliminación de cuenta antes de Play Store |
| D23 | Simulacro de restauración antes del primer dato real |
| D24 | Operación mínima: guardia, suplente, alerta única, interruptores |
| D25 | Lo pospuesto de QA y cuándo entra |
| D26 | El gasto hereda el lote de su labor |
| D27 | Acceso offline de 7 días configurable |

---

## 12. Pendientes antes del piloto

- [ ] Elegir a los bananeros para la prueba concierge y el piloto
- [ ] Validar con ellos la lista de labores del banano y sus frecuencias
- [ ] Encargar a un abogado los términos y la política de privacidad (Ley 172-13)
- [ ] Revisar precios actuales de Supabase y PowerSync
- [ ] Crear las cuentas de Supabase, Expo, GitHub y Google Play a nombre de CERTIC, con MFA
- [ ] Repetir las 39 pruebas en Supabase real y en GitHub Actions
- [ ] Simulacro de restauración del backup
- [ ] Nombrar un suplente de operación
- [ ] Decidir si el panel web de CERTIC entra en el piloto
- [ ] Elegir el proveedor de mapas para la fase con mapa (MapTiler o Mapbox) y confirmar licencia por escrito

---

## 13. Referencias del proyecto

| Recurso | Ubicación |
|---|---|
| Estructura del proyecto (fuente única) | `certic-agro-estructura.md` |
| Migración de base de datos | `supabase/migrations/0001_init.sql` |
| Pruebas de contrato | `supabase/tests/contrato.sql` |
| Reglas de sincronización | `supabase/powersync/sync-rules.yaml` |
| Prompt para construir el MVP | `certic-agro-prompt-mvp.md` |
| Respuesta a la revisión de QA | `docs/respuesta-revision-codex.md` |
| Prototipo funcional (móvil, web, escritorio) | `diseno/prototipo-mvp.html` · https://claude.ai/artifact/C8gejJUeJEKxShABS498Rk |
| Canvas de diseño | https://claude.ai/artifact/B2aC9PPKjJ8moGodYzQb8T |
| Resumen para el equipo | https://claude.ai/artifact/VCr1MzPcKQYZeYHJo4kHqW |
