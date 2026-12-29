import { useEffect, useState, type FormEvent } from 'react'
import {
  crearVenta,
  listarVentas,
  origenVenta,
  porCobrar,
  registrarCobro,
  totalPorCobrar,
  totalVendido,
  type Venta,
} from '../lib/ventas'
import { etiquetaCosecha, listarCosechas, type Cosecha } from '../lib/cosechas'
import { listarUnidades, type Unidad } from '../lib/catalogos'
import { mensajeError } from '../lib/errores'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'

function rd(n: number) {
  return 'RD$ ' + Number(n).toLocaleString('es-DO')
}

export function Ventas({ fincaId }: { fincaId: string }) {
  const [unidades, setUnidades] = useState<Unidad[]>([])
  const [ventas, setVentas] = useState<Venta[]>([])
  const [cosechas, setCosechas] = useState<Cosecha[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [comprador, setComprador] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [unidadId, setUnidadId] = useState('')
  const [precio, setPrecio] = useState('')
  const [fecha, setFecha] = useState(hoyRD())
  const [cobrado, setCobrado] = useState('0')
  const [cosechaId, setCosechaId] = useState('')
  const [guardando, setGuardando] = useState(false)

  const [cobrando, setCobrando] = useState<string | null>(null) // venta con el cobro abierto
  const [montoCobro, setMontoCobro] = useState('')

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const [u, vs, cs] = await Promise.all([
        listarUnidades(),
        listarVentas(fincaId),
        listarCosechas(fincaId),
      ])
      setUnidades(u)
      setVentas(vs)
      setCosechas(cs)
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
      const montoCobrado = Number(cobrado) || 0
      await crearVenta({
        fincaId,
        comprador,
        cantidad: Number(cantidad),
        unidadId,
        precioUnitario: Number(precio),
        fecha,
        montoCobrado,
        fechaUltimoCobro: montoCobrado > 0 ? hoyRD() : null,
        cosechaId: cosechaId || null,
      })
      setComprador('')
      setCantidad('')
      setPrecio('')
      setCobrado('0')
      setCosechaId('')
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function onCobrar(e: FormEvent, v: Venta) {
    e.preventDefault()
    setError(null)
    try {
      await registrarCobro(v, Number(montoCobro), hoyRD())
      setCobrando(null)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function onQuitar(v: Venta) {
    if (!confirm(`¿Quitar la venta a ${v.comprador}?`)) return
    setError(null)
    try {
      await quitarRegistro('ventas', v.id, v.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Nueva venta</h2>
        <form onSubmit={onCrear} className="fila">
          <label>
            Comprador
            <input
              value={comprador}
              onChange={(e) => setComprador(e.target.value)}
              placeholder="Exportadora X"
            />
          </label>
          <label>
            Cantidad
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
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
            Precio unit. (RD$)
            <input
              type="number"
              min="0"
              step="0.01"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
            />
          </label>
          <label>
            Cobrado ahora (RD$)
            <input
              type="number"
              min="0"
              step="0.01"
              value={cobrado}
              onChange={(e) => setCobrado(e.target.value)}
            />
          </label>
          <label>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <label>
            Cosecha de origen (opcional)
            <select
              value={cosechaId}
              onChange={(e) => {
                const id = e.target.value
                setCosechaId(id)
                // Sugerir la unidad de la cosecha (las unidades no se mezclan).
                const c = cosechas.find((x) => x.id === id)
                if (c) setUnidadId(c.unidad_id)
              }}
            >
              <option value="">Sin enlazar</option>
              {cosechas.map((c) => (
                <option key={c.id} value={c.id}>
                  {etiquetaCosecha(c, nombreUnidad(c.unidad_id))}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Registrar'}
          </button>
        </form>
        <p className="nota">
          El total es cantidad × precio. Si queda dinero pendiente, cóbralo luego desde la lista.
          Enlazar la cosecha deja la trazabilidad de lo vendido.
        </p>
      </section>

      <section className="panel">
        <h2>
          Ventas · Vendido: {rd(totalVendido(ventas))} · Por cobrar: {rd(totalPorCobrar(ventas))}
        </h2>
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : ventas.length === 0 ? (
          <p className="nota">Sin ventas registradas en esta finca.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Comprador</th>
                <th>Cant.</th>
                <th>Origen (cosecha)</th>
                <th>Total</th>
                <th>Cobrado</th>
                <th>Por cobrar</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => (
                <tr key={v.id}>
                  <td data-label="Fecha">{v.fecha}</td>
                  <td data-label="Comprador">{v.comprador}</td>
                  <td data-label="Cant.">
                    {v.cantidad} {nombreUnidad(v.unidad_id)}
                  </td>
                  <td data-label="Origen (cosecha)">{origenVenta(v)}</td>
                  <td data-label="Total">{rd(v.total)}</td>
                  <td data-label="Cobrado">{rd(v.monto_cobrado)}</td>
                  <td data-label="Por cobrar">{rd(porCobrar(v))}</td>
                  <td className="acciones">
                    {cobrando === v.id ? (
                      <form className="cobro" onSubmit={(e) => onCobrar(e, v)}>
                        <input
                          type="number"
                          min="0.01"
                          max={porCobrar(v)}
                          step="0.01"
                          required
                          autoFocus
                          aria-label="Monto que te pagaron (RD$)"
                          value={montoCobro}
                          onChange={(e) => setMontoCobro(e.target.value)}
                        />
                        <button type="submit" className="primary">
                          Guardar cobro
                        </button>
                        <button type="button" className="link" onClick={() => setCobrando(null)}>
                          Cancelar
                        </button>
                      </form>
                    ) : (
                      porCobrar(v) > 0 && (
                        <button
                          type="button"
                          className="link ok"
                          onClick={() => {
                            setMontoCobro(String(porCobrar(v)))
                            setCobrando(v.id)
                          }}
                        >
                          Cobrar
                        </button>
                      )
                    )}
                    <button type="button" className="link" onClick={() => onQuitar(v)}>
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
