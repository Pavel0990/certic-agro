import { useEffect, useState, type FormEvent } from 'react'
import {
  TIPOS,
  etiquetaTipo,
  formatoPrecio,
  listarPublicaciones,
  type Publicacion,
  type TipoMercado,
} from '../lib/mercado'
import { crearPedido } from '../lib/pedidos'
import { solicitarLogistica } from '../lib/logistica'
import { mensajeError } from '../lib/errores'
import { MercadoPublicar } from './MercadoPublicar'
import { MercadoMisCosas } from './MercadoMisCosas'

type SubVista = 'explorar' | 'publicar' | 'mis-cosas'

export function Mercado() {
  const [sub, setSub] = useState<SubVista>('explorar')
  const [senal, setSenal] = useState(0) // fuerza recarga de "mis cosas"

  return (
    <>
      <nav className="subnav">
        <button
          className={sub === 'explorar' ? 'navbtn activo' : 'navbtn'}
          onClick={() => setSub('explorar')}
        >
          Explorar
        </button>
        <button
          className={sub === 'publicar' ? 'navbtn activo' : 'navbtn'}
          onClick={() => setSub('publicar')}
        >
          Publicar
        </button>
        <button
          className={sub === 'mis-cosas' ? 'navbtn activo' : 'navbtn'}
          onClick={() => setSub('mis-cosas')}
        >
          Mis publicaciones y pedidos
        </button>
      </nav>

      {sub === 'explorar' && <Explorar />}
      {sub === 'publicar' && (
        <MercadoPublicar
          onPublicado={() => {
            setSenal((n) => n + 1)
          }}
        />
      )}
      {sub === 'mis-cosas' && <MercadoMisCosas recargarSenal={senal} />}
    </>
  )
}

function Explorar() {
  const [pubs, setPubs] = useState<Publicacion[]>([])
  const [tipo, setTipo] = useState<TipoMercado | ''>('')
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pidiendo, setPidiendo] = useState<string | null>(null) // id de la publicación con form abierto
  const [aviso, setAviso] = useState<string | null>(null)

  async function cargar() {
    setError(null)
    setCargando(true)
    try {
      const data = await listarPublicaciones({ tipo: tipo || undefined, texto })
      setPubs(data)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo])

  return (
    <>
      <section className="panel">
        <h2>Mercado</h2>
        <div className="chipsfiltro">
          <button className={tipo === '' ? 'chipf activo' : 'chipf'} onClick={() => setTipo('')}>
            Todo
          </button>
          {TIPOS.map((t) => (
            <button
              key={t.id}
              className={tipo === t.id ? 'chipf activo' : 'chipf'}
              onClick={() => setTipo(t.id)}
            >
              {t.etiqueta}
            </button>
          ))}
        </div>
        <form
          className="fila"
          onSubmit={(e) => {
            e.preventDefault()
            void cargar()
          }}
        >
          <label className="ancho">
            Buscar
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Abono, banano, finca…"
            />
          </label>
          <button type="submit" className="primary">
            Buscar
          </button>
        </form>
      </section>

      {aviso && (
        <section className="panel">
          <p className="aviso">{aviso}</p>
        </section>
      )}

      <section className="panel">
        {error && <p className="error">{error}</p>}
        {cargando ? (
          <p>Cargando…</p>
        ) : pubs.length === 0 ? (
          <p className="nota">No hay publicaciones para este filtro.</p>
        ) : (
          <div className="tarjetas">
            {pubs.map((p) => (
              <article key={p.id} className="tarjeta">
                <div className="tarjeta-top">
                  <span className={`tipobadge ${p.tipo}`}>{etiquetaTipo(p.tipo)}</span>
                  {p.operacion === 'alquiler' && <span className="opbadge">Alquiler</span>}
                </div>
                <h3>{p.titulo}</h3>
                <p className="precio">{formatoPrecio(p)}</p>
                <p className="meta">
                  {[p.categoria, p.municipio, p.provincia].filter(Boolean).join(' · ') || '—'}
                </p>
                {p.descripcion && <p className="desc">{p.descripcion}</p>}
                {pidiendo === p.id ? (
                  <FormPedido
                    publicacion={p}
                    onCancelar={() => setPidiendo(null)}
                    onHecho={(msg) => {
                      setPidiendo(null)
                      setAviso(msg)
                    }}
                  />
                ) : (
                  <button type="button" className="primary" onClick={() => setPidiendo(p.id)}>
                    Hacer pedido
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function FormPedido({
  publicacion,
  onCancelar,
  onHecho,
}: {
  publicacion: Publicacion
  onCancelar: () => void
  onHecho: (mensaje: string) => void
}) {
  const [cantidad, setCantidad] = useState('1')
  const [mensaje, setMensaje] = useState('')
  const [conLogistica, setConLogistica] = useState(false)
  const [origen, setOrigen] = useState(
    [publicacion.municipio, publicacion.provincia].filter(Boolean).join(', '),
  )
  const [destino, setDestino] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      const pedidoId = await crearPedido({
        publicacionId: publicacion.id,
        cantidad: Number(cantidad),
        mensaje: mensaje || undefined,
        quiereLogistica: conLogistica,
      })
      if (conLogistica) {
        await solicitarLogistica({ pedidoId, origen, destino })
      }
      onHecho(
        conLogistica
          ? 'Pedido enviado. Solicitaste la logística de Certic: el equipo te cotizará el envío.'
          : 'Pedido enviado al vendedor.',
      )
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="pedidoform">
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
        Mensaje al vendedor (opcional)
        <input value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={conLogistica}
          onChange={(e) => setConLogistica(e.target.checked)}
        />
        Quiero que Certic gestione el envío
      </label>
      {conLogistica && (
        <>
          <label>
            Recogida (origen)
            <input value={origen} onChange={(e) => setOrigen(e.target.value)} />
          </label>
          <label>
            Entrega (destino)
            <input
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              placeholder="Dirección donde recibes"
            />
          </label>
          <p className="nota">El equipo de Certic te cotizará el envío tras recibir el pedido.</p>
        </>
      )}
      {error && <p className="error">{error}</p>}
      <div className="acciones">
        <button type="submit" className="primary" disabled={guardando}>
          {guardando ? 'Enviando…' : 'Enviar pedido'}
        </button>
        <button type="button" className="link" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
