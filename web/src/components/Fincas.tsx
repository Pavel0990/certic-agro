import { useState, type FormEvent } from 'react'
import { archivarFinca, crearFincaDeclarada } from '../lib/fincas'
import { mensajeError } from '../lib/errores'
import type { Finca } from '../lib/types'

export function Fincas({
  fincas,
  recargar,
}: {
  fincas: Finca[]
  recargar: () => Promise<void>
}) {
  const [nombre, setNombre] = useState('')
  const [area, setArea] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await crearFincaDeclarada({ nombre, areaTareas: Number(area) })
      setNombre('')
      setArea('')
      await recargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onArchivar(f: Finca) {
    if (!confirm(`¿Archivar la finca "${f.nombre}"? No se borra, solo se oculta.`)) return
    setError(null)
    try {
      await archivarFinca(f.id, f.revision)
      await recargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Nueva finca</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Nombre
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Finca La Esperanza"
            />
          </label>
          <label>
            Área (tareas)
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="25"
            />
          </label>
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Crear finca'}
          </button>
        </form>
        <p className="nota">
          Una tarea son 628.86 m². El área en m² se calcula sola.
        </p>
      </section>

      <section className="panel">
        <h2>Mis fincas ({fincas.length})</h2>
        {error && <p className="error">{error}</p>}
        {fincas.length === 0 ? (
          <p className="nota">Aún no tienes fincas. Crea la primera arriba.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tareas</th>
                <th>m²</th>
                <th>Creada</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {fincas.map((f) => (
                <tr key={f.id}>
                  <td data-label="Nombre">{f.nombre}</td>
                  <td data-label="Tareas">{f.area_declarada_tareas ?? '—'}</td>
                  <td data-label="m²">{f.area_m2}</td>
                  <td data-label="Creada">{new Date(f.created_at).toLocaleDateString()}</td>
                  <td>
                    <button type="button" className="link" onClick={() => onArchivar(f)}>
                      Archivar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
