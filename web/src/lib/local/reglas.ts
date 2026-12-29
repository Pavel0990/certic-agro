// Lo que en producción hacen los triggers, CHECK y políticas RLS de
// supabase/migrations. Aquí se repite lo necesario para que el prototipo se
// comporte igual; la fuente de verdad sigue siendo el SQL.
import type { BaseLocal, Fila, Tabla } from './datos'

export class ErrorLocal extends Error {
  constructor(
    message: string,
    public code = 'P0001',
  ) {
    super(message)
  }
}

const DE_FINCA: Tabla[] = ['lotes', 'tareas', 'costos', 'cosechas', 'ventas']
const DEL_PRODUCTOR: Tabla[] = ['fincas', ...DE_FINCA]
const CON_REVISION: Tabla[] = [
  'fincas',
  'lotes',
  'costos',
  'cosechas',
  'ventas',
  'mercado_publicaciones',
  'mercado_pedidos',
]
const CATALOGOS: Tabla[] = ['cultivos', 'tipos_labor', 'unidades']

const COLUMNAS_PERFIL = ['nombre', 'telefono', 'provincia', 'municipio']

const redondear = (n: number) => Math.round(n * 100 + 1e-6) / 100
const permiso = () => new ErrorLocal('Sin permiso', '42501')
const check = () => new ErrorLocal('Valor inválido', '23514')
const referencia = () => new ErrorLocal('Referencia inexistente', '23503')

export function esAdminLocal(db: BaseLocal, uid: string | null): boolean {
  return db.tablas.perfiles.some((p) => p.id === uid && p.rol === 'admin')
}

export function puedeVer(db: BaseLocal, tabla: Tabla, f: Fila, uid: string | null): boolean {
  if (tabla === 'mercado_publicaciones' && f.estado === 'activa' && !f.deleted_at) return true
  if (!uid) return false
  if (CATALOGOS.includes(tabla)) return true
  if (tabla === 'perfiles') return f.id === uid
  if (DEL_PRODUCTOR.includes(tabla)) return f.productor_id === uid
  return f.vendedor_id === uid || f.comprador_id === uid || esAdminLocal(db, uid)
}

function puedeEditar(tabla: Tabla, f: Fila, uid: string): boolean {
  if (tabla === 'perfiles') return f.id === uid
  if (DEL_PRODUCTOR.includes(tabla)) return f.productor_id === uid
  if (tabla === 'mercado_publicaciones') return f.vendedor_id === uid
  if (tabla === 'mercado_pedidos') return f.vendedor_id === uid || f.comprador_id === uid
  if (tabla === 'mercado_logistica') return f.comprador_id === uid
  return false
}

/** Referencias, valores permitidos y columnas calculadas. Modifica `f`. */
function revisarFila(db: BaseLocal, tabla: Tabla, f: Fila) {
  const t = db.tablas
  const area = f.area_declarada_tareas as number | null | undefined

  if (tabla === 'fincas' || tabla === 'lotes') {
    if (area != null ? !(area > 0) : tabla === 'fincas') throw check()
    f.area_m2 = redondear((area ?? 0) * 628.86)
    if (tabla === 'fincas') f.area_tareas = (f.area_m2 as number) / 628.86
  }

  if (DE_FINCA.includes(tabla)) {
    const finca = t.fincas.find((x) => x.id === f.finca_id && x.productor_id === f.productor_id)
    if (!finca) throw referencia()
    if (finca.deleted_at && !f.deleted_at) throw new ErrorLocal('La finca está archivada')
    const enFinca = (filas: Fila[], id: unknown) =>
      id == null || filas.some((x) => x.id === id && x.finca_id === f.finca_id)
    if (!enFinca(t.lotes, f.lote_id) || !enFinca(t.cosechas, f.cosecha_id)) throw referencia()
  }

  if (tabla === 'tareas' && !t.tipos_labor.some((x) => x.id === f.tipo_labor_id)) throw referencia()
  if (tabla === 'costos') {
    if (!((f.monto as number) >= 0)) throw check()
    if (f.tarea_id) {
      const labor = t.tareas.find((x) => x.id === f.tarea_id && x.finca_id === f.finca_id)
      if (!labor) throw referencia()
      if (f.lote_id && f.lote_id !== labor.lote_id)
        throw new ErrorLocal('El lote del gasto no coincide con el lote de la labor')
      f.lote_id = labor.lote_id
    }
  }
  if (tabla === 'cosechas' || tabla === 'ventas') {
    if (!((f.cantidad as number) > 0)) throw check()
    if (!t.unidades.some((x) => x.id === f.unidad_id)) throw referencia()
  }
  if (tabla === 'ventas') {
    const cobrado = f.monto_cobrado as number
    if (!((f.precio_unitario as number) >= 0)) throw check()
    f.total = redondear((f.cantidad as number) * (f.precio_unitario as number))
    if (!(cobrado >= 0 && cobrado <= (f.total as number))) throw check()
    if (cobrado > 0 && !f.fecha_ultimo_cobro) throw check()
  }
  if (tabla === 'mercado_pedidos' && !((f.cantidad as number) > 0)) throw check()
}

