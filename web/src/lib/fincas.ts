import { supabase } from './supabase'
import type { Finca } from './types'
import { validarFinca } from './validacion'

const COLS =
  'id, productor_id, nombre, cultivo_id, area_declarada_tareas, area_m2, area_tareas, metodo_captura, revision, created_at, updated_at, deleted_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

/** Lista las fincas activas del productor autenticado (RLS filtra por productor_id). */
export async function listarFincas(): Promise<Finca[]> {
  const { data, error } = await supabase
    .from('fincas')
    .select(COLS)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Finca[]
}

/**
 * Crea una finca "declarada" (sin polígono), con su área declarada en tareas.
 * El esquema exige: metodo_captura='declarada' ⇔ poligono IS NULL, y area_declarada_tareas > 0.
 * El servidor calcula area_m2 por trigger.
 */
export async function crearFincaDeclarada(params: {
  nombre: string
  areaTareas: number
  cultivoId?: string | null
}): Promise<Finca> {
  const v = validarFinca(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    nombre: params.nombre.trim(),
    cultivo_id: params.cultivoId ?? null,
    metodo_captura: 'declarada' as const,
    area_declarada_tareas: params.areaTareas,
  }

  const { data, error } = await supabase.from('fincas').insert(payload).select(COLS).single()
  if (error) throw error
  return data as Finca
}

/** Archiva (no borra) una finca marcando deleted_at y subiendo la revisión (concurrencia). */
export async function archivarFinca(id: string, revisionActual: number): Promise<void> {
  const { error } = await supabase
    .from('fincas')
    .update({ deleted_at: new Date().toISOString(), revision: revisionActual + 1 })
    .eq('id', id)
    .is('deleted_at', null)
  if (error) throw error
}
