import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { mensajeError } from '../lib/errores'
import {
  ESTADOS_LOGISTICA,
  misSolicitudesLogistica,
  type SolicitudLogistica,
} from '../lib/logistica'
import {
  cambiarEstadoPublicacion,
  formatoPrecio,
  misPublicaciones,
  type EstadoPublicacion,
  type Publicacion,
} from '../lib/mercado'
import {
  ESTADOS_PEDIDO,
  cambiarEstadoPedido,
  misPedidos,
  pedidosRecibidos,
  type EstadoPedido,
  type Pedido,
} from '../lib/pedidos'
import { conUnidad, dinero } from '../lib/reglas'
import { Chip } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'

const ESTADOS_PUB: Record<EstadoPublicacion, string> = {
  activa: 'Activa',
  pausada: 'Pausada',
  vendida: 'Vendida',
  archivada: 'Archivada',
}

type Todo = {
  hechos: Pedido[]
  recibidos: Pedido[]
  pubs: Publicacion[]
  envios: SolicitudLogistica[]
}

export function MisCosas() {
  const [todo, setTodo] = useState<Todo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<'hechos' | 'recibidos' | 'pubs'>('hechos')

  const cargar = useCallback(async () => {
    const [hechos, recibidos, pubs, envios] = await Promise.all([
      misPedidos(),
      pedidosRecibidos(),
      misPublicaciones(),
      misSolicitudesLogistica(),
    ])
    setTodo({ hechos, recibidos, pubs, envios })
  }, [])

  useEffect(() => {
    cargar().catch((e) => setError(mensajeError(e)))
  }, [cargar])

  const mover = (p: Pedido, estado: EstadoPedido) =>
    intentar(async () => {
      await cambiarEstadoPedido(p.id, estado, p.revision)
      await cargar()
      avisar(`Pedido ${ESTADOS_PEDIDO[estado].toLowerCase()}`)
    })
  const publicacion = (p: Publicacion, estado: EstadoPublicacion) =>
    intentar(async () => {
      await cambiarEstadoPublicacion(p.id, estado, p.revision)
      await cargar()
      avisar(`Publicación ${ESTADOS_PUB[estado].toLowerCase()}`)
    })

  const tarjeta = (p: Pedido, acciones: ReactNode) => {
    const envio = todo?.envios.find((e) => e.pedido_id === p.id)
    return (
      <article key={p.id} className="tarjeta pila-corta">
        <div className="fila">
          <strong className="crece">{p.mercado_publicaciones?.titulo ?? 'Publicación cerrada'}</strong>
          <span className={`estado ${p.estado}`}>{ESTADOS_PEDIDO[p.estado]}</span>
        </div>
        <span className="etiqueta">
          Cantidad: {conUnidad(p.cantidad, p.mercado_publicaciones?.unidad ?? '')}
        </span>
        {p.mensaje && <p>«{p.mensaje}»</p>}
        {(envio || p.quiere_logistica) && (
          <span className="etiqueta">
            Envío con Certic: {envio ? ESTADOS_LOGISTICA[envio.estado].toLowerCase() : 'sin pedir'}
            {envio?.costo_estimado != null && ` · ${dinero(envio.costo_estimado)}`}
          </span>
        )}
        {acciones}
      </article>
    )
  }

  return (
    <Pantalla titulo="Mis pedidos y publicaciones" atras="/mercado">
      <div className="chips">
        <Chip activo={vista === 'hechos'} onClick={() => setVista('hechos')}>
          {`Pedí (${todo?.hechos.length ?? 0})`}
        </Chip>
        <Chip activo={vista === 'recibidos'} onClick={() => setVista('recibidos')}>
          {`Me pidieron (${todo?.recibidos.length ?? 0})`}
        </Chip>
        <Chip activo={vista === 'pubs'} onClick={() => setVista('pubs')}>
          {`Publiqué (${todo?.pubs.length ?? 0})`}
        </Chip>
      </div>
      {error && <p className="error">{error}</p>}
      {!todo && !error && <p>Cargando…</p>}
      {todo?.[vista].length === 0 && <p>Todavía no hay nada aquí.</p>}

      {vista === 'hechos' &&
        todo?.hechos.map((p) =>
          tarjeta(
            p,
            p.estado === 'pendiente' && (
              <div className="chips en-tarjeta">
                <Chip onClick={() => mover(p, 'cancelado')}>Cancelar pedido</Chip>
              </div>
            ),
          ),
        )}
      {vista === 'recibidos' &&
        todo?.recibidos.map((p) =>
          tarjeta(
            p,
            <div className="chips en-tarjeta">
              {p.estado === 'pendiente' && (
                <>
                  <Chip activo onClick={() => mover(p, 'aceptado')}>
                    Aceptar
                  </Chip>
                  <Chip onClick={() => mover(p, 'rechazado')}>Rechazar</Chip>
                </>
              )}
              {p.estado === 'aceptado' && (
                <Chip activo onClick={() => mover(p, 'completado')}>
                  Marcar entregado
                </Chip>
              )}
            </div>,
          ),
        )}
      {vista === 'pubs' &&
        todo?.pubs.map((p) => (
          <article key={p.id} className="tarjeta pila-corta">
            <div className="fila">
              <strong className="crece">{p.titulo}</strong>
              <span className={`estado ${p.estado}`}>{ESTADOS_PUB[p.estado]}</span>
            </div>
            <span className="etiqueta">{formatoPrecio(p)}</span>
            <div className="chips en-tarjeta">
              {p.estado === 'activa' && (
                <Chip onClick={() => publicacion(p, 'pausada')}>Pausar</Chip>
              )}
              {p.estado === 'pausada' && (
                <Chip activo onClick={() => publicacion(p, 'activa')}>
                  Activar
                </Chip>
              )}
              {(p.estado === 'activa' || p.estado === 'pausada') && (
                <Chip onClick={() => publicacion(p, 'vendida')}>Marcar vendida</Chip>
              )}
            </div>
          </article>
        ))}
    </Pantalla>
  )
}
