import { supabase } from './supabase'
import type { Perfil } from './types'

/** Debe coincidir con `terminos_version_vigente` de supabase/seed.sql. */
export const TERMINOS_VERSION = '2026-12'

export async function leerPerfil(id: string): Promise<Perfil> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, telefono, provincia, municipio, rol, verificado, terminos_version')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Perfil
}

export async function guardarPerfil(
  id: string,
  d: { nombre: string; telefono: string; provincia: string; municipio: string },
): Promise<void> {
  if (!d.nombre.trim()) throw new Error('Escribe tu nombre')
  const { error } = await supabase
    .from('perfiles')
    .update({
      nombre: d.nombre.trim(),
      telefono: d.telefono.trim() || null,
      provincia: d.provincia.trim() || null,
      municipio: d.municipio.trim() || null,
    })
    .eq('id', id)
  if (error) throw error
}

/** La fecha de aceptación la pone el servidor. */
export async function aceptarTerminos(): Promise<void> {
  const { error } = await supabase.rpc('aceptar_terminos', { p_version: TERMINOS_VERSION })
  if (error) throw error
}
