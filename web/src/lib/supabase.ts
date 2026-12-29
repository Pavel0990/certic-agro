import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { almacenEnMemoria, crearClienteLocal, reiniciarLocal } from './local/cliente'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** true cuando el .env tiene URL y anon key configuradas. */
export const supabaseConfigurado = Boolean(url && anonKey)

/** Sin servidor configurado, la app funciona como prototipo en este navegador. */
export const modoPrototipo = !supabaseConfigurado

const almacen = typeof localStorage === 'undefined' ? almacenEnMemoria() : localStorage

// Cliente único. El local solo cubre la parte de supabase-js que usa esta app.
export const supabase: SupabaseClient =
  url && anonKey
    ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
    : (crearClienteLocal(almacen) as unknown as SupabaseClient)

export function reiniciarPrototipo() {
  reiniciarLocal(almacen)
}
