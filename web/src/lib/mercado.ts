import { supabase } from './supabase'

export type TipoMercado = 'producto' | 'agroquimico' | 'finca'
export type OperacionMercado = 'venta' | 'alquiler'
export type EstadoPublicacion = 'activa' | 'pausada' | 'vendida' | 'archivada'

export interface Publicacion {
  id: string
  vendedor_id: string
  tipo: TipoMercado
  operacion: OperacionMercado
  titulo: string
  descripcion: string | null
  categoria: string | null
  precio: number | null
  moneda: string
  unidad: string | null
  cantidad_disponible: number | null
  provincia: string | null
  municipio: string | null
  contacto_nombre: string | null
  contacto_whatsapp: string | null
  detalles: Record<string, unknown>
  estado: EstadoPublicacion
  revision: number
  created_at: string
}

/** Etiquetas legibles de los tipos de publicación. */
export const TIPOS: { id: TipoMercado; etiqueta: string }[] = [
  { id: 'producto', etiqueta: 'Productos agrícolas' },
  { id: 'agroquimico', etiqueta: 'Agroquímicos' },
  { id: 'finca', etiqueta: 'Fincas' },
]

/** Subcategorías sugeridas por tipo (el usuario puede escribir otra). */
export const CATEGORIAS: Record<TipoMercado, string[]> = {
  producto: ['Banano', 'Plátano', 'Guineo', 'Yuca', 'Aguacate', 'Otro'],
  agroquimico: ['Abono', 'Fertilizante', 'Fungicida', 'Herbicida', 'Insecticida', 'Riego', 'Otro'],
  finca: ['Bananera', 'Arrozal', 'Ganadera', 'Mixta', 'Terreno', 'Otro'],
}

/** Unidades sugeridas para productos/agroquímicos. */
export const UNIDADES = ['saco', 'quintal', 'caja', 'galón', 'litro', 'libra', 'kilo', 'unidad']

export function etiquetaTipo(tipo: TipoMercado): string {
  return TIPOS.find((t) => t.id === tipo)?.etiqueta ?? tipo
}

/**
 * Precio formateado para mostrar. Pura.
 * Ej.: "RD$ 1,200 / saco", "RD$ 2,500,000", "A convenir".
 */
export function formatoPrecio(p: Pick<Publicacion, 'precio' | 'moneda' | 'unidad'>): string {
  if (p.precio == null) return 'A convenir'
  const simbolo = p.moneda === 'DOP' ? 'RD$' : (p.moneda ?? '') + ' '
  const monto = `${simbolo} ${Number(p.precio).toLocaleString('es-DO')}`.trim()
  return p.unidad ? `${monto} / ${p.unidad}` : monto
}

export interface NuevaPublicacion {
  tipo: TipoMercado
  operacion?: OperacionMercado
  titulo: string
  descripcion?: string
  categoria?: string
  precio?: number | null
  unidad?: string
  cantidadDisponible?: number | null
  provincia?: string
  municipio?: string
  contactoNombre?: string
  contactoWhatsapp?: string
  detalles?: Record<string, unknown>
}

export interface ResultadoValidacion {
  ok: boolean
  errores: string[]
}

/** Validación pura de una publicación (replica las reglas del esquema para mejor UX). */
export function validarPublicacion(p: NuevaPublicacion): ResultadoValidacion {
  const errores: string[] = []
  if (!p.titulo || p.titulo.trim().length === 0) errores.push('El título es obligatorio')
  if (!p.tipo) errores.push('Elige el tipo de publicación')
  if (p.precio != null && (Number.isNaN(p.precio) || p.precio < 0)) {
    errores.push('El precio no puede ser negativo')
  }
  if (
    p.cantidadDisponible != null &&
    (Number.isNaN(p.cantidadDisponible) || p.cantidadDisponible < 0)
  ) {
    errores.push('La cantidad no puede ser negativa')
  }
  return { ok: errores.length === 0, errores }
}

const COLS =
  'id, vendedor_id, tipo, operacion, titulo, descripcion, categoria, precio, moneda, unidad, cantidad_disponible, provincia, municipio, contacto_nombre, contacto_whatsapp, detalles, estado, revision, created_at'

async function uidActual(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  const uid = data.user?.id
  if (!uid) throw new Error('No hay sesión activa')
  return uid
}

/** Vitrina pública: publicaciones activas, con filtro opcional por tipo y texto. */
export async function listarPublicaciones(filtro?: {
  tipo?: TipoMercado
  texto?: string
}): Promise<Publicacion[]> {
  let q = supabase
    .from('mercado_publicaciones')
    .select(COLS)
    .is('deleted_at', null)
    .eq('estado', 'activa')
    .order('created_at', { ascending: false })
  if (filtro?.tipo) q = q.eq('tipo', filtro.tipo)
  if (filtro?.texto && filtro.texto.trim()) {
    // Comas y paréntesis son sintaxis del filtro de PostgREST: rompen la consulta.
    const t = `%${filtro.texto.replace(/[,()"\\%]/g, ' ').trim()}%`
    q = q.or(`titulo.ilike.${t},descripcion.ilike.${t},categoria.ilike.${t}`)
  }
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as unknown as Publicacion[]
}

/** Publicaciones del vendedor en sesión (incluye pausadas/vendidas). */
export async function misPublicaciones(): Promise<Publicacion[]> {
  const uid = await uidActual()
  const { data, error } = await supabase
    .from('mercado_publicaciones')
    .select(COLS)
    .eq('vendedor_id', uid)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Publicacion[]
}

export async function crearPublicacion(p: NuevaPublicacion): Promise<void> {
  const v = validarPublicacion(p)
  if (!v.ok) throw new Error(v.errores.join('. '))
  const payload = {
    vendedor_id: await uidActual(),
    tipo: p.tipo,
    operacion: p.operacion ?? 'venta',
    titulo: p.titulo.trim(),
    descripcion: p.descripcion?.trim() || null,
    categoria: p.categoria?.trim() || null,
    precio: p.precio ?? null,
    unidad: p.unidad?.trim() || null,
    cantidad_disponible: p.cantidadDisponible ?? null,
    provincia: p.provincia?.trim() || null,
    municipio: p.municipio?.trim() || null,
    contacto_nombre: p.contactoNombre?.trim() || null,
    contacto_whatsapp: p.contactoWhatsapp?.trim() || null,
    detalles: p.detalles ?? {},
  }
  const { error } = await supabase.from('mercado_publicaciones').insert(payload)
  if (error) throw error
}

/** Cambia el estado de una publicación propia (pausar, marcar vendida, etc.). */
export async function cambiarEstadoPublicacion(
  id: string,
  estado: EstadoPublicacion,
  revisionActual: number,
): Promise<void> {
  const { error } = await supabase
    .from('mercado_publicaciones')
    .update({ estado, revision: revisionActual + 1 })
    .eq('id', id)
  if (error) throw error
}

/** Borrado suave de una publicación propia. */
export async function archivarPublicacion(id: string, revisionActual: number): Promise<void> {
  const { error } = await supabase
    .from('mercado_publicaciones')
    .update({ deleted_at: new Date().toISOString(), estado: 'archivada', revision: revisionActual + 1 })
    .eq('id', id)
  if (error) throw error
}
