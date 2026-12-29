import { mensajeWhatsAppTarea } from './compartir'
import { urlVistaPublica } from './publico'
import { emitirEnlaceTarea, type Tarea } from './tareas'

/** Texto para WhatsApp, con enlace si hay servidor que lo emita. */
export async function textoLabor(t: Tarea, finca?: string, lote?: string | null) {
  let url: string | null = null
  try {
    url = urlVistaPublica(await emitirEnlaceTarea(t.id), window.location.origin)
  } catch {
    // Sin enlace se comparte solo el texto.
  }
  return mensajeWhatsAppTarea(t, { finca, lote, url })
}
