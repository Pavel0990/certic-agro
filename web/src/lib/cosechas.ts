import { supabase } from './supabase'
import { validarCosecha } from './validacion'

export interface Cosecha {
  id: string
  finca_id: string
  lote_id: string | null
  fecha: string
  cantidad: number
  unidad_id: string
  cinta: string | null
  revision: number
  created_at: string
}

const COLS = 'id, finca_id, lote_id, fecha, cantidad, unidad_id, cinta, revision, created_at'

/**
 * Etiqueta legible de una cosecha para selectores y trazabilidad.
 * Ej.: "2026-01-15 · 120 cajas (Azul)". Función pura (testeable).
 */
export function etiquetaCosecha(
  c: Pick<Cosecha, 'fecha' | 'cantidad' | 'unidad_id' | 'cinta'>,
  unidadNombre?: string,
): string {
  const unidad = unidadNombre ?? c.unidad_id
  const base = `${c.fecha} · ${c.cantidad} ${unidad}`
  return c.cinta ? `${base} (${c.cinta})` : base
}

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

export async function listarCosechas(fincaId: string): Promise<Cosecha[]> {
  const { data, error } = await supabase
    .from('cosechas')
    .select(COLS)
    .eq('finca_id', fincaId)
    .is('deleted_at', null)
    .order('fecha', { ascending: false })
  if (error) throw error
  return (data ?? []) as Cosecha[]
}

export async function crearCosecha(params: {
  fincaId: string
  loteId?: string | null
  cantidad: number
  unidadId: string
  fecha: string
  cinta?: string
}): Promise<void> {
  const v = validarCosecha(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    lote_id: params.loteId || null,
    cantidad: params.cantidad,
    unidad_id: params.unidadId,
    fecha: params.fecha,
    cinta: params.cinta?.trim() || null,
  }
  const { error } = await supabase.from('cosechas').insert(payload)
  if (error) throw error
}
