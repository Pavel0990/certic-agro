import { supabase } from './supabase'

export interface TipoLabor {
  id: string
  cultivo_id: string | null
  nombre: string
  frecuencia_sugerida_dias: number | null
  orden: number
}

export interface Unidad {
  id: string
  nombre: string
  tipo: 'conteo' | 'peso'
}

export interface Cultivo {
  id: string
  nombre: string
}

/** Tipos de labor activos (catálogo compartido, solo lectura para el productor). */
export async function listarTiposLabor(): Promise<TipoLabor[]> {
  const { data, error } = await supabase
    .from('tipos_labor')
    .select('id, cultivo_id, nombre, frecuencia_sugerida_dias, orden')
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw error
  return (data ?? []) as TipoLabor[]
}

export async function listarUnidades(): Promise<Unidad[]> {
  const { data, error } = await supabase.from('unidades').select('id, nombre, tipo')
  if (error) throw error
  return (data ?? []) as Unidad[]
}

export async function listarCultivos(): Promise<Cultivo[]> {
  const { data, error } = await supabase.from('cultivos').select('id, nombre').order('nombre')
  if (error) throw error
  return (data ?? []) as Cultivo[]
}
