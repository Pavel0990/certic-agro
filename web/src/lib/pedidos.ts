import { supabase } from './supabase'

export type EstadoPedido =
  | 'pendiente'
  | 'aceptado'
  | 'rechazado'
  | 'cancelado'
  | 'completado'

export interface Pedido {
  id: string
  publicacion_id: string
  vendedor_id: string
  comprador_id: string
  cantidad: number
  precio_ofrecido: number | null
  mensaje: string | null
  estado: EstadoPedido
  quiere_logistica: boolean
  revision: number
  created_at: string
  // Datos embebidos de la publicación (para mostrar en "mis pedidos").
  mercado_publicaciones?: {
    titulo: string
    tipo: string
    unidad: string | null
    precio: number | null
    moneda: string
  } | null
}

export const ESTADOS_PEDIDO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  aceptado: 'Aceptado',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  completado: 'Completado',
}

const COLS =
  'id, publicacion_id, vendedor_id, comprador_id, cantidad, precio_ofrecido, mensaje, estado, quiere_logistica, revision, created_at, mercado_publicaciones(titulo, tipo, unidad, precio, moneda)'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

export interface NuevoPedido {
  publicacionId: string
  cantidad: number
  precioOfrecido?: number | null
  mensaje?: string
  quiereLogistica?: boolean
}

/** Valida un pedido (pura). */
export function validarPedido(p: NuevoPedido): { ok: boolean; errores: string[] } {
  const errores: string[] = []
  if (!p.publicacionId) errores.push('Falta la publicación')
  if (!p.cantidad || Number.isNaN(p.cantidad) || p.cantidad <= 0) {
    errores.push('La cantidad debe ser mayor que cero')
  }
  if (p.precioOfrecido != null && (Number.isNaN(p.precioOfrecido) || p.precioOfrecido < 0)) {
    errores.push('El precio ofrecido no puede ser negativo')
  }
  return { ok: errores.length === 0, errores }
}

/** Crea un pedido. Devuelve el id (necesario para enlazar la logística). */
export async function crearPedido(p: NuevoPedido): Promise<string> {
  const v = validarPedido(p)
  if (!v.ok) throw new Error(v.errores.join('. '))
  // vendedor_id lo fija el trigger del servidor desde la publicación: se omite.
  const payload = {
    publicacion_id: p.publicacionId,
    comprador_id: await uidActual(),
    cantidad: p.cantidad,
    precio_ofrecido: p.precioOfrecido ?? null,
    mensaje: p.mensaje?.trim() || null,
    quiere_logistica: p.quiereLogistica ?? false,
  }
  const { data, error } = await supabase
    .from('mercado_pedidos')
    .insert(payload)
    .select('id')
    .single()
  if (error) throw error
  return (data as { id: string }).id
}

/** Pedidos que YO hice como comprador. */
export async function misPedidos(): Promise<Pedido[]> {
  const uid = await uidActual()
  const { data, error } = await supabase
    .from('mercado_pedidos')
    .select(COLS)
    .eq('comprador_id', uid)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Pedido[]
}

/** Pedidos que me hicieron como vendedor. */
export async function pedidosRecibidos(): Promise<Pedido[]> {
  const uid = await uidActual()
  const { data, error } = await supabase
    .from('mercado_pedidos')
    .select(COLS)
    .eq('vendedor_id', uid)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Pedido[]
}

export async function cambiarEstadoPedido(
  id: string,
  estado: EstadoPedido,
  revisionActual: number,
): Promise<void> {
  const { error } = await supabase
    .from('mercado_pedidos')
    .update({ estado, revision: revisionActual + 1 })
    .eq('id', id)
  if (error) throw error
}
