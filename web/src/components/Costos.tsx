import { useEffect, useState, type FormEvent } from 'react'
import { crearCosto, listarCostos, totalCostos, type Costo } from '../lib/costos'
import { listarLotes, nombreDeLote, type Lote } from '../lib/lotes'
import { CATEGORIAS_COSTO } from '../lib/validacion'
import { mensajeError } from '../lib/errores'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'

const ETIQUETA: Record<string, string> = {
  insumo: 'Insumo',
  mano_obra: 'Mano de obra',
  transporte: 'Transporte',
  maquinaria: 'Maquinaria',
  otro: 'Otro',
}

export function Costos({ fincaId }: { fincaId: string }) {
  const [costos, setCostos] = useState<Costo[]>([])
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [categoria, setCategoria] = useState<string>('insumo')
  const [loteId, setLoteId] = useState('')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoyRD())
  const [descripcion, setDescripcion] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const [cs, ls] = await Promise.all([listarCostos(fincaId), listarLotes(fincaId)])
      setCostos(cs)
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

  async function onCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await crearCosto({
        fincaId,
        loteId: loteId || null,
        categoria,
        monto: Number(monto),
        fecha,
        descripcion,
      })
      setMonto('')
      setDescripcion('')
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onQuitar(c: Costo) {
    if (!confirm(`¿Quitar este gasto de RD$ ${c.monto}?`)) return
    setError(null)
    try {
      await quitarRegistro('costos', c.id, c.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  const total = totalCostos(costos)

  return (
    <>
      <section className="panel">
        <h2>Nuevo gasto</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Categoría
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS_COSTO.map((c) => (
                <option key={c} value={c}>
                  {ETIQUETA[c]}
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
            Monto (RD$)
            <input
              type="number"
              min="0"
              step="0.01"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="1500"
            />
          </label>
          <label>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <label>
            Descripción
            <input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Opcional"
            />
          </label>
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Agregar'}
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Gastos · Total: RD$ {total.toLocaleString('es-DO')}</h2>
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : costos.length === 0 ? (
          <p className="nota">Sin gastos registrados en esta finca.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Categoría</th>
                <th>Lote</th>
                <th>Descripción</th>
                <th>Monto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {costos.map((c) => (
                <tr key={c.id}>
                  <td data-label="Fecha">{c.fecha}</td>
                  <td data-label="Categoría">{ETIQUETA[c.categoria] ?? c.categoria}</td>
                  <td data-label="Lote">{nombreDeLote(lotes, c.lote_id)}</td>
                  <td data-label="Descripción">{c.descripcion ?? '—'}</td>
                  <td data-label="Monto">RD$ {Number(c.monto).toLocaleString('es-DO')}</td>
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
