# Auditoría de CERTIC AGRO · 28 de diciembre de 2026

Revisión de la app web (`web/`) contra `CERTIC-AGRO-Requerimientos-y-Arquitectura.md`.

**Conclusión:** el prototipo está listo para una demostración. Todavía no está listo para
guardar datos de productores reales: falta conectarlo y probarlo con un servidor.

Estados: ✅ funciona y se probó · 🟡 en parte · ❌ no está · ⏭️ el plan lo deja para después.

## Requisitos del MVP

### Acceso y cuenta
| Requisito | Estado | Nota |
|---|---|---|
| ACC-01 Cuentas creadas por el admin | ❌ | Hoy cada quien crea la suya |
| ACC-02 Teléfono + PIN | ❌ | Hoy es correo y contraseña; el prototipo no pide contraseña |
| ACC-03 Sesión abierta | ✅ | |
| ACC-04 Consentimiento con versión | ✅ | Texto pendiente de abogado |
| ACC-05 / ADM-01 Ayuda por WhatsApp | 🟡 | El botón aparece al configurar `VITE_WHATSAPP_CERTIC` |
| ACC-06 Cierre de sesión seguro | 🟡 | Otra cuenta no ve los datos en la app, pero en el prototipo siguen en el navegador |
| ACC-07 Versión mínima | 🟡 | La web se actualiza sola; no consulta `version_minima` |
| ACC-08 Perfil con teléfono oculto y contador | ✅ | |
| ACC-09 Rol y verificado protegidos | ✅ | Casos T05 a T07 |

### Fincas, lotes y agenda
| Requisito | Estado | Nota |
|---|---|---|
| FIN-01 a FIN-06 Fincas y lotes | ✅ | Crear, editar, finca activa, archivar |
| FIN-07 a FIN-12 Mapa y GPS | ⏭️ | La base de datos ya lo acepta (T39) |
| AGE-01 a AGE-07 Labores, repetición, filtros, WhatsApp | ✅ | Deshacer una labor hecha no duplica la siguiente |
| AGE-08 a AGE-10 Enlace público | 🟡 | Código y base listos; falta servidor. Sin QR |

### Finanzas
| Requisito | Estado | Nota |
|---|---|---|
| FZA-01 a FZA-09 | ✅ | Probado el caso del plan: 100 cajas, 60 vendidas a RD$500, RD$20,000 cobrados → faltan RD$10,000 y 40 cajas sin valorar |
| FZA-10 Rentabilidad por lote y fechas | ⏭️ | Ya están «Sin valorar» y «si cobras todo» |

### Sin señal y conflictos
| Requisito | Estado | Nota |
|---|---|---|
| SYN-01 Guardar primero en el teléfono | 🟡 | Sí en el prototipo local. **Conectado al servidor necesita internet** |
| SYN-02 Estado de cada registro | 🟡 | Solo «guardado en este teléfono» y «en el servidor» |
| SYN-03, 06, 07 Red, cola de rechazos, 7 días | ❌ | Dependen de la sincronización |
| SYN-04 No duplicar | 🟡 | La base lo cumple; falta la cola en la app |
| SYN-05 Conflicto con las dos versiones | 🟡 | Se rechaza y se avisa; no compara las versiones |

### Administración
| Requisito | Estado | Nota |
|---|---|---|
| ADM-02 Script para cuentas y PIN | ❌ | |
| ADM-03, 04, 05 Configuración, historial, cierre | 🟡 | Están en la base, sin pantalla |

### Más allá del MVP, ya funcionando
Mercado (publicar, buscar, pedir, aceptar), envíos cotizados por Certic e instalación en el
teléfono. Las compras no se pagan en la app.

## Problemas encontrados y corregidos

1. **Seguridad del mercado.** Por la API, quien compraba podía aceptar su propio pedido o crear
   un envío ya cotizado en RD$ 0. Lo cierra `0004_mercado_seguro.sql`.
2. Un pedido rechazado o cancelado dejaba vivo su envío en la cola de Certic.
3. Se podía pedir más de lo disponible.
4. Marcar una labor dos veces podía duplicar la siguiente de la serie.
5. Los mensajes de WhatsApp mostraban la fecha y el estado en formato técnico.
6. Los avisos críticos de las herramientas de desarrollo de `web/` se resolvieron actualizándolas.

## Qué se probó

| Prueba | Resultado |
|---|---|
| Pruebas de la web | 88 de 88 |
| Contrato de la base de datos | 39 de 39; el control negativo falla en T19, como debe |
| Pruebas nuevas del mercado | 17 de 17 |
| Reglas de `mobile/` (en pausa) | 10 de 10 |
| Recorrido en navegador, 360, 375 y 1280 px | Sin errores en consola |
| Contraste, nombres y tamaño táctil | 22 rutas revisadas, sin fallos |
| Abrir sin internet | Funciona en el prototipo |

La base de datos se probó con Postgres y PostGIS en memoria, no en Supabase.

## Qué no se probó

- La app contra un Supabase real.
- Un teléfono real: instalación, arranque en menos de 4 s y uso al sol.
- Copias de seguridad y restauración.

## Antes del piloto

1. Aplicar `0004_mercado_seguro.sql` en Supabase y repetir el recorrido con el servidor.
2. Decidir cómo trabajar sin señal con el servidor: es el requisito más grande que falta.
3. Entrada con teléfono y PIN, y el script para crear cuentas.
4. Textos legales revisados por un abogado (Ley 172-13).
5. Número de WhatsApp de CERTIC e ícono definitivo.
6. Registro de errores sin datos personales (Sentry).
7. Quedan 4 avisos moderados en herramientas de desarrollo de `web/` y las dependencias de
   `mobile/`, que hay que actualizar antes de retomarla.
