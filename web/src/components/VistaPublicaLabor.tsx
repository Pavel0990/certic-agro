import { useEffect, useState } from 'react'
import { ESTADOS_TAREA, type EstadoTarea } from '../lib/tareas'
import { cargarLaborPublica, tokenDesdeHash, type ResultadoPublico } from '../lib/publico'

/**
 * Vista pública de una labor compartida (ruta /t#<token>).
 * No requiere sesión: es para un trabajador que recibe el enlace.
 */
export function VistaPublicaLabor() {
  const [res, setRes] = useState<ResultadoPublico | null>(null)

  useEffect(() => {
    const token = tokenDesdeHash(window.location.hash)
    void cargarLaborPublica(token).then(setRes)
  }, [])

  return (
    <div className="card publico">
      <h1>CERTIC AGRO</h1>
      <p className="sub">Labor compartida</p>

      {res === null && <p>Cargando…</p>}

      {res?.estado === 'sin-token' && <p className="nota">El enlace no incluye una labor.</p>}

      {res?.estado === 'sin-config' && (
        <p className="nota">
          La vista pública aún no está disponible. Falta configurar el servidor.
        </p>
      )}

      {res?.estado === 'error' && <p className="error">{res.mensaje}</p>}

      {res?.estado === 'ok' && (
        <dl className="detalle">
          <dt>Labor</dt>
          <dd>
            <strong>{res.labor.titulo}</strong> · {res.labor.labor}
          </dd>
          {res.labor.finca && (
            <>
              <dt>Finca</dt>
              <dd>{res.labor.finca}</dd>
            </>
          )}
          {res.labor.lote && (
            <>
              <dt>Lote</dt>
              <dd>{res.labor.lote}</dd>
            </>
          )}
          <dt>Fecha</dt>
          <dd>{res.labor.fecha_programada}</dd>
          <dt>Estado</dt>
          <dd>
            <span className={`chip ${res.labor.estado}`}>{ESTADOS_TAREA[res.labor.estado as EstadoTarea] ?? res.labor.estado}</span>
          </dd>
          {res.labor.instrucciones && (
            <>
              <dt>Instrucciones</dt>
              <dd>{res.labor.instrucciones}</dd>
            </>
          )}
        </dl>
      )}

      {res?.estado === 'ok' && (
        <p className="pie">
          Enlace válido hasta {new Date(res.labor.vence).toLocaleDateString()} · Solo lectura
        </p>
      )}
      {res?.estado !== 'ok' && <p className="pie">Solo lectura · CERTIC AGRO</p>}
    </div>
  )
}
