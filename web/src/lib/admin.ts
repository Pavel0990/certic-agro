import { supabase } from './supabase'
import type { EstadoLogistica } from './logistica'

/** ¿El usuario en sesión es del equipo Certic (rol admin)? */
export async function esAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('es_admin')
  if (error) return false
  return data === true
}

export interface LogisticaAdmin {
  id: string
  pedido_id: string
  origen: string
  destino: string
  notas: string | null
  estado: EstadoLogistica
  costo_estimado: number | null
  created_at: string
  mercado_pedidos?: {
    cantidad: number
    mercado_publicaciones?: {
      titulo: string
      tipo: string
      contacto_whatsapp: string | null
    } | null
  } | null
}

const COLS =
  'id, pedido_id, origen, destino, notas, estado, costo_estimado, created_at, ' +
  'mercado_pedidos(cantidad, mercado_publicaciones(titulo, tipo, contacto_whatsapp))'

/** Todas las solicitudes de logística (solo visibles para admin por RLS). */
export async function listarLogisticaAdmin(): Promise<LogisticaAdmin[]> {
  const { data, error } = await supabase
    .from('mercado_logistica')
    .select(COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as LogisticaAdmin[]
}

/** Estados que el equipo Certic puede fijar al gestionar un envío. */
export const ESTADOS_COTIZABLES: EstadoLogistica[] = [
  'cotizada',
  'en_ruta',
  'entregada',
  'cancelada',
]

/**
 * Cotiza/gestiona una solicitud: fija costo y estado vía RPC `cotizar_logistica`
 * (el servidor valida que quien llama sea admin).
 */
export async function cotizarLogistica(
  id: string,
  costo: number | null,
  estado: EstadoLogistica = 'cotizada',
): Promise<void> {
  const { error } = await supabase.rpc('cotizar_logistica', {
    p_id: id,
    p_costo: costo,
    p_estado: estado,
  })
  if (error) throw error
}
