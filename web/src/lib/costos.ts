import { supabase } from './supabase'
import { validarCosto, type CategoriaCosto } from './validacion'

export interface Costo {
  id: string
  finca_id: string
  lote_id: string | null
  tarea_id: string | null
  categoria: CategoriaCosto
  descripcion: string | null
  monto: number
  fecha: string
  revision: number
  created_at: string
}

const COLS =
  'id, finca_id, lote_id, tarea_id, categoria, descripcion, monto, fecha, revision, created_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

/** Gastos activos de una finca, de más reciente a más antiguo. */
export async function listarCostos(fincaId: string): Promise<Costo[]> {
  const { data, error } = await supabase
    .from('costos')
    .select(COLS)
    .eq('finca_id', fincaId)
    .is('deleted_at', null)
    .order('fecha', { ascending: false })
  if (error) throw error
  return (data ?? []) as Costo[]
}

export async function crearCosto(params: {
  fincaId: string
  loteId?: string | null
  tareaId?: string | null
  categoria: string
  monto: number
  fecha: string
  descripcion?: string
}): Promise<void> {
  const v = validarCosto(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    lote_id: params.loteId || null,
    tarea_id: params.tareaId || null,
    categoria: params.categoria as CategoriaCosto,
    monto: params.monto,
    fecha: params.fecha,
    descripcion: params.descripcion?.trim() || null,
  }
  const { error } = await supabase.from('costos').insert(payload)
  if (error) throw error
}

/** Total gastado (RD$) en una lista de costos. */
export function totalCostos(costos: Costo[]): number {
  return costos.reduce((acc, c) => acc + Number(c.monto), 0)
}
