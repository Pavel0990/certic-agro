import { useEffect, useState, type FormEvent } from 'react'
import {
  ESTADOS_COTIZABLES,
  cotizarLogistica,
  listarLogisticaAdmin,
  type LogisticaAdmin,
} from '../lib/admin'
import { ESTADOS_LOGISTICA, type EstadoLogistica } from '../lib/logistica'
import { mensajeError } from '../lib/errores'

function rd(n: number | null): string {
  return n == null ? '—' : 'RD$ ' + Number(n).toLocaleString('es-DO')
}

export function AdminLogistica() {
  const [items, setItems] = useState<LogisticaAdmin[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editando, setEditando] = useState<string | null>(null)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      setItems(await listarLogisticaAdmin())
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargar()
  }, [])

  if (cargando) return <p>Cargando…</p>

  return (
    <section className="panel">
      <h2>Logística · solicitudes ({items.length})</h2>
      <p className="nota">
        Gestión de envíos entre productor y comprador. Pon el costo estimado y mueve el estado.
      </p>
      {error && <p className="error">{error}</p>}
      {items.length === 0 ? (
        <p className="nota">No hay solicitudes de logística.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Publicación</th>
              <th>Cant.</th>
              <th>Origen → Destino</th>
              <th>Estado</th>
              <th>Costo</th>
              <th>Contacto</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((l) => (
              <tr key={l.id}>
                <td data-label="Publicación">{l.mercado_pedidos?.mercado_publicaciones?.titulo ?? '—'}</td>
                <td data-label="Cant.">{l.mercado_pedidos?.cantidad ?? '—'}</td>
                <td data-label="Origen → Destino">
                  {l.origen} → {l.destino}
                  {l.notas ? ` · ${l.notas}` : ''}
                </td>
                <td data-label="Estado">
                  <span className={`chip ${l.estado}`}>{ESTADOS_LOGISTICA[l.estado]}</span>
                </td>
                <td data-label="Costo">{rd(l.costo_estimado)}</td>
                <td data-label="Contacto">{l.mercado_pedidos?.mercado_publicaciones?.contacto_whatsapp ?? '—'}</td>
                <td className="acciones">
                  {editando === l.id ? (
                    <FormCotizar
                      actual={l}
                      onListo={() => {
                        setEditando(null)
                        void cargar()
                      }}
                      onCancelar={() => setEditando(null)}
                    />
                  ) : (
                    <button type="button" className="link ok" onClick={() => setEditando(l.id)}>
                      Cotizar / gestionar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function FormCotizar({
  actual,
  onListo,
  onCancelar,
}: {
  actual: LogisticaAdmin
  onListo: () => void
  onCancelar: () => void
}) {
  const [costo, setCosto] = useState(actual.costo_estimado?.toString() ?? '')
  const [estado, setEstado] = useState<EstadoLogistica>(
    ESTADOS_COTIZABLES.includes(actual.estado) ? actual.estado : 'cotizada',
  )
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await cotizarLogistica(actual.id, costo.trim() === '' ? null : Number(costo), estado)
      onListo()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="pedidoform">
      <label>
        Costo estimado (RD$)
        <input
          type="number"
          min="0"
          step="0.01"
          value={costo}
          onChange={(e) => setCosto(e.target.value)}
        />
      </label>
      <label>
        Estado
        <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoLogistica)}>
          {ESTADOS_COTIZABLES.map((s) => (
            <option key={s} value={s}>
              {ESTADOS_LOGISTICA[s]}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="error">{error}</p>}
      <div className="acciones">
        <button type="submit" className="primary" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="link" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
