import { useEffect, useState } from 'react'
import {
  cambiarEstadoPublicacion,
  formatoPrecio,
  misPublicaciones,
  etiquetaTipo,
  type Publicacion,
} from '../lib/mercado'
import {
  ESTADOS_PEDIDO,
  cambiarEstadoPedido,
  misPedidos,
  pedidosRecibidos,
  type Pedido,
} from '../lib/pedidos'
import {
  ESTADOS_LOGISTICA,
  misSolicitudesLogistica,
  type SolicitudLogistica,
} from '../lib/logistica'
import { mensajeError } from '../lib/errores'

export function MercadoMisCosas({ recargarSenal }: { recargarSenal: number }) {
  const [pubs, setPubs] = useState<Publicacion[]>([])
  const [comoComprador, setComoComprador] = useState<Pedido[]>([])
  const [comoVendedor, setComoVendedor] = useState<Pedido[]>([])
  const [logistica, setLogistica] = useState<SolicitudLogistica[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const [p, c, v, l] = await Promise.all([
        misPublicaciones(),
        misPedidos(),
        pedidosRecibidos(),
        misSolicitudesLogistica(),
      ])
      setPubs(p)
      setComoComprador(c)
      setComoVendedor(v)
      setLogistica(l)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargar()
  }, [recargarSenal])

  function logisticaDePedido(pedidoId: string): SolicitudLogistica | undefined {
    return logistica.find((l) => l.pedido_id === pedidoId)
  }

  async function accionPub(p: Publicacion, estado: Publicacion['estado']) {
    setError(null)
    try {
      await cambiarEstadoPublicacion(p.id, estado, p.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function accionPedido(p: Pedido, estado: Pedido['estado']) {
    setError(null)
    try {
      await cambiarEstadoPedido(p.id, estado, p.revision)
      await cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  if (cargando) return <p>Cargando…</p>

  return (
    <>
      {error && <p className="error">{error}</p>}

      <section className="panel">
        <h2>Mis publicaciones ({pubs.length})</h2>
        {pubs.length === 0 ? (
          <p className="nota">Aún no has publicado nada.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Tipo</th>
                <th>Precio</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pubs.map((p) => (
                <tr key={p.id}>
                  <td data-label="Título">{p.titulo}</td>
                  <td data-label="Tipo">{etiquetaTipo(p.tipo)}</td>
                  <td data-label="Precio">{formatoPrecio(p)}</td>
                  <td data-label="Estado">
                    <span className={`chip ${p.estado}`}>{p.estado}</span>
                  </td>
                  <td className="acciones">
                    {p.estado === 'activa' && (
                      <button type="button" className="link" onClick={() => accionPub(p, 'pausada')}>
                        Pausar
                      </button>
                    )}
                    {p.estado === 'pausada' && (
                      <button
                        type="button"
                        className="link ok"
                        onClick={() => accionPub(p, 'activa')}
                      >
                        Activar
                      </button>
                    )}
                    {p.estado !== 'vendida' && p.estado !== 'archivada' && (
                      <button type="button" className="link" onClick={() => accionPub(p, 'vendida')}>
                        Marcar vendida
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Pedidos que hice ({comoComprador.length})</h2>
        {comoComprador.length === 0 ? (
          <p className="nota">No has hecho pedidos.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Publicación</th>
                <th>Cant.</th>
                <th>Estado</th>
                <th>Logística</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {comoComprador.map((p) => {
                const log = logisticaDePedido(p.id)
                return (
                  <tr key={p.id}>
                    <td data-label="Publicación">{p.mercado_publicaciones?.titulo ?? '—'}</td>
                    <td data-label="Cant.">{p.cantidad}</td>
                    <td data-label="Estado">
                      <span className={`chip ${p.estado}`}>{ESTADOS_PEDIDO[p.estado]}</span>
                    </td>
                    <td data-label="Logística">
                      {log
                        ? `${ESTADOS_LOGISTICA[log.estado]}${
                            log.costo_estimado != null
                              ? ` · RD$ ${Number(log.costo_estimado).toLocaleString('es-DO')}`
                              : ''
                          }`
                        : p.quiere_logistica
                          ? 'Pedida'
                          : '—'}
                    </td>
                    <td className="acciones">
                      {p.estado === 'pendiente' && (
                        <button
                          type="button"
                          className="link"
                          onClick={() => accionPedido(p, 'cancelado')}
                        >
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Pedidos que recibí ({comoVendedor.length})</h2>
        {comoVendedor.length === 0 ? (
          <p className="nota">Nadie te ha hecho pedidos todavía.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Publicación</th>
                <th>Cant.</th>
                <th>Mensaje</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {comoVendedor.map((p) => (
                <tr key={p.id}>
                  <td data-label="Publicación">{p.mercado_publicaciones?.titulo ?? '—'}</td>
                  <td data-label="Cant.">{p.cantidad}</td>
                  <td data-label="Mensaje">{p.mensaje ?? '—'}</td>
                  <td data-label="Estado">
                    <span className={`chip ${p.estado}`}>{ESTADOS_PEDIDO[p.estado]}</span>
                  </td>
                  <td className="acciones">
                    {p.estado === 'pendiente' && (
                      <>
                        <button
                          type="button"
                          className="link ok"
                          onClick={() => accionPedido(p, 'aceptado')}
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          className="link"
                          onClick={() => accionPedido(p, 'rechazado')}
                        >
                          Rechazar
                        </button>
                      </>
                    )}
                    {p.estado === 'aceptado' && (
                      <button
                        type="button"
                        className="link ok"
                        onClick={() => accionPedido(p, 'completado')}
                      >
                        Completar
                      </button>
                    )}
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
