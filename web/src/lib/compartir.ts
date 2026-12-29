import type { Tarea } from './tareas'

/** Datos legibles para armar el mensaje de una labor. */
export interface ContextoTarea {
  /** Nombre de la finca (ej. "Finca La Esperanza"). */
  finca?: string
  /** Nombre del lote, o null si la labor no está asociada a un lote. */
  lote?: string | null
  /** Nombre del tipo de labor (ej. "Fumigación"). Si falta, se usa el embebido. */
  labor?: string
  /** Enlace público (/t#<token>) para ver la labor sin cuenta. Opcional. */
  url?: string | null
}

/** Solo dígitos: wa.me exige el teléfono en formato internacional sin signos. */
export function normalizarTelefono(telefono: string): string {
  return (telefono ?? '').replace(/\D/g, '')
}

/**
 * Arma el texto de una labor para enviar por WhatsApp. Función pura.
 * Incluye solo lo que tiene valor; no mete líneas vacías.
 */
export function mensajeWhatsAppTarea(tarea: Tarea, ctx: ContextoTarea = {}): string {
  const labor = ctx.labor ?? tarea.tipos_labor?.nombre ?? 'Labor'
  const lineas: string[] = ['🌱 *CERTIC AGRO · Labor*']

  lineas.push(`• *${tarea.titulo}*`)
  lineas.push(`• Labor: ${labor}`)
  if (ctx.finca) lineas.push(`• Finca: ${ctx.finca}`)
  if (ctx.lote) lineas.push(`• Lote: ${ctx.lote}`)
  lineas.push(`• Fecha: ${tarea.fecha_programada}`)
  if (tarea.recurrencia_dias) lineas.push(`• Se repite cada ${tarea.recurrencia_dias} días`)
  lineas.push(`• Estado: ${tarea.estado}`)
  if (tarea.descripcion) lineas.push(`• Nota: ${tarea.descripcion}`)
  if (ctx.url) lineas.push(`• Ver: ${ctx.url}`)

  return lineas.join('\n')
}

/**
 * Enlace wa.me para abrir WhatsApp con el mensaje precargado.
 * Si se pasa teléfono, se dirige a ese contacto; si no, abre el selector.
 */
export function enlaceWhatsApp(mensaje: string, telefono?: string): string {
  const texto = encodeURIComponent(mensaje)
  const tel = telefono ? normalizarTelefono(telefono) : ''
  return tel ? `https://wa.me/${tel}?text=${texto}` : `https://wa.me/?text=${texto}`
}
