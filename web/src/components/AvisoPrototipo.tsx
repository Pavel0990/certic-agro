import { reiniciarPrototipo } from '../lib/supabase'

/** Deja claro dónde quedan los datos mientras no hay servidor. */
export function AvisoPrototipo() {
  function onReiniciar() {
    if (
      !confirm(
        '¿Volver a los datos de ejemplo? Se borra todo lo que escribiste en este prototipo, de todas las cuentas. No se puede deshacer.',
      )
    )
      return
    reiniciarPrototipo()
    window.location.reload()
  }

  return (
    <p className="prototipo">
      <span>
        <strong>Prototipo.</strong> Los datos se guardan solo en este navegador.
      </span>
      <button type="button" onClick={onReiniciar}>
        Reiniciar
      </button>
    </p>
  )
}
