// Navegación por `#/ruta`: el botón atrás del teléfono funciona y no hace falta
// configurar nada en el servidor.
import { useSyncExternalStore } from 'react'

let pasos = 0

const leer = () => window.location.hash.replace(/^#/, '') || '/'

export function useRuta(): string {
  return useSyncExternalStore((f) => {
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, leer)
}

export function ir(ruta: string) {
  if (ruta === leer()) return
  pasos++
  window.location.hash = ruta
  window.scrollTo(0, 0)
}

/** Vuelve atrás, o a `respaldo` si se entró directo por un enlace. */
export function volver(respaldo = '/') {
  if (pasos > 0) {
    pasos--
    window.history.back()
  } else {
    window.location.replace(`#${respaldo}`)
  }
}

export function reiniciarRuta() {
  pasos = 0
  window.location.replace('#/')
}
