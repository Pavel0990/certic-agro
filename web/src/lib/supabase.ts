import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** true cuando el .env tiene URL y anon key configuradas. */
export const supabaseConfigurado = Boolean(url && anonKey)

if (!supabaseConfigurado) {
  // No lanzamos para que la app pueda mostrar una pantalla de ayuda en vez de romper.
  console.warn(
    '[CERTIC AGRO] Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. ' +
      'Copia web/.env.example a web/.env y rellena los datos de tu proyecto Supabase.',
  )
}

// Cliente único. Si falta configuración usamos valores dummy válidos en forma
// (la app nunca llega a llamarlo porque App.tsx muestra la pantalla de ayuda).
export const supabase = createClient(
  url ?? 'http://localhost:54321',
  anonKey ?? 'public-anon-key-placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  },
)
