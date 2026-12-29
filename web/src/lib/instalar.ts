// El navegador ofrece instalar una sola vez, al cargar: hay que guardarlo antes
// de que se abra la pantalla que tiene el botón.
import { useSyncExternalStore } from 'react'

interface EventoInstalar extends Event {
  prompt(): Promise<unknown>
}

let oferta: EventoInstalar | null = null
const oyentes = new Set<() => void>()

function poner(e: EventoInstalar | null) {
  oferta = e
  oyentes.forEach((f) => f())
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  poner(e as EventoInstalar)
})
window.addEventListener('appinstalled', () => poner(null))

/** Función para instalar, o null si el navegador no lo ofrece. */
export function useInstalar(): (() => void) | null {
  const e = useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => void oyentes.delete(f)
    },
    () => oferta,
  )
  if (!e) return null
  return () => {
    void e.prompt()
    poner(null)
  }
}
