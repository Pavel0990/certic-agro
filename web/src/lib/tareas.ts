import { supabase } from './supabase'
import { validarTarea } from './validacion'

export type EstadoTarea = 'pendiente' | 'en_proceso' | 'hecha'

export interface Tarea {
  id: string
  finca_id: string
  lote_id: string | null
  tipo_labor_id: string
  titulo: string
  descripcion: string | null
  fecha_programada: string
  estado: EstadoTarea
  recurrencia_dias: number | null
  serie_id: string | null
  completada_at: string | null
  // Nombre de la labor, embebido desde tipos_labor (PostgREST).
  tipos_labor?: { nombre: string } | null
}

const COLS =
  'id, finca_id, lote_id, tipo_labor_id, titulo, descripcion, fecha_programada, estado, recurrencia_dias, serie_id, completada_at, tipos_labor(nombre)'

function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

function hoyISO(): string {
  return new Date().toISOString().slice(0, 10)
}

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

/** Agenda: tareas activas de una finca, ordenadas por fecha. */
export async function listarTareas(fincaId: string): Promise<Tarea[]> {
  const { data, error } = await supabase
    .from('tareas')
    .select(COLS)
    .eq('finca_id', fincaId)
    .is('deleted_at', null)
    .order('fecha_programada', { ascending: true })
  if (error) throw error
  return (data ?? []) as unknown as Tarea[]
}

export async function crearTarea(params: {
  fincaId: string
  loteId?: string | null
  tipoLaborId: string
  titulo: string
  fechaProgramada: string
  recurrenciaDias: number | null
  descripcion?: string
}): Promise<void> {
  const v = validarTarea(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    lote_id: params.loteId || null,
    tipo_labor_id: params.tipoLaborId,
    titulo: params.titulo.trim(),
    descripcion: params.descripcion?.trim() || null,
    fecha_programada: params.fechaProgramada,
    recurrencia_dias: params.recurrenciaDias,
    estado: 'pendiente' as const,
  }
  const { error } = await supabase.from('tareas').insert(payload)
  if (error) throw error
}

/**
 * Marca una tarea como hecha. Si es recurrente, crea la siguiente ocurrencia
 * (fecha real + recurrencia_dias), igual que el comportamiento offline del diseño.
 */
export async function completarTarea(t: Tarea): Promise<void> {
  const serie = t.serie_id ?? t.id
  const { error: e1 } = await supabase
    .from('tareas')
    .update({ estado: 'hecha', completada_at: new Date().toISOString(), serie_id: serie })
    .eq('id', t.id)
  if (e1) throw e1

  if (t.recurrencia_dias && t.recurrencia_dias > 0) {
    const payload = {
      id: crypto.randomUUID(),
      productor_id: await uidActual(),
      finca_id: t.finca_id,
      lote_id: t.lote_id,
      tipo_labor_id: t.tipo_labor_id,
      titulo: t.titulo,
      descripcion: t.descripcion,
      fecha_programada: sumarDias(hoyISO(), t.recurrencia_dias),
      recurrencia_dias: t.recurrencia_dias,
      serie_id: serie,
      estado: 'pendiente' as const,
    }
    const { error: e2 } = await supabase.from('tareas').insert(payload)
    if (e2) throw e2
  }
}

/**
 * Emite (en el servidor) un enlace público de una labor y devuelve el token.
 * El servidor guarda solo el hash; emitir uno nuevo revoca el anterior.
 * `dias` = vencimiento (1..30). Requiere sesión.
 */
export async function emitirEnlaceTarea(tareaId: string, dias = 7): Promise<string> {
  const { data, error } = await supabase.rpc('emitir_enlace', { p_tarea: tareaId, p_dias: dias })
  if (error) throw error
  if (typeof data !== 'string' || data.length === 0) {
    throw new Error('El servidor no devolvió un enlace válido')
  }
  return data
}
