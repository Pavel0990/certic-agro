import { useEffect, useState } from 'react'
import { cargarLaborPublica, tokenDesdeHash, type ResultadoPublico } from '../lib/publico'
import { fechaCorta, mayuscula } from '../lib/reglas'
import { ESTADOS_TAREA, type EstadoTarea } from '../lib/tareas'

/** Labor compartida (`/t#<token>`): para quien recibe el enlace, sin cuenta. */
export function VistaPublicaLabor() {
  const [res, setRes] = useState<ResultadoPublico | null>(null)
  useEffect(() => {
    void cargarLaborPublica(tokenDesdeHash(window.location.hash)).then(setRes)
  }, [])

  return (
    <main className="pantalla suelta">
      <p className="etiqueta">CERTIC AGRO · Labor compartida</p>
      {res === null && <p>Cargando…</p>}
      {res?.estado === 'sin-token' && <h1>El enlace no incluye una labor</h1>}
      {res?.estado === 'sin-config' && <h1>Este enlace todavía no está disponible</h1>}
      {res?.estado === 'error' && <h1>{res.mensaje}</h1>}
      {res?.estado === 'ok' && (
        <>
          <h1>{res.labor.titulo}</h1>
          <section className="tarjeta pila-corta">
            <span className={`estado ${res.labor.estado}`}>
              {ESTADOS_TAREA[res.labor.estado as EstadoTarea] ?? res.labor.estado}
            </span>
            <strong>{fechaCorta(res.labor.fecha_programada)}</strong>
            <p>
              {[mayuscula(res.labor.labor), res.labor.finca, res.labor.lote ?? 'Toda la finca']
                .filter(Boolean)
                .join(' · ')}
            </p>
            {res.labor.instrucciones && <p>{res.labor.instrucciones}</p>}
          </section>
          <p className="etiqueta">
            Solo lectura · válido hasta el {fechaCorta(res.labor.vence.slice(0, 10))}
          </p>
        </>
      )}
    </main>
  )
}
