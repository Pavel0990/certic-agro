import { useEffect, useState, type FormEvent } from 'react'
import { crearCosecha, listarCosechas, type Cosecha } from '../lib/cosechas'
import { listarUnidades, type Unidad } from '../lib/catalogos'
import { listarLotes, nombreDeLote, type Lote } from '../lib/lotes'
import { mensajeError } from '../lib/errores'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'

export function Cosechas({ fincaId }: { fincaId: string }) {
  const [unidades, setUnidades] = useState<Unidad[]>([])
  const [cosechas, setCosechas] = useState<Cosecha[]>([])
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [cantidad, setCantidad] = useState('')
  const [unidadId, setUnidadId] = useState('')
  const [loteId, setLoteId] = useState('')
  const [fecha, setFecha] = useState(hoyRD())
  const [cinta, setCinta] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const [u, cs, ls] = await Promise.all([
        listarUnidades(),
        listarCosechas(fincaId),
        listarLotes(fincaId),
      ])
      setUnidades(u)
      setCosechas(cs)
      setLotes(ls)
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

  function nombreUnidad(id: string) {
    return unidades.find((u) => u.id === id)?.nombre ?? id
  }

  async function onCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await crearCosecha({
        fincaId,
        loteId: loteId || null,
        cantidad: Number(cantidad),
        unidadId,
        fecha,
        cinta,
      })
      setCantidad('')
      setCinta('')
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onQuitar(c: Cosecha) {
    if (!confirm(`¿Quitar la cosecha del ${c.fecha}?`)) return
    setError(null)
    try {
      await quitarRegistro('cosechas', c.id, c.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Nueva cosecha</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Cantidad
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="120"
            />
          </label>
          <label>
            Unidad
            <select value={unidadId} onChange={(e) => setUnidadId(e.target.value)}>
              <option value="">Elige…</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lote (opcional)
            <select value={loteId} onChange={(e) => setLoteId(e.target.value)}>
              <option value="">Sin lote</option>
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <label>
            Cinta (opcional)
            <input value={cinta} onChange={(e) => setCinta(e.target.value)} placeholder="Azul" />
          </label>
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Agregar'}
          </button>
        </form>
        <p className="nota">Las unidades no se mezclan: cajas y kilos nunca se suman entre sí.</p>
      </section>

      <section className="panel">
        <h2>Cosechas</h2>
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : cosechas.length === 0 ? (
          <p className="nota">Sin cosechas registradas en esta finca.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Lote</th>
                <th>Cantidad</th>
                <th>Unidad</th>
                <th>Cinta</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cosechas.map((c) => (
                <tr key={c.id}>
                  <td data-label="Fecha">{c.fecha}</td>
                  <td data-label="Lote">{nombreDeLote(lotes, c.lote_id)}</td>
                  <td data-label="Cantidad">{c.cantidad}</td>
                  <td data-label="Unidad">{nombreUnidad(c.unidad_id)}</td>
                  <td data-label="Cinta">{c.cinta ?? '—'}</td>
                  <td className="acciones">
                    <button type="button" className="link" onClick={() => onQuitar(c)}>
                      Quitar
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
