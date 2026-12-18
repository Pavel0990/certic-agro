import { supabase } from './supabase'
import { validarLote } from './validacion'

export interface Lote {
  id: string
  productor_id: string
  finca_id: string
  nombre: string
  cultivo_id: string | null
  area_declarada_tareas: number | null
  area_m2: number
  metodo_captura: 'toque' | 'gps' | 'declarada'
  revision: number
  created_at: string
}

const COLS =
  'id, productor_id, finca_id, nombre, cultivo_id, area_declarada_tareas, area_m2, metodo_captura, revision, created_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

export async function listarLotes(fincaId: string): Promise<Lote[]> {
  const { data, error } = await supabase
    .from('lotes')
    .select(COLS)
    .eq('finca_id', fincaId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Lote[]
}

/**
 * Crea un lote "declarado" (sin dibujo). A diferencia de la finca, el área del lote
 * es opcional en el MVP. El servidor calcula area_m2 por trigger.
 */
export async function crearLoteDeclarado(params: {
  fincaId: string
  nombre: string
  areaTareas: number | null
}): Promise<void> {
  const v = validarLote(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    nombre: params.nombre.trim(),
    metodo_captura: 'declarada' as const,
    area_declarada_tareas: params.areaTareas,
  }
  const { error } = await supabase.from('lotes').insert(payload)
  if (error) throw error
}

/** Nombre del lote por id (para mostrar en tablas); '—' si no tiene lote. */
export function nombreDeLote(lotes: Lote[], id: string | null): string {
  if (!id) return '—'
  return lotes.find((l) => l.id === id)?.nombre ?? '—'
}

export async function archivarLote(id: string, revisionActual: number): Promise<void> {
  const { error } = await supabase
    .from('lotes')
    .update({ deleted_at: new Date().toISOString(), revision: revisionActual + 1 })
    .eq('id', id)
    .is('deleted_at', null)
  if (error) throw error
}
