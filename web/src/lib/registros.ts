import { supabase } from './supabase'

/**
 * Quita un registro de las listas (borrado suave: queda archivado, no se elimina).
 * Las labores no llevan `revision`; el resto sí, y sube en 1 con cada cambio.
 */
export async function quitarRegistro(
  tabla: 'tareas' | 'costos' | 'cosechas' | 'ventas',
  id: string,
  revisionActual?: number,
): Promise<void> {
  const cambios: Record<string, unknown> = { deleted_at: new Date().toISOString() }
  if (revisionActual !== undefined) cambios.revision = revisionActual + 1
  const { error } = await supabase.from(tabla).update(cambios).eq('id', id)
  if (error) throw error
}
