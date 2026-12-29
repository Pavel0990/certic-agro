import { useEffect, useState, type FormEvent } from 'react'
import { archivarLote, crearLoteDeclarado, listarLotes, type Lote } from '../lib/lotes'
import { mensajeError } from '../lib/errores'

export function Lotes({ fincaId }: { fincaId: string }) {
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [nombre, setNombre] = useState('')
  const [area, setArea] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      setLotes(await listarLotes(fincaId))
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fincaId])

  async function onCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await crearLoteDeclarado({
        fincaId,
        nombre,
        areaTareas: area.trim() === '' ? null : Number(area),
      })
      setNombre('')
      setArea('')
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onArchivar(l: Lote) {
    if (!confirm(`¿Archivar el lote "${l.nombre}"?`)) return
    setError(null)
    try {
      await archivarLote(l.id, l.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Nuevo lote</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Nombre
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Lote norte"
            />
          </label>
          <label>
            Área (tareas, opcional)
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="—"
            />
          </label>
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Crear lote'}
          </button>
        </form>
        <p className="nota">El área del lote es opcional. El lote pertenece a la finca activa.</p>
      </section>

      <section className="panel">
        <h2>Lotes ({lotes.length})</h2>
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : lotes.length === 0 ? (
          <p className="nota">Esta finca no tiene lotes. Puedes trabajar sin lotes si prefieres.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tareas</th>
                <th>m²</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lotes.map((l) => (
                <tr key={l.id}>
                  <td data-label="Nombre">{l.nombre}</td>
                  <td data-label="Tareas">{l.area_declarada_tareas ?? '—'}</td>
                  <td data-label="m²">{l.area_m2}</td>
                  <td>
                    <button type="button" className="link" onClick={() => onArchivar(l)}>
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
