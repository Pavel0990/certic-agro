import { supabase } from './supabase'

type TablaEditable = 'fincas' | 'lotes' | 'tareas' | 'costos' | 'cosechas' | 'ventas'

/** Las labores no llevan `revision` (gana el último cambio); el resto sube en 1. */
export async function actualizarRegistro(
  tabla: TablaEditable,
  fila: { id: string; revision?: number },
  cambios: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase
    .from(tabla)
    .update(fila.revision === undefined ? cambios : { ...cambios, revision: fila.revision + 1 })
    .eq('id', fila.id)
  if (error) throw error
}

/** Borrado suave: deja de verse, pero queda guardado. */
export function quitarRegistro(
  tabla: TablaEditable,
  fila: { id: string; revision?: number },
): Promise<void> {
  return actualizarRegistro(tabla, fila, { deleted_at: new Date().toISOString() })
}
