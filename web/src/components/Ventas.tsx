import { useEffect, useState, type FormEvent } from 'react'
import {
  crearVenta,
  listarVentas,
  origenVenta,
  porCobrar,
  totalPorCobrar,
  totalVendido,
  type Venta,
} from '../lib/ventas'
import { etiquetaCosecha, listarCosechas, type Cosecha } from '../lib/cosechas'
import { listarUnidades, type Unidad } from '../lib/catalogos'
import { mensajeError } from '../lib/errores'

function hoyISO() {
  return new Date().toISOString().slice(0, 10)
}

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
  const [fecha, setFecha] = useState(hoyISO())
  const [cobrado, setCobrado] = useState('0')
  const [cosechaId, setCosechaId] = useState('')
  const [guardando, setGuardando] = useState(false)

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
        fechaUltimoCobro: montoCobrado > 0 ? hoyISO() : null,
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
          El total se calcula en el servidor (cantidad × precio). El cobro no puede superarlo.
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
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => (
                <tr key={v.id}>
                  <td>{v.fecha}</td>
                  <td>{v.comprador}</td>
                  <td>
                    {v.cantidad} {nombreUnidad(v.unidad_id)}
                  </td>
                  <td>{origenVenta(v)}</td>
                  <td>{rd(v.total)}</td>
                  <td>{rd(v.monto_cobrado)}</td>
                  <td>{rd(porCobrar(v))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
