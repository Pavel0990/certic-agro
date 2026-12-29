import { supabase } from './supabase'
import { etiquetaCosecha } from './cosechas'
import { redondearDinero, validarVenta } from './validacion'

/** Datos mínimos de la cosecha enlazada, embebidos desde PostgREST. */
export interface CosechaEnlazada {
  fecha: string
  cantidad: number
  unidad_id: string
  cinta: string | null
}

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
  // Cosecha de origen (trazabilidad), embebida vía FK (cosecha_id, finca_id).
  cosechas?: CosechaEnlazada | null
}

const COLS =
  'id, finca_id, cosecha_id, comprador, cantidad, unidad_id, precio_unitario, total, fecha, monto_cobrado, fecha_ultimo_cobro, revision, created_at, cosechas(fecha, cantidad, unidad_id, cinta)'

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
  return (data ?? []) as unknown as Venta[]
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
  cosechaId?: string | null
}): Promise<void> {
  const v = validarVenta(params)
  if (!v.ok) throw new Error(v.errores.join('. '))

  const payload = {
    id: crypto.randomUUID(),
    productor_id: await uidActual(),
    finca_id: params.fincaId,
    // Cosecha de origen (opcional). El servidor exige que sea de ESTA finca.
    cosecha_id: params.cosechaId || null,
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

/** Suma un cobro a una venta que quedó debiendo. */
export async function registrarCobro(v: Venta, monto: number, fecha: string): Promise<void> {
  if (!Number.isFinite(monto) || monto <= 0) throw new Error('El cobro debe ser mayor que 0')
  if (monto > porCobrar(v)) throw new Error('El cobro no puede superar lo que falta por cobrar')
  const { error } = await supabase
    .from('ventas')
    .update({
      monto_cobrado: redondearDinero(Number(v.monto_cobrado) + monto),
      fecha_ultimo_cobro: fecha,
      revision: v.revision + 1,
    })
    .eq('id', v.id)
  if (error) throw error
}

/** Texto de trazabilidad de la cosecha enlazada a una venta, o '—' si no hay. */
export function origenVenta(v: Pick<Venta, 'cosechas'>): string {
  return v.cosechas ? etiquetaCosecha(v.cosechas) : '—'
}

/** Lo que falta por cobrar de una venta (total - cobrado). */
export function porCobrar(v: Pick<Venta, 'total' | 'monto_cobrado'>): number {
  return redondearDinero(Number(v.total) - Number(v.monto_cobrado))
}

export function totalVendido(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + Number(v.total), 0)
}

export function totalPorCobrar(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + porCobrar(v), 0)
}
