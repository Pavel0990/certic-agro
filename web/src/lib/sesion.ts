import { reiniciarRuta } from './ruta'
import { supabase } from './supabase'

/** Sale y deja la app en Inicio, para que la próxima cuenta no caiga en otra pantalla. */
export async function cerrarSesion() {
  reiniciarRuta()
  await supabase.auth.signOut()
}
