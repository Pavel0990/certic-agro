import { supabase } from './supabase'
import { validarVenta } from './validacion'

export interface Venta {
  id: string
  finca_id: string
  cosecha_id: string | null
  comprador: string
  cantidad: number
  unidad_id: string
  precio_unitario: number
  total: number
  fecha: string
  monto_cobrado: number
  fecha_ultimo_cobro: string | null
  revision: number
  created_at: string
}

const COLS =
  'id, finca_id, cosecha_id, comprador, cantidad, unidad_id, precio_unitario, total, fecha, monto_cobrado, fecha_ultimo_cobro, revision, created_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

export async function listarVentas(fincaId: string): Promise<Venta[]> {
  const { data, error } = await supabase
    .from('ventas')
    .select(COLS)
    .eq('finca_id', fincaId)
    .is('deleted_at', null)
    .order('fecha', { ascending: false })
  if (error) throw error
  return (data ?? []) as Venta[]
}

export async function crearVenta(params: {
  fincaId: string
  comprador: string
  cantidad: number
  unidadId: string
  precioUnitario: number
  fecha: string
  montoCobrado: number
  fechaUltimoCobro: string | null
}): Promise<void> {
  const v = validarVenta(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    comprador: params.comprador.trim(),
    cantidad: params.cantidad,
    unidad_id: params.unidadId,
    precio_unitario: params.precioUnitario,
    fecha: params.fecha,
    monto_cobrado: params.montoCobrado,
    // El esquema exige fecha_ultimo_cobro cuando hay cobro; null si no se cobró nada.
    fecha_ultimo_cobro: params.montoCobrado > 0 ? params.fechaUltimoCobro : null,
  }
  const { error } = await supabase.from('ventas').insert(payload)
  if (error) throw error
}

/** Lo que falta por cobrar de una venta (total - cobrado). */
export function porCobrar(v: Pick<Venta, 'total' | 'monto_cobrado'>): number {
  return Number(v.total) - Number(v.monto_cobrado)
}

export function totalVendido(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + Number(v.total), 0)
}

export function totalPorCobrar(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + porCobrar(v), 0)
}
