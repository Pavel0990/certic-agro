import { supabase, supabaseConfigurado } from './supabase'
import { mensajeError } from './errores'

/**
 * Vista pública de una labor compartida por token (ruta /t#<token>).
 *
 * Alineado al backend (0001_init.sql):
 * - El token NO es un id: es un secreto opaco de ~244 bits. El servidor guarda
 *   solo su hash (`enlaces_tarea.token_hash`); el token completo se ve una vez.
 * - La lectura pública va por la función `tarea_por_token(p_token)` (SECURITY
 *   DEFINER, STABLE), concedida a `anon`: proyección fija, sin datos del
 *   productor ni del colaborador.
 * - El enlace lleva el token en el **hash** (`/t#<token>`) a propósito: el hash
 *   no se envía al servidor, así el secreto no queda en logs de acceso.
 */

/** Columnas que expone `tarea_por_token` (orden/nombre fijos en el backend). */
export interface LaborPublica {
  labor: string
  titulo: string
  instrucciones: string | null
  fecha_programada: string
  estado: string
  finca: string | null
  lote: string | null
  vence: string
}

export type ResultadoPublico =
  | { estado: 'sin-config' }
  | { estado: 'sin-token' }
  | { estado: 'ok'; labor: LaborPublica }
  | { estado: 'error'; mensaje: string }

/** Ruta (sin el hash) de la vista pública. */
export const RUTA_PUBLICA = '/t'

/** ¿La ubicación actual corresponde a la vista pública? (pura) */
export function esRutaPublica(pathname: string): boolean {
  return pathname === RUTA_PUBLICA || pathname === RUTA_PUBLICA + '/'
}

/**
 * Extrae el token del hash de la URL (`#<token>`). Devuelve null si no hay.
 * Función pura: recibe el hash, no toca window.
 */
export function tokenDesdeHash(hash: string): string | null {
  const limpio = decodeURIComponent((hash ?? '').replace(/^#/, '')).trim()
  return limpio.length > 0 ? limpio : null
}

/** Construye la URL pública compartible para un token. Pura. */
export function urlVistaPublica(token: string, origin = ''): string {
  const base = origin.replace(/\/+$/, '')
  return `${base}${RUTA_PUBLICA}#${encodeURIComponent(token)}`
}

/**
 * Carga la labor pública por token. No lanza: devuelve un estado para que la
 * vista decida qué mostrar (enlace inválido/expirado, servidor sin configurar…).
 */
export async function cargarLaborPublica(token: string | null): Promise<ResultadoPublico> {
  if (!supabaseConfigurado) return { estado: 'sin-config' }
  if (!token) return { estado: 'sin-token' }
  try {
    const { data, error } = await supabase.rpc('tarea_por_token', { p_token: token })
    if (error) throw error
    const fila = Array.isArray(data) ? data[0] : data
    if (!fila) return { estado: 'error', mensaje: 'Este enlace no es válido o ya expiró.' }
    return { estado: 'ok', labor: fila as LaborPublica }
  } catch (err) {
    return { estado: 'error', mensaje: mensajeError(err) }
  }
}