function completarMercado(db: BaseLocal, tabla: Tabla, f: Fila, uid: string) {
  if (tabla === 'mercado_pedidos') {
    const pub = db.tablas.mercado_publicaciones.find(
      (p) => p.id === f.publicacion_id && !p.deleted_at,
    )
    if (!pub) throw new ErrorLocal('La publicación no existe')
    if (pub.estado !== 'activa') throw new ErrorLocal('La publicación no está activa')
    if (pub.vendedor_id === f.comprador_id)
      throw new ErrorLocal('No puedes pedir tu propia publicación')
    if (pub.cantidad_disponible != null && (f.cantidad as number) > (pub.cantidad_disponible as number))
      throw new ErrorLocal('No hay tanta cantidad disponible')
    f.vendedor_id = pub.vendedor_id
  }
  if (tabla === 'mercado_logistica') {
    const pedido = db.tablas.mercado_pedidos.find((p) => p.id === f.pedido_id)
    if (!pedido) throw new ErrorLocal('El pedido no existe')
    if (pedido.comprador_id !== uid)
      throw new ErrorLocal('Solo el comprador solicita la logística')
    if (db.tablas.mercado_logistica.some((l) => l.pedido_id === f.pedido_id))
      throw new ErrorLocal('Duplicado', '23505')
    f.comprador_id = pedido.comprador_id
    f.vendedor_id = pedido.vendedor_id
  }
}

/** Quién puede mover cada estado del mercado (migración 0004). */
function revisarEstado(tabla: Tabla, f: Fila, nueva: Fila, uid: string) {
  if (nueva.estado === f.estado) return
  const paso = `${f.estado}>${nueva.estado}`
  if (tabla === 'mercado_pedidos') {
    const permitidos =
      uid === f.vendedor_id
        ? ['pendiente>aceptado', 'pendiente>rechazado', 'aceptado>completado']
        : ['pendiente>cancelado']
    if (!permitidos.includes(paso))
      throw new ErrorLocal('Ese cambio no está permitido en este pedido')
  }
  if (
    tabla === 'mercado_logistica' &&
    !['solicitada>cancelada', 'cotizada>cancelada'].includes(paso)
  )
    throw new ErrorLocal('Solo el equipo Certic puede cambiar el estado del envío')
}

const POR_DEFECTO: Partial<Record<Tabla, Record<string, unknown>>> = {
  mercado_publicaciones: { estado: 'activa', moneda: 'DOP', operacion: 'venta', detalles: {} },
  mercado_pedidos: { estado: 'pendiente', quiere_logistica: false },
  mercado_logistica: { estado: 'solicitada', costo_estimado: null },
  tareas: { estado: 'pendiente', serie_id: null, completada_at: null },
}

export function insertarFila(
  db: BaseLocal,
  tabla: Tabla,
  datos: Record<string, unknown>,
  uid: string | null,
): Fila {
  if (!uid) throw permiso()
  const ahora = new Date().toISOString()
  const f: Fila = {
    id: crypto.randomUUID(),
    revision: 1,
    created_at: ahora,
    updated_at: ahora,
    deleted_at: null,
    ...POR_DEFECTO[tabla],
    ...datos,
  }
  completarMercado(db, tabla, f, uid)
  // En un pedido, solo el comprador puede crearlo.
  const duenio = tabla === 'mercado_pedidos' ? f.comprador_id === uid : puedeEditar(tabla, f, uid)
  if (!duenio || tabla === 'perfiles') throw permiso()
  if (db.tablas[tabla].some((x) => x.id === f.id)) throw new ErrorLocal('Duplicado', '23505')
  revisarFila(db, tabla, f)
  db.tablas[tabla].push(f)
  return f
}

export function actualizarFila(
  db: BaseLocal,
  tabla: Tabla,
  f: Fila,
  cambios: Record<string, unknown>,
  uid: string | null,
) {
  // Como en RLS: lo ajeno no da error, simplemente no se toca.
  if (!uid || !puedeEditar(tabla, f, uid)) return
  if (tabla === 'perfiles' && Object.keys(cambios).some((c) => !COLUMNAS_PERFIL.includes(c)))
    throw permiso()
  const nueva: Fila = { ...f, ...cambios, id: f.id, updated_at: new Date().toISOString() }
  if (!puedeEditar(tabla, nueva, uid)) throw permiso()
  if (CON_REVISION.includes(tabla) && nueva.revision !== (f.revision as number) + 1)
    throw new ErrorLocal('Conflicto de revisión', '40001')
  if (DEL_PRODUCTOR.includes(tabla) && f.deleted_at && !nueva.deleted_at)
    throw new ErrorLocal('Registro archivado: no se puede reactivar desde la app')
  revisarEstado(tabla, f, nueva, uid)
  revisarFila(db, tabla, nueva)
  Object.assign(f, nueva)
  // Sin pedido no hay envío (migración 0004).
  if (tabla === 'mercado_pedidos' && ['rechazado', 'cancelado'].includes(f.estado as string)) {
    const envio = db.tablas.mercado_logistica.find((l) => l.pedido_id === f.id)
    if (envio && ['solicitada', 'cotizada'].includes(envio.estado as string))
      envio.estado = 'cancelada'
  }
}

export function aceptarTerminosLocal(db: BaseLocal, version: string, uid: string | null) {
  const f = db.tablas.perfiles.find((p) => p.id === uid)
  if (f) Object.assign(f, { terminos_version: version, terminos_at: new Date().toISOString() })
}

export function cotizar(
  db: BaseLocal,
  args: { p_id: string; p_costo: number | null; p_estado?: string },
  uid: string | null,
) {
  if (!esAdminLocal(db, uid)) throw new ErrorLocal('Solo el equipo Certic puede cotizar')
  if (args.p_costo != null && !(args.p_costo >= 0)) throw check()
  const f = db.tablas.mercado_logistica.find((l) => l.id === args.p_id)
  if (f) {
    f.costo_estimado = args.p_costo
    f.estado = args.p_estado ?? 'cotizada'
  }
}
