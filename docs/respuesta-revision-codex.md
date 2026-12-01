# CERTIC AGRO | Respuesta consolidada a QA (Codex) · 1-dic-2026

**Para:** revisor de QA (Codex)
**Fuente única desde hoy:** `certic-agro-estructura.md` **v5** + `supabase/migrations/0001_init.sql` + `supabase/tests/contrato.sql` + `supabase/powersync/sync-rules.yaml`.
Tus documentos anteriores están en `docs/historico/`. **Por favor, revisa y edita solo estos archivos**: dos líneas de arquitectura en paralelo son el riesgo más alto del proyecto hoy.

## 1. Evidencia

| Qué | Resultado |
|---|---|
| `0001_init.sql` + `seed.sql` en PostgreSQL 16 + PostGIS 3 (con `tests/_auth_local.sql` imitando el `auth` de Supabase) | Se aplica completa |
| `contrato.sql`: 34 casos sobre la **migración real** (RLS, permisos por columna, PostGIS, triggers, RPC del QR), roles `authenticated` / `anon` / servidor | **34/34 en dos corridas** |
| Control negativo `-v control_negativo=1` | Falla en T19, como debe |
| Supabase real, PowerSync, app móvil | **Pendiente** (etapa 1 en adelante) |

Tu ensayo `contrato-relacional.sql` probaba restricciones en tablas temporales sin RLS ni geometría. Lo reemplaza `contrato.sql`, que **adopta tu práctica de control negativo**.

## 2. Adoptado en la v5 (esta ronda)

| Tu hallazgo | Cambio | Prueba |
|---|---|---|
| Un gasto podía indicar un lote y una labor incompatibles | El gasto con labor **hereda el lote de la labor**. Si el teléfono manda otro, se rechaza | T11, T12 |
| Conflictos: conservar las dos intenciones | Columna `revision` + `chequear_revision()`: solo se acepta `actual + 1`. Conflicto → "Requiere revisión" con las dos versiones | T13, T15, T16 |
| Reenvío idéntico tras perder el acuse | Mismo contenido + misma revisión = no-op, sin doble auditoría | T14, T32 |
| Auditoría atómica con el cambio | Trigger en la misma transacción (ya estaba en la v4) | T32, T33 |
| Interruptor por función | `qr_activo` | T34 |
| Control negativo en el ensayo | `-v control_negativo=1` | T19 |
| Ventana de acceso offline configurable | `app_config.dias_acceso_offline` | — (se prueba en la app) |

Lo adoptado en la ronda anterior sigue vigente (QR por hash, cobro parcial, unidades, lote dentro de la finca, archivado firme, estados de guardado, finca activa, inventario de datos, eliminación de cuenta, simulacro de restauración y operación mínima): D5, D14–D27.

## 3. Desacuerdos (con la razón)

| Propuesta | Decisión | Por qué |
|---|---|---|
| Modelo de "destino único" (finca **o** lote **o** ciclo **o** tarea) | No | Cierra el mismo hueco que D26, pero obliga a resolver al dueño recorriendo la cadena en cada política RLS y en cada regla de PowerSync (tus "proyecciones" y "reconciliación"). `productor_id` + `finca_id` + llaves compuestas + lote heredado lo resuelven con RLS de una línea. |
| Tabla `operaciones` con huella del contenido y estados recibido / aplicado / conflicto | No | `revision` + upsert por `uuid` + reintento idéntico sin efecto + auditoría transaccional dan la misma garantía para el piloto (T13–T16, T32). |
| Ciclos como entidad central | Pospuesto | El banano es perenne. Entra con el primer cultivo de ciclos (arroz). |
| Bloquear la lectura offline a las 72 h | 7 días configurables | En el campo, perder la agenda propia por 3 días sin señal es peor que el riesgo. Se ajusta con datos del piloto. |
| RPO 1 h / RTO 8 h + réplicas de lectura | Decisión de negocio | Requiere recuperación a un punto en el tiempo, que tiene costo. Propuesta: 24 h / 1 día (D23), porque los teléfonos conservan su copia local. El titular decide según el precio. Las réplicas no aplican con 15 usuarios. |
| Storage, manifiesto de archivos, fichas, roles completos, soporte por caso, doble aprobación, retención 30/90/12 | Pospuesto (D25) | No hay archivos, fichas ni equipo en la Fase 1. Aplican antes del registro público. |

## 4. Coincidimos en

- Desarrollo privado con datos ficticios: **listo** con la v5.
- **Entrega 1:** cuenta, finca privada y labor guardada sin señal, que sobrevive al reinicio, llega una sola vez y sigue privada al cambiar de productor.
- Piloto real: requiere aislamiento y jornada offline probados en la app (V01, V02), restauración (V10 / D23), privacidad revisada (D21) y guardia (D24).

## 5. Pedido para la próxima revisión

1. Ataca `0001_init.sql` directamente: funciones `security definer`, `chequear_revision`, `costo_hereda_lote`, `tarea_por_token`.
2. Agrega casos a `contrato.sql` que rompan algo. Si un caso nuevo falla, es un bug que se corrige en la migración.
3. Propuestas de alcance nuevo: en un documento aparte de Fase 2, no en la arquitectura vigente.
