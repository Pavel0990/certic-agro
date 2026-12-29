import { supabase } from './supabase'

export type EstadoLogistica =
  | 'solicitada'
  | 'cotizada'
  | 'en_ruta'
  | 'entregada'
  | 'cancelada'

export interface SolicitudLogistica {
  id: string
  pedido_id: string
  comprador_id: string
  vendedor_id: string
  origen: string
  destino: string
  notas: string | null
  estado: EstadoLogistica
  costo_estimado: number | null
  created_at: string
}

export const ESTADOS_LOGISTICA: Record<EstadoLogistica, string> = {
  solicitada: 'Solicitada',
  cotizada: 'Cotizada',
  en_ruta: 'En ruta',
  entregada: 'Entregada',
  cancelada: 'Cancelada',
}

/** Texto de estado de una solicitud (pura). */
export function etiquetaEstadoLogistica(e: EstadoLogistica): string {
  return ESTADOS_LOGISTICA[e] ?? e
}

export interface NuevaSolicitud {
  pedidoId: string
  origen: string
  destino: string
  notas?: string
}

/** Valida la solicitud de logística (pura). */
export function validarSolicitud(s: NuevaSolicitud): { ok: boolean; errores: string[] } {
  const errores: string[] = []
  if (!s.pedidoId) errores.push('Falta el pedido')
  if (!s.origen || !s.origen.trim()) errores.push('Indica el punto de recogida (origen)')
  if (!s.destino || !s.destino.trim()) errores.push('Indica el punto de entrega (destino)')
  return { ok: errores.length === 0, errores }
}

const COLS =
  'id, pedido_id, comprador_id, vendedor_id, origen, destino, notas, estado, costo_estimado, created_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

/**
 * Solicita el servicio de logística de Certic para un pedido.
 * El servidor fija comprador_id/vendedor_id desde el pedido; el equipo Certic
 * (admin) cotiza después con la función `cotizar_logistica`.
 */
export async function solicitarLogistica(s: NuevaSolicitud): Promise<void> {
  const v = validarSolicitud(s)
  if (!v.ok) throw new Error(v.errores.join('. '))
  // comprador_id/vendedor_id los fija el trigger del servidor: se omiten.
  const payload = {
    pedido_id: s.pedidoId,
    origen: s.origen.trim(),
    destino: s.destino.trim(),
    notas: s.notas?.trim() || null,
  }
  const { error } = await supabase.from('mercado_logistica').insert(payload)
  if (error) throw error
}

/** Solicitudes de logística donde participo (comprador o vendedor). */
export async function misSolicitudesLogistica(): Promise<SolicitudLogistica[]> {
  const uid = await uidActual()
  const { data, error } = await supabase
    .from('mercado_logistica')
    .select(COLS)
    .or(`comprador_id.eq.${uid},vendedor_id.eq.${uid}`)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as SolicitudLogistica[]
}

/** El comprador cancela su solicitud (permitido por RLS y grants de columna). */
export async function cancelarLogistica(id: string): Promise<void> {
  const { error } = await supabase
    .from('mercado_logistica')
    .update({ estado: 'cancelada' })
    .eq('id', id)
  if (error) throw error
}
