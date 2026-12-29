import { useSyncExternalStore } from 'react'
import { mensajeError } from './errores'

let actual: { texto: string } | null = null
let reloj = 0
const oyentes = new Set<() => void>()

function poner(texto: string | null) {
  actual = texto === null ? null : { texto }
  oyentes.forEach((f) => f())
}

/** Muestra un mensaje corto abajo de la pantalla. */
export function avisar(texto: string) {
  window.clearTimeout(reloj)
  poner(texto)
  // Los mensajes largos necesitan más tiempo para leerse.
  reloj = window.setTimeout(() => poner(null), Math.max(2600, texto.length * 70))
}

export function useAviso() {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => void oyentes.delete(f)
    },
    () => actual,
  )
}

/** Hace algo que puede fallar; si falla, explica por qué y devuelve false. */
export async function intentar(accion: () => Promise<unknown>): Promise<boolean> {
  try {
    await accion()
    return true
  } catch (e) {
    avisar(mensajeError(e))
    return false
  }
}
