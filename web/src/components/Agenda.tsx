import { useEffect, useState, type FormEvent } from 'react'
import { listarTiposLabor, type TipoLabor } from '../lib/catalogos'
import {
  ESTADOS_TAREA,
  completarTarea,
  crearTarea,
  emitirEnlaceTarea,
  listarTareas,
  type Tarea,
} from '../lib/tareas'
import { listarLotes, nombreDeLote, type Lote } from '../lib/lotes'
import { mensajeError } from '../lib/errores'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'
import { enlaceWhatsApp, mensajeWhatsAppTarea } from '../lib/compartir'
import { urlVistaPublica } from '../lib/publico'

export function Agenda({ fincaId, fincaNombre }: { fincaId: string; fincaNombre?: string }) {
  const [tipos, setTipos] = useState<TipoLabor[]>([])
  const [tareas, setTareas] = useState<Tarea[]>([])
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [tipoLaborId, setTipoLaborId] = useState('')
  const [loteId, setLoteId] = useState('')
  const [titulo, setTitulo] = useState('')
  const [fecha, setFecha] = useState(hoyRD())
  const [recurrente, setRecurrente] = useState(false)
  const [recurrenciaDias, setRecurrenciaDias] = useState('7')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const [t, ts, ls] = await Promise.all([
        listarTiposLabor(),
        listarTareas(fincaId),
        listarLotes(fincaId),
      ])
      setTipos(t)
      setTareas(ts)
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
      await crearTarea({
        fincaId,
        loteId: loteId || null,
        tipoLaborId,
        titulo,
        fechaProgramada: fecha,
        recurrenciaDias: recurrente ? Number(recurrenciaDias) : null,
      })
      setTitulo('')
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onCompletar(t: Tarea) {
    setError(null)
    try {
      await completarTarea(t)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function onQuitar(t: Tarea) {
    if (!confirm(`¿Quitar la labor "${t.titulo}"?`)) return
    setError(null)
    try {
      await quitarRegistro('tareas', t.id)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function onCompartir(t: Tarea) {
    const lote = t.lote_id ? (lotes.find((l) => l.id === t.lote_id)?.nombre ?? null) : null
    // Abrir la pestaña ya (gesto del usuario) para no toparse con el bloqueador.
    const win = window.open('about:blank', '_blank')
    let url: string | null = null
    try {
      const token = await emitirEnlaceTarea(t.id)
      url = urlVistaPublica(token, window.location.origin)
    } catch {
      // Sin backend de enlaces: se comparte solo el texto de la labor.
      url = null
    }
    const mensaje = mensajeWhatsAppTarea(t, { finca: fincaNombre, lote, url })
    const destino = enlaceWhatsApp(mensaje)
    if (win) {
      win.opener = null
      win.location.href = destino
    } else {
      window.open(destino, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Nueva labor</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Tipo de labor
            <select value={tipoLaborId} onChange={(e) => setTipoLaborId(e.target.value)}>
              <option value="">Elige…</option>
              {tipos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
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
            Título
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Fumigar lote norte"
            />
          </label>
          <label>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={recurrente}
              onChange={(e) => setRecurrente(e.target.checked)}
            />
            Repetir cada
          </label>
          {recurrente && (
            <label>
              Días
              <input
                type="number"
                min="1"
                max="365"
                value={recurrenciaDias}
                onChange={(e) => setRecurrenciaDias(e.target.value)}
              />
            </label>
          )}
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Agregar'}
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Agenda</h2>
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : tareas.length === 0 ? (
          <p className="nota">No hay labores para esta finca.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Labor</th>
                <th>Lote</th>
                <th>Título</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tareas.map((t) => (
                <tr key={t.id}>
                  <td data-label="Fecha">{t.fecha_programada}</td>
                  <td data-label="Labor">{t.tipos_labor?.nombre ?? '—'}</td>
                  <td data-label="Lote">{nombreDeLote(lotes, t.lote_id)}</td>
                  <td data-label="Título">
                    {t.titulo}
                    {t.recurrencia_dias ? ` 🔁${t.recurrencia_dias}d` : ''}
                  </td>
                  <td data-label="Estado">
                    <span className={`chip ${t.estado}`}>{ESTADOS_TAREA[t.estado]}</span>
                  </td>
                  <td className="acciones">
                    {t.estado !== 'hecha' && (
                      <button type="button" className="link ok" onClick={() => onCompletar(t)}>
                        Marcar hecha
                      </button>
                    )}
                    <button
                      type="button"
                      className="link wa"
                      onClick={() => void onCompartir(t)}
                      title="Compartir esta labor por WhatsApp"
                    >
                      WhatsApp
                    </button>
                    <button type="button" className="link" onClick={() => onQuitar(t)}>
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
